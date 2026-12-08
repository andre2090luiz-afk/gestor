/* Tela agenda
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { AG_UI } from "../base/acoes-historico.jsx";
import { Plus, addDays, fmt, fmtDate, fmtN, monthKey, num, todayISO, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";

export function Agenda() {
  const { AG_DRAG, LayerBar, cliMap, data, isDone, isPartsProj, isSale, itemColors, logAs, notify, printedOf, printerQueue, projMap, projName, saveItem, setModal } = useApp();
  const today = todayISO();
  const [ym, setYmS] = useState(AG_UI.ym || monthKey(today));
  const setYm = (v) => { AG_UI.ym = v; setYmS(v); };
  const [view, setViewS] = useState(AG_UI.view);
  const setView = (v) => { AG_UI.view = v; setViewS(v); };
  const weekStartOf = (iso) => { const d = new Date(iso + "T12:00:00"); return addDays(iso, -d.getDay()); };
  const [wk, setWkS] = useState(AG_UI.wk || weekStartOf(today));
  const setWk = (v) => { AG_UI.wk = v; setWkS(v); };
  const [over, setOver] = useState(null);
  const parts = ym.split("-"); const y = +parts[0]; const m = +parts[1];
  const daysInMonth = new Date(y, m, 0).getDate();
  const startDow = new Date(y, m - 1, 1).getDay();
  const pend = data.orders.filter((o) => o.dueDate && !isDone(o));
  const q = printerQueue();
  const finOf = {};
  [...q.cols.flatMap((c) => c.items), ...q.none.items].forEach((it) => { if (!finOf[it.o.id] || it.finish > finOf[it.o.id]) finOf[it.o.id] = it.finish; });
  const byDay = {}, ghostDay = {};
  pend.forEach((o) => { (byDay[o.dueDate] = byDay[o.dueDate] || []).push(o); const f = finOf[o.id]; if (f && f !== o.dueDate) (ghostDay[f] = ghostDay[f] || []).push(o); });
  const late = pend.filter((o) => o.dueDate < today).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const todayL = pend.filter((o) => o.dueDate === today);
  const weekEnd = addDays(today, 6);
  const weekL = pend.filter((o) => o.dueDate > today && o.dueDate <= weekEnd).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const nextL = pend.filter((o) => o.dueDate > weekEnd).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1)).slice(0, 20);
  const val30 = pend.filter((o) => isSale(o) && o.dueDate >= today && o.dueDate <= addDays(today, 30)).reduce((s, o) => s + num(o.price), 0);
  const pctOf = (o) => { const t = num(o.qty); return t > 0 ? Math.min(100, (printedOf(o) / t) * 100) : 0; };
  const shift = (d) => { const nd = new Date(y, m - 1 + d, 1); setYm(nd.getFullYear() + "-" + String(nd.getMonth() + 1).padStart(2, "0")); };
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const WD = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
  const reschedule = (iso) => {
    const o = data.orders.find((x) => x.id === AG_DRAG.id); AG_DRAG.id = null; setOver(null);
    if (!o || o.dueDate === iso) return;
    logAs(`Reagendou ${projName(o)} × ${fmtN(o.qty)} de ${fmtDate(o.dueDate).slice(0, 5)} para ${fmtDate(iso).slice(0, 5)}`);
    saveItem("orders", { ...o, dueDate: iso });
    notify(`Entrega de ${projName(o)} → ${fmtDate(iso)}`);
  };
  const colorOf = (o) => { const p = projMap[o.projectId]; const cs = p ? itemColors(p, o.filChoices) : []; return cs[0] && cs[0].fil ? (cs[0].fil.colorHex || "#4A5257") : "#4A5257"; };
  const chip = (o, big) => {
    const isLate = o.dueDate < today;
    return (
      <div key={o.id} className={"neo-agc" + (isLate ? " r" : "") + (big ? " big" : "")} draggable data-id={o.id}
        onDragStart={(e) => { AG_DRAG.id = o.id; try { e.dataTransfer.setData("text/plain", o.id); e.dataTransfer.effectAllowed = "move"; } catch (er) { /* jsdom */ } }}
        onClick={() => setModal({ type: "order", item: o })} title={`${projName(o)} × ${fmtN(o.qty)}${o.clientId && cliMap[o.clientId] ? " — " + cliMap[o.clientId].name : ""} · arraste para outro dia para reagendar`}>
        <div className="t"><i style={{ background: colorOf(o) }} />{isLate ? "⚠ " : ""}{projName(o)} ×{fmtN(o.qty)}</div>
        {big && <div className="m">{o.clientId && cliMap[o.clientId] ? cliMap[o.clientId].name : (o.dest === "estoque" ? "Para estoque" : "")}</div>}
        {!o.fromStock && <div className="bar"><b style={{ width: pctOf(o) + "%" }} /></div>}
      </div>
    );
  };
  const ghost = (o) => <div key={"g" + o.id} className="neo-agc ghost" title={`Previsão da fila: ${projName(o)} fica pronto neste dia (entrega ${fmtDate(o.dueDate)})`}>◷ {projName(o)} ×{fmtN(o.qty)} fica pronto</div>;
  const dayCell = (iso, label, opts) => {
    const list = byDay[iso] || [], gl = ghostDay[iso] || [];
    const isToday = iso === today, hasLate = list.some((o) => o.dueDate < today);
    const dow = new Date(iso + "T12:00:00").getDay();
    const max = opts && opts.week ? 99 : 3;
    return (
      <div key={iso} className={"neo-agd" + (isToday ? " today" : "") + (hasLate ? " late" : "") + (dow === 0 || dow === 6 ? " we" : "") + (opts && opts.out ? " out" : "") + (over === iso ? " drop" : "") + (opts && opts.week ? " wkd" : "")} data-day={iso}
        onDragOver={(e) => { e.preventDefault(); if (over !== iso) setOver(iso); }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); reschedule(iso); }}>
        <span className="n">{label}{isToday ? <em> HOJE</em> : null}</span>
        {list.slice(0, max).map((o) => chip(o, opts && opts.week))}
        {list.length > max && <div className="more">+{list.length - max}</div>}
        {gl.slice(0, opts && opts.week ? 99 : 1).map(ghost)}
      </div>
    );
  };
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const ds = (d) => ym + "-" + String(d).padStart(2, "0");
  const item = (o) => {
    const c = o.clientId ? cliMap[o.clientId] : null;
    const isLate = o.dueDate < today;
    const f = finOf[o.id];
    const p = projMap[o.projectId];
    const parts = p && isPartsProj(p);
    const pct = pctOf(o);
    return (
      <div key={o.id} className={"neo-agi" + (isLate ? " r" : "")} onClick={() => setModal({ type: "order", item: o })}>
        <span className="s" style={!isLate && o.status === "Em produção" ? { background: "#F5821F" } : undefined} />
        <div style={{ minWidth: 0 }}>
          <b>{projName(o)} × {fmtN(o.qty)}</b>
          <small>{c ? c.name : (o.dest === "estoque" ? "Para estoque" : o.dest === "brinde" ? "Brinde / teste" : "Sem cliente")} · {isLate ? `era ${fmtDate(o.dueDate).slice(0, 5)}` : new Date(o.dueDate + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "")}{f ? ` · fica ~${fmtDate(f).slice(0, 5)}${!isLate && f <= o.dueDate ? " ✓" : ""}` : ""}{parts ? ` · ${p.parts.length} partes` : ""}</small>
          {!o.fromStock && <LayerBar pct={pct} tone={parts ? "o" : "t"} />}
        </div>
        {!o.fromStock && <button className="neo-kreg" onClick={(e) => { e.stopPropagation(); setModal({ type: "print", orderId: o.id }); }}><Plus size={12} />Registrar</button>}
      </div>
    );
  };
  const group = (title, list, cls) => list.length > 0 && (
    <React.Fragment key={title}>
      <h4 className={cls || ""}>{title} <em>{list.length}</em></h4>
      {list.map(item)}
    </React.Fragment>
  );
  const wkDays = Array.from({ length: 7 }).map((_, i) => addDays(wk, i));
  return (
    <div className="neo-agenda">
      <div className="neo-pagehead">
        <span className="neo-code">AGENDA</span><h2>Entregas</h2>
        <div className="neo-strip">
          <div className={late.length ? "r" : ""}>ATRASADAS<b>{fmtN(late.length)}</b></div>
          <div>HOJE<b>{fmtN(todayL.length)}</b></div>
          <div>PRÓX. 7 DIAS<b>{fmtN(weekL.length + todayL.length)} entrega{weekL.length + todayL.length === 1 ? "" : "s"}</b></div>
          <div className="o">PRÓX. 30 DIAS<b>{fmt(val30)}</b></div>
        </div>
      </div>
      <div className="neo-aggrid">
        <div className="neo-hud neo-agcal">
          <div className="top">
            {view === "mes" ? <>
              <button className="neo-bg2 ic ag-prev" onClick={() => shift(-1)} title="Mês anterior">‹</button>
              <h3>{MES[m - 1]} {y}</h3>
              <button className="neo-bg2 ic ag-next" onClick={() => shift(1)} title="Próximo mês">›</button>
            </> : <>
              <button className="neo-bg2 ic ag-prev" onClick={() => setWk(addDays(wk, -7))} title="Semana anterior">‹</button>
              <h3>{fmtDate(wkDays[0]).slice(0, 5)} – {fmtDate(wkDays[6]).slice(0, 5)}</h3>
              <button className="neo-bg2 ic ag-next" onClick={() => setWk(addDays(wk, 7))} title="Próxima semana">›</button>
            </>}
            <button className="neo-bg2" onClick={() => { setYm(monthKey(today)); setWk(weekStartOf(today)); }}>Hoje</button>
            <div className="neo-seg sm" style={{ marginLeft: "auto" }}>{[["mes", "Mês"], ["semana", "Semana"]].map(([k, l]) => <button key={k} className={"ag-view" + (view === k ? " on" : "")} data-v={k} onClick={() => setView(k)}>{l}</button>)}</div>
          </div>
          <div className={"neo-agwk" + (view === "semana" ? " wkv" : "")}>
            {view === "mes" ? <>
              {WD.map((w) => <div key={w} className="wd">{w}</div>)}
              {cells.map((d, i) => d ? dayCell(ds(d), d) : <div key={"e" + i} className="neo-agd out" />)}
            </> : wkDays.map((iso) => (
              <div key={iso} className="neo-agcol">
                <div className="wd">{WD[new Date(iso + "T12:00:00").getDay()]} {fmtDate(iso).slice(0, 5)}</div>
                {dayCell(iso, "", { week: true })}
              </div>
            ))}
          </div>
          <div className="neo-agleg">
            <span><i className="b1" />entrega (barra = peças prontas)</span>
            <span><i className="b2" />previsão da fila: quando fica pronto</span>
            <span className="r">● atrasada</span>
            <span className="mut">arraste uma entrega para outro dia para reagendar</span>
          </div>
        </div>
        <div className="neo-hud neo-agside">
          {pend.length === 0 && <div className="neo-empty">Nenhuma entrega agendada. Defina a data de entrega ao criar ou editar um pedido.</div>}
          {group("⚠ ATRASADAS", late, "r")}
          {group(`HOJE · ${new Date(today + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "").toUpperCase()}`, todayL)}
          {group("PRÓXIMOS 7 DIAS", weekL)}
          {group("DEPOIS", nextL)}
        </div>
      </div>
    </div>
  );
}
