/* Onde comprar (teste): janela aberta pelo Assistente ou pelo Estoque quando um filamento,
   material ou embalagem fica abaixo do mínimo. Mostra os links que o André guardou (com a
   bolinha da loja, preço e data) e um botão que pesquisa no Google Shopping pelo menor preço.
   Os links ficam no próprio item: data.filaments[i].buyLinks = [{ id, url, price, grams, date, bought }]
   e data.materials[i].buyLinks = [{ id, url, price, qty, date, bought }] (v5.11). */
import { fmt, fmtDate, fmtN, num, todayISO, uid, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { filMinG } from "../base/acabamentos.js";
import { diaMes, juntarNomes, lojaAuto, lojasLigadas, mlLoginUrl, mudanca, quando } from "../base/precos.js";
import { Btn, In, L, Modal, askConfirm } from "../ui/janelas-campos.jsx";

/* loja a partir do endereço do link: nome, cor da bolinha e sigla (v5.11) */
const STORES = [
  [/shopee\./i, "Shopee", "#EE4D2D", "#fff", "S"],
  [/mercadoli[vb]re\.|mlstatic|meli\./i, "Mercado Livre", "#FFE600", "#2D3277", "ML"],
  [/aliexpress\./i, "AliExpress", "#E62E04", "#fff", "Ali"],
  [/tiktok\./i, "TikTok Shop", "#000", "#25F4EE", "TT"],
  [/amazon\.|amzn\./i, "Amazon", "#232F3E", "#FF9900", "a"],
  [/magazineluiza\.|magalu\./i, "Magalu", "#0086FF", "#fff", "M"],
  [/kabum\./i, "KaBuM!", "#FF6500", "#fff", "K"],
  [/temu\./i, "Temu", "#FB7701", "#fff", "T"],
  [/shein\./i, "Shein", "#000", "#fff", "SH"],
];
export function storeOf(url) {
  const u = String(url || "");
  for (const [re, name, color, ink, abbr] of STORES) if (re.test(u)) return { name, color, ink, abbr };
  let host = ""; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (e) { host = "Loja"; }
  return { name: host || "Loja", color: "#2A4A4B", ink: "#CFE7E6", abbr: (host || "L").charAt(0).toUpperCase() };
}
export function StoreLogo({ url }) {
  const s = storeOf(url);
  return <span className="buy-logo" title={s.name} style={{ background: s.color, color: s.ink, fontSize: s.abbr.length > 2 ? 9 : s.abbr.length > 1 ? 10.5 : 13 }}>{s.abbr}</span>;
}

/* texto de busca: filamento = tipo + nome + 1kg; material/embalagem = nome */
export function buyQuery(it, isFil) {
  const words = `${isFil ? it.type || "" : ""} ${it.name || ""}`.trim().split(/\s+/).filter(Boolean);
  const seen = new Set(); const out = [];
  for (const w of words) { const k = w.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(w); } }
  if (isFil && !/\b1\s?kg\b/i.test(out.join(" "))) out.push("1kg");
  return out.join(" ");
}
/* v5.11: só o Google Shopping (ele já mostra Shopee, Mercado Livre, Amazon etc. juntos) */
/* v5.31: TikTok Shop só compra pelo app; a busca abre o TikTok (no celular, o app) e lá tem a aba Shop */
export const tiktokBusca = (q) => `https://www.tiktok.com/search?q=${encodeURIComponent(q)}`;
export const googleShopping = (q) => `https://www.google.com/search?tbm=shop&tbs=p_ord:p&q=${encodeURIComponent(q)}`;
/* preço comparável: filamento por kg, material/embalagem por unidade */
const amountOf = (l, isFil) => isFil ? (num(l.grams) > 0 ? num(l.grams) : 1000) : (num(l.qty) > 0 ? num(l.qty) : 1);
const unitPrice = (l, isFil) => num(l.price) > 0 ? num(l.price) / amountOf(l, isFil) * (isFil ? 1000 : 1) : Infinity;
/* v5.30: com o preço automático, vale o preço lido pelo robô (auto = { url: linha da tabela precos }) */
export const comPrecoAuto = (links, auto) => (links || []).map((l) => { const r = auto && auto[l.url]; return r && r.price != null && +r.price > 0 ? { ...l, price: +r.price } : l; });
export const sortedLinks = (it, isFil = true, auto) => comPrecoAuto(it.buyLinks, auto).sort((a, b) => unitPrice(a, isFil) - unitPrice(b, isFil) || String(b.date).localeCompare(String(a.date)));

const open = (url) => { try { window.open(url, "_blank", "noopener"); } catch (e) {} };

export function BuyModal({ filamentId, materialId }) {
  const { data, saveItem, setModal, notify, precosAuto, precosSt, precosBusy, precosNuvem, conferirPrecos, profile } = useApp();
  const isFil = !!filamentId;
  const coll = isFil ? "filaments" : "materials";
  const it = data[coll].find((x) => x.id === (isFil ? filamentId : materialId));
  const [form, setForm] = useState({ open: false, url: "", price: "", amt: "" });
  if (!it) return null;
  const links = sortedLinks(it, isFil, precosAuto);
  const admin = !profile || !!profile.is_admin;
  const mlOn = !!(precosSt && precosSt.ml);
  const ligadas = lojasLigadas(precosSt), algumaOn = ligadas.length > 0;
  const autoDe = (url) => { const k = lojaAuto(url); return k && ligadas.includes(k) ? k : ""; };
  const botaoML = !mlOn && admin && precosSt && precosSt.client_id;
  const ultima = Object.values(precosAuto || {}).map((r) => r.checked_at).filter(Boolean).sort().pop();
  const lim = isFil ? filMinG(it, data.settings) : num(it.minStock);
  const low = isFil ? lim && num(it.stockG) < lim : num(it.stock) <= lim;
  const defAmt = isFil ? 1000 : 1;
  const saveLink = () => {
    const url = form.url.trim();
    if (!/^https?:\/\//i.test(url)) { notify("Cole o link completo (começa com https://)"); return; }
    const amt = num(form.amt) || defAmt;
    saveItem(coll, { ...it, buyLinks: [...(it.buyLinks || []), { id: uid(), url, price: num(form.price), ...(isFil ? { grams: amt } : { qty: amt }), date: todayISO(), bought: false }] });
    setForm({ open: false, url: "", price: "", amt: "" });
    notify("Link salvo");
  };
  const delLink = async (l) => {
    if (!(await askConfirm("Excluir este link salvo?"))) return;
    saveItem(coll, { ...it, buyLinks: (it.buyLinks || []).filter((x) => x.id !== l.id) });
  };
  const q = buyQuery(it, isFil);
  const detail = (l) => {
    const a = amountOf(l, isFil), parts = [];
    if (a !== defAmt) parts.push(isFil ? `${fmtN(a)} g` : `${fmtN(a)} un`);
    if (num(l.price) > 0 && a !== defAmt) parts.push(`${fmt(unitPrice(l, isFil))}/${isFil ? "kg" : "un"}`);
    return parts.length ? " · " + parts.join(" · ") : "";
  };
  return (
    <Modal title={"Onde comprar: " + String(it.name).trim()} code="COMPRAS" wide onClose={() => setModal(null)}>
      <div className="buy-m">
        <div className={"buy-sub" + (low ? " low" : "")}>{isFil
          ? <>Restam <b>{fmtN(it.stockG)} g</b>{lim ? <> · mínimo {fmtN(lim)} g</> : null}</>
          : <>Restam <b>{fmtN(it.stock)} un</b> · mínimo {fmtN(lim)} un</>}</div>

        {precosNuvem && precosSt && (algumaOn ? (
          <div className="buy-auto on">
            <b>🔄 Preço automático ligado</b>
            {botaoML ? <button className="buy-auto-bt sec" onClick={() => { location.href = mlLoginUrl(precosSt.client_id); }}>Ligar o Mercado Livre</button> : null}
            <button className="buy-auto-bt" disabled={precosBusy} onClick={conferirPrecos}>{precosBusy ? "Conferindo…" : "Conferir agora"}</button>
            <small>Os links {ligadas.length > 1 ? "do " + juntarNomes(ligadas).replace(" e ", " e da ") : ligadas[0] === "shopee" ? "da Shopee" : "do Mercado Livre"} são conferidos sozinhos todo dia às 6h{ultima ? <> · última conferência: {quando(ultima)}</> : null}</small>
          </div>
        ) : (
          <div className="buy-auto">
            <b>🔄 Preço automático (Mercado Livre)</b>
            {admin && precosSt.client_id ? <button className="buy-auto-bt" onClick={() => { location.href = mlLoginUrl(precosSt.client_id); }}>Ligar o Mercado Livre</button> : null}
            <small>{admin ? (precosSt.client_id ? "Entre uma vez com a sua conta do Mercado Livre e o Gestor passa a conferir os preços todo dia." : "Falta terminar a configuração do robô na nuvem.") : "Peça ao administrador para ligar o Mercado Livre."}</small>
          </div>
        ))}
        <div className="buy-h">SEUS LINKS SALVOS{links.length > 1 ? (isFil ? " · O MAIS BARATO POR KG EM CIMA" : " · O MAIS BARATO POR UNIDADE EM CIMA") : ""}</div>
        {links.length === 0 && <div className="buy-empty">Nenhum link salvo ainda. Cole aqui embaixo o link de onde você costuma comprar.</div>}
        <div className="buy-list">
          {links.map((l, i) => {
            const s = storeOf(l.url);
            const r = autoDe(l.url) && precosAuto ? precosAuto[l.url] : null;
            const dif = mudanca(r);
            const info = r ? (r.ok === false ? <span className="buy-err">⚠ {r.erro || "não consegui ler o preço"}{r.checked_at ? ` · ${quando(r.checked_at)}` : ""}</span> : <>✓ atualizado {quando(r.checked_at)}{detail(l)}</>)
              : algumaOn && !autoDe(l.url) ? <>✋ preço manual · {fmtDate(l.date)}{detail(l)}</> : null;
            return (
              <div key={l.id} className={"buy-link" + (i === 0 && links.length > 1 ? " best" : "")}>
                <StoreLogo url={l.url} />
                <div className="buy-ln">
                  <b>{s.name}{i === 0 && links.length > 1 ? <span className="buy-best">mais barato</span> : null}</b>
                  <small>{info || <>{l.bought ? "comprado em " : "preço visto em "}{fmtDate(l.date)}{detail(l)}</>}</small>
                </div>
                {dif !== 0 && <span className={"buy-chg " + (dif < 0 ? "dn" : "upx")} title={`antes: ${fmt(r.prev_price)}`}>{dif < 0 ? "▼" : "▲"} {fmt(Math.abs(dif))} desde {diaMes(r.prev_at)}</span>}
                {num(l.price) > 0 && <span className="buy-price">{fmt(l.price)}</span>}
                <button className="neo-bp" onClick={() => open(l.url)}>Comprar ↗</button>
                <button className="neo-bg2 ic danger" title="Excluir link" onClick={() => delLink(l)}>×</button>
              </div>
            );
          })}
        </div>
        {!form.open ? (
          <button className="buy-add" onClick={() => setForm({ ...form, open: true })}>+ Salvar um link (cole o link e o preço)</button>
        ) : (
          <div className="buy-form">
            <div style={{ flex: "1 1 260px" }}><L>Link do produto</L><In value={form.url} placeholder="https://..." onChange={(e) => setForm({ ...form, url: e.target.value })} autoFocus /></div>
            <div style={{ flex: "0 0 110px" }}><L>Preço (R$)</L><In type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div style={{ flex: "0 0 100px" }}><L>{isFil ? "Gramas" : "Unidades"}</L><In type="number" value={form.amt} placeholder={String(defAmt)} onChange={(e) => setForm({ ...form, amt: e.target.value })} /></div>
            <Btn onClick={saveLink}>Salvar link</Btn>
          </div>
        )}

        <button className="buy-gs" onClick={() => open(googleShopping(q))} title={"Pesquisa: " + q}>
          <span className="buy-logo" style={{ background: "#fff", color: "#4285F4", fontSize: 13 }}>G</span>
          <b>Pesquisar no Google Shopping</b><small>todas as lojas, do menor preço</small><span>↗</span>
        </button>
        <button className="buy-gs buy-tt" onClick={() => open(tiktokBusca(q))} title={"Pesquisa: " + q}>
          <span className="buy-logo" style={{ background: "#000", color: "#25F4EE", fontSize: 11 }}>TT</span>
          <b>Pesquisar no TikTok Shop</b><small>no celular abre o app · toque na aba "Shop"</small><span>↗</span>
        </button>

        {isFil && (
          <div className="buy-foot">
            <span>Comprou? Lance a reposição e cole o link da compra.</span>
            <Btn kind="ghost" onClick={() => setModal({ type: "filament", restock: it })}>↻ Repor estoque</Btn>
          </div>
        )}
      </div>
    </Modal>
  );
}
