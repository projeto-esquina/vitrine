// Vitrine · depois que a pessoa troca de plano, atualiza o plano gravado nas vitrines dela
// (o mapa usa isso para o destaque e o agendamento do Premium). O plano vem da conta, não do pedido.
const { configurado, banco, usuarioDoToken, diagnosticar } = require("./_supabase");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "Use POST" });
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  const dono = await usuarioDoToken(req);
  if (!dono) return res.status(401).json({ erro: "Entre na conta" });
  try {
    const linhas = await banco(`vitrines?select=id,dados&dono_id=eq.${dono.id}&limit=100`) || [];
    for (const l of linhas) {
      if ((l.dados || {}).plano === dono.plano) continue;
      await banco(`vitrines?id=eq.${encodeURIComponent(l.id)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ dados: { ...(l.dados || {}), plano: dono.plano } }) });
    }
    return res.status(200).json({ plano: dono.plano, vitrines: linhas.length });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ erro: "Não consegui atualizar", motivo: diagnosticar(e) });
  }
};
