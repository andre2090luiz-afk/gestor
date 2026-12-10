/* Tela projetos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { PJ_UI } from "../base/acoes-historico.jsx";
import { CalcModal, calcChannelPrices } from "../base/calculadora.jsx";
import { ColorDot, ColorsEditor, PROJ_TAB, compressImage, hasNiche, nichesText, projNiches } from "../base/cores-kits.jsx";
import { AlertTriangle, Boxes, CalculatorIc, CheckCircle2, ClockIc, Ic, PrinterIc, TagIc, CopyIc, EyeIc, ImageIcon, Package, Pencil, Plus, PrintIc, SearchIc, Trash2, XIc, ZoomIc, fmt, fmtDate, fmtN, num, sortCollator, todayISO, uid, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { DocFooter, DocHeader, PrintFrame } from "./documentos.jsx";
import { ExtrasEditor, PartsEditor, fmtHM, newPart, partsFilTotals, partsHours, partsWall } from "../ui/editores.jsx";
import { Btn, Card, Combo, Empty, In, L, Modal, Row, Sel, askConfirm, askText, inputStyle } from "../ui/janelas-campos.jsx";
import { CountUp, NicheChip, Reveal } from "../ui/numeros.jsx";

export function Projects() {
  const { activeProjects, colorName, data, delItem, filMap, isDone, isPartsProj, isSale, logAs, marginTone, prodQty, projFilaments, projMap, saveItem, setModal, setTab } = useApp();
  const [pq, setPqS] = useState(PJ_UI.q);
  const setPq = (v) => { PJ_UI.q = v; setPqS(v); };
  const [pNiche, setPNicheS] = useState(PJ_UI.niche);
  const setPNiche = (v) => { PJ_UI.niche = v; setPNicheS(v); };
  const [pSort, setPSortS] = useState(PJ_UI.sort);
  const setPSort = (v) => { PJ_UI.sort = v; setPSortS(v); };
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  const [ptab, setPtabS] = useState(() => PROJ_TAB.v);
  const setPtab = (v) => { PROJ_TAB.v = v; setPtabS(v); };
  const inactiveCount = data.projects.filter((p) => p.active === false).length;
  const soldMap = {}; data.orders.filter((o) => isSale(o) && isDone(o)).forEach((o) => { soldMap[o.projectId] = (soldMap[o.projectId] || 0) + num(o.qty); });
  const rankIds = Object.entries(soldMap).filter(([id, n]) => n > 0 && projMap[id]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
  const marginOf = (p) => (num(p.salePrice) > 0 ? ((num(p.salePrice) - num(p.cost)) / num(p.salePrice)) * 100 : null);
  const tabsEl = (
    <div className="neo-pagehead">
      <span className="neo-code">PROJETOS</span><h2>Catálogo</h2>
      <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
      <div className="neo-seg" style={{ marginLeft: 6 }}>
        <button className={ptab === "proj" ? "on" : ""} onClick={() => setPtab("proj")}><Boxes size={14} />Projetos <i>{data.projects.length}</i></button>
        <button className={ptab === "kits" ? "on" : ""} onClick={() => setPtab("kits")}><Package size={14} />Kits <i>{(data.kits || []).length}</i></button>
      </div>
      <div className="neo-oacts" style={{ marginLeft: "auto" }}>
        <Btn kind="ghost" onClick={() => setModal({ type: "catalog" })}><PrintIc size={15} />Catálogo em PDF</Btn>
        {ptab === "proj" && <Btn kind="ghost" onClick={() => setModal({ type: "calc" })}><CalculatorIc size={15} />Calculadora</Btn>}
        {ptab === "proj" ? <Btn onClick={() => setModal({ type: "project" })}><Plus size={16} />Cadastrar projeto</Btn>
          : <Btn onClick={() => setModal({ type: "kit" })} disabled={data.projects.length === 0}><Plus size={16} />Montar kit</Btn>}
      </div>
    </div>
  );
  const helpEl = help && (
    <div className="neo-hud neo-helpbox">
      {ptab === "proj"
        ? <>💡 Aqui fica seu catálogo: cadastre os modelos que você produz e vende. A produção e a venda acontecem na aba Pedidos (ou direto na aba Estoque de Produtos, se já estiver pronto).</>
        : <>💡 Monte kits com os projetos que você já tem, coloque a foto do kit e o preço que quiser. O kit aparece no catálogo e entra no orçamento pelo botão <b>+ Kit</b>.</>}
    </div>
  );
  if (ptab === "kits") return <KitsTab tabs={<>{tabsEl}{helpEl}</>} />;
  const isInactiveView = pNiche === "__inativos";
  const base = isInactiveView ? data.projects.filter((p) => p.active === false) : activeProjects;
  let shown = base.filter((p) => {
    if (pq) { const t = pq.toLowerCase(); if (!((p.name || "").toLowerCase().includes(t) || (p.catalogDesc || "").toLowerCase().includes(t))) return false; }
    if (!isInactiveView && pNiche !== "Todos" && !projNiches(p).includes(pNiche)) return false;
    return true;
  });
  if (pSort === "nome") shown = shown.slice().sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  else if (pSort === "vendidos") shown = shown.slice().sort((a, b) => (soldMap[b.id] || 0) - (soldMap[a.id] || 0));
  else if (pSort === "margem") shown = shown.slice().sort((a, b) => (marginOf(b) ?? -1) - (marginOf(a) ?? -1));
  else shown = shown.slice().reverse();
  const nicheCount = {}; activeProjects.forEach((p) => projNiches(p).forEach((n) => { nicheCount[n] = (nicheCount[n] || 0) + 1; }));
  const priced = activeProjects.filter((p) => marginOf(p) != null);
  const avgMargin = priced.length ? priced.reduce((s, p) => s + marginOf(p), 0) / priced.length : null;
  const top = rankIds[0] ? projMap[rankIds[0]] : null;
  const stockPieces = data.products.reduce((s, x) => s + Math.max(0, num(x.qty)), 0);
  const stockVal = data.products.reduce((s, x) => { const p = projMap[x.projectId]; return s + Math.max(0, num(x.qty)) * (p ? num(p.salePrice) : 0); }, 0);
  const colorsOf = (p) => {
    const out = []; const seen = new Set();
    const add = (hex, name) => { const k = String(hex || "").toLowerCase(); if (!hex || seen.has(k)) return; seen.add(k); out.push({ hex, name }); };
    projFilaments(p).forEach((x) => { const f = filMap[x.filamentId]; if (f) add(f.colorHex, colorName(f)); });
    if (p.colorsOn !== false) (p.extraColors || []).forEach((c) => add(c.hex, c.name));
    return out;
  };
  return (
    <div className="neo-projects">
      {tabsEl}
      {helpEl}
      <div className="neo-ckpis">
        <Reveal className="neo-hud neo-k" delay={0}><div className="l">Projetos ativos</div><div className="v"><CountUp value={activeProjects.length} /></div><span className="neo-kd">{inactiveCount} inativo{inactiveCount === 1 ? "" : "s"} · {Object.keys(nicheCount).length} nicho{Object.keys(nicheCount).length === 1 ? "" : "s"}</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="l">Margem média</div><div className="v" style={{ color: avgMargin == null ? undefined : avgMargin >= 50 ? "#3FD1CE" : avgMargin >= 30 ? "#FFAA5C" : "#FF8A8A" }}>{avgMargin == null ? "—" : <CountUp value={avgMargin} format={(v) => fmtN(v, 0) + "%"} />}</div><span className="neo-kd">preço de venda × custo</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={120}><div className="l">Mais vendido</div><div className="v" style={{ fontSize: 17, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{top ? `🏆 ${top.name}` : "—"}</div><span className="neo-kd">{top ? `${fmtN(soldMap[top.id])} peças vendidas` : "sem vendas ainda"}</span></Reveal>
        <Reveal className="neo-hud neo-k or" delay={180} onClick={() => setTab("prod")}><div className="l">Prontos em estoque</div><div className="v"><CountUp value={stockPieces} format={(v) => `${fmtN(Math.round(v))} peça${Math.round(v) === 1 ? "" : "s"}`} /></div><span className="neo-kd">{fmt(stockVal)} a preço de venda</span></Reveal>
      </div>
      <div className="neo-penbar">
        <div className="neo-fchips">
          <button className={"neo-fchip pj-niche" + (pNiche === "Todos" ? " on" : "")} data-n="Todos" onClick={() => setPNiche("Todos")}>Todos {activeProjects.length}</button>
          {(data.settings.niches || []).filter((n) => nicheCount[n]).map((n) => <button key={n} className={"neo-fchip pj-niche" + (pNiche === n ? " on" : "")} data-n={n} onClick={() => setPNiche(n)}>{n} {nicheCount[n]}</button>)}
          {inactiveCount > 0 && <button className={"neo-fchip pj-niche" + (isInactiveView ? " on" : "")} data-n="__inativos" onClick={() => setPNiche(isInactiveView ? "Todos" : "__inativos")}>Inativos {inactiveCount}</button>}
        </div>
        <Sel value={pSort} onChange={(e) => setPSort(e.target.value)} style={{ width: 210, marginLeft: "auto", height: 36, padding: "6px 10px" }} title="Ordenar">
          <option value="vendidos">Ordenar: mais vendidos</option><option value="recentes">Ordenar: últimos adicionados</option><option value="nome">Ordenar: nome (A–Z)</option><option value="margem">Ordenar: maior margem</option>
        </Sel>
        <div className="neo-search" style={{ marginLeft: 0 }}><SearchIc size={14} /><input value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Nome ou descrição…" />{pq && <button onClick={() => setPq("")}>×</button>}</div>
      </div>
      {shown.length === 0 ? (
        <Card><Empty icon={Boxes} action={data.projects.length ? null : "Cadastrar projeto"} onAction={() => setModal({ type: "project" })} text={data.projects.length ? "Nenhum projeto neste filtro" : "Nenhum projeto cadastrado"} hint="Cadastre seu primeiro projeto para poder produzir e vender a partir dele." /></Card>
      ) : (
        <div className="d3wrap"><div className="neo-pgrid d3grid">
          {shown.map((p, idx) => (
            <ProjectCardPick key={p.id} p={p} idx={idx} sold={soldMap[p.id] || 0} rank={rankIds.indexOf(p.id)} cols={colorsOf(p)} mg={marginOf(p)} menu={menu} setMenu={setMenu} />
          ))}
        </div></div>
      )}
    </div>
  );
}

/* =============================== v5.17 CARD D3.2 (assimétrico) ===============================
   Foto integrada ao fundo, números empilhados à esquerda, produto à direita.
   A foto nunca é cortada nem deformada: uma cópia desfocada preenche o fundo e a foto
   inteira (object-fit: contain) fica no lado direito. */
export const BarsIc = Ic('<path d="M4 20V14"/><path d="M9 20V10"/><path d="M14 20V6"/><path d="M19 20V3"/>');
export const CoinsIc = Ic('<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.66 2.69 3 6 3s6-1.34 6-3V7"/><path d="M3 11v4c0 1.66 2.69 3 6 3 1.2 0 2.3-.17 3.2-.47"/><ellipse cx="16" cy="15" rx="5" ry="2.5"/><path d="M11 15v3.5c0 1.38 2.24 2.5 5 2.5s5-1.12 5-2.5V15"/>');
export const BagIc = Ic('<path d="M6 7h12l1.2 13H4.8z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>');
export const CubeIc = Ic('<path d="M21 16V8l-9-5-9 5v8l9 5z"/><path d="m3.3 7.5 8.7 5 8.7-5"/><path d="M12 22.5v-10"/>');
const D3_MAX_DOTS = 7;
/* foto em pé (mais alta que larga) fica à direita com a altura toda; as outras cobrem o card */
function D3Photo({ src, alt }) {
  const [cls, setCls] = useState("");
  const fit = (i) => { if (i && i.complete && i.naturalWidth) setCls(i.naturalWidth / i.naturalHeight < 0.85 ? "tall" : "wide"); };
  return <img ref={fit} src={src} alt={alt} className={cls} onLoad={(e) => fit(e.currentTarget)} />;
}

export function ProjectCardD3({ p, idx, sold, rank, cols, mg, menu, setMenu }) {
  const { data, delItem, isPartsProj, logAs, marginTone, prodQty, projFilaments, saveItem, setModal } = useApp();
  const inStock = prodQty(p.id);
  const ch = num(p.cost) > 0 ? calcChannelPrices(p.cost, data.settings) : null;
  const grams = projFilaments(p).reduce((s, x) => s + num(x.grams), 0);
  const noFil = projFilaments(p).length === 0;
  const extras = (p.extras || []).length;
  const price = num(p.salePrice);
  const open = () => setModal({ type: "projectView", item: p });
  return (
    <Reveal className={"neo-pcard d3" + (p.active === false ? " off" : "") + (p.image ? "" : " semfoto")} delay={Math.min(idx, 11) * 35} style={menu === p.id ? { zIndex: 30 } : undefined} title={p.name}>
      <div className="d3-bg" aria-hidden="true">{p.image && <img className="blur" src={p.image} alt="" loading="lazy" />}</div>
      <div className="d3-photo" onClick={open}>
        {p.image ? <D3Photo src={p.image} alt={p.name} /> : <div className="noimg"><ImageIcon size={34} /><span>sem foto</span></div>}
      </div>
      <div className="d3-shade" aria-hidden="true" />
      <div className="d3-top">
        <div className="tl">{projNiches(p).slice(0, 2).map((n) => <span key={n} className="nch">{n}</span>)}</div>
        <span className="d3-sold" title="Peças vendidas"><BagIc size={13} />Vendidos: <b>{fmtN(sold)}</b></span>
      </div>
      <div className="d3-mid" onClick={open}>
        <div className="d3-stack">
          <div className="d3-price">
            <TagIc size={16} />
            <div><em>Preço de venda</em><b className={price > 0 ? "" : "none"}>{price > 0 ? fmt(price) : "sem preço"}</b></div>
          </div>
          <div className={"d3-mg " + marginTone(mg)}>
            <BarsIc size={16} />
            <div><em>Margem</em><b>{mg == null ? "—" : `${fmtN(mg, 0)}%`}</b></div>
          </div>
          {noFil ? <div className="d3-row warn"><AlertTriangle size={13} />sem filamento</div>
            : <div className="d3-row" title="Filamento por peça"><CubeIc size={13} />{fmtN(grams)}g<i>/pç</i></div>}
          <div className="d3-row" title="Tempo de impressão por peça"><ClockIc size={13} />{fmtN(p.hours, 1)}h<i>/pç</i></div>
          <div className="d3-row" title="Custo de produção por peça"><CoinsIc size={13} />Custo: {fmt(num(p.cost))}</div>
        </div>
        <div className="d3-id">
          <b className="d3-name">{p.name}</b>
          {cols.length > 0 && <div className="dots">{cols.slice(0, D3_MAX_DOTS).map((c, i) => <i key={i} style={{ background: c.hex }} title={c.name} />)}{cols.length > D3_MAX_DOTS && <em>+{cols.length - D3_MAX_DOTS}</em>}</div>}
          <div className="d3-bdgs">
            {rank >= 0 && <span className="bdg g">🏆 {rank + 1}º mais vendido</span>}
            {inStock > 0 && <span className="bdg o">{fmtN(inStock)} em estoque</span>}
            {isPartsProj(p) && <span className="bdg pt">{p.parts.length} partes</span>}
            {extras > 0 && <span className="bdg xt" title="Materiais extras (argola, ímã, embalagem...)">+{extras} extra{extras > 1 ? "s" : ""}</span>}
            {p.active === false && <span className="bdg off">Inativo</span>}
          </div>
        </div>
      </div>
      <div className="d3-ch">
        {ch ? <><span><em>Final</em>{fmt(ch.final.price)}</span><span><em>Shopee</em>{fmt(ch.shopee.price)}</span><span><em>ML</em>{fmt(ch.mlClassic.price)}</span></>
          : <span className="none">Defina o custo para ver os preços por canal</span>}
      </div>
      <div className="neo-oacts left d3-acts">
        <button className="neo-bp pj-order" title="Novo pedido com este projeto" onClick={() => setModal({ type: "order", projectId: p.id })}><Plus size={13} />Pedido</button>
        <button className="neo-bg2 pj-quote" title="Novo orçamento com este projeto" onClick={() => setModal({ type: "quote", projectId: p.id })}><Plus size={13} />Orçamento</button>
        <button className="neo-bg2 ic" title="Duplicar projeto" onClick={() => setModal({ type: "project", item: { ...p, id: uid(), name: `${p.name} (cópia)` }, isCopy: true })}><CopyIc size={14} /></button>
        <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "project", item: p })}><Pencil size={14} /></button>
        <button className={"neo-bg2 ic neo-qmore" + (menu === p.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === p.id ? null : p.id)}>⋯</button>
        {menu === p.id && (
          <div className="neo-qmenu up">
            <button className="pj-toggle" onClick={() => { setMenu(null); logAs(`${p.active === false ? "Ativou" : "Inativou"} o projeto ${p.name}`); saveItem("projects", { ...p, active: p.active === false }); }}>{p.active === false ? "▶ Ativar projeto" : "⏸ Inativar projeto"}</button>
            <hr />
            <button className="r pj-del" title="Excluir" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir o projeto "${p.name}"?`)) delItem("projects", p.id); }}><Trash2 size={13} />Excluir</button>
          </div>
        )}
      </div>
    </Reveal>
  );
}

/* v5.18 (prévia): 3 opções de card sem a faixa Final/Shopee/ML. Escolha por window.__PJV = "a" | "b" | "c". */
export function ProjectCardPick(props) {
  const v = typeof window !== "undefined" && window.__PJV;
  return v ? <ProjectCardOpt {...props} v={v} /> : <ProjectCardD3 {...props} />;
}
function CardActs({ p, menu, setMenu, compact }) {
  const { delItem, logAs, saveItem, setModal } = useApp();
  return (
    <div className="neo-oacts left pc-acts">
      <button className="neo-bp pj-order" title="Novo pedido com este projeto" onClick={() => setModal({ type: "order", projectId: p.id })}><Plus size={13} />Pedido</button>
      <button className="neo-bg2 pj-quote" title="Novo orçamento com este projeto" onClick={() => setModal({ type: "quote", projectId: p.id })}><Plus size={13} />{compact ? "Orç." : "Orçamento"}</button>
      <button className="neo-bg2 ic" title="Duplicar projeto" onClick={() => setModal({ type: "project", item: { ...p, id: uid(), name: `${p.name} (cópia)` }, isCopy: true })}><CopyIc size={14} /></button>
      <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "project", item: p })}><Pencil size={14} /></button>
      <button className={"neo-bg2 ic neo-qmore" + (menu === p.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === p.id ? null : p.id)}>⋯</button>
      {menu === p.id && (
        <div className="neo-qmenu up">
          <button className="pj-toggle" onClick={() => { setMenu(null); logAs(`${p.active === false ? "Ativou" : "Inativou"} o projeto ${p.name}`); saveItem("projects", { ...p, active: p.active === false }); }}>{p.active === false ? "▶ Ativar projeto" : "⏸ Inativar projeto"}</button>
          <hr />
          <button className="r pj-del" title="Excluir" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir o projeto "${p.name}"?`)) delItem("projects", p.id); }}><Trash2 size={13} />Excluir</button>
        </div>
      )}
    </div>
  );
}
export function ProjectCardOpt({ p, idx, sold, rank, cols, mg, menu, setMenu, v }) {
  const { isPartsProj, marginTone, prodQty, projFilaments, setModal } = useApp();
  const inStock = prodQty(p.id);
  const grams = projFilaments(p).reduce((s, x) => s + num(x.grams), 0);
  const noFil = projFilaments(p).length === 0;
  const extras = (p.extras || []).length;
  const price = num(p.salePrice);
  const open = () => setModal({ type: "projectView", item: p });
  const niches = projNiches(p).slice(0, 2).map((n) => <span key={n} className="nch">{n}</span>);
  const bdgs = <>
    {rank >= 0 && <span className="bdg g">🏆 {rank + 1}º</span>}
    {inStock > 0 && <span className="bdg o">{fmtN(inStock)} em estoque</span>}
    {isPartsProj(p) && <span className="bdg pt">{p.parts.length} partes</span>}
    {extras > 0 && <span className="bdg xt">+{extras} extra{extras > 1 ? "s" : ""}</span>}
    {p.active === false && <span className="bdg off">Inativo</span>}
  </>;
  const dots = cols.length > 0 && <div className="dots">{cols.slice(0, 7).map((c, i) => <i key={i} style={{ background: c.hex }} title={c.name} />)}{cols.length > 7 && <em>+{cols.length - 7}</em>}</div>;
  const photo = p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <div className="noimg"><ImageIcon size={34} /><span>sem foto</span></div>;
  const priceTxt = price > 0 ? fmt(price) : "sem preço";
  const mgTxt = mg == null ? "—" : `${fmtN(mg, 0)}%`;
  const specs = noFil ? <span className="warn"><AlertTriangle size={12} />sem filamento</span>
    : <><span><CubeIc size={13} />{fmtN(grams)}g</span><span><ClockIc size={13} />{fmtN(p.hours, 1)}h</span></>;
  const cls = "neo-pcard pc pc-" + v + (p.active === false ? " off" : "");
  const style = menu === p.id ? { zIndex: 30 } : undefined;

  if (v === "a") /* A — Vitrine: foto grande em cima que se funde na ficha escura embaixo */
    return (
      <Reveal className={cls} delay={Math.min(idx, 11) * 35} style={style} title={p.name}>
        <div className="pc-ph" onClick={open}>
          {p.image && <img className="blur" src={p.image} alt="" aria-hidden="true" />}{photo}
          <div className="pc-top"><div className="tl">{niches}</div><span className="pc-sold"><BagIc size={12} />{fmtN(sold)} vendidos</span></div>
          <div className="pc-bdgs">{bdgs}</div>
        </div>
        <div className="pc-body">
          <b className="pc-name" onClick={open}>{p.name}</b>
          {dots}
          <div className="pc-pr">
            <div><em>Preço de venda</em><strong className={price > 0 ? "" : "none"}>{priceTxt}</strong></div>
            <span className={"pc-mg " + marginTone(mg)}><BarsIc size={13} />{mgTxt}</span>
          </div>
          <div className="pc-specs">{specs}<span><CoinsIc size={13} />{fmt(num(p.cost))}</span></div>
          <CardActs p={p} menu={menu} setMenu={setMenu} />
        </div>
      </Reveal>
    );
  if (v === "b") /* B — Pôster: foto cobre o card inteiro, informações num vidro na parte de baixo */
    return (
      <Reveal className={cls} delay={Math.min(idx, 11) * 35} style={style} title={p.name}>
        <div className="pc-ph" onClick={open}>{p.image && <img className="blur" src={p.image} alt="" aria-hidden="true" />}{photo}</div>
        <div className="pc-top"><div className="tl">{niches}</div><span className="pc-sold"><BagIc size={12} />{fmtN(sold)}</span></div>
        <div className="pc-bdgs">{bdgs}</div>
        <div className="pc-glass" onClick={open}>
          <b className="pc-name">{p.name}</b>
          {dots}
          <div className="pc-row">
            <strong className={price > 0 ? "" : "none"}>{priceTxt}</strong>
            <span className={"pc-mg " + marginTone(mg)}>{mgTxt}</span>
          </div>
          <div className="pc-specs">{specs}<span><CoinsIc size={13} />{fmt(num(p.cost))}</span></div>
        </div>
        <CardActs p={p} menu={menu} setMenu={setMenu} compact />
      </Reveal>
    );
  /* C — Ficha lateral: foto quadrada à esquerda, números à direita (mais compacto, cabe mais por tela) */
  return (
    <Reveal className={cls} delay={Math.min(idx, 11) * 35} style={style} title={p.name}>
      <div className="pc-main" onClick={open}>
        <div className="pc-ph">{p.image && <img className="blur" src={p.image} alt="" aria-hidden="true" />}{photo}<div className="pc-bdgs">{bdgs}</div></div>
        <div className="pc-info">
          <div className="tl">{niches}</div>
          <b className="pc-name">{p.name}</b>
          {dots}
          <strong className={"pc-price" + (price > 0 ? "" : " none")}>{priceTxt}</strong>
          <span className={"pc-mg " + marginTone(mg)}><BarsIc size={12} />margem {mgTxt}</span>
        </div>
      </div>
      <div className="pc-specs">{specs}<span><CoinsIc size={13} />{fmt(num(p.cost))}</span><span><BagIc size={13} />{fmtN(sold)} vend.</span></div>
      <CardActs p={p} menu={menu} setMenu={setMenu} />
    </Reveal>
  );
}

/* =============================== KITS (v4.39) =============================== */
export function KitsTab({ tabs }) {
  const { data, delItem, kitCost, kitItemsText, kitReady, kitSum, marginTone, setModal } = useApp();
  const kits = data.kits || [];
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  return (
    <div className="neo-projects">
      {tabs}
      {kits.length === 0 ? (
        <Card><Empty icon={Package} text="Nenhum kit montado" hint='Clique em "Montar kit", escolha os projetos e as quantidades, coloque a foto e o preço.' /></Card>
      ) : (
        <div className="neo-pgrid">
          {kits.map((k, idx) => {
            const sum = kitSum(k), cost = kitCost(k), price = num(k.price);
            const mg = price > 0 ? ((price - cost) / price) * 100 : null;
            return (
              <Reveal key={k.id} className={"neo-pcard kit-card" + (k.active === false ? " off" : "")} delay={Math.min(idx, 11) * 35} style={menu === k.id ? { zIndex: 30 } : undefined} title={k.name}>
                <div className="ph">
                  {k.image ? <img src={k.image} alt={k.name} /> : <div className="noimg"><Package size={30} /></div>}
                  <div className="tl"><span className="nch kit">KIT</span>{(k.niches || []).slice(0, 1).map((n) => <span key={n} className="nch">{n}</span>)}</div>
                  <div className="tr">{kitReady(k) && <span className="bdg t">pronta entrega</span>}{k.active === false && <span className="bdg off">Inativo</span>}</div>
                  <div className="nm"><b>{k.name}</b></div>
                </div>
                <div className="bd">
                  <div className="kits-items">{kitItemsText(k) || <span className="warn">⚠ sem itens</span>}</div>
                  <div className="pr">
                    <div><div className="l">PREÇO DO KIT</div><div className={"v" + (price > 0 ? "" : " none")}>{price > 0 ? fmt(price) : "Sob consulta"}</div></div>
                    {mg != null && <span className={"mg " + marginTone(mg)}>margem {fmtN(mg, 0)}%</span>}
                  </div>
                  <div className="sold">{price > 0 && sum > price + 0.004 ? <span className="eco">economia de {fmt(sum - price)}</span> : <span />}{price > 0 && <span>custo {fmt(cost)} · lucro {fmt(price - cost)}</span>}</div>
                  <div className="neo-oacts left">
                    <button className="neo-bg2 ic" title="Duplicar kit" onClick={() => setModal({ type: "kit", item: { ...k, id: uid(), name: `${k.name} (cópia)` }, isCopy: true })}><CopyIc size={13} /></button>
                    <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "kit", item: k })}><Pencil size={13} /></button>
                    <button className={"neo-bg2 ic neo-qmore" + (menu === k.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === k.id ? null : k.id)}>⋯</button>
                    {menu === k.id && (
                      <div className="neo-qmenu up">
                        <button className="r" title="Excluir" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir o kit "${k.name}"?`)) delItem("kits", k.id); }}><Trash2 size={13} />Excluir</button>
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function KitModal({ item, isCopy }) {
  const { data, kitCost, kitLines, kitSum, notify, projMap, refPrice, saveItem, setModal } = useApp();
  const [f, setF] = useState(item ? { items: [], niches: [], gallery: [], desc: "", price: "", active: true, ...item }
    : { id: uid(), name: "", niches: [], image: "", gallery: [], desc: "", price: "", active: true, items: [{ id: uid(), projectId: "", qty: 1 }] });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setIt = (i, patch) => setF({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const sum = kitSum(f), cost = kitCost(f), price = num(f.price);
  const ns = projNiches(f);
  const toggleNiche = (n) => { const arr = ns.includes(n) ? ns.filter((y) => y !== n) : [...ns, n]; setF({ ...f, niches: arr, niche: arr[0] || "" }); };
  const photos = [f.image, ...(f.gallery || [])].filter(Boolean);
  return (
    <Modal title={isCopy ? "Duplicar kit" : item ? "Editar kit" : "Montar kit"} onClose={() => setModal(null)} wide>
      <Row>
        <div><L>Nome do kit</L><In className="kit-name" value={f.name} onChange={set("name")} placeholder="ex: Kit Anjos" /></div>
        <div><L>Status</L><Sel value={f.active === false ? "0" : "1"} onChange={(e) => setF({ ...f, active: e.target.value === "1" })}><option value="1">Ativo (aparece no catálogo)</option><option value="0">Inativo (fica guardado)</option></Sel></div>
      </Row>
      <L>Itens do kit</L>
      <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: 12, marginBottom: 12, background: "var(--t68)" }}>
        {f.items.map((it, i) => {
          const p = projMap[it.projectId];
          return (
            <div key={it.id || i} className="kit-line" style={{ display: "grid", gridTemplateColumns: "1fr 70px 110px 34px", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                {p && p.image ? <img src={p.image} alt="" style={{ width: 30, height: 30, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} /> : <span style={{ width: 30, height: 30, borderRadius: 6, background: "var(--t28)", border: "1px solid var(--t5)", flexShrink: 0 }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Combo value={it.projectId} onChange={(v) => setIt(i, { projectId: v })} placeholder="Escolher projeto…"
                    options={data.projects.filter((x) => x.active !== false || x.id === it.projectId).map((x) => ({ value: x.id, label: x.name, sub: num(x.salePrice) > 0 ? fmt(x.salePrice) : "sem preço" }))} />
                </div>
              </div>
              <In type="number" min="1" value={it.qty} onChange={(e) => setIt(i, { qty: e.target.value })} title="Quantidade no kit" />
              <div style={{ font: "500 12px 'JetBrains Mono',monospace", color: "var(--t243)", textAlign: "right" }}>{p ? fmt(refPrice(p) * num(it.qty)) : "—"}</div>
              <button title="Remover item" onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t251)" }}><Trash2 size={15} /></button>
            </div>
          );
        })}
        <Btn small kind="ghost" onClick={() => setF({ ...f, items: [...f.items, { id: uid(), projectId: "", qty: 1 }] })}><Plus size={13} />Adicionar projeto</Btn>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, alignItems: "end", marginBottom: 12 }}>
        <div><L>Preço do kit (R$) — você decide</L><In className="kit-price" type="number" step="0.01" value={f.price} onChange={set("price")} placeholder="vazio = Sob consulta" /></div>
        <div className="kit-summary" style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "8px 12px", font: "400 12px Inter,sans-serif", color: "var(--t243)", lineHeight: 1.6 }}>
          <div>Soma dos itens avulsos: <b style={{ color: "var(--t6)" }}>{fmt(sum)}</b></div>
          {price > 0 && <div>Economia para o cliente: <b style={{ color: sum - price >= 0 ? "var(--t86)" : "var(--t251)" }}>{fmt(sum - price)}</b>{sum > 0 ? ` (${fmtN(((sum - price) / sum) * 100, 0)}%)` : ""}</div>}
          <div>Custo de produção: <b style={{ color: "var(--t6)" }}>{fmt(cost)}</b>{price > 0 && <span> · lucro <b style={{ color: price - cost >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(price - cost)}</b></span>}</div>
        </div>
      </div>
      <L>Nichos</L>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {(data.settings.niches || []).map((n) => (
          <button key={n} type="button" className={"kit-niche" + (ns.includes(n) ? " on" : "")} onClick={() => toggleNiche(n)} style={{ padding: "5px 11px", borderRadius: 999, cursor: "pointer", border: ns.includes(n) ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: ns.includes(n) ? "var(--t88)" : "var(--t28)", font: "600 12.5px Inter,sans-serif", color: ns.includes(n) ? "var(--t7)" : "var(--t236)" }}>{n}{ns.includes(n) ? " ✓" : ""}</button>
        ))}
      </div>
      <Row cols={1}>
        <div>
          <L>Fotos do kit (até 4 — a 1ª é a capa)</L>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {photos.map((img, i) => (
              <div key={i} style={{ position: "relative" }}>
                <img src={img} alt="" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8, border: i === 0 ? "2px solid var(--t265)" : "1px solid var(--t51)" }} />
                <button onClick={() => { if (i === 0) { const g = f.gallery || []; setF({ ...f, image: g[0] || "", gallery: g.slice(1) }); } else setF({ ...f, gallery: (f.gallery || []).filter((_, j) => j !== i - 1) }); }} title="Remover foto" style={{ position: "absolute", top: -7, right: -7, width: 19, height: 19, borderRadius: "50%", background: "#C43A3A", color: "#fff", border: "none", cursor: "pointer", font: "700 11px Inter,sans-serif", lineHeight: 1 }}>×</button>
              </div>
            ))}
            {photos.length < 4 && (
              <label style={{ ...inputStyle, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, color: "var(--t4)", width: "auto" }}>
                <ImageIcon size={16} />Adicionar foto
                <input type="file" accept="image/*" multiple style={{ display: "none" }} onChange={(e) => {
                  [...(e.target.files || [])].forEach((file) => compressImage(file, (img) => setF((x) => {
                    const count = [x.image, ...(x.gallery || [])].filter(Boolean).length;
                    if (count >= 4) return x;
                    return x.image ? { ...x, gallery: [...(x.gallery || []), img] } : { ...x, image: img };
                  })));
                  e.target.value = "";
                }} />
              </label>
            )}
          </div>
        </div>
      </Row>
      <Row cols={1}><div><L>Descrição para o catálogo (opcional)</L><In value={f.desc || ""} onChange={set("desc")} placeholder="ex: Kit para presente, acompanha embalagem" /></div></Row>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.name.trim() || kitLines(f).length === 0} onClick={() => {
          saveItem("kits", { ...f, name: f.name.trim(), items: f.items.filter((x) => x.projectId && num(x.qty) > 0), niches: ns, niche: ns[0] || "" });
          setModal(null); notify(item && !isCopy ? "Kit atualizado" : "Kit criado");
        }}>Salvar kit</Btn>
      </div>
    </Modal>
  );
}

/* v5.17: janela J2.2 "Production Studio" — foto à esquerda, números no topo, fluxo das partes e preços por canal */
export function ProjectViewModal({ item: p }) {
  const { colorName, data, filMap, isDone, isPartsProj, isSale, marginTone, prodQty, projColors, projFilaments, projWallHours, setModal } = useApp();
  const [big, setBig] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [tall, setTall] = useState(false);
  if (!p) return null;
  const photos = [p.image, ...(Array.isArray(p.gallery) ? p.gallery : [])].filter((x) => typeof x === "string" && x.length > 8);
  const photo = photos[Math.min(big, photos.length - 1)];
  const gramsTotal = projFilaments(p).reduce((s, x) => s + num(x.grams), 0);
  const ords = data.orders.filter((o) => o.projectId === p.id && isDone(o) && !o.fromStock);
  const printed = ords.reduce((s, o) => s + num(o.qty), 0);
  const soldQty = data.orders.filter((o) => o.projectId === p.id && isDone(o) && isSale(o)).reduce((s, o) => s + num(o.qty), 0);
  const brindeQ = data.orders.filter((o) => o.projectId === p.id && isDone(o) && o.dest === "brinde").reduce((s, o) => s + num(o.qty), 0);
  const inStock = prodQty(p.id);
  const ch = num(p.cost) > 0 ? calcChannelPrices(p.cost, data.settings) : null;
  const price = num(p.salePrice);
  const mg = price > 0 ? ((price - num(p.cost)) / price) * 100 : null;
  const parts = isPartsProj(p);
  /* cada parte vira uma etapa; peça única = uma etapa só com todos os filamentos */
  const steps = parts
    ? p.parts.map((pt) => ({ id: pt.id, name: pt.name, fils: (pt.fils || []).filter((x) => x.filamentId), hours: num(pt.hours), printer: data.printers.find((x) => x.id === pt.printerId) }))
    : [{ id: "u", name: "Peça única", fils: projFilaments(p), hours: num(p.hours), printer: null, single: true }];
  const stepColor = (st) => { const m = st.fils.slice().sort((a, b) => num(b.grams) - num(a.grams))[0]; const f = m && filMap[m.filamentId]; return (f && f.colorHex) || "#3FD1CE"; };
  const lightHex = (hex) => { const h = String(hex || "").replace("#", ""); if (h.length < 6) return false; const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return 0.299 * r + 0.587 * g + 0.114 * b > 165; };
  const CH_SHORT = { mlClassic: "ML clássico", mlPremium: "ML premium" };
  const filLabel = (f) => (f ? colorName(f) || f.color || f.name : "Filamento removido");
  const repeated = parts && (() => { const seen = {}; let rep = false; p.parts.forEach((pt) => new Set((pt.fils || []).map((x) => x.filamentId)).forEach((id) => { if (id) { if (seen[id]) rep = true; seen[id] = 1; } })); return rep; })();
  const totals = repeated ? Object.entries(partsFilTotals(p.parts)) : [];
  const extras = (p.extras || []).map((ex) => ({ ex, m: data.materials.find((mm) => mm.id === ex.materialId) }));
  const cores = projColors(p);

  return (
    <Modal code="PROJETO" title={p.name} onClose={() => (zoom ? setZoom(false) : setModal(null))} wide cls="j2">
      <div className="j2-grid">
        <div className="j2-photo">
          {photos.length > 0 ? (
            <div className={"main" + (tall ? " tall" : "")} onClick={() => setZoom(true)} title="Clique para ampliar (foto inteira)">
              <img className="blur" src={photo} alt="" aria-hidden="true" />
              <img className="pic" src={photo} alt={p.name} ref={(i) => { if (i && i.complete && i.naturalWidth) { const t = i.naturalWidth / i.naturalHeight < 0.95; if (t !== tall) setTall(t); } }} onLoad={(e) => { const i = e.currentTarget; const t = i.naturalWidth / i.naturalHeight < 0.95; if (t !== tall) setTall(t); }} />
              <span className="zoom"><ZoomIc size={15} /></span>
            </div>
          ) : (
            <div className="main none"><ImageIcon size={30} />Sem fotos cadastradas</div>
          )}
          {photos.length > 1 && (
            <div className="thumbs">{photos.map((src, i) => <button key={i} className={i === big ? "on" : ""} onClick={() => setBig(i)} title={`Foto ${i + 1}`}><img src={src} alt="" /></button>)}</div>
          )}
        </div>

        <div className="j2-right">
          {(projNiches(p).length > 0 || p.active === false || inStock > 0 || cores.length > 0) && (
            <div className="j2-chips">
              {projNiches(p).map((n, i) => <NicheChip key={n}>{i === 0 && projNiches(p).length > 1 ? "★ " : ""}{n}</NicheChip>)}
              {p.active === false && <span className="tag off">Inativo</span>}
              {inStock > 0 && <span className="tag stk">{fmtN(inStock)} em estoque</span>}
              {cores.length > 0 && <span className="view-colors" style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginLeft: 6 }}>Cores disponíveis:{cores.map((c) => <span key={c.name} className="cor"><ColorDot hex={c.hex} size={12} />{c.name}</span>)}</span>}
            </div>
          )}

          <div className="j2-kpis">
            <div className="j2-kpi price"><TagIc size={22} /><div><b>{price > 0 ? fmt(price) : "sem preço"}</b><span>Venda</span></div></div>
            <div className={"j2-kpi mg " + marginTone(mg)}><BarsIc size={22} /><div><b>{mg == null ? "—" : `${fmtN(mg, 0)}%`}</b><span>Margem</span></div></div>
            <div className="j2-kpi"><PrinterIc size={22} /><div><b>{fmtN(printed)} un</b><span title={`${fmtN(ords.length)} pedido(s)`}>Impressas · {fmtN(ords.length)} ped.</span></div></div>
            <div className="j2-kpi"><BagIc size={22} /><div><b>{fmtN(soldQty)} un</b><span>Vendidas{brindeQ > 0 ? ` · ${fmtN(brindeQ)} brinde/teste` : ""}</span></div></div>
          </div>

          <div className="j2-tech">
            <div><CubeIc size={22} /><div><b>{fmtN(gramsTotal)}g</b><span>Consumo total por peça</span></div></div>
            <div><ClockIc size={22} /><div><b>{fmtHM(p.hours)}</b><span>{parts ? `de máquina · pronta em ${fmtHM(projWallHours(p))}` : "Tempo total por peça"}</span></div></div>
            <div><CoinsIc size={22} /><div><b>{fmt(p.cost)}</b><span>Custo por peça</span></div></div>
          </div>

          <div className="j2-sec">
            <h4>Etapas de impressão <small>({parts ? `${p.parts.length} partes` : "peça única"})</small></h4>
            {steps.every((st) => st.fils.length === 0) && <div className="j2-warn">⚠ Nenhum filamento vinculado — o estoque não será baixado ao produzir.</div>}
            <div className="j2-flow">
              {steps.map((st, i) => (
                <React.Fragment key={st.id || i}>
                  {i > 0 && <span className="arr" aria-hidden="true">›</span>}
                  <div className="j2-step" style={{ "--c": stepColor(st), "--cn": lightHex(stepColor(st)) ? "#10201F" : "#fff" }}>
                    <span className="n">{i + 1}</span>
                    <div className="pn" title={st.name || "Parte"}>{st.name || `Parte ${i + 1}`}</div>
                    {st.fils.length === 0 ? <div className="fl">—</div> : st.fils.map((x, k) => {
                      const f = filMap[x.filamentId];
                      return (
                        <div key={k} className="fl">
                          {f && (k === 0 || !filMap[st.fils[k - 1].filamentId] || filMap[st.fils[k - 1].filamentId].type !== f.type) && <span className="ty">{f.type}</span>}
                          <span className="x">{st.fils.length > 1 && <i style={{ background: (f && f.colorHex) || "#888" }} />}{filLabel(f)}</span>
                          <div className="g">{fmtN(x.grams, 1)}g</div>
                        </div>
                      );
                    })}
                    <div className="tm"><ClockIc size={13} />{fmtHM(st.hours)}</div>
                    {st.printer ? <div className="prn"><PrinterIc size={11} />{st.printer.name}</div> : parts ? <div className="prn">sem impressora</div> : null}
                  </div>
                </React.Fragment>
              ))}
            </div>
            {totals.length > 0 && (
              <details className="j2-sum">
                <summary>Ver consumo somado por filamento</summary>
                {totals.map(([fid, g]) => { const f = filMap[fid]; return <div key={fid} className="ln"><i style={{ background: (f && f.colorHex) || "#888" }} />{f ? f.name : "Filamento removido"}<b>{fmtN(g, 1)}g</b></div>; })}
              </details>
            )}
          </div>

          {extras.length > 0 && (
            <div className="j2-sec">
              <h4>Materiais adicionais</h4>
              <div className="j2-extras">{extras.map(({ ex, m }, i) => <span key={i}>{m ? m.name : "Material removido"}<b>{fmtN(ex.qty)} {m ? m.unit || "" : ""}</b></span>)}</div>
            </div>
          )}

          {ch && (
            <div className="j2-sec">
              <h4><TagIc size={14} />Preços por canal <small>preço sugerido · lucro por peça no canal</small></h4>
              <div className="j2-ch">
                {Object.entries(ch).map(([k, c]) => (
                  <div key={k}>
                    <div className="l" title={c.label}>{CH_SHORT[k] || c.label}</div>
                    <div className="p">{fmt(c.price)}</div>
                    <div className="lc" style={{ color: c.profit >= 0 ? "var(--t7)" : "var(--t251)" }} title="Lucro por peça neste canal (já descontada a taxa)">lucro {fmt(c.profit)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {p.catalogDesc && (
            <div className="j2-sec">
              <h4>Descrição</h4>
              <div className="j2-desc">{p.catalogDesc}</div>
            </div>
          )}
        </div>
      </div>

      <div className="j2-foot">
        <Btn kind="ghost" onClick={() => setModal(null)}>Fechar</Btn>
        <Btn onClick={() => setModal({ type: "project", item: p })}><Pencil size={14} />Editar projeto</Btn>
      </div>
      {zoom && photo && <div className="j2-zoom" onClick={() => setZoom(false)} title="Clique para fechar"><img src={photo} alt={p.name} /></div>}
    </Modal>
  );
}

export function ProjectModal({ item, isCopy }) {
  const { addNiche, data, filMap, notify, projFilaments, projOwnColors, saveItem, setModal } = useApp();
  const [f, setF] = useState(item ? { extras: [], niche: "", active: true, moreFils: [], gallery: [], videoUrl: "", catalogDesc: "", salePrice: "", printMode: "unica", parts: [], ...item } : { id: uid(), name: "", printMode: "unica", parts: [], filamentId: data.filaments[0] ? data.filaments[0].id : "", grams: "", qty: 1, hours: "", cost: "", image: "", gallery: [], videoUrl: "", catalogDesc: "", salePrice: "", extras: [], niche: "", active: true, moreFils: [] });
  const [calc, setCalc] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const emPartes = f.printMode === "partes";
  const toggleBtn = (on) => ({ flex: 1, padding: "8px 0", borderRadius: 9, cursor: "pointer", border: on ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: on ? "var(--t88)" : "var(--t28)", font: "600 12.5px Inter,sans-serif", color: on ? "var(--t7)" : "var(--t4)" });
  /* ao trocar para "em partes", a 1a parte nasce com os filamentos e o tempo da peca unica */
  const toPartes = () => setF((x) => ({ ...x, printMode: "partes", parts: (x.parts || []).length ? x.parts : [{
    ...newPart(data.printers, data.filaments, 1), hours: x.hours,
    fils: projFilaments(x).length ? projFilaments(x).map((y) => ({ filamentId: y.filamentId, grams: y.grams || "" })) : [{ filamentId: data.filaments[0] ? data.filaments[0].id : "", grams: "" }],
  }] }));
  /* projeto em partes: os campos de sempre (filamento principal, extras, horas) sao a soma das partes,
     assim estoque, relatorios e troca de cor continuam funcionando como antes */
  const withPartsTotals = (x) => {
    if (x.printMode !== "partes" || !(x.parts || []).length) return { ...x, printMode: "unica", parts: [] };
    const parts = x.parts.map((pt) => ({ ...pt, fils: (pt.fils || []).filter((y) => y.filamentId && num(y.grams) > 0) }));
    const tot = Object.entries(partsFilTotals(parts)).sort((a, b) => b[1] - a[1]);
    return { ...x, parts, hours: +partsHours(parts).toFixed(4),
      filamentId: tot[0] ? tot[0][0] : "", grams: tot[0] ? String(+tot[0][1].toFixed(2)) : "",
      moreFils: tot.slice(1).map(([fid, g]) => ({ id: "pf-" + fid, filamentId: fid, grams: String(+g.toFixed(2)) })) };
  };
  return (
    <React.Fragment>
      <Modal title={isCopy ? "Duplicar projeto" : item ? "Editar projeto" : "Cadastrar projeto"} onClose={() => setModal(null)} wide>
        <Row>
          <div><L>Nome do projeto</L><In value={f.name} onChange={set("name")} placeholder="ex: Chaveiro peixe articulado" /></div>
          <div><L>Status</L>
            <Sel value={f.active === false ? "0" : "1"} onChange={(e) => setF({ ...f, active: e.target.value === "1" })}>
              <option value="1">Ativo (aparece nas listas e no catálogo)</option>
              <option value="0">Inativo (fica guardado, mas oculto)</option>
            </Sel>
          </div>
        </Row>
        <Row>
          <div style={{ gridColumn: "1 / -1" }}><L>Nichos <span style={{ fontWeight: 400, color: "var(--t53)" }}>(clique para marcar quantos quiser · ★ = principal, usado nos gráficos)</span></L>
            {(() => {
              const ns = projNiches(f);
              const setNs = (arr) => setF((x) => ({ ...x, niches: arr, niche: arr[0] || "" }));
              const toggle = (n) => setNs(ns.includes(n) ? ns.filter((y) => y !== n) : [...ns, n]);
              const makeMain = (n) => setNs([n, ...ns.filter((y) => y !== n)]);
              const all = Array.from(new Set([...(data.settings.niches || []), ...ns]));
              return (
                <div className="niche-picker" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  {all.map((n) => {
                    const on = ns.includes(n); const main = ns[0] === n;
                    return (
                      <span key={n} className={"niche-opt" + (on ? " on" : "")} data-n={n} style={{ display: "inline-flex", alignItems: "center", borderRadius: 999, border: on ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: on ? "var(--t88)" : "var(--t28)", overflow: "hidden" }}>
                        {on && <button type="button" className="niche-star" title={main ? "Nicho principal" : "Tornar principal"} onClick={() => makeMain(n)} style={{ background: "none", border: "none", cursor: "pointer", padding: "5px 0 5px 9px", color: main ? "var(--t86)" : "var(--t266)", font: "700 13px Inter,sans-serif" }}>★</button>}
                        <button type="button" className="niche-toggle" onClick={() => toggle(n)} style={{ background: "none", border: "none", cursor: "pointer", padding: on ? "5px 11px 5px 5px" : "5px 11px", font: "600 12.5px Inter,sans-serif", color: on ? "var(--t7)" : "var(--t236)" }}>{n}{on ? " ✓" : ""}</button>
                      </span>
                    );
                  })}
                  <Btn small kind="ghost" style={{ whiteSpace: "nowrap" }} title="Criar nicho novo" onClick={async () => { const n = await askText("Nome do novo nicho:"); if (n && n.trim()) { addNiche(n); const t = n.trim(); setF((x) => { const cur = projNiches(x); const arr = cur.includes(t) ? cur : [...cur, t]; return { ...x, niches: arr, niche: arr[0] || "" }; }); } }}><Plus size={13} />Novo</Btn>
                  {ns.length === 0 && <span style={{ font: "400 12px Inter,sans-serif", color: "var(--t4)" }}>sem nicho</span>}
                </div>
              );
            })()}
          </div>
        </Row>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <button onClick={() => setF({ ...f, printMode: "unica" })} style={toggleBtn(!emPartes)}>Peça única (uma impressora, multicolor ok)</button>
          <button onClick={toPartes} style={toggleBtn(emPartes)}>Em partes (cada parte na sua impressora)</button>
        </div>
        {emPartes ? (
          <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: 12, marginBottom: 12, background: "var(--t68)" }}>
            <div style={{ font: "600 12.5px 'Space Grotesk',sans-serif", color: "var(--t7)", marginBottom: 8 }}>Partes da peça (valores POR PEÇA)</div>
            <PartsEditor parts={f.parts || []} onChange={(parts) => setF({ ...f, parts })} printers={data.printers} filaments={data.filaments} unitLabel="por peça" />
          </div>
        ) : (
        <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: "12px 12px 6px", marginBottom: 12, background: "var(--t68)" }}>
          <div style={{ font: "600 12.5px 'Space Grotesk',sans-serif", color: "var(--t7)", marginBottom: 8 }}>Filamentos da peça (valores POR PEÇA)</div>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 110px 84px 34px", gap: 8, marginBottom: 4, font: "700 10px Inter,sans-serif", color: "var(--t243)", letterSpacing: ".06em" }}>
            <span>FILAMENTO</span><span>TOTAL USADO (G)</span><span style={{ textAlign: "right" }}>CUSTO</span><span />
          </div>
          {(() => {
            const filCost = (fid, g) => { const x = filMap[fid]; return x ? num(g) * (num(x.price) / Math.max(1, num(x.qtyG))) : 0; };
            const mainFil = filMap[f.filamentId];
            return (
              <React.Fragment>
                <div style={{ display: "grid", gridTemplateColumns: "1.4fr 110px 84px 34px", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span title={mainFil ? mainFil.color : ""} style={{ width: 14, height: 14, borderRadius: "50%", background: mainFil ? (mainFil.colorHex || "var(--t253)") : "var(--t28)", border: "1.5px solid var(--t51)", flexShrink: 0 }} />
                    <Combo style={{ flex: 1 }} value={f.filamentId} onChange={(v) => setF({ ...f, filamentId: v })} placeholder="— selecionar —"
                      options={[{ value: "", label: "— selecionar —" }].concat(data.filaments.map((x) => ({ value: x.id, label: x.name, sub: x.type + ", " + (x.color || "sem cor") })))} />
                  </div>
                  <In type="number" min="0" value={f.grams} onChange={set("grams")} title="Filamento total usado por peça" />
                  <div style={{ font: "600 12.5px 'JetBrains Mono',monospace", color: "var(--t6)", textAlign: "right" }}>{fmt(filCost(f.filamentId, f.grams))}</div>
                  <span />
                </div>
                {(f.moreFils || []).map((mf, i) => {
                  const xf = filMap[mf.filamentId];
                  return (
                    <div key={mf.id || i} style={{ display: "grid", gridTemplateColumns: "1.4fr 110px 84px 34px", gap: 8, alignItems: "center", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span title={xf ? xf.color : ""} style={{ width: 14, height: 14, borderRadius: "50%", background: xf ? (xf.colorHex || "var(--t253)") : "var(--t28)", border: "1.5px solid var(--t51)", flexShrink: 0 }} />
                        <Sel style={{ flex: 1 }} value={mf.filamentId} onChange={(e) => setF({ ...f, moreFils: f.moreFils.map((x, idx) => idx === i ? { ...x, filamentId: e.target.value } : x) })}>
                          <option value="">— selecionar —</option>
                          {data.filaments.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.type}, {x.color || "sem cor"})</option>)}
                        </Sel>
                      </div>
                      <In type="number" min="0" value={mf.grams} onChange={(e) => setF({ ...f, moreFils: f.moreFils.map((x, idx) => idx === i ? { ...x, grams: e.target.value } : x) })} title="Filamento total usado por peça" />
                      <div style={{ font: "600 12.5px 'JetBrains Mono',monospace", color: "var(--t6)", textAlign: "right" }}>{fmt(filCost(mf.filamentId, mf.grams))}</div>
                      <button onClick={() => setF({ ...f, moreFils: f.moreFils.filter((_, idx) => idx !== i) })} title="Remover este filamento" style={{ background: "none", border: "1px solid var(--t252)", borderRadius: 9, cursor: "pointer", color: "var(--t251)", height: 34, display: "grid", placeItems: "center" }}><Trash2 size={14} /></button>
                    </div>
                  );
                })}
                {(f.moreFils || []).length < 3 && data.filaments.length > 0 && (
                  <Btn small kind="ghost" style={{ marginBottom: 8 }} onClick={() => setF({ ...f, moreFils: [...(f.moreFils || []), { id: uid(), filamentId: "", grams: "" }] })}>
                    <Plus size={13} />Adicionar filamento ({(f.moreFils || []).length + 2}º de até 4)
                  </Btn>
                )}
                {(projFilaments(f).length > 0) && (
                  <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t243)", paddingBottom: 6 }}>
                    Total: {fmtN(projFilaments(f).reduce((s, x) => s + x.grams, 0))}g/pç · custo de filamento {fmt(filCost(f.filamentId, f.grams) + (f.moreFils || []).reduce((s, m) => s + filCost(m.filamentId, m.grams), 0))}/pç
                  </div>
                )}
              </React.Fragment>
            );
          })()}
        </div>
        )}
        <ColorsEditor on={!!f.colorsOn} colors={f.extraColors || []} filaments={data.filaments} ownColors={projOwnColors(f)}
          onChange={(on, cols) => setF((x) => ({ ...x, colorsOn: on, extraColors: cols }))} />
        <Row>
          <div><L>{emPartes ? "Tempo POR PEÇA (soma das partes)" : "Tempo de impressão POR PEÇA"}</L>
            {emPartes ? (
              <div style={{ ...inputStyle, background: "var(--t100)", color: "var(--t6)" }}>
                máquina <b>{fmtHM(partsHours(f.parts))}</b> · pronta em <b>{fmtHM(partsWall(f.parts))}</b>
              </div>
            ) : (() => {
              const totalH = num(f.hours);
              const hh = Math.floor(totalH);
              const mm = Math.round((totalH - hh) * 60);
              const setHM = (h, m) => setF({ ...f, hours: Math.max(0, num(h)) + Math.max(0, Math.min(59, num(m))) / 60 });
              return (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div style={{ position: "relative" }}>
                    <In type="number" min="0" value={hh || (f.hours === "" ? "" : 0)} onChange={(e) => setHM(e.target.value, mm)} style={{ paddingRight: 34 }} />
                    <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", font: "600 12px Inter,sans-serif", color: "var(--t53)", pointerEvents: "none" }}>h</span>
                  </div>
                  <div style={{ position: "relative" }}>
                    <In type="number" min="0" max="59" value={f.hours === "" ? "" : mm} onChange={(e) => setHM(hh, e.target.value)} style={{ paddingRight: 40 }} />
                    <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", font: "600 12px Inter,sans-serif", color: "var(--t53)", pointerEvents: "none" }}>min</span>
                  </div>
                </div>
              );
            })()}
          </div>
          <div><L>Custo POR PEÇA (R$)</L><In type="number" value={f.cost} onChange={set("cost")} /></div>
        </Row>
        {num(f.cost) > 0 && (
          <div style={{ border: "1px solid var(--t5)", borderRadius: 12, padding: "12px 12px 6px", marginBottom: 12, background: "var(--t68)" }}>
            <div style={{ font: "600 12.5px 'Space Grotesk',sans-serif", color: "var(--t7)", marginBottom: 8 }}>Preços por canal de venda</div>
            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 8, marginBottom: 4, font: "700 10px Inter,sans-serif", color: "var(--t243)", letterSpacing: ".06em" }}>
              <span>CANAL</span><span style={{ textAlign: "right" }}>PREÇO</span><span style={{ textAlign: "right" }}>LUCRO</span>
            </div>
            {Object.entries(calcChannelPrices(f.cost, data.settings)).map(([key, ch]) => (
              <div key={key} style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 8, padding: "3px 0", font: "400 12.5px Inter,sans-serif", color: "var(--t6)", alignItems: "center" }}>
                <span>{ch.label}{ch.feePct ? ` (taxa ${fmtN(ch.feePct)}%)` : ""}</span>
                <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right" }}>{fmt(ch.price)}</span>
                <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right", color: ch.profit >= 0 ? "var(--t7)" : "var(--t251)" }}>{fmt(ch.profit)}</span>
              </div>
            ))}
          </div>
        )}
        <ExtrasEditor extras={f.extras || []} onChange={(ex) => setF({ ...f, extras: ex })} materials={data.materials} />
        <Row cols={1}>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <Btn kind="ghost" onClick={() => setCalc(true)} style={{ width: "100%", justifyContent: "center" }}><CalculatorIc size={15} />Calcular na calculadora (por impressão)</Btn>
          </div>
        </Row>
        <Row cols={1}>
          <div>
            <L>Fotos do projeto (até 4 — a 1ª é a capa)</L>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              {[f.image, ...(f.gallery || [])].filter(Boolean).map((img, i) => (
                <div key={i} style={{ position: "relative" }}>
                  <img src={img} alt="" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8, border: i === 0 ? "2px solid var(--t265)" : "1px solid var(--t51)" }} />
                  {i === 0 && <span style={{ position: "absolute", bottom: -6, left: "50%", transform: "translateX(-50%)", background: "#F47A20", color: "#fff", borderRadius: 999, padding: "0 6px", font: "700 8.5px Inter,sans-serif" }}>CAPA</span>}
                  <button onClick={() => {
                    if (i === 0) { const g = f.gallery || []; setF({ ...f, image: g[0] || "", gallery: g.slice(1) }); }
                    else setF({ ...f, gallery: (f.gallery || []).filter((_, idx) => idx !== i - 1) });
                  }} title="Remover foto" style={{ position: "absolute", top: -7, right: -7, width: 19, height: 19, borderRadius: "50%", background: "#C43A3A", color: "#fff", border: "none", cursor: "pointer", font: "700 11px Inter,sans-serif", lineHeight: 1 }}>×</button>
                </div>
              ))}
              {[f.image, ...(f.gallery || [])].filter(Boolean).length < 4 && (
                <label style={{ ...inputStyle, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, color: "var(--t4)", width: "auto" }}>
                  <ImageIcon size={16} />Adicionar foto
                  <input type="file" accept="image/*" multiple style={{ display: "none" }}
                    onChange={(e) => {
                      const files = [...(e.target.files || [])];
                      files.forEach((file) => compressImage(file, (img) => setF((x) => {
                        const count = [x.image, ...(x.gallery || [])].filter(Boolean).length;
                        if (count >= 4) return x;
                        return x.image ? { ...x, gallery: [...(x.gallery || []), img] } : { ...x, image: img };
                      })));
                      e.target.value = "";
                    }} />
                </label>
              )}
            </div>
          </div>
        </Row>
        <Row cols={1}>
          <div><L>Descrição para o catálogo (opcional)</L><In value={f.catalogDesc || ""} onChange={set("catalogDesc")} placeholder="ex: Articulado, pintado à mão, ideal para presente" /></div>
        </Row>
        <Row>
          <div>
            <L>Preço de venda no catálogo (R$)</L>
            <In type="number" step="0.01" value={f.salePrice || ""} onChange={set("salePrice")} placeholder="vazio = aparece 'Sob consulta'" />
            <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t53)", marginTop: 4 }}>É o único valor que o cliente vê no catálogo — o custo nunca sai daqui. Também vira a sugestão de preço nos orçamentos e vendas.</div>
          </div>
          <div />
        </Row>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
          <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
          <Btn disabled={!f.name} onClick={() => { saveItem("projects", withPartsTotals({ ...f, moreFils: (f.moreFils || []).filter((x) => x.filamentId && num(x.grams) > 0) })); setModal(null); notify(item ? "Projeto atualizado" : "Projeto cadastrado"); }}>Salvar projeto</Btn>
        </div>
      </Modal>
      {calc && <CalcModal data={data} prefill={{ filamentId: f.filamentId, grams: f.grams, fils: projFilaments(f), hours: emPartes ? partsHours(f.parts) : f.hours, qty: f.qty, extras: f.extras, printMode: f.printMode, parts: f.parts }}
        onClose={() => setCalc(false)}
        onApply={(r, extras) => setF((x) => {
          const fp = r.filsPerPiece || [];
          const main = fp.slice().sort((a, b) => num(b.grams) - num(a.grams))[0];
          const rest = main ? fp.filter((y) => y !== main).slice(0, 3) : [];
          const base = {
            ...x, cost: r.unitCost.toFixed(2), extras,
            hours: r.hoursPerPiece || x.hours,
            filamentId: main ? main.filamentId : (r.mainFilamentId || x.filamentId),
            grams: main ? String(main.grams) : (r.gramsPerPiece || x.grams),
            moreFils: main ? rest.map((y) => ({ id: uid(), filamentId: y.filamentId, grams: String(y.grams) })) : (x.moreFils || []),
          };
          return r.printMode === "partes" ? { ...base, printMode: "partes", parts: r.parts || [] } : { ...base, printMode: "unica" };
        })} />}
    </React.Fragment>
  );
}

/* ============================ CATÁLOGO EM PDF ============================ */
export function CatalogModal() {
  const { buildInteractiveCatalog, data, downloadFile, notify, setModal } = useApp();
  /* v4.36: o nicho e so um filtro de visualizacao; a selecao nunca se perde ao trocar de nicho ou buscar.
     Abre com nada marcado. O catalogo sai com tudo que estiver marcado, na ordem escolhida. */
  const [sel, setSel] = useState({});
  /* v4.39: projetos + kits na mesma lista (kit usa o preco digitado como "salePrice") */
  const pool = [...data.projects, ...(data.kits || []).map((k) => ({ ...k, salePrice: k.price, __kit: true }))];
  const [niche, setNiche] = useState("__all");
  const [q, setQ] = useState("");
  const [order, setOrder] = useState("az");
  const NONE = "__none", ALL = "__all", SELV = "__sel";
  const inNiche = (p, k) => (k === NONE ? projNiches(p).length === 0 : hasNiche(p, k));
  const nicheName = (k) => (k === NONE ? "Sem nicho" : k);
  const price = (p) => (num(p.salePrice) > 0 ? num(p.salePrice) : null);
  const idx = Object.fromEntries(pool.map((p, i) => [p.id, i]));
  const ORDERS = { az: "Nome (A→Z)", za: "Nome (Z→A)", pmin: "Menor preço", pmax: "Maior preço", rec: "Mais recentes" };
  const ordered = (list) => {
    const byName = (a, b) => sortCollator.compare(a.name || "", b.name || "");
    return list.slice().sort((a, b) => {
      if (order === "za") return byName(b, a);
      if (order === "pmin" || order === "pmax") {
        const pa = price(a), pb = price(b);
        if (pa == null || pb == null) return pa == null && pb == null ? byName(a, b) : pa == null ? 1 : -1;
        return (order === "pmin" ? pa - pb : pb - pa) || byName(a, b);
      }
      if (order === "rec") return idx[b.id] - idx[a.id];
      return byName(a, b);
    });
  };
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const nicheKeys = Array.from(new Set([...(data.settings.niches || []), ...pool.flatMap((p) => projNiches(p))]))
    .filter((n) => pool.some((p) => hasNiche(p, n)));
  if (pool.some((p) => projNiches(p).length === 0)) nicheKeys.push(NONE);
  const chosenAll = ordered(pool.filter((p) => sel[p.id]));
  const visible = ordered(pool
    .filter((p) => niche === ALL ? true : niche === SELV ? !!sel[p.id] : inNiche(p, niche))
    .filter((p) => !q.trim() || norm(p.name).includes(norm(q.trim()))));
  const countSel = (k) => pool.filter((p) => inNiche(p, k) && sel[p.id]).length;
  const countAll = (k) => pool.filter((p) => inNiche(p, k)).length;
  const markVisible = (v) => setSel((s) => { const n = { ...s }; visible.forEach((p) => { if (v) n[p.id] = true; else delete n[p.id]; }); return n; });
  const chip = (key, label, on, badge) => (
    <button key={key} className="cat-chip" data-key={key} onClick={() => setNiche(key)} style={{
      padding: "6px 12px", borderRadius: 999, cursor: "pointer", whiteSpace: "nowrap",
      border: on ? "1.5px solid var(--t235)" : "1px solid var(--t51)", background: on ? "var(--t88)" : "var(--t28)",
      font: "600 12.5px Inter,sans-serif", color: on ? "var(--t7)" : "var(--t236)",
    }}>{label} <span style={{ font: "600 11px 'JetBrains Mono',monospace", color: badge && badge.startsWith("0/") ? "var(--t196)" : "var(--t86)", marginLeft: 3 }}>{badge}</span></button>
  );
  const breakdown = nicheKeys.map((k) => [nicheName(k), countSel(k)]).filter(([, n]) => n > 0);
  return (
    <Modal title="Gerar catálogo (PDF ou site interativo)" onClose={() => setModal(null)} wide>
      <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t4)", marginBottom: 12 }}>Escolha um nicho, marque os produtos e troque de nicho à vontade — o que já foi marcado continua marcado. O catálogo sai com tudo que estiver marcado, na ordem escolhida.</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {chip(ALL, "Todos", niche === ALL, `${chosenAll.length}/${pool.length}`)}
        {nicheKeys.map((k) => chip(k, nicheName(k), niche === k, `${countSel(k)}/${countAll(k)}`))}
        {chip(SELV, "✓ Selecionados", niche === SELV, String(chosenAll.length))}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 180 }}><L>Buscar</L><In className="cat-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto…" /></div>
        <div><L>Ordenar por</L><Sel className="cat-order" value={order} onChange={(e) => setOrder(e.target.value)} style={{ width: 160 }}>{Object.entries(ORDERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel></div>
        <Btn small kind="ghost" disabled={visible.length === 0} onClick={() => markVisible(true)}><CheckCircle2 size={13} />Marcar todos</Btn>
        <Btn small kind="ghost" disabled={visible.length === 0} onClick={() => markVisible(false)}><XIc size={13} />Desmarcar todos</Btn>
      </div>
      {visible.length === 0 ? (
        <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t4)", padding: "20px 0", textAlign: "center" }}>{niche === SELV ? "Nenhum produto marcado ainda." : "Nenhum produto encontrado."}</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 8, marginBottom: 14, maxHeight: 420, overflowY: "auto" }}>
          {visible.map((p) => (
            <label key={p.id} className="cat-item" style={{ display: "flex", gap: 9, alignItems: "center", border: sel[p.id] ? "1px solid var(--t235)" : "1px solid var(--t5)", borderRadius: 10, padding: "8px 10px", cursor: "pointer", background: sel[p.id] ? "var(--t88)" : "var(--t28)", opacity: p.active === false ? .7 : 1 }}>
              <input type="checkbox" checked={!!sel[p.id]} onChange={(e) => setSel((s) => { const n = { ...s }; if (e.target.checked) n[p.id] = true; else delete n[p.id]; return n; })} style={{ width: 16, height: 16, accentColor: "#14A6A4", flexShrink: 0 }} />
              {p.image ? <img src={p.image} alt="" style={{ width: 34, height: 34, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} /> : <ImageIcon size={20} style={{ color: "#4A5559" }} />}
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", font: "600 12.5px Inter,sans-serif" }}>{p.__kit && <span className="kit-badge" style={{ background: "#F47A20", color: "#fff", borderRadius: 999, padding: "0 6px", font: "700 9.5px Inter,sans-serif", marginRight: 5 }}>KIT</span>}{p.name}{p.active === false && <span style={{ color: "var(--t251)", fontWeight: 500 }}> (inativo)</span>}</span>
                <span style={{ display: "block", font: "500 11px Inter,sans-serif", color: "var(--t53)" }}>{price(p) != null ? fmt(price(p)) : "Sob consulta"}{` · ${nichesText(p) || "Sem nicho"}`}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      <div style={{ position: "sticky", bottom: -1, background: "var(--t28)", borderTop: "1px solid var(--t5)", padding: "10px 0 2px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <span className="cat-count" style={{ font: "500 12.5px Inter,sans-serif", color: "var(--t243)" }}>
          <b style={{ color: chosenAll.length ? "var(--t7)" : "var(--t243)" }}>{chosenAll.length} produto(s) no catálogo</b>
          {breakdown.length > 0 && <span> · {breakdown.map(([n, c]) => `${n} ${c}`).join(" · ")}</span>}
        </span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
          <Btn kind="ghost" disabled={chosenAll.length === 0} onClick={() => setModal({ type: "printCatalog", ids: chosenAll.map((p) => p.id) })}><PrintIc size={15} />Catálogo PDF</Btn>
          <Btn kind="orange" disabled={chosenAll.length === 0} onClick={() => {
            const digits = String((data.storeInfo || {}).phone || "").replace(/\D/g, "");
            if (!digits) { notify("⚠ Preencha o WhatsApp da empresa em Configurações → Dados da empresa antes de gerar (é ele que recebe os pedidos)."); return; }
            downloadFile("index.html", buildInteractiveCatalog(chosenAll.map((p) => p.id)));
            notify("index.html baixado! Coloque numa pasta e arraste em app.netlify.com/drop para gerar seu link.");
          }}><EyeIc size={15} />Site interativo</Btn>
        </div>
      </div>
      <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t4)", marginTop: 10, lineHeight: 1.7, background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "10px 14px" }}>
        <b style={{ color: "var(--t7)" }}>🌐 Como publicar seu link (uma vez só):</b><br />
        1️⃣ O botão laranja baixa o <b>index.html</b> · 2️⃣ Crie uma pasta (ex: "catalogo") e coloque ele dentro · 3️⃣ Entre em <b>app.netlify.com/drop</b> e arraste a <b>pasta</b> · 4️⃣ Pronto — seu link fica tipo <i>printar3d.netlify.app</i>.<br />
        <b>Para atualizar:</b> gere de novo aqui e arraste a pasta no mesmo site (Deploys → arrastar) — o link não muda. Se preferir mandar como arquivo no WhatsApp, pode renomear para <i>catalogo.html</i> que funciona igual.
      </div>
    </Modal>
  );
}

export function PrintCatalogDoc({ ids }) {
  const { catEntry, setModal } = useApp();
  const chosen = ids.map(catEntry).filter(Boolean); /* respeita a ordem escolhida (projetos e kits) */
  const catPrice = (p) => p.price ? fmt(p.price) : "Sob consulta 💬";
  return (
    <PrintFrame title="Catálogo de produtos" onClose={() => setModal(null)}>
      <DocHeader docTitle="CATÁLOGO DE PRODUTOS" docCode={fmtDate(todayISO())} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
        {chosen.map((p) => (
          <div key={p.id} style={{ border: "1px solid #E3EAEA", borderRadius: 12, overflow: "hidden", breakInside: "avoid" }}>
            <div style={{ height: 150, background: "#F7FAFA", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", padding: 6 }}>
              {p.image ? <img src={p.image} alt={p.name} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} /> : <ImageIcon size={26} style={{ color: "var(--t289)" }} />}
            </div>
            <div style={{ padding: "9px 11px", display: "flex", gap: 8, justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ font: "600 12.5px 'Space Grotesk',sans-serif", lineHeight: 1.25 }}>{p.kit && <span style={{ background: "#F47A20", color: "#fff", borderRadius: 999, padding: "1px 7px", font: "700 9px Inter,sans-serif", marginRight: 5, verticalAlign: 1 }}>KIT</span>}{p.name}</div>
                {p.niches.length > 0 && <div style={{ font: "400 10.5px Inter,sans-serif", color: "var(--t257)", marginTop: 2 }}>{p.niches.join(" · ")}</div>}
                {p.kit && p.items && <div className="cat-kit-items" style={{ font: "400 10.5px Inter,sans-serif", color: "#45565A", marginTop: 3, lineHeight: 1.35 }}>Contém: {p.items}</div>}
                <div style={{ font: "700 14px 'Space Grotesk',sans-serif", color: "#0A6E6D", marginTop: 5 }}>{catPrice(p)}</div>
                {p.savings > 0 && <div style={{ font: "700 10px Inter,sans-serif", color: "#B35A00" }}>economize {fmt(p.savings)}</div>}
              </div>
              {(p.colors.length > 0 || p.colorsNote) && (
                <div className="cat-colors" style={{ textAlign: "right", flexShrink: 0, maxWidth: 120 }}>
                  {p.colors.length > 0 ? (
                    <React.Fragment>
                      <div style={{ font: "600 9.5px Inter,sans-serif", color: "var(--t3)", marginBottom: 4 }}>Cores disponíveis:</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "flex-end" }}>{p.colors.map((c) => (
                        <div key={c.name} className="cat-color-row" style={{ display: "flex", alignItems: "center", gap: 5, font: "500 10px Inter,sans-serif", color: "#45565A", whiteSpace: "nowrap" }}>{c.name}<ColorDot hex={c.hex} size={11} title={c.name} /></div>
                      ))}</div>
                    </React.Fragment>
                  ) : <div style={{ font: "600 9.5px Inter,sans-serif", color: "var(--t3)", lineHeight: 1.3 }}>{p.colorsNote}</div>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14, font: "400 11px Inter,sans-serif", color: "var(--t282)" }}>* Valores de referência. Peças personalizadas podem variar conforme tamanho, cores e acabamento — peça seu orçamento!</div>
      <DocFooter />
    </PrintFrame>
  );
}
