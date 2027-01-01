/* Tela comando
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { CHART_COLORS, ca, projNiches } from "../base/cores-kits.jsx";
import { ClockIc, Layers, Package, Plus, PrinterIc, Trash2, addDays, fmt, fmtDate, fmtN, num, todayISO, uid, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { LayerA, PhotoPrinter, TrendChart, hexShade, isDarkHex } from "../ui/comando-pecas.jsx";
import { Btn, Combo, askConfirm, askText, inputStyle } from "../ui/janelas-campos.jsx";
import { CountUp, Gauge, HoloDonut, Reveal, Ring, Spark } from "../ui/numeros.jsx";
import { Carretel } from "../ui/carretel.jsx";
import { filMinG, isFilLow } from "../base/acabamentos.js";
import { Mascote, filHumor } from "../ui/mascote.jsx";
import { Escritorio } from "./escritorio.jsx";

/* ============================== DASHBOARD ============================== */
export function Dash() {
  const { activeProjects, canMoney, cliMap, data, filMap, isDone, isSale, last6, lateOrders, lowMaterials, lowStock, maintDue, monthFixedTotal, monthHours, monthProfit, monthRevenue, projFilaments, projMap, projName, realProfit, setTab, stockTotal, thisMonth, unpaidSales } = useApp();
  /* v5.39: escritório 3D (padrão) ou Comando clássico; a escolha fica guardada neste aparelho */
  const [visual, setVisual] = useState(() => { try { return localStorage.getItem("gestor3d-comando") === "classico" ? "classico" : "3d"; } catch (e) { return "3d"; } });
  const trocaVisual = (v, soAgora) => { if (!soAgora) { try { localStorage.setItem("gestor3d-comando", v); } catch (e) {} } setVisual(v); };
  const [iaP, setIaP] = useState(visual === "3d" ? "90d" : "mes"); /* na sala, 90 dias: os quadros de clientes não ficam vazios na virada do mês */
  const today = todayISO();
  const rangeOf = (k) => {
    if (k === "mes") return [thisMonth + "-01", today];
    if (k === "90d") return [addDays(today, -89), today];
    if (k === "ano") return [today.slice(0, 4) + "-01-01", today];
    return ["0001-01-01", "9999-12-31"];
  };
  /* periodo anterior equivalente, para comparar */
  const prevRangeOf = (k) => {
    if (k === "mes") { const d = new Date(thisMonth + "-01T12:00:00"); d.setMonth(d.getMonth() - 1); const ps = d.toISOString().slice(0, 7) + "-01"; const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); const day = Math.min(+today.slice(8, 10), last); return [ps, ps.slice(0, 8) + String(day).padStart(2, "0")]; }
    if (k === "90d") return [addDays(today, -179), addDays(today, -90)];
    if (k === "ano") { const y = +today.slice(0, 4) - 1; return [y + "-01-01", y + today.slice(4)]; }
    return null;
  };
  const statsFor = (from, to) => {
    const inR = (d) => d && d >= from && d <= to;
    const done = data.orders.filter((o) => isDone(o) && inR(o.date));
    const sales = done.filter(isSale);
    const produced = done.filter((o) => !o.fromStock);
    const rev = sales.reduce((s, o) => s + num(o.price), 0);
    const cost = sales.reduce((s, o) => s + num(o.cost), 0);
    /* mês atual: custos fixos do mês inteiro, igual ao Financeiro → Resultado */
    const fullMonth = from === thisMonth + "-01" && to === today;
    const rp = realProfit(from, fullMonth ? `${thisMonth}-${String(new Date(+thisMonth.slice(0, 4), +thisMonth.slice(5, 7), 0).getDate()).padStart(2, "0")}` : to);
    const exp = rp.op + rp.fixed + rp.desg + rp.card;
    const profit = rp.profit;
    return { sales, produced, rev, cost, exp, profit, margin: rev > 0 ? (profit / rev) * 100 : null, ticket: sales.length ? rev / sales.length : 0,
      pieces: produced.reduce((s, o) => s + num(o.qty), 0), hours: produced.reduce((s, o) => s + num(projMap[o.projectId] ? projMap[o.projectId].hours : 0) * num(o.qty), 0) };
  };
  const [iaFrom, iaTo] = rangeOf(iaP);
  const cur = statsFor(iaFrom, iaTo);
  const pr = prevRangeOf(iaP);
  const prev = pr ? statsFor(pr[0], pr[1]) : null;
  const prevName = iaP === "mes" ? (() => { const d = new Date(thisMonth + "-01T12:00:00"); d.setMonth(d.getMonth() - 1); return d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""); })() : iaP === "90d" ? "90 dias antes" : iaP === "ano" ? "ano passado" : "";
  const delta = (a, b) => (!prev || !(b > 0) ? null : ((a - b) / Math.abs(b)) * 100);
  const Delta = ({ a, b, pp, extra }) => {
    if (!prev) return <span className="neo-kd">{extra || "desde o início"}</span>;
    const d = pp ? (a == null || b == null ? null : a - b) : delta(a, b);
    if (d == null || !isFinite(d)) return <span className="neo-kd">{extra || "sem base para comparar"}</span>;
    const up = d >= 0;
    return <span className={"neo-kd " + (up ? "up" : "dn")}>{up ? "▲" : "▼"} {fmtN(Math.abs(d), pp ? 1 : 0)}{pp ? " p.p." : "%"} vs {prevName}</span>;
  };
  const iaReceber = unpaidSales.reduce((s, o) => s + num(o.price), 0);
  const iaReceberCli = new Set(unpaidSales.map((o) => o.clientId || "_")).size;
  const rank = (keyFn, valFn, nameFn) => { const m = {}; cur.sales.forEach((o) => { const k = keyFn(o); if (k == null) return; if (!m[k]) m[k] = { k, name: nameFn(k, o), v: 0, q: 0 }; m[k].v += valFn(o); m[k].q += num(o.qty); }); return Object.values(m).filter((x) => x.v > 0).sort((a, b) => b.v - a.v); };
  const iaProdRank = rank((o) => o.projectId, (o) => num(o.price) - num(o.cost), (k, o) => projName(o));
  const iaCliRank = rank((o) => o.clientId || null, (o) => num(o.price), (k) => (cliMap[k] ? cliMap[k].name : "—"));
  const iaNicheRank = rank((o) => { const p = projMap[o.projectId]; return (p && (projNiches(p)[0] || p.niche)) || "Sem nicho"; }, (o) => num(o.price), (k) => k);
  const iaFilRank = (() => { const m = {}; cur.sales.forEach((o) => { const p = projMap[o.projectId]; if (!p) return; const fils = projFilaments(p); if (!fils.length) return; const main = fils.slice().sort((a, b) => num(b.grams) - num(a.grams))[0]; const fid = ((o.filChoices || {}).main) || main.filamentId; const k = fid; if (!m[k]) m[k] = { k, name: filMap[k] ? filMap[k].name : "Filamento removido", v: 0 }; m[k].v += num(o.price) - num(o.cost); }); return Object.values(m).filter((x) => x.v > 0).sort((a, b) => b.v - a.v); })();
  const iaPrinters = data.printers.map((p) => { const deprH = num(p.lifeH) > 0 ? num(p.price) / num(p.lifeH) : 0; const energyH = (num(p.watts) / 1000) * num(data.settings.kwhPrice); const maintTotal = (p.maintLog || []).reduce((s, mm) => s + num(mm.cost), 0); const maintH = num(p.hoursUsed) > 0 ? maintTotal / num(p.hoursUsed) : 0; const custoHora = deprH + energyH + maintH; const recuperado = Math.min(num(p.price), num(p.hoursUsed) * deprH); const paybackPct = num(p.price) > 0 ? Math.min(100, (recuperado / num(p.price)) * 100) : 0; const falta = Math.max(0, num(p.price) - recuperado); return { p, custoHora, paybackPct, falta }; });
  const iaDaysMonth = new Date(+thisMonth.slice(0, 4), +thisMonth.slice(5, 7), 0).getDate();
  const iaCap = num(data.settings.prodHoursPerDay) * iaDaysMonth * Math.max(1, data.printers.length);
  const iaUsePct = iaCap > 0 ? Math.min(100, (monthHours / iaCap) * 100) : 0;
  const alerts = [
    ...lowStock.map((f) => ({ icon: Layers, msg: `Filamento baixo: ${f.name} — ${fmtN(f.stockG)} g` })),
    ...lowMaterials.map((m) => ({ icon: Package, msg: `Material baixo: ${m.name} — ${fmtN(m.stock)} un (mín. ${fmtN(m.minStock)})` })),
    ...maintDue.map((p) => ({ icon: PrinterIc, msg: `Manutenção recomendada: ${p.name} (${fmtN(num(p.hoursUsed) - num(p.lastMaintH || 0))}h desde a última)` })),
    ...lateOrders.map((o) => ({ icon: ClockIc, msg: `Atrasado: ${projName(o)} · previsto ${fmtDate(o.dueDate)}` })),
  ];

  /* filamentos mais usados */
  const [filView, setFilView] = useState("proj");
  const filUsage = (() => {
    const per = {};
    if (filView === "proj") activeProjects.forEach((p) => projFilaments(p).forEach((x) => { per[x.filamentId] = (per[x.filamentId] || 0) + num(x.grams); }));
    else data.orders.filter((o) => isDone(o) && !o.fromStock).forEach((o) => { const p = projMap[o.projectId]; if (p) projFilaments(p).forEach((x) => { per[x.filamentId] = (per[x.filamentId] || 0) + num(x.grams) * num(o.qty); }); });
    return Object.entries(per).map(([id, g]) => ({ id, name: filMap[id] ? filMap[id].name : "Filamento removido", value: +g.toFixed(1), color: filMap[id] ? filMap[id].colorHex : null }))
      .filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  })();
  const hasFilCard = activeProjects.some((p) => projFilaments(p).length > 0);
  /* cor visivel no escuro: preto vira cinza com brilho */
  const visColor = (hex, i) => { if (!hex) return CHART_COLORS[i % CHART_COLORS.length]; return isDarkHex(hex) ? "#6B7A7D" : hexShade(hex, 0); };

  /* saude financeira do mes */
  const marginPct = monthRevenue > 0 ? (monthProfit / monthRevenue) * 100 : null;
  const tips = [];
  let score = 100;
  if (monthRevenue === 0) { score -= 35; tips.push("Nenhuma venda registrada neste mês — que tal enviar um orçamento ou divulgar o catálogo?"); }
  else if (monthProfit < 0) { score -= 35; tips.push("O mês está no vermelho: gastos maiores que o faturamento. Revise compras e preços."); }
  else if (marginPct !== null && marginPct < 20) { score -= 15; tips.push(`Margem líquida de ${fmtN(marginPct, 1)}% está apertada — confira a precificação na calculadora.`); }
  if (lateOrders.length > 0) { score -= Math.min(20, lateOrders.length * 6); tips.push(`${lateOrders.length} pedido(s) atrasado(s) — priorize na aba Pendências.`); }
  if (unpaidSales.length > 0) { score -= Math.min(15, unpaidSales.length * 4); tips.push(`${fmt(unpaidSales.reduce((s, o) => s + num(o.price), 0))} a receber de vendas já entregues — cobre com carinho 😉`); }
  if (lowStock.length + lowMaterials.length > 0) { score -= 10; tips.push("Itens com estoque baixo podem travar a produção — planeje a reposição."); }
  if (monthFixedTotal > 0 && monthRevenue > 0 && monthRevenue < monthFixedTotal) { score -= 10; tips.push("O faturamento do mês ainda não cobre os custos fixos."); }
  score = Math.max(5, Math.min(100, score));
  const health = score >= 75 ? { label: "Saudável", color: "var(--t7)" } : score >= 45 ? { label: "Atenção", color: "var(--t38)" } : { label: "Crítico", color: "var(--t102)" };

  /* meta do mes */
  const goal = num(data.settings.monthlyGoal);
  const goalPct = goal > 0 ? (monthRevenue / goal) * 100 : 0;
  const daysLeft = iaDaysMonth - +today.slice(8, 10);
  const perDay = goal > monthRevenue && daysLeft > 0 ? (goal - monthRevenue) / daysLeft : 0;

  const periods = [["mes", "Mês"], ["90d", "90 dias"], ["ano", "Ano"], ["tudo", "Tudo"]];
  const ChartTip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    const g = (k) => (payload.find((x) => x.dataKey === k) || {}).value || 0;
    const f = g("Faturamento"), l = g("Lucro");
    return (
      <div className="neo-ctip">
        <div className="m">{String(label).toUpperCase()}</div>
        <div className="a">Faturou {fmt(f)} · gastou {fmt(g("Gastos"))}</div>
        <div className={"b" + (l < 0 ? " neg" : "")}>Lucro {fmt(l)}{f > 0 ? ` (${fmtN((l / f) * 100, 0)}%)` : ""}</div>
      </div>
    );
  };
  const kpi = (i, label, value, format, extra, opts) => (
    <Reveal key={label} className={"neo-hud neo-k" + (opts && opts.cls ? " " + opts.cls : "") + (opts && opts.tab ? " clk" : "")} delay={i * 60} onClick={opts && opts.tab ? () => setTab(opts.tab) : undefined}>
      <div className="l">{label}</div>
      <div className="v" style={opts && opts.color ? { color: opts.color } : undefined}>{value == null ? "—" : <CountUp value={value} format={format} />}</div>
      {extra}
      {opts && opts.spark && <Spark values={opts.spark} color={opts.sparkColor} />}
    </Reveal>
  );
  const champ = (i, label, icon, tone, x, sub, tab) => (
    <Reveal key={label} className="neo-hud neo-champ" delay={i * 70} onClick={tab && x ? () => setTab(tab) : undefined}>
      <div className={"ic " + tone}>{icon}</div>
      <div style={{ minWidth: 0 }}><div className="l">{label}</div><b>{x ? x.name : "—"}</b><small>{x ? sub(x) : "sem vendas no período"}</small></div>
    </Reveal>
  );
  const board = (title, code, rows, tone, valFmt) => (
    <div className="neo-board">
      <div className="neo-ttl"><span className="neo-code">{code}</span><b>{title}</b></div>
      {rows.length === 0 ? <div className="neo-empty" style={{ padding: "8px 0" }}>Sem vendas no período.</div> : rows.slice(0, 5).map((x, i) => (
        <div key={x.k} className="neo-lb">
          <span className={"av " + tone}>{tone === "o" ? i + 1 : String(x.name || "?").trim().charAt(0).toUpperCase()}</span>
          <div style={{ minWidth: 0 }}><div className="n">{x.name}</div><div className={"bar " + tone}><i style={{ width: (x.v / rows[0].v * 100) + "%" }} /></div></div>
          <span className={"v " + tone}>{valFmt(x)}</span>
        </div>
      ))}
    </div>
  );

  /* v5.12: conta sem permissão de ver o financeiro vê só a Central de Comando */
  /* v5.39: cada quadro da tela tem nome, para aparecer tanto no Comando clássico quanto nos setores do escritório 3D */
  const pecas = !canMoney ? {} : {
    periodo: (<div className="neo-chips">{periods.map(([k, lb]) => <button key={k} className={iaP === k ? "on" : ""} onClick={() => setIaP(k)}>{lb}</button>)}</div>),
    kpis: (<div className="neo-kpis">
        {kpi(0, "Faturamento", cur.rev, fmt, <Delta a={cur.rev} b={prev && prev.rev} />, { spark: last6.map((x) => x.Faturamento), tab: "fin" })}
        {kpi(1, "Lucro real", cur.profit, fmt, <Delta a={cur.profit} b={prev && prev.profit} />, { color: cur.profit >= 0 ? "var(--t83)" : "var(--t84)", spark: last6.map((x) => x.Lucro), sparkColor: "var(--c-luc)" })}
        {kpi(2, "Margem", cur.margin, (v) => fmtN(v, 1) + "%", <Delta a={cur.margin} b={prev && prev.margin} pp />)}
        {kpi(3, "Ticket médio", cur.ticket, fmt, <span className="neo-kd">{fmtN(cur.sales.length)} venda{cur.sales.length === 1 ? "" : "s"}</span>)}
        {kpi(4, "Peças produzidas", cur.pieces, (v) => fmtN(Math.round(v)), <span className="neo-kd">{fmtN(cur.hours, 1)} h de máquina</span>, { tab: "ped" })}
        {kpi(5, "A receber", iaReceber, fmt, <span className="neo-kd o">{iaReceberCli ? `${iaReceberCli} cliente${iaReceberCli > 1 ? "s" : ""} · em aberto` : "nada em aberto"}</span>, { cls: "or", tab: "pen" })}
      </div>),
    grafico: (<Reveal className="neo-hud neo-chartcard">
          <div className="neo-ttl"><span className="neo-code">CAIXA</span><b>Faturamento × gastos × lucro</b><small>últimos 6 meses</small></div>
          <div className="neo-chartbox">
            <TrendChart data={last6} height="fill" series={[
              { key: "Faturamento", label: "Faturamento", color: "var(--c-fat)", width: 2.5, area: 0.42 },
              { key: "Gastos", label: "Gastos", color: "var(--c-gas)", width: 2, area: 0.12 },
              { key: "Lucro", label: "Lucro", color: "var(--c-luc)", width: 2, dots: true },
            ]} tip={(d) => { const f = num(d.Faturamento), l = num(d.Lucro); return (
              <div className="neo-ctip"><div className="m">{String(d.mes).toUpperCase()}</div><div className="a">Faturou {fmt(f)} · gastou {fmt(num(d.Gastos))}</div><div className={"b" + (l < 0 ? " neg" : "")}>Lucro {fmt(l)}{f > 0 ? ` (${fmtN((l / f) * 100, 0)}%)` : ""}</div></div>
            ); }} />
          </div>
          <div className="neo-leg"><span><i style={{ background: "var(--c-fat)" }} />Faturamento</span><span><i style={{ background: "var(--c-gas)" }} />Gastos</span><span><i style={{ background: "var(--c-luc)", borderRadius: "50%" }} />Lucro</span></div>
        </Reveal>),
    saude: (<Reveal className="neo-hud neo-health" delay={80}>
            <div className="neo-ttl"><span className="neo-code">SAÚDE</span><b>Saúde financeira</b><small>{new Date(today + "T12:00:00").toLocaleDateString("pt-BR", { month: "long" })}</small></div>
            <div className="neo-gwrap"><Gauge score={score} /><div className="neo-gscore" style={{ color: health.color }}><CountUp value={score} /><span>/100 · {health.label}</span></div></div>
            {tips.length > 0 ? tips.slice(0, 3).map((t, i) => <div key={i} className="neo-tip">{t}</div>) : <div className="neo-tip">Tudo em ordem: vendas no azul, produção em dia e recebimentos sob controle. 🎉</div>}
            {alerts.length > 0 && <details className="neo-alerts"><summary>Ver avisos ({alerts.length})</summary>{alerts.map((a, i) => <div key={i}><a.icon size={13} />{a.msg}</div>)}</details>}
          </Reveal>),
    meta: (<Reveal className="neo-hud neo-goal" delay={140}>
            <div className="neo-ttl"><span className="neo-code">META</span><b>Meta do mês</b></div>
            {goal > 0 ? (
              <div className="neo-goalrow">
                <Ring pct={goalPct} size={86} stroke={9} color={goalPct >= 100 ? "var(--t83)" : "var(--t38)"}><b>{fmtN(Math.min(999, goalPct), 0)}%</b></Ring>
                <div><div className="big"><CountUp value={monthRevenue} format={fmt} /></div><div className="sub">de {fmt(goal)} · {daysLeft > 0 ? `faltam ${daysLeft} dia${daysLeft > 1 ? "s" : ""}` : "último dia"}</div>
                  <div className="sub2">{goalPct >= 100 ? "Meta batida! 🎉" : perDay > 0 ? `≈ ${fmt(perDay)} por dia para chegar lá` : ""}</div></div>
              </div>
            ) : <div className="neo-empty" style={{ padding: "6px 0" }}>Defina quanto quer faturar por mês em <a onClick={() => setTab("cfg")}>Configurações → Central de Comando</a>.</div>}
          </Reveal>),
    campeoes: (<div className="neo-champs">
        {champ(0, "Produto que mais lucra", "🏆", "", iaProdRank[0], (x) => fmt(x.v) + " de lucro", "proj")}
        {champ(1, "Cliente que mais compra", "👑", "o", iaCliRank[0], (x) => fmt(x.v), "cli")}
        {champ(2, "Nicho que mais vende", "🎯", "", iaNicheRank[0], (x) => fmt(x.v), null)}
        {champ(3, "Filamento com mais retorno", "🧵", "o", iaFilRank[0], (x) => fmt(x.v) + " de lucro", "stk")}
      </div>),
    maquinas: (<Reveal className="neo-hud" delay={80}>
          <div className="neo-ttl"><span className="neo-code">MÁQUINAS</span><b>Impressoras se pagando</b></div>
          {iaPrinters.length === 0 ? <div className="neo-empty">Nenhuma impressora cadastrada.</div> : iaPrinters.map((it, i) => (
            <div key={it.p.id} className="neo-mach">
              <Ring pct={it.paybackPct} color={i % 2 ? "var(--t38)" : "var(--t7)"}><b>{fmtN(it.paybackPct, 0)}%</b></Ring>
              <div><b>{it.p.name}</b><small>{fmt(it.custoHora)}/h · {it.falta > 0 ? `falta ${fmt(it.falta)}` : "já se pagou ✓"}</small></div>
            </div>
          ))}
          {data.printers.length > 0 && <div className="neo-cap">USO DA CAPACIDADE NO MÊS · {fmtN(iaUsePct, 0)}%<div className="bar"><i style={{ width: iaUsePct + "%" }} /></div><small>~{fmtN(Math.max(0, iaCap - monthHours), 0)} h livres de {fmtN(iaCap, 0)} h</small></div>}
        </Reveal>),
    nichos: (<Reveal className="neo-hud">
          <div className="neo-ttl"><span className="neo-code">NICHOS</span><b>Vendas por nicho</b><small>{periods.find((x) => x[0] === iaP)[1].toLowerCase()}</small></div>
          {iaNicheRank.length === 0 ? <div className="neo-empty">Sem vendas no período.</div> : (
            <HoloDonut gid="nic" totalLabel="TOTAL" unit={(v) => fmt(v)} items={iaNicheRank.map((x, i) => ({ name: x.name, value: x.v, color: ["var(--t7)", "var(--t38)", "var(--t216)", "var(--t262)", "var(--t102)", "var(--t263)", "var(--t264)", "var(--t161)"][i % 8] }))} />
          )}
        </Reveal>),
    consumo: (hasFilCard && (
          <Reveal className="neo-hud" delay={80}>
            <div className="neo-ttl"><span className="neo-code">CONSUMO</span><b>Filamentos mais usados</b>
              <div className="neo-chips sm" style={{ marginLeft: "auto" }}>{[["proj", "Projetos ativos"], ["real", "Consumo real"]].map(([v, lb]) => <button key={v} className={filView === v ? "on" : ""} onClick={() => setFilView(v)}>{lb}</button>)}</div>
            </div>
            {filUsage.length === 0 ? <div className="neo-empty">Nenhum pedido produzido ainda — conclua pedidos de produção para ver o consumo real.</div> : (
              <HoloDonut gid="fil" totalLabel="GRAMAS" unit={(v) => fmtN(v) + " g"} items={filUsage.map((x, i) => ({ name: x.name, value: x.value, color: visColor(x.color, i), glow: x.color && isDarkHex(x.color) ? "#99AABB" : null }))} />
            )}
            <div className="neo-foot">{filView === "proj" ? "Gramas por peça somadas nos projetos ativos — de quais carretéis seu catálogo depende." : "Gramas baixadas nos pedidos produzidos — o que você realmente mais gasta."}</div>
          </Reveal>
        )),
    rankClientes: (board("Top clientes", "RANKING", iaCliRank, "t", (x) => fmt(x.v))),
    rankProdutos: (board("Top produtos por lucro", "PRODUTOS", iaProdRank, "o", (x) => fmt(x.v))),
  };
  if (visual === "3d") return <Escritorio pecas={pecas} periodo={iaP} nomePeriodo={(periods.find((x) => x[0] === iaP) || [])[1]} clientes={iaCliRank} produtos={iaProdRank} vendas={cur} diasMes={daysLeft} meta={goal} maquinas={iaPrinters} onClassico={trocaVisual} />;
  const botao3d = <div className="esc-volta"><button onClick={() => trocaVisual("3d")}>Abrir o escritório 3D</button></div>;
  if (!canMoney) return <div className="neo-dash">{botao3d}<CommandCenter /></div>;
  return (
    <div className="neo-dash">
      {botao3d}
      <CommandCenter />
      <div className="neo-sec2">
        <span>Números do negócio</span>
        {pecas.periodo}
      </div>

      {pecas.kpis}

      <div className="neo-g2">
        {pecas.grafico}
        <div className="neo-col">
          {pecas.saude}
          {pecas.meta}
        </div>
      </div>

      {pecas.campeoes}

      <div className="neo-g3">
        <Reveal className="neo-hud">
          <div className="neo-ttl"><span className="neo-code">MATERIAL</span><b>Carretéis</b><small>{fmtN(stockTotal / 1000, 2)} kg disponível</small></div>
          {data.filaments.length === 0 ? <div className="neo-empty">Lance a compra de filamento na aba Investimentos e ele aparece aqui.</div> : (
            <div className="neo-spools">
              {data.filaments.map((x) => {
                const low = isFilLow(x, data.settings);
                const pct = Math.min(100, (num(x.stockG) / Math.max(1, num(x.qtyG))) * 100);
                return (
                  <div key={x.id} className={"neo-spool" + (low ? " low" : "")} title={`${x.name} · ${x.type || ""} ${x.color || ""} · ${fmtN(x.stockG)} g de ${fmtN(x.qtyG)} g`} onClick={() => setTab("stk")}>
                    {low && <span className="neo-falert" title={`Acabando: abaixo de ${fmtN(filMinG(x, data.settings))} g`}>⚠</span>}
                    <Carretel f={x} pct={pct} capG={x.qtyG} low={low} />
                    <b>{x.name}</b><small>{fmtN(x.stockG)} g</small>
                  </div>
                );
              })}
            </div>
          )}
        </Reveal>
        {pecas.maquinas}
        <Reveal className="neo-hud" delay={160}>
          {pecas.rankClientes}
          <div style={{ height: 12 }} />
          {pecas.rankProdutos}
        </Reveal>
      </div>

      <div className="neo-g2b">
        {pecas.nichos}
        {pecas.consumo}
      </div>
    </div>
  );
}

/* em partes: so conta peca com todas as partes */
export function ProductionProgress({ o, compact }) {
  const { isPartsProj, partPrinted, printedOf, projMap } = useApp();
  const total = num(o.qty), done = printedOf(o), pct = total > 0 ? Math.min(100, (done / total) * 100) : 0;
  const pp = projMap[o.projectId];
  return (
    <div className="prod-progress" style={{ minWidth: compact ? 150 : 0 }}>
      <div style={{ height: compact ? 5 : 8, background: "var(--t68)", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ height: "100%", width: pct + "%", background: done >= total ? "#14A6A4" : "#F47A20", borderRadius: 99 }} />
      </div>
      <div className="prod-progress-text" style={{ font: (compact ? "500 11px" : "600 12.5px") + " Inter,sans-serif", color: "var(--t243)", marginTop: 3 }}>
        <b style={{ color: "var(--t6)" }}>{fmtN(done)}</b> de {fmtN(total)} {pp && isPartsProj(pp) ? "peça(s) pronta(s)" : "impressos"}{done < total ? ` · faltam ${fmtN(total - done)}` : " · completo"}
      </div>
      {pp && isPartsProj(pp) && (
        <div className="prod-parts" style={{ font: "500 " + (compact ? "10.5px" : "11.5px") + " Inter,sans-serif", color: "var(--t53)", marginTop: 2 }}>
          {pp.parts.map((pt) => { const n = partPrinted(o, pt.id); return `${pt.name || "Parte"} ${fmtN(n)}/${fmtN(total)}${n >= total ? " ✔" : ""}`; }).join(" · ")}
        </div>
      )}
    </div>
  );
}

/* so="tarefas" | "linha" | "avisos": devolve só essa parte (usado no escritório 3D) */
export function CommandCenter({ so, vez = 0 } = {}) {
  const { CC_DRAG, animPref, precosAuto, precosSt, isSale, assistantTips, canMoney, perm, lowMaterials, lowStock, cardWaitTotal, ccSendTo, cliMap, colorName, data, fmtDM, fmtDur, monthRevenue, parallelFinishHours, pendingOrdersList, printerJob, printerQueue, printingJob, projName, setDataQuiet, setModal, setTab, unpaidSales, waOpen } = useApp();
  const q = printerQueue();
  const hpd = q.hpd;
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite";
  /* v5.12: quem não é o administrador é cumprimentado pelo próprio nome ("quem é você?" nas Tarefas) */
  const owner = perm ? (() => { try { return String(localStorage.getItem("gestor3d-myname") || "").trim(); } catch (e) { return ""; } })() : String(data.settings.ownerName || "").trim();
  const queueH = q.cols.reduce((s, c) => s + c.hours, 0) + q.none.hours;
  const queueDays = queueH > 0 ? Math.max(1, Math.ceil((data.printers.length > 1 ? parallelFinishHours(0) : queueH) / hpd)) : 0;
  const inProd = pendingOrdersList.filter((o) => !o.fromStock).length;
  const toReceive = unpaidSales.reduce((s, o) => s + num(o.price), 0);
  const tips = assistantTips(q).filter((t) => canMoney || !["pay", "fix"].includes(t.k)); /* v5.12: sem financeiro, não mostra valores a receber */
  const lanes = [...q.cols, ...(q.none.items.length ? [q.none] : [])];
  const maxH = Math.max(0, ...lanes.map((c) => c.hours));
  const winDays = Math.max(2, Math.ceil(maxH / hpd));
  const W = winDays * hpd;
  const dayLabel = (d) => d === 0 ? "hoje" : d === 1 ? "amanhã" : new Date(addDays(todayISO(), d) + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "");
  const [overLane, setOverLane] = useState(null);
  const activeN = q.cols.filter((c) => printingJob(c.pr.id)).length;
  /* v5.8: assistente na barra de cima (uma sugestao por vez) */
  /* v5.10 (teste): assistente maior, um aviso por vez com flechas; cada filamento (e, v5.11, material/embalagem) acabando vira um aviso com "Onde comprar" */
  const [tipI, setTipI] = useState(0);
  const lowFil = lowStock.slice().sort((a, b) => num(a.stockG) - num(b.stockG));
  /* v5.30: o preço automático viu que baixou no Mercado Livre */
  const baixou = (it) => {
    const auto = precosSt && (precosSt.ml || precosSt.shopee) ? precosAuto || {} : {};
    const best = (it.buyLinks || []).map((l) => auto[l.url]).filter((r) => r && r.ok !== false && r.prev_price != null && +r.price < +r.prev_price).sort((a, b) => (+a.price - +a.prev_price) - (+b.price - +b.prev_price))[0];
    return best ? <> <b className="asst-baixou">📉 Baixou {fmt(+best.prev_price - +best.price)} {best.loja === "shopee" ? "na Shopee" : "no Mercado Livre"}.</b></> : null;
  };
  const avisos = tips.flatMap((t) => t.k !== "fil" ? [t] : lowFil.map((f) => ({ k: "fil", tone: "o", label: "🛒 Onde comprar", go: () => setModal({ type: "buy", filamentId: f.id }),
    text: <span>O filamento <b>{String(f.name).trim()}</b> está acabando: restam <b>{fmtN(f.stockG)} g</b> (aviso em {fmtN(filMinG(f, data.settings))} g).{baixou(f)}</span> })))
    /* v5.11: material e embalagem abaixo do mínimo também viram aviso com "Onde comprar" */
    .concat(lowMaterials.slice().sort((a, b) => num(a.stock) / Math.max(1, num(a.minStock)) - num(b.stock) / Math.max(1, num(b.minStock))).map((m) => ({ k: "mat", tone: "o", label: "🛒 Onde comprar", go: () => setModal({ type: "buy", materialId: m.id }),
      text: <span>{m.category === "Embalagem" ? "A embalagem" : "O material"} <b>{String(m.name).trim()}</b> está acabando: restam <b>{fmtN(m.stock)} un</b> (mínimo {fmtN(m.minStock)} un).{baixou(m)}</span> })));
  const nAv = avisos.length, curI = nAv ? Math.min(tipI, nAv - 1) : 0, cur = nAv ? avisos[curI] : null;
  /* v5.8: tarefas / anotacoes rapidas (sincroniza pela nuvem; feitas somem depois de 7 dias) */
  const [tk, setTk] = useState({ text: "", type: "", due: "", clientId: "", more: false });
  const [tEdit, setTEdit] = useState(null);
  const [tDoneOpen, setTDoneOpen] = useState(false);
  const [tDrag, setTDrag] = useState(null);
  const myName = (() => { try { return localStorage.getItem("gestor3d-myname") || ""; } catch (e) { return ""; } })();
  const tasks = data.tasks || [];
  const cut7 = Date.now() - 7 * 864e5;
  const tOpen = tasks.filter((t) => !t.done).slice().sort((a, b) => num(a.pos) - num(b.pos));
  const tDone = tasks.filter((t) => t.done && new Date(t.doneAt || 0).getTime() >= cut7).sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));
  useEffect(() => { if (tasks.some((t) => t.done && new Date(t.doneAt || 0).getTime() < cut7)) setDataQuiet((d) => ({ ...d, tasks: (d.tasks || []).filter((t) => !(t.done && new Date(t.doneAt || 0).getTime() < cut7)) })); }, [tasks.length]);
  const setTasks = (fn) => setDataQuiet((d) => ({ ...d, tasks: fn(d.tasks || []) }));
  const addTask = () => {
    const text = tk.text.trim(); if (!text) return;
    const maxPos = tasks.reduce((m, t) => Math.max(m, num(t.pos)), 0);
    setTasks((ts) => [...ts, { id: uid(), text, type: tk.type, due: tk.due, clientId: tk.clientId, by: myName, at: new Date().toISOString(), pos: maxPos + 1, done: false }]);
    setTk({ text: "", type: "", due: "", clientId: "", more: tk.more });
  };
  const patchTask = (id, p) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const dropTask = (overId) => {
    if (!tDrag || tDrag === overId) return;
    const ids = tOpen.map((t) => t.id).filter((x) => x !== tDrag); const i = ids.indexOf(overId);
    ids.splice(i < 0 ? ids.length : i, 0, tDrag);
    setTasks((ts) => ts.map((t) => (ids.includes(t.id) ? { ...t, pos: ids.indexOf(t.id) + 1 } : t)));
    setTDrag(null);
  };
  const T_TYPES = { orc: ["📄", "Orçamento", "#F5A04A"], resp: ["💬", "Responder", "#6FA0EA"], imp: ["🖨", "Imprimir", "#3FD1CE"], ent: ["📦", "Entregar", "#B48CF0"], cob: ["💰", "Cobrar", "#F0605F"], comp: ["🛒", "Comprar", "#9fdcda"] };
  const dueTxt = (d) => { if (!d) return ""; const t = todayISO(); if (d === t) return "hoje"; if (d === addDays(t, 1)) return "amanhã"; if (d < t) return "venceu " + fmtDM(d); return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", ""); };
  const agoTxt = (iso) => { if (!iso) return ""; const d = iso.slice(0, 10); const hm = new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); return d === todayISO() ? hm : d === addDays(todayISO(), -1) ? "ontem" : fmtDM(d); };
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 60000); return () => clearInterval(t); }, []);
  const tarefas = (
        <div className="neo-hud neo-bot neo-tasks">
          <div className="neo-ttl"><span className="neo-code">TAREFAS</span><b>A fazer</b><small>{tOpen.length ? `${tOpen.length}` : "nada pendente"}</small>
            <a className="tk-me" title="Seu nome neste aparelho (aparece em quem anotou)" onClick={async () => { const v = await askText("Seu nome neste aparelho (aparece nas tarefas que você anotar):", myName); if (v != null) { try { localStorage.setItem("gestor3d-myname", v.trim()); } catch (e) {} setTick((x) => x + 1); } }}>{myName ? `anotando como ${myName}` : "quem é você?"} ✎</a></div>
          <div className="tk-add">
            <input className="tk-in" value={tk.text} placeholder='✎ Anotar… ex: "Orçamento Raquel – chaveiros"' onChange={(e) => setTk({ ...tk, text: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTask(); } }} />
            <button className="tk-plus" onClick={addTask} disabled={!tk.text.trim()} title="Adicionar (Enter)"><Plus size={16} /></button>
          </div>
          <div className="tk-types">
            {Object.entries(T_TYPES).map(([k, [ic, nm]]) => <button key={k} className={"tk-ty" + (tk.type === k ? " on" : "")} data-ty={k} onClick={() => setTk({ ...tk, type: tk.type === k ? "" : k })}>{ic} {nm}</button>)}
            <button className={"tk-ty tk-moreb" + (tk.more || tk.due || tk.clientId ? " on" : "")} onClick={() => setTk({ ...tk, more: !tk.more })}>📅 prazo · 👤 cliente</button>
          </div>
          {tk.more && (
            <div className="tk-more">
              <div className="tk-due">{[["hoje", todayISO()], ["amanhã", addDays(todayISO(), 1)]].map(([l, v]) => <button key={l} className={"tk-ty" + (tk.due === v ? " on" : "")} onClick={() => setTk({ ...tk, due: tk.due === v ? "" : v })}>{l}</button>)}<input type="date" className="tk-date" value={tk.due} onChange={(e) => setTk({ ...tk, due: e.target.value })} /></div>
              <div className="tk-cli"><Combo value={tk.clientId} onChange={(v) => setTk({ ...tk, clientId: v })} placeholder="— cliente (opcional) —" options={[{ value: "", label: "— sem cliente —" }, ...data.clients.map((c) => ({ value: c.id, label: c.name, sub: c.phone || "" }))]} /></div>
            </div>
          )}
          <div className="tk-list">
            {tOpen.length === 0 && <div className="tk-empty">Nada anotado. Escreva acima e aperte Enter ✓</div>}
            {tOpen.map((t) => {
              const ty = T_TYPES[t.type]; const c = t.clientId ? cliMap[t.clientId] : null; const late = t.due && t.due < todayISO();
              return (
                <div key={t.id} className={"tk-row" + (tDrag === t.id ? " drag" : "")} data-id={t.id} draggable={tEdit !== t.id}
                  onDragStart={(e) => { setTDrag(t.id); try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id); } catch (x) {} }}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); dropTask(t.id); }} onDragEnd={() => setTDrag(null)}>
                  <span className="tk-grip" title="Arraste para mudar a ordem">⋮⋮</span>
                  <input type="checkbox" className="tk-chk" checked={false} onChange={() => patchTask(t.id, { done: true, doneAt: new Date().toISOString(), doneBy: myName })} title="Feita" />
                  <div className="tk-body">
                    {tEdit === t.id
                      ? <input className="tk-edit" autoFocus defaultValue={t.text} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== t.text) patchTask(t.id, { text: v }); setTEdit(null); }} onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setTEdit(null); }} />
                      : <div className="tk-txt" onClick={() => setTEdit(t.id)} title="Toque para editar">{ty && <span className="tk-tag" style={{ color: ty[2], borderColor: ca(ty[2], "66") }}>{ty[1].toUpperCase()}</span>}<b>{t.text}</b></div>}
                    <div className="tk-meta">{c && <span>👤 {c.name}</span>}{t.due && <span className={late ? "late" : t.due === todayISO() ? "today" : ""}>📅 {dueTxt(t.due)}</span>}<span>{[t.by, agoTxt(t.at)].filter(Boolean).join(" ")}</span></div>
                  </div>
                  {t.type === "orc" && c && <button className="tk-go" onClick={() => setModal({ type: "quote", clientId: c.id })}>Fazer agora →</button>}
                  {(t.type === "resp" || t.type === "cob") && c && c.phone && <button className="tk-go" onClick={() => waOpen(c.phone, `Olá, ${c.name.split(" ")[0]}! `)}>WhatsApp →</button>}
                  <button className="tk-del" title="Apagar" onClick={async () => { if (await askConfirm(`Apagar a tarefa "${t.text}"?`)) setTasks((ts) => ts.filter((x) => x.id !== t.id)); }}><Trash2 size={13} /></button>
                </div>
              );
            })}
            {tDrag && tOpen.length > 1 && <div className="tk-endzone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); dropTask(null); }}>soltar no fim</div>}
          </div>
          {tDone.length > 0 && (
            <div className="tk-done">
              <a onClick={() => setTDoneOpen(!tDoneOpen)}>{tDoneOpen ? "▾" : "▸"} Feitas ({tDone.length}) <small>somem depois de 7 dias</small></a>
              {tDoneOpen && tDone.map((t) => (
                <div key={t.id} className="tk-row done" data-id={t.id}>
                  <input type="checkbox" className="tk-chk" checked onChange={() => patchTask(t.id, { done: false, doneAt: "", pos: tasks.reduce((m, x) => Math.max(m, num(x.pos)), 0) + 1 })} title="Voltar para a fazer" />
                  <div className="tk-body"><div className="tk-txt"><s>{t.text}</s></div><div className="tk-meta"><span>feita {agoTxt(t.doneAt)}{t.doneBy ? ` · ${t.doneBy}` : ""}</span></div></div>
                </div>
              ))}
            </div>
          )}
        </div>
  );
  const linha = (
      <div className="neo-hud">
        <div className="neo-ttl"><span className="neo-code">FILA</span><b>Linha do tempo de produção</b><small>{hpd}h de produção por dia · arraste um pedido para outra impressora</small></div>
        {lanes.every((c) => c.items.length === 0) ? <div className="neo-empty">Nada na fila de produção.</div> : (
          <div className="neo-tl">
            {lanes.map((c) => {
              const pid = c.pr ? c.pr.id : "";
              let cum = 0;
              return (
                <React.Fragment key={pid || "none"}>
                  <div className="neo-pn"><i className={c.hours > 0 ? "" : "off"} />{c.pr ? c.pr.name : "Sem impressora"}</div>
                  <div className={"neo-lane" + (overLane === (pid || "none") ? " over" : "")} data-lane={pid}
                    onDragOver={(e) => { e.preventDefault(); if (overLane !== (pid || "none")) setOverLane(pid || "none"); }}
                    onDragLeave={() => setOverLane(null)}
                    onDrop={(e) => { e.preventDefault(); setOverLane(null); const o = data.orders.find((x) => x.id === CC_DRAG.id); CC_DRAG.id = null; if (o && (o.printerId || "") !== pid) ccSendTo(o, pid); }}>
                    {c.items.filter((it) => it.hours > 0).map((it, i) => {
                      const left = (cum / W) * 100; cum += it.hours;
                      const w = Math.max(2.5, (it.hours / W) * 100);
                      const can = !it.parts;
                      return (
                        <div key={it.o.id + i} className={"neo-job " + (c.pr ? (i % 2 ? "b" : "a") : "g") + (it.late ? " late" : "")} style={{ left: Math.min(left, 97.5) + "%", width: Math.min(w, 100 - Math.min(left, 97.5)) + "%" }}
                          draggable={can} onDragStart={can ? (e) => { CC_DRAG.id = it.o.id; try { e.dataTransfer.setData("text/plain", it.o.id); e.dataTransfer.effectAllowed = "move"; } catch (er) { /* jsdom */ } } : undefined}
                          title={`${projName(it.o)} × ${fmtN(it.o.qty)}${it.parts ? " (partes: " + it.parts.join(", ") + ")" : ""} · ${fmtN(it.hours, 1)}h · pronto ~${fmtDate(it.finish)}${it.o.dueDate ? " · entrega " + fmtDate(it.o.dueDate) : ""}${can ? "" : " · projeto em partes: troque a impressora de cada parte no pedido"}`}>
                          {it.late ? "⚠ " : ""}{projName(it.o)} × {fmtN(it.o.qty)}{it.parts ? " · " + it.parts.join(", ") : ""}
                        </div>
                      );
                    })}
                    {c.items.every((it) => it.hours <= 0) && <div className="neo-job g" style={{ left: 0, width: "100%", justifyContent: "center" }}>{c.pr ? "livre · solte um pedido aqui" : "—"}</div>}
                    <div className="neo-now" />
                  </div>
                </React.Fragment>
              );
            })}
            <div className="neo-axis">{Array.from({ length: winDays + 1 }).map((_, d) => <span key={d}>{dayLabel(d)}</span>)}</div>
          </div>
        )}
      </div>
  );
  if (so === "tarefas") return tarefas;
  if (so === "linha") return linha;
  /* v5.41: o que o Fil fala no balão, do mais urgente para o menos */
  if (so === "fala") {
    if (!nAv) return null;
    const ordem = { late: 0, fil: 1, mat: 2, fix: 3, pay: 4, orc: 5 }, l = avisos.slice().sort((a, b) => (ordem[a.k] ?? 9) - (ordem[b.k] ?? 9)), t = l[vez % l.length];
    return <><div>{t.text}</div>{t.go && <button className="neo-go" onClick={t.go}>{t.label}</button>}</>;
  }
  if (so === "avisos") return (
    <div className="esc-avisos">
      {nAv === 0 && <div className="neo-tip">Tudo em dia por aqui ✓ Nenhuma pendência urgente.</div>}
      {avisos.map((t, i) => <div key={i} className={"esc-aviso " + (t.tone || "")}><div>{t.text}</div>{t.go && <button className="neo-go" onClick={t.go}>{t.label}</button>}</div>)}
    </div>
  );
  return (
    <div className="neo-cc">
      <div className="neo-hud neo-hero neo-hero2">
        <LayerA size={56} animate gid="hero" />
        <div className="neo-hero-l">
          <h1 className="neo-greet">{greet}{owner ? `, ${owner}` : ""}<br /><em>bora imprimir?</em></h1>
          <div className="neo-stats">
            <div onClick={() => setTab("pen")}>EM PRODUÇÃO<b>{fmtN(inProd)} pedido{inProd === 1 ? "" : "s"}</b></div>
            <div onClick={() => setTab("pen")}>NA FILA<b>{fmtN(queueH, 1)} h</b><small>{queueDays ? `~${queueDays} dia${queueDays > 1 ? "s" : ""}${data.printers.length > 1 ? ` com ${data.printers.length} impressoras` : ""}` : "fila vazia"}</small></div>
            {canMoney && <div className="o" onClick={() => setTab("pen")}>A RECEBER<b>{fmt(toReceive)}</b>{cardWaitTotal > 0 && <small className="cc-card">💳 + {fmt(cardWaitTotal)} no cartão</small>}</div>}
            {canMoney && <div onClick={() => setTab("fin")}>FATURADO NO MÊS<b>{fmt(monthRevenue)}</b></div>}
          </div>
        </div>
        <div className={"neo-asst neo-asst2 " + (cur ? cur.tone || "" : "ok")}>
          <Mascote humor={filHumor(cur)} vendas={data.orders.filter(isSale).length} parado={animPref === "off"} />
          <div className="neo-asst-b">
            <div className="neo-asst-h"><b>Assistente PrintAR</b>{nAv > 1 && <span className="asst-nav2"><button onClick={() => setTipI((curI - 1 + nAv) % nAv)} aria-label="Aviso anterior">‹</button><span>{curI + 1} de {nAv}</span><button onClick={() => setTipI((curI + 1) % nAv)} aria-label="Próximo aviso">›</button></span>}</div>
            <div className="neo-asst-t asst-t2" data-tip={cur ? cur.k : ""}>{cur ? cur.text : "Tudo em dia por aqui ✓ Nenhuma pendência urgente."}</div>
            {cur && cur.go && <button className="neo-go asst-go2" onClick={cur.go}>{cur.label}</button>}
          </div>
        </div>
      </div>

      <div className="neo-mid">
        <div className="neo-hud">
          <div className="neo-ttl"><span className="neo-code">OFICINA</span><b>Impressoras agora</b><small>{data.printers.length ? `${activeN}/${data.printers.length} imprimindo · clique para registrar impressão` : ""}</small></div>
          {data.printers.length === 0 ? (
            <div className="neo-empty">Cadastre suas impressoras em <a onClick={() => setTab("cfg")}>Configurações</a> para ver a oficina ao vivo.</div>
          ) : (
            <div className="neo-printers">
              {q.cols.map((c) => {
                const j = printerJob(c);
                const pj = printingJob(c.pr.id);
                const tone = q.cols.indexOf(c) % 2 === 1 ? "o" : "t";
                const go = pj ? pj.o : j ? j.o : null;
                const finD = pj ? new Date(Date.now() + Math.max(0, pj.left) * 60000) : null;
                const fin = finD ? (finD.toDateString() === new Date().toDateString() ? "" : finD.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " ") + finD.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
                return (
                  <div key={c.pr.id} className={"neo-pr" + (go ? " on" : "")} data-pr={c.pr.id} data-st={pj ? "printing" : j ? "wait" : "free"} title={go ? "Registrar impressão" : ""} onClick={go ? () => setModal(pj && pj.quick ? { type: "quickDone", orderId: go.id, printerId: c.pr.id } : { type: "print", orderId: go.id }) : undefined}>
                    <div className={"neo-holo" + (pj ? " " + tone : "")}>
                      <div className="r1"><span>{c.pr.name}</span><b>{pj ? fmtN(pj.pct * 100, 0) + "%" : j ? "EM ESPERA" : "LIVRE"}</b></div>
                      {pj ? (<>
                        <div className="r2" title={projName(pj.o) + (pj.pt ? " · " + pj.pt.name : "")}>{projName(pj.o)}{pj.pt ? ` · ${pj.pt.name || "Parte"}` : ""}{pj.qty > 1 ? ` · ${fmtN(pj.qty)}×` : ""} · ~{fmtDur(pj.hours * 60)}</div>
                        {pj.fils.length > 0 && <div className="r3">{pj.fils.slice(0, 3).map((fl) => <span key={fl.id}><i style={{ background: fl.colorHex || "var(--t61)" }} />{colorName(fl)}</span>)}</div>}
                        <div className="bar"><i style={{ width: (pj.pct * 100) + "%" }} /></div>
                      </>) : (
                        <div className="r2" title={j ? projName(j.o) : ""}>{j ? `próxima: ${projName(j.o)}${j.it.parts ? " · " + j.it.parts.join(", ") : ""} · ~${fmtN(j.it.hours, 1)}h` : "pronta para a fila"}</div>
                      )}
                    </div>
                    <PhotoPrinter job={pj ? { colors: pj.colors, pct: pj.pct, shape: pj.shape } : null} />
                    <div className="neo-pr-foot">
                      {pj ? (<>
                        <span className="neo-tag on"><i />imprimindo há {fmtDur(pj.mins)}</span>
                        <span className="neo-fin">{pj.hours <= 0 ? "sem tempo na parte" : pj.left > 0 ? `faltam ~${fmtDur(pj.left)} · pronto ${fin}` : "deve ter terminado — registre"}</span>
                      </>) : j ? (<>
                        <span className="neo-tag wait"><i />parada · na fila</span>
                        {j.it.finish && <span className={"neo-fin" + (j.it.late ? " late" : "")}>pronto ~{fmtDM(j.it.finish)}</span>}
                      </>) : <span className="neo-tag"><i />livre</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {tarefas}
      </div>

      {linha}
    </div>
  );
}

export function PrinterQueueBoard() {
  const { cliMap, data, isPartsProj, itemColors, itemColorsLine, logAs, printerQueue, projName, saveItem, setModal } = useApp();
  const q = printerQueue();
  const send = (o, pid) => {
    const pr = data.printers.find((x) => x.id === pid);
    logAs(pid ? `Mandou ${projName(o)} × ${fmtN(o.qty)} para a fila da ${pr ? pr.name : "impressora"}` : `Tirou ${projName(o)} × ${fmtN(o.qty)} da fila da impressora`);
    saveItem("orders", { ...o, printerId: pid });
  };
  const columns = [...q.cols, ...(q.none.items.length ? [q.none] : [])];
  return (
    <div className="queue-board" style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit,minmax(240px,1fr))`, gap: 12, alignItems: "start" }}>
      {columns.map((c) => (
        <div key={c.pr ? c.pr.id : "none"} className="queue-col" data-pr={c.pr ? c.pr.id : ""} style={{ background: "var(--t68)", border: "1px solid " + (c.pr ? "var(--t5)" : "var(--t279)"), borderRadius: 12, padding: 10 }}>
          <div style={{ padding: "2px 4px 8px", borderBottom: "1px solid var(--t5)", marginBottom: 8 }}>
            <div style={{ font: "700 14px 'Space Grotesk',sans-serif", color: c.pr ? "var(--t6)" : "var(--t86)" }}>{c.pr ? c.pr.name : "Sem impressora"}</div>
            <div className="queue-head" style={{ font: "500 11.5px Inter,sans-serif", color: "var(--t53)" }}>
              {c.pr ? (c.hours > 0 ? <span><b style={{ color: "var(--t6)" }}>{fmtN(c.hours, 1)}h</b> na fila · livre em <b style={{ color: "var(--t6)" }}>{fmtDate(c.freeAt)}</b></span> : <span style={{ color: "var(--t7)" }}>livre</span>)
                : `${c.items.length} pedido(s) · ${fmtN(c.hours, 1)}h · escolha uma impressora`}
            </div>
          </div>
          {c.items.length === 0 && <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t196)", padding: "10px 4px" }}>Nada na fila.</div>}
          {c.items.map((it) => {
            const o = it.o, p = it.p;
            return (
              <div key={o.id + (it.parts ? it.parts.join() : "")} className="queue-card" style={{ background: "var(--t28)", border: "1px solid " + (it.late ? "var(--t280)" : "var(--t5)"), borderRadius: 10, padding: "9px 10px", marginBottom: 8 }}>
                <div style={{ font: "600 13px Inter,sans-serif", color: "var(--t6)" }}>{projName(o)} <span style={{ color: "var(--t243)", fontWeight: 400 }}>× {fmtN(o.qty)}</span></div>
                {it.parts && <div style={{ font: "500 11px Inter,sans-serif", color: "var(--t86)" }}>parte(s): {it.parts.join(", ")}</div>}
                {p && itemColors(p, o.filChoices).length > 0 && itemColorsLine(p, o.filChoices)}
                <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t243)", marginTop: 2 }}>{cliMap[o.clientId] ? cliMap[o.clientId].name : o.dest === "estoque" ? "para estoque" : ""}</div>
                <div style={{ margin: "6px 0" }}><ProductionProgress o={o} compact /></div>
                <div className="queue-dates" style={{ display: "flex", justifyContent: "space-between", gap: 8, font: "600 11px 'JetBrains Mono',monospace", color: it.late ? "var(--t251)" : "var(--t243)" }}>
                  <span>{fmtN(it.hours, 1)}h · fica pronto ~{fmtDate(it.finish)}</span>
                  <span>{o.dueDate ? `entrega ${fmtDate(o.dueDate)}` : "sem prazo"}</span>
                </div>
                {it.late && <div className="queue-late" style={{ font: "600 11px Inter,sans-serif", color: "var(--t251)", marginTop: 3 }}>⚠ a fila desta impressora não termina até a entrega</div>}
                <div style={{ display: "flex", gap: 6, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {!(p && isPartsProj(p)) && (
                    <select className="queue-send" value={o.printerId || ""} onChange={(e) => send(o, e.target.value)} title="Mandar para a fila de outra impressora" style={{ ...inputStyle, height: 30, padding: "0 8px", font: "500 12px Inter,sans-serif", flex: "1 1 100%", minWidth: 0 }}>
                      <option value="">{c.pr ? "— tirar da fila —" : "mandar para…"}</option>
                      {data.printers.map((x) => <option key={x.id} value={x.id}>{c.pr && x.id === c.pr.id ? `✓ ${x.name}` : `→ ${x.name}`}</option>)}
                    </select>
                  )}
                  <Btn small onClick={() => setModal({ type: "print", orderId: o.id })} title="Registrar impressão" style={{ flex: "1 1 100%", justifyContent: "center" }}><Plus size={12} />Registrar impressão</Btn>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
