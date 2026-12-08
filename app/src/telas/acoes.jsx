/* Tela acoes
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { ACT_UI, actionsPrune } from "../base/acoes-historico.jsx";
import { ClockIc, SearchIc, addDays, fmtDate, fmtN, todayISO, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Empty } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal } from "../ui/numeros.jsx";

export function Acoes() {
  const { ACT_CAT_COL, ACT_CAT_IC, ACT_FILTERS, ACT_TYPES, ActDiff, actPreview, actRef, actType, undoAction } = useApp();
  const [, force] = useState(0);
  const ui = ACT_UI;
  if (ui.type == null) ui.type = "all";
  if (ui.day === undefined) ui.day = null;
  const set = (patch) => { Object.assign(ui, patch); force((x) => x + 1); };
  const [help, setHelp] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  useEffect(() => {
    if (!confirmId) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-actprev, .act-undo"))) setConfirmId(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [confirmId]);
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const dayLabel = (k) => { const w = new Date(k + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long" }).toUpperCase(); return `${k === todayISO() ? "HOJE · " : k === addDays(todayISO(), -1) ? "ONTEM · " : ""}${w}, ${fmtDate(k).slice(0, 5)}`; };
  const hhmm = (ts) => { const d = new Date(ts); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const all = actionsPrune(actRef.current || []);
  const byCatType = all.filter((a) => (ui.cat === "Tudo" || (a.cats || []).includes(ui.cat)) && (ui.type === "all" || actType(a) === ui.type));
  const list = byCatType.filter((a) => (!ui.day || dayKey(a.ts) === ui.day) && (!ui.q.trim() || norm(a.label + " " + (a.details || []).join(" ")).includes(norm(ui.q.trim()))));
  const groups = [];
  list.forEach((a) => { const k = dayKey(a.ts); const g = groups[groups.length - 1]; if (g && g.k === k) g.items.push(a); else groups.push({ k, items: [a] }); });
  const today = todayISO();
  const todayL = all.filter((a) => dayKey(a.ts) === today);
  const undoneN = all.filter((a) => a.undone).length;
  const catCount = {}; all.forEach((a) => (a.cats || []).forEach((c) => { catCount[c] = (catCount[c] || 0) + 1; }));
  const cats = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
  const top = cats[0];
  const days7 = Array.from({ length: 7 }).map((_, i) => { const k = addDays(today, i - 6); return { k, n: all.filter((a) => dayKey(a.ts) === k).length }; });
  const max7 = Math.max(1, ...days7.map((d) => d.n));
  const undoneAt = (a) => { const u = all.find((x) => x.undoOf === a.id); return u ? hhmm(u.ts) : ""; };
  const fCount = (c) => all.filter((a) => (c === "Tudo" || (a.cats || []).includes(c)) && (ui.type === "all" || actType(a) === ui.type)).length;
  return (
    <div className="neo-act">
      <div className="neo-pagehead">
        <span className="neo-code">AÇÕES</span><h2>Histórico do que foi feito</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 Tudo o que foi feito nos últimos <b>7 dias</b>. <b>Desfazer</b> volta a ação inteira — inclusive o que ela mexeu junto (filamento, horas da impressora, estoque, financeiro) — e antes mostra o que vai voltar. Se outra coisa mexeu nos mesmos dados depois, o sistema avisa. As ações ficam guardadas neste computador.</div>}
      <div className="neo-ckpis">
        <Reveal className="neo-hud neo-k act-k-today" delay={0}><div className="l">Hoje</div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={todayL.length} format={(v) => fmtN(Math.round(v))} /></div><span className="neo-kd">{todayL.length ? `última às ${hhmm(todayL[0].ts)}` : "nenhuma ação hoje"}</span></Reveal>
        <Reveal className="neo-hud neo-k act-k-7" delay={60}><div className="l">Últimos 7 dias</div><div className="v"><CountUp value={all.length} format={(v) => fmtN(Math.round(v))} /></div><span className="neo-kd">o histórico guarda 7 dias</span></Reveal>
        <Reveal className="neo-hud neo-k act-k-undo" delay={120}><div className="l">Desfeitas</div><div className="v" style={{ color: undoneN ? "var(--t38)" : undefined }}>{fmtN(undoneN)}</div><span className="neo-kd">ações que voltaram atrás</span></Reveal>
        <Reveal className="neo-hud neo-k act-k-top" delay={180}><div className="l">Mais mexido</div><div className="v" style={{ fontSize: 22 }}>{top ? `${ACT_CAT_IC[top[0]] || ""} ${top[0]}` : "—"}</div><span className="neo-kd">{top && all.length ? `${fmtN((top[1] / all.length) * 100, 0)}% das ações` : "sem ações ainda"}</span></Reveal>
      </div>
      <div className="neo-actgrid">
        <div className="neo-col">
          <Reveal className="neo-hud" delay={40}>
            <span className="neo-code">ATIVIDADE · 7 DIAS</span>
            <div className="neo-act7">
              {days7.map((d) => (
                <button key={d.k} className={"act-day" + (ui.day === d.k ? " on" : "") + (d.k === today ? " td" : "")} data-d={d.k} title={`${fmtDate(d.k)} — ${d.n} ação(ões). Clique para ver só este dia`} onClick={() => set({ day: ui.day === d.k ? null : d.k })}>
                  <b>{d.n || ""}</b><i style={{ height: Math.max(3, (d.n / max7) * 100) + "%" }} /><small>{d.k === today ? "HOJE" : new Date(d.k + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "").toUpperCase()}</small>
                </button>
              ))}
            </div>
            <div className="neo-act7h">{ui.day ? <React.Fragment>Mostrando só <b>{fmtDate(ui.day)}</b> · <button className="neo-linkbtn act-day-clear" onClick={() => set({ day: null })}>ver todos</button></React.Fragment> : "Clique num dia para ver só ele"}</div>
          </Reveal>
          <Reveal className="neo-hud neo-actareas" delay={100}>
            <span className="neo-code">POR ÁREA</span>
            {cats.length === 0 ? <div className="neo-empty">Sem ações ainda.</div> : cats.slice(0, 6).map(([c, n]) => (
              <div key={c}><div className="r"><span>{ACT_CAT_IC[c] || "•"} {c}</span><b>{n}</b></div><div className="tr"><i style={{ width: `${(n / cats[0][1]) * 100}%`, background: ACT_CAT_COL[c] || "var(--t61)" }} /></div></div>
            ))}
          </Reveal>
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="neo-fchips" style={{ marginBottom: 8 }}>
            {ACT_FILTERS.map((c) => <button key={c} className={"neo-fchip act-filter" + (ui.cat === c ? " on" : "")} data-c={c} onClick={() => set({ cat: c })}>{c === "Tudo" ? "" : `${ACT_CAT_IC[c] || ""} `}{c} {fCount(c)}</button>)}
          </div>
          <div className="neo-penbar">
            <div className="neo-fchips">
              {ACT_TYPES.map(([k, l, ic, col]) => <button key={k} className={"neo-fchip act-type" + (ui.type === k ? " on" : "")} data-t={k} style={col && ui.type !== k ? { color: col } : undefined} onClick={() => set({ type: k })}>{ic ? `${ic} ` : ""}{l}</button>)}
            </div>
            <div className="neo-search"><SearchIc size={14} /><input className="act-search" value={ui.q} onChange={(e) => set({ q: e.target.value })} placeholder="Buscar nas ações…" />{ui.q && <button onClick={() => set({ q: "" })}>×</button>}</div>
          </div>
          <div className="neo-hud neo-acttl">
            <span className="neo-code">LINHA DO TEMPO</span>
            {list.length === 0 ? <Empty icon={ClockIc} text="Nenhuma ação encontrada" hint={all.length ? "Troque os filtros ou a busca." : "As ações aparecem aqui conforme você usa o sistema."} /> : groups.map((g) => (
              <React.Fragment key={g.k}>
                <div className="neo-actday">{dayLabel(g.k)}<span>{g.items.length}</span></div>
                {g.items.map((a) => {
                  const t = actType(a); const T = ACT_TYPES.find((x) => x[0] === t);
                  const icon = a.kind === "undo" || /^Desfez/.test(a.label) ? "↶" : /^Refez/.test(a.label) ? "↷" : T[2];
                  const op = !!ui.open[a.id];
                  const det = a.details || [];
                  const shown = op ? det : det.slice(0, 3);
                  const isConf = confirmId === a.id;
                  return (
                    <div key={a.id} className={"neo-actrow act-row" + (a.undone ? " undone" : "")} data-t={t} style={isConf ? { zIndex: 30, position: "relative" } : undefined}>
                      <span className="tm">{hhmm(a.ts)}</span>
                      <span className="ic" style={{ color: T[3] || "var(--t161)" }}>{icon}</span>
                      <div style={{ minWidth: 0 }}>
                        <div className="act-label">{a.label}</div>
                        <div className="tags">{(a.cats || []).map((c) => <span key={c} className="neo-acttag">{c}</span>)}{a.undone && <span className="neo-acttag w">DESFEITA{undoneAt(a) ? ` ÀS ${undoneAt(a)}` : ""}</span>}</div>
                        {det.length > 0 && <div className="neo-actdiff">{shown.map((d, j) => <ActDiff key={j} line={d} />)}</div>}
                        {det.length > 3 && <button className="neo-linkbtn act-more" onClick={() => set({ open: { ...ui.open, [a.id]: !op } })}>{op ? "ver menos" : `ver mais ${det.length - 3}`}</button>}
                      </div>
                      <div className="act-btns">
                        {!a.undone && <button className={"neo-bg2 act-undo" + (isConf ? " on" : "")} onClick={() => setConfirmId(isConf ? null : a.id)}>{a.kind === "undo" ? "↷ Refazer" : "↶ Desfazer"}</button>}
                        {isConf && (
                          <div className="neo-actprev">
                            <h5>{a.kind === "undo" ? "↷ ISSO VAI SER REFEITO:" : "↶ ISSO VAI VOLTAR:"}</h5>
                            <ul>{(det.length ? actPreview(a).slice(0, 8) : [<span>{a.label}</span>]).map((x, j) => <li key={j}>{x}</li>)}{det.length > 8 && <li style={{ color: "var(--t18)" }}>… e mais {det.length - 8}</li>}</ul>
                            <div className="neo-oacts" style={{ justifyContent: "flex-end", marginTop: 10 }}>
                              <button className="neo-bg2 act-undo-cancel" onClick={() => setConfirmId(null)}>Cancelar</button>
                              <button className="neo-bp act-undo-ok" onClick={() => { setConfirmId(null); undoAction(a); }}>{a.kind === "undo" ? "Refazer" : "Desfazer"}</button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
