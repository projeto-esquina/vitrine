// Vitrine · o dono edita a vitrine publicada: nome, itens, horário, pagamento, "fechado hoje", oferta do dia.
// Pode editar: quem entrou na conta e é dono da vitrine, ou quem tem o token de edição (o celular que publicou).
// A checagem de golpes roda de novo; oferta do dia só nos planos Pro e Premium.
const crypto = require("crypto");
const { configurado, banco, excedeu, ipDe, corpo, limparVitrine, usuarioDoToken, diagnosticar } = require("./_supabase");
const { checarRisco } = require("./_golpes");

function mesmoToken(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "Use POST" });
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  if (excedeu("editar:" + ipDe(req), 60, 10 * 60 * 1000)) return res.status(429).json({ erro: "Muitas edições seguidas. Espere um pouco." });
  let b;
  try { b = corpo(req); } catch (e) { return res.status(400).json({ erro: "Pedido inválido" }); }
  const id = String(b.id || "");
  if (!/^v[a-z0-9]{4,20}$/.test(id)) return res.status(400).json({ erro: "Vitrine inválida" });
  try {
    const linhas = await banco(`vitrines?select=id,dados,dono_id,token_edicao,oculta&id=eq.${id}`);
    const atual = linhas && linhas[0];
    if (!atual || atual.oculta) return res.status(404).json({ erro: "Essa vitrine não está no mapa" });
    const u = await usuarioDoToken(req);
    const dono = (u && atual.dono_id && u.id === atual.dono_id) || mesmoToken(b.token, atual.token_edicao);
    if (!dono) return res.status(403).json({ erro: "Essa vitrine não é sua" });
    const anterior = atual.dados || {};
    const dados = limparVitrine({ ...anterior, ...(b.vitrine || {}) });
    if (!dados) return res.status(400).json({ erro: "Deixe pelo menos um item com preço" });
    dados.plano = u && u.id === atual.dono_id ? u.plano : (anterior.plano || "gratis");
    if (dados.plano === "gratis") dados.oferta = null;
    const risco = checarRisco(dados, "");
    if (risco.nivel === "alto") return res.status(422).json({ erro: "A checagem de segurança encontrou sinais de golpe na edição. Ajuste o texto." });
    await banco(`vitrines?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ dados }) });
    return res.status(200).json({ ok: true, dados });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ erro: "Não consegui salvar agora", motivo: diagnosticar(e) });
  }
};
