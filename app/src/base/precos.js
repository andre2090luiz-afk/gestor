/* v5.30: preços automáticos do "Onde comprar". Quem lê os preços é o robô da nuvem
   (nuvem/functions/precos). O app só lê a tabela "precos", pede "Conferir agora" e liga o Mercado Livre. */
import { sb } from "./ordenacao-icones-nuvem.jsx";

/* v5.38: André pediu para desligar o preço automático (24/12; o Mercado Livre bloqueou a leitura de preço
   para apps não certificados). Com false, o "Onde comprar" volta a ser só com os preços salvos à mão.
   Para religar no futuro, basta trocar para true (o robô continua em nuvem/). */
export const PRECOS_AUTO = false;
export const ML_STATE = "gestor-precos-ml";
export const LOJAS_AUTO = { ml: "Mercado Livre", shopee: "Shopee" };
export const lojaAuto = (url) => { const u = String(url || ""); return /mercadoli[vb]re\.|meli\.la|mercadolivre\.com\/sec/i.test(u) ? "ml" : /shopee\.|shope\.ee/i.test(u) ? "shopee" : ""; };
/* lojas que o robô já está lendo (st = resposta do "status") */
export const lojasLigadas = (st) => Object.keys(LOJAS_AUTO).filter((k) => st && st[k]);
export const juntarNomes = (ks) => { const n = ks.map((k) => LOJAS_AUTO[k]); return n.length > 1 ? n.slice(0, -1).join(", ") + " e " + n[n.length - 1] : n[0] || ""; };

export async function precosLer() {
  const { data, error } = await sb.from("precos").select("url, loja, titulo, price, prev_price, prev_at, checked_at, ok, erro");
  if (error) throw error;
  const m = {}; (data || []).forEach((r) => { m[r.url] = r; });
  return m;
}
export async function precosChamar(body) {
  const { data, error } = await sb.functions.invoke("precos", { body });
  if (error) {
    let msg = error.message || "erro";
    try { const j = error.context && (await error.context.json()); if (j && j.erro) msg = j.erro; } catch (e) { /* sem corpo */ }
    throw new Error(msg);
  }
  if (data && data.erro) throw new Error(data.erro);
  return data || {};
}
/* endereço do login do Mercado Livre (volta para o próprio Gestor com ?code=...&state=gestor-precos-ml) */
export const mlVolta = () => location.origin + location.pathname;
export const mlLoginUrl = (clientId) => `https://auth.mercadolivre.com.br/authorization?response_type=code&client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(mlVolta())}&state=${ML_STATE}`;

/* "hoje, 06:02" / "ontem, 06:02" / "15/12, 06:02" */
export function quando(iso) {
  if (!iso) return "";
  const d = new Date(iso); if (isNaN(d)) return "";
  const hh = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const dia = (x) => x.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const hoje = new Date(); const ont = new Date(Date.now() - 86400000);
  return `${dia(d) === dia(hoje) ? "hoje" : dia(d) === dia(ont) ? "ontem" : dia(d)}, ${hh}`;
}
export const diaMes = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }); };
/* quanto mudou desde a leitura anterior (negativo = baixou) */
export const mudanca = (r) => (r && r.price != null && r.prev_price != null ? Math.round((+r.price - +r.prev_price) * 100) / 100 : 0);
