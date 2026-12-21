/* Regras do robô de preços (sem nada de Deno: roda igual no Node para os testes). */
export const ML_API = "https://api.mercadolibre.com";

/* loja pelo endereço */
export function lojaDe(url) {
  const u = String(url || "");
  if (/mercadoli[vb]re\.|meli\.la|mercadolivre\.com\/sec/i.test(u)) return "ml";
  if (/shopee\./i.test(u)) return "shopee";
  if (/aliexpress\./i.test(u)) return "ali";
  return "";
}

/* código do anúncio (item) ou do produto de catálogo no link do Mercado Livre */
export function mlRef(url) {
  const u = String(url || "");
  const wid = u.match(/[?#&](?:wid|item_id)=(MLB-?\d+)/i);            /* anúncio escolhido dentro do catálogo */
  if (wid) return { tipo: "item", id: wid[1].replace("-", "").toUpperCase() };
  const cat = u.match(/\/p\/(MLB\d+)/i);                               /* página de catálogo /p/MLB123 */
  if (cat) return { tipo: "produto", id: cat[1].toUpperCase() };
  const it = u.match(/\b(MLB)-?(\d{6,})/i);                            /* produto.mercadolivre.com.br/MLB-123-... */
  if (it) return { tipo: "item", id: "MLB" + it[2] };
  return null;
}

/* v5.31 Shopee: shopee.com.br/nome-do-produto-i.LOJA.ITEM ou shopee.com.br/product/LOJA/ITEM */
export const SHOPEE_API = "https://open-api.affiliate.shopee.com.br/graphql";
export function shopeeRef(url) {
  const u = String(url || "");
  const m = u.match(/-i\.(\d+)\.(\d+)/i) || u.match(/\/product\/(\d+)\/(\d+)/i) || u.match(/\/(?:[^/?#]+\/)?(\d{3,})\/(\d{3,})(?:[?#]|$)/);
  if (!m) return null;
  return { tipo: "shopee", id: `${m[1]}.${m[2]}`, shopId: m[1], itemId: m[2] };
}
/* corpo da consulta e cabeçalho assinado da API de afiliados (assinatura = SHA256 de AppId+Timestamp+Corpo+Senha) */
export const shopeeCorpo = (ref) => JSON.stringify({ query: `{ productOfferV2(shopId: ${+ref.shopId}, itemId: ${+ref.itemId}, page: 1, limit: 1) { nodes { productName price priceMin priceMax itemId shopId } } }` });
export const shopeeCabecalho = (appId, ts, assinatura) => `SHA256 Credential=${appId}, Timestamp=${ts}, Signature=${assinatura}`;
/* lê o preço de um link da Shopee. post(corpo) devolve o JSON da API (ou lança erro). */
export async function precoShopee(post, ref) {
  const j = await post(shopeeCorpo(ref));
  if (j && j.errors && j.errors.length) throw new Error(j.errors[0].message || "a Shopee recusou");
  const n = j && j.data && j.data.productOfferV2 && j.data.productOfferV2.nodes && j.data.productOfferV2.nodes[0];
  if (!n) throw new Error("a Shopee não achou este produto (pode estar fora do programa de afiliados)");
  const price = +n.priceMin > 0 ? +n.priceMin : +n.price;
  if (!(price > 0)) throw new Error("produto sem preço");
  return { price, titulo: n.productName || "", ativo: true };
}

/* todos os links salvos da loja (filamentos, materiais e embalagens) */
export function linksDaLoja(data) {
  const out = new Map();
  for (const k of ["filaments", "materials"]) for (const it of (data && data[k]) || []) for (const l of it.buyLinks || []) {
    if (l && /^https?:\/\//i.test(l.url || "") && lojaDe(l.url)) out.set(l.url, { url: l.url, loja: lojaDe(l.url) });
  }
  return [...out.values()];
}

/* lê o preço de um link do Mercado Livre. get(path) devolve o JSON da API (ou lança erro). */
export async function precoML(get, ref) {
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
export function novaLinha(antiga, storeId, url, loja, ref, res, agoraISO) {
  const base = { store_id: storeId, url, loja, ref: ref ? ref.id : null, checked_at: agoraISO };
  if (!res.ok) return { ...base, titulo: antiga ? antiga.titulo : null, price: antiga ? antiga.price : null, prev_price: antiga ? antiga.prev_price : null, prev_at: antiga ? antiga.prev_at : null, ok: false, erro: res.erro };
  const mudou = antiga && antiga.price != null && Math.abs(+antiga.price - res.price) >= 0.01;
  return { ...base, titulo: res.titulo || (antiga && antiga.titulo) || null, price: res.price,
    prev_price: mudou ? +antiga.price : antiga ? antiga.prev_price : null,
    prev_at: mudou ? antiga.checked_at : antiga ? antiga.prev_at : null,
    ok: res.ativo !== false, erro: res.ativo === false ? "anúncio pausado ou esgotado" : null };
}
