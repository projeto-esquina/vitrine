// Vitrine · recebe denúncias de vitrines e manifestações da ouvidoria.
// Cada uma ganha um número de protocolo. Com 3 denúncias abertas de pessoas diferentes,
// a vitrine sai do mapa sozinha até o grupo analisar no painel de moderação.
const crypto = require("crypto");
const { configurado, banco, excedeu, ipDe, corpo, diagnosticar, protocolo, usuarioDoToken, hashIp } = require("./_supabase");

const TIPOS = ["denuncia", "reclamacao", "sugestao", "elogio", "dados"];
const MOTIVOS = ["golpe", "improprio", "enganoso", "ilegal", "terceiros", "outro"];
const LIMITE_OCULTAR = 3;

const txt = (x, max) => String(x == null ? "" : x).replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, max);

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "Use POST" });
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  const ip = ipDe(req);
  if (excedeu("den:" + ip, 8, 10 * 60 * 1000)) return res.status(429).json({ erro: "Muitas mensagens seguidas, tente em alguns minutos" });

  let b;
  try { b = corpo(req); } catch (e) { return res.status(400).json({ erro: "Pedido inválido" }); }
  const tipo = TIPOS.includes(b.tipo) ? b.tipo : null;
  if (!tipo) return res.status(400).json({ erro: "Tipo inválido" });
  const vitrine_id = /^v[a-z0-9]{4,20}$/.test(String(b.vitrine_id || "")) ? String(b.vitrine_id) : null;
  const motivo = tipo === "denuncia" ? (MOTIVOS.includes(b.motivo) ? b.motivo : null) : null;
  const mensagem = txt(b.mensagem, 1000);
  const contato = txt(b.contato, 120) || null;
  if (tipo === "denuncia" && !motivo) return res.status(400).json({ erro: "Escolha o motivo da denúncia" });
  if (tipo !== "denuncia" && mensagem.length < 5) return res.status(400).json({ erro: "Escreva a sua mensagem" });

  // Guardamos só resumos (hash com a senha do grupo), nunca o IP nem o id da conta em si:
  // "u:<conta>|i:<conexão>" para quem está logado, "a|i:<conexão>" para visitante.
  const quem = await usuarioDoToken(req);
  if (quem && excedeu("denu:" + quem.id, 8, 10 * 60 * 1000)) return res.status(429).json({ erro: "Muitas mensagens seguidas, tente em alguns minutos" });
  const ip_hash = (quem ? "u:" + hashIp("conta:" + quem.id).slice(0, 16) : "a") + "|i:" + hashIp(ip).slice(0, 16);
  const prot = protocolo();
  try {
    await banco("manifestacoes", {
      method: "POST", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ protocolo: prot, tipo, vitrine_id, motivo, mensagem: mensagem || null, contato, ip_hash }),
    });
    let ocultada = false;
    if (tipo === "denuncia" && vitrine_id) {
      const abertas = await banco(`manifestacoes?select=ip_hash&tipo=eq.denuncia&status=eq.aberta&vitrine_id=eq.${vitrine_id}`);
      // Só tira do mapa sozinho com 3 CONTAS diferentes, vindas de pelo menos 2 conexões diferentes.
      // Denúncia de visitante (sem conta) não conta aqui: vai para a fila do grupo (Telão → Moderar / Painel admin).
      const contas = new Set(), conexoes = new Set();
      for (const r of abertas || []) { const m = /^u:([0-9a-f]+)\|i:([0-9a-f]+)$/.exec(String(r.ip_hash || "")); if (m) { contas.add(m[1]); conexoes.add(m[2]); } }
      if (contas.size >= LIMITE_OCULTAR && conexoes.size >= 2) {
        await banco(`vitrines?id=eq.${vitrine_id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ oculta: true }) });
        ocultada = true;
      }
    }
    return res.status(200).json({ protocolo: prot, ocultada });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ erro: "Não consegui registrar agora", motivo: diagnosticar(e) });
  }
};
