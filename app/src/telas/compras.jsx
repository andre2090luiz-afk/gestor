/* Compras de filamento (v5.10, teste): janela "Onde comprar" aberta pelo Assistente quando um
   filamento fica abaixo do minimo. Mostra os links que o André guardou (com preço e data) e
   botões que abrem a busca de cada loja já ordenada pelo menor preço.
   Os links ficam no próprio filamento: data.filaments[i].buyLinks = [{ id, url, price, grams, date, bought }]. */
import { fmt, fmtDate, fmtN, num, todayISO, uid, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn, In, L, Modal, askConfirm } from "../ui/janelas-campos.jsx";

/* loja a partir do endereço do link */
const STORES = [
  [/shopee\./i, "Shopee", "#EE4D2D"],
  [/mercadoli[vb]re\.|mlstatic|meli\./i, "Mercado Livre", "#FFE600"],
  [/aliexpress\.|a\.aliexpress/i, "AliExpress", "#FF4747"],
  [/tiktok\./i, "TikTok Shop", "#25F4EE"],
  [/amazon\.|amzn\./i, "Amazon", "#FF9900"],
  [/magazineluiza\.|magalu\./i, "Magalu", "#0086FF"],
  [/kabum\./i, "KaBuM!", "#FF6500"],
];
export function storeOf(url) {
  const u = String(url || "");
  for (const [re, name, color] of STORES) if (re.test(u)) return { name, color };
  let host = ""; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (e) { host = "Loja"; }
  return { name: host || "Loja", color: "#7FA3A4" };
}

/* texto de busca: tipo + nome, sem palavras repetidas, + 1kg */
export function buyQuery(f) {
  const words = `${f.type || ""} ${f.name || ""}`.trim().split(/\s+/).filter(Boolean);
  const seen = new Set(); const out = [];
  for (const w of words) { const k = w.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(w); } }
  if (!/\b1\s?kg\b/i.test(out.join(" "))) out.push("1kg");
  return out.join(" ");
}
export function buySearches(f) {
  const q = buyQuery(f);
  const e = encodeURIComponent(q), dash = q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [
    { name: "Shopee", color: "#EE4D2D", hint: "menor preço", url: `https://shopee.com.br/search?keyword=${e}&order=asc&sortBy=price` },
    { name: "Mercado Livre", color: "#FFE600", hint: "menor preço", url: `https://lista.mercadolivre.com.br/${dash}_OrderId_PRICE` },
    { name: "AliExpress", color: "#FF4747", hint: "menor preço", url: `https://pt.aliexpress.com/w/wholesale-${dash}.html?SortType=price_asc` },
    { name: "TikTok Shop", color: "#25F4EE", hint: "busca", url: `https://www.tiktok.com/search?q=${encodeURIComponent(q + " tiktok shop")}` },
    { name: "Amazon", color: "#FF9900", hint: "menor preço", url: `https://www.amazon.com.br/s?k=${e}&s=price-asc-rank` },
    { name: "Google Shopping", color: "#4285F4", hint: "compara lojas", url: `https://www.google.com/search?tbm=shop&tbs=p_ord:p&q=${e}` },
  ];
}
/* preço por kg, para comparar links de tamanhos diferentes */
const perKg = (l) => num(l.price) > 0 ? num(l.price) / (num(l.grams) > 0 ? num(l.grams) : 1000) * 1000 : Infinity;
export const sortedLinks = (f) => [...(f.buyLinks || [])].sort((a, b) => perKg(a) - perKg(b) || String(b.date).localeCompare(String(a.date)));

const open = (url) => { try { window.open(url, "_blank", "noopener"); } catch (e) {} };

export function BuyModal({ filamentId }) {
  const { data, saveItem, setModal, notify } = useApp();
  const f = data.filaments.find((x) => x.id === filamentId);
  const [form, setForm] = useState({ open: false, url: "", price: "", grams: 1000 });
  if (!f) return null;
  const links = sortedLinks(f);
  const lim = num(data.settings.lowStockG);
  const saveLink = () => {
    const url = form.url.trim();
    if (!/^https?:\/\//i.test(url)) { notify("Cole o link completo (começa com https://)"); return; }
    saveItem("filaments", { ...f, buyLinks: [...(f.buyLinks || []), { id: uid(), url, price: num(form.price), grams: num(form.grams) || 1000, date: todayISO(), bought: false }] });
    setForm({ open: false, url: "", price: "", grams: 1000 });
    notify("Link salvo");
  };
  const delLink = async (l) => {
    if (!(await askConfirm("Excluir este link salvo?"))) return;
    saveItem("filaments", { ...f, buyLinks: (f.buyLinks || []).filter((x) => x.id !== l.id) });
  };
  return (
    <Modal title={"Onde comprar: " + f.name.trim()} code="COMPRAS" wide onClose={() => setModal(null)}>
      <div className="buy-m">
        <div className={"buy-sub" + (lim && num(f.stockG) < lim ? " low" : "")}>Restam <b>{fmtN(f.stockG)} g</b>{lim ? <> · mínimo {fmtN(lim)} g</> : null}</div>

        <div className="buy-h">SEUS LINKS SALVOS{links.length > 1 ? " · O MAIS BARATO POR KG EM CIMA" : ""}</div>
        {links.length === 0 && <div className="buy-empty">Nenhum link salvo ainda. Ao repor este filamento, cole o link da compra, ou salve um link aqui embaixo.</div>}
        <div className="buy-list">
          {links.map((l, i) => {
            const s = storeOf(l.url);
            return (
              <div key={l.id} className={"buy-link" + (i === 0 && links.length > 1 ? " best" : "")}>
                <i style={{ background: s.color }} />
                <div className="buy-ln">
                  <b>{s.name}{i === 0 && links.length > 1 ? <span className="buy-best">mais barato</span> : null}</b>
                  <small>{l.bought ? "comprado em " : "preço visto em "}{fmtDate(l.date)}{num(l.grams) && num(l.grams) !== 1000 ? ` · ${fmtN(l.grams)} g` : ""}{num(l.price) > 0 && num(l.grams) && num(l.grams) !== 1000 ? ` · ${fmt(perKg(l))}/kg` : ""}</small>
                </div>
                {num(l.price) > 0 && <span className="buy-price">{fmt(l.price)}</span>}
                <button className="neo-bp" onClick={() => open(l.url)}>Comprar ↗</button>
                <button className="neo-bg2 ic danger" title="Excluir link" onClick={() => delLink(l)}>×</button>
              </div>
            );
          })}
        </div>
        {!form.open ? (
          <button className="buy-add" onClick={() => setForm({ ...form, open: true })}>+ Salvar um link novo (cole o link e o preço)</button>
        ) : (
          <div className="buy-form">
            <div style={{ flex: "1 1 260px" }}><L>Link do produto</L><In value={form.url} placeholder="https://..." onChange={(e) => setForm({ ...form, url: e.target.value })} autoFocus /></div>
            <div style={{ flex: "0 0 110px" }}><L>Preço (R$)</L><In type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div style={{ flex: "0 0 90px" }}><L>Gramas</L><In type="number" value={form.grams} onChange={(e) => setForm({ ...form, grams: e.target.value })} /></div>
            <Btn onClick={saveLink}>Salvar link</Btn>
          </div>
        )}

        <div className="buy-h">PESQUISAR AGORA "{buyQuery(f).toUpperCase()}", JÁ ORDENADO PELO MENOR PREÇO</div>
        <div className="buy-grid">
          {buySearches(f).map((s) => (
            <button key={s.name} className="buy-src" onClick={() => open(s.url)}>
              <i style={{ background: s.color }} /><b>{s.name}</b><small>{s.hint}</small><span>↗</span>
            </button>
          ))}
        </div>

        <div className="buy-foot">
          <span>Comprou? Lance a reposição e cole o link da compra.</span>
          <Btn kind="ghost" onClick={() => setModal({ type: "filament", restock: f })}>↻ Repor estoque</Btn>
        </div>
      </div>
    </Modal>
  );
}
