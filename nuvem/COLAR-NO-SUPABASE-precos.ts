// ARQUIVO GERADO por tools/juntar_robo.js — edite lib.js/index.ts e gere de novo.
// Robô dos preços do "Onde comprar" (Gestor PrintAR 3D, v5.30).
// Segredos (Edge Functions → Secrets): ML_CLIENT_ID, ML_CLIENT_SECRET, CRON_SECRET.
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY já vêm prontos.
// Ações (POST JSON {acao}):
//   status         → o Mercado Livre está ligado? (+ client_id para o botão "Ligar")
//   ligar_ml       → troca o código do login do Mercado Livre pelas chaves (só administrador)
//   conferir       → confere agora os links da loja de quem chamou
//   conferir_todas → todas as lojas (só o agendamento diário, com o cabeçalho x-cron)
import { createClient } from "jsr:@supabase/supabase-js@2";


// ---- lib.js ----
/* Regras do robô de preços (sem nada de Deno: roda igual no Node para os testes). */
const ML_API = "https://api.mercadolibre.com";

/* loja pelo endereço */
function lojaDe(url) {
  const u = String(url || "");
  if (/mercadoli[vb]re\.|meli\.la|mercadolivre\.com\/sec/i.test(u)) return "ml";
  if (/shopee\./i.test(u)) return "shopee";
  if (/aliexpress\./i.test(u)) return "ali";
  return "";
}

/* código do anúncio (item) ou do produto de catálogo no link do Mercado Livre */
function mlRef(url) {
  const u = String(url || "");
  const wid = u.match(/[?#&](?:wid|item_id)=(MLB-?\d+)/i);            /* anúncio escolhido dentro do catálogo */
  if (wid) return { tipo: "item", id: wid[1].replace("-", "").toUpperCase() };
  const cat = u.match(/\/p\/(MLB\d+)/i);                               /* página de catálogo /p/MLB123 */
  if (cat) return { tipo: "produto", id: cat[1].toUpperCase() };
  const it = u.match(/\b(MLB)-?(\d{6,})/i);                            /* produto.mercadolivre.com.br/MLB-123-... */
  if (it) return { tipo: "item", id: "MLB" + it[2] };
  return null;
}

/* todos os links salvos da loja (filamentos, materiais e embalagens) */
function linksDaLoja(data) {
  const out = new Map();
  for (const k of ["filaments", "materials"]) for (const it of (data && data[k]) || []) for (const l of it.buyLinks || []) {
    if (l && /^https?:\/\//i.test(l.url || "") && lojaDe(l.url)) out.set(l.url, { url: l.url, loja: lojaDe(l.url) });
  }
  return [...out.values()];
}

/* lê o preço de um link do Mercado Livre. get(path) devolve o JSON da API (ou lança erro). */
async function precoML(get, ref) {
  if (ref.tipo === "item") {
    try {
      const sp = await get(`/items/${ref.id}/sale_price?context=channel_marketplace`);
      if (sp && +sp.amount > 0) {
        let titulo = "", ativo = true;
        try { const it = await get(`/items/${ref.id}?attributes=title,status`); titulo = it.title || ""; ativo = it.status === "active"; } catch (e) { /* só o título */ }
        return { price: +sp.amount, titulo, ativo };
      }
    } catch (e) { /* tenta o anúncio */ }
    const it = await get(`/items/${ref.id}?attributes=price,title,status`);
    if (!(+it.price > 0)) throw new Error("anúncio sem preço");
    return { price: +it.price, titulo: it.title || "", ativo: it.status === "active" };
  }
  const p = await get(`/products/${ref.id}`);
  const bw = p && p.buy_box_winner;
  if (bw && +bw.price > 0) return { price: +bw.price, titulo: p.name || "", ativo: true };
  const its = await get(`/products/${ref.id}/items?limit=1`);
  const r = its && its.results && its.results[0];
  if (r && +r.price > 0) return { price: +r.price, titulo: p.name || "", ativo: true };
  throw new Error("produto sem vendedor ativo");
}

/* junta o preço novo com o que já estava guardado: guarda o anterior só quando muda */
function novaLinha(antiga, storeId, url, loja, ref, res, agoraISO) {
  const base = { store_id: storeId, url, loja, ref: ref ? ref.id : null, checked_at: agoraISO };
  if (!res.ok) return { ...base, titulo: antiga ? antiga.titulo : null, price: antiga ? antiga.price : null, prev_price: antiga ? antiga.prev_price : null, prev_at: antiga ? antiga.prev_at : null, ok: false, erro: res.erro };
  const mudou = antiga && antiga.price != null && Math.abs(+antiga.price - res.price) >= 0.01;
  return { ...base, titulo: res.titulo || (antiga && antiga.titulo) || null, price: res.price,
    prev_price: mudou ? +antiga.price : antiga ? antiga.prev_price : null,
    prev_at: mudou ? antiga.checked_at : antiga ? antiga.prev_at : null,
    ok: res.ativo !== false, erro: res.ativo === false ? "anúncio pausado ou esgotado" : null };
}

// ---- index.ts ----
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (k: string) => Deno.env.get(k) || "";
const adm = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

async function tokenML(): Promise<string> {
  const { data: c } = await adm.from("ml_conta").select("*").eq("id", 1).maybeSingle();
  if (!c || !c.refresh_token) throw new Error("Mercado Livre ainda não foi ligado");
  if (c.access_token && c.expires_at && Date.parse(c.expires_at) - Date.now() > 5 * 60 * 1000) return c.access_token;
  const r = await fetch(`${ML_API}/oauth/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: env("ML_CLIENT_ID"), client_secret: env("ML_CLIENT_SECRET"), refresh_token: c.refresh_token }) });
  const t = await r.json();
  if (!r.ok || !t.access_token) throw new Error("o Mercado Livre recusou renovar a ligação (" + (t.message || r.status) + ")");
  await adm.from("ml_conta").upsert({ id: 1, access_token: t.access_token, refresh_token: t.refresh_token || c.refresh_token, expires_at: new Date(Date.now() + (t.expires_in || 21600) * 1000).toISOString(), ml_user: t.user_id || c.ml_user, updated_at: new Date().toISOString() });
  return t.access_token;
}

/* links curtos (mercadolivre.com/sec/..., meli.la) viram o endereço de verdade */
async function abrirLink(url: string): Promise<string> {
  if (mlRef(url)) return url;
  try { const r = await fetch(url, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0" } }); await r.body?.cancel(); return r.url || url; } catch { return url; }
}

async function conferirLoja(storeId: string) {
  const { data: row } = await adm.from("stores").select("data").eq("id", storeId).maybeSingle();
  const links = linksDaLoja(row && row.data);
  const { data: antigas } = await adm.from("precos").select("*").eq("store_id", storeId);
  const velha = new Map((antigas || []).map((x: any) => [x.url, x]));
  const agora = new Date().toISOString();
  let tok = "", erroToken = "";
  if (links.some((l) => l.loja === "ml")) { try { tok = await tokenML(); } catch (e) { erroToken = String((e as Error).message || e); } }
  const get = async (path: string) => {
    const r = await fetch(ML_API + path, { headers: { Authorization: "Bearer " + tok, accept: "application/json" } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j && (j.message || j.error)) || "erro " + r.status);
    return j;
  };
  const linhas = [];
  let lidos = 0;
  for (const l of links) {
    if (l.loja !== "ml") continue;            /* Shopee/AliExpress entram quando a loja liberar o acesso */
    let res: any; let ref = null;
    if (erroToken) res = { ok: false, erro: erroToken };
    else {
      const real = await abrirLink(l.url);
      ref = mlRef(real);
      if (!ref) res = { ok: false, erro: "não achei o código do anúncio neste link" };
      else { try { res = { ok: true, ...(await precoML(get, ref)) }; lidos++; } catch (e) { res = { ok: false, erro: String((e as Error).message || e) }; } }
    }
    linhas.push(novaLinha(velha.get(l.url), storeId, l.url, lojaDe(l.url), ref, res, agora));
  }
  if (linhas.length) await adm.from("precos").upsert(linhas);
  return { links: linhas.length, lidos, erro: erroToken || null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const body = await req.json().catch(() => ({}));
    const acao = body.acao || "conferir";
    if (acao === "conferir_todas") {
      if (!env("CRON_SECRET") || req.headers.get("x-cron") !== env("CRON_SECRET")) return json({ erro: "sem permissão" }, 401);
      const { data: lojas } = await adm.from("stores").select("id");
      const out: Record<string, unknown> = {};
      for (const s of lojas || []) out[s.id] = await conferirLoja(s.id);
      return json({ ok: true, lojas: out });
    }
    /* as outras ações precisam de alguém logado no Gestor */
    const usr = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    const { data: u } = await usr.auth.getUser();
    if (!u || !u.user) return json({ erro: "entre na sua conta" }, 401);
    const { data: loja } = await usr.rpc("my_store");
    if (acao === "status") {
      const { data: c } = await adm.from("ml_conta").select("refresh_token, updated_at").eq("id", 1).maybeSingle();
      return json({ ml: !!(c && c.refresh_token), ml_desde: c ? c.updated_at : null, client_id: env("ML_CLIENT_ID") || null });
    }
    if (acao === "ligar_ml") {
      const { data: me } = await adm.from("profiles").select("is_admin").eq("id", u.user.id).maybeSingle();
      if (!me || !me.is_admin) return json({ erro: "só o administrador liga o Mercado Livre" }, 403);
      const r = await fetch(`${ML_API}/oauth/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", accept: "application/json" },
        body: new URLSearchParams({ grant_type: "authorization_code", client_id: env("ML_CLIENT_ID"), client_secret: env("ML_CLIENT_SECRET"), code: String(body.code || ""), redirect_uri: String(body.redirect_uri || "") }) });
      const t = await r.json();
      if (!r.ok || !t.refresh_token) return json({ erro: "o Mercado Livre não aceitou (" + (t.message || t.error || r.status) + ")" }, 400);
      await adm.from("ml_conta").upsert({ id: 1, access_token: t.access_token, refresh_token: t.refresh_token, expires_at: new Date(Date.now() + (t.expires_in || 21600) * 1000).toISOString(), ml_user: t.user_id || null, updated_at: new Date().toISOString() });
      return json({ ok: true, ...(loja ? await conferirLoja(loja) : {}) });
    }
    if (acao === "conferir") {
      if (!loja) return json({ erro: "conta sem loja" }, 400);
      return json({ ok: true, ...(await conferirLoja(loja)) });
    }
    return json({ erro: "ação desconhecida" }, 400);
  } catch (e) {
    return json({ erro: String((e as Error).message || e) }, 500);
  }
});
