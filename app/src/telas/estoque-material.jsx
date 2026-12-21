/* Tela estoque-material
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { STK_UI } from "../base/acoes-historico.jsx";
import { DEFAULT_FTYPES } from "../base/cores-kits.jsx";
import { EyeIc, Layers, Pencil, Plus, Th, Trash2, UploadIc, WarehouseIc, XIc, addDays, fmt, fmtDate, fmtN, num, sortRows, todayISO, uid, useEffect, useSort, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn, Card, Combo, Empty, In, L, Modal, Row, Sel, askConfirm } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal } from "../ui/numeros.jsx";
import { Carretel, spoolCount } from "../ui/carretel.jsx";
import { ILUS, ilusSrc, guessIllus, matIllus, fileToIllus } from "../ui/ilustracoes.jsx";
import { finTxt, lowTxt, EXTRA_FTYPES, FINISHES, MATERIAIS_GUIA, detectFinish, filMinG, finishInfo, finishOf } from "../base/acabamentos.js";

/* v5.33: etiqueta do acabamento (FOSCO, BRILHO, SEDA...) */
export const FinTag = ({ f }) => { const x = finishInfo(f); return <span className="fin-tag" style={{ background: x.c[0], color: x.c[1], borderColor: x.c[2] }} title={x.l + (f.finish ? "" : " (descoberto pelo nome)")}>{x.tag}</span>; };

/* ícones pequenos do card A2 */
const BoxIc = () => <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 3 4 7v10l8 4 8-4V7z" /><path d="m4 7 8 4 8-4M12 11v10" /></svg>;
const TargetIc = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>;
const CoinsIc = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7"><ellipse cx="10" cy="6" rx="6" ry="2.5" /><path d="M4 6v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6M4 10v4c0 1.4 2.7 2.5 6 2.5" /><ellipse cx="15" cy="15" rx="5" ry="2.2" /><path d="M10 15v3c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3" /></svg>;

/* ================================ ESTOQUE =============================== */
export function Stock() {
  const { data, delItem, filMap, isDone, isPartsProj, lowStock, orderFilaments, partFils, partPrinted, pendingOrdersList, printedOf, projMap, setModal, stockTotal } = useApp();
  const today = todayISO();
  const [view, setViewS] = useState(STK_UI.view);
  const setView = (v) => { STK_UI.view = v; setViewS(v); };
  const [typeF, setTypeS] = useState(STK_UI.type);
  const setTypeF = (v) => { STK_UI.type = v; setTypeS(v); };
  const [sortBy, setSortS] = useState(STK_UI.sort);
  const setSortBy = (v) => { STK_UI.sort = v; setSortS(v); };
  const [finF, setFinS] = useState(STK_UI.fin);
  const setFinF = (v) => { STK_UI.fin = v; setFinS(v); };
  const [mcat, setMcatS] = useState(STK_UI.mcat);
  const setMcat = (v) => { STK_UI.mcat = v; setMcatS(v); };
  const [help, setHelp] = useState(false);
  const [pop, setPop] = useState(null);
  const [showMov, setShowMov] = useState(false);
  const [viewMov, setViewMov] = useState(null);
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!pop && !menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-fpop, .neo-ftile, .neo-qmenu, .neo-qmore"))) { setPop(null); setMenu(null); } };
    const esc = (e) => { if (e.key === "Escape") { setPop(null); setMenu(null); } };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [pop, menu]);
  const sFil = useSort("filamentos");
  const sMat = useSort("materiais");
  const matValue = data.materials.reduce((s, m) => s + num(m.stock) * num(m.unitCost), 0);
  const filValue = data.filaments.reduce((s, f) => s + (num(f.stockG) / Math.max(1, num(f.qtyG))) * num(f.price), 0);
  const allMovements = data.materials.flatMap((m) => (m.movements || []).map((mv) => ({ ...mv, matName: m.name })))
    .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0)).slice(0, 15);
  /* quanto a fila (pedidos em aberto) ainda vai gastar de cada filamento */
  const need = {};
  const addNeed = (fid, g) => { if (fid && g > 0) need[fid] = (need[fid] || 0) + g; };
  pendingOrdersList.filter((o) => !o.fromStock).forEach((o) => {
    const p = projMap[o.projectId]; if (!p) return;
    const qty = num(o.qty);
    if (isPartsProj(p)) p.parts.forEach((pt) => { const left = Math.max(0, qty - partPrinted(o, pt.id)); partFils(p, o, pt).forEach((x) => addNeed(x.filamentId, x.grams * left)); });
    else { const left = Math.max(0, qty - printedOf(o)); orderFilaments(p, o).forEach((x) => addNeed(x.filamentId, num(x.grams) * left)); }
  });
  /* ritmo de uso: impressoes (e pedidos concluidos sem registro) dos ultimos 30 dias */
  const used30 = {};
  const from30 = addDays(today, -29);
  data.orders.filter((o) => !o.fromStock).forEach((o) => {
    const p = projMap[o.projectId]; if (!p) return;
    const prints = (o.prints || []).filter((x) => x.date && x.date >= from30);
    if (prints.length) {
      prints.forEach((pr) => {
        if (isPartsProj(p)) p.parts.filter((pt) => !pr.partId || pr.partId === pt.id).forEach((pt) => partFils(p, o, pt).forEach((x) => { used30[x.filamentId] = (used30[x.filamentId] || 0) + x.grams * num(pr.qty); }));
        else orderFilaments(p, o).forEach((x) => { used30[x.filamentId] = (used30[x.filamentId] || 0) + num(x.grams) * num(pr.qty); });
      });
    } else if (isDone(o) && o.processed && o.date >= from30 && !(o.prints || []).length) {
      orderFilaments(p, o).forEach((x) => { used30[x.filamentId] = (used30[x.filamentId] || 0) + num(x.grams) * num(o.qty); });
    }
  });
  const totalNeed = Object.values(need).reduce((s, g) => s + g, 0);
  const shortIds = Object.keys(need).filter((fid) => filMap[fid] && need[fid] > num(filMap[fid].stockG) + 0.01);
  const totalUse30 = Object.values(used30).reduce((s, g) => s + g, 0);
  const daysLeftAll = totalUse30 > 0 ? (stockTotal / (totalUse30 / 30)) : null;
  const durTxt = (days) => (days == null ? null : days < 14 ? `~${Math.max(1, Math.round(days))} dia${Math.round(days) > 1 ? "s" : ""}` : days < 60 ? `~${Math.round(days / 7)} semanas` : `~${Math.round(days / 30)} meses`);
  const types = [...new Set(data.filaments.map((f) => String(f.type || "").trim()).filter(Boolean))].sort();
  const lowIds = new Set(lowStock.map((f) => f.id));
  let fils = data.filaments.filter((f) => typeF === "Todos" || (typeF === "__low" ? lowIds.has(f.id) || shortIds.includes(f.id) : String(f.type || "").trim() === typeF));
  /* v5.33: filtro por acabamento (fosco, brilho, seda...) */
  const finCount = {}; data.filaments.forEach((f) => { const k = finishOf(f); finCount[k] = (finCount[k] || 0) + 1; });
  if (finF) fils = fils.filter((f) => finishOf(f) === finF);
  fils = fils.slice().sort((a, b) => sortBy === "nome" ? (a.name || "").localeCompare(b.name || "", "pt-BR") : sortBy === "tipo" ? (String(a.type).localeCompare(String(b.type)) || (a.name || "").localeCompare(b.name || "")) : sortBy === "mais" ? num(b.stockG) - num(a.stockG) : (num(a.stockG) / Math.max(1, num(a.qtyG))) - (num(b.stockG) / Math.max(1, num(b.qtyG))));
  const fcard = (f) => {
    const pct = Math.min(100, (num(f.stockG) / Math.max(1, num(f.qtyG))) * 100);
    const low = lowIds.has(f.id);
    const nd = need[f.id] || 0;
    const short = nd > num(f.stockG) + 0.01;
    const perWeek = (used30[f.id] || 0) / 30 * 7;
    const days = perWeek > 0 ? num(f.stockG) / (perWeek / 7) : null;
    const perKg = (num(f.price) / Math.max(1, num(f.qtyG))) * 1000;
    return (
      <div className={"neo-fcard" + (low ? " low" : short ? " need" : "")}>
        <button className="neo-mx sm" title="Fechar" onClick={() => setPop(null)}><XIc size={14} /></button>
        <Carretel f={f} pct={pct} capG={f.qtyG} low={low} size={150} />
        <div className="nm">{f.name}</div>
        <div className="fin-row">{f.type && <span className="ty">{f.type}</span>}<FinTag f={f} /></div>
        <div className="g">{fmtN(f.stockG)} g <span>de {fmtN(f.qtyG)} g</span></div>
        <div className="info">
          {low && <><span className="r">⚠ acabando (aviso em {fmtN(filMinG(f, data.settings))} g)</span><br /></>}
          fila precisa: {nd > 0 ? (short ? <span className="w">{fmtN(nd)} g · falta {fmtN(nd - num(f.stockG))} g</span> : <span className="ok">{fmtN(nd)} g ✓</span>) : <span className="ok">0 g</span>}<br />
          {perWeek > 0 ? <>uso ~{fmtN(perWeek)} g/semana · <span className={days < 21 ? "w" : ""}>dura {durTxt(days)}</span></> : "sem uso nos últimos 30 dias"}<br />
          {fmt(perKg)}/kg
        </div>
        <div className="neo-oacts" style={{ justifyContent: "center", marginTop: 10 }}>
          <button className={(low || short ? "neo-bp" : "neo-bg2") + " stk-restock"} onClick={() => { setPop(null); setModal({ type: "filament", restock: f }); }}>↻ Repor</button>
          <button className="neo-bg2" title="Ver onde comprar (links salvos e busca nas lojas)" onClick={() => { setPop(null); setModal({ type: "buy", filamentId: f.id }); }}>🛒 Onde comprar</button>
          <button className="neo-bg2 ic" title="Editar" onClick={() => { setPop(null); setModal({ type: "filament", item: f }); }}><Pencil size={13} /></button>
          <button className="neo-bg2 ic danger stk-del" title="Excluir" onClick={async () => { setPop(null); if (await askConfirm(`Excluir "${f.name}"?`)) delItem("filaments", f.id); }}><Trash2 size={13} /></button>
        </div>
      </div>
    );
  };
  const mats = data.materials.filter((m) => mcat === "Todos" || (mcat === "__low" ? num(m.stock) <= num(m.minStock) : m.category === mcat));
  const mcats = [...new Set(data.materials.map((m) => m.category).filter(Boolean))];
  const matIcon = (m) => (/embal|caixa|saco|saquinho/i.test((m.category || "") + " " + m.name) ? "📦" : /im[ãa]/i.test(m.name) ? "🧲" : /argola|chaveir|corrente/i.test(m.name) ? "🔗" : /led|luz|fio/i.test(m.name) ? "💡" : "🔩");
  const lowMatN = data.materials.filter((m) => num(m.stock) <= num(m.minStock)).length;
  return (
    <div className="neo-stock">
      <div className="neo-pagehead">
        <span className="neo-code">ESTOQUE</span><h2>Matéria-prima</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          <Btn kind="ghost" onClick={() => setModal({ type: "movement" })} disabled={data.materials.length === 0}><UploadIc size={15} />Entrada / Saída manual</Btn>
          <Btn kind="ghost" onClick={() => setModal({ type: "filament" })}><Plus size={15} />Filamento (manual)</Btn>
          <Btn kind="ghost" onClick={() => setModal({ type: "material" })}><Plus size={15} />Material (manual)</Btn>
        </div>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 As compras lançadas em Investimentos (Filamento, Material, Embalagem) entram aqui automaticamente. Os botões acima servem para cadastro manual do que você já tinha antes, ajustes e correções. Clique num carretel para ver os detalhes.</div>}
      <div className="neo-ckpis">
        <Reveal className="neo-hud neo-k or" delay={0}><div className="l">Valor em estoque</div><div className="v"><CountUp value={matValue + filValue} format={fmt} /></div><span className="neo-kd">{fmt(filValue)} filamentos · {fmt(matValue)} materiais</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="l">Filamento disponível</div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={stockTotal / 1000} format={(v) => fmtN(v, 2) + " kg"} /></div><span className="neo-kd">{data.filaments.length} carretéis{daysLeftAll != null ? ` · dura ${durTxt(daysLeftAll)} no ritmo atual` : ""}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={120}><div className="l">A fila precisa de</div><div className="v"><CountUp value={totalNeed / 1000} format={(v) => fmtN(v, 2) + " kg"} /></div><span className={"neo-kd" + (shortIds.length ? " o" : "")}>{shortIds.length ? `${shortIds.length} cor${shortIds.length > 1 ? "es" : ""} sem filamento suficiente` : totalNeed > 0 ? "todas as cores dão ✓" : "nenhum pedido em aberto"}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={180}><div className="l">Alertas</div><div className="v" style={{ color: lowStock.length + lowMatN ? "var(--t102)" : "var(--t7)" }}><CountUp value={lowStock.length + lowMatN} /></div><span className="neo-kd">{lowStock.length + lowMatN ? `${lowStock.length} filamento${lowStock.length === 1 ? "" : "s"} · ${lowMatN} ${lowMatN === 1 ? "material" : "materiais"} para repor` : "tudo abastecido"}</span></Reveal>
      </div>

      <div className="neo-penbar">
        <span className="neo-code">FILAMENTOS</span><b className="neo-sect">Carretéis</b>
        <div className="neo-seg sm">{[["spools", "Carretéis"], ["table", "Tabela"]].map(([k, l]) => <button key={k} className={"stk-view" + (view === k ? " on" : "")} data-v={k} onClick={() => setView(k)}>{l}</button>)}</div>
        <div className="neo-fchips">
          <button className={"neo-fchip stk-type" + (typeF === "Todos" ? " on" : "")} data-t="Todos" onClick={() => setTypeF("Todos")}>Todos {data.filaments.length}</button>
          {types.map((t) => <button key={t} className={"neo-fchip stk-type" + (typeF === t ? " on" : "")} data-t={t} onClick={() => setTypeF(t)}>{t} {data.filaments.filter((f) => String(f.type || "").trim() === t).length}</button>)}
          {FINISHES.filter((x) => finCount[x.k]).length > 1 && <><span className="fin-sep" />{FINISHES.filter((x) => finCount[x.k]).map((x) => <button key={x.k} className={"neo-fchip stk-fin" + (finF === x.k ? " on" : "")} data-fin={x.k} title={x.l} onClick={() => setFinF(finF === x.k ? "" : x.k)}><i className="fin-dot" style={{ background: x.c[1] }} />{x.tag.charAt(0) + x.tag.slice(1).toLowerCase()} {finCount[x.k]}</button>)}</>}
          {(lowStock.length > 0 || shortIds.length > 0) && <button className={"neo-fchip r stk-type" + (typeF === "__low" ? " on" : "")} data-t="__low" onClick={() => setTypeF(typeF === "__low" ? "Todos" : "__low")}>⚠ Baixos {new Set([...lowStock.map((f) => f.id), ...shortIds]).size}</button>}
        </div>
        {view === "spools" && <Sel value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: 225, marginLeft: "auto", height: 36, padding: "6px 10px" }} title="Ordenar">
          <option value="menos">Ordenar: menos estoque</option><option value="mais">Ordenar: mais estoque</option><option value="nome">Ordenar: nome</option><option value="tipo">Ordenar: tipo</option>
        </Sel>}
      </div>

      {data.filaments.length === 0 ? <Card><Empty icon={Layers} text="Nenhum filamento cadastrado" hint="Lance a compra na aba Investimentos (categoria Filamento) que o carretel entra aqui sozinho." /></Card>
        : view === "spools" ? (
          <div className="neo-fgrid">
            {fils.map((f, i) => {
              const pct = Math.min(100, (num(f.stockG) / Math.max(1, num(f.qtyG))) * 100);
              const low = lowIds.has(f.id);
              const short = (need[f.id] || 0) > num(f.stockG) + 0.01;
              return (
                <div key={f.id} className="neo-fcell">
                  <button className={"neo-ftile" + (low ? " low" : short ? " need" : "") + (pop && pop.id === f.id ? " on" : "")} data-fil={f.id} title={`${f.name} — clique para ver detalhes`}
                    onClick={(e) => { if (pop && pop.id === f.id) { setPop(null); return; } const r = e.currentTarget.getBoundingClientRect(); setPop({ id: f.id, align: r.left + 260 > window.innerWidth ? "r" : r.left < 280 ? "l" : "c", up: r.top + 380 > window.innerHeight && r.top > 380 }); }}>
                    {(low || short) && <span className="neo-falert" title={low ? `Acabando: abaixo de ${fmtN(filMinG(f, data.settings))} g` : "A fila precisa de mais do que tem"}>⚠</span>}
                    {spoolCount(f.qtyG) > 1 && <span className="neo-fqty" title={`${spoolCount(f.qtyG)} carretéis (${fmtN(f.qtyG)} g comprados)`}>×{spoolCount(f.qtyG)}</span>}
                    <Carretel f={f} pct={pct} capG={f.qtyG} low={low} />
                    <b>{f.name}</b><FinTag f={f} /><small>{fmtN(f.stockG)} g{low && <span className="fin-acab"> · acabando</span>}</small>
                  </button>
                  {pop && pop.id === f.id && <div className={"neo-fpop a-" + pop.align + (pop.up ? " up" : "")}>{fcard(f)}</div>}
                </div>
              );
            })}
            {fils.length === 0 && <div className="neo-empty">Nenhum carretel neste filtro.</div>}
          </div>
        ) : (
          <div className="neo-otbl">
            <div style={{ overflowX: "auto" }}>
              <table className="neo-otable">
                <thead><tr><Th s={sFil} col="name">Filamento</Th><Th s={sFil} col="type">Tipo</Th><Th s={sFil} col="fin">Acabamento</Th><Th s={sFil} col="color">Cor</Th><Th s={sFil} col="qtyG">Comprado</Th><Th s={sFil} col="stockG">Estoque</Th><th>Fila precisa</th><Th s={sFil} col="price">Preço</Th><Th s={sFil} col="perKg">R$/kg</Th><th /></tr></thead>
                <tbody>
                  {sortRows(fils, sFil, { name: (x) => x.name, type: (x) => x.type, fin: (x) => finishInfo(x).l, color: (x) => x.color, qtyG: (x) => num(x.qtyG), stockG: (x) => num(x.stockG), price: (x) => num(x.price), perKg: (x) => (num(x.price) / Math.max(1, num(x.qtyG))) * 1000 }).map((x) => {
                    const pct = Math.min(100, (num(x.stockG) / Math.max(1, num(x.qtyG))) * 100);
                    const low = lowIds.has(x.id);
                    const nd = need[x.id] || 0;
                    return (
                      <tr key={x.id}>
                        <td style={{ fontWeight: 600 }}>{x.name}</td>
                        <td>{x.type}</td>
                        <td><FinTag f={x} /></td>
                        <td><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 13, height: 13, borderRadius: 4, background: x.colorHex || "var(--t267)", border: "1px solid rgba(255,255,255,.2)" }} />{x.color}</span></td>
                        <td className="neo-on" style={{ textAlign: "left" }}>{fmtN(x.qtyG)}g</td>
                        <td style={{ minWidth: 130 }}>
                          <div style={{ font: "600 12.5px 'JetBrains Mono',monospace", color: low ? "var(--t84)" : "var(--t36)" }}>{fmtN(x.stockG)}g {low && "⚠"}</div>
                          <div style={{ height: 5, background: "var(--t97)", borderRadius: 99, marginTop: 3 }}><div style={{ height: 5, width: `${pct}%`, background: low ? "#FF6B6B" : "#3FD1CE", borderRadius: 99, boxShadow: `0 0 6px ${low ? "var(--t112)" : "var(--t19)"}` }} /></div>
                        </td>
                        <td className="neo-on" style={{ textAlign: "left", color: nd > num(x.stockG) ? "var(--t48)" : "var(--t18)" }}>{nd > 0 ? `${fmtN(nd)}g` : "—"}</td>
                        <td className="neo-on" style={{ textAlign: "left" }}>{fmt(x.price)}</td>
                        <td className="neo-on" style={{ textAlign: "left" }}>{fmt((num(x.price) / Math.max(1, num(x.qtyG))) * 1000)}</td>
                        <td><div className="neo-oico">
                          <button className="neo-bg2" title="Repor estoque (nova compra)" onClick={() => setModal({ type: "filament", restock: x })}>↻ Repor</button>
                          <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "filament", item: x })}><Pencil size={13} /></button>
                          <button className="neo-bg2 ic danger" title="Excluir" onClick={async () => { if (await askConfirm(`Excluir "${x.name}"?`)) delItem("filaments", x.id); }}><Trash2 size={13} /></button>
                        </div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      <div className="neo-penbar" style={{ marginTop: 22 }}>
        <span className="neo-code">MATERIAIS</span><b className="neo-sect">Materiais e embalagens</b>
        <div className="neo-fchips">
          <button className={"neo-fchip" + (mcat === "Todos" ? " on" : "")} onClick={() => setMcat("Todos")}>Todos {data.materials.length}</button>
          {mcats.map((c) => <button key={c} className={"neo-fchip" + (mcat === c ? " on" : "")} onClick={() => setMcat(c)}>{c} {data.materials.filter((m) => m.category === c).length}</button>)}
          {lowMatN > 0 && <button className={"neo-fchip r" + (mcat === "__low" ? " on" : "")} onClick={() => setMcat(mcat === "__low" ? "Todos" : "__low")}>⚠ Repor {lowMatN}</button>}
        </div>
        <button className={"neo-bg2 stk-mov" + (showMov ? " on" : "")} style={{ marginLeft: "auto" }} onClick={() => setShowMov(!showMov)}>Últimas movimentações</button>
      </div>
      {showMov && (
        <div className="neo-hud" style={{ marginBottom: 12 }}>
          {allMovements.length === 0 ? <div className="neo-empty">As entradas e saídas de materiais aparecerão aqui.</div> : (
            <div className="neo-tline">
              {allMovements.map((mv) => <div key={mv.id} className="print-row"><span className="d">{fmtDate(mv.date).slice(0, 5)}</span><b style={{ color: mv.type === "entrada" ? "var(--t7)" : "var(--t84)" }}>{mv.type === "entrada" ? "+" : "−"}{fmtN(mv.qty)}</b><span>{mv.matName}</span><span className="pr">{mv.note}</span></div>)}
            </div>
          )}
        </div>
      )}
      {data.materials.length === 0 ? <Card><Empty icon={WarehouseIc} text="Nenhum material no estoque" hint="Lance a compra na aba Investimentos (Material/Embalagem, com unidades) que o item entra aqui sozinho." /></Card> : (
        <div className="neo-mgrid">
          {mats.map((m, i) => {
            /* v5.15 card A2 — mesmas regras de antes: REPOR quando estoque <= mínimo; barra com referência max(estoque, 3x mínimo) */
            const st = num(m.stock), mn = num(m.minStock);
            const low = st <= mn;
            const ref = Math.max(st, mn * 3, 1);
            const lv = st <= 0 ? "zero" : low ? "low" : st <= mn * 2 ? "near" : "ok";
            const seg = st <= 0 ? 0 : Math.max(1, Math.round((st / ref) * 10));
            const minSeg = Math.min(10, Math.round((mn / ref) * 10));
            const img = matIllus(m);
            return (
              <Reveal key={m.id} className={"neo-mcard a2 lv-" + lv + (low ? " low" : "") + (viewMov === m.id ? " open" : "")} delay={Math.min(i, 9) * 35} style={menu === m.id ? { zIndex: 30 } : undefined} title={m.name}>
                <div className="a2-top">
                  <div className={"a2-niche" + (img ? "" : " noimg")}>{img ? <img src={img} alt="" loading="lazy" draggable="false" /> : <span>{matIcon(m)}</span>}</div>
                  <div className="a2-info">
                    <div className="a2-head"><b>{m.name}</b><span className={"st " + lv}>{lv === "zero" ? "ZERADO" : low ? "REPOR" : lv === "near" ? "ATENÇÃO" : "OK"}</span></div>
                    <small>{m.category || "Material"} · {fmt(m.unitCost)}/un</small>
                    <div className="a2-qty"><span className="l"><BoxIc />Estoque</span><strong>{fmtN(st)} <em>un</em></strong></div>
                  </div>
                </div>
                <div className="a2-cols">
                  <div><TargetIc /><span>Mínimo<b>{fmtN(mn)}</b></span></div>
                  <div><CoinsIc /><span>Valor<b>{fmt(st * num(m.unitCost))}</b></span></div>
                </div>
                <div className="a2-bar" title={`${fmtN(st)} un · mínimo ${fmtN(mn)}`}>{Array.from({ length: 10 }, (_, k) => <i key={k} className={(k < seg ? "on" : "") + (k === minSeg - 1 ? " mk" : "")} />)}</div>
                <div className="neo-oacts left">
                  <button className={"neo-bg2 a2-hist" + (viewMov === m.id ? " on" : "")} onClick={() => setViewMov(viewMov === m.id ? null : m.id)}><EyeIc size={13} />Histórico</button>
                  <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "material", item: m })}><Pencil size={13} /></button>
                  <button className={"neo-bg2 ic" + (low ? " buy-hot" : "")} title="Onde comprar (links salvos)" onClick={() => setModal({ type: "buy", materialId: m.id })}>🛒</button>
                  <button className={"neo-bg2 ic neo-qmore" + (menu === m.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === m.id ? null : m.id)}>⋯</button>
                  {menu === m.id && <div className="neo-qmenu"><button className="r" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir "${m.name}" do estoque?`)) delItem("materials", m.id); }}><Trash2 size={13} />Excluir</button></div>}
                </div>
                {viewMov === m.id && (
                  <div className="neo-tline a2-tline">
                    {(m.movements || []).length === 0 ? <div className="neo-prog-t mut">Sem movimentações registradas.</div>
                      : (m.movements || []).slice(0, 12).map((mv) => <div key={mv.id} className={"print-row " + (mv.type === "entrada" ? "in" : "out")}><span className="d">{fmtDate(mv.date).slice(0, 5)}</span><b style={{ color: mv.type === "entrada" ? "var(--t7)" : "var(--t84)" }}>{mv.type === "entrada" ? "+" : "−"}{fmtN(mv.qty)}</b><span className="pr">{mv.note}</span></div>)}
                  </div>
                )}
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FilamentModal({ item, restock }) {
  const { data, notify, saveItem, setModal } = useApp();
  const ftypes0 = data.settings.ftypes || DEFAULT_FTYPES;
  const [mode, setMode] = useState(item ? "edit" : restock ? "repor" : (data.filaments.length > 0 ? "ask" : "new"));
  const [f, setF] = useState(item || { id: uid(), name: "", type: ftypes0[0] || "PLA", color: "", colorHex: "#14A6A4", qtyG: 1000, stockG: 1000, price: "" });
  /* v5.33: tipos novos (PLA+, alta velocidade, Nylon, PC) aparecem mesmo se a lista salva for antiga */
  const ftypes = [...ftypes0, ...EXTRA_FTYPES.filter((t) => !ftypes0.some((x) => String(x).toLowerCase() === t.toLowerCase())), ...(f.type && !ftypes0.includes(f.type) && !EXTRA_FTYPES.includes(f.type) ? [f.type] : [])];
  const [guia, setGuia] = useState(false);
  const [launch, setLaunch] = useState(true);
  const [rep, setRep] = useState({ filamentId: restock ? restock.id : (data.filaments[0] ? data.filaments[0].id : ""), grams: 1000, value: "", link: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const perG = num(f.price) / Math.max(1, num(f.qtyG));
  const target = data.filaments.find((x) => x.id === rep.filamentId);
  const newQtyG = target ? num(target.qtyG) + num(rep.grams) : 0;
  const newPrice = target ? num(target.price) + num(rep.value) : 0;
  const avgKg = newQtyG > 0 ? (newPrice / newQtyG) * 1000 : 0;
  if (mode === "ask") {
    return (
      <Modal title="Cadastrar filamento" onClose={() => setModal(null)}>
        <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 14 }}>Você comprou um filamento que <b>já está cadastrado</b> ou é um <b>modelo novo</b>?</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button onClick={() => setMode("repor")} style={{ border: "2px solid var(--t235)", background: "var(--t68)", borderRadius: 12, padding: "16px 12px", cursor: "pointer", textAlign: "left" }}>
            <div style={{ font: "700 14px 'Space Grotesk',sans-serif", color: "var(--t7)", marginBottom: 4 }}>🔄 Repor existente</div>
            <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t268)" }}>Soma no filamento já cadastrado e recalcula o custo médio. Sem linha duplicada.</div>
          </button>
          <button onClick={() => setMode("new")} style={{ border: "2px solid var(--t5)", background: "var(--t28)", borderRadius: 12, padding: "16px 12px", cursor: "pointer", textAlign: "left" }}>
            <div style={{ font: "700 14px 'Space Grotesk',sans-serif", color: "var(--t36)", marginBottom: 4 }}>✨ Modelo novo</div>
            <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t4)" }}>Marca, tipo ou cor que ainda não existe no estoque.</div>
          </button>
        </div>
      </Modal>
    );
  }
  if (mode === "repor") {
    return (
      <Modal title="Repor filamento existente" onClose={() => setModal(null)}>
        <Row cols={1}>
          <div><L>Filamento</L>
            <Combo value={rep.filamentId} onChange={(v) => setRep({ ...rep, filamentId: v })} placeholder="Selecionar filamento…"
              options={data.filaments.map((x) => ({ value: x.id, label: x.name, sub: x.type + " " + (x.color || "") + finTxt(x) + lowTxt(x, data.settings) + " · " + fmtN(x.stockG) + "g" }))} />
          </div>
        </Row>
        <Row>
          <div><L>Gramas compradas (g)</L><In type="number" value={rep.grams} onChange={(e) => setRep({ ...rep, grams: e.target.value })} /></div>
          <div><L>Valor pago nesta compra (R$)</L><In type="number" step="0.01" value={rep.value} onChange={(e) => setRep({ ...rep, value: e.target.value })} /></div>
        </Row>
        {/* v5.10 (teste): link da compra fica guardado no filamento e aparece em "Onde comprar" */}
        <div style={{ marginBottom: 12 }}><L>Link da compra (opcional)</L><In value={rep.link} placeholder="cole aqui o link da Shopee, Mercado Livre..." onChange={(e) => setRep({ ...rep, link: e.target.value })} /></div>
        {target && num(rep.grams) > 0 && (
          <div style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "10px 12px", marginBottom: 12, font: "400 12.5px Inter,sans-serif", color: "#2A4A4A", lineHeight: 1.6 }}>
            <b style={{ color: "var(--t7)" }}>Prévia:</b> {target.name} ficará com <b>{fmtN(num(target.stockG) + num(rep.grams))}g em estoque</b> ({fmtN(newQtyG)}g compradas no total, {fmt(newPrice)} pagos).<br />
            Custo médio ponderado: <b style={{ color: "var(--t7)" }}>{fmt(avgKg)}/kg</b>{num(rep.value) > 0 && num(target.qtyG) > 0 ? ` (antes: ${fmt(num(target.price) / num(target.qtyG) * 1000)}/kg)` : ""}
          </div>
        )}
        <label style={{ display: "flex", gap: 9, alignItems: "flex-start", background: "var(--t68)", border: "1px dashed var(--t269)", borderRadius: 10, padding: "10px 12px", marginBottom: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={launch} onChange={(e) => setLaunch(e.target.checked)} style={{ width: 16, height: 16, accentColor: "#14A6A4", marginTop: 1 }} />
          <span style={{ font: "400 12.5px Inter,sans-serif", color: "#2A4A4A" }}>
            <b style={{ color: "var(--t7)" }}>Lançar {num(rep.value) > 0 ? fmt(rep.value) : "o valor pago"} como gasto em Investimentos</b><br />
            <span style={{ color: "var(--t268)" }}>Desmarque se essa compra já foi lançada lá.</span>
          </span>
        </label>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <Btn kind="ghost" onClick={() => setMode(item ? "edit" : "ask")}>← Voltar</Btn>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
            <Btn disabled={!target || !num(rep.grams)} onClick={() => {
              const link = String(rep.link || "").trim();
              const buyLinks = /^https?:\/\//i.test(link) ? [...(target.buyLinks || []), { id: uid(), url: link, price: num(rep.value), grams: num(rep.grams) || 1000, date: todayISO(), bought: true }] : target.buyLinks;
              saveItem("filaments", { ...target, qtyG: newQtyG, stockG: num(target.stockG) + num(rep.grams), price: newPrice, ...(buyLinks ? { buyLinks } : {}) });
              if (launch && num(rep.value) > 0) {
                saveItem("expenses", { id: uid(), date: todayISO(), category: "Filamento", desc: `Reposição: ${target.name} (${fmtN(rep.grams)}g)`, value: num(rep.value), units: num(rep.grams), filamentId: target.id });
                notify("Estoque reposto e gasto lançado em Investimentos");
              } else notify("Estoque reposto — custo médio atualizado");
              setModal(null);
            }}>Repor estoque</Btn>
          </div>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={item ? "Editar filamento" : "Cadastrar filamento (manual)"} onClose={() => setModal(null)} wide={guia}>
      <div className={guia ? "fil-guia-grid" : ""}><div>
      <Row cols={1}><div><L>Nome do filamento</L><In value={f.name} onChange={set("name")} placeholder="ex: Voolt PLA Verde" /></div></Row>
      <Row>
        <div><L>Tipo</L><Sel value={f.type} onChange={set("type")}>{ftypes.map((t) => <option key={t}>{t}</option>)}</Sel></div>
        <div><L>Cor</L>
          <div style={{ display: "flex", gap: 8 }}>
            <input type="color" value={f.colorHex} onChange={set("colorHex")} style={{ width: 42, height: 38, border: "1px solid var(--t51)", borderRadius: 8, padding: 2, background: "var(--t28)", cursor: "pointer" }} />
            <In value={f.color} onChange={set("color")} placeholder="ex: Verde" />
          </div>
        </div>
      </Row>
      <FinishPicker f={f} setF={setF} guia={guia} setGuia={setGuia} />
      <Row>
        <div><L>Quantidade comprada (g)</L><In type="number" value={f.qtyG} onChange={set("qtyG")} /></div>
        <div><L>Estoque atual (g)</L><In type="number" value={f.stockG} onChange={set("stockG")} /></div>
      </Row>
      <Row>
        <div><L>Valor pago (R$)</L><In type="number" value={f.price} onChange={set("price")} /></div>
        <div><L>Custo por kg / por grama</L><In disabled value={`${fmt(perG * 1000)} · ${fmt(perG)}/g`} style={{ background: "var(--t100)" }} /></div>
      </Row>
      <Row>
        <div><L>Avisar quando ficar abaixo de (g)</L><In type="number" step="50" value={f.minG || ""} placeholder={`${fmtN(data.settings.lowStockG)} (o aviso geral)`} onChange={set("minG")} /></div>
        <div style={{ font: "400 12px/1.5 Inter,sans-serif", color: "var(--t268)", alignSelf: "end", paddingBottom: 6 }}>Quando o estoque passar disso, o carretel fica com ⚠ e "acabando". Em branco = usa o aviso geral das Configurações.</div>
      </Row>
      {!item && (
        <label style={{ display: "flex", gap: 9, alignItems: "flex-start", background: "var(--t68)", border: "1px dashed var(--t269)", borderRadius: 10, padding: "10px 12px", marginBottom: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={launch} onChange={(e) => setLaunch(e.target.checked)} style={{ width: 16, height: 16, accentColor: "#14A6A4", marginTop: 1 }} />
          <span style={{ font: "400 12.5px Inter,sans-serif", color: "#2A4A4A" }}>
            <b style={{ color: "var(--t7)" }}>Lançar {num(f.price) > 0 ? fmt(f.price) : "o valor pago"} como gasto em Investimentos</b><br />
            <span style={{ color: "var(--t268)" }}>Entra como "Filamento" no mês de hoje e conta no Financeiro (e no Resultado). Desmarque se essa compra já foi lançada lá.</span>
          </span>
        </label>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <div>{!item && data.filaments.length > 0 && <Btn kind="ghost" onClick={() => setMode("ask")}>← Voltar</Btn>}</div>
        <div style={{ display: "flex", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.name} onClick={() => {
          saveItem("filaments", { ...f });
          if (!item && launch && num(f.price) > 0) {
            saveItem("expenses", { id: uid(), date: todayISO(), category: "Filamento", desc: `Compra: ${f.name}`, value: num(f.price), units: num(f.qtyG), filamentId: f.id });
            notify("Filamento salvo e gasto lançado em Investimentos");
          } else notify("Filamento salvo");
          setModal(null);
        }}>Salvar filamento</Btn>
        </div>
      </div>
      </div>{guia && <FilGuia onClose={() => setGuia(false)} />}</div>
    </Modal>
  );
}

/* v5.33 — campo Acabamento com explicação da opção escolhida */
function FinishPicker({ f, setF, guia, setGuia }) {
  const auto = detectFinish(f);
  const cur = finishOf(f);
  const x = FINISHES.find((y) => y.k === cur);
  return (
    <div className="fin-pick">
      <div className="fin-pick-h"><L>Acabamento</L><button type="button" className={"fin-guia-btn" + (guia ? " on" : "")} onClick={() => setGuia(!guia)}>? Guia de filamentos</button></div>
      <div className="fin-chips">
        {FINISHES.map((y) => <button type="button" key={y.k} className={"fin-chip" + (cur === y.k ? " on" : "")} data-fin={y.k} onClick={() => setF({ ...f, finish: y.k === auto ? "" : y.k })}><span>{y.e}</span>{y.l}</button>)}
      </div>
      <div className="fin-help">
        <b>{x.l}:</b> {x.d} <b>Bom para:</b> {x.bom}{x.cuid && <> <b>Atenção:</b> {x.cuid}</>}
        {x.abr && <div className="fin-abr">⚠ Gasta o bico de latão: troque por bico de aço se for usar bastante.</div>}
        {!f.finish && <div className="fin-auto">💡 Marcado sozinho pelo nome do filamento. Se não for este, toque no certo.</div>}
      </div>
    </div>
  );
}

/* v5.33 — "? Guia de filamentos": acabamentos e materiais, para que servem */
function FilGuia({ onClose }) {
  return (
    <div className="fil-guia">
      <div className="fil-guia-h"><b>? Guia de filamentos</b><button type="button" className="neo-mx sm" title="Fechar guia" onClick={onClose}><XIc size={13} /></button></div>
      <div className="fil-guia-s">Acabamento (o visual do fio) · vale para PLA, PETG e os outros</div>
      {FINISHES.map((y) => <div key={y.k} className="fil-guia-i"><b>{y.e} {y.l}</b><span>{y.d} Bom para {y.bom}{y.abr ? " ⚠ Gasta o bico." : ""}</span></div>)}
      <div className="fil-guia-s">Tipo (o material)</div>
      {MATERIAIS_GUIA.map(([t, d]) => <div key={t} className="fil-guia-i"><b>{t}</b><span>{d}</span></div>)}
    </div>
  );
}

/* v5.15 "Ilustração do material" no cadastro/edição (só guarda illus / illusImg; não mexe em saldo) */
function IllusPicker({ f, setF }) {
  const { notify } = useApp();
  const auto = guessIllus(f);
  const cur = f.illusImg ? "custom" : f.illus || (auto ? "auto:" + auto : "none");
  const key = cur.startsWith("auto:") ? cur.slice(5) : cur;
  const isRing = /^argola-/.test(key);
  const src = f.illusImg || (key !== "none" && key !== "custom" ? ilusSrc(key) : null);
  const pick = (k) => setF({ ...f, illus: k, illusImg: undefined });
  const rings = ILUS.filter((x) => x.ring), others = ILUS.filter((x) => !x.ring);
  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0]; e.target.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) { notify("Escolha um arquivo de imagem (PNG, JPG ou WebP)"); return; }
    try { const url = await fileToIllus(file); setF({ ...f, illusImg: url, illus: undefined }); } catch (err) { notify("Não consegui abrir essa imagem"); }
  };
  return (
    <div className="ilp">
      <L>Ilustração do material</L>
      <div className="ilp-row">
        <div className="a2-niche ilp-prev">{src ? <img src={src} alt="" /> : <span>🔩</span>}</div>
        <div className="ilp-side">
          <div className="ilp-grid">
            {others.map((x) => <button type="button" key={x.key} className={"ilp-t" + (key === x.key ? " on" : "")} title={x.label} onClick={() => pick(x.key)}><img src={ilusSrc(x.key)} alt={x.label} /></button>)}
            <button type="button" className={"ilp-t" + (isRing ? " on" : "")} title="Argola de chaveiro" onClick={() => pick(isRing ? key : "argola-prata")}><img src={ilusSrc(isRing ? key : "argola-prata")} alt="Argola" /></button>
            <button type="button" className={"ilp-t txt" + (key === "none" ? " on" : "")} title="Usar o ícone padrão" onClick={() => pick("none")}>Ícone<br />padrão</button>
            <label className={"ilp-t txt" + (cur === "custom" ? " on" : "")} title="Usar uma imagem sua">Enviar<br />imagem<input type="file" accept="image/*" onChange={onFile} hidden /></label>
          </div>
          {isRing && <div className="ilp-rings"><span>Cor da argola:</span>{rings.map((x) => <button type="button" key={x.key} className={"ilp-c" + (key === x.key ? " on" : "")} style={{ background: x.ring }} title={x.label} onClick={() => pick(x.key)} />)}</div>}
          <div className="ilp-note">{cur === "custom" ? "Imagem personalizada (fica salva neste material)." : cur.startsWith("auto:") ? `Sugerida pelo nome: ${(ILUS.find((x) => x.key === key) || {}).label}. Clique numa para trocar.` : key === "none" ? "Vai aparecer o ícone padrão." : (ILUS.find((x) => x.key === key) || {}).label}</div>
        </div>
      </div>
    </div>
  );
}

export function MaterialModal({ item }) {
  const { STOCK_CATS, notify, saveItem, setModal } = useApp();
  const [f, setF] = useState(item || { id: uid(), name: "", category: "Material", unitCost: "", stock: 0, minStock: 10, movements: [] });
  const [launch, setLaunch] = useState(true);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const totalPago = num(f.unitCost) * num(f.stock);
  return (
    <Modal title={item ? "Editar material" : "Cadastrar material (manual)"} onClose={() => setModal(null)}>
      <Row cols={1}><div><L>Nome do item</L><In value={f.name} onChange={set("name")} placeholder="ex: Argola de chaveiro 25mm" /></div></Row>
      <Row>
        <div><L>Categoria</L><Sel value={f.category} onChange={set("category")}>{STOCK_CATS.map((c) => <option key={c}>{c}</option>)}</Sel></div>
        <div><L>Custo por unidade (R$)</L><In type="number" value={f.unitCost} onChange={set("unitCost")} /></div>
      </Row>
      <Row>
        <div><L>Estoque atual (un)</L><In type="number" value={f.stock} onChange={set("stock")} /></div>
        <div><L>Estoque mínimo (alerta)</L><In type="number" value={f.minStock} onChange={set("minStock")} /></div>
      </Row>
      <IllusPicker f={f} setF={setF} />
      {!item && (
        <label style={{ display: "flex", gap: 9, alignItems: "flex-start", background: "var(--t68)", border: "1px dashed var(--t269)", borderRadius: 10, padding: "10px 12px", marginBottom: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={launch} onChange={(e) => setLaunch(e.target.checked)} style={{ width: 16, height: 16, accentColor: "#14A6A4", marginTop: 1 }} />
          <span style={{ font: "400 12.5px Inter,sans-serif", color: "#2A4A4A" }}>
            <b style={{ color: "var(--t7)" }}>Lançar {totalPago > 0 ? fmt(totalPago) : "o total"} como gasto em Investimentos</b><br />
            <span style={{ color: "var(--t268)" }}>({fmtN(f.stock)} un × {fmt(f.unitCost)}) — entra como "{f.category}" no mês de hoje. Desmarque se essa compra já foi lançada lá.</span>
          </span>
        </label>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.name} onClick={() => {
          saveItem("materials", { ...f });
          if (!item && launch && totalPago > 0) {
            saveItem("expenses", { id: uid(), date: todayISO(), category: f.category, desc: `Compra: ${f.name}`, value: totalPago, units: num(f.stock), materialId: f.id });
            notify("Material salvo e gasto lançado em Investimentos");
          } else notify("Material salvo no estoque");
          setModal(null);
        }}>Salvar material</Btn>
      </div>
    </Modal>
  );
}

export function MovementModal() {
  const { data, materialMovement, notify, saveItem, setModal } = useApp();
  const [f, setF] = useState({ materialId: data.materials[0] ? data.materials[0].id : "", type: "entrada", qty: 1, note: "", payValue: "" });
  const [launch, setLaunch] = useState(true);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const mat = data.materials.find((m) => m.id === f.materialId);
  const suggested = mat ? num(mat.unitCost) * num(f.qty) : 0;
  const payFinal = f.payValue === "" ? suggested : num(f.payValue);
  return (
    <Modal title="Entrada / Saída manual de estoque" onClose={() => setModal(null)}>
      <Row cols={1}>
        <div><L>Material</L>
          <Sel value={f.materialId} onChange={set("materialId")}>
            {data.materials.map((m) => <option key={m.id} value={m.id}>{m.name} ({fmtN(m.stock)} un)</option>)}
          </Sel>
        </div>
      </Row>
      <Row>
        <div><L>Tipo</L><Sel value={f.type} onChange={set("type")}><option value="entrada">Entrada (+)</option><option value="saida">Saída (−)</option></Sel></div>
        <div><L>Quantidade (un)</L><In type="number" value={f.qty} onChange={set("qty")} /></div>
      </Row>
      <Row cols={1}><div><L>Observação</L><In value={f.note} onChange={set("note")} placeholder="ex: perda, brinde, ajuste de contagem…" /></div></Row>
      {f.type === "entrada" && (
        <div style={{ background: "var(--t68)", border: "1px dashed var(--t269)", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
          <label style={{ display: "flex", gap: 9, alignItems: "flex-start", cursor: "pointer" }}>
            <input type="checkbox" checked={launch} onChange={(e) => setLaunch(e.target.checked)} style={{ width: 16, height: 16, accentColor: "#14A6A4", marginTop: 1 }} />
            <span style={{ font: "400 12.5px Inter,sans-serif", color: "#2A4A4A" }}>
              <b style={{ color: "var(--t7)" }}>Foi uma compra? Lançar como gasto em Investimentos</b><br />
              <span style={{ color: "var(--t268)" }}>Desmarque se foi ajuste de contagem, devolução ou se a compra já foi lançada.</span>
            </span>
          </label>
          {launch && (
            <div style={{ marginTop: 10 }}>
              <L>Valor pago (R$)</L>
              <In type="number" step="0.01" value={f.payValue} onChange={set("payValue")} placeholder={suggested > 0 ? `sugestão: ${fmt(suggested)} (${fmtN(f.qty)} un × ${fmt(mat ? mat.unitCost : 0)})` : "informe o valor da compra"} />
            </div>
          )}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.materialId || !num(f.qty)} onClick={() => {
          materialMovement(f.materialId, f.type, f.qty, f.note || "Ajuste manual");
          if (f.type === "entrada" && launch && payFinal > 0) {
            saveItem("expenses", { id: uid(), date: todayISO(), category: (mat && mat.category) || "Material", desc: `Compra: ${mat ? mat.name : "material"} (${fmtN(f.qty)} un)`, value: payFinal, units: num(f.qty), materialId: f.materialId });
            notify("Movimentação registrada e gasto lançado em Investimentos");
          } else notify("Movimentação registrada");
          setModal(null);
        }}>Registrar</Btn>
      </div>
    </Modal>
  );
}
