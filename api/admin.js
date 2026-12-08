// Vitrine · painel admin: contas x planos, uso, vitrines, excluir conta. Só para administradores.
// POST /api/admin { acao, senha?, ... } com o token da conta (Authorization: Bearer).
//   acao "sou"      → { admin, precisaSenha } (o site usa para mostrar o link "Painel admin")
//   acao "tudo"     → resumo, contas e vitrines
//   acao "plano"    → { id, plano } troca o plano de uma conta (e das vitrines dela)
//   acao "excluir"  → { id } tira as vitrines da conta do mapa e apaga a conta
//   acao "vitrine"  → { id, oculta } tira do mapa ou devolve uma vitrine
//   acao "editar"   → { id, vitrine } o admin edita qualquer vitrine (modo admin no app)
//   acao "manifestacoes" → denúncias e ouvidoria; "manifestacao" { id, status }; "restaurar" { vitrine_id }
// (Antes a moderação ficava no Telão, com a rota /api/ouvidoria: agora tudo passa por aqui, com login de admin.)
// Quem é admin: conta logada com e-mail em ADMIN_EMAILS (Vercel, separados por vírgula).
// Enquanto ADMIN_EMAILS não existir: conta logada + a senha do grupo (MODERACAO_SENHA).
const { configurado, banco, excedeu, ipDe, corpo, senhaConfere, usuarioDoToken, diagnosticar, LIMITE_VITRINES, inicioMesISO, limparVitrine } = require("./_supabase");

const URL_BASE = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const CHAVE = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const PLANOS = ["gratis", "pro", "premium"];
const PRECO = { gratis: 0, pro: 14.9, premium: 49.9 };

function listaAdmins() {
  return String(process.env.ADMIN_EMAILS || "").split(/[,;\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
}

// API de administração de contas do Supabase (Auth). Chaves novas (sb_secret_) vão no apikey;
// se o Supabase recusar, tenta de novo com a mesma chave também como Bearer (como faz o supabase-js).
async function authAdmin(caminho, opcoes = {}) {
  const tentar = async bearer => fetch(`${URL_BASE}/auth/v1/admin/${caminho}`, {
    ...opcoes,
    headers: { apikey: CHAVE, "Content-Type": "application/json", ...(bearer || CHAVE.startsWith("eyJ") ? { Authorization: "Bearer " + CHAVE } : {}) },
  });
  let r = await tentar(false);
  if ((r.status === 401 || r.status === 403) && !CHAVE.startsWith("eyJ")) r = await tentar(true);
  if (!r.ok) { const e = new Error(`Auth admin ${r.status}: ${await r.text()}`); e.status = r.status; throw e; }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function todasContas() {
  const contas = [];
  for (let pagina = 1; pagina <= 20; pagina++) {
    const j = await authAdmin(`users?page=${pagina}&per_page=200`);
    const lote = (j && j.users) || [];
    contas.push(...lote);
    if (lote.length < 200) break;
  }
  return contas;
}

async function quemPede(req, b) {
  const u = await usuarioDoToken(req);
  if (!u) return { erro: 401, msg: "Entre na sua conta para abrir o painel admin" };
  const admins = listaAdmins();
  if (admins.length) {
    if (!admins.includes(String(u.email || "").toLowerCase())) return { erro: 403, msg: "Esta conta não é de administrador" };
    return { u };
  }
  if (!senhaConfere(b.senha)) return { erro: 401, msg: "Digite a senha do grupo", precisaSenha: true };
  return { u };
}

const txt = (x, max) => String(x == null ? "" : x).slice(0, max);

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "Use POST" });
  if (!configurado()) return res.status(503).json({ erro: "Supabase ainda não configurado" });
  res.setHeader("Cache-Control", "private, no-store");
  let b;
  try { b = corpo(req); } catch (e) { return res.status(400).json({ erro: "Pedido inválido" }); }

  if (b.acao === "sou") {
    const u = await usuarioDoToken(req);
    const admins = listaAdmins();
    return res.status(200).json({ admin: !!u && admins.includes(String(u.email || "").toLowerCase()), precisaSenha: !admins.length });
  }

  if (excedeu("admin:" + ipDe(req), 60, 10 * 60 * 1000)) return res.status(429).json({ erro: "Muitas tentativas. Espere alguns minutos." });
  const q = await quemPede(req, b);
  if (q.erro) return res.status(q.erro).json({ erro: q.msg, precisaSenha: !!q.precisaSenha });

  try {
    if (b.acao === "tudo") {
      const [contas, vitrines, avaliacoes, pedidos, manifest] = await Promise.all([
        todasContas(),
        banco("vitrines?select=id,dados,dono_id,oculta,criada_em&order=criada_em.desc&limit=2000"),
        banco("avaliacoes?select=id&limit=10000").catch(() => []),
        banco("pedidos?select=id&limit=10000").catch(() => []),
        banco("manifestacoes?select=id,tipo,status&limit=10000").catch(() => []),
      ]);
      const mes = inicioMesISO();
      const porDono = {};
      for (const v of vitrines || []) {
        if (!v.dono_id) continue;
        const d = porDono[v.dono_id] || (porDono[v.dono_id] = { total: 0, mes: 0, noMapa: 0 });
        d.total++; if (v.criada_em >= mes) d.mes++; if (!v.oculta) d.noMapa++;
      }
      const emailDe = {};
      const lista = contas.map(c => {
        const m = c.user_metadata || {}, e = m.endereco && typeof m.endereco === "object" ? m.endereco : {};
        const plano = PLANOS.includes(m.plano) ? m.plano : "gratis";
        emailDe[c.id] = c.email || "";
        const uso = porDono[c.id] || { total: 0, mes: 0, noMapa: 0 };
        return {
          id: c.id, email: c.email || "", nome: txt(m.full_name || m.name || "", 60),
          perfil: ["cliente", "profissional", "ambos"].includes(m.perfil) ? m.perfil : null, plano,
          bairro: txt(e.bairro, 60), cidade: txt(e.cidade, 60), uf: txt(e.uf, 2), cep: txt(e.cep, 8),
          criada: c.created_at || null, ultimo: c.last_sign_in_at || null,
          provedor: (c.app_metadata && c.app_metadata.provider) || "email",
          vitrines: uso.total, vitrinesMes: uso.mes, noMapa: uso.noMapa,
          limite: LIMITE_VITRINES[plano] === Infinity ? null : LIMITE_VITRINES[plano],
        };
      });
      const conta = (k, v) => lista.filter(x => x[k] === v).length;
      const resumo = {
        contas: lista.length,
        perfil: { cliente: conta("perfil", "cliente"), profissional: conta("perfil", "profissional"), ambos: conta("perfil", "ambos"), sem: conta("perfil", null) },
        plano: { gratis: conta("plano", "gratis"), pro: conta("plano", "pro"), premium: conta("plano", "premium") },
        receitaSimulada: Math.round(lista.reduce((s, x) => s + PRECO[x.plano], 0) * 100) / 100,
        vitrines: (vitrines || []).length,
        noMapa: (vitrines || []).filter(v => !v.oculta).length,
        foraDoMapa: (vitrines || []).filter(v => v.oculta).length,
        semDono: (vitrines || []).filter(v => !v.dono_id).length,
        avaliacoes: (avaliacoes || []).length,
        pedidos: (pedidos || []).length,
        denunciasAbertas: (manifest || []).filter(m => m.tipo === "denuncia" && m.status === "aberta").length,
        ouvidoriaAbertas: (manifest || []).filter(m => m.tipo !== "denuncia" && m.status === "aberta").length,
      };
      const vits = (vitrines || []).map(v => {
        const d = v.dados || {};
        return { id: v.id, nome: txt(d.nome, 60), cat: txt(d.cat, 20), plano: PLANOS.includes(d.plano) ? d.plano : "gratis",
          dono: v.dono_id ? (emailDe[v.dono_id] || "conta apagada") : null, oculta: !!v.oculta, criada: v.criada_em };
      });
      return res.status(200).json({ eu: q.u.email, resumo, contas: lista, vitrines: vits });
    }

    if (b.acao === "plano") {
      const id = String(b.id || ""), plano = String(b.plano || "");
      if (!/^[0-9a-f-]{36}$/.test(id) || !PLANOS.includes(plano)) return res.status(400).json({ erro: "Pedido inválido" });
      await authAdmin(`users/${id}`, { method: "PUT", body: JSON.stringify({ user_metadata: { plano } }) });
      const linhas = await banco(`vitrines?select=id,dados&dono_id=eq.${id}&limit=200`) || [];
      for (const l of linhas) {
        if ((l.dados || {}).plano === plano) continue;
        await banco(`vitrines?id=eq.${encodeURIComponent(l.id)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ dados: { ...(l.dados || {}), plano } }) });
      }
      return res.status(200).json({ ok: true });
    }

    if (b.acao === "excluir") {
      const id = String(b.id || "");
      if (!/^[0-9a-f-]{36}$/.test(id)) return res.status(400).json({ erro: "Pedido inválido" });
      if (id === q.u.id) return res.status(400).json({ erro: "Você não pode apagar a própria conta por aqui" });
      await banco(`vitrines?dono_id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ oculta: true }) });
      await authAdmin(`users/${id}`, { method: "DELETE" });
      return res.status(200).json({ ok: true });
    }

    if (b.acao === "manifestacoes") {
      const itens = await banco("manifestacoes?select=id,protocolo,tipo,vitrine_id,motivo,mensagem,contato,status,criada_em,vitrine:vitrines(dados,oculta)&order=criada_em.desc&limit=300");
      return res.status(200).json({ itens: (itens || []).map(m => ({
        id: m.id, protocolo: m.protocolo, tipo: m.tipo, vitrine_id: m.vitrine_id, motivo: m.motivo, mensagem: m.mensagem,
        contato: m.contato, status: m.status, criada_em: m.criada_em,
        vitrine_nome: m.vitrine && m.vitrine.dados ? m.vitrine.dados.nome : null, vitrine_oculta: m.vitrine ? !!m.vitrine.oculta : null,
      })) });
    }

    if (b.acao === "manifestacao") {
      const id = Number(b.id), status = ["resolvida", "arquivada", "aberta"].includes(b.status) ? b.status : null;
      if (!Number.isInteger(id) || !status) return res.status(400).json({ erro: "Pedido inválido" });
      await banco(`manifestacoes?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status }) });
      return res.status(200).json({ ok: true });
    }

    if (b.acao === "restaurar") {
      const vid = String(b.vitrine_id || "");
      if (!/^v[a-z0-9]{4,20}$/.test(vid)) return res.status(400).json({ erro: "Vitrine inválida" });
      await banco(`vitrines?id=eq.${vid}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ oculta: false }) });
      await banco(`manifestacoes?vitrine_id=eq.${vid}&tipo=eq.denuncia&status=eq.aberta`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "arquivada" }) });
      return res.status(200).json({ ok: true });
    }

    if (b.acao === "editar") {
      const id = String(b.id || "");
      if (!/^v[a-z0-9]{4,20}$/.test(id)) return res.status(400).json({ erro: "Vitrine inválida" });
      const atual = (await banco(`vitrines?select=dados&id=eq.${id}`) || [])[0];
      if (!atual) return res.status(404).json({ erro: "Essa vitrine não existe mais" });
      const anterior = atual.dados || {};
      const dados = limparVitrine({ ...anterior, ...(b.vitrine || {}) });
      if (!dados) return res.status(400).json({ erro: "Deixe pelo menos um item com preço" });
      dados.plano = anterior.plano || "gratis";
      if (dados.plano === "gratis") dados.oferta = null;
      await banco(`vitrines?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ dados }) });
      return res.status(200).json({ ok: true, dados });
    }

    if (b.acao === "vitrine") {
      const id = String(b.id || "");
      if (!/^v[a-z0-9]{4,20}$/.test(id) || typeof b.oculta !== "boolean") return res.status(400).json({ erro: "Pedido inválido" });
      await banco(`vitrines?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ oculta: b.oculta }) });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ erro: "Ação desconhecida" });
  } catch (e) {
    console.error(e);
    const auth = /^Auth admin/.test(String(e.message));
    return res.status(502).json({ erro: auth ? "O Supabase recusou a consulta das contas" : "Não consegui falar com o banco", motivo: auth ? "Confira a SUPABASE_SECRET_KEY (chave secreta, não a publishable) e os Logs da Vercel" : diagnosticar(e) });
  }
};
