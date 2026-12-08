/* Tela investimentos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { EXP_UI } from "../base/acoes-historico.jsx";
import { CHART_COLORS, DEFAULT_ECATS, DEFAULT_FTYPES, ca } from "../base/cores-kits.jsx";
import { Pencil, Plus, SearchIc, Trash2, Wallet, fmt, fmtN, monthKey, num, todayISO, uid, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn, Empty, In, L, Modal, Row, Sel, askConfirm } from "../ui/janelas-campos.jsx";
import { CountUp, HoloDonut, Reveal } from "../ui/numeros.jsx";

export function Expenses() {
  const { ECAT_COLOR, ECAT_ICON, InfoTip, STOCK_CATS, data, delItem, filMap, matMap, setModal, thisMonth } = useApp();
  const ecats = data.settings.ecats || DEFAULT_ECATS;
  const [month, setMonthS] = useState(EXP_UI.month || thisMonth);
  const setMonth = (v) => { EXP_UI.month = v; setMonthS(v); };
  const [cat, setCatS] = useState(EXP_UI.cat);
  const setCat = (v) => { EXP_UI.cat = v; setCatS(v); };
  const [q, setQS] = useState(EXP_UI.q);
  const setQ = (v) => { EXP_UI.q = v; setQS(v); };
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  const shiftM = (d) => { const x = new Date(month + "-15T12:00:00"); x.setMonth(x.getMonth() + d); setMonth(x.toISOString().slice(0, 7)); };
  const monthLabel = new Date(month + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(" de ", " ");
  const monthList = data.expenses.filter((e) => monthKey(e.date) === month);
  const sumOf = (arr) => arr.reduce((s, e) => s + num(e.value), 0);
  const total = sumOf(monthList);
  const prevKey = (() => { const x = new Date(month + "-15T12:00:00"); x.setMonth(x.getMonth() - 1); return x.toISOString().slice(0, 7); })();
  const prevTotal = sumOf(data.expenses.filter((e) => monthKey(e.date) === prevKey));
  const delta = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null;
  const stockSum = sumOf(monthList.filter((e) => STOCK_CATS.includes(e.category)));
  const opSum = total - stockSum;
  const months6 = Array.from({ length: 6 }).map((_, i) => { const x = new Date(month + "-15T12:00:00"); x.setMonth(x.getMonth() - (5 - i)); return x.toISOString().slice(0, 7); });
  const m6 = months6.map((m) => ({ m, v: sumOf(data.expenses.filter((e) => monthKey(e.date) === m)) }));
  const withData = m6.filter((x) => x.v > 0);
  const avg = withData.length ? withData.reduce((s, x) => s + x.v, 0) / withData.length : 0;
  const maxV = Math.max(1, ...m6.map((x) => x.v));
  const catNames = Array.from(new Set([...ecats, ...monthList.map((e) => e.category)]));
  const byCat = catNames.map((c, i) => ({ name: c, value: +sumOf(monthList.filter((e) => e.category === c)).toFixed(2), color: ECAT_COLOR[c] || CHART_COLORS[i % CHART_COLORS.length] })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const list = monthList.filter((e) => (cat === "Todas" || e.category === cat) && (!q || (e.desc || "").toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  const days = []; list.forEach((e) => { const last = days[days.length - 1]; if (last && last.d === e.date) last.items.push(e); else days.push({ d: e.date, items: [e] }); });
  return (
    <div className="neo-exp">
      <div className="neo-pagehead">
        <span className="neo-code">INVESTIMENTOS</span><h2>Compras e gastos</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          <button className="neo-bg2 ic exp-prev" title="Mês anterior" onClick={() => shiftM(-1)}>‹</button>
          <span className="neo-mlabel">{monthLabel}</span>
          <button className="neo-bg2 ic exp-next" title="Próximo mês" onClick={() => shiftM(1)}>›</button>
          <Btn onClick={() => setModal({ type: "expense" })}><Plus size={16} />Lançar gasto</Btn>
        </div>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 Esta é a porta de entrada de tudo que você compra: filamento, materiais, embalagens, energia, ferramentas… As categorias Filamento, Material e Embalagem alimentam o Estoque automaticamente.</div>}
      <div className="neo-ckpis">
        <Reveal className="neo-hud neo-k or" delay={0}><div className="l">Gasto do mês</div><div className="v"><CountUp value={total} format={fmt} /></div>{delta == null ? <span className="neo-kd">sem base para comparar</span> : <span className={"neo-kd " + (delta > 0 ? "dn" : "up")}>{delta > 0 ? "▲" : "▼"} {fmtN(Math.abs(delta), 0)}% vs mês anterior</span>}</Reveal>
        <Reveal className="neo-hud neo-k" delay={60}><div className="l">Virou estoque <InfoTip text="Compras de Filamento, Material e Embalagem. O dinheiro saiu do caixa, mas continua seu em forma de matéria-prima na prateleira — só vira custo quando você imprime e vende a peça (já entra no custo de cada pedido)." /></div><div className="v" style={{ color: "var(--t7)" }}><CountUp value={stockSum} format={fmt} /></div><span className="neo-kd">{total > 0 ? `${fmtN((stockSum / total) * 100, 0)}% · ` : ""}filamento, material, embalagem</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={120}><div className="l">Custo operacional <InfoTip text="Gastos que não voltam como estoque: energia, ferramentas, manutenção, equipamentos, marketing, calibração e outros. É o dinheiro consumido para manter a produção funcionando — se crescer muito, vale olhar essas despesas." /></div><div className="v"><CountUp value={opSum} format={fmt} /></div><span className="neo-kd">energia, ferramentas, outros</span></Reveal>
        <Reveal className="neo-hud neo-k" delay={180}><div className="l">Média mensal <InfoTip text="Média dos meses com gastos entre os últimos 6 meses (até o mês que você está vendo)." /></div><div className="v"><CountUp value={avg} format={fmt} /></div><span className="neo-kd">últimos 6 meses</span></Reveal>
      </div>
      <div className="neo-penbar">
        <div className="neo-fchips">
          <button className={"neo-fchip exp-cat" + (cat === "Todas" ? " on" : "")} data-c="Todas" onClick={() => setCat("Todas")}>Todas {monthList.length}</button>
          {byCat.map((c) => <button key={c.name} className={"neo-fchip exp-cat" + (cat === c.name ? " on" : "")} data-c={c.name} onClick={() => setCat(c.name)}>{ECAT_ICON[c.name] || "•"} {c.name} {monthList.filter((e) => e.category === c.name).length}</button>)}
        </div>
        <div className="neo-search"><SearchIc size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Descrição…" />{q && <button onClick={() => setQ("")}>×</button>}</div>
      </div>
      <div className="neo-expgrid">
        <div className="neo-hud">
          <span className="neo-code">LANÇAMENTOS</span>
          {list.length === 0 ? <Empty icon={Wallet} action={monthList.length ? null : "Lançar gasto"} onAction={() => setModal({ type: "expense" })} text={monthList.length ? "Nenhum gasto neste filtro" : "Nenhum gasto neste mês"} hint="Lance filamento, materiais, embalagens, energia, ferramentas e equipamentos." /> : days.map((g) => (
            <React.Fragment key={g.d}>
              <div className="neo-expday">{new Date(g.d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", weekday: "short" }).replace(".", "").toUpperCase()}<span>{fmt(sumOf(g.items))}</span></div>
              {g.items.map((e) => {
                const isFil = e.category === "Filamento";
                const linked = (e.materialId && matMap[e.materialId]) || (e.filamentId && filMap[e.filamentId]);
                const col = ECAT_COLOR[e.category] || "#7F9A9B";
                const units = num(e.units) > 0 ? `${fmtN(e.units)}${isFil ? " g" : " un"} · ${isFil ? fmt((num(e.value) / num(e.units)) * 1000) + "/kg" : fmt(num(e.value) / num(e.units)) + "/un"}` : "";
                return (
                  <div key={e.id} className="neo-exrow" style={menu === e.id ? { zIndex: 30, position: "relative" } : undefined}>
                    <span className="ic" style={{ color: col, boxShadow: `0 0 10px ${ca(col, "33")}` }}>{ECAT_ICON[e.category] || "•"}</span>
                    <div style={{ minWidth: 0 }}><b>{e.desc || e.category}{linked && <span className="stk">→ ESTOQUE</span>}</b><small>{e.category}{units ? ` · ${units}` : ""}</small></div>
                    <span className="v">{fmt(e.value)}</span>
                    <div className="neo-oacts">
                      <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "expense", item: e })}><Pencil size={13} /></button>
                      <button className={"neo-bg2 ic neo-qmore" + (menu === e.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === e.id ? null : e.id)}>⋯</button>
                      {menu === e.id && <div className="neo-qmenu"><button className="r exp-del" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir o lançamento "${e.desc || e.category}" (${fmt(e.value)})?`)) delItem("expenses", e.id); }}><Trash2 size={13} />Excluir</button></div>}
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
          {list.length > 0 && <div className="neo-exptotal"><span>Total {cat !== "Todas" || q ? "do filtro" : "do mês"}</span><b>{fmt(sumOf(list))}</b></div>}
        </div>
        <div className="neo-col">
          <Reveal className="neo-hud" delay={60}>
            <span className="neo-code">POR CATEGORIA</span>
            {byCat.length === 0 ? <div className="neo-empty">Sem gastos neste mês.</div> : <HoloDonut gid="exp" totalLabel="TOTAL" unit={(v) => fmt(v)} items={byCat} />}
          </Reveal>
          <Reveal className="neo-hud" delay={120}>
            <span className="neo-code">ÚLTIMOS 6 MESES</span>
            <div className="neo-expbars">
              {m6.map((x) => (
                <button key={x.m} className={"exp-bar" + (x.m === month ? " on" : "")} title={`${fmt(x.v)} — clique para ver o mês`} onClick={() => setMonth(x.m)}>
                  <small>{x.v > 0 ? fmtN(Math.round(x.v)) : ""}</small>
                  <i style={{ height: Math.max(2, (x.v / maxV) * 100) + "%" }} />
                  <span>{new Date(x.m + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

export function ExpenseModal({ item }) {
  const { data, notify, saveItem, setModal } = useApp();
  const ecats = data.settings.ecats || DEFAULT_ECATS;
  const ftypes = data.settings.ftypes || DEFAULT_FTYPES;
  const [f, setF] = useState(item ? { units: "", stockAction: "none", ...item } : {
    id: uid(), date: todayISO(), category: "Filamento", desc: "", value: "", units: "",
    stockAction: "new", existingId: "", minStock: 10,
    fType: ftypes[0] || "PLA", fColor: "", fColorHex: "#14A6A4",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const unitCost = num(f.units) > 0 ? num(f.value) / num(f.units) : 0;
  const isFil = f.category === "Filamento" && !item;
  const isMat = ["Material", "Embalagem"].includes(f.category) && !item; /* filamento tem caixa própria (bobina) */
  const stockable = (isFil || isMat) && num(f.units) > 0;
  return (
    <Modal title={item ? "Editar gasto" : "Lançar gasto / compra"} onClose={() => setModal(null)} wide>
      <Row>
        <div><L>Data</L><In type="date" value={f.date} onChange={set("date")} /></div>
        <div><L>Categoria</L><Sel value={f.category} onChange={set("category")}>{ecats.map((c) => <option key={c}>{c}</option>)}</Sel></div>
      </Row>
      <Row cols={1}><div><L>Descrição</L><In value={f.desc} onChange={set("desc")} placeholder={isFil ? "ex: Voolt PLA Verde 1kg" : "ex: Argola de chaveiro 25mm (pacote 200un)"} /></div></Row>
      <Row cols={3}>
        <div><L>Valor pago (R$)</L><In type="number" value={f.value} onChange={set("value")} /></div>
        <div><L>{isFil ? "Quantidade (gramas)" : "Quantas unidades vêm?"}</L><In type="number" value={f.units} onChange={set("units")} placeholder={isFil ? "ex: 1000" : "ex: 200"} /></div>
        <div><L>{isFil ? "Custo por kg" : "Custo por unidade"}</L><In disabled value={num(f.units) > 0 ? (isFil ? fmt(unitCost * 1000) : fmt(unitCost)) : "—"} style={{ background: "var(--t100)" }} /></div>
      </Row>

      {isFil && num(f.units) > 0 && (
        <div style={{ border: "1px dashed var(--t269)", background: "var(--t68)", borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <div style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t7)", marginBottom: 8 }}>🧵 Entrada automática no estoque de filamentos</div>
          <Row>
            <div><L>O que fazer?</L>
              <Sel value={f.stockAction} onChange={set("stockAction")}>
                <option value="new">Cadastrar bobina nova</option>
                <option value="existing">Somar a um filamento existente</option>
                <option value="none">Não controlar estoque deste gasto</option>
              </Sel>
            </div>
            {f.stockAction === "existing" ? (
              <div><L>Filamento existente</L>
                <Sel value={f.existingId} onChange={set("existingId")}>
                  <option value="">— selecionar —</option>
                  {data.filaments.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.type}, {fmtN(x.stockG)}g)</option>)}
                </Sel>
              </div>
            ) : f.stockAction === "new" ? (
              <div><L>Tipo</L><Sel value={f.fType} onChange={set("fType")}>{ftypes.map((t) => <option key={t}>{t}</option>)}</Sel></div>
            ) : <div />}
          </Row>
          {f.stockAction === "new" && (
            <Row>
              <div><L>Cor</L>
                <div style={{ display: "flex", gap: 8 }}>
                  <input type="color" value={f.fColorHex} onChange={set("fColorHex")} style={{ width: 42, height: 38, border: "1px solid var(--t51)", borderRadius: 8, padding: 2, background: "var(--t28)", cursor: "pointer" }} />
                  <In value={f.fColor} onChange={set("fColor")} placeholder="ex: Verde" />
                </div>
              </div>
              <div />
            </Row>
          )}
          <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t268)" }}>
            {f.stockAction === "new" && `Será criada a bobina "${f.desc || "…"}" com ${fmtN(f.units)}g a ${fmt(unitCost * 1000)}/kg.`}
            {f.stockAction === "existing" && `Entrada de ${fmtN(f.units)}g no filamento escolhido (custo médio recalculado).`}
          </div>
        </div>
      )}

      {isMat && num(f.units) > 0 && (
        <div style={{ border: "1px dashed var(--t269)", background: "var(--t68)", borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <div style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t7)", marginBottom: 8 }}>📦 Entrada automática no estoque de materiais</div>
          <Row>
            <div><L>O que fazer?</L>
              <Sel value={f.stockAction} onChange={set("stockAction")}>
                <option value="new">Criar novo item no estoque</option>
                <option value="existing">Somar a um item existente</option>
                <option value="none">Não controlar estoque deste gasto</option>
              </Sel>
            </div>
            {f.stockAction === "existing" ? (
              <div><L>Item existente</L>
                <Sel value={f.existingId} onChange={set("existingId")}>
                  <option value="">— selecionar —</option>
                  {data.materials.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </Sel>
              </div>
            ) : f.stockAction === "new" ? (
              <div><L>Estoque mínimo (alerta)</L><In type="number" value={f.minStock} onChange={set("minStock")} /></div>
            ) : <div />}
          </Row>
          <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t268)" }}>
            {f.stockAction === "new" && `Será criado "${f.desc || "…"}" com ${fmtN(f.units)} un a ${fmt(unitCost)}/un — disponível como material extra na calculadora e nos projetos.`}
            {f.stockAction === "existing" && `Entrada de ${fmtN(f.units)} un no item escolhido, atualizando o custo/un para ${fmt(unitCost)}.`}
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!num(f.value) || (stockable && f.stockAction === "existing" && !f.existingId)} onClick={() => {
          let materialId = f.materialId || "", filamentId = f.filamentId || "";
          if (isFil && stockable && f.stockAction === "new") {
            const fil = { id: uid(), name: f.desc || "Filamento", type: f.fType, color: f.fColor, colorHex: f.fColorHex, qtyG: num(f.units), stockG: num(f.units), price: num(f.value) };
            saveItem("filaments", fil); filamentId = fil.id;
          } else if (isFil && stockable && f.stockAction === "existing" && f.existingId) {
            const fil = data.filaments.find((x) => x.id === f.existingId);
            if (fil) {
              saveItem("filaments", { ...fil, qtyG: num(fil.qtyG) + num(f.units), stockG: num(fil.stockG) + num(f.units), price: num(fil.price) + num(f.value) });
              filamentId = fil.id;
            }
          } else if (isMat && stockable && f.stockAction === "new") {
            const m = { id: uid(), name: f.desc || "Material", category: f.category, unitCost, stock: num(f.units), minStock: num(f.minStock) || 0, movements: [{ id: uid(), date: f.date, type: "entrada", qty: num(f.units), note: "Compra (Investimentos)" }] };
            saveItem("materials", m); materialId = m.id;
          } else if (isMat && stockable && f.stockAction === "existing" && f.existingId) {
            const m = data.materials.find((x) => x.id === f.existingId);
            if (m) {
              saveItem("materials", { ...m, unitCost, stock: num(m.stock) + num(f.units), movements: [{ id: uid(), date: f.date, type: "entrada", qty: num(f.units), note: "Compra (Investimentos)" }, ...(m.movements || [])] });
              materialId = m.id;
            }
          }
          saveItem("expenses", { id: f.id, date: f.date, category: f.category, desc: f.desc, value: f.value, units: f.units, materialId, filamentId });
          setModal(null); notify(stockable && f.stockAction !== "none" ? "Gasto lançado e estoque atualizado" : "Gasto lançado");
        }}>Salvar</Btn>
      </div>
    </Modal>
  );
}
