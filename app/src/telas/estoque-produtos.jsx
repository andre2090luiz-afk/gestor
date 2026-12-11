/* Tela estoque-produtos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { PRD_UI } from "../base/acoes-historico.jsx";
import { nichesText, projNiches } from "../base/cores-kits.jsx";
import { BoxSellIc, CalendarIc, FileTextIc, GiftIc, Ic, ImageIcon, Plus, PrintIc, SearchIc, UploadIc, XIc, fmt, fmtDate, fmtN, nowStamp, num, todayISO, uid, useEffect, useRef, useState, fotoUrl } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { DocFooter, DocHeader, PrintFrame } from "./documentos.jsx";
import { Btn, Card, Combo, Empty, In, L, Modal, Row, Sel, askText } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal } from "../ui/numeros.jsx";

/* v5.19: ícones do estoque EC4/EJ2.2 */
const HourglassIc = Ic('<path d="M6 2h12M6 22h12"/><path d="M7 2v4a5 5 0 0 0 10 0V2"/><path d="M7 22v-4a5 5 0 0 1 10 0v4"/>');
const CoinsIc = Ic('<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>');

/* v5.19 EJ2.2: calcula onde a janela fica, perto do card clicado, sem sair da tela */
export function placeEj(anchor, w, h) {
  const vw = window.innerWidth, vh = window.innerHeight, m = 10, gap = 12;
  if (vw < 640 || !anchor) return { mode: "center" };
  const r = anchor.getBoundingClientRect();
  const below = vh - r.bottom - gap - m, above = r.top - gap - m;
  let side = below >= h || below >= above ? "b" : "t";
  let top = side === "b" ? r.bottom + gap : r.top - gap - h;
  top = Math.max(m, Math.min(top, vh - h - m));
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(m, Math.min(left, vw - w - m));
  const ax = Math.max(22, Math.min(w - 22, r.left + r.width / 2 - left));
  const fits = side === "b" ? top >= r.bottom + gap - 1 : top + h <= r.top - gap + 1;
  return { mode: "ctx", top, left, side, ax, arrow: fits };
}

export function Products() {
  const { colorName, data, daysSince, filMap, marginTone, oldestStockDate, projFilaments, projMap, reservedQty, setModal } = useApp();
  const [f, setFS] = useState(PRD_UI.f);
  const setF = (v) => { PRD_UI.f = v; setFS(v); };
  const [sortBy, setSortS] = useState(PRD_UI.sort);
  const setSortBy = (v) => { PRD_UI.sort = v; setSortS(v); };
  const [q, setQS] = useState(PRD_UI.q);
  const setQ = (v) => { PRD_UI.q = v; setQS(v); };
  const [help, setHelp] = useState(false);
  const [pop, setPop] = useState(null); /* { id } do produto aberto na janela EJ2.2 */
  const [pos, setPos] = useState(null);
  const popRef = useRef(null);
  const place = () => {
    if (!pop || !popRef.current) return;
    const a = document.querySelector('.ec4[data-row="' + pop.id + '"]');
    if (!a) { setPop(null); return; }
    const r = a.getBoundingClientRect();
    if (window.innerWidth >= 640 && (r.bottom < 0 || r.top > window.innerHeight)) { setPop(null); return; }
    setPos(placeEj(a, popRef.current.offsetWidth, popRef.current.offsetHeight));
  };
  React.useLayoutEffect(() => { setPos(null); }, [pop && pop.id]);
  React.useLayoutEffect(() => { if (pop && !pos) place(); });
  useEffect(() => {
    if (!pop) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".ej2, .ec4"))) setPop(null); };
    const esc = (e) => { if (e.key === "Escape") { setPop(null); const a = document.querySelector('.ec4[data-row="' + pop.id + '"]'); if (a) a.focus(); } };
    const re = () => place();
    document.addEventListener("mousedown", close); document.addEventListener("touchstart", close, { passive: true }); document.addEventListener("keydown", esc);
    window.addEventListener("resize", re); window.addEventListener("scroll", re, true);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("touchstart", close); document.removeEventListener("keydown", esc); window.removeEventListener("resize", re); window.removeEventListener("scroll", re, true); };
  }, [pop]);
  const all = data.products.filter((p) => num(p.qty) > 0 && projMap[p.projectId]).map((row) => {
    const p = projMap[row.projectId];
    const price = num(p.salePrice) > 0 ? num(p.salePrice) : num(p.cost) * (1 + num(data.settings.defaultMargin) / 100);
    const od = oldestStockDate(row.projectId);
    const age = od ? daysSince(od) : null;
    const res = Math.min(num(row.qty), reservedQty(row.projectId));
    return { row, p, qty: num(row.qty), price, fromMargin: !(num(p.salePrice) > 0), cost: num(p.cost), age, res };
  });
  const parked = all.filter((x) => x.age != null && x.age > 30);
  const nicheCount = {}; all.forEach((x) => projNiches(x.p).forEach((n) => { nicheCount[n] = (nicheCount[n] || 0) + 1; }));
  let list = all.filter((x) => {
    if (q && !x.p.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (f === "__res") return x.res > 0;
    if (f === "__park") return x.age != null && x.age > 30;
    if (f !== "Todos") return projNiches(x.p).includes(f);
    return true;
  });
  list = list.slice().sort((a, b) => sortBy === "nome" ? a.p.name.localeCompare(b.p.name, "pt-BR") : sortBy === "antigos" ? (b.age || 0) - (a.age || 0) : sortBy === "valor" ? b.qty * b.price - a.qty * a.price : b.qty - a.qty);
  const pieces = all.reduce((s, x) => s + x.qty, 0);
  const resTotal = all.reduce((s, x) => s + x.res, 0);
  const costValue = all.reduce((s, x) => s + x.qty * x.cost, 0);
  const saleValue = all.reduce((s, x) => s + x.qty * x.price, 0);
  const parkedVal = parked.reduce((s, x) => s + x.qty * x.price, 0);
  const colorsOf = (p) => {
    const out = []; const seen = new Set();
    const add = (hex, name) => { const k = String(hex || "").toLowerCase(); if (!hex || seen.has(k)) return; seen.add(k); out.push({ hex, name }); };
    projFilaments(p).forEach((y) => { const fl = filMap[y.filamentId]; if (fl) add(fl.colorHex, colorName(fl)); });
    if (p.colorsOn !== false) (p.extraColors || []).forEach((c) => add(c.hex, c.name));
    return out;
  };
  const go = (m) => { setPop(null); setModal(m); };
  /* v5.19 EJ2.2 — janela contextual "Comercial Studio" */
  const ej2 = (x) => {
    const mg = x.price > 0 ? ((x.price - x.cost) / x.price) * 100 : null;
    const cs = colorsOf(x.p);
    const park = x.age != null && x.age > 30;
    const st = pos && pos.mode === "ctx" ? { top: pos.top, left: pos.left } : undefined;
    const cls = "ej2" + (park ? " park" : "") + (!pos ? " measuring" : pos.mode === "center" ? " center" : " ctx s-" + pos.side + (pos.arrow ? "" : " noarrow"));
    return (
      <>
      {pos && pos.mode === "center" && <div className="ej2-dim" onClick={() => setPop(null)} />}
      <div ref={popRef} className={cls} style={st} role="dialog" aria-label={"Detalhes de " + x.p.name}>
        {pos && <i className="glow-run" aria-hidden="true" />}
        {pos && pos.mode === "ctx" && pos.arrow && <i className="ej2-arrow" style={{ left: pos.ax }} />}
        <div className="ej2-hd">
          <span className="ej2-tag">Pronta entrega</span>
          <button className="ej2-x" title="Fechar (Esc)" aria-label="Fechar" onClick={() => setPop(null)}><XIc size={15} /></button>
        </div>
        <div className="ej2-bd">
          <div className="ej2-ph" title="Abrir o projeto" onClick={() => go({ type: "projectView", item: x.p })}>
            {x.p.image ? <><img className="bg" src={fotoUrl(x.p.image)} alt="" aria-hidden="true" /><img src={fotoUrl(x.p.image)} alt={x.p.name} /></> : <div className="noimg"><ImageIcon size={30} /><span>sem foto</span></div>}
          </div>
          <div className="ej2-in">
            <h3>{x.p.name}</h3>
            <div className="ej2-qty">
              {cs.length > 0 && <span className="dots">{cs.slice(0, 6).map((c, i) => <i key={i} style={{ background: c.hex }} title={c.name} />)}{cs.length > 6 && <em>+{cs.length - 6}</em>}</span>}
              <span>{fmtN(x.qty)} un em estoque</span>
            </div>
            {cs.length > 0 && <div className="ej2-cn">{cs.slice(0, 4).map((c) => c.name).filter(Boolean).join(" · ")}{cs.length > 4 ? " …" : ""}</div>}
            <div className="ej2-pr">
              <div><div className="l">PREÇO DE VENDA{x.fromMargin ? " (SUGERIDO)" : ""}</div><div className="v">{fmt(x.price)}</div></div>
              {mg != null && <span className={"mg " + marginTone(mg)}>margem {fmtN(mg, 0)}%</span>}
            </div>
            <div className="ej2-cs">
              <div><span><small>Custo unitário</small><b>{fmt(x.cost)}</b></span></div>
              <div><CoinsIc size={17} /><span><small>Custo total</small><b>{fmt(x.cost * x.qty)}</b></span></div>
            </div>
          </div>
        </div>
        <div className="ej2-ft">
          {x.age != null && <div className="ej2-age"><CalendarIc size={16} />{x.age === 0 ? "Unidade mais antiga entrou hoje" : `Unidade mais antiga há ${x.age} dia${x.age > 1 ? "s" : ""}`}</div>}
          {x.res > 0 && <div className="ej2-res">🔒 {fmtN(x.res)} reservada{x.res > 1 ? "s" : ""} em orçamento{x.res > 1 ? "s" : ""} pendente{x.res > 1 ? "s" : ""}</div>}
          {park && <div className="ej2-park"><HourglassIc size={15} />Parado há mais de 30 dias — vale divulgar</div>}
        </div>
        <div className="ej2-acts">
          <button className="ej2-b sell prd-sell" onClick={() => go({ type: "sell", presetProjectId: x.row.projectId })}><BoxSellIc size={14} />Vender</button>
          <button className="ej2-b prd-gift" title="Dar como brinde — sai do estoque sem gerar receita" onClick={() => go({ type: "sell", presetProjectId: x.row.projectId, presetMode: "brinde" })}><GiftIc size={14} />Brinde</button>
          <button className="ej2-b prd-adj" title="Ajuste manual deste produto" onClick={() => go({ type: "prodAdjust", projectId: x.row.projectId })}><Plus size={14} />Ajustar</button>
          <button className="ej2-b prd-hist" title="Movimentações deste produto" onClick={() => go({ type: "prodHistory", projectId: x.row.projectId })}><FileTextIc size={14} />Histórico</button>
        </div>
      </div>
      </>
    );
  };
  const popItem = pop ? all.find((x) => x.row.id === pop.id) : null;
  return (
    <div className="neo-products">
      <div className="neo-pagehead">
        <span className="neo-code">PRONTA ENTREGA</span><h2>Estoque de produtos</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          <Btn kind="ghost" onClick={() => setModal({ type: "prodHistory" })} disabled={data.projects.length === 0}><FileTextIc size={15} />Movimentações</Btn>
          <Btn kind="ghost" onClick={() => setModal({ type: "prodAdjust" })} disabled={data.projects.length === 0}><UploadIc size={15} />Ajuste manual</Btn>
          <Btn kind="ghost" onClick={() => setModal({ type: "sell", presetMode: "brinde" })} disabled={all.length === 0}><GiftIc size={15} />Dar brinde</Btn>
          <Btn kind="orange" onClick={() => setModal({ type: "sell" })} disabled={all.length === 0}><BoxSellIc size={16} />Vender do estoque</Btn>
        </div>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 Produtos prontos para venda. Eles entram aqui quando você conclui um pedido de "Produção para estoque" na aba Pedidos. Clique num produto para vender, dar de brinde ou ajustar — o produto sai do estoque e a receita entra no financeiro.</div>}
      <div className="neo-ckpis">
        <Reveal className="neo-hud neo-k or" delay={0}><div className="l">Peças prontas</div><div className="v"><CountUp value={pieces} format={(v) => fmtN(Math.round(v)) + " un"} /></div><span className="neo-kd">{all.length} produto{all.length === 1 ? "" : "s"}{resTotal ? ` · ${fmtN(resTotal)} reservada${resTotal > 1 ? "s" : ""}` : ""}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="l">Custo investido</div><div className="v"><CountUp value={costValue} format={fmt} /></div><span className="neo-kd">soma do custo de produção</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={120}><div className="l">Potencial de venda</div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={saleValue} format={fmt} /></div><span className="neo-kd">pelo preço de venda · lucro {fmt(saleValue - costValue)}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={180} onClick={() => parked.length && setF("__park")}><div className="l">Parado há +30 dias</div><div className="v" style={{ color: parked.length ? "var(--t48)" : undefined }}>{parked.length ? `${parked.length} produto${parked.length > 1 ? "s" : ""}` : "nenhum"}</div><span className="neo-kd">{parked.length ? `${fmt(parkedVal)} · vale divulgar` : "estoque girando bem ✓"}</span></Reveal>
      </div>
      <div className="neo-penbar">
        <div className="neo-fchips">
          <button className={"neo-fchip prd-f" + (f === "Todos" ? " on" : "")} data-f="Todos" onClick={() => setF("Todos")}>Todos {all.length}</button>
          {Object.keys(nicheCount).sort().map((n) => <button key={n} className={"neo-fchip prd-f" + (f === n ? " on" : "")} data-f={n} onClick={() => setF(n)}>{n} {nicheCount[n]}</button>)}
          {resTotal > 0 && <button className={"neo-fchip prd-f" + (f === "__res" ? " on" : "")} data-f="__res" onClick={() => setF(f === "__res" ? "Todos" : "__res")}>🔒 Reservados {all.filter((x) => x.res > 0).length}</button>}
          {parked.length > 0 && <button className={"neo-fchip o prd-f" + (f === "__park" ? " on" : "")} data-f="__park" onClick={() => setF(f === "__park" ? "Todos" : "__park")}>⏳ Parados {parked.length}</button>}
        </div>
        <Sel value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: 200, marginLeft: "auto", height: 36, padding: "6px 10px" }} title="Ordenar">
          <option value="qtd">Ordenar: mais peças</option><option value="antigos">Ordenar: mais antigos</option><option value="valor">Ordenar: maior valor</option><option value="nome">Ordenar: nome</option>
        </Sel>
        <div className="neo-search" style={{ marginLeft: 0 }}><SearchIc size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Produto…" />{q && <button onClick={() => setQ("")}>×</button>}</div>
      </div>
      {all.length === 0 ? <Card><Empty icon={BoxSellIc} text="Nenhum produto pronto em estoque" hint='Na aba Pedidos, crie um pedido com destino "Produção para estoque" e conclua — as peças aparecem aqui.' /></Card> : (
        <div className="ec4-grid">
          {list.map((x) => {
            const park = x.age != null && x.age > 30;
            const on = pop && pop.id === x.row.id;
            return (
              <button key={x.row.id} className={"ec4" + (on ? " on" : "") + (park ? " park" : "")} data-row={x.row.id} data-prod={x.row.projectId} aria-expanded={!!on}
                title={`${x.p.name} — ${fmtN(x.qty)} un${park ? ` · parado há ${x.age} dias` : ""}`}
                onClick={() => setPop(on ? null : { id: x.row.id })}>
                <span className={"ec4-ph" + (x.p.image ? "" : " none")}>{x.p.image ? <img src={fotoUrl(x.p.image)} alt="" loading="lazy" decoding="async" /> : <ImageIcon size={26} />}</span>
                <span className="ec4-q">{fmtN(x.qty)} un</span>
                {park && <span className="ec4-park" title={`Parado há ${x.age} dias`}><HourglassIc size={13} /></span>}
                {x.res > 0 && <span className="ec4-rz" title="Tem peças reservadas">🔒</span>}
                <span className="ec4-nm">{x.p.name}</span>
              </button>
            );
          })}
          {list.length === 0 && <div className="neo-empty">Nenhum produto neste filtro.</div>}
        </div>
      )}
      {popItem && ReactDOM.createPortal(ej2(popItem), document.body)}
    </div>
  );
}

export function SellModal({ presetProjectId, presetMode }) {
  const { availableQty, data, payBox, projMap, reservedQty, saveItem, sellFromStock, setModal } = useApp();
  const stockRows = data.products.filter((p) => num(p.qty) > 0 && projMap[p.projectId]);
  const [f, setF] = useState({
    projectId: presetProjectId || (stockRows[0] ? stockRows[0].projectId : ""),
    qty: 1, price: "", unit: "", clientId: "", date: todayISO(), paid: true,
    mode: presetMode === "brinde" ? "brinde" : "venda", giftNote: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const gift = f.mode === "brinde";
  const p = projMap[f.projectId];
  const max = availableQty(f.projectId);
  const resv = reservedQty(f.projectId);
  const sug = p ? (num(p.salePrice) > 0 ? num(p.salePrice) : num(p.cost) * (1 + num(data.settings.defaultMargin) / 100)) * Math.max(1, num(f.qty)) : 0;
  return (
    <Modal title={gift ? "Dar produto como brinde" : "Vender do estoque"} onClose={() => setModal(null)}>
      <div style={{ marginBottom: 12 }}>
        <L>O que vai acontecer com a peça</L>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {[{ v: "venda", t: "Venda para cliente" }, { v: "brinde", t: "Brinde (sem receita)" }].map((op) => {
            const on = f.mode === op.v;
            const ac = op.v === "brinde" ? "#F0605F" : "#14A6A4";
            return (
              <button key={op.v} type="button" onClick={() => setF({ ...f, mode: op.v })}
                style={{ padding: "10px 12px", borderRadius: 10, cursor: "pointer",
                  border: `1px solid ${on ? ac : "#2B3234"}`, background: on ? (op.v === "brinde" ? "var(--t270)" : "var(--t271)") : "var(--t28)",
                  color: on ? (op.v === "brinde" ? "var(--t255)" : "var(--t7)") : "var(--t53)", font: "600 13px Inter,sans-serif" }}>
                {op.t}
              </button>
            );
          })}
        </div>
        {gift && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t86)", marginTop: 6 }}>A peça sai do estoque e nada entra no financeiro: sem faturamento, sem lucro e sem conta a receber.</div>}
      </div>
      <Row cols={1}>
        <div><L>Produto</L>
          <Combo value={f.projectId} onChange={(v) => setF({ ...f, projectId: v })} placeholder="Selecionar produto…"
            options={stockRows.map((r) => ({ value: r.projectId, label: projMap[r.projectId].name, sub: fmtN(r.qty) + " em estoque" + (reservedQty(r.projectId) > 0 ? " · " + fmtN(availableQty(r.projectId)) + " disp." : "") }))} />
        </div>
      </Row>
      {gift ? (
        <Row cols={2}>
          <div><L>Quantidade (máx {fmtN(max)})</L><In type="number" min="1" max={max} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></div>
          <div><L>Motivo do brinde (opcional)</L><In value={f.giftNote} onChange={set("giftNote")} placeholder="ex.: cortesia, amostra, troca" /></div>
        </Row>
      ) : (
      <Row cols={3}>
        <div><L>Quantidade (máx {fmtN(max)})</L><In type="number" min="1" max={max} value={f.qty} onChange={(e) => {
          const q = e.target.value;
          setF({ ...f, qty: q, price: f.unit !== "" && num(f.unit) > 0 ? (num(f.unit) * Math.max(1, num(q))).toFixed(2) : f.price });
        }} /></div>
        <div><L>Valor POR PEÇA (R$)</L><In type="number" step="0.01" value={f.unit} onChange={(e) => {
          const u = e.target.value;
          setF({ ...f, unit: u, price: num(u) > 0 ? (num(u) * Math.max(1, num(f.qty))).toFixed(2) : f.price });
        }} placeholder={p ? (num(p.cost) * (1 + num(data.settings.defaultMargin) / 100)).toFixed(2) : ""} /></div>
        <div><L>Valor TOTAL da venda (R$)</L><In type="number" step="0.01" value={f.price} onChange={(e) => {
          const t = e.target.value;
          setF({ ...f, price: t, unit: num(t) > 0 && num(f.qty) > 0 ? (num(t) / num(f.qty)).toFixed(2) : f.unit });
        }} placeholder={sug ? sug.toFixed(2) : ""} /></div>
      </Row>
      )}
      {p && (
        <div style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "8px 12px", marginBottom: 12, display: "flex", gap: 18, flexWrap: "wrap", font: "400 12.5px Inter,sans-serif", color: "var(--t6)" }}>
          <span>Custo de produção: <b style={{ fontFamily: "'JetBrains Mono',monospace" }}>{fmt(p.cost)}/pç</b>{num(f.qty) > 1 ? ` · total ${fmt(num(p.cost) * num(f.qty))}` : ""}</span>
          {gift
            ? <span>Receita: <b style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--t255)" }}>R$ 0,00</b> · brinde não entra no faturamento</span>
            : num(f.price) > 0 && <span>Lucro da venda: <b style={{ fontFamily: "'JetBrains Mono',monospace", color: num(f.price) - num(p.cost) * num(f.qty) >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(num(f.price) - num(p.cost) * num(f.qty))}</b>{num(f.qty) > 0 ? ` (${fmt((num(f.price) - num(p.cost) * num(f.qty)) / Math.max(1, num(f.qty)))}/pç)` : ""}</span>}
        </div>
      )}
      <Row cols={gift ? 2 : 3}>
        <div><L>Cliente (opcional)</L>
          <div style={{ display: "flex", gap: 8 }}>
            <Sel value={f.clientId} onChange={set("clientId")}>
              <option value="">{gift ? "— sem cliente —" : "— venda avulsa —"}</option>
              {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Sel>
            <Btn small kind="ghost" style={{ whiteSpace: "nowrap" }} onClick={async () => {
              const n = await askText("Nome do novo cliente:");
              if (n && n.trim()) { const c = { id: uid(), name: n.trim(), phone: "", team: "", kids: "", niches: [], notes: "", createdAt: todayISO() }; saveItem("clients", c); setF((x) => ({ ...x, clientId: c.id })); }
            }}><Plus size={13} /></Btn>
          </div>
        </div>
        <div><L>Data</L><In type="date" value={f.date} onChange={set("date")} /></div>
        {!gift && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, paddingBottom: 8 }}>
          <input id="sellpaid" type="checkbox" checked={!!f.paid} onChange={(e) => setF({ ...f, paid: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#14A6A4" }} />
          <label htmlFor="sellpaid" style={{ font: "500 13px Inter,sans-serif", color: "var(--t6)", cursor: "pointer" }}>Pagamento recebido</label>
        </div>
        )}
      </Row>
      {!gift && payBox(f.pay, (v) => setF({ ...f, pay: v }), f.price, f.date)}
      {p && resv > 0 && <div style={{ font: "600 12px Inter,sans-serif", color: "var(--t86)", marginBottom: 10 }}>{fmtN(resv)} un deste produto estão reservadas em orçamento pendente — disponível para venda: {fmtN(max)} un.</div>}
      {p && num(f.qty) > max && <div style={{ font: "600 12px Inter,sans-serif", color: "var(--t251)", marginBottom: 10 }}>Quantidade maior que o disponível ({fmtN(max)} un).</div>}
      <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t4)", marginBottom: 12 }}>
        {gift
          ? 'Ao confirmar: o produto sai do estoque e o brinde fica registrado em Pedidos como "Brinde / Teste" (e no histórico do cliente, se você escolher um). Nenhuma receita é lançada. A matéria-prima não é descontada de novo (já saiu na produção).'
          : 'Ao confirmar: o produto sai do estoque, a venda entra em Pedidos como "Entregue" e soma no faturamento. A matéria-prima não é descontada de novo (já saiu na produção).'}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn kind="orange" style={gift ? { background: "#C4453F" } : undefined} disabled={!f.projectId || !num(f.qty) || num(f.qty) > max || (!gift && !num(f.price))} onClick={async () => { if (await sellFromStock(f)) setModal(null); }}>{gift ? <GiftIc size={15} /> : null}{gift ? "Confirmar brinde" : "Confirmar venda"}</Btn>
      </div>
    </Modal>
  );
}

export function ProdAdjustModal({ presetProject }) {
  const { changeProductStock, data, notify, prodQty, setData, setModal } = useApp();
  const [f, setF] = useState({ projectId: presetProject || (data.projects[0] ? data.projects[0].id : ""), type: "entrada", qty: 1 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title="Ajuste manual do estoque de produtos" onClose={() => setModal(null)}>
      <Row cols={1}>
        <div><L>Produto (projeto)</L>
          <Combo value={f.projectId} onChange={(v) => setF({ ...f, projectId: v })} placeholder="Selecionar produto…"
            options={data.projects.filter((p) => p.active !== false || prodQty(p.id) > 0).map((p) => ({ value: p.id, label: p.name, sub: fmtN(prodQty(p.id)) + " em estoque" }))} />
        </div>
      </Row>
      <Row>
        <div><L>Tipo</L><Sel value={f.type} onChange={set("type")}><option value="entrada">Entrada (+) — peças que já tenho prontas</option><option value="saida">Saída (−) — perda, brinde, correção</option></Sel></div>
        <div><L>Quantidade (un)</L><In type="number" value={f.qty} onChange={set("qty")} /></div>
      </Row>
      <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t4)", marginBottom: 12 }}>Este ajuste não mexe na matéria-prima nem no faturamento — é só contagem de peças prontas.</div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.projectId || !num(f.qty)} onClick={() => {
          const delta = (f.type === "entrada" ? 1 : -1) * num(f.qty);
          setData((d) => {
            const products = changeProductStock(d.products, f.projectId, delta);
            return { ...d, products,
              prodMoves: [...(d.prodMoves || []), { id: uid(), date: todayISO(), ts: nowStamp(), projectId: f.projectId, delta, note: f.type === "entrada" ? "Ajuste manual (entrada)" : "Ajuste manual (saída)" }],
            };
          });
          setModal(null); notify("Estoque de produtos ajustado");
        }}>Registrar</Btn>
      </div>
    </Modal>
  );
}

export function ProdHistoryModal({ presetProject }) {
  const { MOVE_STYLE, data, isDone, prodHistory, projMap, setModal } = useApp();
  const candidates = data.projects.filter((p) => data.orders.some((o) => o.projectId === p.id && isDone(o)) || (data.prodMoves || []).some((m) => m.projectId === p.id));
  const [pid, setPid] = useState(presetProject || (candidates[0] ? candidates[0].id : (data.projects[0] ? data.projects[0].id : "")));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const rows = pid ? prodHistory(pid, from, to) : [];
  const pj = projMap[pid];
  return (
    <Modal title="Movimentações de produto" onClose={() => setModal(null)} wide>
      <Row cols={3}>
        <div><L>Produto</L>
          <Sel value={pid} onChange={(e) => setPid(e.target.value)}>
            {data.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Sel>
        </div>
        <div><L>De (opcional)</L><In type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><L>Até (opcional)</L><In type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </Row>
      {rows.length === 0
        ? <Empty icon={FileTextIc} text="Nenhuma movimentação encontrada" hint="Produções para estoque, vendas do estoque, vendas diretas e ajustes manuais deste produto aparecem aqui." />
        : <div style={{ maxHeight: 380, overflowY: "auto", border: "1px solid #EEF2F2", borderRadius: 10 }}>
            <table>
              <thead><tr><th>Data</th><th>Movimento</th><th>Cliente / detalhe</th><th style={{ textAlign: "right" }}>Qtd</th><th style={{ textAlign: "right" }}>Saldo</th></tr></thead>
              <tbody>
                {rows.map((e) => {
                  const st = MOVE_STYLE[e.kind];
                  return (
                    <tr key={e.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtDate(e.date)}{e.ts ? <span style={{ color: "var(--t282)", fontSize: 11 }}> {e.ts.slice(11, 16)}</span> : ""}</td>
                      <td><span style={{ background: st.bg, color: st.color, borderRadius: 999, padding: "3px 10px", font: "600 11.5px Inter,sans-serif", whiteSpace: "nowrap" }}>{st.icon} {e.label}</span></td>
                      <td style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t290)" }}>{e.detail || "—"}</td>
                      <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, color: st.color }}>{e.kind === "direct" ? "—" : (e.delta > 0 ? "+" : "") + fmtN(e.delta)}</td>
                      <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", color: "#45565A" }}>{fmtN(e.saldo)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>}
      <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t282)", marginTop: 10 }}>
        "Venda direta" = produzida sob demanda e entregue ao cliente sem passar pelo saldo (fica arquivada aqui para consulta). O saldo é acumulado desde o início, independente do filtro de período.
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Fechar</Btn>
        <Btn disabled={!pj || rows.length === 0} onClick={() => setModal({ type: "printProdHistory", projectId: pid, from, to })}><PrintIc size={15} />Gerar PDF</Btn>
      </div>
    </Modal>
  );
}

export function PrintProdHistoryDoc({ projectId, from, to }) {
  const { prodHistory, prodQty, projMap, setModal } = useApp();
  const pj = projMap[projectId];
  const rows = prodHistory(projectId, from, to);
  const period = from || to ? `${from ? fmtDate(from) : "início"} a ${to ? fmtDate(to) : "hoje"}` : "todo o período";
  return (
    <PrintFrame title={`Movimentações — ${pj ? pj.name : ""}`} onClose={() => setModal(null)}>
      <DocHeader docTitle="MOVIMENTAÇÃO DE PRODUTO" docCode={fmtDate(todayISO())} />
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14, font: "400 12.5px Inter,sans-serif", color: "#45565A", flexWrap: "wrap", gap: 8 }}>
        <div><b style={{ font: "700 15px 'Space Grotesk',sans-serif", color: "#22302F" }}>{pj ? pj.name : "—"}</b>{pj && projNiches(pj).length ? ` · ${nichesText(pj)}` : ""}</div>
        <div>Período: <b>{period}</b> · Saldo atual: <b>{fmtN(prodQty(projectId))} un</b></div>
      </div>
      <table>
        <thead><tr><th>Data</th><th>Movimento</th><th>Cliente / detalhe</th><th style={{ textAlign: "right" }}>Qtd</th><th style={{ textAlign: "right" }}>Saldo</th></tr></thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(e.date)}{e.ts ? <span style={{ color: "var(--t282)", fontSize: 11 }}> {e.ts.slice(11, 16)}</span> : ""}</td>
              <td>{e.label}</td>
              <td>{e.detail || "—"}</td>
              <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontWeight: 600, color: e.delta < 0 ? "var(--t283)" : (e.delta > 0 ? "#0A6E6D" : "#B35A00") }}>{e.kind === "direct" ? "—" : (e.delta > 0 ? "+" : "") + fmtN(e.delta)}</td>
              <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmtN(e.saldo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <DocFooter />
    </PrintFrame>
  );
}
