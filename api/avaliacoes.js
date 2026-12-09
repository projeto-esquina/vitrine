// Vitrine · avaliações dos vizinhos.
// GET  /api/avaliacoes?vitrine=<id>  → média, total, distribuição 1–5 e as avaliações mais recentes
// POST /api/avaliacoes { vitrine_id, nota, texto, autor, apos_contato } → grava (1 avaliação por pessoa por vitrine)
const { configurado, banco, excedeu, ipDe, corpo, hashIp, diagnosticar, usuarioDoToken } = require("./_supabase");
const txt = (x, max) => String(x == null ? "" : x).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

async function resumo(vid) {
  let linhas;
  try { linhas = await banco(`avaliacoes?select=id,nota,texto,autor,apos_contato,criada_em,resposta&vitrine_id=eq.${vid}&oculta=eq.false&order=criada_em.desc&limit=500`) || []; }
  catch (e) { linhas = await banco(`avaliacoes?select=nota,texto,autor,apos_contato,criada_em&vitrine_id=eq.${vid}&oculta=eq.false&order=criada_em.desc&limit=500`) || []; } // sem o bloco 8 do SQL
  const dist = [0, 0, 0, 0, 0];
  linhas.forEach(l => { if (l.nota >= 1 && l.nota <= 5) dist[l.nota - 1]++; });
  const total = linhas.length;
  const media = total ? Math.round(linhas.reduce((s, l) => s + l.nota, 0) / total * 10) / 10 : null;
  return { media, total, dist, itens: linhas.slice(0, 30) };
}

module.exports = async function handler(req, res) {
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  try {
    if (req.method === "GET") {
      const vid = String((req.query && req.query.vitrine) || "");
      if (!/^v[a-z0-9]{4,20}$/.test(vid)) return res.status(400).json({ erro: "Vitrine inválida" });
      res.setHeader("Cache-Control", "public, s-maxage=5, stale-while-revalidate=10");
      return res.status(200).json(await resumo(vid));
    }
    if (req.method === "PATCH") {
      // O dono da vitrine responde uma avaliação (uma resposta pública por avaliação).
      const u = await usuarioDoToken(req);
      if (!u) return res.status(401).json({ erro: "Entre na conta para responder" });
      let b;
      try { b = corpo(req); } catch (e) { return res.status(400).json({ erro: "Pedido inválido" }); }
      const aid = Number(b.id), resposta = txt(b.resposta, 300);
      if (!Number.isInteger(aid) || resposta.length < 2) return res.status(400).json({ erro: "Resposta inválida" });
      const a = (await banco(`avaliacoes?select=vitrine_id&id=eq.${aid}`) || [])[0];
      if (!a) return res.status(404).json({ erro: "Avaliação não encontrada" });
      const v = (await banco(`vitrines?select=dono_id&id=eq.${encodeURIComponent(a.vitrine_id)}`) || [])[0];
      if (!v || v.dono_id !== u.id) return res.status(403).json({ erro: "Só o dono da vitrine pode responder" });
      try {
        await banco(`avaliacoes?id=eq.${aid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ resposta, resposta_em: new Date().toISOString() }) });
      } catch (e) {
        if (/PGRST204|42703/.test(String(e.message))) return res.status(503).json({ erro: "Falta rodar o bloco 8 do supabase.sql" });
        throw e;
      }
      return res.status(200).json(await resumo(a.vitrine_id));
    }
    if (req.method !== "POST") return res.status(405).json({ erro: "Use GET, POST ou PATCH" });
    const ip = ipDe(req);
    if (excedeu("aval:" + ip, 60, 10 * 60 * 1000)) return res.status(429).json({ erro: "Muitas avaliações seguidas" });
    const quem = await usuarioDoToken(req);
    if (!quem) return res.status(401).json({ erro: "Entre na sua conta para avaliar" });
    let b;
    try { b = corpo(req); } catch (e) { return res.status(400).json({ erro: "Pedido inválido" }); }
    const vid = String(b.vitrine_id || "");
    const nota = Number(b.nota);
    if (!/^v[a-z0-9]{4,20}$/.test(vid) || !Number.isInteger(nota) || nota < 1 || nota > 5) return res.status(400).json({ erro: "Avaliação inválida" });
    const alvo = (await banco(`vitrines?select=dono_id&id=eq.${vid}`) || [])[0];
    if (alvo && alvo.dono_id && alvo.dono_id === quem.id) return res.status(403).json({ erro: "Você não pode avaliar a própria vitrine" });
    try {
      await banco("avaliacoes", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ vitrine_id: vid, nota, texto: txt(b.texto, 300) || null, autor: txt(b.autor, 30) || null, apos_contato: b.apos_contato === true, ip_hash: hashIp("conta:" + quem.id) }),
      });
    } catch (e) {
      if (String(e.message).includes("23505")) return res.status(409).json({ erro: "Você já avaliou esta vitrine" });
      throw e;
    }
    return res.status(200).json(await resumo(vid));
  } catch (e) {
    console.error(e);
    return res.status(502).json({ erro: "Não consegui falar com o banco", motivo: diagnosticar(e) });
  }
};
