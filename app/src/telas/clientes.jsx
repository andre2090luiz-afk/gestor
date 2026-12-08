/* Tela clientes
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { CLI_UI } from "../base/acoes-historico.jsx";
import { STATUSES, STATUS_STYLE, projNiches } from "../base/cores-kits.jsx";
import { CircleDollarSign, EyeIc, Pencil, PhoneIc, Plus, SearchIc, TagIc, Th, Trash2, TrendingUp, UsersIc, WaIc, addDays, fmt, fmtDate, fmtN, monthKey, num, sortRows, todayISO, uid, useEffect, useSort, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn, Card, Empty, In, L, Modal, Row, Sel, askConfirm, askText } from "../ui/janelas-campos.jsx";
import { CountUp, NicheChip, Reveal, Stat } from "../ui/numeros.jsx";
import { Pager } from "../ui/paginacao.jsx";

export function Clients() {
  const { clientOrders, cobrarMsg, comebackMsg, data, daysSince, delItem, firstName, isDone, isHeld, isSale, projName, setModal, thisMonth, waOpen } = useApp();
  const today = todayISO();
  const [seg, setSegS] = useState(CLI_UI.seg);
  const setSeg = (v) => { CLI_UI.seg = v; setSegS(v); setCliPage(1); };
  const [q, setQS] = useState(CLI_UI.q);
  const setQ = (v) => { CLI_UI.q = v; setQS(v); setCliPage(1); };
  const [nicheF, setNicheS] = useState(CLI_UI.niche);
  const setNicheF = (v) => { CLI_UI.niche = v; setNicheS(v); setCliPage(1); };
  const [sortBy, setSortS] = useState(CLI_UI.sort);
  const setSortBy = (v) => { CLI_UI.sort = v; setSortS(v); };
  const [cliPage, setCliPage] = useState(1);
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  /* estatisticas por cliente */
  const months6 = Array.from({ length: 6 }).map((_, i) => { const d = new Date(thisMonth + "-15T12:00:00"); d.setMonth(d.getMonth() - (5 - i)); return d.toISOString().slice(0, 7); });
  const stats = {};
  data.clients.forEach((c) => {
    const ords = clientOrders(c.id);
    const sales = ords.filter((o) => isSale(o) && isDone(o));
    const spent = sales.reduce((s, o) => s + num(o.price), 0);
    const dates = ords.map((o) => o.date).filter(Boolean).sort();
    const last = ords.slice().sort((a, b) => (b.date > a.date ? 1 : -1))[0];
    const debt = sales.filter((o) => !o.paid && !isHeld(o));
    const bars = months6.map((m) => sales.filter((o) => monthKey(o.date) === m).reduce((s, o) => s + num(o.price), 0));
    stats[c.id] = { n: ords.length, spent, ticket: sales.length ? spent / sales.length : 0, first: dates[0] || null, last, lastDays: last ? daysSince(last.date) : null, debt: debt.reduce((s, o) => s + num(o.price), 0), debtSince: debt.length ? debt.map((o) => o.date).sort()[0] : null, bars };
  });
  const buyers = data.clients.filter((c) => stats[c.id].spent > 0).sort((a, b) => stats[b.id].spent - stats[a.id].spent);
  const vipN = Math.max(buyers.length ? 1 : 0, Math.ceil(buyers.length * 0.2));
  const vipSet = new Set(buyers.slice(0, vipN).map((c) => c.id));
  const segOf = (c) => {
    const s = stats[c.id];
    return {
      vip: vipSet.has(c.id),
      rec: s.n >= 2,
      novo: !!s.first && daysSince(s.first) <= 30,
      sumido: s.n > 0 && s.lastDays != null && s.lastDays > 60,
      devendo: s.debt > 0,
    };
  };
  const segs = {}; data.clients.forEach((c) => { segs[c.id] = segOf(c); });
  const cnt = (k) => data.clients.filter((c) => segs[c.id][k]).length;
  const list = data.clients
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.phone || "").includes(q))
    .filter((c) => nicheF === "Todos" || (c.niches || []).includes(nicheF))
    .filter((c) => seg === "todos" || segs[c.id][seg])
    .sort((a, b) => sortBy === "az" ? a.name.localeCompare(b.name, "pt-BR") : sortBy === "recente" ? ((stats[b.id].last ? stats[b.id].last.date : "") > (stats[a.id].last ? stats[a.id].last.date : "") ? 1 : -1) : stats[b.id].spent - stats[a.id].spent);
  const PER = 24;
  const pageCount = Math.max(1, Math.ceil(list.length / PER));
  const curPage = Math.min(cliPage, pageCount);
  const pageList = list.slice((curPage - 1) * PER, curPage * PER);
  /* numeros do topo */
  const newMonth = data.clients.filter((c) => stats[c.id].first && stats[c.id].first >= thisMonth + "-01").length;
  const active90 = data.clients.filter((c) => stats[c.id].last && stats[c.id].last.date >= addDays(today, -89)).length;
  const withOrders = data.clients.filter((c) => stats[c.id].n > 0);
  const recPct = withOrders.length ? (withOrders.filter((c) => stats[c.id].n >= 2).length / withOrders.length) * 100 : null;
  const avgVal = buyers.length ? buyers.reduce((s, c) => s + stats[c.id].spent, 0) / buyers.length : 0;
  const filters = [["todos", "Todos", data.clients.length, ""], ["vip", "⭐ VIP", cnt("vip"), "g"], ["rec", "Recorrentes", cnt("rec"), ""], ["novo", "Novos", cnt("novo"), ""], ["sumido", "Sumidos", cnt("sumido"), "o"], ["devendo", "Devendo", cnt("devendo"), "r"]];
  const relDays = (d) => (d === 0 ? "hoje" : d === 1 ? "há 1 dia" : `há ${d} dias`);
  return (
    <div className="neo-clients">
      <div className="neo-pagehead">
        <span className="neo-code">CLIENTES</span><h2>CRM</h2>
        <button className="neo-b1" style={{ marginLeft: "auto" }} onClick={() => setModal({ type: "client" })}><Plus size={15} />Cadastrar cliente</button>
      </div>
      <div className="neo-ckpis">
        <Reveal className="neo-hud neo-k" delay={0}><div className="l">Clientes</div><div className="v"><CountUp value={data.clients.length} /></div><span className="neo-kd">{newMonth ? `+${newMonth} novo${newMonth > 1 ? "s" : ""} este mês` : "nenhum novo este mês"}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="l">Ativos (90 dias)</div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={active90} /></div><span className="neo-kd">compraram nos últimos 3 meses</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={120}><div className="l">Voltam a comprar</div><div className="v">{recPct == null ? "—" : <CountUp value={recPct} format={(v) => fmtN(v, 0) + "%"} />}</div><span className="neo-kd">clientes com 2+ pedidos</span></Reveal>
        <Reveal className="neo-hud neo-k or" delay={180}><div className="l">Valor médio por cliente</div><div className="v"><CountUp value={avgVal} format={fmt} /></div><span className="neo-kd">total gasto ÷ clientes que compraram</span></Reveal>
      </div>
      <div className="neo-penbar">
        <div className="neo-fchips">{filters.map(([k, l, n, tone]) => <button key={k} className={"neo-fchip cli-seg" + (seg === k ? " on" : "") + (tone ? " " + tone : "")} data-s={k} onClick={() => setSeg(k)}>{l} {n}</button>)}</div>
        <Sel value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: 200, marginLeft: "auto", height: 36, padding: "6px 10px" }} title="Ordenar">
          <option value="gasto">Ordenar: maior gasto</option><option value="recente">Ordenar: mais recente</option><option value="az">Ordenar: A–Z</option>
        </Sel>
        <Sel value={nicheF} onChange={(e) => setNicheF(e.target.value)} style={{ width: 160, height: 36, padding: "6px 10px" }} title="Nicho">
          <option value="Todos">Nicho: todos</option>{data.settings.niches.map((n) => <option key={n} value={n}>{n}</option>)}
        </Sel>
        <div className="neo-search" style={{ marginLeft: 0 }}><SearchIc size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome ou telefone…" />{q && <button onClick={() => setQ("")}>×</button>}</div>
      </div>
      {list.length === 0 ? (
        <Card><Empty icon={UsersIc} action={q || nicheF !== "Todos" || seg !== "todos" ? null : "Cadastrar cliente"} onAction={() => setModal({ type: "client" })} text={q || nicheF !== "Todos" || seg !== "todos" ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"} hint="Conheça seus clientes: registre interesses e nichos para vender mais e melhor." /></Card>
      ) : (
        <div className="neo-cgrid">
          {pageList.map((c, idx) => {
            const s = stats[c.id], g = segs[c.id];
            const tone = g.devendo ? "debt" : g.vip ? "vip" : g.sumido ? "gone" : "";
            const mx = Math.max(...s.bars, 0);
            const lastName = s.last ? projName(s.last) : "";
            const waBtn = g.devendo
              ? { label: "Cobrar", msg: () => cobrarMsg(c, clientOrders(c.id).filter((o) => isSale(o) && isDone(o) && !o.paid && !isHeld(o))), tip: "Mensagem de cobrança pronta" }
              : g.sumido ? { label: "Chamar de volta", msg: () => comebackMsg(c, lastName), tip: "Mensagem simpática para quem sumiu" }
              : { label: "WhatsApp", msg: () => `Oi, ${firstName(c.name)}! Tudo bem? 😊`, tip: "Abrir conversa" };
            return (
              <Reveal key={c.id} className={"neo-ccard " + tone} delay={Math.min(idx, 9) * 40} title={c.name} style={menu === c.id ? { zIndex: 30 } : undefined}>
                <div className="top">
                  <span className="av">{c.name.slice(0, 1).toUpperCase()}</span>
                  <div className="nm"><b>{c.name}</b><small>{c.phone || "sem telefone"}{c.city ? ` · ${c.city}` : ""}</small></div>
                </div>
                <div className="tags">
                  {g.vip && <span className="neo-ctag g">⭐ VIP</span>}
                  {g.rec && <span className="neo-ctag t">Recorrente</span>}
                  {g.novo && <span className="neo-ctag t">Novo</span>}
                  {g.sumido && <span className="neo-ctag o">Sumido · {s.lastDays} dias</span>}
                  {g.devendo && <span className="neo-ctag r">Devendo</span>}
                  {(c.niches || []).map((n) => <span key={n} className="neo-cniche">{n}</span>)}
                </div>
                <div className="stats">
                  <div>PEDIDOS<b>{fmtN(s.n)}</b></div>
                  <div>TOTAL<b style={{ color: "var(--t7)" }}>{fmt(s.spent)}</b></div>
                  <div>TICKET<b>{s.ticket ? fmt(s.ticket) : "—"}</b></div>
                </div>
                <div className="spark" title="Compras dos últimos 6 meses">{s.bars.map((v, i) => <i key={i} className={v > 0 ? "" : "z"} style={v > 0 ? { height: Math.max(12, (v / mx) * 100) + "%" } : undefined} title={`${months6[i]}: ${fmt(v)}`} />)}</div>
                {s.debt > 0
                  ? <div className="debtline"><span>A receber {relDays(daysSince(s.debtSince))}</span><span>{fmt(s.debt)}</span></div>
                  : <div className="last"><span>{s.last ? <>Último: <b>{lastName} × {fmtN(s.last.qty)}</b></> : "Ainda sem pedidos"}</span><span>{s.last ? relDays(s.lastDays) : ""}</span></div>}
                <div className="neo-oacts left">
                  <button className={"neo-bg2 wa cli-wa"} disabled={!c.phone} title={c.phone ? waBtn.tip : "Cadastre o telefone do cliente para usar"} onClick={() => waOpen(c.phone, waBtn.msg())}><WaIc size={13} />{waBtn.label}</button>
                  <button className="neo-bg2 cli-orc" title="Novo orçamento já com este cliente" onClick={() => setModal({ type: "quote", clientId: c.id })}><Plus size={13} />Orçamento</button>
                  <button className="neo-bg2 ic" title="Ver ficha" onClick={() => setModal({ type: "clientDetail", item: c })}><EyeIc size={13} /></button>
                  <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "client", item: c })}><Pencil size={13} /></button>
                  <button className={"neo-bg2 ic neo-qmore" + (menu === c.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === c.id ? null : c.id)}>⋯</button>
                  {menu === c.id && (
                    <div className="neo-qmenu">
                      <button className="r cli-del" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir "${c.name}"?`)) delItem("clients", c.id); }}><Trash2 size={13} />Excluir cliente</button>
                    </div>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
      )}
      <Pager total={list.length} page={curPage} per={PER} setPage={setCliPage} />
    </div>
  );
}

export function ClientModal({ item }) {
  const { addNiche, data, notify, saveItem, setModal } = useApp();
  const [f, setF] = useState(item || { id: uid(), tipo: "PF", cpf: "", birth: "", cnpj: "", company: "", trade: "", name: "", phone: "", email: "", team: "", kids: "", niches: [], notes: "", createdAt: todayISO() });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggleNiche = (n) => setF({ ...f, niches: (f.niches || []).includes(n) ? f.niches.filter((x) => x !== n) : [...(f.niches || []), n] });
  return (
    <Modal title={item ? "Editar cliente" : "Cadastrar cliente"} onClose={() => setModal(null)} wide>
      <Row>
        <div><L>Tipo de cliente</L>
          <Sel value={f.tipo || "PF"} onChange={set("tipo")}>
            <option value="PF">Pessoa Física (PF)</option>
            <option value="PJ">Pessoa Jurídica (PJ)</option>
          </Sel>
        </div>
        {(f.tipo || "PF") === "PF"
          ? <div><L>CPF (opcional)</L><In value={f.cpf || ""} onChange={set("cpf")} placeholder="000.000.000-00" /></div>
          : <div><L>CNPJ (opcional)</L><In value={f.cnpj || ""} onChange={set("cnpj")} placeholder="00.000.000/0000-00" /></div>}
      </Row>
      {(f.tipo || "PF") === "PJ" && (
        <Row>
          <div><L>Razão social</L><In value={f.company || ""} onChange={set("company")} placeholder="ex: Souza Comércio LTDA" /></div>
          <div><L>Nome fantasia</L><In value={f.trade || ""} onChange={set("trade")} placeholder="ex: Souza Store" /></div>
        </Row>
      )}
      {(f.tipo || "PF") === "PF" && (
        <Row>
          <div><L>Data de nascimento (opcional)</L><In type="date" value={f.birth || ""} onChange={set("birth")} /></div>
          <div />
        </Row>
      )}
      <Row>
        <div><L>Nome</L><In value={f.name} onChange={set("name")} placeholder="ex: Maria Souza" /></div>
        <div><L>Telefone / WhatsApp</L><In value={f.phone} onChange={set("phone")} placeholder="(66) 9…" /></div>
      </Row>
      <Row>
        <div><L>E-mail (opcional)</L><In value={f.email} onChange={set("email")} /></div>
        <div />
      </Row>
      <div style={{ marginBottom: 12 }}>
        <L>Nichos de interesse (para ofertas certeiras)</L>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
          {data.settings.niches.map((n) => {
            const on = (f.niches || []).includes(n);
            return (
              <button key={n} onClick={() => toggleNiche(n)} style={{
                borderRadius: 999, padding: "5px 12px", cursor: "pointer", font: "600 12px Inter,sans-serif",
                border: on ? "1.5px solid var(--t235)" : "1px solid var(--t51)",
                background: on ? "var(--t88)" : "var(--t28)", color: on ? "var(--t7)" : "var(--t4)",
              }}>{n}</button>
            );
          })}
          <button onClick={async () => { const n = await askText("Nome do novo nicho:"); if (n && n.trim()) { addNiche(n); setF((x) => ({ ...x, niches: [...(x.niches || []), n.trim()] })); } }}
            style={{ borderRadius: 999, padding: "5px 12px", cursor: "pointer", font: "600 12px Inter,sans-serif", border: "1px dashed var(--t269)", background: "var(--t28)", color: "var(--t7)" }}>
            + novo nicho
          </button>
        </div>
      </div>
      <Row cols={1}><div><L>Observações (gostos, datas importantes, contexto…)</L><In value={f.notes} onChange={set("notes")} placeholder="ex: aniversário em março, coleciona miniaturas de carros…" /></div></Row>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.name} onClick={() => { saveItem("clients", { ...f }); setModal(null); notify(item ? "Cliente atualizado" : "Cliente cadastrado"); }}>Salvar cliente</Btn>
      </div>
    </Modal>
  );
}

export function ClientDetailModal({ item }) {
  const { cliMap, clientOrders, data, isDone, isSale, projName, setModal } = useApp();
  const c = cliMap[item.id] || item;
  const ords = clientOrders(c.id).sort((a, b) => (b.date > a.date ? 1 : -1));
  const sCli = useSort("cliente-historico");
  const doneSales = ords.filter((o) => isDone(o) && isSale(o));
  const spent = doneSales.reduce((s, o) => s + num(o.price), 0);
  const sugg = data.projects.filter((p) => projNiches(p).some((n) => (c.niches || []).includes(n)));
  return (
    <Modal code="CLIENTE" title={c.name} onClose={() => setModal(null)} wide>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", font: "400 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 12 }}>
        {c.phone && <span style={{ display: "flex", gap: 5, alignItems: "center" }}><PhoneIc size={13} />{c.phone}</span>}
        {c.email && <span>✉ {c.email}</span>}
        <span>Cliente desde {fmtDate(c.createdAt)}</span>
      </div>
      {(c.niches || []).length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          <TagIc size={14} style={{ color: "var(--t7)" }} />{c.niches.map((n) => <NicheChip key={n}>{n}</NicheChip>)}
        </div>
      )}
      {c.notes && <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t6)", background: "var(--t68)", borderRadius: 10, padding: "10px 14px", marginBottom: 14 }}>📝 {c.notes}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
        <Stat label="Total gasto" value={fmt(spent)} sub={`${ords.length} pedidos${ords.filter((o) => o.dest === "brinde").length ? ` · ${ords.filter((o) => o.dest === "brinde").length} brinde(s)` : ""}`} icon={CircleDollarSign} />
        <Stat label="Ticket médio" value={fmt(doneSales.length ? spent / doneSales.length : 0)} sub="por venda concluída" icon={TrendingUp} accent="#6FA0EA" />
      </div>
      <div style={{ font: "600 13px 'Space Grotesk',sans-serif", marginBottom: 6 }}>Histórico de pedidos</div>
      {ords.length === 0 ? <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t243)", marginBottom: 12 }}>Nenhum pedido ainda. Vincule este cliente ao criar um pedido ou vender do estoque.</div> : (
        <table style={{ marginBottom: 14 }}>
          <thead><tr><Th s={sCli} col="date">Data</Th><Th s={sCli} col="project">Projeto</Th><Th s={sCli} col="qty">Qtd</Th><Th s={sCli} col="price">Valor</Th><Th s={sCli} col="status">Status</Th></tr></thead>
          <tbody>
            {sortRows(ords, sCli, {
              date: (o) => o.date, project: (o) => projName(o), qty: (o) => num(o.qty),
              price: (o) => (o.dest === "brinde" ? null : num(o.price)), status: (o) => STATUSES.indexOf(o.status),
            }).map((o) => (
              <tr key={o.id}>
                <td>{fmtDate(o.date)}</td>
                <td style={{ fontWeight: 600 }}>{projName(o)}{o.dest === "brinde" && <span style={{ background: "var(--t254)", color: "var(--t251)", borderRadius: 999, padding: "2px 8px", font: "600 10.5px Inter,sans-serif", marginLeft: 6 }}>brinde</span>}{o.giftNote && <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t53)" }}>{o.giftNote}</div>}</td>
                <td style={{ fontFamily: "'JetBrains Mono',monospace" }}>{fmtN(o.qty)}</td>
                <td style={{ fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>{o.dest === "brinde" ? "—" : fmt(o.price)}</td>
                <td><span style={{ background: (STATUS_STYLE[o.status] || {}).bg, color: (STATUS_STYLE[o.status] || {}).fg, borderRadius: 999, padding: "3px 10px", font: "600 11.5px Inter,sans-serif" }}>{o.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {sugg.length > 0 && (
        <div style={{ background: "var(--t68)", border: "1px dashed var(--t269)", borderRadius: 10, padding: "10px 14px" }}>
          <div style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t7)", marginBottom: 4 }}>💡 Sugestões de oferta (projetos nos nichos deste cliente)</div>
          <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t6)" }}>{sugg.map((p) => p.name).join(" · ")}</div>
        </div>
      )}
    </Modal>
  );
}
