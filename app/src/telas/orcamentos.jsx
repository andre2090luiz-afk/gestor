/* Tela orcamentos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { Q_UI } from "../base/acoes-historico.jsx";
import { ColorDot, LOGO_DOC, nichesText, splitKitPrice } from "../base/cores-kits.jsx";
import { CalendarIc, ChevDownIc, ClockIc, EyeIc, CheckCircle2, CopyIc, DownloadIc, Package, Pencil, Plus, PrintIc, ReceiptIc, SearchIc, Trash2, WaIc, WhatsIc, XIc, addDays, fmt, fmtDate, fmtN, monthKey, num, todayISO, uid, useEffect, useState, fotoUrl } from "../base/ordenacao-icones-nuvem.jsx";
import { PIX_TYPES, QRSvg, pixArtPNG, pixKeyDisplay, pixKeyNormalized, pixPayload, pixReady } from "../base/pix.jsx";
import { useApp } from "../contexto.jsx";
import { DocFooter, DocHeader, PrintFrame } from "./documentos.jsx";
import { Btn, Card, Combo, Empty, In, L, Modal, Row, askConfirm, askText } from "../ui/janelas-campos.jsx";
import { CountUp, Reveal } from "../ui/numeros.jsx";
import { Pager } from "../ui/paginacao.jsx";
import { ChannelPick } from "./relatorios-extra.jsx";

export function Quotes() {
  const { Q_EVENT_TXT, Q_TONE, cliMap, colorName, data, daysUntil, delItem, isDone, itemColors, itemColorsText, logAs, notify, openPix, projMap, quoteEvent, quoteState, quoteTotal, remindMsg, saveItem, setData, setModal, setQuoteStatus, setTab, stockTxt, storePix, thisMonth, waLink, waOpen } = useApp();
  const [qq, setQqS] = useState(Q_UI.q);
  const setQq = (v) => { Q_UI.q = v; setQqS(v); setQPage(1); };
  const [qStatus, setQStatusS] = useState(Q_UI.st);
  const setQStatus = (v) => { Q_UI.st = v; setQStatusS(v); setQPage(1); };
  const [qMonth, setQMonthS] = useState(Q_UI.month);
  const setQMonth = (v) => { Q_UI.month = v; setQMonthS(v); setQPage(1); };
  const [qPage, setQPage] = useState(1);
  const [open, setOpenS] = useState(Q_UI.open);
  const setOpen = (v) => { Q_UI.open = v; setOpenS(v); };
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  const today = todayISO();
  const all = [...(data.quotes || [])].sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1));
  const base = all.filter((q) => {
    const c = cliMap[q.clientId]; const cn = (c ? c.name : (q.clientName || "")).toLowerCase();
    if (qq) { const t = qq.toLowerCase(); if (!(cn.includes(t) || (q.code || "").toLowerCase().includes(t))) return false; }
    if (qMonth && monthKey(q.date) !== qMonth) return false;
    return true;
  });
  const cnt = (st) => base.filter((q) => quoteState(q) === st).length;
  const list = qStatus === "Todos" ? base : base.filter((q) => quoteState(q) === qStatus);
  const PER = 25;
  const pageCount = Math.max(1, Math.ceil(list.length / PER));
  const curPage = Math.min(qPage, pageCount);
  const pageList = list.slice((curPage - 1) * PER, curPage * PER);
  /* numeros do topo */
  const openQ = all.filter((q) => quoteState(q) === "Pendente");
  const openSum = openQ.reduce((s, q) => s + quoteTotal(q), 0);
  const from90 = addDays(today, -89);
  const q90 = all.filter((q) => q.date && q.date >= from90);
  const by90 = { Aprovado: 0, Pendente: 0, Recusado: 0, Expirado: 0 };
  q90.forEach((q) => { const s = quoteState(q); if (by90[s] != null) by90[s]++; });
  const rate = q90.length ? (by90.Aprovado / q90.length) * 100 : null;
  const expiring = openQ.filter((q) => q.validUntil && q.validUntil <= addDays(today, 3));
  const apDate = (q) => { const e = (q.events || []).filter((x) => x.t === "approved").pop(); return e ? e.d : q.date; };
  const apSum = (from, to) => all.filter((q) => q.status === "Aprovado" && apDate(q) >= from && apDate(q) <= to).reduce((s, q) => s + quoteTotal(q), 0);
  const apMonth = apSum(thisMonth + "-01", today);
  const prevM = (() => { const d = new Date(thisMonth + "-01T12:00:00"); d.setMonth(d.getMonth() - 1); const ps = d.toISOString().slice(0, 7) + "-01"; const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return [ps, ps.slice(0, 8) + String(Math.min(+today.slice(8, 10), last)).padStart(2, "0"), d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")]; })();
  const apPrev = apSum(prevM[0], prevM[1]);
  const apDelta = apPrev > 0 ? ((apMonth - apPrev) / apPrev) * 100 : null;
  const renew = (q) => {
    const vu = addDays(today, Math.max(1, num(data.settings.quoteValidityDays) || 7));
    logAs(`Renovou o orçamento ${q.code} até ${fmtDate(vu)}`);
    setData((d) => ({ ...d, quotes: d.quotes.map((x) => (x.id === q.id ? { ...x, validUntil: vu, events: [...(x.events || []), { d: today, t: "renewed" }] } : x)) }));
    notify(`${q.code} renovado até ${fmtDate(vu)}`);
  };
  const valBox = (q, st) => {
    if (st === "Aprovado") { const n = data.orders.filter((o) => o.quoteCode === q.code).length; return <div className="neo-qval"><b style={{ color: "var(--t7)" }}>{n ? `virou ${n} pedido${n > 1 ? "s" : ""}` : "aprovado"}</b><small>{fmtDate(apDate(q)).slice(0, 5)}</small></div>; }
    if (st === "Recusado") return <div className="neo-qval"><b style={{ color: "var(--t84)" }}>recusado</b><small>{q.validUntil ? `validade ${fmtDate(q.validUntil).slice(0, 5)}` : ""}</small></div>;
    if (!q.validUntil) return <div className="neo-qval"><b className="mut">sem validade</b></div>;
    const d = daysUntil(q.validUntil);
    if (d < 0) return <div className="neo-qval"><b style={{ color: Q_TONE.Expirado }}>expirou há {-d} dia{-d > 1 ? "s" : ""}</b><small>era {fmtDate(q.validUntil)}</small></div>;
    return <div className="neo-qval"><b style={{ color: d <= 3 ? "var(--t48)" : "var(--t30)" }}>{d === 0 ? "vence hoje" : d === 1 ? "vence amanhã" : `vence em ${d} dias`}</b><small>até {fmtDate(q.validUntil)}</small></div>;
  };
  /* v5.21: lista comercial com miniaturas + detalhes abertos logo abaixo da linha */
  const itemName = (it) => { const p = projMap[it.projectId]; return it.desc || (p ? p.name : "Item avulso"); };
  const itemCor = (it) => { const p = projMap[it.projectId]; return p && itemColors(p, it.filChoices).length ? itemColorsText(p, it.filChoices) : ""; };
  /* miniatura: foto original do projeto; sem foto, um icone discreto. A bolinha mostra a cor escolhida (nao cria foto nova) */
  const thumb = (it, small) => {
    const p = projMap[it.projectId];
    const cs = p ? itemColors(p, it.filChoices) : [];
    const cor = itemCor(it);
    return (
      <span key={it.id} className={"or-thumb" + (small ? " s" : "") + (p && p.image ? "" : " nofoto")}>
        {p && p.image ? <img src={fotoUrl(p.image)} alt={itemName(it)} loading="lazy" decoding="async" draggable={false} /> : <Package size={small ? 15 : 19} />}
        {cs.length > 0 && <span className="or-dots">{cs.slice(0, 3).map((c, i) => <i key={i} style={{ background: (c.fil && c.fil.colorHex) || "var(--t267)" }} />)}</span>}
        {!small && <span className="or-tip"><b>{itemName(it)}</b><span>{fmtN(it.qty)} un{cor ? " · " + cor : ""}</span></span>}
      </span>
    );
  };
  const thumbs = (q) => {
    const its = q.items || [];
    return (
      <div className="or-thumbs">
        {its.slice(0, 3).map((it) => thumb(it))}
        {its.length > 3 && <span className="or-more" title={its.slice(3).map((it) => `${fmtN(it.qty)}× ${itemName(it)}${itemCor(it) ? " · " + itemCor(it) : ""}`).join("\n")}>+{its.length - 3}</span>}
        {its.length === 0 && <span className="or-none">sem itens</span>}
      </div>
    );
  };
  const timeline = (q, st, nOrd) => {
    const n = nOrd.length;
    const ped = n ? ` (${n} pedido${n > 1 ? "s" : ""})` : "";
    const ev = [{ d: q.date, t: "created" }, ...(q.events || [])].map((e) => ({ ...e, txt: (Q_EVENT_TXT[e.t] || e.t) + (e.t === "approved" ? ped : "") }));
    /* aprovado antes de existir o registro "approved": usa a data em que os pedidos foram criados (dado gravado) */
    if (st === "Aprovado" && n && !ev.some((e) => e.t === "approved")) {
      const ds = nOrd.map((o) => (o.ts || o.date || "").slice(0, 10)).filter(Boolean).sort();
      if (ds[0]) ev.push({ d: ds[0], t: "orders", txt: `Virou pedido${ped}` });
    }
    if (st === "Expirado" && q.validUntil) ev.push({ d: q.validUntil, t: "expired", txt: "Validade terminou (expirou)" });
    const sorted = ev.map((e, i) => [e, i]).sort((x, y) => ((x[0].d || "") < (y[0].d || "") ? -1 : (x[0].d || "") > (y[0].d || "") ? 1 : x[1] - y[1])).map((x) => x[0]);
    return (
      <div className="neo-tline or-tline">
        {sorted.map((e, i) => <div key={i} className={"print-row" + (e.t === "refused" || e.t === "expired" ? " fail-row" : "")}><span className="d">{fmtDate(e.d).slice(0, 5)}</span><span>{e.txt}</span></div>)}
        {st === "Pendente" && q.validUntil && <div className="print-row fut"><span className="d">{fmtDate(q.validUntil).slice(0, 5)}</span><span>Vence se não for aprovado</span></div>}
      </div>
    );
  };
  const filters = [["Todos", base.length], ["Pendente", cnt("Pendente")], ["Aprovado", cnt("Aprovado")], ["Recusado", cnt("Recusado")], ["Expirado", cnt("Expirado")]];
  const plural = { Todos: "Todos", Pendente: "Pendentes", Aprovado: "Aprovados", Recusado: "Recusados", Expirado: "Expirados" };

  return (
    <div className="neo-quotes">
      <div className="neo-pagehead">
        <span className="neo-code">ORÇAMENTOS</span><h2>Propostas</h2>
        <button className="neo-b1" style={{ marginLeft: "auto" }} onClick={() => setModal({ type: "quote" })}><Plus size={15} />Novo orçamento</button>
      </div>
      <div className="neo-qtop">
        <Reveal className="neo-hud neo-k or" delay={0} onClick={() => setQStatus("Pendente")}><div className="l">Em aberto</div><div className="v"><CountUp value={openSum} format={fmt} /></div><span className="neo-kd">{openQ.length} orçamento{openQ.length === 1 ? "" : "s"} pendente{openQ.length === 1 ? "" : "s"}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="l">Aprovação</div><div className="v" style={{ color: "var(--t7)" }}>{rate == null ? "—" : <CountUp value={rate} format={(v) => fmtN(v, 0) + "%"} />}</div><span className="neo-kd">últimos 90 dias · {by90.Aprovado} de {q90.length}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={120} onClick={() => setQStatus("Pendente")}><div className="l">Vencendo</div><div className="v" style={{ color: expiring.length ? "var(--t48)" : undefined }}><CountUp value={expiring.length} /></div><span className="neo-kd">nos próximos 3 dias</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={180}><div className="l">Aprovado no mês</div><div className="v"><CountUp value={apMonth} format={fmt} /></div>{apDelta == null ? <span className="neo-kd">sem base para comparar</span> : <span className={"neo-kd " + (apDelta >= 0 ? "up" : "dn")}>{apDelta >= 0 ? "▲" : "▼"} {fmtN(Math.abs(apDelta), 0)}% vs {prevM[2]}</span>}</Reveal>
        <Reveal className="neo-hud neo-funnel" delay={240}>
          <span className="neo-code">FUNIL · 90 DIAS</span>
          <div className="bar">{q90.length ? [["Aprovado", "a"], ["Pendente", "p"], ["Recusado", "r"], ["Expirado", "e"]].map(([k, c]) => by90[k] > 0 && <i key={k} className={c} style={{ width: (by90[k] / q90.length * 100) + "%" }} title={`${plural[k]}: ${by90[k]}`} />) : <i className="e" style={{ width: "100%", opacity: .3 }} />}</div>
          <div className="leg"><span className="a">Aprovados {by90.Aprovado}</span><span className="p">Pendentes {by90.Pendente}</span><span className="r">Recusados {by90.Recusado}</span><span className="e">Expirados {by90.Expirado}</span></div>
        </Reveal>
      </div>
      <div className="neo-penbar">
        <div className="neo-fchips">{filters.map(([k, n]) => <button key={k} className={"neo-fchip q-filter" + (qStatus === k ? " on" : "") + (k === "Recusado" && n ? " r" : "")} data-st={k} onClick={() => setQStatus(k)}>{plural[k]} {n}</button>)}</div>
        <In type="month" value={qMonth} onChange={(e) => setQMonth(e.target.value)} style={{ width: 170, marginLeft: "auto", height: 36, padding: "6px 10px" }} title="Filtrar por mês" />
        <div className="neo-search" style={{ marginLeft: 0 }}><SearchIc size={14} /><input value={qq} onChange={(e) => setQq(e.target.value)} placeholder="Cliente ou código…" />{qq && <button onClick={() => setQq("")}>×</button>}</div>
      </div>
      {all.length === 0 ? <Card><Empty icon={ReceiptIc} action="Novo orçamento" onAction={() => setModal({ type: "quote" })} text="Nenhum orçamento criado" hint="Monte um orçamento profissional em PDF e envie pelo WhatsApp para o seu cliente." /></Card>
        : list.length === 0 ? <div className="neo-hud neo-empty">Nenhum orçamento neste filtro. <a onClick={() => { setQStatus("Todos"); setQq(""); setQMonth(""); }}>Ver todos</a></div>
        : <>
          <div className="or-head" aria-hidden="true"><span>Código / data</span><span>Cliente</span><span>Produtos (principais)</span><span className="r">Valor</span><span>Status</span><span className="r">Ações</span></div>
          {pageList.map((q, idx) => {
          const c = cliMap[q.clientId];
          const st = quoteState(q);
          const isOpen = open === q.id;
          const disc = num(q.discount);
          const its = q.items || [];
          const sub = its.reduce((s, it) => s + num(it.qty) * num(it.unitPrice), 0);
          const nOrders = st === "Aprovado" ? data.orders.filter((o) => o.quoteCode === q.code) : [];
          const toggle = () => setOpen(isOpen ? null : q.id);
          return (
            <Reveal key={q.id} className={"neo-qrow or-row" + (isOpen ? " open" : "") + (st === "Recusado" ? " bad" : "") + (st === "Expirado" ? " exp" : "")} delay={Math.min(idx, 8) * 35} style={{ "--qc": Q_TONE[st] || "#7F9A9B", ...(menu === q.id ? { zIndex: 30 } : null) }}>
              <div className="neo-qstripe" />
              <div className="neo-qbody" data-code={q.code}>
                <div className="neo-qline or-line" onClick={toggle}>
                  <div className="or-id">
                    <button className="or-chev" aria-expanded={isOpen} title={isOpen ? "Recolher detalhes" : "Ver detalhes"} onClick={(e) => { e.stopPropagation(); toggle(); }}><ChevDownIc size={16} /></button>
                    <div className="neo-qcode">{q.code}<small>{fmtDate(q.date)}</small></div>
                  </div>
                  <div className="neo-qcli"><span className="av">{(c ? c.name : (q.clientName || "?")).trim().charAt(0).toUpperCase()}</span><div><b title={c ? c.name : (q.clientName || "")}>{c ? c.name : (q.clientName || "—")}</b><small>{c && c.phone ? c.phone : "sem telefone"}</small></div></div>
                  {thumbs(q)}
                  <div className="neo-qtot">{fmt(quoteTotal(q))}{disc > 0 && <small>−{fmt(disc)} desc.</small>}</div>
                  <div className="or-st"><span className="neo-qpill" style={{ color: Q_TONE[st] }}>{st}</span>{valBox(q, st)}</div>
                  <div className="neo-oacts or-acts" onClick={(e) => e.stopPropagation()}>
                    {st === "Pendente" && <button className="neo-bp q-approve" title="Aprovar e criar os pedidos" onClick={() => setModal({ type: "pay", mode: "approve", quoteId: q.id })}><CheckCircle2 size={14} />Aprovar</button>}
                    {st === "Expirado" && <button className="neo-bg2 q-renew" title={`Reabrir com validade de ${num(data.settings.quoteValidityDays) || 7} dias`} onClick={() => renew(q)}>↻ Renovar</button>}
                    {st === "Aprovado" && <button className="neo-bg2 ic q-verped" title="Ver pedido" onClick={() => setTab(nOrders.some((o) => !isDone(o)) ? "pen" : "ped")}><EyeIc size={15} /></button>}
                    {st === "Recusado" && <button className="neo-bg2 ic" title={isOpen ? "Recolher detalhes" : "Ver detalhes"} onClick={toggle}><EyeIc size={15} /></button>}
                    <button className="neo-bg2 ic" title="Imprimir / gerar PDF do orçamento" onClick={() => { quoteEvent(q, "pdf"); setModal({ type: "printQuote", quote: q }); }}><PrintIc size={15} /></button>
                    <button className="neo-bg2 or-pix" title="Imagem com QR e chave PIX para mandar no WhatsApp" onClick={() => { quoteEvent(q, "pix"); openPix(q.code, q.clientId, quoteTotal(q)); }}>PIX</button>
                    <button className="neo-bg2 ic wa" title="Enviar o orçamento no WhatsApp" onClick={() => { quoteEvent(q, "wa"); window.open(waLink(q), "_blank"); }}><WhatsIc size={15} /></button>
                    <button className={"neo-bg2 ic neo-qmore" + (menu === q.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === q.id ? null : q.id)}>⋯</button>
                    {menu === q.id && (
                      <div className="neo-qmenu">
                        <button onClick={() => { setMenu(null); setModal({ type: "quote", item: q }); }}><Pencil size={13} />Editar</button>
                        <label className="quote-pix" title="Marcado: o PDF do orçamento sai com o QR e a chave PIX">
                          <input type="checkbox" checked={!!q.pix} onChange={(e) => { if (e.target.checked && !pixReady(storePix())) { notify("Cadastre o PIX em Configurações → Dados da empresa."); return; } saveItem("quotes", { ...q, pix: e.target.checked }); }} />PIX no PDF
                        </label>
                        {st === "Pendente" && <><hr /><button className="q-refuse" onClick={() => { setMenu(null); setQuoteStatus(q, "Recusado"); }}><XIc size={13} />Recusar</button></>}
                        <hr />
                        <button className="r q-delete" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir o orçamento ${q.code}?`)) delItem("quotes", q.id); }}><Trash2 size={13} />Excluir</button>
                      </div>
                    )}
                  </div>
                </div>
                {isOpen && (
                  <div className="or-exp">
                    <div className="or-panel or-itens">
                      <div className="or-ph"><ReceiptIc size={15} />ITENS DO ORÇAMENTO</div>
                      <div className="or-tbl">
                        <div className="hd"><span>Produto</span><span>Cor / variação</span><span>Qtd</span><span>Unit.</span><span>Total</span></div>
                        {its.map((it) => (
                          <div key={it.id} className="ln">
                            <span className="nm">{thumb(it, true)}<span><b>{itemName(it)}</b>{it.fromStock ? <small>{stockTxt(it)}</small> : null}</span></span>
                            <span className="cor" data-l="Cor">{itemCor(it) || "—"}</span>
                            <span className="n" data-l="Qtd">{fmtN(it.qty)}</span>
                            <span className="n" data-l="Unit.">{fmt(num(it.unitPrice))}</span>
                            <span className="n t" data-l="Total">{fmt(num(it.qty) * num(it.unitPrice))}</span>
                          </div>
                        ))}
                        {its.length === 0 && <div className="ln vazio"><span>Sem itens</span></div>}
                        {disc > 0 && <>
                          <div className="ln sub"><span>Subtotal</span><span /><span /><span /><span className="n">{fmt(sub)}</span></div>
                          <div className="ln sub"><span>Desconto</span><span /><span /><span /><span className="n o">−{fmt(disc)}</span></div>
                        </>}
                      </div>
                      <div className="or-total"><span>Total da proposta</span><b>{fmt(quoteTotal(q))}</b></div>
                      {q.notes && <div className="neo-qnote">Obs.: {q.notes}</div>}
                    </div>
                    <div className="or-panel or-tempo">
                      <div className="or-ph"><ClockIc size={15} />LINHA DO TEMPO</div>
                      {timeline(q, st, nOrders)}
                      <div className="or-foot">
                        <div><CalendarIc size={15} /><span>Prazo de entrega: <b>{q.deadline ? fmtDate(q.deadline) : "não definido"}</b></span></div>
                        {q.validUntil && st !== "Aprovado" && <div><ClockIc size={15} /><span>Validade: <b>{fmtDate(q.validUntil)}</b></span></div>}
                      </div>
                      {st === "Pendente" && <div className="neo-oacts left">
                        <button className="neo-bg2 wa" disabled={!(c && c.phone)} title={c && c.phone ? "Mensagem de acompanhamento pronta no WhatsApp" : "Cadastre o telefone do cliente para usar"} onClick={() => { if (waOpen(c.phone, remindMsg(q))) quoteEvent(q, "reminder"); }}><WaIc size={13} />Lembrar cliente</button>
                      </div>}
                    </div>
                  </div>
                )}
              </div>
            </Reveal>
          );
        })}
        </>}
      <Pager total={list.length} page={curPage} per={PER} setPage={setQPage} />
    </div>
  );
}

export function QuoteModal({ item, novo, presetClient, presetProject }) {
  const { activeProjects, availableQty, backlogHours, data, estimateDeadline, filMap, filOptionsFor, kitLines, kitMap, nextQuoteCode, notify, orderUnitCost, prodQty, projMap, projSlots, quoteHours, quoteTotal, refPrice, reservedQty, saveItem, setModal } = useApp();
  const sugPrice = (p) => p ? (num(p.salePrice) > 0 ? num(p.salePrice).toFixed(2) : (num(p.cost) * (1 + num(data.settings.defaultMargin) / 100)).toFixed(2)) : "";
  const [f, setF] = useState(item ? { discount: 0, notes: "", ...item } : {
    id: uid(), code: nextQuoteCode(), date: todayISO(), clientId: presetClient || (data.clients[0] ? data.clients[0].id : ""),
    validUntil: addDays(todayISO(), num(data.settings.quoteValidityDays) || 7),
    items: [(() => { const p0 = (presetProject && projMap[presetProject]) || activeProjects[0]; return { id: uid(), projectId: p0 ? p0.id : "", desc: "", qty: 1, unitPrice: sugPrice(p0), auto: true }; })()],
    discount: 0, notes: "", deadline: "", status: "Pendente",
  });
  const setItem = (i, patch) => setF({ ...f, items: f.items.map((x, idx) => idx === i ? { ...x, ...patch, auto: false } : x) });
  const [kitPick, setKitPick] = useState(null);
  /* + Kit: coloca os itens do kit com o preco do kit dividido entre eles (fecha no centavo) */
  const addKit = (kid) => {
    const k = kitMap[kid]; if (!k) return;
    const lines = kitLines(k).map((x) => ({ projectId: x.p.id, qty: num(x.qty), ref: refPrice(x.p) }));
    const priced = num(k.price) > 0 ? splitKitPrice(lines, k.price) : lines.map((l) => ({ ...l, unitCents: Math.round(l.ref * 100) }));
    const novos = priced.map((l) => ({ id: uid(), projectId: l.projectId, desc: "", qty: l.qty, unitPrice: (l.unitCents / 100).toFixed(2), kitName: k.name, kitId: k.id }));
    /* orcamento novo com so a linha automatica (nao mexida) ou linha vazia: o kit substitui */
    const vazio = f.items.length === 1 && (f.items[0].auto || (!f.items[0].projectId && !f.items[0].desc && !num(f.items[0].unitPrice)));
    setF({ ...f, items: [...(vazio ? [] : f.items), ...novos] });
    setKitPick(null);
    /* sem aviso (toast) aqui: o aviso redesenha a tela e apagaria o orcamento em edicao */
  };
  const hrs = quoteHours(f);
  const est = estimateDeadline(hrs);
  const total = quoteTotal(f);
  return (
    <Modal title={item && !novo ? `Editar orçamento ${f.code}` : `Novo orçamento ${f.code}`} onClose={() => setModal(null)} wide>
      <Row cols={3}>
        <div><L>Cliente</L>
          <div style={{ display: "flex", gap: 8 }}>
            <Combo value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} placeholder="— sem cliente —"
              options={[{ value: "", label: "— sem cliente —" }].concat(data.clients.map((c) => ({ value: c.id, label: c.name, sub: c.phone || undefined })))} />
            <Btn small kind="ghost" title="Cadastrar cliente" style={{ whiteSpace: "nowrap" }} onClick={async () => {
              const n = await askText("Nome do novo cliente:");
              if (n && n.trim()) { const c = { id: uid(), name: n.trim(), phone: "", team: "", kids: "", niches: [], notes: "", createdAt: todayISO() }; saveItem("clients", c); setF((x) => ({ ...x, clientId: c.id })); }
            }}><Plus size={15} /></Btn>
          </div>
        </div>
        <div><L>Data</L><In type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        <div><L>Válido até</L><In type="date" value={f.validUntil} onChange={(e) => setF({ ...f, validUntil: e.target.value })} /></div>
      </Row>
      <div className="ch-field q-canal"><L>Canal (de onde veio o cliente)</L><ChannelPick value={f.channel || ""} onChange={(c) => setF({ ...f, channel: c })} /></div>
      <L>Itens do orçamento</L>
      {f.items.map((it, i) => {
        const p = projMap[it.projectId];
        return (
          <div key={it.id} style={{ display: "grid", gridTemplateColumns: "2fr 62px 100px 110px 110px 34px", gap: 8, marginBottom: 8, alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
              {p && (p.image
                ? <img src={fotoUrl(p.image)} alt="" style={{ width: 30, height: 30, objectFit: "cover", borderRadius: 6, border: "1px solid var(--t5)", flexShrink: 0, display: "block" }} />
                : <span style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid var(--t5)", background: "var(--t68)", flexShrink: 0, display: "block" }} />)}
              <div style={{ flex: 1, minWidth: 0 }}>
                <Combo value={it.projectId} onChange={(v) => { const np = projMap[v]; setItem(i, { projectId: v, unitPrice: it.unitPrice || sugPrice(np), filChoices: {} }); }} placeholder="— item avulso —"
                  options={[{ value: "", label: "— item avulso —" }].concat(activeProjects.map((x) => ({ value: x.id, label: x.name, sub: nichesText(x) || undefined })))} />
              </div>
            </div>
            <In type="number" min="1" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} title="Quantidade" />
            <In disabled title="Custo por peça (não editável)" value={p ? fmt(orderUnitCost(p, it.filChoices)) : "—"} style={{ background: "var(--t100)", color: "var(--t53)", textAlign: "right" }} />
            <In type="number" step="0.01" value={it.unitPrice} onChange={(e) => setItem(i, { unitPrice: e.target.value })} placeholder="R$ unit." title="Preço sugerido (editável)" />
            <div style={{ font: "600 13px 'JetBrains Mono',monospace", color: "var(--t7)", textAlign: "right" }}>{fmt(num(it.qty) * num(it.unitPrice))}</div>
            <button onClick={() => setF({ ...f, items: f.items.filter((_, idx) => idx !== i) })} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t251)" }}><Trash2 size={15} /></button>
            {!it.projectId && <In value={it.desc} onChange={(e) => setItem(i, { desc: e.target.value })} placeholder="Descrição do item avulso" style={{ gridColumn: "1 / -1" }} />}
            {it.kitName && <div style={{ gridColumn: "1 / -1", font: "600 11px Inter,sans-serif", color: "var(--t86)", marginTop: -4 }}>📦 parte do kit "{it.kitName}"</div>}
            {p && projSlots(p).length > 0 && (
              <div className="quote-colors" style={{ gridColumn: "1 / -1", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: -2 }}>
                {projSlots(p).map((s) => {
                  const cur = (it.filChoices || {})[s.key] || s.filamentId; const fl = filMap[cur];
                  return (
                    <div key={s.key} className="quote-color" style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 230, flex: projSlots(p).length > 1 ? "1 1 230px" : "0 1 320px" }}>
                      <span style={{ font: "600 11px Inter,sans-serif", color: "var(--t53)", whiteSpace: "nowrap" }}>{projSlots(p).length > 1 ? s.label : "Cor"}</span>
                      <ColorDot hex={fl ? fl.colorHex : ""} size={13} />
                      <div style={{ flex: 1 }}><Combo value={cur} onChange={(v) => setItem(i, { filChoices: { ...(it.filChoices || {}), [s.key]: v } })} placeholder="— cor —" options={filOptionsFor(p)} /></div>
                    </div>
                  );
                })}
              </div>
            )}
            {p && (() => {
              const sug = num(sugPrice(p)); const atual = num(it.unitPrice); const lucro = atual - orderUnitCost(p, it.filChoices);
              return (
                <div style={{ gridColumn: "1 / -1", display: "flex", gap: 12, flexWrap: "wrap", font: "400 11px Inter,sans-serif", color: "var(--t53)", marginTop: -4 }}>
                  <span>sugestão com margem {data.settings.defaultMargin}%: <b style={{ color: "var(--t243)" }}>{fmt(sug)}</b></span>
                  {Math.abs(atual - sug) > 0.005 && <a onClick={() => setItem(i, { unitPrice: sugPrice(p) })} style={{ color: "#14A6A4", cursor: "pointer", fontWeight: 600 }}>usar sugerido</a>}
                  <span>lucro/pç: <b style={{ color: lucro >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(lucro)}</b></span>
                </div>
              );
            })()}
            {p && prodQty(p.id) > 0 && (() => {
              const avail = availableQty(p.id, f.id);
              const enough = num(it.qty) <= avail;
              const can = avail > 0;
              return (
                <div style={{ gridColumn: "1 / -1", background: it.fromStock ? "var(--t90)" : "var(--t72)", border: `1px dashed ${it.fromStock ? "var(--t173)" : "var(--t31)"}`, borderRadius: 10, padding: "8px 11px", marginTop: -2 }}>
                  <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: can ? "pointer" : "default", opacity: can || it.fromStock ? 1 : .75 }}>
                    <input type="checkbox" className="stk-chk" checked={!!it.fromStock} disabled={!can && !it.fromStock} onChange={(e) => setItem(i, { fromStock: e.target.checked })} />
                    <span style={{ font: "400 12px Inter,sans-serif", color: "var(--t69)" }}>
                      ✔ Você tem <b>{fmtN(prodQty(p.id))} un em estoque</b>{reservedQty(p.id, f.id) > 0 ? ` (${fmtN(avail)} disponível — o restante já está reservado em outros orçamentos)` : ""}. <b style={{ color: "var(--t86)" }}>Reservar do estoque (pronta entrega)?</b>
                      {!can && <span style={{ color: "var(--t251)" }}> — nada disponível agora</span>}
                      {can && !enough && <span className="stk-split" style={{ display: "block", marginTop: 4, color: it.fromStock ? "var(--t6)" : "var(--t243)" }}>→ <b>{fmtN(avail)} sai do estoque</b> (pronta entrega) + <b>{fmtN(num(it.qty) - avail)} vai para produção</b></span>}
                    </span>
                  </label>
                </div>
              );
            })()}
          </div>
        );
      })}
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
        <Btn small kind="ghost" onClick={() => setF({ ...f, items: [...f.items, { id: uid(), projectId: "", desc: "", qty: 1, unitPrice: "" }] })}><Plus size={13} />Adicionar item</Btn>
        {(data.kits || []).length > 0 && (kitPick === null
          ? <Btn small kind="ghost" className="add-kit" onClick={() => setKitPick("")}><Package size={13} />+ Kit</Btn>
          : <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 280 }}>
              <div style={{ flex: 1 }}><Combo value={kitPick} onChange={(v) => addKit(v)} placeholder="Escolher kit…"
                options={(data.kits || []).filter((k) => k.active !== false).map((k) => ({ value: k.id, label: k.name, sub: num(k.price) > 0 ? fmt(k.price) : "sem preço" }))} /></div>
              <Btn small kind="ghost" onClick={() => setKitPick(null)}><XIc size={13} /></Btn>
            </div>)}
      </div>
      <Row cols={3}>
        <div><L>Desconto (R$)</L><In type="number" step="0.01" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /></div>
        <div><L>Prazo de entrega</L>
          <In type="date" value={f.deadline || est.date} onChange={(e) => setF({ ...f, deadline: e.target.value })} />
          <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t53)", marginTop: 4 }}>Sugestão pela fila: ~{est.days} dia(s) ({fmtN(backlogHours, 1)}h na fila{data.printers.length > 1 ? ` dividida em ${data.printers.length} impressoras` : ""} + {fmtN(hrs, 1)}h deste orçamento)</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <L>Total</L>
          <div style={{ font: "700 24px 'Space Grotesk',sans-serif", color: "var(--t7)" }}>{fmt(total)}</div>
        </div>
      </Row>
      <Row cols={1}><div><L>Observações (aparecem no PDF)</L><In value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="ex: 50% de entrada para iniciar a produção" /></div></Row>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={f.items.length === 0} onClick={() => {
          const items = f.items.map((it) => { const av = it.fromStock ? availableQty(it.projectId, f.id) : 0; const { stockQty, ...rest } = it; return it.fromStock && av > 0 ? { ...rest, stockQty: Math.min(num(it.qty), av) } : { ...rest, fromStock: false }; });
          saveItem("quotes", { ...f, items, deadline: f.deadline || est.date });
          setModal(null); notify(item && !novo ? "Orçamento atualizado" : `Orçamento ${f.code} criado`);
        }}>Salvar orçamento</Btn>
      </div>
    </Modal>
  );
}

export function PixModal({ refTxt, clientId, valor }) {
  const { cliMap, notify, setModal, storePix } = useApp();
  const px = storePix();
  const c = cliMap[clientId];
  const total = Math.round(num(valor) * 100) / 100;
  /* v5.29: o QR já sai com o valor. Total, metade (sinal), outro valor ou sem valor. */
  const [modo, setModo] = useState(total > 0 ? "total" : "sem");
  const [outro, setOutro] = useState("");
  const val = modo === "total" ? total : modo === "metade" ? Math.round(total * 50) / 100 : modo === "outro" ? Math.round(num(String(outro).replace(",", ".")) * 100) / 100 : 0;
  const payload = pixPayload(px, val);
  const fileName = "PIX_" + String(refTxt || "PrintAR").replace(/[^A-Za-z0-9-]+/g, "_").replace(/_+$/, "") + ".png";
  const copy = (txt, msg) => { try { navigator.clipboard.writeText(txt).then(() => notify(msg), () => notify(msg)); } catch (e) { notify(msg); } };
  const baixar = async () => {
    const url = await pixArtPNG(px, refTxt, LOGO_DOC, val);
    if (!url) { notify("Não foi possível gerar a imagem neste navegador."); return; }
    const a = document.createElement("a"); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
    notify("Imagem do PIX baixada — anexe no WhatsApp do cliente.");
  };
  const digits = c && c.phone ? String(c.phone).replace(/\D/g, "") : "";
  const first = c && c.name ? c.name.trim().split(" ")[0] : "";
  const msg = `Olá${first ? " " + first : ""}! Segue a chave PIX para pagamento${refTxt ? ` (${refTxt})` : ""}:\n\n${val > 0 ? `*Valor:* ${fmt(val)}${modo === "metade" ? " (sinal de 50%)" : ""}\n` : ""}*Chave (${PIX_TYPES[px.type]}):* ${pixKeyDisplay(px)}\n*Favorecido:* ${px.name}\n\nOu use o PIX copia e cola${val > 0 ? " (já com o valor)" : ""}:\n${payload}\n\nQualquer dúvida, estou à disposição! 🧡`;
  const ops = [...(total > 0 ? [["total", `Total ${fmt(total)}`], ["metade", `Sinal 50% ${fmt(Math.round(total * 50) / 100)}`]] : []), ["outro", "Outro valor"], ["sem", "Sem valor"]];
  return (
    <Modal title="Cobrança via PIX" onClose={() => setModal(null)}>
      <div className="pix-vals">
        <span className="pix-vals-l">Valor no QR</span>
        {ops.map(([k, lb]) => <button key={k} type="button" data-pix-op={k} className={"pix-op" + (modo === k ? " on" : "")} onClick={() => setModo(k)}>{lb}</button>)}
        {modo === "outro" && <input className="pix-outro" inputMode="decimal" placeholder="0,00" autoFocus value={outro} onChange={(e) => setOutro(e.target.value)} />}
      </div>
      <div className="pix-art" style={{ background: "#fff", borderRadius: 14, padding: "22px 20px 16px", textAlign: "center", maxWidth: 360, margin: "0 auto 14px", color: "#22302F" }}>
        <img src={LOGO_DOC} alt="" style={{ width: 170, height: "auto", display: "block", margin: "0 auto 10px" }} />
        <div style={{ font: "700 21px 'Space Grotesk',sans-serif", color: "#0A6E6D" }}>Pagamento via PIX</div>
        <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t3)", marginBottom: val > 0 ? 2 : 10 }}>{val > 0 ? "Escaneie o QR no app do seu banco" : "Escaneie o QR no app do seu banco e informe o valor"}</div>
        {val > 0 && <div className="pix-valor" style={{ font: "700 24px 'Space Grotesk',sans-serif", color: "#22302F", marginBottom: 8 }}>{fmt(val)}</div>}
        <div style={{ display: "inline-block", border: "1px solid #D3DEDE", borderRadius: 8, padding: 4 }}><QRSvg text={payload} size={200} /></div>
        <div style={{ font: "600 11px Inter,sans-serif", color: "var(--t3)", marginTop: 10 }}>Chave PIX ({PIX_TYPES[px.type]})</div>
        <div className="pix-key-show" style={{ font: "700 17px 'JetBrains Mono',monospace", color: "#22302F" }}>{pixKeyDisplay(px)}</div>
        <div style={{ font: "400 12.5px Inter,sans-serif", color: "#45565A", marginTop: 4 }}>Favorecido: {px.name}</div>
        {refTxt && <div className="pix-ref" style={{ font: "400 11px Inter,sans-serif", color: "var(--t257)", marginTop: 2 }}>Ref.: {refTxt}</div>}
        <div style={{ height: 5, background: "linear-gradient(90deg,#0D8B8A 0%,#0D8B8A 62%,#F47A20 62%,#F47A20 100%)", borderRadius: 99, marginTop: 12 }} />
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        <Btn onClick={baixar}><DownloadIc size={15} />Baixar imagem</Btn>
        <Btn kind="ghost" onClick={() => copy(pixKeyNormalized(px), "Chave PIX copiada")}><CopyIc size={14} />Copiar chave</Btn>
        <Btn kind="ghost" onClick={() => copy(payload, "PIX copia e cola copiado")}><CopyIc size={14} />Copiar "copia e cola"</Btn>
        <Btn kind="ghost" style={{ color: "var(--t286)", borderColor: "var(--t287)" }} onClick={() => window.open((digits ? `https://wa.me/${digits.length >= 12 ? digits : "55" + digits}` : "https://wa.me/") + "?text=" + encodeURIComponent(msg), "_blank")}><WhatsIc size={14} />{digits ? "WhatsApp do cliente" : "Abrir WhatsApp"}</Btn>
      </div>
      <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t4)", textAlign: "center", marginTop: 10 }}>O WhatsApp não anexa imagens por link: baixe a imagem e anexe na conversa — a mensagem pronta já leva a chave e o copia e cola.</div>
    </Modal>
  );
}

export function PrintQuoteDoc({ quote }) {
  const { cliMap, colorName, data, filMap, itemColorsLine, projMap, quoteTotal, setModal, stockTxt, storePix } = useApp();
  const c = cliMap[quote.clientId];
  // so reserva a coluna de foto se pelo menos um item do orcamento tiver capa
  const hasPhotos = (quote.items || []).some((it) => projMap[it.projectId] && projMap[it.projectId].image);
  return (
    <PrintFrame title={`Orçamento ${quote.code}`} onClose={() => setModal(null)}>
      <DocHeader docTitle="ORÇAMENTO" docCode={quote.code} />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 18, font: "400 12.5px Inter,sans-serif", color: "#45565A", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div style={{ font: "700 16px 'Space Grotesk',sans-serif", color: "#22302F", marginBottom: 4 }}>Olá, {c ? c.name : (quote.clientName || "tudo bem")}!</div>
          <div style={{ font: "400 12.5px Inter,sans-serif", color: "#45565A", lineHeight: 1.55, maxWidth: 430 }}>
            Agradecemos pela confiança na {data.storeInfo.name || "PrintAR 3D"}. Preparamos este orçamento especialmente para você. Confira os detalhes abaixo e, se tiver qualquer dúvida, estamos à disposição para ajudar.
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div>Emitido em <b>{fmtDate(quote.date)}</b></div>
          <div>Válido até <b>{fmtDate(quote.validUntil)}</b></div>
          {quote.deadline && <div>Prazo estimado de entrega: <b>{fmtDate(quote.deadline)}</b></div>}
        </div>
      </div>
      <table style={{ marginBottom: 6 }}>
        <thead><tr><th>Item</th><th style={{ textAlign: "center" }}>Qtd</th><th style={{ textAlign: "right" }}>Valor unit.</th><th style={{ textAlign: "right" }}>Subtotal</th></tr></thead>
        <tbody>
          {(quote.items || []).map((it) => {
            const p = projMap[it.projectId];
            return (
              <tr key={it.id}>
                <td style={{ fontWeight: 600 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {hasPhotos && (
                      p && p.image
                        ? <img src={p.image} alt="" style={{ width: 46, height: 46, objectFit: "cover", borderRadius: 7, border: "1px solid #D3DEDE", flexShrink: 0, display: "block" }} />
                        : <span style={{ width: 46, height: 46, borderRadius: 7, border: "1px solid #E3EAEA", background: "#F2F7F7", flexShrink: 0, display: "block" }} />
                    )}
                    <div><span>{it.desc || (p ? p.name : "Item")}{it.kitName && <span style={{ font: "500 10.5px Inter,sans-serif", color: "var(--t257)" }}> · Kit {it.kitName}</span>}{it.fromStock && <span style={{ background: "#F47A20", color: "#fff", borderRadius: 999, padding: "1.5px 8px", font: "700 9.5px Inter,sans-serif", marginLeft: 7, letterSpacing: ".04em", verticalAlign: "middle" }}>{stockTxt(it).toUpperCase()}</span>}</span>
                      {p && itemColorsLine(p, it.filChoices, true)}
                      {!p && (it.quickFils || []).length > 0 && <div className="q-qcolors" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 3, font: "500 11px Inter,sans-serif", color: "#45565A" }}>{(it.quickFils.length > 1 ? "Cores: " : "Cor: ")}{it.quickFils.map((x, i) => { const fl = filMap[x.filamentId]; return <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><ColorDot hex={fl && fl.colorHex} size={10} />{colorName(fl)}</span>; })}</div>}
                    </div>
                  </div>
                </td>
                <td style={{ textAlign: "center" }}>{fmtN(it.qty)}</td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{fmt(it.unitPrice)}</td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>{fmt(num(it.qty) * num(it.unitPrice))}</td>
              </tr>
            );
          })}
          {num(quote.discount) > 0 && <tr><td colSpan={3} style={{ textAlign: "right" }}>Desconto</td><td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", color: "var(--t283)" }}>−{fmt(quote.discount)}</td></tr>}
        </tbody>
      </table>
      <div style={{ display: "flex", justifyContent: quote.pix && pixReady(storePix()) ? "space-between" : "flex-end", alignItems: "flex-start", gap: 16, marginTop: 8 }}>
        {quote.pix && pixReady(storePix()) && (() => {
          const px = storePix();
          return (
            <div className="pdf-pix" style={{ display: "flex", gap: 12, alignItems: "center", border: "1px solid #D3DEDE", borderRadius: 10, padding: 10, breakInside: "avoid" }}>
              <QRSvg text={pixPayload(px, quoteTotal(quote))} size={112} />
              <div style={{ font: "400 11.5px Inter,sans-serif", color: "#45565A", lineHeight: 1.55 }}>
                <div style={{ font: "700 14px 'Space Grotesk',sans-serif", color: "#0A6E6D" }}>Pague com PIX</div>
                <div>Chave ({PIX_TYPES[px.type]}): <b style={{ fontFamily: "'JetBrains Mono',monospace", color: "#22302F" }}>{pixKeyDisplay(px)}</b></div>
                <div>Favorecido: <b>{px.name}</b></div>
                <div style={{ color: "var(--t257)", fontSize: 10.5 }}>{quoteTotal(quote) > 0 ? `O QR já vem com o valor de ${fmt(quoteTotal(quote))}.` : "Escaneie o QR no app do seu banco e informe o valor."}</div>
              </div>
            </div>
          );
        })()}
        <div style={{ background: "var(--t28)", color: "var(--t37)", borderRadius: 10, padding: "10px 22px", textAlign: "right" }}>
          <div style={{ font: "600 10.5px Inter,sans-serif", color: "var(--t288)", textTransform: "uppercase", letterSpacing: ".08em" }}>Total do orçamento</div>
          <div style={{ font: "700 24px 'Space Grotesk',sans-serif" }}>{fmt(quoteTotal(quote))}</div>
        </div>
      </div>
      {quote.notes && <div style={{ marginTop: 18, background: "#F2F7F7", border: "1px solid #D8E8E8", borderRadius: 10, padding: "10px 14px", font: "400 12.5px Inter,sans-serif", color: "#45565A" }}><b>Observações:</b> {quote.notes}</div>}
      <DocFooter />
    </PrintFrame>
  );
}
