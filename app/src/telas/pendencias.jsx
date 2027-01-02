/* Tela pendencias
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { PEN_UI } from "../base/acoes-historico.jsx";
import { PEN_OPEN, STATUSES, STATUS_STYLE } from "../base/cores-kits.jsx";
import { AlertTriangle, BanknoteIc, CheckCircle2, Pencil, Plus, PrinterIc, SearchIc, Trash2, WaIc, addDays, fmt, fmtDate, fmtN, num, todayISO, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { PrinterQueueBoard } from "./comando.jsx";
import { Card, Empty, askConfirm } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal } from "../ui/numeros.jsx";

export function Pendencias() {
  const { KANBAN_COLS, LayerBar, PEN_DRAG, QUEUE_VIEW, cliMap, cobrarMsg, data, daysSince, daysUntil, filMap, finishQuick, fmtDur, heldFor, heldSales, isPartsProj, isSale, itemColors, itemColorsLine, notify, openPix, partPrinted, pendingOrdersList, printedOf, printerQueue, projMap, projName, projWallHours, qDone, qKeys, qName, qRemain, registerPrint, removeFail, removePrint, removeQPrint, setModal, setOrderStatus, statusMsg, unpaidSales, waOpen } = useApp();
  const [sub, setSub] = useState("prod");
  const [view, setViewS] = useState(QUEUE_VIEW.v);
  const setView = (v) => { QUEUE_VIEW.v = v; setViewS(v); try { localStorage.setItem("gestor3d-pen-view", v); } catch (e) {} };
  const [open, setOpenS] = useState(() => PEN_OPEN.v);
  const setOpen = (v) => { PEN_OPEN.v = v; setOpenS(v); }; /* cartao aberto continua aberto apos registrar impressao */
  const [filter, setFilterS] = useState(PEN_UI.filter);
  const setFilter = (v) => { PEN_UI.filter = v; setFilterS(v); };
  const [q, setQS] = useState(PEN_UI.q);
  const setQ = (v) => { PEN_UI.q = v; setQS(v); };
  const [over, setOver] = useState(null);
  const queue = printerQueue();
  /* previsao e impressora de cada pedido, vindas da fila */
  const finOf = {}, prOf = {}, noPr = new Set();
  queue.cols.forEach((c) => c.items.forEach((it) => { if (!finOf[it.o.id] || it.finish > finOf[it.o.id]) finOf[it.o.id] = it.finish; (prOf[it.o.id] = prOf[it.o.id] || []).push(c.pr.name); }));
  queue.none.items.forEach((it) => { noPr.add(it.o.id); if (!finOf[it.o.id] || it.finish > finOf[it.o.id]) finOf[it.o.id] = it.finish; });
  const all = [...pendingOrdersList].sort((a, b) => (a.dueDate || "9999") < (b.dueDate || "9999") ? -1 : 1);
  const lateN = all.filter((o) => o.dueDate && o.dueDate < todayISO()).length;
  const weekN = all.filter((o) => o.dueDate && o.dueDate <= addDays(todayISO(), 7)).length;
  const noPrN = all.filter((o) => !o.fromStock && noPr.has(o.id)).length;
  const qq = q.trim().toLowerCase();
  const prodList = all.filter((o) => {
    if (filter === "atrasados" && !(o.dueDate && o.dueDate < todayISO())) return false;
    if (filter === "semana" && !(o.dueDate && o.dueDate <= addDays(todayISO(), 7))) return false;
    if (filter === "sempr" && !(!o.fromStock && noPr.has(o.id))) return false;
    if (qq && !(projName(o) + " " + ((cliMap[o.clientId] || {}).name || "")).toLowerCase().includes(qq)) return false;
    return true;
  });
  const queueH = queue.cols.reduce((s, c) => s + c.hours, 0) + queue.none.hours;
  const toReceive = unpaidSales.reduce((s, o) => s + num(o.price), 0);
  const destText = (o, c) => o.dest === "estoque" ? "Produção para estoque" : o.dest === "brinde" ? `Brinde / Teste${c ? ` · ${c.name}` : ""}` : o.dest === "avulso" ? "Impressão avulsa" : (c ? c.name : "Sem cliente");
  const dueBox = (o) => {
    const fin = finOf[o.id];
    if (!o.dueDate) return <div className="neo-due"><b className="mut">sem prazo</b><small>{fin ? `fica ~${fmtDate(fin)}` : ""}</small></div>;
    const d = daysUntil(o.dueDate);
    const late = d < 0, risk = !late && fin && fin > o.dueDate;
    return (
      <div className={"neo-due" + (late ? " late" : risk ? " risk" : d <= 2 ? "" : " ok")}>
        <b>{late ? `⚠ ${-d} dia${-d > 1 ? "s" : ""} atrasado` : d === 0 ? "entrega hoje" : d === 1 ? "entrega amanhã" : `em ${d} dias`}</b>
        <small>{late ? `era ${fmtDate(o.dueDate)}` : `entrega ${fmtDate(o.dueDate)}`}{fin ? ` · fica ~${fmtDate(fin).slice(0, 5)}` : ""}</small>
      </div>
    );
  };
  const progress = (o) => {
    const p = projMap[o.projectId];
    const total = num(o.qty), done = printedOf(o);
    const parts = p && isPartsProj(p);
    let pct = total > 0 ? Math.min(100, (done / total) * 100) : 0;
    if (parts) { const sumP = p.parts.reduce((s, pt) => s + Math.min(total, partPrinted(o, pt.id)), 0); pct = total > 0 ? Math.min(100, (sumP / (total * p.parts.length)) * 100) : 0; }
    const hoursLeft = p ? (parts ? p.parts.reduce((s, pt) => s + num(pt.hours) * Math.max(0, total - partPrinted(o, pt.id)), 0) : num(p.hours) * Math.max(0, total - done)) : 0;
    return (
      <div className="prod-progress neo-prog">
        <LayerBar pct={pct} tone={parts ? "o" : "t"} />
        <div className="prod-progress-text neo-prog-t"><span><b>{fmtN(done)}</b> de {fmtN(total)} {parts ? "peça(s) pronta(s)" : "impressos"}{done < total ? ` · faltam ${fmtN(total - done)}` : " · completo"}{hoursLeft > 0 ? ` · ~${fmtN(hoursLeft, 1)} h` : ""}</span><b>{fmtN(pct, 0)}%</b></div>
        {parts && <div className="prod-parts neo-prog-p">{p.parts.map((pt) => { const n = partPrinted(o, pt.id); return `${pt.name || "Parte"} ${fmtN(n)}/${fmtN(total)}${n >= total ? " ✔" : ""}`; }).join(" · ")}</div>}
      </div>
    );
  };
  const stepper = (o) => (
    <div className="neo-step">
      {STATUSES.map((s, i) => {
        const ci = STATUSES.indexOf(o.status);
        return <button key={s} className={i < ci ? "d" : i === ci ? "c" : ""} onClick={() => { if (s !== o.status) setOrderStatus(o, s); }} title={s === o.status ? "Status atual" : `Mudar para ${s}`}><i />{s}</button>;
      })}
    </div>
  );
  const kanbanDrop = async (status) => {
    const o = data.orders.find((x) => x.id === PEN_DRAG.id); PEN_DRAG.id = null; setOver(null);
    if (!o || o.status === status) return;
    if (["Concluído", "Entregue"].includes(status) && !o.fromStock && printedOf(o) < num(o.qty)) {
      if (!await askConfirm(`Marcar ${projName(o)} × ${fmtN(o.qty)} como ${status}?\n\nForam registradas ${fmtN(printedOf(o))} de ${fmtN(o.qty)} peça(s). O que faltar dá baixa no estoque agora, como peças feitas.`)) return;
    }
    setOrderStatus(o, status);
    notify(`${projName(o)} → ${status}`);
  };
  /* financeiro: agrupado por cliente */
  const groups = (() => {
    const m = {};
    unpaidSales.forEach((o) => { const k = o.clientId || "_"; (m[k] = m[k] || { k, c: cliMap[o.clientId], list: [], total: 0, first: o.date }); m[k].list.push(o); m[k].total += num(o.price); if (o.date < m[k].first) m[k].first = o.date; });
    return Object.values(m).map((g) => ({ ...g, list: g.list.sort((a, b) => (a.date < b.date ? -1 : 1)), age: daysSince(g.first) })).sort((a, b) => b.age - a.age || b.total - a.total);
  })();
  const aging = [0, 0, 0];
  unpaidSales.forEach((o) => { const a = daysSince(o.date); aging[a <= 7 ? 0 : a <= 30 ? 1 : 2] += num(o.price); });
  const receiveAll = (g) => {
    setModal({ type: "pay", ids: g.list.map((o) => o.id) });
  };
  const filters = [["todos", "Todos", all.length], ["atrasados", "⚠ Atrasados", lateN], ["semana", "Esta semana", weekN], ["sempr", "Sem impressora", noPrN]];

  return (
    <div className="neo-pen">
      <div className="neo-pagehead">
        <span className="neo-code">PENDÊNCIAS</span><h2>O que falta fazer</h2>
        <div className="neo-strip">
          <div onClick={() => setSub("prod")}>EM PRODUÇÃO<b>{fmtN(all.length)} pedido{all.length === 1 ? "" : "s"}</b></div>
          <div className={lateN ? "r" : ""} onClick={() => { setSub("prod"); setFilter("atrasados"); }}>ATRASADOS<b>{fmtN(lateN)}</b></div>
          <div>NA FILA<b>{fmtN(queueH, 1)} h</b></div>
          <div className="o" onClick={() => setSub("fin")}>A RECEBER<b>{fmt(toReceive)}</b></div>
        </div>
      </div>
      <div className="neo-penbar">
        <div className="neo-seg">
          <button className={sub === "prod" ? "on" : ""} onClick={() => setSub("prod")}><PrinterIc size={14} />Produção <i>{all.length}</i></button>
          <button className={sub === "fin" ? "on" : ""} onClick={() => setSub("fin")}><BanknoteIc size={14} />Financeiro <i>{unpaidSales.length}</i></button>
        </div>
        {sub === "prod" && all.length > 0 && (
          <div className="neo-seg sm">
            {[["lista", "Lista"], ["quadro", "Quadro por status"], ["fila", "Por impressora"]].map(([k, l]) => (
              <button key={k} className={"pen-view" + (view === k ? " on" : "")} data-v={k} onClick={() => setView(k)}>{l}</button>
            ))}
          </div>
        )}
        {sub === "prod" && all.length > 0 && view !== "fila" && <>
          <div className="neo-fchips">{filters.map(([k, l, n]) => <button key={k} className={"neo-fchip" + (filter === k ? " on" : "") + (k === "atrasados" && n ? " r" : "")} data-f={k} onClick={() => setFilter(k)}>{l}{k !== "todos" ? ` (${n})` : ""}</button>)}</div>
          <div className="neo-search"><SearchIc size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente ou produto" />{q && <button onClick={() => setQ("")}>×</button>}</div>
        </>}
      </div>

      {sub === "prod" && all.length > 0 && view === "fila" && <PrinterQueueBoard />}

      {sub === "prod" && all.length === 0 && <Card><Empty icon={CheckCircle2} text="Nenhuma pendência de produção" hint="Todos os pedidos foram concluídos. Bom trabalho!" /></Card>}
      {sub === "prod" && all.length > 0 && view !== "fila" && prodList.length === 0 && <div className="neo-hud neo-empty">Nenhum pedido neste filtro. <a onClick={() => { setFilter("todos"); setQ(""); }}>Ver todos</a></div>}

      {sub === "prod" && all.length > 0 && view === "lista" && prodList.map((o, idx) => {
        const p = projMap[o.projectId]; const c = cliMap[o.clientId];
        const late = o.dueDate && o.dueDate < todayISO();
        const tone = late ? "late" : o.status === "Em produção" ? "prod" : o.status === "Aprovado" ? "ap" : "orc";
        const prs = prOf[o.id];
        return (
          <Reveal key={o.id} className={"neo-ocard " + tone + (open === o.id ? " open" : "")} delay={Math.min(idx, 8) * 40}>
            <div className="neo-ostripe" />
            <div className="neo-obody">
              <div className="neo-orow" onClick={() => setOpen(open === o.id ? null : o.id)} style={{ cursor: "pointer" }}>
                <div className="neo-ottl">
                  <div className="t"><span className="neo-stpill" style={{ color: (STATUS_STYLE[o.status] || {}).fg }}>{o.status}</span>{projName(o)} <span>× {fmtN(o.qty)}</span></div>
                  {p && itemColors(p, o.filChoices).length > 0 && <div className="prod-color">{itemColorsLine(p, o.filChoices)}</div>}
                  {o.siteNote && <div className="st-pedido">🛒 {o.siteNote}</div>}
                  <div className="m">{destText(o, c)}
                    {!o.fromStock && (prs && prs.length ? [...new Set(prs)].map((n) => <span key={n} className="neo-pchip">{n}</span>) : noPr.has(o.id) ? <span className="neo-pchip none">sem impressora</span> : null)}
                    {p && isPartsProj(p) && <span className="neo-pchip">{p.parts.length} PARTES</span>}
                  </div>
                  {(() => { const hl = heldFor(o); return hl.length > 0 && <div className="neo-held" title="Peças do mesmo pedido que já saíram do estoque — a cobrança espera esta produção">+ {hl.length} {hl.length > 1 ? "itens prontos" : "item pronto"} do mesmo pedido aguardando: {hl.map((x) => `${projName(x)}${num(x.qty) > 1 ? " ×" + fmtN(x.qty) : ""}`).join(", ")}</div>; })()}
                </div>
                {!o.fromStock ? progress(o) : o.quickQ ? (() => { const ks = qKeys(o), Q = num(o.qty), tot = ks.length * Q, dn = ks.reduce((a, k) => a + Math.min(Q, qDone(o, k)), 0); const pctQ = tot ? dn / tot : 0; const pcs = Math.min(...ks.map((k) => qDone(o, k))); return (
                  <div className="qq-prog">
                    <div className="neo-pbar" style={{ height: 6, borderRadius: 4, background: "var(--t49)", overflow: "hidden", marginBottom: 6 }}><div style={{ width: pctQ * 100 + "%", height: "100%", background: "linear-gradient(90deg,#F5821F,#FFB067)" }} /></div>
                    <div className="neo-prog-t mut qq-info">Impressão avulsa · {fmtN(Math.min(pcs, Q))} de {fmtN(Q)} pronta(s) · faltam ~{fmtDur(Object.values(qRemain(o).hours).reduce((a, h) => a + h, 0) * 60)} · {(o.printing || []).length ? `imprimindo na ${(data.printers.find((x) => x.id === o.printing[0].printerId) || {}).name || "impressora"}` : "na fila"}</div>
                    {ks[0] && <div className="qq-parts" style={{ font: "500 11.5px Inter,sans-serif", color: "var(--t86)", marginTop: 3 }}>{ks.map((k) => `${qName(o, k)} ${fmtN(qDone(o, k))}/${fmtN(Q)}${qDone(o, k) >= Q ? " ✓" : ""}`).join(" · ")}</div>}
                  </div>); })() : <div className="neo-prog-t mut">{o.quick ? ((o.printing || []).length ? `Impressão avulsa · imprimindo na ${(data.printers.find((x) => x.id === o.printing[0].printerId) || {}).name || "impressora"} · material já baixado` : "Impressão avulsa · material já baixado") : "Sai do estoque de produtos"}</div>}
                {dueBox(o)}
                <div className="neo-oacts" onClick={(e) => e.stopPropagation()}>
                  {!o.fromStock && <button className="neo-bp" onClick={() => setModal({ type: "print", orderId: o.id })}><Plus size={13} />Registrar impressão</button>}
                  {o.quickQ && <button className="neo-bp qq-reg" onClick={() => setModal({ type: "quickReg", orderId: o.id })}><Plus size={13} />Registrar impressão</button>}
                  <button className="neo-bg2" title={open === o.id ? "Fechar" : "Abrir detalhes"} onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? "▴" : "⋯"}</button>
                </div>
              </div>
              {open === o.id && (
                <div className="neo-oexp">
                  <div>
                    {stepper(o)}
                    <div className="neo-oinfo">
                      <span>Pedido em <b>{fmtDate(o.date)}</b></span>
                      {isSale(o) && <span>Valor <b style={{ color: "var(--t7)" }}>{fmt(o.price)}</b></span>}
                      {p && <span>Tempo total <b>{fmtN(projWallHours(p, o.partPrinters) * num(o.qty), 1)} h</b>{isPartsProj(p) ? " (em partes)" : ""}</span>}
                    </div>
                    <div className="neo-oacts left">
                      {o.quickQ && <button className="neo-bg2 qq-cancel" onClick={async () => { if (await askConfirm(`Cancelar a impressão avulsa ${o.projectName}?\n\nO material previsto é baixado como perda e o pedido vai para Concluído. (Para apagar sem baixar nada, exclua o pedido.)`, { ok: "Cancelar impressão" })) finishQuick(o, null, true); }}>Cancelar impressão</button>}
                      {!o.fromStock && printedOf(o) > 0 && printedOf(o) < num(o.qty) && (
                        <button className="neo-bg2" onClick={async () => { if (await askConfirm(`Concluir o pedido com ${fmtN(printedOf(o))} de ${fmtN(o.qty)} peça(s)?\n\nA quantidade e o custo passam para ${fmtN(printedOf(o))} peça(s). O valor de venda fica como está (edite o pedido se precisar).`)) registerPrint(o, { qty: 0, finishShort: true }); }}>Concluir com {fmtN(printedOf(o))}</button>
                      )}
                      <button className="neo-bg2" onClick={() => setModal({ type: "order", item: o })}><Pencil size={13} />Editar</button>
                      {c && <button className="neo-bg2 wa" disabled={!c.phone} title={c.phone ? "Abrir conversa com o andamento do pedido" : "Cadastre o telefone do cliente para usar"} onClick={() => waOpen(c.phone, statusMsg(o, finOf[o.id]))}><WaIc size={13} />WhatsApp do cliente</button>}
                    </div>
                  </div>
                  {o.quickQ && (
                    <div className="prod-stages neo-prints qq-prints">
                      <div className="neo-mini">IMPRESSÕES REGISTRADAS</div>
                      {!(o.qprints || []).length && !(o.fails || []).length && <div className="neo-prog-t mut">Nenhuma ainda — use "Registrar impressão".</div>}
                      <div className="neo-tline">
                        {(o.qprints || []).map((pr) => (
                          <div key={pr.id} className="print-row">
                            <span className="d">{fmtDate(pr.date).slice(0, 5)}</span>
                            <b>{fmtN(pr.qty)} pç</b>{pr.k && <span className="pt">{qName(o, pr.k)}</span>}
                            <span className="pr">{pr.printerId ? ((data.printers.find((x) => x.id === pr.printerId) || {}).name || "impressora") : "—"}</span>
                            <button title="Apagar este registro (devolve filamento e horas)" onClick={async () => { if (await askConfirm(`Apagar o registro de ${fmtN(pr.qty)} peça(s) de ${fmtDate(pr.date)}?\nO filamento e as horas voltam.`)) removeQPrint(o, pr.id); }}><Trash2 size={12} /></button>
                          </div>
                        ))}
                        {(o.fails || []).map((x) => { const fl = filMap[x.filamentId]; return (
                          <div key={x.id} className="print-row fail-row">
                            <span className="d">{fmtDate(x.date).slice(0, 5)}</span>
                            <b className="fx">✕ FALHA</b>
                            <span className="pr"><i style={{ color: (fl && fl.colorHex) || "var(--t18)", fontStyle: "normal" }}>●</i> {fl ? fl.name : "filamento"} · <b>{fmtN(x.grams)} g</b> · {fmt(x.cost)}{x.applied ? "" : " · baixa ao concluir"}</span>
                            {!x.applied && <button title="Apagar esta falha" onClick={async () => { if (await askConfirm(`Apagar a falha de ${fmtN(x.grams)} g?`)) removeFail(o, x.id); }}><Trash2 size={12} /></button>}
                          </div>
                        ); })}
                      </div>
                      <div className="fail-bar"><button className="neo-bfail" onClick={() => setModal({ type: "fail", orderId: o.id })}><AlertTriangle size={13} />Lançar falha</button></div>
                    </div>
                  )}
                  {!o.fromStock && (
                    <div className="prod-stages neo-prints">
                      <div className="neo-mini">IMPRESSÕES REGISTRADAS</div>
                      {(o.prints || []).length === 0 && <div className="neo-prog-t mut">Nenhuma ainda — use "Registrar impressão".</div>}
                      <div className="neo-tline">
                        {(o.prints || []).map((pr) => (
                          <div key={pr.id} className="print-row">
                            <span className="d">{fmtDate(pr.date).slice(0, 5)}</span>
                            <b>{fmtN(pr.qty)} pç</b>{pr.partId && p && isPartsProj(p) && <span className="pt">{(p.parts.find((x) => x.id === pr.partId) || {}).name || "parte"}</span>}
                            <span className="pr">{pr.printerId ? ((data.printers.find((x) => x.id === pr.printerId) || {}).name || "impressora") : (isPartsProj(p) ? "impressoras das partes" : "—")}</span>
                            <button title="Apagar este registro (devolve filamento e horas)" onClick={async () => { if (await askConfirm(`Apagar o registro de ${fmtN(pr.qty)} peça(s) de ${fmtDate(pr.date)}?\nO filamento e as horas voltam.`)) removePrint(o, pr.id); }}><Trash2 size={12} /></button>
                          </div>
                        ))}
                        {(o.fails || []).map((x) => { const fl = filMap[x.filamentId]; const pt = x.partId && p && isPartsProj(p) ? p.parts.find((y) => y.id === x.partId) : null; return (
                          <div key={x.id} className="print-row fail-row">
                            <span className="d">{fmtDate(x.date).slice(0, 5)}</span>
                            <b className="fx">✕ FALHA</b>
                            <span className="pr"><i style={{ color: (fl && fl.colorHex) || "var(--t18)", fontStyle: "normal" }}>●</i> {fl ? fl.name : "filamento"} · <b>{fmtN(x.grams)} g</b>{pt ? ` · ${pt.name}` : ""} · {fmt(x.cost)}{x.applied ? "" : " · baixa ao concluir"}</span>
                            {!x.applied && <button title="Apagar esta falha" onClick={async () => { if (await askConfirm(`Apagar a falha de ${fmtN(x.grams)} g?`)) removeFail(o, x.id); }}><Trash2 size={12} /></button>}
                          </div>
                        ); })}
                      </div>
                      <div className="fail-bar"><button className="neo-bfail" onClick={() => setModal({ type: "fail", orderId: o.id })}><AlertTriangle size={13} />Lançar falha</button></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Reveal>
        );
      })}

      {sub === "prod" && all.length > 0 && view === "quadro" && prodList.length > 0 && (
        <div className="neo-kanban">
          {KANBAN_COLS.filter((s) => s !== "Orçamento" || prodList.some((o) => o.status === "Orçamento")).map((s) => {
            const items = prodList.filter((o) => o.status === s);
            const doneCol = ["Concluído", "Entregue"].includes(s);
            return (
              <div key={s} className={"neo-kcol" + (over === s ? " over" : "") + (doneCol ? " done" : "")} data-status={s}
                onDragOver={(e) => { e.preventDefault(); if (over !== s) setOver(s); }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); kanbanDrop(s); }}>
                <div className="neo-khead"><span className="dot" style={{ background: (STATUS_STYLE[s] || {}).fg }} />{s}<i>{doneCol ? "" : items.length}</i></div>
                {doneCol && <div className="neo-kdrop">solte aqui para marcar como {s.toLowerCase()}</div>}
                {items.map((o) => {
                  const p = projMap[o.projectId]; const c = cliMap[o.clientId];
                  const late = o.dueDate && o.dueDate < todayISO();
                  const total = num(o.qty), done = printedOf(o);
                  const cs = p ? itemColors(p, o.filChoices) : [];
                  return (
                    <div key={o.id} className={"neo-kcard" + (late ? " late" : "")} draggable data-id={o.id}
                      onDragStart={(e) => { PEN_DRAG.id = o.id; try { e.dataTransfer.setData("text/plain", o.id); e.dataTransfer.effectAllowed = "move"; } catch (er) { /* jsdom */ } }}>
                      <div className="t">{cs[0] && cs[0].fil && <span className="cdot" style={{ background: cs[0].fil.colorHex || "var(--t267)" }} />}{projName(o)} <span>× {fmtN(total)}</span></div>
                      <div className="m">{destText(o, c)}</div>
                      {o.siteNote && <div className="st-pedido">🛒 {o.siteNote}</div>}
                      {!o.fromStock && <><LayerBar pct={total > 0 ? (done / total) * 100 : 0} tone={p && isPartsProj(p) ? "o" : "t"} /><div className="m2"><span>{fmtN(done)}/{fmtN(total)}</span><span className={late ? "late" : ""}>{o.dueDate ? (late ? "⚠ " : "") + fmtDate(o.dueDate).slice(0, 5) : "sem prazo"}</span></div></>}
                      {!o.fromStock && <button className="neo-kreg" onClick={() => setModal({ type: "print", orderId: o.id })}><Plus size={12} />Registrar</button>}
                    </div>
                  );
                })}
                {!doneCol && items.length === 0 && <div className="neo-kempty">—</div>}
              </div>
            );
          })}
        </div>
      )}

      {sub === "fin" && (() => { if (!heldSales.length) return null; const by = {}; heldSales.forEach((o) => { const k = o.clientId || "_"; (by[k] = by[k] || { v: 0, c: cliMap[o.clientId] }).v += num(o.price); }); return <div className="neo-heldnote">⏳ <b>{fmt(heldSales.reduce((s, o) => s + num(o.price), 0))}</b> aguardando produção ({Object.values(by).map((x) => `${x.c ? x.c.name : "sem cliente"} ${fmt(x.v)}`).join(" · ")}) — entra aqui quando o resto do pedido ficar pronto.</div>; })()}
      {sub === "fin" && (unpaidSales.length === 0
        ? <Card><Empty icon={CheckCircle2} text="Nenhum recebimento pendente" hint="Todas as vendas concluídas já foram pagas." /></Card>
        : <div className="neo-fin">
            <Reveal className="neo-hud neo-artotal">
              <span className="neo-code">A RECEBER</span>
              <div className="lbl">Total a receber</div>
              <div className="big"><CountUp value={toReceive} format={fmt} /></div>
              <div className="sub">{groups.length} cliente{groups.length > 1 ? "s" : ""} · {unpaidSales.length} venda{unpaidSales.length > 1 ? "s" : ""} entregue{unpaidSales.length > 1 ? "s" : ""}</div>
              <div className="neo-age">{aging.map((v, i) => v > 0 && <i key={i} className={"a" + i} style={{ width: (v / toReceive * 100) + "%" }} title={fmt(v)} />)}</div>
              <div className="neo-agel"><span className="a0">até 7 dias {fmt(aging[0])}</span><span className="a1">8–30 dias {fmt(aging[1])}</span><span className="a2">+30 dias {fmt(aging[2])}</span></div>
            </Reveal>
            <div className="neo-arclients">
              {groups.map((g, gi) => (
                <Reveal key={g.k} className="neo-hud neo-arcl" delay={gi * 60}>
                  <div className="top">
                    <span className={"av" + (g.age > 30 ? " r" : g.age > 7 ? " o" : "")}>{(g.c ? g.c.name : "?").trim().charAt(0).toUpperCase()}</span>
                    <div className="nm"><b>{g.c ? g.c.name : "Venda sem cliente"}</b><small>{g.list.length} venda{g.list.length > 1 ? "s" : ""} · desde {fmtDate(g.first).slice(0, 5)}</small><span className={"ag" + (g.age > 30 ? " r" : g.age > 7 ? " o" : "")}>{g.age} dia{g.age === 1 ? "" : "s"}</span></div>
                    <div className="val">{fmt(g.total)}</div>
                  </div>
                  <div className="lines">
                    {g.list.map((o) => (
                      <div key={o.id} className="ar-line">
                        <span>{projName(o)} × {fmtN(o.qty)} · {fmtDate(o.date).slice(0, 5)}</span>
                        <b>{fmt(o.price)}</b>
                        <button className="neo-ok" title="Recebi esta venda" onClick={() => setModal({ type: "pay", ids: [o.id] })}>✓</button>
                      </div>
                    ))}
                  </div>
                  <div className="neo-oacts left">
                    <button className="neo-bg2" title="Imagem com QR e chave PIX" onClick={() => openPix(`${g.c ? g.c.name : "Venda"} · ${fmt(g.total)}`, g.c ? g.c.id : "", g.total)}>PIX</button>
                    <button className="neo-bg2 wa" disabled={!(g.c && g.c.phone)} title={g.c && g.c.phone ? "Abrir o WhatsApp com a mensagem de cobrança pronta" : "Cadastre o telefone do cliente para usar"} onClick={() => waOpen(g.c.phone, cobrarMsg(g.c, g.list))}><WaIc size={13} />Cobrar no WhatsApp</button>
                    <button className="neo-bp" onClick={() => receiveAll(g)}>✓ {g.list.length > 1 ? "Recebi tudo" : "Recebi"}</button>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>)}
    </div>
  );
}
