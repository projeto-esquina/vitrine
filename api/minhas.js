// Vitrine · vitrines da conta logada.
// GET  /api/minhas → "Minhas vitrines" (inclusive as tiradas do mapa).
// POST /api/minhas → depois que a pessoa troca de plano, atualiza o plano gravado nas vitrines dela
//                    (o mapa usa isso para o destaque e o agendamento do Premium). O plano vem da conta, não do pedido.
// (Antes eram duas rotas, minhas.js e plano.js: juntas para caber no limite de 12 funções do plano grátis da Vercel.)
const { configurado, banco, usuarioDoToken, diagnosticar } = require("./_supabase");

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ erro: "Use GET ou POST" });
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  const u = await usuarioDoToken(req);
  if (!u) return res.status(401).json({ erro: "Entre na sua conta" });
  try {
    if (req.method === "POST") {
      const linhas = await banco(`vitrines?select=id,dados&dono_id=eq.${u.id}&limit=100`) || [];
      for (const l of linhas) {
        if ((l.dados || {}).plano === u.plano) continue;
        await banco(`vitrines?id=eq.${encodeURIComponent(l.id)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ dados: { ...(l.dados || {}), plano: u.plano } }) });
      }
      return res.status(200).json({ plano: u.plano, vitrines: linhas.length });
    }
    const linhas = await banco(`vitrines?select=id,dados,foto_url,criada_em,oculta&dono_id=eq.${u.id}&order=criada_em.desc&limit=50`);
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).json({ email: u.email, vitrines: linhas || [] });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ erro: req.method === "POST" ? "Não consegui atualizar" : "Não consegui ler o banco", motivo: diagnosticar(e) });
  }
};
