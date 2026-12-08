/* Tela impressoras
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { Pencil, Plus, PrinterIc, Trash2, WrenchIc, fmt, fmtDate, fmtN, num, todayISO, uid, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn, Empty, In, L, Modal, Row, askConfirm } from "../ui/janelas-campos.jsx";

/* ============================== IMPRESSORAS ============================ */
export function Printers() {
  const { data, delItem, setModal } = useApp();
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!(e.target.closest && e.target.closest(".neo-qmenu, .neo-qmore"))) setMenu(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);
  const every = Math.max(1, num(data.settings.maintEveryH));
  return (
    <div>
      <div className="neo-cfhead"><span className="neo-code">IMPRESSORAS</span><h3>Suas máquinas</h3><span style={{ marginLeft: "auto" }}><Btn onClick={() => setModal({ type: "printer" })}><Plus size={16} />Cadastrar impressora</Btn></span><div className="d">Valor e data de compra entram no relatório de retorno do investimento; consumo e vida útil, no custo de cada peça.</div></div>
      {data.printers.length === 0 ? <Empty icon={PrinterIc} action="Cadastrar impressora" onAction={() => setModal({ type: "printer" })} text="Nenhuma impressora cadastrada" hint="Cadastre suas máquinas para calcular desgaste, energia e acompanhar a manutenção." /> : (
        <div className="neo-cfprs">
          {data.printers.map((p) => {
            const sinceMaint = num(p.hoursUsed) - num(p.lastMaintH || 0);
            const maintPct = Math.min(100, (sinceMaint / every) * 100);
            const left = every - sinceMaint;
            const lifeH = num(p.lifeH) || num(data.settings.printerLifeH);
            const lifePct = lifeH > 0 ? Math.min(100, (num(p.hoursUsed) / lifeH) * 100) : 0;
            const deprH = lifeH > 0 ? num(p.price) / lifeH : 0;
            const mCol = maintPct >= 100 ? "#FF6B6B" : maintPct > 70 ? "#FFD166" : "#3FD1CE";
            return (
              <div key={p.id} className="neo-cfpr cfg-pr" data-id={p.id} style={menu === p.id ? { zIndex: 30, position: "relative" } : undefined}>
                <div className="top">
                  <span className="ico"><PrinterIc size={22} /></span>
                  <div style={{ minWidth: 0 }}><div className="nm">{p.name}</div><div className="md">{[p.brand, p.model].filter(Boolean).join(" · ") || "—"}</div></div>
                  <div className="neo-oacts" style={{ marginLeft: "auto" }}>
                    <button className="neo-bg2 ic" title="Editar" onClick={() => setModal({ type: "printer", item: p })}><Pencil size={13} /></button>
                    <button className={"neo-bg2 ic neo-qmore" + (menu === p.id ? " on" : "")} title="Mais opções" onClick={() => setMenu(menu === p.id ? null : p.id)}>⋯</button>
                    {menu === p.id && <div className="neo-qmenu"><button onClick={() => { setMenu(null); setModal({ type: "maint", item: p }); }}><WrenchIc size={13} />Registrar manutenção</button><button className="r pr-del" onClick={async () => { setMenu(null); if (await askConfirm(`Excluir "${p.name}"?`)) delItem("printers", p.id); }}><Trash2 size={13} />Excluir</button></div>}
                  </div>
                </div>
                <div className="g">
                  <div>Valor<b style={!num(p.price) ? { color: "var(--t48)" } : undefined}>{num(p.price) ? fmt(p.price) : "—"}</b></div>
                  <div>Compra<b style={!p.date ? { color: "var(--t48)" } : undefined}>{p.date ? fmtDate(p.date) : "—"}</b></div>
                  <div>Consumo<b>{fmtN(p.watts)} W</b></div>
                  <div>Horas de uso<b>{fmtN(p.hoursUsed, 1)} h</b></div>
                  <div>Desgaste/h<b>{fmt(deprH)}</b></div>
                  <div>Vida útil<b>{fmtN(lifeH)} h</b></div>
                </div>
                <div className="bl"><span>MANUTENÇÃO · {fmtN(sinceMaint, 0)} h de {fmtN(every)} h</span>{maintPct >= 100 ? <span style={{ color: "var(--t102)" }}>REVISAR ⚠</span> : <span style={{ color: mCol }}>faltam {fmtN(left, 0)} h</span>}</div>
                <div className="bar"><i style={{ width: `${maintPct}%`, background: maintPct >= 100 ? "#FF6B6B" : maintPct > 70 ? "linear-gradient(90deg,#F5821F,#FFD166)" : "linear-gradient(90deg,#14B8B2,#3FD1CE)" }} /></div>
                <div className="bl"><span>VIDA ÚTIL · {fmtN(lifePct, 0)}%</span><span>{fmtN(Math.max(0, lifeH - num(p.hoursUsed)), 0)} h restantes</span></div>
                <div className="bar"><i style={{ width: `${lifePct}%`, background: "#6FA0EA" }} /></div>
                <div className="bl" style={{ marginTop: 10 }}>
                  <span>{p.lastMaintDate ? `Última manutenção: ${fmtDate(p.lastMaintDate)}` : "Sem manutenção registrada"}{(p.maintLog && p.maintLog.length) ? ` · ${p.maintLog.length} no histórico` : ""}</span>
                  <Btn small kind={maintPct >= 100 ? "primary" : "ghost"} onClick={() => setModal({ type: "maint", item: p })}><WrenchIc size={13} />Registrar manutenção</Btn>
                </div>
                {(!p.date || !num(p.price)) && <div className="warn cfg-pr-warn">⚠ {!num(p.price) && !p.date ? "Sem valor e sem data de compra" : !p.date ? "Sem data de compra" : "Sem valor de compra"} — cadastre para ver o retorno do investimento em Relatórios.</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MaintModal({ item }) {
  const { notify, saveItem, setModal } = useApp();
  const [f, setF] = useState({ date: todayISO(), notes: "", cost: "", toFin: false });
  const save = () => {
    const entry = { id: uid(), date: f.date, notes: f.notes, cost: num(f.cost), hours: num(item.hoursUsed) };
    const log = (item.maintLog || []).concat(entry);
    saveItem("printers", { ...item, lastMaintH: num(item.hoursUsed), lastMaintDate: f.date, maintLog: log });
    if (num(f.cost) > 0 && f.toFin) { saveItem("cashflow", { id: uid(), date: f.date, kind: "out", desc: `Manutenção: ${item.name}${f.notes ? " — " + f.notes : ""}`, value: num(f.cost) }); }
    setModal(null); notify("Manutenção registrada");
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={`Manutenção — ${item.name}`} onClose={() => setModal(null)}>
      <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t4)", background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 10, padding: "9px 11px", marginBottom: 12 }}>
        Registrar zera o contador de horas desde a última manutenção (atual: {fmtN(num(item.hoursUsed) - num(item.lastMaintH || 0), 0)}h).
      </div>
      <Row>
        <div><L>Data</L><In type="date" value={f.date} onChange={set("date")} /></div>
        <div><L>Custo (R$) — opcional</L><In type="number" value={f.cost} onChange={set("cost")} placeholder="0,00" /></div>
      </Row>
      <Row cols={1}><div><L>O que foi feito</L><In value={f.notes} onChange={set("notes")} placeholder="ex: troca de bico, lubrificação dos eixos" /></div></Row>
      {num(f.cost) > 0 && (
        <label style={{ display: "flex", alignItems: "center", gap: 8, font: "400 13px Inter,sans-serif", color: "var(--t6)", marginBottom: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={f.toFin} onChange={(e) => setF({ ...f, toFin: e.target.checked })} /> Lançar este custo no Financeiro (saída)
        </label>
      )}
      {(item.maintLog && item.maintLog.length > 0) && (
        <div style={{ marginBottom: 12 }}>
          <L>Histórico</L>
          <div style={{ border: "1px solid var(--t85)", borderRadius: 8, maxHeight: 160, overflowY: "auto" }}>
            {item.maintLog.slice().reverse().map((mx) => (
              <div key={mx.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 10px", borderBottom: "1px solid var(--t272)", font: "400 12px Inter,sans-serif" }}>
                <span><b>{fmtDate(mx.date)}</b>{mx.notes ? " — " + mx.notes : ""}</span>
                {num(mx.cost) > 0 && <span style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--t251)" }}>{fmt(num(mx.cost))}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn onClick={save}>Registrar manutenção</Btn>
      </div>
    </Modal>
  );
}

export function PrinterModal({ item }) {
  const { data, notify, saveItem, setModal } = useApp();
  const [f, setF] = useState(item || { id: uid(), name: "", brand: "", model: "", price: "", date: todayISO(), hoursUsed: 0, watts: 150, lifeH: data.settings.printerLifeH, lastMaintH: 0 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={item ? "Editar impressora" : "Cadastrar impressora"} onClose={() => setModal(null)}>
      <Row cols={1}><div><L>Nome (apelido)</L><In value={f.name} onChange={set("name")} placeholder="ex: Kobra X Principal" /></div></Row>
      <Row>
        <div><L>Marca</L><In value={f.brand} onChange={set("brand")} placeholder="ex: Anycubic" /></div>
        <div><L>Modelo</L><In value={f.model} onChange={set("model")} placeholder="ex: Kobra X" /></div>
      </Row>
      <Row>
        <div><L>Valor pago (R$)</L><In type="number" value={f.price} onChange={set("price")} /></div>
        <div><L>Data de compra</L><In type="date" value={f.date} onChange={set("date")} /></div>
      </Row>
      <Row cols={3}>
        <div><L>Horas de uso</L><In type="number" value={f.hoursUsed} onChange={set("hoursUsed")} /></div>
        <div><L>Consumo (W)</L><In type="number" value={f.watts} onChange={set("watts")} /></div>
        <div><L>Vida útil (h)</L><In type="number" value={f.lifeH} onChange={set("lifeH")} /></div>
      </Row>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn kind="ghost" onClick={() => setModal(null)}>Cancelar</Btn>
        <Btn disabled={!f.name} onClick={() => { saveItem("printers", { ...f }); setModal(null); notify("Impressora salva"); }}>Salvar impressora</Btn>
      </div>
    </Modal>
  );
}
