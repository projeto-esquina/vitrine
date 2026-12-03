// Vitrine · mural "Preciso de…": o morador conta o que precisa e quem tem vitrine responde.
// GET  /api/pedidos  → pedidos dos últimos 14 dias. O WhatsApp de quem pediu só vai para quem tem vitrine no mapa.
// POST /api/pedidos { cat, texto, zap } → precisa estar na conta.
const { configurado, banco, excedeu, ipDe, corpo, usuarioDoToken, diagnosticar } = require("./_supabase");
const txt = (x, max) => String(x == null ? "" : x).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

module.exports = async function handler(req, res) {
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  try {
    const u = await usuarioDoToken(req);
    if (req.method === "GET") {
      const desde = new Date(Date.now() - 14 * 24 * 3600e3).toISOString();
      const linhas = await banco(`pedidos?select=id,cat,texto,regiao,zap,criado_em&oculto=eq.false&criado_em=gte.${encodeURIComponent(desde)}&order=criado_em.desc&limit=40`) || [];
      let vendedor = false;
      if (u) { const v = await banco(`vitrines?select=id&dono_id=eq.${u.id}&oculta=eq.false&limit=1`) || []; vendedor = v.length > 0; }
      res.setHeader("Cache-Control", "private, no-store");
      return res.status(200).json({ pedidos: linhas.map(p => ({ ...p, zap: vendedor ? p.zap : null })), vendedor });
    }
    if (req.method !== "POST") return res.status(405).json({ erro: "Use GET ou POST" });
    if (!u) return res.status(401).json({ erro: "Entre na conta para pedir no mural" });
    if (excedeu("pedido:" + u.id, 5, 60 * 60 * 1000) || excedeu("pedido-ip:" + ipDe(req), 15, 60 * 60 * 1000)) return res.status(429).json({ erro: "Muitos pedidos seguidos. Tente mais tarde." });
    let b;
    try { b = corpo(req); } catch (e) { return res.status(400).json({ erro: "Pedido inválido" }); }
    const texto = txt(b.texto, 160);
    if (texto.length < 8) return res.status(400).json({ erro: "Conte um pouco mais do que você precisa" });
    if (/https?:|www\.|@/i.test(texto)) return res.status(400).json({ erro: "Sem links ou e-mails no pedido" });
    const cat = /^[a-z]{3,20}$/.test(String(b.cat || "")) ? b.cat : "outros";
    const zap = String(b.zap || "").replace(/\D/g, "").slice(0, 11);
    await banco("pedidos", { method: "POST", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ cat, texto, regiao: "Santa Adélia e região", zap: zap.length >= 10 ? zap : null, autor_id: u.id }) });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    if (/PGRST205|42P01/.test(String(e.message))) return res.status(503).json({ erro: "Falta rodar o bloco 7 do supabase.sql" });
    return res.status(502).json({ erro: "Não consegui falar com o banco", motivo: diagnosticar(e) });
  }
};
