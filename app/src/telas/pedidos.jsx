/* Tela pedidos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { ORD_UI } from "../base/acoes-historico.jsx";
import { finTxt, lowTxt } from "../base/acabamentos.js";
import { mexeEstoque } from "../base/estoque-falta.js";
import { ColorDot, STATUSES, colorKey, nichesText } from "../base/cores-kits.jsx";
import { AlertTriangle, CalculatorIc, CheckCircle2, FileTextIc, ImageIcon, Package, Pencil, Plus, SearchIc, ShoppingCart, Th, Trash2, WrenchIc, ZapIc, addDays, fmt, fmtDate, fmtN, monthKey, nowStamp, num, sortRows, todayISO, uid, useSort, useState, fotoUrl } from "../base/ordenacao-icones-nuvem.jsx";
import { pixReady } from "../base/pix.jsx";
import { useApp } from "../contexto.jsx";
import { ProductionProgress } from "./comando.jsx";
import { ExtrasEditor, PartsEditor, fmtHM, newPart, partsHours, partsMachineCost } from "../ui/editores.jsx";
import { Btn, Combo, Empty, HMIn, In, L, Modal, Row, Sel, askConfirm, askText, inputStyle } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal, Ring } from "../ui/numeros.jsx";
import { Pager } from "../ui/paginacao.jsx";
import { ChannelPick } from "./relatorios-extra.jsx";
import { GcodeModal } from "./gcode.jsx";

export function KitRow({ kit, orders, aberto, toggle, render }) {
  const { Switch, cliMap, data, isSale, notify, profitLine, projMap, setData, setModal, setOrderStatus, statusSel } = useApp();
  const cli = orders.map((o) => o.clientId).filter(Boolean)[0];
  const c = cli ? cliMap[cli] : null;
  const qtdTotal = orders.reduce((s, o) => s + num(o.qty), 0);
  const valor = orders.filter(isSale).reduce((s, o) => s + num(o.price), 0);
  const custo = orders.reduce((s, o) => s + num(o.cost), 0);
  const vendaveis = orders.filter(isSale);
  const todosPagos = vendaveis.length > 0 && vendaveis.every((o) => o.paid);
  const algunsPagos = vendaveis.some((o) => o.paid);
  const sts = [...new Set(orders.map((o) => o.status))];
  const statusComum = sts.length === 1 ? sts[0] : "";
  const dataMin = orders.map((o) => o.date).sort()[0];
  const entregas = orders.map((o) => o.dueDate).filter(Boolean).sort();
  return (
    <React.Fragment>
      <tr className="neo-okit">
        <td><div className="neo-odt">{fmtDate(dataMin).slice(0, 5)}<small>{entregas.length ? `entrega ${fmtDate(entregas[entregas.length - 1]).slice(0, 5)}` : "sem prazo"}</small></div></td>
        <td>
          <button className="neo-opj kit" onClick={toggle} title={aberto ? "Recolher itens" : "Ver itens"}>
            <span className="neo-stack">{[...new Set(orders.map((o) => o.projectId))].slice(0, 3).map((pid, i) => { const pp = projMap[pid]; return pp && pp.image ? <img key={pid} src={fotoUrl(pp.image)} alt="" className="th2 img" style={{ zIndex: 3 - i }} /> : <span key={pid} className="th2" style={{ zIndex: 3 - i }}><Package size={14} /></span>; })}</span>
            <span><b>{kit} · {orders.length} itens</b><small>{aberto ? "recolher ▴" : "clique para ver os itens ▾"}</small></span>
          </button>
        </td>
        <td>{c ? <span className="neo-ocli"><span className="av">{c.name.trim().charAt(0).toUpperCase()}</span>{c.name}</span> : "—"}</td>
        <td className="neo-on">{fmtN(qtdTotal)}</td>
        <td className="neo-ov2">{valor > 0 ? fmt(valor) : "—"}</td>
        <td className="neo-oc">{fmt(custo)}{profitLine(valor, custo)}</td>
        <td className="neo-opaid">
          {vendaveis.length === 0 ? <span className="mut">—</span> : (
            <Switch on={todosPagos} mixed={algunsPagos && !todosPagos} title={todosPagos ? "Kit pago — clique para desmarcar" : "Marcar o kit inteiro como pago"}
              onChange={(v) => { if (v) { setModal({ type: "pay", ids: data.orders.filter((x) => x.quoteCode === kit && isSale(x) && !x.paid).map((x) => x.id) }); return; } setData((d) => ({ ...d, orders: d.orders.map((x) => x.quoteCode === kit && isSale(x) ? { ...x, paid: v } : x) })); notify("Kit marcado como não pago"); }} />
          )}
        </td>
        <td>{statusSel(statusComum, (e) => { const v = e.target.value; if (!v) return; orders.forEach((o) => { if (o.status !== v) setOrderStatus(o, v); }); }, !statusComum ? <option value="">misto ({sts.length})</option> : null)}</td>
        <td><div className="neo-oico"><button className="neo-bg2 ic" title={aberto ? "Recolher" : "Ver itens"} onClick={toggle}>{aberto ? "▴" : "▾"}</button></div></td>
      </tr>
      {aberto && orders.map((o) => render(o, true))}
    </React.Fragment>
  );
}

export function Orders() {
  const { Switch, changeProductStock, cliMap, colorName, data, delItem, destPill, isDone, isSale, itemColors, notify, orderType, profitLine, projMap, projName, saveItem, setData, setModal, setOrderStatus, statusSel, thisMonth } = useApp();
  const today = todayISO();
  const [per, setPerS] = useState(ORD_UI.per);
  const [from, setFromS] = useState(ORD_UI.from || thisMonth + "-01");
  const [to, setToS] = useState(ORD_UI.to || today);
  const [type, setTypeS] = useState(ORD_UI.type);
  const [sit, setSitS] = useState(ORD_UI.sit);
  const [qtext, setQtextS] = useState(ORD_UI.q);
  const [page, setPage] = useState(1);
  const [openKits, setOpenKits] = useState({});
  const [help, setHelp] = useState(false);
  const setFrom = (v) => { ORD_UI.from = v; setFromS(v); setPage(1); };
  const setTo = (v) => { ORD_UI.to = v; setToS(v); setPage(1); };
  const setType = (v) => { ORD_UI.type = v; setTypeS(v); setPage(1); };
  const setSit = (v) => { ORD_UI.sit = v; setSitS(v); setPage(1); };
  const setQtext = (v) => { ORD_UI.q = v; setQtextS(v); setPage(1); };
  const setPer = (k) => {
    ORD_UI.per = k; setPerS(k); setPage(1);
    if (k === "custom") return;
    let f = "", t = today;
    if (k === "mes") f = thisMonth + "-01";
    else if (k === "mesp") { const d = new Date(thisMonth + "-01T12:00:00"); d.setMonth(d.getMonth() - 1); f = d.toISOString().slice(0, 7) + "-01"; t = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).toISOString().slice(0, 10); }
    else if (k === "90d") f = addDays(today, -89);
    else if (k === "ano") f = today.slice(0, 4) + "-01-01";
    else { f = ""; t = ""; }
    ORD_UI.from = f; ORD_UI.to = t; setFromS(f); setToS(t);
  };
  const sOrdRaw = useSort("pedidos");
  const sOrd = { sort: sOrdRaw.sort, toggle: (c) => { sOrdRaw.toggle(c); setPage(1); } };

  const inPeriod = data.orders.filter((o) => (!from || o.date >= from) && (!to || o.date <= to));
  const bySearch = inPeriod.filter((o) => { if (!qtext) return true; const t = qtext.toLowerCase(); const pn = (projName(o) || "").toLowerCase(); const cn = ((o.clientId && cliMap[o.clientId] ? cliMap[o.clientId].name : "") || "").toLowerCase(); return pn.includes(t) || cn.includes(t); });
  const typeCount = { venda: 0, estoque: 0, brinde: 0, avulso: 0 };
  bySearch.forEach((o) => { typeCount[orderType(o)]++; });
  const sitOk = (o) => sit === "todos" || (sit === "aberto" && !isDone(o)) || (sit === "concluidos" && isDone(o)) || (sit === "naopagos" && isSale(o) && isDone(o) && !o.paid);
  const unpaidN = bySearch.filter((o) => isSale(o) && isDone(o) && !o.paid && (type === "todos" || orderType(o) === type)).length;
  const list = bySearch.filter((o) => (type === "todos" || orderType(o) === type) && sitOk(o)).sort((a, b) => (b.date > a.date ? 1 : -1));
  /* pedidos do mesmo orcamento viram UMA linha que expande */
  const kitCount = {};
  list.forEach((o) => { if (o.quoteCode) kitCount[o.quoteCode] = (kitCount[o.quoteCode] || 0) + 1; });
  const rows = [];
  const vistos = {};
  list.forEach((o) => {
    const k = o.quoteCode;
    if (k && kitCount[k] > 1) { if (vistos[k]) return; vistos[k] = true; rows.push({ kit: k, orders: list.filter((x) => x.quoteCode === k) }); }
    else rows.push({ order: o });
  });
  const destLabel = (o) => o.dest === "estoque" ? "→ Estoque" : o.dest === "avulso" ? "Impressão avulsa" : o.dest === "brinde" ? "Brinde / Teste" : (o.clientId && cliMap[o.clientId] ? cliMap[o.clientId].name : (o.client || ""));
  const rowOrders = (r) => (r.kit ? r.orders : [r.order]);
  const sortedRows = sortRows(rows, sOrd, {
    date: (r) => rowOrders(r).map((o) => o.date).sort()[0],
    project: (r) => projName(rowOrders(r)[0]),
    client: (r) => { if (!r.kit) return destLabel(r.order); const c = r.orders.map((o) => o.clientId).filter(Boolean)[0]; return c && cliMap[c] ? cliMap[c].name : destLabel(r.orders[0]); },
    qty: (r) => rowOrders(r).reduce((s, o) => s + num(o.qty), 0),
    price: (r) => { const v = rowOrders(r).filter(isSale); return v.length ? v.reduce((s, o) => s + num(o.price), 0) : null; },
    cost: (r) => rowOrders(r).reduce((s, o) => s + num(o.cost), 0),
    paid: (r) => { const v = rowOrders(r).filter(isSale); return v.length ? v.every((o) => o.paid) : null; },
    status: (r) => Math.min(...rowOrders(r).map((o) => { const i = STATUSES.indexOf(o.status); return i < 0 ? 99 : i; })),
  });
  const PER = 25;
  const pageCount = Math.max(1, Math.ceil(rows.length / PER));
  const curPage = Math.min(page, pageCount);
  const pageList = sortedRows.slice((curPage - 1) * PER, curPage * PER);
  const byDate = !sOrd.sort || !sOrd.sort.col || sOrd.sort.col === "date";
  /* resumo de cada mes (todos os pedidos do filtro, nao so da pagina) */
  const monthSum = {};
  list.forEach((o) => { const m = monthKey(o.date); (monthSum[m] = monthSum[m] || { n: 0, v: 0 }); monthSum[m].n++; if (isSale(o)) monthSum[m].v += num(o.price); });
  const monthName = (m) => new Date(m + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(" de ", " ").toUpperCase();

  const doneSales = list.filter((o) => isDone(o) && isSale(o));
  const faturamento = doneSales.reduce((s, o) => s + num(o.price), 0);
  const recebido = list.filter((o) => o.paid && isSale(o)).reduce((s, o) => s + num(o.price), 0);
  const lucro = doneSales.reduce((s, o) => s + num(o.price) - num(o.cost), 0);
  const ticket = doneSales.length ? faturamento / doneSales.length : 0;
  const pecas = list.reduce((s, o) => s + num(o.qty), 0);
  const recPct = faturamento > 0 ? Math.min(100, (recebido / faturamento) * 100) : 0;
  const typeTot = Object.values(typeCount).reduce((s, n) => s + n, 0);
  const periods = [["mes", "Este mês"], ["mesp", "Mês passado"], ["90d", "90 dias"], ["ano", "Ano"], ["tudo", "Tudo"], ["custom", "📅 Período…"]];
  const types = [["todos", "Todos", bySearch.length, null], ["venda", "Vendas", typeCount.venda, "#3FD1CE"], ["estoque", "Estoque", typeCount.estoque, "#F5821F"], ["brinde", "Brinde / Teste", typeCount.brinde, "#FF6B6B"], ["avulso", "Avulso", typeCount.avulso, "#5E7A7B"]];

  let lastMonth = null;
  return (
    <div className="neo-orders">
      <div className="neo-pagehead">
        <span className="neo-code">PEDIDOS</span><h2>Histórico de pedidos</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Os três tipos de pedido">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          <Btn kind="ghost" onClick={() => setModal({ type: "calc" })}><CalculatorIc size={15} />Calculadora</Btn>
          <Btn kind="ghost" onClick={() => setModal({ type: "quick" })} disabled={data.filaments.length === 0}><ZapIc size={15} />Impressão avulsa</Btn>
          <Btn kind="ghost" onClick={() => setModal({ type: "calib" })} disabled={data.printers.length === 0 || data.filaments.length === 0}><WrenchIc size={15} />Calibração</Btn>
          <Btn onClick={() => setModal({ type: "order" })} disabled={data.projects.length === 0}><Plus size={16} />Novo pedido</Btn>
        </div>
      </div>
      {help && (
        <div className="neo-hud neo-helpbox">
          💡 Três tipos de pedido: <b>Venda para cliente</b> (gera faturamento), <b>Produção para estoque</b> (as peças vão para a aba Estoque de Produtos) e <b>Brinde / Teste</b> (sem receita — só consome material e guarda a peça no estoque). <b>Impressão avulsa</b> e <b>Calibração</b> lançam só o consumo de material e máquina.
        </div>
      )}
      {data.projects.length === 0 && <div className="neo-hud neo-helpbox o">Pedidos são criados a partir de projetos. Cadastre um projeto primeiro na aba Projetos.</div>}

      <div className="neo-penbar">
        <div className="neo-seg sm">{periods.map(([k, l]) => <button key={k} className={"ord-per" + (per === k ? " on" : "")} data-p={k} onClick={() => setPer(k)}>{l}</button>)}</div>
        {per === "custom" && <>
          <In type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 150, height: 36, padding: "6px 10px" }} title="De" />
          <In type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 150, height: 36, padding: "6px 10px" }} title="Até" />
        </>}
        <div className="neo-search"><SearchIc size={14} /><input value={qtext} onChange={(e) => setQtext(e.target.value)} placeholder="Projeto ou cliente…" />{qtext && <button onClick={() => setQtext("")}>×</button>}</div>
      </div>

      <div className="neo-okpis">
        <Reveal className="neo-hud neo-k" delay={0}><div className="l">Faturamento</div><div className="v"><CountUp value={faturamento} format={fmt} /></div><span className="neo-kd up">{fmtN(doneSales.length)} venda{doneSales.length === 1 ? "" : "s"} concluída{doneSales.length === 1 ? "" : "s"}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="neo-kring"><Ring pct={recPct} size={54} color="var(--t216)"><b>{fmtN(recPct, 0)}%</b></Ring><div><div className="l">Recebido</div><div className="v sm"><CountUp value={recebido} format={fmt} /></div><span className="neo-kd">{faturamento - recebido > 0.005 ? `falta ${fmt(faturamento - recebido)}` : faturamento > 0 ? "tudo recebido ✓" : "—"}</span></div></div></Reveal>
        <Reveal className="neo-hud neo-k" delay={120}><div className="l">Lucro estimado</div><div className="v" style={{ color: lucro >= 0 ? "var(--t83)" : "var(--t84)" }}><CountUp value={lucro} format={fmt} /></div><span className="neo-kd">{faturamento > 0 ? `margem ${fmtN((lucro / faturamento) * 100, 0)}%` : "faturamento − custo de produção"}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={180}><div className="l">Ticket médio</div><div className="v"><CountUp value={ticket} format={fmt} /></div><span className="neo-kd">{fmtN(pecas)} peça{pecas === 1 ? "" : "s"} no período</span></Reveal>
        <Reveal className="neo-hud neo-funnel" delay={240}>
          <span className="neo-code">TIPO DE PEDIDO</span>
          <div className="bar">{typeTot ? [["venda", "a"], ["estoque", "o"], ["brinde", "r"], ["avulso", "e"]].map(([k, c]) => typeCount[k] > 0 && <i key={k} className={c} style={{ width: (typeCount[k] / typeTot * 100) + "%" }} />) : <i className="e" style={{ width: "100%", opacity: .3 }} />}</div>
          <div className="leg"><span className="a">Vendas {typeCount.venda}</span><span className="o">Estoque {typeCount.estoque}</span><span className="r">Brinde {typeCount.brinde}</span><span className="e">Avulso {typeCount.avulso}</span></div>
        </Reveal>
      </div>

      <div className="neo-penbar">
        <div className="neo-fchips">
          {types.map(([k, l, n, c]) => <button key={k} className={"neo-fchip ord-type" + (type === k ? " on" : "")} data-t={k} onClick={() => setType(k)}>{c && <i className="cdot" style={{ background: c }} />}{l} {n}</button>)}
          <span className="neo-sep" />
          {[["aberto", "Em aberto"], ["concluidos", "Concluídos"], ["naopagos", `⚠ Não pagos ${unpaidN}`]].map(([k, l]) => <button key={k} className={"neo-fchip ord-sit" + (sit === k ? " on" : "") + (k === "naopagos" && unpaidN ? " r" : "")} data-s={k} onClick={() => setSit(sit === k ? "todos" : k)}>{l}</button>)}
        </div>
      </div>

      <div className="neo-otbl">
        {list.length === 0 ? <Empty icon={ShoppingCart} text="Nenhum pedido neste filtro" hint="Ajuste o período e os filtros ou registre um novo pedido." /> : (
          <div style={{ overflowX: "auto" }}>
            <table className="neo-otable">
              <thead><tr><Th s={sOrd} col="date">Data</Th><Th s={sOrd} col="project">Projeto</Th><Th s={sOrd} col="client">Cliente / destino</Th><Th s={sOrd} col="qty" style={{ textAlign: "right" }}>Qtd</Th><Th s={sOrd} col="price" style={{ textAlign: "right" }}>Valor</Th><Th s={sOrd} col="cost" style={{ textAlign: "right" }}>Custo · lucro</Th><Th s={sOrd} col="paid" style={{ textAlign: "center" }}>Pago</Th><Th s={sOrd} col="status">Status</Th><th /></tr></thead>
              <tbody>
                {pageList.map((linhaTab) => {
                  const d0 = rowOrders(linhaTab).map((o) => o.date).sort()[0];
                  const m = monthKey(d0);
                  const sep = byDate && m !== lastMonth ? (
                    <tr key={"m" + m} className="neo-omon"><td colSpan={9}>{monthName(m)}<span> · {fmtN(monthSum[m] ? monthSum[m].n : 0)} pedido{monthSum[m] && monthSum[m].n === 1 ? "" : "s"}{monthSum[m] && monthSum[m].v > 0 ? ` · ${fmt(monthSum[m].v)}` : ""}</span></td></tr>
                  ) : null;
                  lastMonth = m;
                  const row = linhaTab.kit
                    ? <KitRow key={"kit" + linhaTab.kit} kit={linhaTab.kit} orders={linhaTab.orders} aberto={!!openKits[linhaTab.kit]} toggle={() => setOpenKits((s) => ({ ...s, [linhaTab.kit]: !s[linhaTab.kit] }))} render={renderOrderRow} />
                    : renderOrderRow(linhaTab.order);
                  return sep ? <React.Fragment key={"f" + (linhaTab.kit || linhaTab.order.id)}>{sep}{row}</React.Fragment> : row;
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager total={rows.length} page={curPage} per={PER} setPage={setPage} />
    </div>
  );

  function renderOrderRow(o, dentroDoKit) {
    const p = projMap[o.projectId];
    const cli = o.clientId ? cliMap[o.clientId] : null;
    const noSale = !isSale(o);
    const cs = p ? itemColors(p, o.filChoices) : [];
    const colorTxt = cs.length ? (cs.length > 1 ? `${cs.length} cores` : colorName(cs[0].fil)) : "";
    return (
      <tr key={o.id} className={dentroDoKit ? "neo-osub" : ""}>
        <td>{!dentroDoKit && <div className="neo-odt">{fmtDate(o.date).slice(0, 5)}<small>{o.dueDate && !isDone(o) ? `entrega ${fmtDate(o.dueDate).slice(0, 5)}` : isDone(o) ? (o.status === "Entregue" ? "entregue" : "concluído") : "sem prazo"}</small></div>}</td>
        <td>
          <div className="neo-opj">
            {dentroDoKit && <span className="sub">↳</span>}{p && p.image ? <img src={fotoUrl(p.image)} alt="" className={"th2 img" + (dentroDoKit ? " sm" : "")} /> : <span className={"th2" + (dentroDoKit ? " sm" : "")}><Package size={dentroDoKit ? 13 : 15} /></span>}
            <span><b>{projName(o)}</b>{(colorTxt || o.giftNote) && <small>{dentroDoKit && colorTxt ? "" : ""}{colorTxt}{colorTxt && o.giftNote ? " · " : ""}{o.giftNote || ""}</small>}</span>
          </div>
        </td>
        <td>{dentroDoKit ? null : destPill(o, cli)}</td>
        <td className="neo-on">{fmtN(o.qty)}</td>
        <td className="neo-ov2">{noSale ? <span className="mut">—</span> : fmt(o.price)}</td>
        <td className="neo-oc">{fmt(o.cost)}{!noSale && !dentroDoKit && profitLine(num(o.price), num(o.cost))}</td>
        <td className="neo-opaid">{noSale ? <span className="mut">—</span> : <Switch on={!!o.paid} title={o.paid ? "Pago — clique para desmarcar" : "Marcar como pago"} onChange={(v) => (v ? setModal({ type: "pay", ids: [o.id] }) : saveItem("orders", { ...o, paid: v }))} />}</td>
        <td>{statusSel(o.status, (e) => setOrderStatus(o, e.target.value))}</td>
        <td>
          <div className="neo-oico">
            <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "order", item: o })}><Pencil size={13} /></button>
            <button className="neo-bg2 ic danger" title="Excluir" onClick={async () => {
              const pj = projMap[o.projectId];
              if (isDone(o) && isSale(o) && o.processed && pj) {
                if (!await askConfirm(`Excluir esta venda de ${fmtN(o.qty)}× ${pj.name}?`)) return;
                const back = await askConfirm(`Devolver ${fmtN(o.qty)} un de "${pj.name}" ao estoque de produtos?`, { ok: "Devolver ao estoque", cancel: "Excluir sem devolver" });
                const snap = data;
                setData((d) => ({ ...d, products: back ? changeProductStock(d.products, o.projectId, num(o.qty)) : d.products, orders: d.orders.filter((x) => x.id !== o.id) }));
                notify(back ? `Venda estornada — ${fmtN(o.qty)} un de "${pj.name}" voltaram ao estoque de produtos` : "Venda excluída sem devolução ao estoque", snap);
              } else if (o.dest === "brinde" && o.fromStock && isDone(o) && o.processed && pj) {
                if (!await askConfirm(`Excluir este brinde de ${fmtN(o.qty)}× ${pj.name}?\n\nAs peças voltam para o estoque de produtos.`)) return;
                const snap = data;
                setData((d) => ({ ...d, products: changeProductStock(d.products, o.projectId, num(o.qty)), orders: d.orders.filter((x) => x.id !== o.id) }));
                notify(`Brinde excluído — ${fmtN(o.qty)} un de "${pj.name}" voltaram ao estoque`, snap);
              } else if (o.dest === "brinde" && isDone(o) && o.processed && pj) {
                if (!await askConfirm(`Excluir este Brinde/Teste de ${fmtN(o.qty)}× ${pj.name}?\n\nAs peças produzidas também serão removidas do estoque.`)) return;
                const snap = data;
                setData((d) => ({ ...d, products: changeProductStock(d.products, o.projectId, -num(o.qty)), orders: d.orders.filter((x) => x.id !== o.id) }));
                notify(`Brinde/Teste excluído — ${fmtN(o.qty)} un removidas do estoque`, snap);
              } else if (await askConfirm("Excluir este pedido?")) delItem("orders", o.id);
            }}><Trash2 size={13} /></button>
          </div>
        </td>
      </tr>
    );
  }
}

export function OrderModal({ item, presetProject }) {
  const { availableQty, changeProductStock, data, failCostOf, filCostPerPiece, filMap, isPartsProj, logAs, notify, orderPrinterHours, orderUnitCost, payBox, payFinal, projColors, projFilaments, projMap, projSlots, projWallHours, saveItem, setData, setModal, setOrderStatus } = useApp();
  const [f, setF] = useState(item ? { clientId: "", dest: "venda", ...item } : {
    id: uid(), projectId: presetProject || (data.projects[0] ? data.projects[0].id : ""), clientId: "", qty: 1,
    date: todayISO(), dueDate: "", price: "", cost: "", status: "Orçamento", dest: "venda",
    printerId: data.printers[0] ? data.printers[0].id : "", paid: false, processed: false,
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const p = projMap[f.projectId];
  // custo recalculado conforme o filamento escolhido no pedido
  const autoCost = p ? (orderUnitCost(p, f.filChoices) * num(f.qty)).toFixed(2) : "";
  const isStk = f.dest === "estoque";
  const isBrinde = f.dest === "brinde";
  const noSale = isStk || isBrinde;
  return (
    <Modal title={item ? "Editar pedido" : "Novo pedido"} onClose={() => setModal(null)}>
      <Row cols={1}>
        <div><L>Destino do pedido</L>
          <div style={{ display: "flex", gap: 8 }}>
            {[["venda", "Venda para cliente"], ["estoque", "Produção para estoque"], ["brinde", "Brinde / Teste"]].map(([v, lbl]) => (
              <button key={v} onClick={() => setF({ ...f, dest: v })} style={{
                flex: 1, padding: "8px 0", borderRadius: 9, cursor: "pointer",
                border: f.dest === v ? "1.5px solid var(--t235)" : "1px solid var(--t51)",
                background: f.dest === v ? "var(--t88)" : "var(--t28)",
                font: "600 12.5px Inter,sans-serif", color: f.dest === v ? "var(--t7)" : "var(--t4)",
              }}>{lbl}</button>
            ))}
          </div>
          {isBrinde && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t86)", marginTop: 6 }}>Consome material e guarda a peça no estoque. Nada entra no financeiro — se vender depois, registre pelo Estoque de Produtos.</div>}
        </div>
      </Row>
      <Row>
        <div><L>Projeto</L>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            {p && (p.image
              ? <img src={fotoUrl(p.image)} alt="" title={p.name} style={{ width: 38, height: 38, objectFit: "cover", borderRadius: 8, border: "1px solid var(--t5)", flexShrink: 0, display: "block" }} />
              : <span style={{ width: 38, height: 38, borderRadius: 8, border: "1px solid var(--t5)", background: "var(--t68)", flexShrink: 0, display: "grid", placeItems: "center", color: "#4A5559" }}><ImageIcon size={16} /></span>)}
            <div style={{ flex: 1, minWidth: 0 }}>
              <Combo value={f.projectId} onChange={(v) => setF({ ...f, projectId: v, filChoices: {}, partPrinters: {} })} placeholder="Selecionar projeto…"
                options={data.projects.filter((x) => x.active !== false || x.id === f.projectId).map((x) => ({ value: x.id, label: x.name, sub: nichesText(x) || undefined }))} />
            </div>
          </div>
        </div>
        {!isStk ? (
          <div><L>Cliente{isBrinde ? " (opcional — quem recebeu)" : ""}</L>
            <div style={{ display: "flex", gap: 8 }}>
              <Combo value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} placeholder="— sem cliente —"
                options={[{ value: "", label: "— sem cliente —" }].concat(data.clients.map((c) => ({ value: c.id, label: c.name, sub: c.phone || undefined })))} />
              <Btn small kind="ghost" style={{ whiteSpace: "nowrap" }} onClick={async () => {
                const n = await askText("Nome do novo cliente:");
                if (n && n.trim()) { const c = { id: uid(), name: n.trim(), phone: "", team: "", kids: "", niches: [], notes: "", createdAt: todayISO() }; saveItem("clients", c); setF((x) => ({ ...x, clientId: c.id })); }
              }}><Plus size={13} /></Btn>
            </div>
          </div>
        ) : <div><L>Cliente</L><In disabled value="Produção interna → Estoque de Produtos" style={{ background: "var(--t100)" }} /></div>}
      </Row>
      <Row cols={3}>
        <div><L>Quantidade de peças</L><In type="number" value={f.qty} onChange={(e) => {
          const q = e.target.value;
          setF({ ...f, qty: q, cost: p ? (num(p.cost) * num(q)).toFixed(2) : f.cost });
        }} /></div>
        <div><L>Data do pedido</L><In type="date" value={f.date} onChange={set("date")} /></div>
        <div><L>Entrega prevista</L><In type="date" value={f.dueDate} onChange={set("dueDate")} /></div>
      </Row>
      {f.dest === "venda" && <div className="ch-field ord-canal"><L>Canal da venda (de onde veio o cliente)</L><ChannelPick value={f.channel || ""} onChange={(c) => setF({ ...f, channel: c })} /></div>}
      {!item && f.dest === "venda" && p && availableQty(p.id) > 0 && (() => {
        const avail = availableQty(p.id), q = Math.max(0, num(f.qty)), take = Math.min(q, avail);
        return (
          <div className="ord-stk" style={{ background: f.useStock ? "var(--t90)" : "var(--t72)", border: `1px dashed ${f.useStock ? "var(--t173)" : "var(--t31)"}`, borderRadius: 10, padding: "8px 11px", marginBottom: 12 }}>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer" }}>
              <input type="checkbox" className="ord-stk-chk" checked={!!f.useStock} onChange={(e) => setF({ ...f, useStock: e.target.checked })} style={{ marginTop: 2 }} />
              <span style={{ font: "400 12px Inter,sans-serif", color: "var(--t69)" }}>
                ✔ Você tem <b>{fmtN(avail)} un disponível em estoque</b>. <b style={{ color: "var(--t86)" }}>Usar do estoque (pronta entrega)?</b>
                {f.useStock && q > 0 && <span style={{ display: "block", marginTop: 4, color: "var(--t6)" }}>→ <b>{fmtN(take)} sai do estoque</b> e vai direto para A receber{q > take ? <> + <b>{fmtN(q - take)} vai para produção</b></> : ""}</span>}
              </span>
            </label>
          </div>
        );
      })()}
      <Row cols={3}>
        {!noSale ? <div><L>Valor cobrado (R$)</L><In type="number" value={f.price} onChange={set("price")} placeholder={p ? (num(p.cost) * (1 + num(data.settings.defaultMargin) / 100) * Math.max(1, num(f.qty))).toFixed(2) : ""} /></div> : <div><L>Valor cobrado</L><In disabled value={isBrinde ? "— (brinde / teste)" : "— (sem venda)"} style={{ background: "var(--t100)" }} /></div>}
        <div><L>Custo estimado (R$)</L><In disabled title="Calculado automaticamente a partir do projeto e do filamento escolhido" value={autoCost ? fmt(autoCost) : "—"} style={{ background: "var(--t100)", color: "var(--t243)" }} /></div>
        {isPartsProj(p) && !f.fromStock ? (
          <div><L>Impressora</L><In disabled value={`Em ${p.parts.length} partes ↓`} style={{ background: "var(--t100)", color: "var(--t243)" }} /></div>
        ) : (
        <div><L>Impressora</L>
          <Combo value={f.printerId} onChange={(v) => setF({ ...f, printerId: v })} placeholder="—"
            options={[{ value: "", label: "—" }].concat(data.printers.map((x) => ({ value: x.id, label: x.name })))} />
        </div>
        )}
      </Row>
      {isPartsProj(p) && !f.fromStock && (
        <div className="order-parts" style={{ border: "1px dashed var(--t5)", background: "var(--t68)", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
          <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Impressora de cada parte</div>
          {p.parts.map((pt) => {
            const cur = (f.partPrinters || {})[pt.id] || pt.printerId || "";
            return (
              <div key={pt.id} style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr 90px", gap: 8, alignItems: "center", marginBottom: 6 }}>
                <span style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t6)" }}>{pt.name || "Parte"}</span>
                <Combo value={cur} onChange={(v) => setF({ ...f, partPrinters: { ...(f.partPrinters || {}), [pt.id]: v } })} placeholder="—"
                  options={[{ value: "", label: "—" }].concat(data.printers.map((x) => ({ value: x.id, label: x.name })))} />
                <span style={{ font: "500 11.5px 'JetBrains Mono',monospace", color: "var(--t243)", textAlign: "right" }}>{fmtHM(num(pt.hours) * Math.max(1, num(f.qty)))}</span>
              </div>
            );
          })}
          <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t4)", borderTop: "1px solid var(--t5)", paddingTop: 6, marginTop: 2 }}>
            Já vem com a impressora do projeto — troque aqui se nesta produção uma parte for para outra máquina. Pronta em <b>{fmtHM(projWallHours(p, f.partPrinters) * Math.max(1, num(f.qty)))}</b>.
          </div>
        </div>
      )}
      <Row>
        <div><L>Status</L><Sel value={f.status} onChange={set("status")}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Sel></div>
        {!noSale ? (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, paddingBottom: 8 }}>
            <input id="paidchk" type="checkbox" checked={!!f.paid} onChange={(e) => setF({ ...f, paid: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#14A6A4" }} />
            <label htmlFor="paidchk" style={{ font: "500 13px Inter,sans-serif", color: "var(--t6)", cursor: "pointer" }}>Pagamento recebido</label>
          </div>
        ) : <div />}
      </Row>
      {!noSale && payBox(f.pay, (v) => setF({ ...f, pay: v }), f.price, item ? todayISO() : f.date)}
      {p && !f.fromStock && (() => {
        const slots = projSlots(p);
        if (!slots.length) return null;
        const escolha = f.filChoices || {};
        const pick = (k, v) => setF({ ...f, filChoices: { ...escolha, [k]: v } });
        const base = filCostPerPiece(slots, null);
        const atual = filCostPerPiece(slots, escolha);
        const dif = atual - base;
        return (
          <div style={{ border: "1px dashed var(--t5)", background: "var(--t68)", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
            <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Filamentos desta produção</div>
            {slots.map((s) => {
              const atualId = escolha[s.key] || s.filamentId;
              const fl = filMap[atualId];
              const precisa = num(s.grams) * num(f.qty);
              const falta = fl && num(fl.stockG) < precisa;
              const trocado = atualId !== s.filamentId;
              return (
                <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ font: "500 12px Inter,sans-serif", color: "var(--t243)", minWidth: 86 }}>{s.label}</span>
                  <span title={fl ? fl.color : ""} style={{ width: 14, height: 14, borderRadius: "50%", background: fl ? (fl.colorHex || "var(--t253)") : "var(--t28)", border: "1.5px solid var(--t51)", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Combo value={atualId} onChange={(v) => pick(s.key, v)} placeholder="— selecionar —"
                      options={(() => {
                        /* v4.39: cores disponiveis do projeto aparecem primeiro */
                        const disp = new Set(projColors(p).map((c) => colorKey(c.name)));
                        const isD = (x) => disp.has(colorKey(x.color));
                        return data.filaments.slice().sort((a, b) => (isD(b) ? 1 : 0) - (isD(a) ? 1 : 0))
                          .map((x) => ({ value: x.id, label: (isD(x) ? "★ " : "") + x.name, sub: (x.color || "sem cor") + (isD(x) ? " · cor disponível" : "") + " · " + fmtN(x.stockG) + "g" }));
                      })()} />
                  </div>
                  <span style={{ font: "500 11.5px 'JetBrains Mono',monospace", color: falta ? "var(--t86)" : "var(--t4)", minWidth: 74, textAlign: "right" }}>
                    {fmtN(precisa)}g{falta ? " ⚠" : ""}
                  </span>
                  {trocado && <a onClick={() => pick(s.key, s.filamentId)} title="Voltar ao filamento do projeto" style={{ color: "#14A6A4", cursor: "pointer", font: "600 11px Inter,sans-serif" }}>↺</a>}
                </div>
              );
            })}
            <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t4)", borderTop: "1px solid var(--t5)", paddingTop: 6, marginTop: 2 }}>
              {Math.abs(dif) > 0.005
                ? <span>Filamento diferente do projeto: custo por peça {dif > 0 ? "sobe" : "cai"} <b style={{ color: dif > 0 ? "var(--t86)" : "var(--t7)" }}>{fmt(Math.abs(dif))}</b> (projeto {fmt(p.cost)} → {fmt(orderUnitCost(p, escolha))}).</span>
                : <span>Usando os filamentos do projeto. ⚠ = estoque insuficiente.</span>}
            </div>
          </div>
        );
      })()}
      {p && !f.fromStock && <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t4)", marginBottom: 12 }}>
        Ao concluir: baixa de {fmtN(projFilaments(p).reduce((s, x) => s + num(x.grams), 0) * num(f.qty))}g de filamento{p.extras && p.extras.length ? `, ${p.extras.length} material(is) extra(s)` : ""}{(() => {
          const hs = orderPrinterHours(p, f).filter((x) => x.printerId && x.hours > 0);
          if (!hs.length) return "";
          const per = {}; hs.forEach((x) => { per[x.printerId] = (per[x.printerId] || 0) + x.hours * num(f.qty); });
          return ", " + Object.entries(per).map(([id, h]) => `+${fmtN(h, 1)}h na ${(data.printers.find((y) => y.id === id) || {}).name || "impressora"}`).join(", ");
        })()}{isStk ? ` e +${fmtN(f.qty)} un no estoque de produtos` : ""}{isBrinde ? ` e +${fmtN(f.qty)} un no estoque de produtos` : ""}.
      </div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.projectId} onClick={() => {
          const isNew = !item;
          /* v5.2: pedido novo usando o estoque — a parte do estoque ja nasce Concluida (A receber), o resto vai para producao */
          if (isNew && f.useStock && f.dest === "venda" && p) {
            const q = Math.max(0, num(f.qty)), take = Math.min(q, availableQty(p.id)), rest = q - take;
            if (take > 0) {
              const unitP = q > 0 ? num(f.price) / q : 0, unitC = orderUnitCost(p, f.filChoices);
              const base = { ...f, pay: payFinal(f.pay, f.paid, f.date), projectName: p.name, clientId: f.clientId, groupId: rest > 0 ? uid() : undefined };
              delete base.useStock;
              const stk = { ...base, id: uid(), qty: take, price: f.price === "" ? "" : (unitP * take).toFixed(2), cost: (unitC * take).toFixed(2), status: "Concluído", dueDate: f.dueDate || todayISO(), printerId: "", partPrinters: {}, processed: true, fromStock: true, ts: nowStamp() };
              const prod = rest > 0 ? { ...base, qty: rest, price: f.price === "" ? "" : (num(f.price) - unitP * take).toFixed(2), cost: (unitC * rest).toFixed(2), processed: false } : null;
              logAs(`Criou pedido: ${p.name} — ${fmtN(take)} do estoque${rest > 0 ? ` + ${fmtN(rest)} para produzir` : ""}`);
              setData((d) => ({ ...d, products: changeProductStock(d.products, p.id, -take), orders: [...d.orders, stk, ...(prod ? [prod] : [])] }));
              if (prod && ["Concluído", "Entregue"].includes(prod.status)) setOrderStatus(prod, prod.status);
              setModal(null); notify(`Pedido criado — ${fmtN(take)} saiu do estoque (A receber)${rest > 0 ? ` · ${fmtN(rest)} para produção` : ""}`);
              return;
            }
          }
          const rec = { ...f, useStock: undefined, cost: (autoCost ? (num(autoCost) + failCostOf(f)).toFixed(2) : "") || f.cost, price: noSale ? "" : f.price, clientId: isStk ? "" : f.clientId, paid: noSale ? false : f.paid, pay: noSale ? undefined : payFinal(f.pay, f.paid, isNew ? f.date : todayISO()), projectName: (projMap[f.projectId] || {}).name || f.projectName || "" };
          saveItem("orders", rec);
          if (["Concluído", "Entregue"].includes(rec.status) && !rec.processed) {
            setOrderStatus(rec, rec.status);
          }
          setModal(null); notify(isNew ? "Pedido criado" : "Pedido atualizado");
        }}>Salvar pedido</Btn>
      </div>
    </Modal>
  );
}

/* v4.68: impressao avulsa que esta na impressora — Terminou / Cancelar */
/* v5.5: registrar impressao da avulsa — parte por parte, igual aos projetos */
export function QuickRegModal() {
  const { cliMap, colorName, data, filMap, modal, qComplete, qDone, qKeys, qName, qPart, qPrinter, qUse, registerQuick, setModal, startQuickPart, stopQuickPart } = useApp();
  const o = data.orders.find((x) => x.id === modal.orderId);
  const [f, setF] = useState(() => {
    if (!o) return {};
    const ks = qKeys(o); const firstOpen = ks.find((k) => qDone(o, k) < num(o.qty));
    return { date: todayISO(), regs: Object.fromEntries(ks.map((k) => { const lp = Math.max(0, num(o.qty) - qDone(o, k)); return [k || "_", { on: ks.length === 1 ? true : k === firstOpen, qty: String(lp || 1), printerId: qPrinter(o, k) }]; })) };
  });
  if (!o) return null;
  const Q = num(o.qty), ks = qKeys(o), regs = f.regs || {};
  const setReg = (k, patch) => setF({ ...f, regs: { ...regs, [k || "_"]: { ...regs[k || "_"], ...patch } } });
  const chosen = ks.filter((k) => { const r = regs[k || "_"] || {}; return r.on && num(r.qty) > 0 && qDone(o, k) < Q; }).map((k) => { const r = regs[k || "_"]; return { k, qty: Math.min(Math.round(num(r.qty)), Q - qDone(o, k)), printerId: r.printerId }; });
  const sim = { ...o, qdone: { ...(o.qdone || {}) } }; chosen.forEach((r) => (sim.qdone[r.k] = qDone(o, r.k) + r.qty));
  const gramsNow = chosen.reduce((a, r) => a + Object.values(qUse({ ...o, ...(r.k ? {} : { printerId: r.printerId }) }, r.k, r.qty).fils).reduce((x, g) => x + g, 0), 0);
  const legacy = ks[0] && !o.quickParts.some((pt) => (pt.fils || []).length);
  return (
    <Modal title={`Registrar impressão — ${o.projectName} (avulsa)`} code="PRODUÇÃO" onClose={() => setModal(null)} wide>
      <div style={{ font: "500 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 10 }}>{o.projectName} × {fmtN(Q)}{o.clientId && cliMap[o.clientId] ? ` · ${cliMap[o.clientId].name}` : ""}</div>
      <L>{ks[0] ? "Qual parte saiu da impressora?" : "Quantas saíram da impressora?"}</L>
      <div className="part-regs qq-regs" style={{ border: "1px solid var(--t5)", borderRadius: 10, background: "var(--t68)", padding: "6px 12px", marginBottom: 12 }}>
        {ks.map((k) => {
          const r = regs[k || "_"] || {}; const n = qDone(o, k); const full = n >= Q;
          const fs = k ? (qPart(o, k).fils || []) : (o.quickFils || []);
          const pn = (o.printing || []).find((x) => (x.partId || "") === k);
          return (
            <div key={k || "_"} className="part-reg qq-row" data-k={k} style={{ display: "grid", gap: 10, alignItems: "center", padding: "7px 0", borderTop: "1px dashed var(--t5)", opacity: full ? .55 : 1 }}>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: full ? "default" : "pointer", minWidth: 0 }}>
                <input className="part-on" type="checkbox" disabled={full} checked={!!r.on && !full} onChange={(e) => setReg(k, { on: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#14A6A4", flexShrink: 0 }} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", font: "600 13px Inter,sans-serif", color: "var(--t6)" }}>{qName(o, k)}</span>
                  <span style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", font: "400 11px Inter,sans-serif", color: "var(--t243)" }}>
                    {fs.map((x, i) => { const fl = filMap[x.filamentId]; return <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><ColorDot hex={fl && fl.colorHex} size={10} />{colorName(fl)}</span>; })}
                  </span>
                </span>
              </label>
              <In className="part-qty" type="number" min="1" value={r.qty} onChange={(e) => setReg(k, { qty: e.target.value })} title="Quantas" />
              <select className="part-printer" value={r.printerId || ""} onChange={(e) => setReg(k, { printerId: e.target.value })} style={{ ...inputStyle, height: 36, padding: "0 8px" }}>
                <option value="">— impressora —</option>
                {data.printers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
              <span style={{ font: "600 12px 'JetBrains Mono',monospace", color: full ? "var(--t7)" : "var(--t243)", textAlign: "right" }}>{fmtN(n)}/{fmtN(Q)}{full ? " ✔" : ""}</span>
              {full ? <span /> : <button type="button" className={"prt-go" + (pn ? " on" : "")} disabled={!pn && !r.printerId} title={pn ? "Toque para desmarcar" : "Avisa o Comando que começou a imprimir (não dá baixa)"} onClick={() => (pn ? stopQuickPart(o, k) : startQuickPart(o, k, r.printerId))}>{pn ? "● IMPRIMINDO" : "▶ Comecei a imprimir"}</button>}
            </div>
          );
        })}
      </div>
      <div className="prt-hint" style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", margin: "-4px 0 12px" }}>✓ marcar = <b style={{ color: "var(--t6)" }}>saiu da impressora</b> (dá baixa) · ▶ = <b style={{ color: "var(--t6)" }}>começou agora</b> (só avisa o Comando)</div>
      <Row cols={3}><div><L>Data</L><In type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div><div /><div /></Row>
      <div className="print-preview qq-preview" style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "10px 14px", font: "400 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 12 }}>
        {!chosen.length ? (ks[0] ? "Marque a parte que você imprimiu." : "Informe quantas saíram.") : qComplete(sim)
          ? <span>✔ Tudo impresso — o pedido vai para <b>Concluído</b>{o.quickExtras && o.quickExtras.length ? " (materiais extras baixam agora)" : ""}.</span>
          : <span>Fica {ks.map((k) => `${ks[0] ? qName(o, k) + " " : ""}${fmtN(qDone(sim, k))}/${fmtN(Q)}${qDone(sim, k) >= Q ? " ✔" : ""}`).join(" · ")}</span>}
        {chosen.length > 0 && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", marginTop: 4 }}>{legacy ? "Esta avulsa é antiga (sem filamento por parte): o filamento baixa todo quando terminar." : `Baixa agora: ${fmtN(gramsNow)}g de filamento`}</div>}
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn className="qq-save" disabled={!chosen.length} onClick={() => { registerQuick(o, { date: f.date, rows: chosen }); setModal(null); }}>Registrar impressão</Btn>
      </div>
    </Modal>
  );
}

/* v5.2: lancar falha de impressao (pesada na balanca) */
export function FailModal() {
  const { addFails, data, filMap, filPerG, isPartsProj, modal, orderFilaments, partFils, projMap, projName, setModal } = useApp();
  const o = data.orders.find((x) => x.id === modal.orderId);
  const p = o ? projMap[o.projectId] : null;
  const first = p ? ((p.parts && p.parts[0] && isPartsProj(p) ? partFils(p, o, p.parts[0]) : orderFilaments(p, o))[0] || {}).filamentId : "";
  const [rows, setRows] = useState([{ id: uid(), filamentId: first || (data.filaments[0] || {}).id || "", grams: "", partId: "" }]);
  if (!o) return null;
  const setRow = (i, patch) => setRows(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const total = rows.reduce((s, r) => s + num(r.grams) * filPerG(filMap[r.filamentId]), 0);
  const ok = rows.some((r) => r.filamentId && num(r.grams) > 0);
  return (
    <Modal title={`Lançar falha — ${projName(o)}`} code="PRODUÇÃO" onClose={() => setModal(null)}>
      <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t243)", marginBottom: 12 }}>Pese na balança o que foi perdido. As gramas saem do estoque de filamento quando você <b>concluir</b> o pedido e o custo entra no pedido. A peça continua faltando.</div>
      {rows.map((r, i) => (
        <div key={r.id} className="fail-in" style={{ display: "grid", gridTemplateColumns: isPartsProj(p) ? "minmax(0,1.6fr) 90px minmax(0,1fr) 28px" : "minmax(0,1.6fr) 90px 28px", gap: 8, alignItems: "end", marginBottom: 8 }}>
          <div><L>Filamento</L><Combo value={r.filamentId} onChange={(v) => setRow(i, { filamentId: v })} placeholder="— selecionar —"
            options={data.filaments.map((x) => ({ value: x.id, label: x.name, sub: (x.color || "sem cor") + finTxt(x) + lowTxt(x, data.settings) + " · " + fmtN(x.stockG) + "g" }))} /></div>
          <div><L>Gramas</L><In type="number" className="fail-g" value={r.grams} onChange={(e) => setRow(i, { grams: e.target.value })} placeholder="0" /></div>
          {isPartsProj(p) && <div><L>Parte (opcional)</L><Sel value={r.partId} onChange={(e) => setRow(i, { partId: e.target.value })}><option value="">—</option>{p.parts.map((pt) => <option key={pt.id} value={pt.id}>{pt.name || "Parte"}</option>)}</Sel></div>}
          <button title="Tirar" onClick={() => setRows(rows.length > 1 ? rows.filter((_, k) => k !== i) : rows)} style={{ height: 38, background: "none", border: 0, color: "var(--t243)", cursor: rows.length > 1 ? "pointer" : "default", opacity: rows.length > 1 ? 1 : .3 }}><Trash2 size={14} /></button>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "6px 0 16px", font: "500 12.5px Inter,sans-serif", color: "var(--t243)" }}>
        <a className="fail-add" onClick={() => setRows([...rows, { id: uid(), filamentId: (data.filaments[0] || {}).id || "", grams: "", partId: "" }])} style={{ color: "#14A6A4", cursor: "pointer", fontWeight: 600 }}>+ outra cor</a>
        <span>custo da falha: <b style={{ color: "var(--t102)" }}>{fmt(total)}</b></span>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!ok} className="fail-save" onClick={() => { if (addFails(o, rows)) setModal(null); }}><AlertTriangle size={15} />Lançar falha</Btn>
      </div>
    </Modal>
  );
}

/* v5.9: Recebi / Aprovar orçamento — pergunta como o cliente pagou */
export function PayModal() {
  const { cliMap, data, logAs, modal, newPay, notify, payBox, payFinal, payLabel, projName, quoteTotal, setData, setModal, setQuoteStatus } = useApp();
  const approve = modal.mode === "approve";
  const q = approve ? (data.quotes || []).find((x) => x.id === modal.quoteId) : null;
  const os = approve ? [] : (modal.ids || []).map((id) => data.orders.find((x) => x.id === id)).filter(Boolean);
  const first = os[0];
  const [pay, setPay] = useState(() => (first && first.pay && first.pay.m ? newPay(first.pay.m, first.pay.n) : approve ? null : { m: "pix" }));
  if (approve ? !q : !os.length) return <Modal title="Pagamento" onClose={() => setModal(null)}><div style={{ color: "var(--t243)" }}>Nada para registrar.</div></Modal>;
  const cli = cliMap[approve ? q.clientId : first.clientId];
  const total = approve ? quoteTotal(q) : os.reduce((s, o) => s + num(o.price), 0);
  const ok = approve || (pay && pay.m);
  const confirm = () => {
    const today = todayISO();
    const fin = pay && pay.m ? payFinal(pay, true, today) : null;
    if (approve) { setQuoteStatus(q, "Aprovado", fin); setModal(null); if (fin && fin.m === "cartao") notify(`Orçamento aprovado · cartão ${fin.n}x — cai na conta em ${fmtDate(addDays(today, fin.days)).slice(0, 5)}`); return; }
    const ids = new Set(os.map((o) => o.id));
    logAs(`Recebeu pagamento (${payLabel(fin)}): ${os.length === 1 ? `${projName(first)} × ${fmtN(first.qty)}` : `${os.length} vendas`} · ${fmt(total)}${cli ? ` · ${cli.name}` : ""}`);
    setData((d) => ({ ...d, orders: d.orders.map((o) => (ids.has(o.id) ? { ...o, paid: true, pay: fin } : o)) }));
    setModal(null);
    notify(fin.m === "cartao" ? `Cartão ${fin.n}x registrado — ${fmt(os.reduce((s, o) => s + num(o.price) - Math.round(num(o.price) * num(fin.rate)) / 100, 0))} cai na conta em ${fmtDate(addDays(today, fin.days)).slice(0, 5)}` : `Recebimento de ${fmt(total)} confirmado ✓`);
  };
  return (
    <Modal title={approve ? `Aprovar orçamento ${q.code || ""}` : `Recebimento${cli ? " — " + cli.name : ""}`} code={approve ? "ORÇAMENTOS" : "FINANCEIRO"} onClose={() => setModal(null)}>
      <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t243)", marginBottom: 12 }}>
        {approve ? <React.Fragment>Aprovar e criar os pedidos ({fmt(total)})? Se o cliente <b>já pagou</b>, escolha como. Se ainda não pagou, deixe sem escolher — você registra depois no <b>Recebi</b>.</React.Fragment>
          : <React.Fragment>Como {cli ? cli.name.split(" ")[0] : "o cliente"} pagou? · {os.length === 1 ? `${projName(first)} × ${fmtN(first.qty)}` : `${os.length} vendas`} · <b>{fmt(total)}</b></React.Fragment>}
      </div>
      {payBox(pay, setPay, total, todayISO())}
      {pay && pay.m && pay.m !== "cartao" && !approve && <div className="pay-hint" style={{ marginTop: -6, marginBottom: 12 }}>PIX ou dinheiro = recebido hoje, como já era.</div>}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn className="pay-ok" disabled={!ok} kind="orange" onClick={confirm}><CheckCircle2 size={15} />{approve ? (pay && pay.m ? "Aprovar · já pagou" : "Aprovar") : "Confirmar"}</Btn>
      </div>
    </Modal>
  );
}

export function QuickDoneModal() {
  const { data, finishQuick, fmtDur, modal, printingJob, setModal } = useApp();
  const o = data.orders.find((x) => x.id === modal.orderId);
  const pj = o ? printingJob(modal.printerId) : null;
  if (!o || !pj || pj.o.id !== o.id) return <Modal title="Impressão avulsa" onClose={() => setModal(null)}><div style={{ color: "var(--t243)" }}>Esta impressão não está mais na impressora.</div></Modal>;
  const pr = data.printers.find((x) => x.id === modal.printerId);
  return (
    <Modal title={`Impressão avulsa — ${o.projectName || "—"}`} code="PRODUÇÃO" onClose={() => setModal(null)}>
      <div style={{ font: "500 13px Inter,sans-serif", color: "var(--t54)" }}>
        {pr ? pr.name : "Impressora"}{pj.pt ? ` · ${pj.pt.name}` : ""}{pj.fils.map((fl) => <span key={fl.id}> · <span style={{ color: fl.colorHex || "var(--t18)" }}>●</span> {fl.name}</span>)} · começou {new Date(pj.x.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · ~{fmtDur(pj.hours * 60)}
      </div>
      <div style={{ height: 6, borderRadius: 4, background: "var(--t49)", margin: "14px 0 8px" }}><div style={{ width: pj.pct * 100 + "%", height: "100%", borderRadius: 4, background: "#3FD1CE" }} /></div>
      <div style={{ font: "500 12.5px Inter,sans-serif", color: "var(--t54)", marginBottom: 16 }}>{fmtN(pj.pct * 100, 0)}% · {pj.left > 0 ? `faltam ~${fmtDur(pj.left)}` : "já passou do tempo previsto"} · {o.quickQ ? "Terminou registra o que está nesta impressora e baixa o material." : "o material já foi baixado quando você lançou."}</div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <Btn kind="ghost" className="qd-cancel" onClick={async () => { if (await askConfirm(`Cancelar a impressão de ${o.projectName}?\n\nA impressora fica livre e o material já baixado conta como perda.`, { ok: "Cancelar impressão" })) finishQuick(o, modal.printerId, true); }}>Cancelar impressão</Btn>
        <Btn className="qd-done" onClick={() => finishQuick(o, modal.printerId, false)}><CheckCircle2 size={15} />Terminou</Btn>
      </div>
    </Modal>
  );
}

/* Impressao avulsa: peca unica, sem cadastrar projeto. So consome material. */
export function QuickPrintModal() {
  const { cliMap, data, filMap, logAs, nextQuoteCode, notify, payBox, payFinal, setData, setModal, storePix } = useApp();
  const [f, setF] = useState({
    date: todayISO(), name: "", qty: 1,
    printerId: data.printers[0] ? data.printers[0].id : "",
    fils: [{ id: uid(), filamentId: data.filaments[0] ? data.filaments[0].id : "", grams: "" }],
    hours: "", extras: [], price: "", paid: false, clientId: "", note: "",
    print: "unica", parts: [newPart(data.printers, data.filaments, 1)],
    now: false, startAt: new Date().toTimeString().slice(0, 5),
  });
  const [gc, setGc] = useState(null); /* v5.27: janela "Ler G-code" ({ part: -1 } = peca unica) */
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const s = data.settings;
  const pr = data.printers.find((x) => x.id === f.printerId);
  const q = Math.max(1, num(f.qty));
  const emPartes = f.print === "partes";
  const toggleBtn = (on) => ({ flex: 1, padding: "8px 0", borderRadius: 9, cursor: "pointer", border: on ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: on ? "var(--t88)" : "var(--t28)", font: "600 12.5px Inter,sans-serif", color: on ? "var(--t7)" : "var(--t4)" });

  /* varios filamentos: cada linha tem seu filamento e suas gramas por peca.
     Em partes: as linhas sao todas as cores de todas as partes. */
  const linhas = emPartes ? f.parts.flatMap((pt) => pt.fils || []) : (f.fils || []);
  const setFil = (i, patch) => setF({ ...f, fils: linhas.map((x, j) => j === i ? { ...x, ...patch } : x) });
  const addFil = () => setF({ ...f, fils: [...linhas, { id: uid(), filamentId: "", grams: "" }] });
  const delFil = (i) => setF({ ...f, fils: linhas.filter((_, j) => j !== i) });
  const gramasTotais = linhas.reduce((sm, l) => sm + num(l.grams), 0);
  /* soma de gramas por filamento (um mesmo filamento pode aparecer em duas linhas) */
  const usoPorFil = linhas.reduce((m, l) => { if (l.filamentId && num(l.grams) > 0) m[l.filamentId] = (m[l.filamentId] || 0) + num(l.grams) * q; return m; }, {});
  const faltando = Object.entries(usoPorFil).filter(([id, g]) => filMap[id] && g > num(filMap[id].stockG));

  const filCost = linhas.reduce((sm, l) => {
    const fl = filMap[l.filamentId];
    return sm + (fl ? num(l.grams) * q * (num(fl.price) / Math.max(1, num(fl.qtyG))) : 0);
  }, 0);
  const horasPeca = emPartes ? partsHours(f.parts) : num(f.hours);
  const maq = emPartes ? partsMachineCost(f.parts, data.printers, s.kwhPrice) : null;
  const energyCost = emPartes ? maq.energy * q : (pr ? num(pr.watts) : 0) / 1000 * num(f.hours) * q * num(s.kwhPrice);
  const deprPerH = pr && num(pr.lifeH) > 0 ? num(pr.price) / num(pr.lifeH) : 0;
  const deprCost = emPartes ? maq.depr * q : deprPerH * num(f.hours) * q;
  const extrasCost = (f.extras || []).reduce((sum, ex) => {
    const m = data.materials.find((mm) => mm.id === ex.materialId);
    return sum + (m ? num(ex.qty) * q * (num(m.cost) / Math.max(1, num(m.qty))) : 0);
  }, 0);
  const custoTotal = filCost + energyCost + deprCost + extrasCost;
  const receita = num(f.price);

  const linha = (label, val, hint) => (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", font: "400 12.5px Inter,sans-serif", color: "var(--t243)" }}>
      <span>{label}{hint && <span style={{ color: "var(--t4)", fontSize: 11 }}> · {hint}</span>}</span>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--t6)" }}>{fmt(val)}</span>
    </div>
  );

  const salvar = async (withQuote) => {
    if (withQuote === true && (!(receita > 0) || !f.clientId)) { notify("Para gerar o orçamento informe o valor da venda e o cliente."); return; }
    if (!f.name.trim()) { notify("Dê um nome para a impressão."); return; }
    if (!(gramasTotais > 0)) { notify("Informe os gramas de pelo menos um filamento."); return; }
    if (!(horasPeca > 0)) { notify("Informe o tempo para entrar na fila da impressora."); return; }
    if (!emPartes && !f.printerId) { notify("Escolha a impressora."); return; }
    const cli = cliMap[f.clientId];
    const resumoFil = linhas.filter((l) => l.filamentId && num(l.grams) > 0)
      .map((l) => `${filMap[l.filamentId] ? filMap[l.filamentId].name : "—"}: ${fmtN(num(l.grams) * q)}g`).join("\n");
    const txt = `MANDAR IMPRESSÃO AVULSA PARA A PRODUÇÃO\n\n${f.name.trim()} · ${fmtN(q)} un\n`
      + `${resumoFil}\nTotal: ${fmtN(gramasTotais * q)}g · ${fmtN(horasPeca * q, 1)}h${emPartes ? ` de máquina (${f.parts.length} partes)` : ""}\n\n`
      + `Custo total: ${fmt(custoTotal)}\n`
      + (receita > 0 ? `Venda: ${fmt(receita)}${cli ? ` · ${cli.name}` : ""}\nLucro: ${fmt(receita - custoTotal)}\n` : `Sem venda registrada.\n`)
      + `\nVai para Pendências → Produção e para a fila da impressora. O material de cada parte é baixado quando você registrar a impressão.`
      + (withQuote === true ? `\n\nTambém salva o ORÇAMENTO (Aprovado) em Orçamentos e abre o PDF para enviar ao cliente.` : "") + ` Confirmar?`;
    if (!await askConfirm(txt)) return;
    /* v5.6: orcamento junto (salvo como Aprovado, ligado ao pedido) */
    const quote = withQuote === true ? {
      id: uid(), code: nextQuoteCode(f.date), date: f.date || todayISO(), clientId: f.clientId,
      validUntil: addDays(f.date || todayISO(), num(data.settings.quoteValidityDays) || 7),
      items: [{ id: uid(), projectId: "", desc: f.name.trim(), qty: q, unitPrice: (receita / q).toFixed(2), quickFils: linhas.filter((l) => l.filamentId && num(l.grams) > 0).map((l) => ({ filamentId: l.filamentId })) }],
      discount: 0, notes: f.note || "", deadline: f.dueDate || "", status: "Aprovado", pix: f.pixPdf !== false && pixReady(storePix()), quick: true,
      events: [{ d: todayISO(), t: "approved" }],
    } : null;
    logAs(`Impressão avulsa para a produção: ${f.name.trim()}${quote ? ` + orçamento ${quote.code}` : ""}`);
    setData((d) => ({ ...d, ...(quote ? { quotes: [...(d.quotes || []), quote] } : {}), orders: [...d.orders, {
      id: uid(), projectId: "", projectName: f.name.trim(), clientId: f.clientId || "", qty: q,
      date: f.date, dueDate: f.dueDate || "", price: receita > 0 ? receita.toFixed(2) : "", cost: custoTotal.toFixed(2),
      status: "Aprovado", quickHours: horasPeca * q, printerId: emPartes ? "" : f.printerId, paid: receita > 0 ? !!f.paid : false, pay: receita > 0 ? payFinal(f.pay, !!f.paid, f.date) : undefined,
      processed: false, fromStock: true, dest: receita > 0 ? "venda" : "avulso",
      note: f.note, quick: true, quickQ: true,
      ...(emPartes ? { quickParts: f.parts.map((pt) => ({ name: pt.name, printerId: pt.printerId, hours: num(pt.hours) * q, fils: (pt.fils || []).filter((l) => l.filamentId && num(l.grams) > 0).map((l) => ({ filamentId: l.filamentId, grams: num(l.grams) * q })) })) } : {}),
      quickFils: linhas.filter((l) => l.filamentId && num(l.grams) > 0).map((l) => ({ filamentId: l.filamentId, grams: num(l.grams) * q })),
      quickExtras: (f.extras || []).filter((ex) => ex.materialId && num(ex.qty) > 0).map((ex) => ({ materialId: ex.materialId, qty: num(ex.qty) * q })),
      ...(quote ? { quoteCode: quote.code, ...(quote.channel ? { channel: quote.channel } : {}) } : {}),
      ts: nowStamp(),
    }] }));
    if (quote) { setModal({ type: "printQuote", quote }); notify(`Impressão avulsa na produção + orçamento ${quote.code} salvo`); return; }
    setModal(null);
    notify(`Impressão avulsa na produção: ${f.name.trim()} — material baixa quando terminar`);
  };

  return (
    <Modal title="Impressão avulsa (sem projeto)" onClose={() => setModal(null)} wide>
      <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t4)", marginBottom: 14 }}>
        Para peças que você imprime uma vez só e não vale cadastrar como projeto (ou cliente sem orçamento). Entra na produção; o valor de venda é opcional.
      </div>
      <Row cols={3}>
        <div><L>O que vai imprimir</L><In value={f.name} onChange={set("name")} placeholder="ex: suporte sob medida" /></div>
        <div><L>Quantidade</L><In type="number" min="1" value={f.qty} onChange={set("qty")} /></div>
        <div><L>Data</L><In type="date" value={f.date} onChange={set("date")} /></div>
      </Row>
      <div className="qp-prod" style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap", marginBottom: 12 }}>
        <div style={{ width: 170 }}><L>Entregar até (opcional)</L><In type="date" value={f.dueDate || ""} onChange={set("dueDate")} /></div>
        <div style={{ flex: 1, minWidth: 220, font: "400 12px Inter,sans-serif", color: "var(--t53)", paddingBottom: 10 }}>⏳ Vai para <b>Pendências → Produção</b> e para a fila da impressora. Lá você usa <b>Registrar impressão</b> (parte por parte, como nos projetos) — o material de cada parte é baixado quando você registra.</div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={() => setF({ ...f, print: "unica" })} style={toggleBtn(!emPartes)}>Peça única</button>
        <button onClick={() => setF({ ...f, print: "partes" })} style={toggleBtn(emPartes)}>Em partes (cada parte na sua impressora)</button>
      </div>
      <div className="gc-calc">
        <span>Tem o G-code? O Gestor lê o arquivo e preenche {emPartes ? "cada parte (botão em cada uma)" : "filamentos, tempo e impressora"} sozinho.</span>
        {!emPartes && <button type="button" className="gc-btn" onClick={() => setGc({ part: -1 })}>📄 Ler G-code do fatiador</button>}
      </div>
      {emPartes ? (
        <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: "12px 14px", marginBottom: 12, background: "var(--t68)" }}>
          <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Partes (valores por peça)</div>
          <PartsEditor parts={f.parts} onChange={(parts) => setF({ ...f, parts })} printers={data.printers} filaments={data.filaments} unitLabel="por peça" onGcode={(i) => setGc({ part: i })} />
        </div>
      ) : (
      <React.Fragment>
      <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: "12px 14px", marginBottom: 12, background: "var(--t68)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <span style={{ flex: 1, font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em" }}>
            Filamentos usados{gramasTotais > 0 ? ` · ${fmtN(gramasTotais)}g por peça` : ""}
          </span>
          <Btn small kind="ghost" onClick={addFil}><Plus size={13} />Adicionar filamento</Btn>
        </div>
        {linhas.length === 0 && <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t4)", padding: "4px 0 8px" }}>Nenhum filamento — clique em "Adicionar filamento".</div>}
        {linhas.map((l, i) => {
          const fl = filMap[l.filamentId];
          const usa = num(l.grams) * q;
          const estouro = fl && (usoPorFil[l.filamentId] || 0) > num(fl.stockG);
          return (
            <div key={l.id || i} style={{ display: "grid", gridTemplateColumns: "1fr 150px 34px", gap: 8, alignItems: "end", marginBottom: 8 }}>
              <div>
                {i === 0 && <L>Filamento</L>}
                <Combo value={l.filamentId} onChange={(v) => setFil(i, { filamentId: v })} placeholder="Selecionar…"
                  options={data.filaments.map((x) => ({ value: x.id, label: x.name, sub: (x.color || "sem cor") + finTxt(x) + lowTxt(x, data.settings) + " · " + fmtN(x.stockG) + "g" }))} />
              </div>
              <div>
                {i === 0 && <L>Gramas por peça</L>}
                <In type="number" value={l.grams} onChange={(e) => setFil(i, { grams: e.target.value })} placeholder="ex: 45"
                  style={estouro ? { borderColor: "var(--t275)" } : undefined} />
                {fl && usa > 0 && <div style={{ font: "400 11px Inter,sans-serif", color: estouro ? "var(--t251)" : "var(--t4)", marginTop: 3 }}>usa {fmtN(usa)}g · tem {fmtN(fl.stockG)}g</div>}
              </div>
              <Btn small kind="danger" title="Remover este filamento" style={{ justifyContent: "center" }} onClick={() => delFil(i)}><Trash2 size={13} /></Btn>
            </div>
          );
        })}
      </div>
      <Row cols={2}>
        <div><L>Tempo por peça</L><HMIn value={f.hours} onChange={(v) => setF({ ...f, hours: v })} cls="qp-hours" /></div>
        <div />
      </Row>
      <Row cols={2}>
        <div><L>Impressora</L>
          <Combo value={f.printerId} onChange={(v) => setF({ ...f, printerId: v })} placeholder="—"
            options={[{ value: "", label: "—" }].concat(data.printers.map((x) => ({ value: x.id, label: x.name })))} />
        </div>
        <div />
      </Row>
      </React.Fragment>
      )}
      <Row cols={1}>
        <div><L>Observação</L><In value={f.note} onChange={set("note")} placeholder="ex: peça para o vizinho, medida especial" /></div>
      </Row>
      <ExtrasEditor extras={f.extras || []} onChange={(ex) => setF({ ...f, extras: ex })} materials={data.materials} />
      <div style={{ border: "1px dashed var(--t5)", background: "var(--t68)", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
        <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Vendeu esta peça? (opcional)</div>
        <Row cols={3}>
          <div><L>Valor da venda (R$)</L><In type="number" step="0.01" value={f.price} onChange={set("price")} placeholder="deixe vazio se não vendeu" /></div>
          <div><L>Cliente</L>
            <Combo value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} placeholder="— sem cliente —"
              options={[{ value: "", label: "— sem cliente —" }].concat(data.clients.map((c) => ({ value: c.id, label: c.name })))} />
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, paddingBottom: 8 }}>
            <input id="qpaid" type="checkbox" disabled={!(receita > 0)} checked={!!f.paid} onChange={(e) => setF({ ...f, paid: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#14A6A4" }} />
            <label htmlFor="qpaid" style={{ font: "500 13px Inter,sans-serif", color: receita > 0 ? "var(--t6)" : "var(--t4)", cursor: "pointer" }}>Pagamento recebido</label>
          </div>
        </Row>
        {receita > 0 && payBox(f.pay, (v) => setF({ ...f, pay: v }), receita, f.date)}
      </div>
      {faltando.length > 0 && (
        <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t86)", background: "var(--t238)", borderRadius: 9, padding: "8px 12px", marginBottom: 12 }}>
          ⚠ Estoque insuficiente: {faltando.map(([id, g]) => `${filMap[id].name} tem ${fmtN(filMap[id].stockG)}g e a impressão usa ${fmtN(g)}g`).join(" · ")}
        </div>
      )}
      <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: "12px 14px", marginBottom: 14, background: "var(--t68)" }}>
        <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 }}>Custo da impressão</div>
        {linha("Filamento", filCost, Object.keys(usoPorFil).length > 1 ? `${Object.keys(usoPorFil).length} filamentos · ${fmtN(gramasTotais * q)}g` : (gramasTotais > 0 ? `${fmtN(gramasTotais * q)}g` : ""))}
        {linha("Energia", energyCost, emPartes ? `${f.parts.length} partes · ${fmtHM(horasPeca * q)} de máquina` : (pr ? `${num(pr.watts)}W` : ""))}
        {linha("Depreciação", deprCost, emPartes ? "pela impressora de cada parte" : (deprPerH > 0 ? `${fmt(deprPerH)}/h` : ""))}
        {extrasCost > 0 && linha("Materiais extras", extrasCost)}
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--t5)", marginTop: 8, paddingTop: 8 }}>
          <span style={{ font: "700 13.5px 'Space Grotesk',sans-serif", color: "var(--t6)" }}>Custo total</span>
          <span style={{ font: "700 16px 'JetBrains Mono',monospace", color: "var(--t6)" }}>{fmt(custoTotal)}</span>
        </div>
        {receita > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
            <span style={{ font: "700 13.5px 'Space Grotesk',sans-serif", color: "var(--t6)" }}>Lucro da venda</span>
            <span style={{ font: "700 16px 'JetBrains Mono',monospace", color: receita - custoTotal >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(receita - custoTotal)}</span>
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        {pixReady(storePix()) && <label className="qp-pix" style={{ display: "flex", gap: 7, alignItems: "center", font: "500 12.5px Inter,sans-serif", color: "var(--t53)", marginRight: "auto", cursor: "pointer" }}><input type="checkbox" checked={f.pixPdf !== false} onChange={(e) => setF({ ...f, pixPdf: e.target.checked })} />PIX no PDF</label>}
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn kind="ghost" className="qp-save" onClick={() => salvar(false)} disabled={!f.name.trim() || !(gramasTotais > 0)}>Mandar para a produção</Btn>
        <Btn className="qp-quote" onClick={() => salvar(true)} disabled={!f.name.trim() || !(gramasTotais > 0) || !(receita > 0) || !f.clientId} title={!(receita > 0) || !f.clientId ? "Informe o valor da venda e o cliente" : "Manda para a produção, salva o orçamento (Aprovado) e abre o PDF"}><FileTextIc size={15} />Produção + orçamento em PDF</Btn>
      </div>
      {(!(receita > 0) || !f.clientId) && <div className="qp-quote-hint" style={{ textAlign: "right", font: "400 11.5px Inter,sans-serif", color: "var(--t53)", marginTop: 6 }}>Para gerar o orçamento em PDF informe o valor da venda e o cliente.</div>}
      {gc && <GcodeModal filaments={data.filaments} printers={data.printers} parte={gc.part >= 0 ? ((f.parts[gc.part] || {}).name || "Parte") : ""} mostrarImpressora rotulo="Usar na impressão avulsa"
        onClose={() => setGc(null)}
        onApply={({ fils: gf, hours, printerId }) => {
          /* aqui tudo e "por peca", igual a janela do G-code devolve */
          const fs = gf.slice().sort((a, b) => b.grams - a.grams).map((y) => ({ id: uid(), filamentId: y.filamentId, grams: String(y.grams) }));
          if (gc.part >= 0) {
            setF((x) => ({ ...x, parts: x.parts.map((pt, j) => j !== gc.part ? pt : { ...pt, fils: fs.length ? fs : pt.fils, hours: hours || pt.hours, printerId: printerId || pt.printerId }) }));
          } else {
            setF((x) => ({ ...x, fils: fs.length ? fs : x.fils, hours: hours || x.hours, printerId: printerId || x.printerId }));
          }
          setGc(null);
          notify(gc.part >= 0 ? "G-code lido: cores, gramas e tempo da parte preenchidos." : "G-code lido: filamentos, gramas e tempo preenchidos.");
        }} />}
    </Modal>
  );
}

export function CalibrationModal() {
  const { data, notify, setData, setModal } = useApp();
  const [f, setF] = useState({
    date: todayISO(),
    printerId: data.printers[0] ? data.printers[0].id : "",
    filamentId: data.filaments[0] ? data.filaments[0].id : "",
    grams: "",
    hours: "",
    note: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const pr = data.printers.find((x) => x.id === f.printerId);
  const fil = data.filaments.find((x) => x.id === f.filamentId);
  const s = data.settings;

  const kgPrice = fil ? (num(fil.price) / Math.max(1, num(fil.qtyG))) * 1000 : 0;
  const filCost = num(f.grams) * (kgPrice / 1000);
  const energyCost = (pr ? num(pr.watts) : 0) / 1000 * num(f.hours) * num(s.kwhPrice);
  const deprPerH = pr && num(pr.lifeH) > 0 ? num(pr.price) / num(pr.lifeH) : 0;
  const deprCost = deprPerH * num(f.hours);
  const total = filCost + energyCost + deprCost;
  const semEstoque = fil && num(f.grams) > num(fil.stockG);

  const row = (label, val, hint) => (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", font: "400 13px Inter,sans-serif", color: "var(--t243)" }}>
      <span>{label}{hint && <span style={{ color: "var(--t4)", fontSize: 11.5 }}> · {hint}</span>}</span>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--t6)" }}>{fmt(val)}</span>
    </div>
  );

  const confirmar = async () => {
    if (!(total > 0)) { notify("Informe ao menos as horas ou os gramas usados."); return; }
    const txt = `CONFIRMAR LANÇAMENTO DE CALIBRAÇÃO\n\n`
      + `Impressora: ${pr ? pr.name : "—"}\n`
      + `Filamento: ${fil ? fil.name : "—"}\n`
      + `Gasto: ${fmtN(f.grams)}g · ${fmtN(f.hours, 1)}h\n\n`
      + `Filamento: ${fmt(filCost)}\nEnergia: ${fmt(energyCost)}\nDepreciação: ${fmt(deprCost)}\n`
      + `─────────────\nTOTAL (despesa): ${fmt(total)}\n\n`
      + `Isso será lançado como despesa em "Calibração" e o filamento será baixado do estoque.\n\nConfirmar?`;
    if (!await askConfirm(txt)) return;
    setData((d) => ({
      ...d,
      filaments: d.filaments.map((x) => x.id === f.filamentId ? mexeEstoque(x, "stockG", num(f.grams)) : x),
      printers: d.printers.map((x) => x.id === f.printerId ? { ...x, hoursUsed: num(x.hoursUsed) + num(f.hours) } : x),
      cashflow: [...(d.cashflow || []), {
        id: uid(), date: f.date, kind: "out", value: total.toFixed(2), cat: "Calibração",
        desc: `Calibração${pr ? ` · ${pr.name}` : ""}${fil ? ` · ${fil.name}` : ""} · ${fmtN(f.grams)}g · ${fmtN(f.hours, 1)}h${f.note ? ` — ${f.note}` : ""}`,
        ts: nowStamp(),
      }],
    }));
    setModal(null);
    notify(`Calibração lançada: despesa de ${fmt(total)} · -${fmtN(f.grams)}g de filamento`);
  };

  return (
    <Modal title="Lançar calibração" onClose={() => setModal(null)}>
      <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t4)", marginBottom: 14 }}>
        Registre o que foi gasto ajustando a impressora (temperatura, fluxo, primeira camada). Entra como despesa, sem gerar peça.
      </div>
      <Row cols={2}>
        <div><L>Data</L><In type="date" value={f.date} onChange={set("date")} /></div>
        <div><L>Impressora {pr ? `· ${num(pr.watts)}W` : ""}</L>
          <Combo value={f.printerId} onChange={(v) => setF({ ...f, printerId: v })} placeholder="—"
            options={[{ value: "", label: "—" }].concat(data.printers.map((x) => ({ value: x.id, label: x.name })))} />
        </div>
      </Row>
      <Row cols={1}>
        <div><L>Filamento usado</L>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", background: fil ? (fil.colorHex || "var(--t253)") : "var(--t28)", border: "1.5px solid var(--t51)", flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <Combo value={f.filamentId} onChange={(v) => setF({ ...f, filamentId: v })} placeholder="Selecionar filamento…"
                options={data.filaments.map((x) => ({ value: x.id, label: x.name, sub: x.type + ", " + (x.color || "sem cor") + finTxt(x) + lowTxt(x, data.settings) + " · " + fmtN(x.stockG) + "g em estoque" }))} />
            </div>
          </div>
        </div>
      </Row>
      <Row cols={2}>
        <div><L>Filamento gasto (g)</L><In type="number" value={f.grams} onChange={set("grams")} placeholder="ex: 45" /></div>
        <div><L>Tempo de impressora</L><HMIn value={f.hours} onChange={(v) => setF({ ...f, hours: v })} cls="cal-hours" /></div>
      </Row>
      <Row cols={1}>
        <div><L>Observação (opcional)</L><In value={f.note} onChange={set("note")} placeholder="ex: calibração de fluxo do PETG preto" /></div>
      </Row>
      {semEstoque && (
        <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t86)", background: "var(--t238)", borderRadius: 9, padding: "8px 12px", marginBottom: 12 }}>
          ⚠ Estoque insuficiente: {fil.name} tem {fmtN(fil.stockG)}g e você informou {fmtN(f.grams)}g.
        </div>
      )}
      <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: "12px 14px", marginBottom: 14, background: "var(--t68)" }}>
        <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 }}>Custo da calibração</div>
        {row("Filamento", filCost, fil ? `${fmt(kgPrice)}/kg` : "")}
        {row("Energia", energyCost, pr ? `${num(pr.watts)}W × ${fmt(s.kwhPrice)}/kWh` : "")}
        {row("Depreciação da impressora", deprCost, deprPerH > 0 ? `${fmt(deprPerH)}/h` : "")}
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--t5)", marginTop: 8, paddingTop: 8 }}>
          <span style={{ font: "700 13.5px 'Space Grotesk',sans-serif", color: "var(--t6)" }}>Total a lançar como despesa</span>
          <span style={{ font: "700 16px 'JetBrains Mono',monospace", color: "var(--t251)" }}>−{fmt(total)}</span>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn onClick={confirmar} disabled={!(total > 0)}>Lançar calibração</Btn>
      </div>
    </Modal>
  );
}

export function PrintModal({ orderId }) {
  const { cliMap, colorName, data, filMap, fmtDur, isPartsProj, isPrintingNow, itemColorsLine, orderFilaments, partFils, partPrinted, partPrinterOf, piecesPrinted, printedOf, projMap, projName, registerPrint, setModal, startPrinting, stopPrinting } = useApp();
  const o = data.orders.find((x) => x.id === orderId);
  const p = o && projMap[o.projectId];
  const total = o ? num(o.qty) : 0, done = printedOf(o), left = Math.max(0, total - done);
  const last = o && (o.prints || []).length ? o.prints[o.prints.length - 1] : null;
  const [f, setF] = useState(() => {
    const base = { qty: String(last ? Math.min(num(last.qty), left || num(last.qty)) : left), printerId: (last && last.printerId) || (o && o.printerId) || (data.printers[0] ? data.printers[0].id : ""), date: todayISO(), extraDest: "estoque" };
    if (!o || !p || !isPartsProj(p)) return base;
    /* em partes: ja marca a 1a parte que ainda falta, com o que falta dela */
    const firstOpen = p.parts.find((pt) => partPrinted(o, pt.id) < num(o.qty));
    return { ...base, regs: Object.fromEntries(p.parts.map((pt) => { const lp = Math.max(0, num(o.qty) - partPrinted(o, pt.id)); return [pt.id, { on: firstOpen ? firstOpen.id === pt.id : false, qty: String(lp || 1), printerId: partPrinterOf(o, pt) }]; })) };
  });
  if (!o || !p) return null;
  const q = Math.max(0, Math.round(num(f.qty)));
  const after = done + q, extra = Math.max(0, after - total);
  const parts = isPartsProj(p);
  if (parts) {
    const regs = f.regs || {};
    const setReg = (pid, patch) => setF({ ...f, regs: { ...regs, [pid]: { ...regs[pid], ...patch } } });
    const chosen = p.parts.filter((pt) => regs[pt.id] && regs[pt.id].on && num(regs[pt.id].qty) > 0).map((pt) => ({ partId: pt.id, qty: Math.round(num(regs[pt.id].qty)), printerId: regs[pt.id].printerId }));
    const sim = { ...o, prints: [...(o.prints || []), ...chosen.map((r) => ({ partId: r.partId, qty: r.qty }))] };
    const piecesAfter = piecesPrinted(sim, p), extraP = Math.max(0, piecesAfter - total);
    const gramsNow = chosen.reduce((s, r) => s + partFils(p, o, p.parts.find((x) => x.id === r.partId)).reduce((a, x) => a + x.grams, 0) * r.qty, 0);
    const hoursBy = {};
    chosen.forEach((r) => { const pt = p.parts.find((x) => x.id === r.partId); const nm = (data.printers.find((x) => x.id === r.printerId) || {}).name || "sem impressora"; hoursBy[nm] = (hoursBy[nm] || 0) + num(pt.hours) * r.qty; });
    return (
      <Modal title={`Registrar impressão — ${p.name}`} onClose={() => setModal(null)} wide>
        <div style={{ marginBottom: 12 }}>
          <div style={{ font: "500 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 6 }}>{projName(o)} × {fmtN(total)}{o.clientId && cliMap[o.clientId] ? ` · ${cliMap[o.clientId].name}` : ""}</div>
          <div style={{ marginTop: 8 }}><ProductionProgress o={o} /></div>
        </div>
        <L>Qual parte saiu da impressora?</L>
        <div className="part-regs" style={{ border: "1px solid var(--t5)", borderRadius: 10, background: "var(--t68)", padding: "6px 12px", marginBottom: 12 }}>
          {p.parts.map((pt) => {
            const r = regs[pt.id] || {}; const n = partPrinted(o, pt.id);
            const fs = partFils(p, o, pt);
            return (
              <div key={pt.id} className="part-reg" data-part={pt.id} style={{ display: "grid", gap: 10, alignItems: "center", padding: "7px 0", borderTop: "1px dashed var(--t5)" }}>
                <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", minWidth: 0 }}>
                  <input className="part-on" type="checkbox" checked={!!r.on} onChange={(e) => setReg(pt.id, { on: e.target.checked })} style={{ width: 16, height: 16, accentColor: "#14A6A4", flexShrink: 0 }} />
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", font: "600 13px Inter,sans-serif", color: "var(--t6)" }}>{pt.name || "Parte"}</span>
                    <span style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", font: "400 11px Inter,sans-serif", color: "var(--t243)" }}>
                      {fs.map((x, i) => { const fl = filMap[x.filamentId]; return <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><ColorDot hex={fl && fl.colorHex} size={10} />{colorName(fl)}</span>; })}
                    </span>
                  </span>
                </label>
                <In className="part-qty" type="number" min="1" value={r.qty} onChange={(e) => setReg(pt.id, { qty: e.target.value })} title="Quantas desta parte" />
                <select className="part-printer" value={r.printerId || ""} onChange={(e) => setReg(pt.id, { printerId: e.target.value })} style={{ ...inputStyle, height: 36, padding: "0 8px" }}>
                  <option value="">— impressora —</option>
                  {data.printers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                <span style={{ font: "600 12px 'JetBrains Mono',monospace", color: n >= total ? "var(--t7)" : "var(--t243)", textAlign: "right" }}>{fmtN(n)}/{fmtN(total)}{n >= total ? " ✔" : ""}</span>
                {(() => { const pn = isPrintingNow(o, pt.id); const mins = pn ? (Date.now() - new Date(pn.at).getTime()) / 60000 : 0;
                  return <button type="button" className={"prt-go" + (pn ? " on" : "")} disabled={!pn && !r.printerId} title={pn ? "Toque para desmarcar" : r.printerId ? "Avisa o Comando que esta parte começou a imprimir (não dá baixa)" : "Escolha a impressora"} onClick={() => pn ? stopPrinting(o, pt.id) : startPrinting(o, { partId: pt.id, printerId: r.printerId, qty: r.qty })}>{pn ? `● IMPRIMINDO · ${fmtDur(mins)}` : "▶ Comecei a imprimir"}</button>; })()}
              </div>
            );
          })}
        </div>
        <div className="prt-hint" style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", margin: "-4px 0 12px" }}>✓ marcar = <b style={{ color: "var(--t6)" }}>saiu da impressora</b> (dá baixa) · ▶ = <b style={{ color: "var(--t6)" }}>começou agora</b> (só avisa o Comando)</div>
        <Row cols={3}><div><L>Data</L><In type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div><div /><div /></Row>
        <div className="print-preview" style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "10px 14px", font: "400 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 12 }}>
          {!chosen.length ? "Marque a parte que você imprimiu." : piecesAfter < total
            ? <span>Fica {p.parts.map((pt) => { const n = partPrinted(sim, pt.id); return `${pt.name || "Parte"} ${fmtN(n)}/${fmtN(total)}${n >= total ? " ✔" : ""}`; }).join(" · ")} → <b>{fmtN(piecesAfter)} de {fmtN(total)}</b> peça(s) pronta(s)</span>
            : <span>✔ Todas as partes impressas (<b>{fmtN(piecesAfter)} de {fmtN(total)}</b>) — o pedido vai para <b>Concluído</b>.</span>}
          {chosen.length > 0 && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", marginTop: 4 }}>Baixa agora: {fmtN(gramsNow)}g de filamento{Object.entries(hoursBy).map(([nm, h]) => ` · ${fmtN(h, 1)}h na ${nm}`).join("")}{piecesAfter > done && p.extras && p.extras.length ? " · materiais extras da(s) peça(s) completa(s)" : ""}</div>}
        </div>
        {chosen.length > 0 && extraP > 0 && (
          <div className="print-extra" style={{ border: "1px dashed var(--t277)", background: "var(--t238)", borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
            <div style={{ font: "600 13px Inter,sans-serif", color: "var(--t86)", marginBottom: 8 }}>{fmtN(extraP)} peça(s) a mais. Para onde vão?</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[["estoque", "📦 Para o estoque"], ["brinde", "🎁 Brinde para o cliente"]].map(([k, lbl]) => (
                <button key={k} type="button" className={"extra-opt" + (f.extraDest === k ? " on" : "")} data-k={k} onClick={() => setF({ ...f, extraDest: k })} style={{ padding: "7px 14px", borderRadius: 9, cursor: "pointer", border: f.extraDest === k ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: f.extraDest === k ? "var(--t88)" : "var(--t28)", font: "600 12.5px Inter,sans-serif", color: f.extraDest === k ? "var(--t7)" : "var(--t236)" }}>{lbl}</button>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
          <Btn disabled={!chosen.length} onClick={() => { registerPrint(o, { parts: chosen, date: f.date, extraDest: f.extraDest }); setModal(null); }}>Registrar impressão</Btn>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={`Registrar impressão — ${p.name}`} onClose={() => setModal(null)}>
      <div style={{ marginBottom: 12 }}>
        <div style={{ font: "500 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 6 }}>{projName(o)} × {fmtN(total)}{o.clientId && cliMap[o.clientId] ? ` · ${cliMap[o.clientId].name}` : ""}</div>
        {itemColorsLine(p, o.filChoices)}
        <div style={{ marginTop: 8 }}><ProductionProgress o={o} /></div>
      </div>
      <Row cols={3}>
        <div><L>Quantas impressas agora</L><In className="print-qty" type="number" min="1" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></div>
        <div><L>Impressora</L>
          {parts ? <In disabled value="impressoras das partes" style={{ background: "var(--t100)", color: "var(--t243)" }} />
            : <Combo value={f.printerId} onChange={(v) => setF({ ...f, printerId: v })} placeholder="—" options={data.printers.map((x) => ({ value: x.id, label: x.name }))} />}
        </div>
        <div><L>Data</L><In type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
      </Row>
      <div className="print-preview" style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "10px 14px", font: "400 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 12 }}>
        {q <= 0 ? "Informe a quantidade impressa." : after < total
          ? <span>Fica <b>{fmtN(after)} de {fmtN(total)}</b> impressos · faltam <b>{fmtN(total - after)}</b></span>
          : <span>✔ Completa o pedido (<b>{fmtN(after)} de {fmtN(total)}</b>) — ele vai para <b>Concluído</b>.</span>}
        {q > 0 && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", marginTop: 4 }}>Baixa agora: {fmtN(orderFilaments(p, o).reduce((s, x) => s + num(x.grams), 0) * q)}g de filamento{num(p.hours) > 0 ? ` · ${fmtN((parts ? partsHours(p.parts) : num(p.hours)) * q, 1)}h de impressora` : ""}{p.extras && p.extras.length ? " · materiais extras" : ""}</div>}
      </div>
      {q > 0 && extra > 0 && (
        <div className="print-extra" style={{ border: "1px dashed var(--t277)", background: "var(--t238)", borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
          <div style={{ font: "600 13px Inter,sans-serif", color: "var(--t86)", marginBottom: 8 }}>{fmtN(extra)} peça(s) a mais. Para onde vão?</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["estoque", "📦 Para o estoque"], ["brinde", "🎁 Brinde para o cliente"]].map(([k, lbl]) => (
              <button key={k} type="button" className={"extra-opt" + (f.extraDest === k ? " on" : "")} data-k={k} onClick={() => setF({ ...f, extraDest: k })} style={{ padding: "7px 14px", borderRadius: 9, cursor: "pointer", border: f.extraDest === k ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: f.extraDest === k ? "var(--t88)" : "var(--t28)", font: "600 12.5px Inter,sans-serif", color: f.extraDest === k ? "var(--t7)" : "var(--t236)" }}>{lbl}</button>
            ))}
          </div>
          {f.extraDest === "brinde" && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t278)", marginTop: 6 }}>Entra no relatório de Brindes e perdas como perda.</div>}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
        {!parts && (() => { const pn = isPrintingNow(o, ""); const mins = pn ? (Date.now() - new Date(pn.at).getTime()) / 60000 : 0;
          return <button type="button" className={"prt-go" + (pn ? " on" : "")} style={{ height: 38, marginRight: "auto" }} disabled={!pn && (!f.printerId || q <= 0)} title={pn ? "Toque para desmarcar" : "Avisa o Comando que começou a imprimir (não dá baixa)"} onClick={() => pn ? stopPrinting(o, "") : startPrinting(o, { partId: "", printerId: f.printerId, qty: q })}>{pn ? `● IMPRIMINDO · ${fmtDur(mins)}` : "▶ Comecei a imprimir"}</button>; })()}
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={q <= 0 || (!parts && !f.printerId)} onClick={() => { registerPrint(o, { qty: q, printerId: parts ? "" : f.printerId, date: f.date, extraDest: f.extraDest }); setModal(null); }}>Registrar impressão</Btn>
      </div>
    </Modal>
  );
}
