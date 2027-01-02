/* v5.39: tela Comando como o escritório da PrintAR em 3D.
   A sala (desenho) fica em ui/escritorio-cena.js; aqui ficam os dados, os painéis e os botões. */
import { fmt, fmtDate, fmtN, fotoUrl, num, todayISO, useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { LOGO_NAV, LOGO_NAV_L } from "../base/cores-kits.jsx";
import { useApp } from "../contexto.jsx";
import { carregarThree, criarEscritorio } from "../ui/escritorio-cena.js";
import { PhotoPrinter } from "../ui/comando-pecas.jsx";
import { filHumor } from "../ui/mascote.jsx";
import { isFilLow } from "../base/acabamentos.js";
import { CommandCenter, PrinterQueueBoard } from "./comando.jsx";
import { PainelSite, resumoSite } from "./escritorio-site.jsx";
import { fotoDoSite } from "../base/site.js";

const SETORES = [["geral", "Visão geral"], ["imp", "Impressoras"], ["fil", "Filamentos"], ["tar", "Tarefas"], ["cli", "Clientes"], ["ven", "Vendas"], ["cxa", "Caixa"], ["site", "Site"], ["pro", "Produtos"], ["exp", "Lista de espera"], ["mat", "Embalagens"]];
const TITULO = { ...Object.fromEntries(SETORES), cli: "Melhores clientes", cxa: "A receber", fil0: "Recados do Fil" };
const DINHEIRO = ["cli", "ven", "cxa"];
const Ln = ({ a, b, c }) => <div className="esc-ln"><span>{a}</span><b className={c || ""}>{b}</b></div>;
const Barra = ({ pct, tom }) => <div className="esc-bar"><i className={tom || ""} style={{ width: Math.max(0, Math.min(100, pct)) + "%" }} /></div>;

export function Escritorio({ pecas, periodo, nomePeriodo, clientes, produtos, vendas, diasMes, meta, maquinas, onClassico }) {
  const { animPref, assistantTips, canMoney, canTab, changeTheme, cliMap, colorName, data, fmtDM, fmtDur, isPartsProj, last6, lowMaterials, lowStock, modal, monthRevenue, notify, partPrinted, pendingOrdersList, printedOf, printerJob, printerQueue, printingJob, prodQty, projMap, projName, salesOrders, saveState, setModal, setTab, site: siteReal, startPrinting, stopPrinting, stockTotal, theme, unpaidSales } = useApp();
  const raiz = useRef(null), canvas = useRef(null), pontos = useRef(null), jan = useRef(null), linha = useRef(null), mapaImg = useRef(null), mapaCaixa = useRef(null), dica = useRef(null), kpis = useRef(null), painel = useRef(null), nav = useRef(null), corpo = useRef(null);
  const cena = useRef(null), agora = useRef({});
  const [pronta, setPronta] = useState(false);
  const [sel, setSel] = useState({ id: "geral", item: null, ponto: null });
  const [aberto, setAberto] = useState(false); /* celular: painel que sobe de baixo */
  const [fala, setFala] = useState(null), falas = useRef(0), balaoRef = useRef(null), presa = useRef(false); /* balão do Fil */
  const [ajuda, setAjuda] = useState(() => { try { return !localStorage.getItem("gestor3d-sala-ajuda"); } catch (e) { return true; } }); /* dica do mouse: some depois do primeiro uso */
  const [janela, setJanela] = useState(true);
  const [, bate] = useState(0);
  useEffect(() => { const t = setInterval(() => bate((x) => x + 1), 20000); return () => clearInterval(t); }, []);
  const tem = (id) => id === "site" ? canTab("site") : canMoney || !DINHEIRO.includes(id);
  /* cópia de teste não tem nuvem: lá o build cria window.__siteExemplo (tools/build_teste.js). No oficial isso não existe */
  const exemplo = window.__siteExemplo, site = exemplo ? { ...exemplo, pecas: data.projects.filter((p) => p.active !== false).sort((a, b) => !!b.image - !!a.image).slice(0, 26).map((p, i) => ({ id: p.id, nome: p.name, publicado: i < 24, fotos: p.image ? { frente: p.id } : {} })) } : siteReal;
  const abre = (id, item = null, ponto = null) => { if (!tem(id)) return; setSel({ id, item, ponto }); setJanela(true); setAberto(id !== "geral"); };

  /* ---- dados que a sala mostra ---- */
  const q = printerQueue();
  const trab = data.printers.map((p, i) => { const c = q.cols[i]; return { p, c, pj: printingJob(p.id), j: c ? printerJob(c) : null }; });
  const estoque = data.products.filter((x) => num(x.qty) > 0 && projMap[x.projectId]).map((x) => ({ id: x.projectId, n: projMap[x.projectId].name, q: num(x.qty), foto: projMap[x.projectId].image }));
  /* lista de espera: um pedido por linha, na ordem da entrega. O que está imprimindo agora sai da conta; o que falta do mesmo pedido continua esperando */
  const hoje = todayISO();
  const espera = (() => {
    const m = new Map();
    [...q.cols, q.none].forEach((c) => c.items.forEach((it) => {
      const o = it.o; let h = it.hours, n = Math.max(0, num(o.qty) - printedOf(o));
      if (o.quickQ) { if (it.run) return; n = num(o.qty); }
      else if (it.parts) {
        if (it.run) { h = 0; it.pids.forEach((id) => { const pt = it.p.parts.find((x) => x.id === id), r = (o.printing || []).find((x) => x.partId === id); h += num(pt.hours) * Math.max(0, num(o.qty) - partPrinted(o, id) - (r ? Math.max(1, num(r.qty)) : 0)); }); if (h <= 0) return; }
      } else {
        const naMaq = (o.printing || []).reduce((s, x) => s + Math.max(1, num(x.qty)), 0);
        n = Math.max(0, n - naMaq); if (n <= 0) return; h = (it.p ? num(it.p.hours) : 0) * n;
      }
      const e = m.get(o.id) || { o, n, h: 0, imps: [], aperto: false };
      e.h += h; e.aperto = e.aperto || it.late;
      const nome = c.pr ? c.pr.name : "sem impressora"; if (!e.imps.includes(nome)) e.imps.push(nome); m.set(o.id, e);
    }));
    return [...m.values()].map((e) => ({ ...e, atrasado: !!(e.o.dueDate && e.o.dueDate < hoje) })).sort((a, b) => ((a.o.dueDate || "9999") + a.o.date < (b.o.dueDate || "9999") + b.o.date ? -1 : 1));
  })();
  const nomeFila = (e) => String(projName(e.o)).trim() + (e.n > 1 ? ` × ${fmtN(e.n)}` : "");
  const subFila = (e) => [cliMap[e.o.clientId] ? cliMap[e.o.clientId].name : e.o.dest === "estoque" ? "para estoque" : "", e.imps.join(" + ")].filter(Boolean).join(" · ");
  const horasFila = (e) => e.h > 0 ? `~${fmtN(e.h, 1)} h` : "sem tempo";
  const entFila = (e) => e.o.dueDate ? (e.atrasado ? "atrasado " : "entrega ") + fmtDM(e.o.dueDate) : "sem data";
  const tips = assistantTips(q).filter((t) => canMoney || !["pay", "fix"].includes(t.k));
  const humor = filHumor(tips[0]);
  const paraSala = {
    fil: data.filaments.map((f) => ({ id: f.id, n: String(f.name).trim(), c: f.colorHex || "#8FA3A5", g: Math.round(num(f.stockG)), q: num(f.qtyG) || 1000, low: isFilLow(f, data.settings) })),
    imp: trab.slice(0, 2).map(({ p, pj, j }) => ({ id: p.id, n: p.name, on: !!pj, pct: pj ? Math.round(pj.pct * 100) : 0, cor: (pj && pj.colors[0]) || "#14A6A4", cores: pj && pj.colors.length ? pj.colors.slice(0, 4) : ["#14A6A4"], forma: pj ? pj.shape : "", fila: !!j })),
    tar: (data.tasks || []).filter((t) => !t.done).slice().sort((a, b) => num(a.pos) - num(b.pos)).map((t) => ({ t: t.text, k: ({ orc: "Orçamento", resp: "Responder", imp: "Imprimir", ent: "Entregar", cob: "Cobrar", comp: "Comprar" })[t.type] || "Tarefa" })),
    cli: canMoney ? clientes.slice(0, 5).map((x) => ({ n: x.name, v: fmt(x.v) })) : [], semDinheiro: !canMoney,
    tv: canMoney ? { titulo: "Vendas · " + String(nomePeriodo).toLowerCase(), total: fmt(vendas.rev), sub: `${vendas.sales.length} venda${vendas.sales.length === 1 ? "" : "s"}`, meses: last6.map((m) => ({ m: String(m.mes).replace(".", ""), v: num(m.Faturamento) })) } : null,
    site: canTab("site") ? resumoSite(site) : null, fila: pendingOrdersList.length, humor, espera: { l: espera.slice(0, 5).map((e) => ({ n: nomeFila(e), sub: subFila(e), ent: entFila(e), tempo: horasFila(e), late: e.atrasado || e.aperto })), n: espera.length, imp: trab.filter((x) => x.pj).length, h: fmtN(espera.reduce((s, e) => s + e.h, 0), 0), atr: espera.filter((e) => e.atrasado).length },
  };
  const prontas = trab.filter((x) => x.pj && x.pj.hours > 0 && x.pj.left <= 0); /* impressão que já deve ter terminado: é o recado mais urgente */
  agora.current = { abre, tem, modal, fotoSite: (id) => exemplo ? fotoUrl((projMap[id] || {}).image) : fotoDoSite(id), temFala: prontas.length + tips.length + lowMaterials.length > 0 };
  const chave = JSON.stringify(paraSala);

  useEffect(() => {
    let vivo = true;
    carregarThree().then((T) => {
      if (!vivo || !canvas.current) return;
      const cel = () => window.matchMedia("(max-width:980px)").matches; /* mesmo limite do estilo */
      cena.current = criarEscritorio(T, {
        canvas: canvas.current, pontos: pontos.current, cel, parado: animPref === "off", logo: LOGO_NAV, fotoSite: (id) => agora.current.fotoSite(id), pausa: () => !!agora.current.modal,
        balao: () => balaoRef.current, temFala: () => agora.current.temFala, falaPresa: () => presa.current, onFala: (v) => { presa.current = false; setFala(v ? falas.current++ : null); },
        onMexeu: () => { try { localStorage.setItem("gestor3d-sala-ajuda", "1"); } catch (e) {} setAjuda(false); },
        area: () => cel()
          ? { l: 0, r: 0, t: kpis.current.offsetHeight + 8, b: painel.current.classList.contains("v") ? painel.current.offsetHeight : 62 }
          : { l: 14, r: painel.current.offsetWidth + 30, t: kpis.current.offsetHeight + 26, b: 78 },
        janela: () => jan.current, linha: () => linha.current, mapa: () => ({ img: mapaImg.current, caixa: mapaCaixa.current }),
        tem: (id) => agora.current.tem(id), onAbre: (id, item, ponto) => agora.current.abre(id, item, ponto),
        onDica: (t, x, y) => { const d = dica.current; if (!d) return; d.style.opacity = t ? 1 : 0; if (t) { d.textContent = t; d.style.transform = `translate(${x + 14}px,${y + 16}px)`; } },
      });
      raiz.current.__cena = cena.current;
      setPronta(true);
    }).catch((er) => { console.warn("Escritório 3D:", er && er.message); if (vivo) { notify("Não consegui abrir o escritório 3D neste aparelho. Mostrando o Comando clássico."); onClassico("classico", true); } });
    return () => { vivo = false; if (cena.current) cena.current.fim(); cena.current = null; };
  }, []);
  useEffect(() => { if (cena.current) cena.current.dados(JSON.parse(chave)); }, [chave, pronta]);
  useEffect(() => { if (cena.current) cena.current.tema(theme !== "light"); }, [theme, pronta]);
  useEffect(() => { if (cena.current) cena.current.vai(sel.id, sel.item, sel.ponto); if (corpo.current) corpo.current.scrollTop = 0; const n = nav.current, b = n && n.querySelector(".on"); if (b) n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" }); }, [sel, pronta, aberto]);
  useEffect(() => { const f = (e) => { if (e.key === "Escape" && !modal) agora.current.abre("geral"); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [modal]);

  /* ---- painéis ---- */
  const setores = SETORES.filter(([id]) => tem(id));
  const receber = unpaidSales.reduce((s, o) => s + num(o.price), 0);
  const porCliente = Object.values(unpaidSales.reduce((m, o) => { const k = o.clientId || "_"; m[k] = m[k] || { k, v: 0, n: 0, d: o.date }; m[k].v += num(o.price); m[k].n++; if (o.date < m[k].d) m[k].d = o.date; return m; }, {})).sort((a, b) => (a.d < b.d ? -1 : 1));
  const orcAbertos = (data.quotes || []).filter((x) => x.status === "Pendente").length;
  const imprimindo = trab.filter((x) => x.pj).length;
  const filas = data.filaments.slice().sort((a, b) => num(a.stockG) / Math.max(1, num(a.qtyG)) - num(b.stockG) / Math.max(1, num(b.qtyG)));
  const Ir = ({ id, children }) => canTab(id) ? <button className="esc-bt s" onClick={() => setTab(id)}>{children}</button> : null;

  const cartaoImp = ({ p, pj, j }) => {
    const mq = maquinas.find((x) => x.p.id === p.id), desde = num(p.hoursUsed) - num(p.lastMaintH || 0), lim = num(data.settings.maintEveryH) || 300;
    const simples = j && !pj && projMap[j.o.projectId] && !isPartsProj(projMap[j.o.projectId]) && !j.o.quick;
    return (
      <div key={p.id} className="esc-imp" data-esc-imp={p.id}>
        <h3>{p.name}<small>{[p.brand, p.model].filter(Boolean).join(" ")}</small></h3>
        {pj && <div className="esc-anim"><PhotoPrinter job={{ colors: pj.colors, pct: pj.pct, shape: pj.shape }} /></div>}
        <div className="esc-cx">
          {pj ? <><small>Imprimindo agora</small><b>{projName(pj.o)}{pj.pt ? ` · ${pj.pt.name || "Parte"}` : ""}{pj.qty > 1 ? ` · ${fmtN(pj.qty)}×` : ""}</b><Barra pct={pj.pct * 100} /><em>{fmtN(pj.pct * 100, 0)}% · {pj.hours <= 0 ? "sem tempo cadastrado" : pj.left > 0 ? `faltam ~${fmtDur(pj.left)}` : "deve ter terminado, registre"}</em>{pj.fils.length > 0 && <div className="esc-cores">{pj.fils.slice(0, 4).map((f) => <span key={f.id}><i style={{ background: f.colorHex }} />{colorName(f)}</span>)}</div>}</>
            : j ? <><small>Parada, com pedido na fila</small><b>{projName(j.o)}{j.it.parts ? " · " + j.it.parts.join(", ") : ""}</b><em>~{fmtN(j.it.hours, 1)} h{j.it.finish ? ` · pronto ~${fmtDM(j.it.finish)}` : ""}</em></>
              : <><small>Situação</small><b>Livre</b><em>pronta para a fila</em></>}
        </div>
        <Ln a="Horas de uso" b={fmtN(p.hoursUsed, 1) + " h"} />
        <Ln a="Desde a manutenção" b={`${fmtN(desde, 1)} h de ${fmtN(lim)} h`} c={desde >= lim * 0.9 ? "lar" : ""} />
        {mq && canMoney && <><Ln a="Custo por hora" b={fmt(mq.custoHora)} /><Ln a="Já se pagou" b={fmtN(mq.paybackPct, 0) + "%"} />{mq.falta > 0 && <Ln a="Falta pagar" b={fmt(mq.falta)} />}</>}
        {pj && <button className="esc-bt" onClick={() => setModal(pj.quick ? { type: "quickDone", orderId: pj.o.id, printerId: p.id } : { type: "print", orderId: pj.o.id })}>Registrar impressão</button>}
        {pj && !pj.quick && <button className="esc-bt s" onClick={() => stopPrinting(pj.o, pj.x.partId)}>Parou de imprimir</button>}
        {simples && <button className="esc-bt" onClick={() => startPrinting(j.o, { printerId: p.id, qty: 1 })}>Comecei a imprimir</button>}
        {!pj && j && <button className="esc-bt s" onClick={() => setModal({ type: "print", orderId: j.o.id })}>Registrar impressão pronta</button>}
        {!pj && !j && <button className="esc-bt" onClick={() => setModal({ type: "quick" })}>Impressão avulsa</button>}
        <button className="esc-bt s" onClick={() => setModal({ type: "maint", item: p })}>Registrar manutenção</button>
      </div>
    );
  };
  const filSel = sel.id === "fil" && data.filaments.find((f) => f.id === sel.item);
  const proSel = sel.id === "pro" && projMap[sel.item];
  const conteudo = {
    geral: () => <>
      <h3>Caminho do pedido</h3>
      <div className="esc-flx">
        {canTab("orc") && <button onClick={() => setTab("orc")}><b>{orcAbertos}</b>orçamentos</button>}
        <button onClick={() => abre("exp")}><b>{pendingOrdersList.length}</b>em produção</button>
        <button onClick={() => abre("imp")}><b>{imprimindo}</b>imprimindo</button>
        {canMoney && <button onClick={() => abre("cxa")}><b>{porCliente.length}</b>a receber</button>}
      </div>
      <h3>Recados do Fil</h3><CommandCenter so="avisos" />
      {pecas.meta}{pecas.saude}
      {canMoney && <><h3>Últimas vendas</h3>{salesOrders.filter((o) => num(o.price) > 0).slice().sort((a, b) => ((a.date + (a.ts || "")) < (b.date + (b.ts || "")) ? 1 : -1)).slice(0, 5).map((o) => <div key={o.id} className="esc-li"><div><b>{projName(o)}</b><small>{fmtDM(o.date)} · {cliMap[o.clientId] ? cliMap[o.clientId].name : "sem cliente"}</small></div><span>{fmt(num(o.price))}</span></div>)}</>}
    </>,
    imp: () => { const l = trab.filter((x) => x.p.id === sel.item); return <>{trab.length === 0 && <div className="neo-tip">Cadastre suas impressoras em Configurações.</div>}{(l.length ? l : trab).map(cartaoImp)}{l.length > 0 && trab.length > 1 && <button className="esc-bt s" onClick={() => abre("imp")}>Ver todas as impressoras</button>}{!l.length && pecas.maquinas}</>; },
    fil: () => <>
      {filSel && <div data-esc-fil={filSel.id}><h3>{String(filSel.name).trim()}<small>{filSel.type}</small></h3><div className="esc-g2"><div className="esc-cx"><small>Restam</small><b className={isFilLow(filSel, data.settings) ? "lar" : ""}>{fmtN(filSel.stockG)} g</b></div><div className="esc-cx"><small>Comprado</small><b>{fmtN(filSel.qtyG)} g</b></div></div><Barra pct={num(filSel.stockG) / Math.max(1, num(filSel.qtyG)) * 100} tom={isFilLow(filSel, data.settings) ? "o" : ""} />
        <button className="esc-bt" onClick={() => setModal({ type: "buy", filamentId: filSel.id })}>Onde comprar</button><button className="esc-bt s" onClick={() => setModal({ type: "filament", restock: filSel })}>Repor estoque</button><button className="esc-bt s" onClick={() => setModal({ type: "filament", item: filSel })}>Editar</button></div>}
      <h3>Todos os carretéis<small>{fmtN(stockTotal / 1000, 2)} kg</small></h3>
      <div className="esc-fg">{filas.map((f) => <button key={f.id} className={(isFilLow(f, data.settings) ? "bx " : "") + (sel.item === f.id ? "on" : "")} style={{ "--c": f.colorHex || "#8FA3A5" }} onClick={() => abre("fil", f.id)}><i />{String(f.name).trim().replace(/^PLA /, "")}<small>{fmtN(f.stockG)} g</small></button>)}</div>
      <Ir id="stk">Abrir Estoque de Material</Ir>{pecas.consumo}
    </>,
    tar: () => <CommandCenter so="tarefas" />,
    cli: () => <>{pecas.periodo}{pecas.rankClientes}{sel.item != null && clientes[sel.item] && cliMap[clientes[sel.item].k] && <button className="esc-bt" onClick={() => setModal({ type: "clientDetail", item: cliMap[clientes[sel.item].k] })}>Ver ficha de {clientes[sel.item].name.split(" ")[0]}</button>}<Ir id="cli">Abrir Clientes</Ir></>,
    ven: () => <>{pecas.periodo}{pecas.kpis}{pecas.meta}{pecas.grafico}{pecas.nichos}{pecas.campeoes}<Ir id="fin">Abrir Financeiro</Ir></>,
    cxa: () => <><div className="esc-cx"><small>Total a receber</small><b className="lar">{fmt(receber)}</b><em>{porCliente.length ? `${porCliente.length} cliente${porCliente.length > 1 ? "s" : ""} em aberto` : "nada em aberto"}</em></div><h3>Quem falta pagar</h3>{porCliente.map((x) => <div key={x.k} className="esc-li"><div><b>{cliMap[x.k] ? cliMap[x.k].name : "Sem cliente"}</b><small>desde {fmtDate(x.d)}{x.n > 1 ? ` · ${x.n} pedidos` : ""}</small></div><span>{fmt(x.v)}</span></div>)}{porCliente.length > 0 && canTab("pen") && <button className="esc-bt" onClick={() => setTab("pen")}>Cobrar ou marcar como pago</button>}{pecas.saude}</>,
    pro: () => <>
      {proSel && <div data-esc-pro={proSel.id}><h3>{proSel.name}</h3>{proSel.image && <img className="esc-foto" src={fotoUrl(proSel.image)} alt="" />}<Ln a="No estoque" b={fmtN(prodQty(proSel.id)) + " un"} />{num(proSel.salePrice) > 0 && <Ln a="Preço de venda" b={fmt(num(proSel.salePrice))} />}<button className="esc-bt" onClick={() => setModal({ type: "sell", presetProjectId: proSel.id })}>Vender</button><button className="esc-bt s" onClick={() => setModal({ type: "projectView", item: proSel })}>Ver o projeto</button></div>}
      <h3>Prontos no estoque<small>{fmtN(estoque.reduce((s, x) => s + x.q, 0))} peças</small></h3>
      {estoque.length === 0 && <div className="neo-tip">Nenhum produto pronto no estoque.</div>}
      {estoque.slice().sort((a, b) => b.q - a.q).map((x) => <button key={x.id} className={"esc-li" + (sel.item === x.id ? " on" : "")} onClick={() => abre("pro", x.id)}>{x.foto && <img src={fotoUrl(x.foto)} alt="" loading="lazy" />}<div><b>{x.n}</b></div><span>{fmtN(x.q)} un</span></button>)}
      <Ir id="prod">Abrir Estoque de Produtos</Ir>{pecas.rankProdutos && <>{pecas.periodo}{pecas.rankProdutos}</>}
    </>,
    exp: () => <><h3>Próximas impressões<small>{espera.length} pedido{espera.length === 1 ? "" : "s"}</small></h3>{espera.length === 0 && <div className="neo-tip">Nada esperando impressão.</div>}{espera.map((e, i) => <button key={e.o.id} data-esc-espera={e.o.id} title="Registrar impressão" className="esc-li" onClick={() => setModal({ type: "print", orderId: e.o.id })}><i style={{ width: 28, height: 28, flex: "none", borderRadius: 99, display: "grid", placeItems: "center", font: "700 14px 'Space Grotesk',sans-serif", color: "#fff", background: e.atrasado || e.aperto ? "#C9560A" : "#0C7F7C" }}>{i + 1}</i><div><b>{nomeFila(e)}</b><small style={{ display: "block" }}>{subFila(e)}</small><small style={{ display: "block" }} className={e.atrasado || e.aperto ? "lar" : ""}>{entFila(e)}{e.aperto && !e.atrasado ? " · pode não dar tempo" : ""}</small></div><span>{horasFila(e)}</span></button>)}
      <h3>Organizar por impressora</h3><PrinterQueueBoard /><CommandCenter so="linha" /><Ir id="ped">Abrir Pedidos</Ir><Ir id="pen">Abrir Pendências</Ir></>,
    mat: () => <><h3>Materiais e embalagens<small>{lowMaterials.length ? `${lowMaterials.length} acabando` : "tudo em dia"}</small></h3>{data.materials.slice().sort((a, b) => num(a.stock) / Math.max(1, num(a.minStock)) - num(b.stock) / Math.max(1, num(b.minStock))).map((m) => { const low = lowMaterials.some((x) => x.id === m.id); return <button key={m.id} className="esc-li" onClick={() => setModal({ type: "buy", materialId: m.id })} title="Onde comprar"><div><b>{String(m.name).trim()}</b><small>mínimo {fmtN(m.minStock)} · onde comprar</small></div><span className={low ? "lar" : ""}>{fmtN(m.stock)} un</span></button>; })}<Ir id="stk">Abrir Estoque de Material</Ir></>,
    site: () => <PainelSite site={site} canMoney={canMoney} exemplo={!!exemplo} onAbrir={() => setTab("site")} />,
    fil0: () => <CommandCenter so="avisos" />,
  };
  const balao = () => {
    /* impressora não abre janelinha: ela cobria a animação, e o painel já mostra tudo */
    if (sel.id === "fil") return filSel ? [String(filSel.name).trim(), <><Ln a="Restam" b={fmtN(filSel.stockG) + " g"} /><Barra pct={num(filSel.stockG) / Math.max(1, num(filSel.qtyG)) * 100} tom={isFilLow(filSel, data.settings) ? "o" : ""} /></>] : ["Filamentos", <><Ln a="Carretéis" b={data.filaments.length} /><Ln a="Acabando" b={lowStock.length} c={lowStock.length ? "lar" : ""} /></>];
    if (sel.id === "cli") { const x = clientes[sel.item]; return x && [x.name, <><Ln a="Posição" b={sel.item + 1 + "º lugar"} /><Ln a="Comprou" b={fmt(x.v)} /><Ln a="Período" b={nomePeriodo} /></>]; }
    if (sel.id === "cxa") return ["A receber", <><Ln a="Total" b={fmt(receber)} c="lar" /><Ln a="Clientes" b={porCliente.length} /></>];
    return null;
  };
  const b = janela ? balao() : null;
  const claro = theme === "light";
  const tela = (
    <div className={"esc no-print" + (claro ? " claro" : "")} ref={raiz} style={saveState.ok ? null : { top: 64 }}>
      <canvas ref={canvas} aria-label="Escritório da PrintAR em 3D. Os botões de setor abrem as mesmas informações." />
      <svg className="esc-fio"><line ref={linha} /></svg><div ref={pontos} />
      {!pronta && <div className="esc-carga">Abrindo o escritório…</div>}
      <div className="esc-topo" ref={kpis}>
        <img className="esc-logo" src={claro ? LOGO_NAV_L : LOGO_NAV} alt="PrintAR 3D" />
        {canMoney && <button className="esc-k" onClick={() => abre("ven")}><b>{fmt(monthRevenue)}</b><small>faturado no mês</small></button>}
        {canMoney && meta > 0 && <button className="esc-k" onClick={() => abre("ven")}><b>{fmtN(monthRevenue / meta * 100, 0)}% da meta</b><small>{diasMes > 0 ? `faltam ${diasMes} dia${diasMes > 1 ? "s" : ""}` : "último dia"}</small></button>}
        {canMoney && <button className="esc-k" onClick={() => abre("cxa")}><b className="lar">{fmt(receber)}</b><small>a receber</small></button>}
        <button className="esc-k" onClick={() => abre("fil")}><b>{fmtN(stockTotal / 1000, 1)} kg</b><small>{lowStock.length ? `${lowStock.length} acabando` : "de filamento"}</small></button>
        <button className="esc-k" onClick={() => abre("imp")}><b>{imprimindo} de {data.printers.length}</b><small>imprimindo</small></button>
      </div>
      {ajuda && <div className="esc-ajuda">Arraste para mover · rodinha aproxima · botão direito gira</div>}
      <button className="esc-mapa" aria-label="Voltar para a sala inteira" onClick={() => abre("geral")}><img ref={mapaImg} alt="" /><i ref={mapaCaixa} /></button>
      <button className="esc-abre" onClick={() => setAberto(true)}>Ver painel</button>
      <nav className="esc-nav" aria-label="Setores"><div ref={nav} onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}>{setores.map(([id, n]) => <button key={id} data-setor={id} className={sel.id === id ? "on" : ""} onClick={() => abre(id)}>{n}</button>)}</div></nav>
      <aside className={"esc-dir" + (aberto ? " v" : "")} ref={painel}>
        <header><h2>{TITULO[sel.id]}</h2><button className="esc-x" aria-label="Fechar painel" onClick={() => { setAberto(false); if (sel.id !== "geral") setSel({ id: "geral", item: null, ponto: null }); }}>×</button></header>
        <div className="esc-corpo" ref={corpo} key={sel.id}>{conteudo[sel.id]()}</div>
        <footer><button onClick={() => changeTheme(claro ? "dark" : "light")}>{claro ? "☾ Noite" : "☀ Dia"}</button><button onClick={() => onClassico("classico")}>Comando clássico</button></footer>
      </aside>
      <div className={"esc-jan" + (b ? " v" : "")} data-v={b ? "1" : ""} ref={jan}>{b && <><header>{b[0]}<button aria-label="Fechar" onClick={() => setJanela(false)}>×</button></header><section>{b[1]}</section></>}</div>
      {fala != null && (() => { const x = fala < prontas.length ? prontas[fala] : null; return (
        <div className="esc-balao" role="status" ref={balaoRef} onMouseEnter={() => { presa.current = true; }} onMouseLeave={() => { presa.current = false; }}>
          <button className="fx" aria-label="Fechar recado" onClick={() => cena.current && cena.current.fil.faz("joinha")}>×</button>
          <span className="oi">{x ? "Terminou!" : ["Oi, tudo bem?", "Olha só isso", "Um lembrete"][fala % 3]}</span>
          {x ? <><div>A <b>{x.p.name}</b> já deve ter acabado <b>{projName(x.pj.o)}</b>.</div><button className="neo-go" onClick={() => abre("imp", x.p.id)}>Ver impressora</button></> : <CommandCenter so="fala" vez={Math.max(0, fala - prontas.length)} />}
        </div>); })()}
      <div className="esc-dica" ref={dica} />
    </div>
  );
  return ReactDOM.createPortal(tela, document.body);
}
