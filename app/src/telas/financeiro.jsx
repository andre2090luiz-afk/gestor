/* Tela financeiro
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { FIN_UI } from "../base/acoes-historico.jsx";
import { ca } from "../base/cores-kits.jsx";
import { BanknoteIc, CheckCircle2, ClockIc, Pencil, Plus, SearchIc, Trash2, WhatsIc, fmt, fmtDate, fmtN, monthKey, num, todayISO, uid, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { fmtK } from "../ui/comando-pecas.jsx";
import { Btn, Empty, In, L, Modal, Row, Sel, askConfirm } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal } from "../ui/numeros.jsx";

export function Financeiro() {
  const { FIN_SRC, InfoTip, STOCK_CATS, Switch, cardCfg, cardDue, cardFee, cardNet, cardWaitList, cardWaitTotal, cardWaiting, cliMap, cobrarMsg, data, daysSince, delItem, fixDue, fixPaid, heldSales, isDone, isSale, logAs, monthDays, monthFixedTotal, monthStatement, openPix, projMap, projName, salesOrders, saveItem, setModal, shiftMonth, thisMonth, unpaidSales, upcomingFixed, waOpen } = useApp();
  const [sub, setSubS] = useState(FIN_UI.sub);
  const setSub = (v) => { FIN_UI.sub = v; setSubS(v); };
  const [mk, setMkS] = useState(FIN_UI.month || thisMonth);
  const setMk = (v) => { FIN_UI.month = v; setMkS(v); };
  const [fh, setFh] = useState(null);
  const [src, setSrcS] = useState(FIN_UI.src);
  const setSrc = (v) => { FIN_UI.src = v; setSrcS(v); };
  const [q, setQS] = useState(FIN_UI.q);
  const setQ = (v) => { FIN_UI.q = v; setQS(v); };
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  const today = todayISO();
  const monthLabel = new Date(mk + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(" de ", " ");
  const st = monthStatement(mk);
  const prev = monthStatement(shiftMonth(mk, -1));
  const dIn = prev.inn > 0 ? ((st.inn - prev.inn) / prev.inn) * 100 : null;
  const recvMonth = st.rows.filter((r) => r.src === "recv").reduce((s, r) => s + r.value, 0);
  const expOut = st.rows.filter((r) => r.src === "exp").reduce((s, r) => s + r.value, 0);
  const fixOut = st.rows.filter((r) => r.src === "fix").reduce((s, r) => s + r.value, 0);
  const manOut = st.rows.filter((r) => r.src === "man" && r.kind === "out").reduce((s, r) => s + r.value, 0);
  const nDays = monthDays(mk);
  const todayIdx = mk === thisMonth ? +today.slice(8, 10) : mk < thisMonth ? nDays : 0;
  const daysElapsed = Math.max(1, todayIdx || nDays);
  const perDay = st.inn / daysElapsed;
  const fixDays = perDay > 0 && monthFixedTotal > 0 ? Math.ceil(monthFixedTotal / perDay) : null;
  // saldo dia a dia
  const cum = [0]; for (let d = 1; d <= nDays; d++) { const dk = `${mk}-${String(d).padStart(2, "0")}`; cum.push(cum[d - 1] + st.rows.filter((r) => r.date === dk).reduce((s, r) => s + (r.kind === "in" ? r.value : -r.value), 0)); }
  const cMin = Math.min(0, ...cum), cMax = Math.max(0, ...cum); const span = Math.max(1, cMax - cMin);
  const CW = 1000, CH = 150;
  const cx = (d) => (d / nDays) * CW, cy = (v) => CH - 12 - ((v - cMin) / span) * (CH - 30);
  const pathOf = (a, b) => cum.slice(a, b + 1).map((v, i) => `${i ? "L" : "M"}${cx(a + i).toFixed(1)},${cy(v).toFixed(1)}`).join(" ");
  const realPath = todayIdx > 0 ? pathOf(0, todayIdx) : "";
  const prevPath = todayIdx < nDays ? pathOf(todayIdx, nDays) : "";
  // 6 meses
  const m6 = Array.from({ length: 6 }).map((_, i) => { const m = shiftMonth(mk, i - 5); return { m, v: monthStatement(m).saldo }; });
  const m6max = Math.max(1, ...m6.map((x) => Math.abs(x.v)));
  // extrato
  const srcCount = (k) => st.rows.filter((r) => (k === "sale" ? r.src === "sale" || r.src === "recv" : k === "in" ? r.kind === "in" : k === "out" ? r.kind === "out" : r.src === k)).length;
  const rows = st.rows.filter((r) => (src === "all" || (src === "sale" ? r.src === "sale" || r.src === "recv" : src === "in" ? r.kind === "in" : src === "out" ? r.kind === "out" : r.src === src))
    && (!q || `${r.desc} ${r.sub || ""}`.toLowerCase().includes(q.toLowerCase()))).slice().reverse();
  const days = []; rows.forEach((r) => { const last = days[days.length - 1]; if (last && last.d === r.date) last.items.push(r); else days.push({ d: r.date, items: [r] }); });
  const upc = upcomingFixed().slice(0, 4);
  // a receber
  const arList = unpaidSales.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const arTotal = arList.reduce((s, o) => s + num(o.price), 0);
  const ageOf = (o) => daysSince(o.date) || 0;
  const bk = [[0, 15, "#3FD1CE", "até 15 dias"], [16, 30, "#FFD166", "16–30 dias"], [31, 1e9, "#FF6B6B", "+30 dias"]].map(([a, b, c, l]) => ({ c, l, v: arList.filter((o) => ageOf(o) >= a && ageOf(o) <= b).reduce((s, o) => s + num(o.price), 0) }));
  const recebidoMes = data.orders.filter((o) => isSale(o) && o.paid && monthKey(o.date) === mk).reduce((s, o) => s + num(o.price), 0);
  const ageColor = (d) => (d > 30 ? "#FF6B6B" : d > 15 ? "#FFD166" : "#3FD1CE");
  // custos fixos
  const fixed = (data.fixedCosts || []).slice().sort((a, b) => (num(a.day) || 1) - (num(b.day) || 1));
  const paidSum = fixed.filter((c) => fixPaid(c, mk)).reduce((s, c) => s + num(c.value), 0);
  const togglePaid = (c, v) => { const pm = (c.paidMonths || []).filter((m) => m !== mk); logAs(`${v ? "Marcou como pago" : "Desmarcou o pagamento de"}: ${c.name} (${monthLabel})`); saveItem("fixedCosts", { ...c, paidMonths: v ? [...pm, mk] : pm }); };
  const dueByDay = {}; fixed.forEach((c) => { const d = +fixDue(c, mk).slice(8, 10); (dueByDay[d] = dueByDay[d] || []).push(c); });
  const fixStatus = (c) => {
    if (fixPaid(c, mk)) return null;
    const dd = Math.round((new Date(fixDue(c, mk) + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000);
    if (mk > thisMonth) return { t: `em ${dd} dias`, c: "#7F9A9B" };
    if (dd > 0) return { t: dd === 1 ? "amanhã" : `em ${dd} dias`, c: dd <= 3 ? "#FFD166" : "#7F9A9B" };
    if (dd === 0) return { t: "vence hoje", c: "#FFD166" };
    return { t: `venceu há ${-dd} dia${dd === -1 ? "" : "s"}`, c: "#FF6B6B" };
  };
  const sCode = (n) => (n >= 0 ? "+ " : "− ") + fmt(Math.abs(n));
  return (
    <div className="neo-finpage">
      <div className="neo-pagehead">
        <span className="neo-code">FINANCEIRO</span><h2>Dinheiro do negócio</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          <button className="neo-bg2 ic fin-prev" title="Mês anterior" onClick={() => setMk(shiftMonth(mk, -1))}>‹</button>
          <span className="neo-mlabel">{monthLabel}</span>
          <button className="neo-bg2 ic fin-next" title="Próximo mês" onClick={() => setMk(shiftMonth(mk, 1))}>›</button>
          {sub === "fixos" ? <Btn onClick={() => setModal({ type: "fixedCost" })}><Plus size={16} />Custo fixo</Btn> : <Btn onClick={() => setModal({ type: "cashflow" })}><Plus size={16} />Lançamento</Btn>}
        </div>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 O Financeiro junta tudo sozinho: vendas concluídas (Pedidos), gastos (Investimentos) e custos fixos mensais. Use “Lançamento” só para entradas ou saídas que não passam por esses lugares — assim nada é contado duas vezes.</div>}
      <div className="neo-seg fin-tabs" style={{ width: "max-content", maxWidth: "100%", marginBottom: 14, flexWrap: "wrap" }}>
        {[["fluxo", "📈 Fluxo de caixa", null], ["receber", "💰 A receber", arList.length], ["fixos", "🗓 Custos fixos", fixed.length], ["resultado", "🏁 Resultado", null]].map(([k, l, n]) => <button key={k} className={"fin-tab" + (sub === k ? " on" : "")} data-t={k} onClick={() => setSub(k)}>{l}{n ? <i>{n}</i> : null}</button>)}
      </div>

      {sub === "fluxo" && (
        <React.Fragment>
          <div className="neo-ckpis">
            <Reveal className="neo-hud neo-k fin-k-in" delay={0}><div className="l">Entrou no mês</div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={st.inn} format={fmt} /></div><span className="neo-kd">{dIn == null ? "" : <span className={dIn >= 0 ? "up" : "dn"}>{dIn >= 0 ? "▲" : "▼"} {fmtN(Math.abs(dIn), 0)}% vs mês anterior{recvMonth > 0 ? " · " : ""}</span>}{recvMonth > 0 ? <span style={{ color: "var(--t48)" }}>{fmt(recvMonth)} ainda a receber</span> : dIn == null ? "vendas e entradas avulsas" : ""}</span></Reveal>
            <Reveal className="neo-hud neo-k fin-k-out" delay={60}><div className="l">Saiu no mês</div><div className="v" style={{ color: "var(--t102)" }}><CountUp value={st.out} format={fmt} /></div><span className="neo-kd">gastos {fmt(expOut)} · fixos {fmt(fixOut)}{manOut > 0 ? ` · avulsos ${fmt(manOut)}` : ""}</span></Reveal>
            <Reveal className="neo-hud neo-k fin-k-saldo" delay={120}><div className="l">Saldo do mês <InfoTip text="Tudo que entrou menos tudo que saiu no mês (vendas concluídas, gastos lançados em Investimentos, custos fixos e lançamentos avulsos). Vendas ainda não pagas já entram aqui, porque o dinheiro é seu — só falta receber." /></div><div className="v" style={{ color: st.saldo >= 0 ? "var(--t7)" : "var(--t102)" }}><CountUp value={st.saldo} format={(v) => sCode(v)} /></div><span className="neo-kd">{st.inn > 0 ? `de cada R$ 1 que entrou, ${st.saldo >= 0 ? "sobraram" : "faltaram"} ${fmt(Math.abs(st.saldo) / st.inn)}` : "sem entradas neste mês"}</span></Reveal>
            <Reveal className="neo-hud neo-k fin-k-fix" delay={180}><div className="l">Custos fixos/mês <InfoTip text="Soma das contas que se repetem todo mês (internet, assinaturas, aluguel…). O número de dias é quanto tempo das vendas deste mês (na média por dia) é preciso para pagar essas contas." /></div><div className="v" style={{ color: "var(--t55)" }}><CountUp value={monthFixedTotal} format={fmt} /></div><span className="neo-kd">{fixDays != null ? `≈ ${fixDays} dia${fixDays > 1 ? "s" : ""} de vendas para pagar` : `${fixed.length} conta(s) cadastrada(s)`}</span></Reveal>
          </div>
          <Reveal className="neo-hud neo-finchart" delay={80}>
            <span className="neo-code">SALDO DIA A DIA</span>
            <span className="neo-finleg"><b>━</b> real{todayIdx < nDays && <> &nbsp; <b style={{ opacity: .55 }}>┅</b> previsão (contas fixas que ainda vão vencer)</>}</span>
            <div className="neo-finsvg">
              <svg viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none">
                <defs><linearGradient id="fin-ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--t29)" stopOpacity=".35" /><stop offset="1" stopColor="var(--t29)" stopOpacity="0" /></linearGradient></defs>
                <line x1="0" x2={CW} y1={cy(0)} y2={cy(0)} stroke="var(--t43)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
                {realPath && <path d={`${realPath} L${cx(todayIdx)},${cy(0)} L0,${cy(0)} Z`} fill="url(#fin-ga)" />}
                {realPath && <path className="fin-real" d={realPath} fill="none" stroke="var(--t29)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" style={{ filter: "drop-shadow(0 0 4px var(--t19))" }} />}
                {prevPath && <path className="fin-prevline" d={prevPath} fill="none" stroke="var(--t29)" strokeWidth="2" strokeDasharray="6 6" opacity=".5" vectorEffect="non-scaling-stroke" />}
                {todayIdx > 0 && todayIdx < nDays && <line x1={cx(todayIdx)} x2={cx(todayIdx)} y1="0" y2={CH} stroke="var(--t58)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
              </svg>
              {todayIdx > 0 && todayIdx < nDays && <React.Fragment><span className="neo-findot" style={{ left: `${(todayIdx / nDays) * 100}%`, top: cy(cum[todayIdx]) }} /><span className="neo-fintoday" style={{ left: `${(todayIdx / nDays) * 100}%`, transform: todayIdx / nDays > 0.55 ? "translateX(calc(-100% - 16px))" : undefined }}>HOJE · {fmt(cum[todayIdx])}</span></React.Fragment>}
              {[cMax, 0, cMin].filter((v, i, a) => a.indexOf(v) === i && (v === 0 || Math.abs(cy(v) - cy(0)) > 18)).map((v) => <span key={v} className="neo-finy" style={{ top: cy(v) }}>{fmtK(v)}</span>)}
              <div className="neo-finhov" onMouseLeave={() => setFh(null)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setFh(Math.max(0, Math.min(nDays, Math.round(((e.clientX - r.left) / r.width) * nDays)))); }} onTouchStart={(e) => { const r = e.currentTarget.getBoundingClientRect(); setFh(Math.max(0, Math.min(nDays, Math.round(((e.touches[0].clientX - r.left) / r.width) * nDays)))); }}>
                {fh != null && fh > 0 && (() => { const mv = cum[fh] - cum[fh - 1]; const fut = fh > todayIdx; const pc = (fh / nDays) * 100; return (
                  <React.Fragment>
                    <span className="neo-finvl" style={{ left: pc + "%" }} />
                    <span className="neo-findot h" style={{ left: pc + "%", top: cy(cum[fh]) }} />
                    <div className="neo-fintip" style={{ left: `clamp(90px, ${pc}%, calc(100% - 90px))` }}>
                      <div className="d">DIA {String(fh).padStart(2, "0")}{fut ? " · PREVISÃO" : ""}</div>
                      <div className="v">Saldo {fmt(cum[fh])}</div>
                      <div className={"m" + (mv < 0 ? " n" : mv > 0 ? " p" : "")}>{mv === 0 ? "sem movimento no dia" : (mv > 0 ? "+ " : "− ") + fmt(Math.abs(mv)) + " no dia"}</div>
                    </div>
                  </React.Fragment>
                ); })()}
              </div>
              <div className="neo-finx">{Array.from({ length: nDays }).map((_, i) => ((i + 1) % 4 === 1 ? <span key={i} style={{ left: `${((i + 1) / nDays) * 100}%` }}>{String(i + 1).padStart(2, "0")}</span> : null))}</div>
            </div>
          </Reveal>
          <div className="neo-penbar">
            <div className="neo-fchips">
              {[["all", "Tudo"], ["sale", "🛒 Vendas"], ["card", "💳 Cartão"], ["exp", "🧾 Gastos"], ["fix", "🗓 Fixos"], ["man", "✍ Avulsos"], ["in", "↑ só entradas"], ["out", "↓ só saídas"]].map(([k, l]) => <button key={k} className={"neo-fchip fin-src" + (src === k ? " on" : "")} data-s={k} onClick={() => setSrc(k)}>{l}{k === "in" || k === "out" ? "" : ` ${k === "all" ? st.rows.length : srcCount(k)}`}</button>)}
            </div>
            <div className="neo-search"><SearchIc size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Descrição…" />{q && <button onClick={() => setQ("")}>×</button>}</div>
          </div>
          <div className="neo-expgrid">
            <div className="neo-hud">
              <span className="neo-code">EXTRATO</span>
              {rows.length === 0 ? <Empty icon={BanknoteIc} text={st.rows.length ? "Nada neste filtro" : "Nenhuma movimentação neste mês"} hint="Vendas, gastos e custos fixos entram aqui automaticamente. Use “Lançamento” para entradas/saídas avulsas." /> : days.map((g) => {
                const ds = g.items.reduce((s, r) => s + (r.kind === "in" ? r.value : -r.value), 0);
                return (
                  <React.Fragment key={g.d}>
                    <div className="neo-expday">{new Date(g.d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", weekday: "short" }).replace(".", "").toUpperCase()}<span style={{ color: ds >= 0 ? "var(--t7)" : "var(--t102)" }}>{sCode(ds)}</span></div>
                    {g.items.map((r, i) => {
                      const S = FIN_SRC[r.src] || FIN_SRC.man;
                      const icCol = r.src === "card" ? "#6FA0EA" : r.src === "sale" || r.src === "recv" ? "#3FD1CE" : r.src === "exp" ? "#FF6B6B" : S.c;
                      const id = r.manual ? r.manual.id : `${g.d}-${i}`;
                      return (
                        <div key={id} className="neo-finrow" data-src={r.src} style={menu === id ? { zIndex: 30, position: "relative" } : undefined}>
                          <span className="ic" style={{ color: icCol }}>{r.src === "man" ? (r.kind === "in" ? "↑" : "↓") : S.ic}</span>
                          <div style={{ minWidth: 0 }}><b>{r.title || r.desc.replace(" (a receber)", "")}</b><small>{r.sub}</small></div>
                          <span className="tag" style={{ color: S.c }}>{S.l}</span>
                          <span className="v" style={{ color: r.kind === "in" ? "var(--t7)" : "var(--t102)", opacity: r.src === "recv" ? .75 : 1 }}>{r.kind === "in" ? "+ " : "− "}{fmt(r.value)}</span>
                          <div className="neo-oacts">{r.manual ? <React.Fragment>
                            <button className={"neo-bg2 ic neo-qmore" + (menu === id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === id ? null : id)}>⋯</button>
                            {menu === id && <div className="neo-qmenu"><button onClick={() => { setMenu(null); setModal({ type: "cashflow", item: r.manual }); }}><Pencil size={13} />Editar</button><button className="r fin-del" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir o lançamento "${r.desc}" (${fmt(r.value)})?`)) delItem("cashflow", r.manual.id); }}><Trash2 size={13} />Excluir</button></div>}
                          </React.Fragment> : <span style={{ width: 30 }} />}</div>
                        </div>
                      );
                    })}
                  </React.Fragment>
                );
              })}
              {st.rows.length > 0 && <div className="neo-finsum"><span>Saldo do mês</span><b><span style={{ color: "var(--t7)" }}>{fmt(st.inn)}</span> − <span style={{ color: "var(--t102)" }}>{fmt(st.out)}</span> = <span style={{ color: st.saldo >= 0 ? "var(--t7)" : "var(--t102)" }}>{fmt(st.saldo)}</span></b></div>}
            </div>
            <div className="neo-col">
              <Reveal className="neo-hud neo-fincmp" delay={60}>
                <span className="neo-code">ENTROU × SAIU</span>
                <div><label>Entrou <b style={{ color: "var(--t7)" }}>{fmt(st.inn)}</b></label><div className="tr"><i style={{ width: `${(st.inn / Math.max(1, st.inn, st.out)) * 100}%`, background: "linear-gradient(90deg,#14B8B2,#3FD1CE)" }} /></div></div>
                <div><label>Saiu <b style={{ color: "var(--t102)" }}>{fmt(st.out)}</b></label><div className="tr"><i style={{ width: `${(st.out / Math.max(1, st.inn, st.out)) * 100}%`, background: "linear-gradient(90deg,#c44,#FF6B6B)" }} /></div></div>
                <div className="mini"><span>Gastos (Investimentos)</span><b>{fmt(expOut)}</b></div>
                <div className="mini"><span>Custos fixos</span><b>{fmt(fixOut)}</b></div>
                <div className="mini" style={{ border: 0 }}><span>Saídas avulsas</span><b>{fmt(manOut)}</b></div>
              </Reveal>
              <Reveal className="neo-hud" delay={120}>
                <span className="neo-code">PRÓXIMOS VENCIMENTOS</span>
                {upc.length === 0 ? <div className="neo-empty">{fixed.length ? "Todas as contas fixas estão pagas. 👌" : "Nenhum custo fixo cadastrado."}</div> : upc.map((u) => (
                  <div key={u.c.id} className="neo-findue">
                    <span className="d">{u.due.slice(8, 10)}<small>{new Date(u.due + "T12:00:00").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase()}</small></span>
                    <div>{u.c.name}<em style={{ color: u.days < 0 ? "var(--t102)" : u.days <= 3 ? "var(--t55)" : undefined }}>{u.days < 0 ? `venceu há ${-u.days} dia(s)` : u.days === 0 ? "vence hoje" : u.days === 1 ? "vence amanhã" : `vence em ${u.days} dias`}</em></div>
                    <b>{fmt(u.c.value)}</b>
                  </div>
                ))}
                {upc.length > 0 && <button className="neo-go" style={{ marginTop: 8 }} onClick={() => setSub("fixos")}>Ver custos fixos</button>}
              </Reveal>
              <Reveal className="neo-hud" delay={180}>
                <span className="neo-code">ÚLTIMOS 6 MESES · SALDO</span>
                <div className="neo-expbars fin-bars" style={{ height: 120 }}>
                  {m6.map((x) => (
                    <button key={x.m} className={"exp-bar" + (x.m === mk ? " on" : "") + (x.v < 0 ? " neg" : "")} title={`Saldo ${sCode(x.v)} — clique para ver o mês`} onClick={() => setMk(x.m)}>
                      <small>{x.v !== 0 ? (x.v < 0 ? "−" : "") + fmtN(Math.round(Math.abs(x.v))) : ""}</small>
                      <i style={{ height: Math.max(2, (Math.abs(x.v) / m6max) * 100) + "%" }} />
                      <span>{new Date(x.m + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
                    </button>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </React.Fragment>
      )}

      {sub === "resultado" && (() => {
        const mSales = salesOrders.filter((o) => monthKey(o.date) === mk);
        const receita = mSales.reduce((s, o) => s + num(o.price), 0);
        const cpv = mSales.reduce((s, o) => s + num(o.cost), 0);
        const pecas = mSales.reduce((s, o) => s + num(o.qty), 0);
        const isEquip = (e) => (e.category || e.cat) === "Equipamento";
        const equipTotal = data.expenses.filter(isEquip).reduce((s, e) => s + num(e.value), 0);
        const desgaste = equipTotal / 36;
        const gastosOp = data.expenses.filter((e) => monthKey(e.date) === mk && !isEquip(e) && !STOCK_CATS.includes(e.category || e.cat)).reduce((s, e) => s + num(e.value), 0);
        const taxasCartao = mSales.reduce((s, o) => s + cardFee(o), 0);
        const lucro = receita - cpv - monthFixedTotal - gastosOp - desgaste - taxasCartao;
        const margem = receita > 0 ? lucro / receita : 0;
        const margContrib = receita > 0 ? 1 - (cpv + taxasCartao) / receita : 0;
        const custoMes = monthFixedTotal + gastosOp + desgaste;
        const be = margContrib > 0 ? custoMes / margContrib : 0;
        const ticket = pecas > 0 ? receita / pecas : 0;
        let beDay = null; if (be > 0) { let acc = 0; for (let d = 1; d <= nDays; d++) { const dk = `${mk}-${String(d).padStart(2, "0")}`; acc += mSales.filter((o) => o.date === dk).reduce((s, o) => s + num(o.price), 0); if (acc >= be) { beDay = d; break; } } }
        // patrimônio
        const caixa = data.orders.filter((o) => isDone(o) && isSale(o) && o.paid && !cardWaiting(o)).reduce((s, o) => s + num(o.price) - cardFee(o), 0) - data.expenses.reduce((s, e) => s + num(e.value), 0) + (data.cashflow || []).reduce((s, e) => s + (e.kind === "in" ? 1 : -1) * num(e.value), 0);
        const estFil = data.filaments.reduce((s, f) => s + (num(f.stockG) / 1000) * ((num(f.price) / Math.max(1, num(f.qtyG))) * 1000), 0);
        const estProd = data.products.reduce((s, p) => { const pr = projMap[p.projectId]; return s + num(p.qty) * (pr ? num(pr.cost) : 0); }, 0);
        const firstEquip = data.expenses.filter(isEquip).map((e) => e.date).sort()[0];
        const now = new Date();
        const monthsSince = firstEquip ? Math.max(0, (now.getFullYear() - +firstEquip.slice(0, 4)) * 12 + (now.getMonth() + 1 - +firstEquip.slice(5, 7))) : 0;
        const equipLiq = equipTotal - Math.min(equipTotal, desgaste * monthsSince);
        const patr = caixa + estFil + estProd + equipLiq;
        // cascata
        const steps = [["Vendas", receita, "in"], ["Custo das peças", cpv, "out"], ["Custos fixos", monthFixedTotal, "out"], ["Gastos operac.", gastosOp, "out"], ["Desgaste", desgaste, "out"], ...(taxasCartao > 0 ? [["Taxas cartão", taxasCartao, "out"]] : [])];
        let top = 0; const wf = steps.map(([l, v, k]) => { const hi = k === "in" ? v : top; const lo = k === "in" ? 0 : top - v; top = k === "in" ? v : top - v; return { l, v, k, lo, hi }; });
        wf.push({ l: "Lucro real", v: lucro, k: lucro >= 0 ? "res" : "neg", lo: Math.min(0, lucro), hi: Math.max(0, lucro) });
        const wMin = Math.min(0, ...wf.map((x) => x.lo)); const wMax = Math.max(1, receita); const wSpan = wMax - wMin;
        const pct = (v) => ((v - wMin) / wSpan) * 86;
        return (
          <div className="neo-expgrid neo-resgrid">
            <Reveal className="neo-hud" delay={0}>
              <span className="neo-code">LUCRO REAL DO MÊS</span>
              <div className="neo-finbig res-lucro"><span style={{ color: lucro >= 0 ? "var(--t7)" : "var(--t102)", fontSize: 34 }}><CountUp value={lucro} format={fmt} /></span><small>{receita > 0 ? `margem de ${fmtN(margem * 100, 0)}% · de cada R$ 1 vendido, ${lucro >= 0 ? "sobram" : "faltam"} ${fmt(Math.abs(margem))}` : "sem vendas neste mês"} <InfoTip text="Vendas concluídas do mês, menos o custo das peças vendidas (filamento, energia e materiais de cada pedido), os custos fixos, os gastos que não viram estoque (energia, ferramentas, marketing…) e o desgaste das impressoras (valor das impressoras dividido em 36 meses). Lançamentos avulsos do caixa não entram aqui." /></small></div>
              {receita === 0 && cpv === 0 && custoMes === 0 ? <div className="neo-empty">Nada para mostrar neste mês.</div> : <React.Fragment>
                <div className="neo-wf">
                  {wMin < 0 && <span className="neo-wf0" style={{ bottom: pct(0) + "%" }} />}
                  {wf.map((x, wi) => {
                    const col = x.k === "in" || x.k === "res" ? "var(--c-fat)" : "var(--c-neg)";
                    const endLv = x.k === "in" ? x.hi : x.lo;
                    const link = wi < wf.length - 1 ? <span className="wf-lk" style={{ bottom: pct(endLv) + "%" }} /> : null;
                    return <div key={x.l} className={"wf-col wf-" + x.k} title={`${x.l}: ${fmt(x.v)}`}><i style={{ bottom: pct(x.lo) + "%", height: Math.max(.6, pct(x.hi) - pct(x.lo)) + "%", background: col, opacity: x.k === "out" ? .78 : 1, boxShadow: `0 0 14px ${ca(col, "55")}` }} /><b style={{ bottom: pct(x.hi) + 2 + "%", color: col }}>{x.k === "out" || x.k === "neg" ? "− " : ""}{fmtK(Math.abs(x.v))}</b>{link}</div>;
                  })}
                </div>
                <div className="neo-wfl">{wf.map((x) => <span key={x.l}>{x.l}</span>)}</div>
              </React.Fragment>}
              <div className="neo-resnote">✓ Compras de filamento, material e embalagem <b>não são descontadas de novo</b> — elas já estão no custo das peças vendidas. Equipamentos entram aos poucos, como desgaste.</div>
            </Reveal>
            <div className="neo-col">
              <Reveal className="neo-hud res-be" delay={60}>
                <span className="neo-code">PONTO DE EQUILÍBRIO</span>
                {margContrib <= 0 ? <div className="neo-empty">Registre vendas com custo cadastrado neste mês para calcular.</div> : <React.Fragment>
                  <div className="neo-resl">Para não ter prejuízo você precisa vender <InfoTip text="Quanto é preciso vender no mês para pagar os custos fixos, os gastos operacionais e o desgaste das impressoras, considerando a margem média das vendas deste mês (o que sobra de cada venda depois do custo da peça)." /></div>
                  <div className="neo-resbe"><CountUp value={be} format={fmt} /><small> /mês{ticket > 0 ? ` ≈ ${fmtN(Math.ceil(be / ticket))} peças` : ""}</small></div>
                  <div className="neo-bebar"><i style={{ width: `${Math.min(100, (receita / Math.max(be, receita, 1)) * 100)}%`, background: receita >= be ? "linear-gradient(90deg,#14B8B2,#3FD1CE)" : "linear-gradient(90deg,#F5821F,#FFD166)" }} />{receita > be && <em style={{ left: `${(be / receita) * 100}%` }} />}</div>
                  <div className="neo-resfoot"><span>vendido {fmt(receita)}</span>{receita >= be ? <span style={{ color: "var(--t7)" }}>✓ passou o equilíbrio{beDay ? ` no dia ${beDay}` : ""}</span> : <span style={{ color: "var(--t48)" }}>faltam {fmt(be - receita)}{ticket > 0 ? ` (~${fmtN(Math.ceil((be - receita) / ticket))} peças)` : ""}</span>}</div>
                </React.Fragment>}
              </Reveal>
              <Reveal className="neo-hud neo-fincmp res-patr" delay={120}>
                <span className="neo-code">PATRIMÔNIO</span>
                <span className="neo-finleg">hoje <InfoTip text="O que o negócio tem hoje, somando todo o histórico: dinheiro (tudo que foi recebido menos tudo que foi gasto), filamento no estoque pelo preço pago, peças prontas pelo custo e as impressoras já descontado o desgaste." /></span>
                <div className="mini" style={{ marginTop: 8 }}><span>Dinheiro em caixa</span><b style={{ color: caixa < 0 ? "var(--t102)" : undefined }}>{fmt(caixa)}</b></div>
                <div className="mini"><span>Filamento em estoque</span><b>{fmt(estFil)}</b></div>
                <div className="mini"><span>Peças prontas no estoque</span><b>{fmt(estProd)}</b></div>
                <div className="mini"><span>Impressoras (após desgaste)</span><b>{fmt(equipLiq)}</b></div>
                <div className="mini" style={{ border: 0, color: "var(--t30)" }}><span>Total do negócio</span><b style={{ color: patr >= 0 ? "var(--t7)" : "var(--t102)" }}>{fmt(patr)}</b></div>
              </Reveal>
            </div>
          </div>
        );
      })()}

      {sub === "receber" && (
        <div className="neo-hud neo-finar">
          <span className="neo-code">QUEM ME DEVE</span>
          <div className="neo-finbig"><span style={{ color: "var(--t48)" }}><CountUp value={arTotal} format={fmt} /></span><small>{arList.length} venda(s) em aberto · recebido em {monthLabel.split(" ")[0]}: {fmt(recebidoMes)}</small></div>
          {arTotal > 0 && <React.Fragment>
            <div className="neo-finage">{bk.filter((b) => b.v > 0).map((b) => <i key={b.l} style={{ width: `${(b.v / arTotal) * 100}%`, background: b.c }} title={`${b.l}: ${fmt(b.v)}`} />)}</div>
            <div className="neo-finagel">{bk.map((b) => <span key={b.l}><i style={{ background: b.c }} />{b.l} <b>{fmt(b.v)}</b></span>)}</div>
          </React.Fragment>}
          {(() => { if (!heldSales.length) return null; const by = {}; heldSales.forEach((o) => { const k = o.clientId || "_"; (by[k] = by[k] || { v: 0, c: cliMap[o.clientId] }).v += num(o.price); }); return <div className="neo-heldnote">⏳ <b>{fmt(heldSales.reduce((s, o) => s + num(o.price), 0))}</b> aguardando produção ({Object.values(by).map((x) => `${x.c ? x.c.name : "sem cliente"} ${fmt(x.v)}`).join(" · ")}) — entra aqui quando o resto do pedido ficar pronto.</div>; })()}
          {arList.length === 0 ? <Empty icon={CheckCircle2} text="Tudo recebido!" hint="Nenhuma venda em aberto. Quando uma venda concluída não estiver marcada como paga, ela aparece aqui." /> : arList.map((o) => {
            const c = cliMap[o.clientId]; const d = ageOf(o); const col = ageColor(d);
            return (
              <div key={o.id} className="neo-finarrow" data-id={o.id}>
                <span className="dd" style={{ color: col, boxShadow: `0 0 12px ${ca(col, "33")}` }}>{d}<small>{d === 1 ? "DIA" : "DIAS"}</small></span>
                <div style={{ minWidth: 0 }}><b>{c ? c.name : "Venda sem cliente"}</b><small>{projName(o)} × {fmtN(o.qty)} · venda {fmtDate(o.date)}</small></div>
                <div className="rt">
                  <div className="v">{fmt(num(o.price))}</div>
                  <div className="neo-oacts">
                    <button className="neo-bg2" title="Imagem com QR e chave PIX" onClick={() => openPix(`Venda ${fmtDate(o.date)} · ${projName(o)}`, o.clientId)}>PIX</button>
                    {c && c.phone && <button className="neo-bg2 wa fin-wa" title="Cobrar no WhatsApp" onClick={() => waOpen(c.phone, cobrarMsg(c, [o]))}><WhatsIc size={13} />Cobrar</button>}
                    <button className="neo-bp fin-recv" onClick={() => setModal({ type: "pay", ids: [o.id] })}><CheckCircle2 size={13} />Recebi</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {sub === "receber" && cardWaitList.length > 0 && (
        <div className="neo-hud pay-wait">
          <span className="neo-code" style={{ color: "#6FA0EA" }}>💳 CARTÃO A CAIR NA CONTA</span>
          <div className="neo-finbig"><span><CountUp value={cardWaitTotal} format={fmt} /></span><small>{cardWaitList.length} venda(s) · já pagas pelo cliente, aguardando o {cardCfg().name} <InfoTip text="Vendas pagas no cartão via link. O dinheiro cai na conta alguns dias depois (já sem a taxa). No dia, a venda sai daqui sozinha e conta como recebida no Fluxo." /></small></div>
          {cardWaitList.map((o) => { const c = cliMap[o.clientId]; const due = cardDue(o); const left = Math.round((new Date(due + "T12:00:00") - new Date(todayISO() + "T12:00:00")) / 86400000); return (
            <div key={o.id} className="pay-wrow" data-id={o.id}>
              <div style={{ minWidth: 0 }}><b>{c ? c.name : "Venda sem cliente"}</b><small>{projName(o)} × {fmtN(o.qty)} · {num(o.pay.n) || 1}x · taxa {fmt(cardFee(o))}</small></div>
              <div className="rt"><b>{fmt(cardNet(o))}</b><small>cai {fmtDate(due).slice(0, 5)} · {left === 1 ? "falta 1 dia" : `faltam ${left} dias`}</small></div>
            </div>
          ); })}
        </div>
      )}

      {sub === "fixos" && (
        <div className="neo-hud neo-finfix">
          <span className="neo-code">CUSTOS FIXOS</span>
          <div className="neo-finbig"><span style={{ color: "var(--t55)" }}><CountUp value={monthFixedTotal} format={fmt} /></span><small>por mês · {fixed.length} conta(s) · pago em {monthLabel.split(" ")[0]}: <b style={{ color: "var(--t7)" }}>{fmt(paidSum)}</b></small></div>
          {fixed.length > 0 && <React.Fragment>
            <div className="neo-fincal" style={{ gridTemplateColumns: `repeat(${nDays},1fr)` }}>
              {Array.from({ length: nDays }).map((_, i) => {
                const d = i + 1; const cs = dueByDay[d] || [];
                const cls = cs.length ? (cs.every((c) => fixPaid(c, mk)) ? " pd" : " on") : "";
                return <span key={d} className={cls + (mk === thisMonth && d === +today.slice(8, 10) ? " td" : "")} title={cs.length ? cs.map((c) => `${c.name} — ${fmt(c.value)}${fixPaid(c, mk) ? " (pago)" : ""}`).join("\n") : undefined}>{d}</span>;
              })}
            </div>
            <div className="neo-fincalleg">Régua do mês: <b style={{ color: "var(--t55)" }}>■</b> vence &nbsp;<b style={{ color: "var(--t7)" }}>■</b> pago{mk === thisMonth && <> &nbsp;<b style={{ color: "var(--t38)" }}>▢</b> hoje</>}</div>
          </React.Fragment>}
          {fixed.length === 0 ? <Empty icon={ClockIc} action="Novo custo fixo" onAction={() => setModal({ type: "fixedCost" })} text="Nenhum custo fixo cadastrado" hint="Internet, energia base, assinaturas, aluguel… tudo que se repete todo mês. Eles entram sozinhos no fluxo de caixa e na contabilidade." /> : fixed.map((c) => {
            const s = fixStatus(c); const paid = fixPaid(c, mk);
            return (
              <div key={c.id} className={"neo-finfc" + (paid ? " paid" : "")} data-id={c.id} style={menu === c.id ? { zIndex: 30, position: "relative" } : undefined}>
                <span className="dd">{num(c.day) || 1}<small>DIA</small></span>
                <div style={{ minWidth: 0 }}><b>{c.name}</b><div className="sh" title={`${fmtN((num(c.value) / Math.max(1, monthFixedTotal)) * 100, 0)}% do total`}><i style={{ width: `${(num(c.value) / Math.max(1, monthFixedTotal)) * 100}%` }} /></div></div>
                <span className="v">{fmt(c.value)}</span>
                <span className="st">{paid ? <span className="pill">✓ PAGO</span> : <em style={{ color: s.c }}>{s.t}</em>}<Switch on={paid} title={paid ? "Pago neste mês — clique para desmarcar" : "Marcar como pago neste mês"} onChange={(v) => togglePaid(c, v)} /></span>
                <div className="neo-oacts">
                  <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "fixedCost", item: c })}><Pencil size={13} /></button>
                  <button className={"neo-bg2 ic neo-qmore" + (menu === c.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === c.id ? null : c.id)}>⋯</button>
                  {menu === c.id && <div className="neo-qmenu"><button className="r fix-del" onClick={async () => { setMenu(null); if (await askConfirm(`Remover o custo fixo "${c.name}"?`)) delItem("fixedCosts", c.id); }}><Trash2 size={13} />Excluir</button></div>}
                </div>
              </div>
            );
          })}
          {fixed.length > 0 && <div className="neo-exptotal"><span>Total mensal</span><b style={{ color: "var(--t55)" }}>{fmt(monthFixedTotal)}</b></div>}
        </div>
      )}
    </div>
  );
}

export function FixedCostModal({ item }) {
  const { notify, saveItem, setModal } = useApp();
  const [f, setF] = useState(item || { id: uid(), name: "", value: "", day: "" });
  return (
    <Modal title={item ? "Editar custo fixo" : "Novo custo fixo mensal"} onClose={() => setModal(null)}>
      <Row cols={1}><div><L>Nome da conta</L><In value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="ex: Internet, Energia (parte fixa), Canva Pro" /></div></Row>
      <Row>
        <div><L>Valor mensal (R$)</L><In type="number" step="0.01" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
        <div><L>Dia do vencimento</L><In type="number" min="1" max="31" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} /></div>
      </Row>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.name || !f.value} onClick={() => { saveItem("fixedCosts", f); setModal(null); notify("Custo fixo salvo"); }}>Salvar</Btn>
      </div>
    </Modal>
  );
}

export function CashflowModal({ item }) {
  const { notify, saveItem, setModal } = useApp();
  const [f, setF] = useState(item || { id: uid(), date: todayISO(), kind: "in", desc: "", value: "" });
  return (
    <Modal title="Lançamento avulso no caixa" onClose={() => setModal(null)}>
      <Row>
        <div><L>Tipo</L>
          <Sel value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            <option value="in">ENTRADA (recebi)</option>
            <option value="out">SAÍDA (paguei)</option>
          </Sel>
        </div>
        <div><L>Data</L><In type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
      </Row>
      <Row>
        <div><L>Descrição</L><In value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="ex: Frete pago pelo cliente" /></div>
        <div><L>Valor (R$)</L><In type="number" step="0.01" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
      </Row>
      <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t53)", marginBottom: 12 }}>Use apenas para movimentações que não passam por Pedidos nem Investimentos, para não contar duas vezes.</div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.desc || !f.value} onClick={() => { saveItem("cashflow", f); setModal(null); notify("Lançamento registrado"); }}>Salvar</Btn>
      </div>
    </Modal>
  );
}
