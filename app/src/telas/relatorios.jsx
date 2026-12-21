/* Tela relatorios
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { REP_UI } from "../base/acoes-historico.jsx";
import { CHART_COLORS, LOGO_L, nichesText } from "../base/cores-kits.jsx";
import { BoxSellIc, Boxes, CircleDollarSign, GiftIc, PrintIc, PrinterIc, SearchIc, ShoppingCart, Th, TrendingUp, WrenchIc, XIc, addDays, fmt, fmtDate, fmtN, num, sortRows, todayISO, useSort, useState, fotoUrl } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { DocFooter, DocHeader, PrintFrame } from "./documentos.jsx";
import { ChannelsDocBody, ChannelsPanel, EvolutionDocBody, EvolutionPanel, Forecast, MoneyFlow } from "./relatorios-extra.jsx";
import { Btn, Card, Empty, In, L, Sel } from "../ui/janelas-campos.jsx";
import { CountUp, HoloDonut, Reveal, Stat } from "../ui/numeros.jsx";

export function Reports() {
  const { ECAT_COLOR, ECAT_ICON, InfoTip, RDelta, REP_TILES, STOCK_CATS, clampRange, cliMap, data, isDone, isSale, marginTone, monthDays, printerPayback, printerUsage, projMap, projName, quoteTotal, realProfit, setModal, thisMonth } = useApp();
  const [mode, setModeS] = useState(REP_UI.mode);
  const setMode = (v) => { REP_UI.mode = v; setModeS(v); };
  const [month, setMonthS] = useState(REP_UI.month || thisMonth);
  const setMonth = (v) => { REP_UI.month = v; setMonthS(v); };
  const [from, setFromS] = useState(REP_UI.from || addDays(todayISO(), -6));
  const setFrom = (v) => { REP_UI.from = v; setFromS(v); };
  const [to, setToS] = useState(REP_UI.to || todayISO());
  const setTo = (v) => { REP_UI.to = v; setToS(v); };
  const [rep, setRepS] = useState(REP_UI.rep === "whats" ? "resumo" : REP_UI.rep);
  const [vfAll, setVfAll] = useState(REP_UI.vf || {});
  const setVf = (f) => { const nx = { ...vfAll, [rep]: f }; REP_UI.vf = nx; setVfAll(nx); };
  const [vq, setVqS] = useState("");
  const setVq = (v) => setVqS(v);
  const setRep = (v) => { REP_UI.rep = v; setRepS(v); setVqS(""); };
  const [help, setHelp] = useState(false);

  let rFrom, rTo, label;
  if (mode === "mensal") {
    rFrom = month + "-01";
    const [y, m] = month.split("-").map(Number);
    rTo = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
    label = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(" de ", " ");
  } else if (mode === "semanal") {
    rFrom = from; rTo = addDays(from, 6);
    label = `Semana de ${fmtDate(rFrom)} a ${fmtDate(rTo)}`;
  } else if (mode === "tudo") {
    rFrom = "0001-01-01"; rTo = "9999-12-31";
    label = "Todo o período";
  } else {
    rFrom = from; rTo = to;
    label = `${fmtDate(rFrom)} a ${fmtDate(rTo)}`;
  }
  const [cFrom, cTo] = clampRange(rFrom, rTo);
  const days = Math.max(1, Math.round((new Date(cTo) - new Date(cFrom)) / 86400000) + 1);
  let pFrom, pTo;
  if (mode === "mensal") { const x = new Date(month + "-15T12:00:00"); x.setMonth(x.getMonth() - 1); const pm = x.toISOString().slice(0, 7); pFrom = pm + "-01"; pTo = `${pm}-${String(monthDays(pm)).padStart(2, "0")}`; }
  else { pFrom = addDays(cFrom, -days); pTo = addDays(cFrom, -1); }
  const prevLabel = mode === "mensal" ? new Date(pFrom + "T12:00:00").toLocaleDateString("pt-BR", { month: "long" }) : mode === "tudo" ? "" : `${fmtDate(pFrom)} a ${fmtDate(pTo)}`;
  const shift = (d) => {
    if (mode === "mensal") { const x = new Date(month + "-15T12:00:00"); x.setMonth(x.getMonth() + d); setMonth(x.toISOString().slice(0, 7)); }
    else if (mode === "semanal") setFrom(addDays(from, 7 * d));
  };

  const inR = (d, a, b) => d && d >= a && d <= b;
  const calc = (a, b) => {
    const done = data.orders.filter((o) => isDone(o) && inR(o.date, a, b));
    const sales = done.filter((o) => isSale(o));
    const produced = done.filter((o) => !o.fromStock);
    const exp = data.expenses.filter((e) => inR(e.date, a, b));
    const rp = realProfit(a, b);
    const pieces = produced.reduce((s, o) => s + num(o.qty), 0);
    const hours = produced.reduce((s, o) => s + num(projMap[o.projectId] ? projMap[o.projectId].hours : 0) * num(o.qty), 0);
    const grams = produced.reduce((s, o) => s + num(projMap[o.projectId] ? projMap[o.projectId].grams : 0) * num(o.qty), 0);
    const recebido = sales.filter((o) => o.paid).reduce((s, o) => s + num(o.price), 0);
    const aReceber = sales.filter((o) => !o.paid).reduce((s, o) => s + num(o.price), 0);
    const newClients = data.clients.filter((c) => c.createdAt && inR(c.createdAt.slice(0, 10), a, b)).length;
    const qs = (data.quotes || []).filter((q) => inR(q.date, a, b));
    const qOk = qs.filter((q) => q.status === "Aprovado").length;
    return { sales, produced, exp, rev: rp.rev, rp, profit: rp.profit, margin: rp.rev > 0 ? (rp.profit / rp.rev) * 100 : 0, pieces, hours, grams, recebido, aReceber, newClients, qs: qs.length, qOk, ticket: sales.length ? rp.rev / sales.length : 0 };
  };
  const cur = calc(cFrom, cTo);
  const prev = calc(pFrom, pTo);
  const topProjects = Object.values(cur.sales.reduce((m, o) => { const k = o.projectId; if (!m[k]) m[k] = { name: projMap[k] ? projMap[k].name : "—", qty: 0, rev: 0 }; m[k].qty += num(o.qty); m[k].rev += num(o.price); return m; }, {})).sort((a, b) => b.rev - a.rev).slice(0, 5);
  const topClients = Object.values(cur.sales.reduce((m, o) => { if (!o.clientId) return m; if (!m[o.clientId]) m[o.clientId] = { name: cliMap[o.clientId] ? cliMap[o.clientId].name : "—", rev: 0, n: 0 }; m[o.clientId].rev += num(o.price); m[o.clientId].n += 1; return m; }, {})).sort((a, b) => b.rev - a.rev).slice(0, 5);
  const byNiche = Object.entries(cur.sales.reduce((m, o) => { const p = projMap[o.projectId]; const n = (p && p.niche) || "Sem nicho"; m[n] = (m[n] || 0) + num(o.price); return m; }, {})).map(([name, value], i) => ({ name, value: +value.toFixed(2), color: CHART_COLORS[i % CHART_COLORS.length] })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const catTot = {}; cur.exp.forEach((e) => { const c = e.category || e.cat || "Outro"; catTot[c] = (catTot[c] || 0) + num(e.value); });
  const byCat = Object.entries(catTot).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const expSum = byCat.reduce((s, x) => s + x.value, 0);
  const best = topProjects[0];
  const tile = REP_TILES.find((t) => t[0] === rep) || REP_TILES[0];
  const usage = printerUsage(cFrom, cTo);
  const hasPdf = !["brindes", "itens"].includes(rep);
  const maxP = Math.max(1, ...topProjects.map((p) => p.rev)), maxC = Math.max(1, ...topClients.map((c) => c.rev));

  return (
    <div className="neo-rep">
      <div className="neo-pagehead">
        <span className="neo-code">RELATÓRIOS</span><h2>Relatórios e PDFs</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto", flexWrap: "wrap" }}>
          <div className="neo-seg rep-mode">{[["semanal", "Semana"], ["mensal", "Mês"], ["livre", "Período"], ["tudo", "Tudo"]].map(([k, l]) => <button key={k} className={mode === k ? "on" : ""} data-m={k} onClick={() => setMode(k)}>{l}</button>)}</div>
          {(mode === "mensal" || mode === "semanal") && <React.Fragment><button className="neo-bg2 ic rep-prev" title="Anterior" onClick={() => shift(-1)}>‹</button><span className="neo-mlabel" style={{ minWidth: mode === "semanal" ? 0 : undefined }}>{mode === "mensal" ? label : `${fmtDate(rFrom).slice(0, 5)} – ${fmtDate(rTo).slice(0, 5)}`}</span><button className="neo-bg2 ic rep-next" title="Próximo" onClick={() => shift(1)}>›</button></React.Fragment>}
          {mode === "livre" && <React.Fragment><In type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 150 }} /><span style={{ color: "var(--t18)" }}>até</span><In type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 150 }} /></React.Fragment>}
        </div>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 Escolha o período e o relatório. Todos saem em PDF para guardar, imprimir ou mandar para alguém. O lucro aqui é o mesmo do Financeiro → Resultado.</div>}
      <div className="neo-rtiles">
        {REP_TILES.map(([k, ic, nm, ds, pdf]) => (
          <button key={k} className={"neo-rtile rep-tile" + (rep === k ? " on" : "")} data-r={k} title={ds} onClick={() => setRep(k)}>
            <span className="ic">{ic}</span><b>{nm}</b>
          </button>
        ))}
      </div>
      <div className="neo-hud neo-rband">
        <img src={LOGO_L} alt="" />
        <div style={{ minWidth: 0 }}>
          <div className="k">PRINTAR 3D · {tile[2].toUpperCase()}</div>
          <div className="t">{label}</div>
          <div className="s">{prevLabel ? `comparado com ${prevLabel} · ` : ""}gerado em {fmtDate(todayISO())}</div>
        </div>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          {hasPdf && <Btn onClick={() => setModal({ type: "report", report: rep, from: rep === "canais" ? cFrom : rFrom, to: rep === "canais" ? cTo : rTo, label: rep === "evolucao" ? `Todos os meses · até ${fmtDate(todayISO())}` : label, filters: ["pedidos", "orcamentos", "projetos", "clientes", "investimentos"].includes(rep) ? { vf: vfAll[rep] || "all", q: vq } : undefined })}><PrintIc size={15} />Gerar PDF</Btn>}
        </div>
      </div>

      {rep === "evolucao" ? <EvolutionPanel />
      : rep === "canais" ? <ChannelsPanel from={cFrom} to={cTo} />
      : rep === "brindes" ? <GiftPanel from={rFrom} to={rTo} label={label} />
      : rep === "itens" ? <ItemPanel from={rFrom} to={rTo} label={label} />
      : rep === "impressoras" ? (
        <div className="neo-rprs">
          {data.printers.length === 0 ? <div className="neo-hud"><Empty icon={PrinterIc} text="Nenhuma impressora cadastrada" hint="Cadastre as impressoras em Configurações → Impressoras, com valor e data de compra, para ver o retorno do investimento." /></div> : data.printers.map((pr) => {
            const u = usage[pr.id] || { hours: 0, value: 0, pieces: 0, energy: 0 };
            const pb = printerPayback(pr);
            return (
              <div key={pr.id} className="neo-hud neo-rpr rep-pr" data-pr={pr.id}>
                <span className="neo-code">{(pr.name || "Impressora").toUpperCase()}</span>
                <span className="neo-finleg">{pr.date ? `comprada em ${fmtDate(pr.date).slice(3)}` : "sem data de compra"}{num(pr.price) > 0 ? ` · ${fmt(pr.price)}` : ""}</span>
                <div className="neo-rprg">
                  <div><small>Horas no período</small><b>{fmtN(u.hours, 1)} h</b></div>
                  <div><small>Produziu <InfoTip text="Valor das peças impressas nela no período: preço de venda de cada peça (pedidos de venda) ou preço sugerido (peças que foram para o estoque). Brindes contam como zero. Em projetos por partes, o valor é dividido pelo tempo de cada parte." /></small><b style={{ color: "var(--t7)" }}>{fmt(u.value)}</b></div>
                  <div><small>Energia</small><b style={{ color: "var(--t55)" }}>{fmt(u.energy)}</b></div>
                  <div><small>Peças</small><b>{fmtN(Math.round(u.pieces))}</b></div>
                </div>
                {num(pr.price) > 0 ? <React.Fragment>
                  <div className="neo-rpb">Retorno do investimento: <b>{fmt(Math.max(0, pb.net))} de {fmt(pb.price)}</b> · {pb.done ? <span style={{ color: "var(--t7)" }}>✓ já se pagou</span> : pb.monthsLeft != null ? <span style={{ color: pb.monthsLeft <= 3 ? "var(--t7)" : "var(--t55)" }}>se paga em ~{pb.monthsLeft} {pb.monthsLeft === 1 ? "mês" : "meses"}</span> : <span>sem produção para calcular</span>}
                    <InfoTip text="Soma de tudo que ela já produziu (desde a compra), menos a energia gasta, comparado com o valor pago na impressora. A previsão usa a média por mês desde a compra." /></div>
                  <div className="neo-bebar sm"><i style={{ width: `${pb.pct * 100}%`, background: pb.done || pb.pct >= .5 ? "linear-gradient(90deg,#14B8B2,#3FD1CE)" : "linear-gradient(90deg,#F5821F,#FFD166)" }} /></div>
                </React.Fragment> : <div className="neo-rpb">Cadastre o <b>valor da impressora</b> em Configurações para ver em quanto tempo ela se paga.</div>}
              </div>
            );
          })}
          {usage._ && usage._.hours > 0 && <div className="neo-hud neo-rpr rep-pr" data-pr="_"><span className="neo-code">SEM IMPRESSORA DEFINIDA</span><div className="neo-rpb" style={{ marginTop: 8 }}>{fmtN(usage._.hours, 1)} h · {fmt(usage._.value)} produzidos em pedidos sem impressora escolhida.</div></div>}
        </div>
      )
      : ["pedidos", "orcamentos", "projetos", "clientes", "investimentos"].includes(rep) ? (() => {
        const vf = vfAll[rep] || "all";
        const ql = vq.trim().toLowerCase();
        const chips = (opts) => <div className="neo-fchips">{opts.map(([k, l, n]) => <button key={k} className={"neo-fchip rep-vf" + (vf === k ? " on" : "")} data-f={k} onClick={() => setVf(k)}>{l}{n != null ? ` ${n}` : ""}</button>)}</div>;
        const bar = (opts, ph) => <div className="neo-penbar">{chips(opts)}<div className="neo-search"><SearchIc size={14} /><input value={vq} onChange={(e) => setVq(e.target.value)} placeholder={ph} />{vq && <button onClick={() => setVq("")}>×</button>}</div></div>;
        const kp = (l, v, col, sub, cls) => <div className={"neo-hud neo-k " + (cls || "")}><div className="l">{l}</div><div className="v" style={col ? { color: col } : undefined}>{v}</div>{sub ? <span className="neo-kd">{sub}</span> : null}</div>;
        const tot = (items) => <div className="neo-exptotal">{items}</div>;
        if (rep === "pedidos") {
          const all = data.orders.filter((o) => inR(o.date, cFrom, cTo)).sort((a, b) => (a.date < b.date ? 1 : -1));
          const F = { all: () => true, venda: (o) => isSale(o), estoque: (o) => o.dest === "estoque", brinde: (o) => o.dest === "brinde", pago: (o) => isSale(o) && o.paid, receber: (o) => isSale(o) && !o.paid && isDone(o), aberto: (o) => !isDone(o) };
          const list = all.filter(F[vf] || F.all).filter((o) => !ql || `${projName(o)} ${(cliMap[o.clientId] || {}).name || ""}`.toLowerCase().includes(ql));
          const rev = list.filter(isSale).reduce((s, o) => s + num(o.price), 0), cost = list.reduce((s, o) => s + num(o.cost), 0);
          const rec = list.filter((o) => isSale(o) && o.paid).reduce((s, o) => s + num(o.price), 0);
          return (<React.Fragment>
            <div className="neo-ckpis">{kp("Pedidos", fmtN(list.length), null, `${list.filter(isDone).length} concluídos`, "rv-k1")}{kp("Faturamento", fmt(rev), "#3FD1CE", "só vendas")}{kp("Recebido", fmt(rec), null, rev - rec > 0 ? <span style={{ color: "var(--t48)" }}>{fmt(rev - rec)} a receber</span> : "tudo recebido")}{kp("Custo", fmt(cost), "var(--t102)", rev > 0 ? `lucro bruto ${fmt(rev - list.filter(isSale).reduce((s, o) => s + num(o.cost), 0))}` : "")}</div>
            {bar([["all", "Todos", all.length], ["venda", "🛒 Vendas", all.filter(F.venda).length], ["estoque", "📦 Estoque", all.filter(F.estoque).length], ["brinde", "🎁 Brindes", all.filter(F.brinde).length], ["pago", "✓ Pagos", all.filter(F.pago).length], ["receber", "💰 A receber", all.filter(F.receber).length], ["aberto", "⏳ Em aberto", all.filter(F.aberto).length]], "Item ou cliente…")}
            <div className="neo-hud rep-view" data-v="pedidos"><span className="neo-code">PEDIDOS DO PERÍODO</span>
              {list.length === 0 ? <div className="neo-empty">Nenhum pedido neste filtro.</div> : <div className="neo-rtable"><table><thead><tr><th>Data</th><th>Item</th><th>Cliente / destino</th><th style={{ textAlign: "center" }}>Qtd</th><th style={{ textAlign: "right" }}>Valor</th><th style={{ textAlign: "right" }}>Custo</th><th>Situação</th></tr></thead>
                <tbody>{list.map((o) => { const c = cliMap[o.clientId]; return <tr key={o.id}><td className="m">{fmtDate(o.date).slice(0, 5)}</td><td><b>{projName(o)}</b></td><td>{c ? c.name : ""}{o.dest === "estoque" ? `${c ? " · " : ""}📦 Estoque` : o.dest === "brinde" ? `${c ? " · " : ""}🎁 Brinde` : c ? "" : "—"}</td><td style={{ textAlign: "center" }} className="m">{fmtN(o.qty)}</td><td style={{ textAlign: "right", color: "var(--t7)" }} className="m">{isSale(o) ? fmt(num(o.price)) : "—"}</td><td style={{ textAlign: "right" }} className="m">{fmt(num(o.cost))}</td><td><span className={"neo-rpill " + (!isDone(o) ? "o" : !isSale(o) ? "g" : o.paid ? "t" : "w")}>{!isDone(o) ? o.status : !isSale(o) ? o.status : o.paid ? "✓ pago" : "a receber"}</span></td></tr>; })}</tbody></table></div>}
              {list.length > 0 && tot(<React.Fragment><span>{list.length} pedido(s)</span><b style={{ color: "var(--t7)" }}>{fmt(rev)}</b></React.Fragment>)}
            </div>
          </React.Fragment>);
        }
        if (rep === "orcamentos") {
          const all = (data.quotes || []).filter((q) => inR(q.date, cFrom, cTo)).sort((a, b) => (a.date < b.date ? 1 : -1));
          const list = all.filter((q) => vf === "all" || q.status === vf).filter((q) => !ql || `${q.code} ${(cliMap[q.clientId] || {}).name || q.clientName || ""}`.toLowerCase().includes(ql));
          const sumQ = (arr) => arr.reduce((s, q) => s + quoteTotal(q), 0);
          const ok = all.filter((q) => q.status === "Aprovado");
          return (<React.Fragment>
            <div className="neo-ckpis">{kp("Orçamentos", fmtN(all.length), null, fmt(sumQ(all)) + " no total", "rv-k1")}{kp("Aprovados", fmtN(ok.length), "#3FD1CE", fmt(sumQ(ok)))}{kp("Taxa de aprovação", all.length ? `${fmtN((ok.length / all.length) * 100, 0)}%` : "—", null, "aprovados ÷ enviados")}{kp("Pendentes", fmtN(all.filter((q) => q.status === "Pendente").length), "#FFAA5C", fmt(sumQ(all.filter((q) => q.status === "Pendente"))) + " esperando")}</div>
            {bar([["all", "Todos", all.length], ["Pendente", "⏳ Pendentes", all.filter((q) => q.status === "Pendente").length], ["Aprovado", "✓ Aprovados", ok.length], ["Recusado", "✕ Recusados", all.filter((q) => q.status === "Recusado").length]], "Nº ou cliente…")}
            <div className="neo-hud rep-view" data-v="orcamentos"><span className="neo-code">ORÇAMENTOS DO PERÍODO</span>
              {list.length === 0 ? <div className="neo-empty">Nenhum orçamento neste filtro.</div> : <div className="neo-rtable"><table><thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Itens</th><th>Status</th><th style={{ textAlign: "right" }}>Total</th></tr></thead>
                <tbody>{list.map((q) => { const c = cliMap[q.clientId]; return <tr key={q.id}><td className="m"><b>{q.code}</b></td><td className="m">{fmtDate(q.date).slice(0, 5)}</td><td>{c ? c.name : q.clientName || "—"}</td><td>{(q.items || []).length} item(ns)</td><td><span className={"neo-rpill " + (q.status === "Aprovado" ? "t" : q.status === "Recusado" ? "r" : "w")}>{q.status}</span></td><td style={{ textAlign: "right", color: "var(--t7)" }} className="m">{fmt(quoteTotal(q))}</td></tr>; })}</tbody></table></div>}
              {list.length > 0 && tot(<React.Fragment><span>{list.length} orçamento(s)</span><b style={{ color: "var(--t7)" }}>{fmt(sumQ(list))}</b></React.Fragment>)}
            </div>
          </React.Fragment>);
        }
        if (rep === "projetos") {
          const sold = {}; cur.sales.forEach((o) => { const x = (sold[o.projectId] = sold[o.projectId] || { q: 0, r: 0 }); x.q += num(o.qty); x.r += num(o.price); });
          const all = data.projects.map((p) => { const sp = num(p.salePrice); return { p, sp, marg: sp > 0 ? ((sp - num(p.cost)) / sp) * 100 : null, q: (sold[p.id] || {}).q || 0, r: (sold[p.id] || {}).r || 0 }; });
          const F = { all: () => true, vendidos: (x) => x.q > 0, parados: (x) => x.q === 0 && x.p.active !== false, baixa: (x) => x.marg != null && x.marg < 30, inativos: (x) => x.p.active === false };
          const list = all.filter(F[vf] || F.all).filter((x) => !ql || (x.p.name || "").toLowerCase().includes(ql)).sort((a, b) => b.r - a.r || (a.p.name || "").localeCompare(b.p.name || ""));
          const withM = all.filter((x) => x.marg != null);
          return (<React.Fragment>
            <div className="neo-ckpis">{kp("Projetos", fmtN(all.length), null, `${all.filter((x) => x.p.active !== false).length} ativos`, "rv-k1")}{kp("Vendidos no período", fmtN(all.filter(F.vendidos).length), "#3FD1CE", `${fmtN(all.reduce((s, x) => s + x.q, 0))} peças`)}{kp("Margem média", withM.length ? `${fmtN(withM.reduce((s, x) => s + x.marg, 0) / withM.length, 0)}%` : "—", null, "pelo preço de venda")}{kp("Sem venda no período", fmtN(all.filter(F.parados).length), "#FFAA5C", "ativos parados")}</div>
            {bar([["all", "Todos", all.length], ["vendidos", "🛒 Vendidos", all.filter(F.vendidos).length], ["parados", "💤 Sem venda", all.filter(F.parados).length], ["baixa", "⚠ Margem < 30%", all.filter(F.baixa).length], ["inativos", "Inativos", all.filter(F.inativos).length]], "Projeto…")}
            <div className="neo-hud rep-view" data-v="projetos"><span className="neo-code">PROJETOS</span>
              {list.length === 0 ? <div className="neo-empty">Nenhum projeto neste filtro.</div> : <div className="neo-rtable"><table><thead><tr><th>Projeto</th><th>Nicho</th><th style={{ textAlign: "right" }}>Custo</th><th style={{ textAlign: "right" }}>Preço</th><th style={{ textAlign: "center" }}>Margem</th><th style={{ textAlign: "center" }}>Vendidos</th><th style={{ textAlign: "right" }}>Faturou</th></tr></thead>
                <tbody>{list.map((x) => <tr key={x.p.id} style={x.p.active === false ? { opacity: .55 } : undefined}><td><b>{x.p.name}</b></td><td>{nichesText(x.p) || "—"}</td><td style={{ textAlign: "right" }} className="m">{fmt(num(x.p.cost))}</td><td style={{ textAlign: "right" }} className="m">{x.sp > 0 ? fmt(x.sp) : "—"}</td><td style={{ textAlign: "center", color: x.marg == null ? "var(--t18)" : { t: "#3FD1CE", o: "#F5821F", r: "#FF6B6B" }[marginTone(x.marg)] }} className="m">{x.marg == null ? "—" : `${fmtN(x.marg, 0)}%`}</td><td style={{ textAlign: "center" }} className="m">{x.q || "—"}</td><td style={{ textAlign: "right", color: "var(--t7)" }} className="m">{x.r > 0 ? fmt(x.r) : "—"}</td></tr>)}</tbody></table></div>}
            </div>
          </React.Fragment>);
        }
        if (rep === "clientes") {
          const all = data.clients.map((c) => { const os = data.orders.filter((o) => o.clientId === c.id && isSale(o) && isDone(o)); const inP = os.filter((o) => inR(o.date, cFrom, cTo)); const last = os.map((o) => o.date).sort().pop(); return { c, n: inP.length, total: inP.reduce((s, o) => s + num(o.price), 0), owe: os.filter((o) => !o.paid).reduce((s, o) => s + num(o.price), 0), last, isNew: c.createdAt && inR(String(c.createdAt).slice(0, 10), cFrom, cTo) }; });
          const F = { all: () => true, compraram: (x) => x.n > 0, novos: (x) => x.isNew, devendo: (x) => x.owe > 0, semcompra: (x) => x.n === 0 };
          const list = all.filter(F[vf] || F.all).filter((x) => !ql || (x.c.name || "").toLowerCase().includes(ql)).sort((a, b) => b.total - a.total || (a.c.name || "").localeCompare(b.c.name || ""));
          const buyers = all.filter(F.compraram);
          return (<React.Fragment>
            <div className="neo-ckpis">{kp("Compraram no período", fmtN(buyers.length), "#3FD1CE", `de ${all.length} clientes`, "rv-k1")}{kp("Faturamento", fmt(buyers.reduce((s, x) => s + x.total, 0)), null, buyers.length ? `média ${fmt(buyers.reduce((s, x) => s + x.total, 0) / buyers.length)} por cliente` : "")}{kp("Clientes novos", fmtN(all.filter(F.novos).length))}{kp("Devendo", fmt(all.reduce((s, x) => s + x.owe, 0)), "#FFAA5C", `${all.filter(F.devendo).length} cliente(s)`)}</div>
            {bar([["all", "Todos", all.length], ["compraram", "🛒 Compraram", buyers.length], ["novos", "✨ Novos", all.filter(F.novos).length], ["devendo", "💰 Devendo", all.filter(F.devendo).length], ["semcompra", "💤 Sem compra no período", all.filter(F.semcompra).length]], "Cliente…")}
            <div className="neo-hud rep-view" data-v="clientes"><span className="neo-code">CLIENTES</span>
              {list.length === 0 ? <div className="neo-empty">Nenhum cliente neste filtro.</div> : <div className="neo-rtable"><table><thead><tr><th>Cliente</th><th>Telefone</th><th style={{ textAlign: "center" }}>Compras</th><th style={{ textAlign: "right" }}>No período</th><th style={{ textAlign: "right" }}>Devendo</th><th>Última compra</th></tr></thead>
                <tbody>{list.map((x) => <tr key={x.c.id}><td><b>{x.c.name}</b>{x.isNew ? <span className="neo-rpill t" style={{ marginLeft: 6 }}>novo</span> : null}</td><td className="m">{x.c.phone || "—"}</td><td style={{ textAlign: "center" }} className="m">{x.n || "—"}</td><td style={{ textAlign: "right", color: "var(--t7)" }} className="m">{x.total > 0 ? fmt(x.total) : "—"}</td><td style={{ textAlign: "right", color: x.owe > 0 ? "var(--t48)" : undefined }} className="m">{x.owe > 0 ? fmt(x.owe) : "—"}</td><td className="m">{x.last ? fmtDate(x.last) : "—"}</td></tr>)}</tbody></table></div>}
            </div>
          </React.Fragment>);
        }
        // investimentos
        const all = data.expenses.filter((e) => inR(e.date, cFrom, cTo)).sort((a, b) => (a.date < b.date ? 1 : -1));
        const cats = Array.from(new Set(all.map((e) => e.category || e.cat || "Outro")));
        const list = all.filter((e) => vf === "all" || (e.category || e.cat || "Outro") === vf).filter((e) => !ql || (e.desc || e.name || "").toLowerCase().includes(ql));
        const sumE = (arr) => arr.reduce((s, e) => s + num(e.value), 0);
        const stockV = sumE(all.filter((e) => STOCK_CATS.includes(e.category || e.cat)));
        return (<React.Fragment>
          <div className="neo-ckpis">{kp("Total gasto", fmt(sumE(all)), "#FF6B6B", `${all.length} lançamento(s)`, "rv-k1")}{kp("Virou estoque", fmt(stockV), "#3FD1CE", "filamento, material, embalagem")}{kp("Custo operacional", fmt(sumE(all) - stockV), null, "o resto")}{kp("Maior categoria", byCat[0] ? byCat[0].name : "—", null, byCat[0] ? fmt(byCat[0].value) : "")}</div>
          {bar([["all", "Todas", all.length], ...cats.map((c) => [c, `${ECAT_ICON[c] || "•"} ${c}`, all.filter((e) => (e.category || e.cat || "Outro") === c).length])], "Descrição…")}
          <div className="neo-hud rep-view" data-v="investimentos"><span className="neo-code">GASTOS DO PERÍODO</span>
            {list.length === 0 ? <div className="neo-empty">Nenhum gasto neste filtro.</div> : <div className="neo-rtable"><table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th style={{ textAlign: "right" }}>Valor</th></tr></thead>
              <tbody>{list.map((e) => <tr key={e.id}><td className="m">{fmtDate(e.date).slice(0, 5)}</td><td><span style={{ color: ECAT_COLOR[e.category] || "var(--t18)" }}>{ECAT_ICON[e.category] || "•"}</span> {e.category || "—"}</td><td><b>{e.desc || e.name || "—"}</b></td><td style={{ textAlign: "right", color: "var(--t102)" }} className="m">{fmt(num(e.value))}</td></tr>)}</tbody></table></div>}
            {list.length > 0 && tot(<React.Fragment><span>Total {vf !== "all" || ql ? "do filtro" : "do período"}</span><b style={{ color: "var(--t102)" }}>{fmt(sumE(list))}</b></React.Fragment>)}
          </div>
        </React.Fragment>);
      })()

      : (<React.Fragment>
        <div className="neo-ckpis neo-rk5">
          <Reveal className="neo-hud neo-k rep-k-rev" delay={0}><div className="l">Faturamento</div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={cur.rev} format={fmt} /></div><span className="neo-kd"><RDelta a={cur.rev} b={prev.rev} /></span></Reveal>
          <Reveal className="neo-hud neo-k rep-k-profit" delay={50}><div className="l">Lucro real <InfoTip text="O mesmo cálculo do Financeiro → Resultado: vendas − custo das peças − custos fixos (proporcionais ao período) − gastos que não viram estoque − desgaste das impressoras. Compras de filamento, material e embalagem não descontam de novo." /></div><div className="v" style={{ color: cur.profit >= 0 ? "var(--t7)" : "var(--t102)" }}><CountUp value={cur.profit} format={fmt} /></div><span className="neo-kd"><RDelta a={cur.profit} b={prev.profit} /></span></Reveal>
          <Reveal className="neo-hud neo-k rep-k-rec" delay={100}><div className="l">Recebido</div><div className="v"><CountUp value={cur.recebido} format={fmt} /></div><span className="neo-kd"><RDelta a={cur.recebido} b={prev.recebido} />{cur.aReceber > 0 ? <span style={{ color: "var(--t48)" }}> {fmt(cur.aReceber)} a receber</span> : null}</span></Reveal>
          <Reveal className="neo-hud neo-k" delay={150}><div className="l">Ticket médio</div><div className="v"><CountUp value={cur.ticket} format={fmt} /></div><span className="neo-kd"><RDelta a={cur.ticket} b={prev.ticket} /></span></Reveal>
          <Reveal className="neo-hud neo-k rep-k-mg" delay={200}><div className="l">Margem</div><div className="v" style={{ color: cur.margin >= 0 ? "var(--t7)" : "var(--t102)" }}>{cur.rev > 0 ? `${fmtN(cur.margin, 0)}%` : "—"}</div><span className="neo-kd">{cur.rev > 0 && prev.rev > 0 ? <RDelta a={cur.margin} b={prev.margin} pts /> : "lucro ÷ faturamento"}</span></Reveal>
        </div>
        <div className="neo-rstats">
          <div><small>Vendas</small><b>{fmtN(cur.sales.length)}</b><em>{fmtN(cur.produced.length)} produções</em></div>
          <div><small>Peças</small><b>{fmtN(cur.pieces)}</b><em>{fmtN(cur.hours, 0)} h de impressão</em></div>
          <div><small>Filamento</small><b>{fmtN(cur.grams / 1000, 2)} kg</b><em>produções concluídas</em></div>
          <div><small>Novos clientes</small><b>{fmtN(cur.newClients)}</b><em>base: {data.clients.length} clientes</em></div>
          <div><small>Orçamentos</small><b>{cur.qs ? `${fmtN((cur.qOk / cur.qs) * 100, 0)}%` : "—"}</b><em>{cur.qs ? `aprovados (${cur.qOk} de ${cur.qs})` : "nenhum no período"}</em></div>
        </div>
        {/* v5.13: para onde foi o dinheiro + previsão do mês */}
        <div className={"rep-g2" + (mode === "mensal" && month === thisMonth ? "" : " one")}>
          <MoneyFlow rp={cur.rp} exp={cur.exp} />
          {mode === "mensal" && <Forecast month={month} rev={cur.rev} />}
        </div>
        <div className="neo-rgrid">
          <Reveal className="neo-hud rep-top" delay={0}>
            <span className="neo-code">TOP PRODUTOS</span>
            {topProjects.length === 0 ? <div className="neo-empty">Sem vendas concluídas no período.</div> : topProjects.map((p, i) => (
              <div key={i} className="neo-rhb"><span className="n">{i === 0 ? "🏆" : i + 1}</span><div style={{ minWidth: 0 }}><div className="nm">{p.name}</div><div className="tr"><i style={{ width: `${(p.rev / maxP) * 100}%` }} /></div></div><span className="v">{fmt(p.rev)}<small>{fmtN(p.qty)} peça{p.qty === 1 ? "" : "s"}</small></span></div>
            ))}
          </Reveal>
          <Reveal className="neo-hud" delay={60}>
            <span className="neo-code">TOP CLIENTES</span>
            {topClients.length === 0 ? <div className="neo-empty">Nenhuma venda concluída ligada a clientes.</div> : topClients.map((c, i) => (
              <div key={i} className="neo-rhb"><span className="n">{i === 0 ? "🏆" : i + 1}</span><div style={{ minWidth: 0 }}><div className="nm">{c.name}</div><div className="tr"><i style={{ width: `${(c.rev / maxC) * 100}%` }} /></div></div><span className="v">{fmt(c.rev)}<small>{c.n} venda{c.n === 1 ? "" : "s"}</small></span></div>
            ))}
          </Reveal>
          <Reveal className="neo-hud" delay={120}>
            <span className="neo-code">POR NICHO</span>
            {byNiche.length === 0 ? <div className="neo-empty">Sem vendas no período.</div> : <HoloDonut gid="rep" totalLabel="VENDAS" unit={(v) => fmt(v)} items={byNiche} />}
            {byCat.length > 0 && <React.Fragment>
              <div className="neo-rsub">GASTOS POR CATEGORIA · {fmt(expSum)}</div>
              <div className="neo-rcat">{byCat.map((c) => <i key={c.name} title={`${c.name}: ${fmt(c.value)}`} style={{ width: `${(c.value / expSum) * 100}%`, background: ECAT_COLOR[c.name] || "var(--t61)" }} />)}</div>
              <div className="neo-rcatl">{byCat.slice(0, 5).map((c) => <span key={c.name}>{ECAT_ICON[c.name] || "•"} {c.name} {fmtN((c.value / expSum) * 100, 0)}%</span>)}</div>
            </React.Fragment>}
          </Reveal>
        </div>
      </React.Fragment>)}
    </div>
  );
}

export function GiftPanel({ from, to, label }) {
  const { GIFT_GROUPS, data, giftReport, setModal, tdMono, thR } = useApp();
  const [f, setF] = useState({ clientId: "", projectId: "", niche: "", motivo: "", group: "produto", calib: true });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const r = giftReport(from, to, f);
  const sGG = useSort("brindes-grupos"), sGL = useSort("brindes-lancamentos"), sGT = useSort("brindes-testes");
  const giftClients = data.clients.filter((c) => data.orders.some((o) => o.dest === "brinde" && o.clientId === c.id));
  const giftProjects = data.projects.filter((p) => data.orders.some((o) => o.dest === "brinde" && o.projectId === p.id));
  const hasFilter = !!(f.clientId || f.projectId || f.niche || f.motivo);
  const maxCost = Math.max(1, ...r.groups.map((g) => g.cost));
  return (
    <div>
      <Card style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 14, padding: 14 }}>
        <div><L>Cliente</L><Sel value={f.clientId} onChange={set("clientId")} style={{ width: 170 }}><option value="">Todos</option>{giftClients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Sel></div>
        <div><L>Produto</L><Sel value={f.projectId} onChange={set("projectId")} style={{ width: 180 }}><option value="">Todos</option>{giftProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Sel></div>
        <div><L>Nicho</L><Sel value={f.niche} onChange={set("niche")} style={{ width: 150 }}><option value="">Todos</option>{(data.settings.niches || []).map((n) => <option key={n}>{n}</option>)}</Sel></div>
        <div style={{ flex: 1, minWidth: 150 }}><L>Motivo contém</L><In value={f.motivo} onChange={set("motivo")} placeholder="ex: amostra, cortesia" /></div>
        <div><L>Agrupar por</L><Sel value={f.group} onChange={set("group")} style={{ width: 130 }}>{Object.entries(GIFT_GROUPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel></div>
        <label style={{ display: "flex", alignItems: "center", gap: 7, paddingBottom: 9, font: "500 13px Inter,sans-serif", color: hasFilter ? "var(--t196)" : "var(--t6)", cursor: hasFilter ? "default" : "pointer" }}>
          <input type="checkbox" disabled={hasFilter} checked={f.calib && !hasFilter} onChange={(e) => setF({ ...f, calib: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#14A6A4" }} />
          Incluir calibrações
        </label>
        {hasFilter && <Btn small kind="ghost" onClick={() => setF({ ...f, clientId: "", projectId: "", niche: "", motivo: "" })}><XIc size={13} />Limpar filtros</Btn>}
        <Btn onClick={() => setModal({ type: "report", report: "brindes", from, to, label, filters: f })}><PrintIc size={15} />Gerar PDF</Btn>
      </Card>
      {hasFilter && <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t53)", margin: "-6px 0 12px" }}>Calibrações não têm cliente, produto ou motivo — ficam de fora enquanto um desses filtros estiver ativo.</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12, marginBottom: 14 }}>
        <Stat label="Perda real (custo)" value={fmt(r.total.cost)} sub={(r.calibOn ? `${fmt(r.total.giftCost)} brindes · ${fmt(r.total.calibCost)} calibrações` : "custo dos brindes entregues") + (r.total.failCost > 0 ? ` · ${fmt(r.total.failCost)} falhas` : "")} icon={GiftIc} accent="#F0605F" />
        <Stat label="Deixou de faturar" value={fmt(r.total.lost)} sub="se os brindes tivessem sido vendidos" icon={CircleDollarSign} accent="#F47A20" />
        <Stat label="Peças dadas" value={fmtN(r.total.qty)} sub={`${fmtN(r.total.gifts)} brinde(s) no período`} icon={BoxSellIc} accent="#A88AF0" />
        <Stat label="Calibrações" value={r.calibOn ? fmtN(r.total.calibs) : "—"} sub={r.calibOn ? fmt(r.total.calibCost) + " de gasto" : "fora do cálculo"} icon={WrenchIc} accent="#6FA0EA" />
      </div>

      <Card style={{ padding: 6, marginBottom: 14 }}>
        <div style={{ font: "600 14px 'Space Grotesk',sans-serif", padding: "10px 12px 4px" }}>Perda por {GIFT_GROUPS[r.group].toLowerCase()}</div>
        {r.groups.length === 0 ? <Empty icon={GiftIc} text="Nenhuma perda no período" hint="Brindes entregues pelo Estoque de Produtos e calibrações aparecem aqui." /> : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead><tr><Th s={sGG} col="key">{GIFT_GROUPS[r.group]}</Th><Th s={sGG} col="n" style={thR}>Lançamentos</Th><Th s={sGG} col="qty" style={thR}>Peças</Th><Th s={sGG} col="cost" style={{ minWidth: 150 }}>Custo perdido</Th><Th s={sGG} col="pct" style={thR}>% da perda</Th><Th s={sGG} col="lost" style={thR}>Deixou de faturar</Th></tr></thead>
              <tbody>
                {sortRows(r.groups, sGG, { key: (g) => g.sortKey, n: (g) => g.n, qty: (g) => g.qty, cost: (g) => g.cost, pct: (g) => g.cost, lost: (g) => g.lost }).map((g) => (
                  <tr key={g.key}>
                    <td style={{ fontWeight: 600 }}>{g.key}</td>
                    <td style={{ ...thR, ...tdMono }}>{fmtN(g.n)}</td>
                    <td style={{ ...thR, ...tdMono }}>{g.qty > 0 ? fmtN(g.qty) : "—"}</td>
                    <td>
                      <div style={{ ...tdMono, fontWeight: 600, color: "var(--t255)" }}>{fmt(g.cost)}</div>
                      <div style={{ height: 5, background: "var(--t68)", borderRadius: 99, marginTop: 3 }}><div style={{ height: 5, width: `${(g.cost / maxCost) * 100}%`, background: "#F0605F", borderRadius: 99 }} /></div>
                    </td>
                    <td style={{ ...thR, ...tdMono }}>{r.total.cost > 0 ? fmtN((g.cost / r.total.cost) * 100, 1) + "%" : "—"}</td>
                    <td style={{ ...thR, ...tdMono, color: "var(--t86)" }}>{g.lost > 0 ? fmt(g.lost) : "—"}</td>
                  </tr>
                ))}
                <tr><td style={{ fontWeight: 700 }}>Total</td><td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(r.rows.length)}</td><td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(r.total.qty)}</td><td style={{ ...tdMono, fontWeight: 700, color: "var(--t255)" }}>{fmt(r.total.cost)}</td><td style={{ ...thR, ...tdMono }}>100%</td><td style={{ ...thR, ...tdMono, fontWeight: 700, color: "var(--t86)" }}>{fmt(r.total.lost)}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {r.rows.length > 0 && (
        <Card style={{ padding: 6, marginBottom: 14 }}>
          <div style={{ font: "600 14px 'Space Grotesk',sans-serif", padding: "10px 12px 4px" }}>Lançamentos ({r.rows.length})</div>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead><tr><Th s={sGL} col="date">Data</Th><Th s={sGL} col="kind">Tipo</Th><Th s={sGL} col="product">Produto</Th><Th s={sGL} col="client">Cliente</Th><Th s={sGL} col="motivo">Motivo</Th><Th s={sGL} col="qty" style={thR}>Qtd</Th><Th s={sGL} col="cost" style={thR}>Custo</Th><Th s={sGL} col="lost" style={thR}>Deixou de faturar</Th></tr></thead>
              <tbody>
                {sortRows(r.rows, sGL, {
                  date: (x) => x.date, kind: (x) => (x.kind === "brinde" ? "Brinde" : x.kind === "falha" ? "Falha" : "Calibração"), product: (x) => (x.kind === "calib" ? x.desc : x.product),
                  client: (x) => (x.kind === "calib" ? null : x.client), motivo: (x) => (x.kind === "calib" ? null : x.motivo),
                  qty: (x) => (x.qty > 0 ? x.qty : null), cost: (x) => x.cost, lost: (x) => (x.lost > 0 ? x.lost : null),
                }).map((x) => (
                  <tr key={x.kind + x.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtDate(x.date)}</td>
                    <td>{x.kind === "brinde"
                      ? <span style={{ background: "var(--t254)", color: "var(--t251)", borderRadius: 999, padding: "2px 9px", font: "600 11px Inter,sans-serif" }}>Brinde</span>
                      : x.kind === "falha" ? <span style={{ background: "var(--t254)", color: "var(--t102)", borderRadius: 999, padding: "2px 9px", font: "600 11px Inter,sans-serif" }}>Falha</span>
                      : <span style={{ background: "var(--t237)", color: "var(--t216)", borderRadius: 999, padding: "2px 9px", font: "600 11px Inter,sans-serif" }}>Calibração</span>}</td>
                    <td style={{ fontWeight: 600 }}>{x.kind === "calib" ? <span style={{ fontWeight: 400, color: "var(--t243)", fontSize: 12 }}>{x.desc}</span> : x.product}</td>
                    <td>{x.client}</td>
                    <td style={{ color: "var(--t243)" }}>{x.kind === "calib" ? "—" : x.motivo}</td>
                    <td style={{ ...thR, ...tdMono }}>{x.qty > 0 ? fmtN(x.qty) : "—"}</td>
                    <td style={{ ...thR, ...tdMono, color: "var(--t255)" }}>{fmt(x.cost)}</td>
                    <td style={{ ...thR, ...tdMono, color: "var(--t86)" }}>{x.lost > 0 ? fmt(x.lost) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card style={{ padding: 6 }}>
        <div style={{ font: "600 14px 'Space Grotesk',sans-serif", padding: "10px 12px 2px" }}>Testes produzidos (foram para o estoque)</div>
        <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t53)", padding: "0 12px 6px" }}>Pedidos "Brinde / Teste" de produção. A peça ainda é sua, então <b>não entra na perda</b> — só vira perda se sair do estoque como brinde.</div>
        {r.tests.length === 0 ? <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t243)", padding: "6px 12px 12px" }}>Nenhum teste produzido no período.</div> : (
          <table>
            <thead><tr><Th s={sGT} col="date">Data</Th><Th s={sGT} col="product">Produto</Th><Th s={sGT} col="qty" style={thR}>Produzidas</Th><Th s={sGT} col="cost" style={thR}>Custo</Th><Th s={sGT} col="inStock" style={thR}>Em estoque hoje</Th></tr></thead>
            <tbody>
              {sortRows(r.tests, sGT, { date: (x) => x.date, product: (x) => x.product, qty: (x) => x.qty, cost: (x) => x.cost, inStock: (x) => x.inStock }).map((x) => (
                <tr key={x.id}><td>{fmtDate(x.date)}</td><td style={{ fontWeight: 600 }}>{x.product}</td><td style={{ ...thR, ...tdMono }}>{fmtN(x.qty)}</td><td style={{ ...thR, ...tdMono }}>{fmt(x.cost)}</td><td style={{ ...thR, ...tdMono }}>{fmtN(x.inStock)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t4)", marginTop: 10 }}>"Deixou de faturar" usa o preço de venda do catálogo; se o projeto não tem preço, usa custo + margem padrão ({fmtN(data.settings.defaultMargin)}%).</div>
    </div>
  );
}

export function ItemPanel({ from, to, label }) {
  const { ITEM_SORTS, data, itemReport, setModal, tdMono, thR } = useApp();
  const [f, setF] = useState({ q: "", niche: "", status: "ativos", mode: "todos", sort: "vendidos" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const r = itemReport(from, to, f);
  const sIt = useSort("itens");
  const itemRows = sortRows(r.rows, sIt, {
    name: (x) => x.name, producedQty: (x) => x.producedQty, soldQty: (x) => x.soldQty, giftQty: (x) => x.giftQty, stock: (x) => x.stock,
    revenue: (x) => x.revenue, profit: (x) => x.profit, margin: (x) => x.margin, ticket: (x) => (x.ticket > 0 ? x.ticket : null),
    grams: (x) => (x.grams > 0 ? x.grams : null), hours: (x) => (x.hours > 0 ? x.hours : null), lastSale: (x) => x.lastSale || null,
  });
  const marginColor = (m) => m == null ? "#6E8080" : m >= 40 ? "#3FD1CE" : m >= 20 ? "#FFB067" : "#F0605F";
  return (
    <div>
      <Card style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 14, padding: 14 }}>
        <div style={{ flex: 1, minWidth: 160 }}><L>Buscar</L><In value={f.q} onChange={set("q")} placeholder="Nome do produto…" /></div>
        <div><L>Nicho</L><Sel value={f.niche} onChange={set("niche")} style={{ width: 150 }}><option value="">Todos</option>{(data.settings.niches || []).map((n) => <option key={n}>{n}</option>)}</Sel></div>
        <div><L>Status</L><Sel value={f.status} onChange={set("status")} style={{ width: 130 }}><option value="ativos">Ativos</option><option value="inativos">Inativos</option><option value="todos">Todos</option></Sel></div>
        <div><L>Mostrar</L><Sel value={f.mode} onChange={set("mode")} style={{ width: 190 }}><option value="todos">Todos os itens</option><option value="vendidos">Só com venda no período</option><option value="parados">Só parados (sem venda)</option></Sel></div>
        <div><L>Ordenar por</L><Sel value={f.sort} onChange={(e) => { sIt.clear(); setF({ ...f, sort: e.target.value }); }} style={{ width: 175 }}>{Object.entries(ITEM_SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel></div>
        <Btn onClick={() => setModal({ type: "report", report: "itens", from, to, label, filters: f })} disabled={r.rows.length === 0}><PrintIc size={15} />Gerar PDF</Btn>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12, marginBottom: 14 }}>
        <Stat label="Itens listados" value={fmtN(r.total.items)} sub={`${fmtN(r.rows.filter((x) => x.soldQty > 0).length)} com venda no período`} icon={Boxes} />
        <Stat label="Peças vendidas" value={fmtN(r.total.soldQty)} sub={`${fmtN(r.total.producedQty)} produzidas · ${fmtN(r.total.giftQty)} brinde(s)`} icon={ShoppingCart} accent="#6FA0EA" />
        <Stat label="Faturamento" value={fmt(r.total.revenue)} sub={`custo ${fmt(r.total.cost)}`} icon={CircleDollarSign} accent="#F47A20" />
        <Stat label="Lucro" value={fmt(r.total.profit)} sub={r.total.margin == null ? "sem vendas" : `margem ${fmtN(r.total.margin, 1)}%`} icon={TrendingUp} accent={r.total.profit >= 0 ? "#14A6A4" : "#F0605F"} />
      </div>

      <Card style={{ padding: 6 }}>
        {r.rows.length === 0 ? <Empty icon={Boxes} text="Nenhum item com esses filtros" hint="Ajuste o período, o status ou o filtro de exibição." /> : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead><tr>
                <Th s={sIt} col="name">Produto</Th><Th s={sIt} col="producedQty" style={thR}>Produz.</Th><Th s={sIt} col="soldQty" style={thR}>Vend.</Th><Th s={sIt} col="giftQty" style={thR}>Brinde</Th><Th s={sIt} col="stock" style={thR}>Estoque</Th>
                <Th s={sIt} col="revenue" style={thR}>Faturamento</Th><Th s={sIt} col="profit" style={thR}>Lucro</Th><Th s={sIt} col="margin" style={thR}>Margem</Th><Th s={sIt} col="ticket" style={thR}>R$/peça</Th>
                <Th s={sIt} col="grams" style={thR}>Filam.</Th><Th s={sIt} col="hours" style={thR}>Horas</Th><Th s={sIt} col="lastSale">Última venda</Th>
              </tr></thead>
              <tbody>
                {itemRows.map((x) => (
                  <tr key={x.id} style={x.active ? undefined : { opacity: .65 }}>
                    <td style={{ fontWeight: 600 }}>
                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                        {x.image ? <img src={fotoUrl(x.image)} alt="" style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 6 }} /> : null}
                        <span>{x.name}{x.niche && <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t53)" }}>{x.niche}{x.active ? "" : " · inativo"}</div>}</span>
                      </span>
                    </td>
                    <td style={{ ...thR, ...tdMono }}>{fmtN(x.producedQty)}</td>
                    <td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(x.soldQty)}</td>
                    <td style={{ ...thR, ...tdMono, color: x.giftQty > 0 ? "var(--t255)" : "var(--t196)" }}>{fmtN(x.giftQty)}</td>
                    <td style={{ ...thR, ...tdMono }}>{fmtN(x.stock)}</td>
                    <td style={{ ...thR, ...tdMono }}>{fmt(x.revenue)}</td>
                    <td style={{ ...thR, ...tdMono, fontWeight: 600, color: x.profit >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(x.profit)}</td>
                    <td style={{ ...thR, ...tdMono, color: marginColor(x.margin) }}>{x.margin == null ? "—" : fmtN(x.margin, 0) + "%"}</td>
                    <td style={{ ...thR, ...tdMono }}>{x.ticket > 0 ? fmt(x.ticket) : "—"}</td>
                    <td style={{ ...thR, ...tdMono }}>{x.grams > 0 ? fmtN(x.grams) + "g" : "—"}</td>
                    <td style={{ ...thR, ...tdMono }}>{x.hours > 0 ? fmtN(x.hours, 1) + "h" : "—"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{x.lastSale ? <span>{fmtDate(x.lastSale)}<div style={{ font: "400 11px Inter,sans-serif", color: x.idle > 60 ? "var(--t86)" : "var(--t53)" }}>há {fmtN(x.idle)} dia(s)</div></span> : <span style={{ color: "var(--t196)" }}>nunca vendeu</span>}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ fontWeight: 700 }}>Total</td>
                  <td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(r.total.producedQty)}</td>
                  <td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(r.total.soldQty)}</td>
                  <td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(r.total.giftQty)}</td>
                  <td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmtN(r.total.stock)}</td>
                  <td style={{ ...thR, ...tdMono, fontWeight: 700 }}>{fmt(r.total.revenue)}</td>
                  <td style={{ ...thR, ...tdMono, fontWeight: 700, color: r.total.profit >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(r.total.profit)}</td>
                  <td style={{ ...thR, ...tdMono }}>{r.total.margin == null ? "—" : fmtN(r.total.margin, 0) + "%"}</td>
                  <td />
                  <td style={{ ...thR, ...tdMono }}>{fmtN(r.total.grams / 1000, 2)}kg</td>
                  <td style={{ ...thR, ...tdMono }}>{fmtN(r.total.hours, 1)}h</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t4)", marginTop: 10 }}>Produzidas, vendidas, brindes, faturamento, filamento e horas contam só o período escolhido. Estoque e "última venda" são a situação de hoje.</div>
    </div>
  );
}

/* =========================== DOCUMENTOS (PDF) =========================== */
export function ReportDoc({ report, from, to, label, filters }) {
  const { GIFT_GROUPS, cliMap, clientOrders, data, giftFilterText, giftReport, isDone, isHeld, isSale, itemFilterText, itemReport, printerPayback, printerUsage, projMap, projName, quoteTotal, realProfit, setModal } = useApp();
  const inR = (d) => d && d >= from && d <= to;
  /* v4.64: o PDF segue o filtro e a busca escolhidos na tela */
  const VF_LABEL = { venda: "Vendas", estoque: "Estoque", brinde: "Brindes", pago: "Pagos", receber: "A receber", aberto: "Em aberto", Pendente: "Pendentes", Aprovado: "Aprovados", Recusado: "Recusados", vendidos: "Vendidos", parados: "Sem venda", baixa: "Margem < 30%", inativos: "Inativos", compraram: "Compraram", novos: "Novos", devendo: "Devendo", semcompra: "Sem compra no período" };
  const vf = (filters && filters.vf) || "all";
  const fq = String((filters && filters.q) || "").trim().toLowerCase();
  const hasTxt = (t) => !fq || String(t || "").toLowerCase().includes(fq);
  const viewRep = ["pedidos", "orcamentos", "projetos", "clientes", "investimentos"].includes(report);
  const filterNote = viewRep && (vf !== "all" || fq) ? <div className="rep-pdf-filter" style={{ font: "600 11.5px Inter,sans-serif", color: "#14A6A4", border: "1px solid var(--t281)", borderRadius: 8, padding: "6px 10px", marginBottom: 12, display: "inline-block" }}>Filtro: {vf !== "all" ? (VF_LABEL[vf] || vf) : "todos"}{fq ? ` · busca “${filters.q.trim()}”` : ""}</div> : null;
  const TITLES = { resumo: "RESUMO DO NEGÓCIO", pedidos: "PEDIDOS E VENDAS", orcamentos: "ORÇAMENTOS", projetos: "PROJETOS", clientes: "CLIENTES", investimentos: "INVESTIMENTOS", impressoras: "IMPRESSORAS", brindes: "BRINDES E PERDAS", itens: "DESEMPENHO POR ITEM", evolucao: "EVOLUÇÃO MÊS A MÊS", canais: "CANAIS DE VENDA" };
  const empty = <div style={{ padding: "22px 4px", font: "400 13px Inter,sans-serif", color: "var(--t243)", textAlign: "center" }}>Nenhum registro neste período.</div>;
  const kpi = (lab, val, color) => (
    <div style={{ border: "1px solid var(--t5)", borderRadius: 10, padding: "10px 12px" }}>
      <div style={{ font: "600 10px Inter,sans-serif", color: "var(--t243)", textTransform: "uppercase", letterSpacing: ".05em" }}>{lab}</div>
      <div style={{ font: "700 17px 'Space Grotesk',sans-serif", color: color || "var(--t36)", marginTop: 3 }}>{val}</div>
    </div>
  );
  const totBar = (children) => <div style={{ display: "flex", justifyContent: "flex-end", gap: 20, marginTop: 10, font: "600 13px Inter,sans-serif", color: "var(--t36)", flexWrap: "wrap" }}>{children}</div>;
  let body = null;

  if (report === "resumo") {
    const done = data.orders.filter((o) => isDone(o) && inR(o.date));
    const sales = done.filter(isSale);
    const produced = done.filter((o) => !o.fromStock);
    const rev = sales.reduce((s, o) => s + num(o.price), 0);
    const pcost = sales.reduce((s, o) => s + num(o.cost), 0);
    const exp = data.expenses.filter((e) => inR(e.date));
    const expTotal = exp.reduce((s, e) => s + num(e.value), 0);
    const pieces = produced.reduce((s, o) => s + num(o.qty), 0);
    const hours = produced.reduce((s, o) => s + num(projMap[o.projectId] ? projMap[o.projectId].hours : 0) * num(o.qty), 0);
    const recebido = data.orders.filter((o) => inR(o.date) && o.paid && isSale(o)).reduce((s, o) => s + num(o.price), 0);
    const rpR = realProfit(from, to);
    const lucro = rpR.profit;
    const top = Object.values(sales.reduce((m, o) => { const k = o.projectId; if (!m[k]) m[k] = { name: projMap[k] ? projMap[k].name : "—", qty: 0, rev: 0 }; m[k].qty += num(o.qty); m[k].rev += num(o.price); return m; }, {})).sort((a, b) => b.rev - a.rev).slice(0, 8);
    body = (
      <React.Fragment>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 18 }}>
          {kpi("Faturamento", fmt(rev), "#0E8C88")}
          {kpi("Custo de produção", fmt(pcost), "#D9650A")}
          {kpi(rpR.card > 0 ? "Fixos, gastos, desgaste e taxas" : "Fixos, gastos e desgaste", fmt(rpR.fixed + rpR.op + rpR.desg + rpR.card), "#D33A3A")}
          {kpi("Lucro real", fmt(lucro), lucro >= 0 ? "#0E8C88" : "#D33A3A")}
          {kpi("Recebido", fmt(recebido), "#2F6FD0")}
          {kpi("Vendas concluídas", fmtN(sales.length), "#1A2A2C")}
          {kpi("Peças produzidas", fmtN(pieces), "#1A2A2C")}
          {kpi("Horas de impressão", fmtN(hours, 1) + "h", "#1A2A2C")}
        </div>
        <div style={{ font: "700 13px 'Space Grotesk',sans-serif", color: "var(--t36)", margin: "6px 0 8px" }}>Produtos que mais faturaram</div>
        {top.length === 0 ? empty : (
          <table><thead><tr><th>Produto</th><th style={{ textAlign: "center" }}>Vendidos</th><th style={{ textAlign: "right" }}>Faturamento</th></tr></thead>
            <tbody>{top.map((t, i) => <tr key={i}><td style={{ fontWeight: 600 }}>{t.name}</td><td style={{ textAlign: "center" }}>{fmtN(t.qty)}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(t.rev)}</td></tr>)}</tbody>
          </table>
        )}
      </React.Fragment>
    );
  } else if (report === "pedidos") {
    const PF = { all: () => true, venda: (o) => isSale(o), estoque: (o) => o.dest === "estoque", brinde: (o) => o.dest === "brinde", pago: (o) => isSale(o) && o.paid, receber: (o) => isSale(o) && !o.paid && isDone(o), aberto: (o) => !isDone(o) };
    const list = data.orders.filter((o) => inR(o.date)).filter(PF[vf] || PF.all).filter((o) => hasTxt(`${projName(o)} ${(cliMap[o.clientId] || {}).name || ""}`)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const rev = list.filter(isSale).reduce((s, o) => s + num(o.price), 0);
    const cost = list.filter(isSale).reduce((s, o) => s + num(o.cost), 0);
    body = (
      <React.Fragment>
        {list.length === 0 ? empty : (
          <table><thead><tr><th>Data</th><th>Projeto</th><th>Cliente / destino</th><th style={{ textAlign: "center" }}>Qtd</th><th style={{ textAlign: "right" }}>Valor</th><th style={{ textAlign: "right" }}>Custo</th><th>Status</th><th style={{ textAlign: "center" }}>Pago</th></tr></thead>
            <tbody>{list.map((o) => { const p = projMap[o.projectId]; const c = o.clientId ? cliMap[o.clientId] : null; return (
              <tr key={o.id}><td>{fmtDate(o.date)}</td><td style={{ fontWeight: 600 }}>{projName(o)}</td><td>{c ? c.name : (o.dest === "estoque" ? "Estoque" : o.dest === "brinde" ? "Brinde / Teste" : o.dest === "avulso" ? "Impressão avulsa" : "—")}</td><td style={{ textAlign: "center" }}>{fmtN(o.qty)}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{isSale(o) ? fmt(num(o.price)) : "—"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(num(o.cost))}</td><td>{o.status}</td><td style={{ textAlign: "center" }}>{o.paid ? "Sim" : "—"}</td></tr>
            ); })}</tbody>
          </table>
        )}
        {list.length > 0 && totBar(<React.Fragment><span>Pedidos: {list.length}</span><span>Faturamento: <b style={{ color: "var(--t7)" }}>{fmt(rev)}</b></span><span>Custo: {fmt(cost)}</span><span>Lucro: <b style={{ color: (rev - cost) >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(rev - cost)}</b></span></React.Fragment>)}
      </React.Fragment>
    );
  } else if (report === "orcamentos") {
    const QST = { "Pendente": { bg: "var(--t238)", fg: "#D9650A" }, "Aprovado": { bg: "var(--t88)", fg: "#0E8C88" }, "Recusado": { bg: "var(--t254)", fg: "#D33A3A" } };
    const list = (data.quotes || []).filter((q) => inR(q.date)).filter((q) => vf === "all" || q.status === vf).filter((q) => hasTxt(`${q.code} ${(cliMap[q.clientId] || {}).name || q.clientName || ""}`)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const tot = list.reduce((s, q) => s + quoteTotal(q), 0);
    const aprov = list.filter((q) => q.status === "Aprovado");
    const totAprov = aprov.reduce((s, q) => s + quoteTotal(q), 0);
    const byStatus = {}; list.forEach((q) => { byStatus[q.status || "—"] = (byStatus[q.status || "—"] || 0) + 1; });
    const pedidosDe = (q) => data.orders.filter((o) => o.quoteCode && o.quoteCode === q.code).length;
    body = (
      <React.Fragment>
        {list.length === 0 ? empty : (
          <table><thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Status</th><th>Validade</th><th style={{ textAlign: "center" }}>Gerou pedido?</th><th style={{ textAlign: "right" }}>Total</th></tr></thead>
            <tbody>{list.map((q) => { const c = cliMap[q.clientId]; const np = pedidosDe(q); const st = QST[q.status] || { bg: "var(--t68)", fg: "#8FA0AC" }; return (
              <tr key={q.id}><td style={{ fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>{q.code}</td><td>{fmtDate(q.date)}</td><td>{c ? c.name : (q.clientName || "—")}</td><td><span style={{ background: st.bg, color: st.fg, borderRadius: 999, padding: "1px 8px", font: "600 11px Inter,sans-serif" }}>{q.status || "—"}</span></td><td>{fmtDate(q.validUntil)}</td><td style={{ textAlign: "center", fontWeight: 600, color: np > 0 ? "var(--t7)" : "var(--t53)" }}>{np > 0 ? `Sim (${np})` : "Não"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(quoteTotal(q))}</td></tr>
            ); })}</tbody>
          </table>
        )}
        {list.length > 0 && totBar(<React.Fragment><span>Orçamentos: {list.length}</span>{Object.keys(byStatus).map((k) => <span key={k} style={{ color: "var(--t4)" }}>{k}: {byStatus[k]}</span>)}<span>Aprovado: <b style={{ color: "var(--t7)" }}>{fmt(totAprov)}</b></span><span>Total geral: {fmt(tot)}</span></React.Fragment>)}
      </React.Fragment>
    );
  } else if (report === "projetos") {
    const soldInR = {}; data.orders.filter((o) => inR(o.date) && isSale(o) && isDone(o)).forEach((o) => { soldInR[o.projectId] = (soldInR[o.projectId] || 0) + num(o.qty); });
    const margOf = (p) => (num(p.salePrice) > 0 ? ((num(p.salePrice) - num(p.cost)) / num(p.salePrice)) * 100 : null);
    const JF = { all: () => true, vendidos: (p) => (soldInR[p.id] || 0) > 0, parados: (p) => !(soldInR[p.id] || 0) && p.active !== false, baixa: (p) => margOf(p) != null && margOf(p) < 30, inativos: (p) => p.active === false };
    const list = data.projects.filter(JF[vf] || JF.all).filter((p) => hasTxt(p.name)).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    body = (
      <React.Fragment>
        {list.length === 0 ? empty : (
          <table><thead><tr><th>Projeto</th><th>Nicho</th><th style={{ textAlign: "right" }}>Custo</th><th style={{ textAlign: "right" }}>Preço</th><th style={{ textAlign: "center" }}>Margem</th><th style={{ textAlign: "center" }}>Vendidos</th><th style={{ textAlign: "center" }}>Ativo</th></tr></thead>
            <tbody>{list.map((p) => { const sp = num(p.salePrice); const marg = sp > 0 ? ((sp - num(p.cost)) / sp) * 100 : 0; return (
              <tr key={p.id}><td style={{ fontWeight: 600 }}>{p.name}</td><td>{nichesText(p) || "—"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(num(p.cost))}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{sp > 0 ? fmt(sp) : "—"}</td><td style={{ textAlign: "center" }}>{sp > 0 ? fmtN(marg, 0) + "%" : "—"}</td><td style={{ textAlign: "center" }}>{fmtN(soldInR[p.id] || 0)}</td><td style={{ textAlign: "center" }}>{p.active === false ? "Não" : "Sim"}</td></tr>
            ); })}</tbody>
          </table>
        )}
        {list.length > 0 && totBar(<span>Projetos cadastrados: {list.length} · Vendidos = unidades no período selecionado</span>)}
      </React.Fragment>
    );
  } else if (report === "clientes") {
    const owes = (c) => data.orders.some((o) => o.clientId === c.id && isSale(o) && isDone(o) && !o.paid && !isHeld(o));
    const CF = { all: () => true, compraram: (r) => r.n > 0, novos: (r) => r.c.createdAt && inR(String(r.c.createdAt).slice(0, 10)), devendo: (r) => owes(r.c), semcompra: (r) => r.n === 0 };
    const rows = data.clients.map((c) => { const ords = clientOrders(c.id).filter((o) => inR(o.date) && isSale(o) && isDone(o)); return { c, n: ords.length, total: ords.reduce((s, o) => s + num(o.price), 0) }; }).filter(CF[vf] || CF.all).filter((r) => hasTxt(r.c.name)).sort((a, b) => b.total - a.total);
    const totRev = rows.reduce((s, r) => s + r.total, 0);
    body = (
      <React.Fragment>
        {rows.length === 0 ? empty : (
          <table><thead><tr><th>Cliente</th><th>Telefone</th><th>Nichos</th><th style={{ textAlign: "center" }}>Compras</th><th style={{ textAlign: "right" }}>Total no período</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.c.id}><td style={{ fontWeight: 600 }}>{r.c.name}</td><td>{r.c.phone || "—"}</td><td>{(r.c.niches || []).join(", ") || "—"}</td><td style={{ textAlign: "center" }}>{r.n}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{r.total > 0 ? fmt(r.total) : "—"}</td></tr>
            ))}</tbody>
          </table>
        )}
        {rows.length > 0 && totBar(<React.Fragment><span>Clientes: {rows.length}</span><span>Faturamento no período: <b style={{ color: "var(--t7)" }}>{fmt(totRev)}</b></span></React.Fragment>)}
      </React.Fragment>
    );
  } else if (report === "brindes") {
    const r = giftReport(from, to, filters);
    const ink = "#22302F";
    const pk = (lab, val, color) => (
      <div style={{ border: "1px solid #D3DEDE", borderRadius: 10, padding: "10px 12px" }}>
        <div style={{ font: "600 10px Inter,sans-serif", color: "var(--t3)", textTransform: "uppercase", letterSpacing: ".05em" }}>{lab}</div>
        <div style={{ font: "700 17px 'Space Grotesk',sans-serif", color: color || ink, marginTop: 3 }}>{val}</div>
      </div>
    );
    body = (
      <React.Fragment>
        <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t3)", marginBottom: 12 }}>Filtros: {giftFilterText(filters)}{r.calibOn ? " · com calibrações" : " · sem calibrações"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 18 }}>
          {pk("Perda real (custo)", fmt(r.total.cost), "#C43A3A")}
          {pk("Deixou de faturar", fmt(r.total.lost), "#B35A00")}
          {pk("Peças dadas", fmtN(r.total.qty))}
          {pk("Calibrações", r.calibOn ? fmt(r.total.calibCost) : "—")}
        </div>
        <div style={{ font: "700 13px 'Space Grotesk',sans-serif", color: ink, margin: "6px 0 8px" }}>Perda por {GIFT_GROUPS[r.group].toLowerCase()}</div>
        {r.groups.length === 0 ? empty : (
          <table><thead><tr><th>{GIFT_GROUPS[r.group]}</th><th style={{ textAlign: "center" }}>Lanç.</th><th style={{ textAlign: "center" }}>Peças</th><th style={{ textAlign: "right" }}>Custo perdido</th><th style={{ textAlign: "right" }}>%</th><th style={{ textAlign: "right" }}>Deixou de faturar</th></tr></thead>
            <tbody>{r.groups.map((g) => (
              <tr key={g.key}><td style={{ fontWeight: 600 }}>{g.key}</td><td style={{ textAlign: "center" }}>{fmtN(g.n)}</td><td style={{ textAlign: "center" }}>{g.qty > 0 ? fmtN(g.qty) : "—"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(g.cost)}</td><td style={{ textAlign: "right" }}>{r.total.cost > 0 ? fmtN((g.cost / r.total.cost) * 100, 1) + "%" : "—"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{g.lost > 0 ? fmt(g.lost) : "—"}</td></tr>
            ))}</tbody>
          </table>
        )}
        {r.rows.length > 0 && (
          <React.Fragment>
            <div style={{ font: "700 13px 'Space Grotesk',sans-serif", color: ink, margin: "18px 0 8px" }}>Lançamentos</div>
            <table><thead><tr><th>Data</th><th>Tipo</th><th>Produto / descrição</th><th>Cliente</th><th>Motivo</th><th style={{ textAlign: "center" }}>Qtd</th><th style={{ textAlign: "right" }}>Custo</th><th style={{ textAlign: "right" }}>Deixou de faturar</th></tr></thead>
              <tbody>{r.rows.map((x) => (
                <tr key={x.kind + x.id}><td style={{ whiteSpace: "nowrap" }}>{fmtDate(x.date)}</td><td>{x.kind === "brinde" ? "Brinde" : x.kind === "falha" ? "Falha" : "Calibração"}</td><td style={{ fontWeight: x.kind === "brinde" ? 600 : 400 }}>{x.kind === "calib" ? x.desc : x.product}</td><td>{x.client}</td><td>{x.kind === "calib" ? "—" : x.motivo}</td><td style={{ textAlign: "center" }}>{x.qty > 0 ? fmtN(x.qty) : "—"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(x.cost)}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{x.lost > 0 ? fmt(x.lost) : "—"}</td></tr>
              ))}</tbody>
            </table>
          </React.Fragment>
        )}
        {r.tests.length > 0 && (
          <div style={{ marginTop: 14, font: "400 11.5px Inter,sans-serif", color: "var(--t3)" }}>
            Fora da perda: {fmtN(r.total.testQty)} peça(s) produzidas como "Brinde / Teste" no período ({fmt(r.total.testCost)}) foram para o estoque e continuam sendo suas.
          </div>
        )}
        <div style={{ marginTop: 8, font: "400 11px Inter,sans-serif", color: "var(--t282)" }}>"Deixou de faturar" usa o preço de venda do catálogo (ou custo + margem padrão quando o projeto não tem preço).</div>
      </React.Fragment>
    );
  } else if (report === "itens") {
    const r = itemReport(from, to, filters);
    const ink = "#22302F";
    const pk = (lab, val, color) => (
      <div style={{ border: "1px solid #D3DEDE", borderRadius: 10, padding: "10px 12px" }}>
        <div style={{ font: "600 10px Inter,sans-serif", color: "var(--t3)", textTransform: "uppercase", letterSpacing: ".05em" }}>{lab}</div>
        <div style={{ font: "700 17px 'Space Grotesk',sans-serif", color: color || ink, marginTop: 3 }}>{val}</div>
      </div>
    );
    const R = { textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontSize: 11.5 };
    body = (
      <React.Fragment>
        <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t3)", marginBottom: 12 }}>Filtros: {itemFilterText(filters)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 18 }}>
          {pk("Itens", fmtN(r.total.items))}
          {pk("Peças vendidas", fmtN(r.total.soldQty))}
          {pk("Faturamento", fmt(r.total.revenue), "#0A6E6D")}
          {pk("Lucro", fmt(r.total.profit), r.total.profit >= 0 ? "#0A6E6D" : "#C43A3A")}
        </div>
        {r.rows.length === 0 ? empty : (
          <table><thead><tr><th>Produto</th><th style={{ textAlign: "right" }}>Prod.</th><th style={{ textAlign: "right" }}>Vend.</th><th style={{ textAlign: "right" }}>Brinde</th><th style={{ textAlign: "right" }}>Estq.</th><th style={{ textAlign: "right" }}>Faturam.</th><th style={{ textAlign: "right" }}>Lucro</th><th style={{ textAlign: "right" }}>Marg.</th><th style={{ textAlign: "right" }}>Filam.</th><th style={{ textAlign: "right" }}>Horas</th><th>Últ. venda</th></tr></thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.id}><td style={{ fontWeight: 600, fontSize: 12 }}>{x.name}{!x.active ? " (inativo)" : ""}</td><td style={R}>{fmtN(x.producedQty)}</td><td style={R}>{fmtN(x.soldQty)}</td><td style={R}>{fmtN(x.giftQty)}</td><td style={R}>{fmtN(x.stock)}</td><td style={R}>{fmt(x.revenue)}</td><td style={{ ...R, color: x.profit >= 0 ? "#0A6E6D" : "var(--t283)" }}>{fmt(x.profit)}</td><td style={R}>{x.margin == null ? "—" : fmtN(x.margin, 0) + "%"}</td><td style={R}>{x.grams > 0 ? fmtN(x.grams) + "g" : "—"}</td><td style={R}>{x.hours > 0 ? fmtN(x.hours, 1) + "h" : "—"}</td><td style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>{x.lastSale ? fmtDate(x.lastSale) : "nunca"}</td></tr>
              ))}
              <tr><td style={{ fontWeight: 700 }}>Total</td><td style={R}>{fmtN(r.total.producedQty)}</td><td style={R}>{fmtN(r.total.soldQty)}</td><td style={R}>{fmtN(r.total.giftQty)}</td><td style={R}>{fmtN(r.total.stock)}</td><td style={{ ...R, fontWeight: 700 }}>{fmt(r.total.revenue)}</td><td style={{ ...R, fontWeight: 700 }}>{fmt(r.total.profit)}</td><td style={R}>{r.total.margin == null ? "—" : fmtN(r.total.margin, 0) + "%"}</td><td style={R}>{fmtN(r.total.grams / 1000, 2)}kg</td><td style={R}>{fmtN(r.total.hours, 1)}h</td><td /></tr>
            </tbody>
          </table>
        )}
      </React.Fragment>
    );
  } else if (report === "evolucao") {
    body = <EvolutionDocBody />;
  } else if (report === "canais") {
    body = <ChannelsDocBody from={from} to={to} />;
  } else if (report === "impressoras") {
    const us = printerUsage(from, to);
    body = (
      <React.Fragment>
        {data.printers.length === 0 ? empty : (
          <table><thead><tr><th>Impressora</th><th style={{ textAlign: "right" }}>Horas</th><th style={{ textAlign: "right" }}>Peças</th><th style={{ textAlign: "right" }}>Produziu</th><th style={{ textAlign: "right" }}>Energia</th><th style={{ textAlign: "right" }}>Retorno</th></tr></thead>
            <tbody>{data.printers.map((pr) => { const u = us[pr.id] || { hours: 0, value: 0, pieces: 0, energy: 0 }; const pb = printerPayback(pr); return (
              <tr key={pr.id}><td style={{ fontWeight: 600 }}>{pr.name}{num(pr.price) > 0 ? <div style={{ font: "400 10.5px Inter,sans-serif", color: "var(--t243)" }}>{fmt(pr.price)}{pr.date ? ` · compra ${fmtDate(pr.date)}` : ""}</div> : null}</td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmtN(u.hours, 1)} h</td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmtN(Math.round(u.pieces))}</td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", color: "var(--t7)", fontWeight: 600 }}>{fmt(u.value)}</td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(u.energy)}</td>
                <td style={{ textAlign: "right", font: "600 11.5px Inter,sans-serif" }}>{num(pr.price) <= 0 ? "sem valor cadastrado" : pb.done ? "✓ já se pagou" : `${fmtN(pb.pct * 100, 0)}%${pb.monthsLeft != null ? ` · ~${pb.monthsLeft} ${pb.monthsLeft === 1 ? "mês" : "meses"}` : ""}`}</td></tr>
            ); })}</tbody>
          </table>
        )}
        <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t243)", marginTop: 10 }}>Produziu = valor das peças impressas no período (preço de venda; peças para estoque pelo preço sugerido; brindes = zero). Retorno = tudo que já produziu desde a compra, menos energia, comparado com o valor da impressora.</div>
      </React.Fragment>
    );
  } else if (report === "investimentos") {
    const list = data.expenses.filter((e) => inR(e.date)).filter((e) => vf === "all" || (e.category || e.cat || "Outro") === vf).filter((e) => hasTxt(e.desc || e.name)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const tot = list.reduce((s, e) => s + num(e.value), 0);
    const byCat = {}; list.forEach((e) => { const k = e.category || "Outros"; byCat[k] = (byCat[k] || 0) + num(e.value); });
    body = (
      <React.Fragment>
        {list.length === 0 ? empty : (
          <table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th style={{ textAlign: "right" }}>Valor</th></tr></thead>
            <tbody>{list.map((e) => (
              <tr key={e.id}><td>{fmtDate(e.date)}</td><td>{e.category || "—"}</td><td>{e.desc || e.name || "—"}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(num(e.value))}</td></tr>
            ))}</tbody>
          </table>
        )}
        {list.length > 0 && (
          <React.Fragment>
            <div style={{ font: "700 12px 'Space Grotesk',sans-serif", color: "var(--t36)", margin: "14px 0 6px" }}>Por categoria</div>
            <table><tbody>{Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a]).map((k) => <tr key={k}><td>{k}</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(byCat[k])}</td></tr>)}</tbody></table>
            {totBar(<span>Total investido: <b style={{ color: "var(--t251)" }}>{fmt(tot)}</b></span>)}
          </React.Fragment>
        )}
      </React.Fragment>
    );
  }

  return (
    <PrintFrame title={"Relatório — " + (TITLES[report] || "")} onClose={() => setModal(null)}>
      <DocHeader docTitle={TITLES[report] || "RELATÓRIO"} docCode={label} />
      {filterNote}
      {body}
      <DocFooter />
    </PrintFrame>
  );
}
