/* Parte ui/editores
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { Plus, Trash2, XIc, fmt, fmtN, num, uid } from "../base/ordenacao-icones-nuvem.jsx";
import { finTxt, lowTxt } from "../base/acabamentos.js";
import { Btn, Combo, In, Sel } from "./janelas-campos.jsx";

/* --------------------- extra materials (shared editor) ----------------- */
export function ExtrasEditor({ extras, onChange, materials, lote }) {
  const setRow = (i, patch) => onChange(extras.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  const total = extras.reduce((s, e) => {
    const m = materials.find((x) => x.id === e.materialId);
    return s + (m ? num(m.unitCost) * num(e.qty) : 0);
  }, 0);
  const unitLbl = lote ? "Qtd no lote" : "Qtd/peça";
  return (
    <div style={{ border: "1px dashed var(--t51)", borderRadius: 10, padding: 12, marginBottom: 12, background: "var(--t68)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t6)" }}>
          {lote ? "Materiais da impressão — TOTAL do lote (ex: 10 argolas para 10 chaveiros)" : "Materiais extras POR PEÇA (argolas, ímãs, clicks, embalagem…)"}
        </span>
        <Btn small kind="ghost" onClick={() => onChange([...extras, { materialId: materials[0] ? materials[0].id : "", qty: 1 }])} disabled={materials.length === 0}>
          <Plus size={13} />Adicionar
        </Btn>
      </div>
      {materials.length === 0 && (
        <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t53)", marginTop: 6 }}>
          Nenhum material no estoque ainda. Lance a compra na aba Investimentos (categoria Material ou Embalagem, com unidades) que ele aparece aqui automaticamente.
        </div>
      )}
      {extras.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 90px 34px", gap: 8, font: "600 10.5px Inter,sans-serif", color: "var(--t53)", textTransform: "uppercase", marginBottom: 4 }}>
          <span>Material</span><span>{unitLbl}</span><span style={{ textAlign: "right" }}>Custo</span><span />
        </div>
      )}
      {extras.map((e, i) => {
        const m = materials.find((x) => x.id === e.materialId);
        return (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 80px 90px 34px", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <Sel value={e.materialId} onChange={(ev) => setRow(i, { materialId: ev.target.value })}>
              {materials.map((x) => <option key={x.id} value={x.id}>{x.name} ({fmt(x.unitCost)}/un · {fmtN(x.stock)} em estoque)</option>)}
            </Sel>
            <In type="number" min="0" value={e.qty} onChange={(ev) => setRow(i, { qty: ev.target.value })} title={lote ? "Quantidade usada no lote inteiro" : "Quantidade usada em CADA peça"} />
            <div style={{ font: "600 12.5px 'JetBrains Mono',monospace", color: "var(--t6)", textAlign: "right" }}>{m ? fmt(num(m.unitCost) * num(e.qty)) : "—"}</div>
            <button onClick={() => onChange(extras.filter((_, idx) => idx !== i))} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t251)" }}><XIc size={15} /></button>
          </div>
        );
      })}
      {extras.length > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", font: "600 12.5px Inter,sans-serif", color: "var(--t7)", borderTop: "1px dashed var(--t51)", paddingTop: 8 }}>
          <span>{lote ? "Total de extras do lote" : "Total de extras por peça"}</span><span style={{ fontFamily: "'JetBrains Mono',monospace" }}>{fmt(total)}</span>
        </div>
      )}
    </div>
  );
}
export const extrasCostOf = (extras, materials) => (extras || []).reduce((s, e) => {
  const m = materials.find((x) => x.id === e.materialId);
  return s + (m ? num(m.unitCost) * num(e.qty) : 0);
}, 0);

/* ------------------- impressao em partes (v4.34) -------------------
   Cada parte: { id, name, printerId, hours (decimal), fils: [{ filamentId, grams }] }.
   Tempo de maquina = soma das partes (gera custo e horas de uso).
   Pronta em = impressora mais carregada (as maquinas trabalham ao mesmo tempo). */
export const newPart = (printers, filaments, n) => ({ id: uid(), name: "Parte " + (n || 1), printerId: printers[0] ? printers[0].id : "", hours: "", fils: [{ filamentId: filaments[0] ? filaments[0].id : "", grams: "" }] });
export const partsHours = (parts) => (parts || []).reduce((s, p) => s + num(p.hours), 0);
export const partsByPrinter = (parts, override) => (parts || []).reduce((m, p) => {
  const pid = ((override || {})[p.id]) || p.printerId || "";
  m[pid] = (m[pid] || 0) + num(p.hours); return m;
}, {});
export const partsWall = (parts, override) => { const v = Object.values(partsByPrinter(parts, override)); return v.length ? Math.max(...v) : 0; };
export const partsFilTotals = (parts) => (parts || []).reduce((m, p) => {
  (p.fils || []).forEach((x) => { if (x.filamentId && num(x.grams) > 0) m[x.filamentId] = (m[x.filamentId] || 0) + num(x.grams); });
  return m;
}, {});
export const partsGrams = (parts) => (parts || []).reduce((s, p) => s + (p.fils || []).reduce((a, x) => a + num(x.grams), 0), 0);
/* energia e depreciacao de cada parte com a impressora daquela parte */
export const partsMachineCost = (parts, printers, kwhPrice) => (parts || []).reduce((acc, p) => {
  const pr = (printers || []).find((x) => x.id === p.printerId);
  const h = num(p.hours);
  acc.energy += (pr ? num(pr.watts) : 0) / 1000 * h * num(kwhPrice);
  acc.depr += (pr && num(pr.lifeH) > 0 ? num(pr.price) / num(pr.lifeH) : 0) * h;
  return acc;
}, { energy: 0, depr: 0 });
export const scaleParts = (parts, k) => (parts || []).map((p) => ({ ...p, id: p.id || uid(), hours: +(num(p.hours) * k).toFixed(4),
  fils: (p.fils || []).map((x) => ({ ...x, grams: num(x.grams) > 0 ? +(num(x.grams) * k).toFixed(2) : x.grams })) }));
export const fmtHM = (h) => { const t = Math.round(num(h) * 60); const hh = Math.floor(t / 60), mm = t % 60; return hh + "h" + String(mm).padStart(2, "0"); };

export function PartsEditor({ parts, onChange, printers, filaments, unitLabel, onGcode }) {
  const list = parts || [];
  const upd = (i, patch) => onChange(list.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const updFil = (i, k, patch) => upd(i, { fils: list[i].fils.map((x, j) => (j === k ? { ...x, ...patch } : x)) });
  const filOf = (id) => filaments.find((x) => x.id === id);
  const priceG = (id) => { const x = filOf(id); return x ? num(x.price) / Math.max(1, num(x.qtyG)) : 0; };
  const byPr = partsByPrinter(list);
  const prName = (id) => { const x = printers.find((y) => y.id === id); return x ? x.name : "sem impressora"; };
  const mini = { font: "600 10px Inter,sans-serif", color: "var(--t53)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 3 };
  return (
    <div>
      {list.map((p, i) => {
        const hh = Math.floor(num(p.hours)); const mm = Math.round((num(p.hours) - hh) * 60);
        const setHM = (h, m) => upd(i, { hours: Math.max(0, num(h)) + Math.max(0, Math.min(59, num(m))) / 60 });
        const g = (p.fils || []).reduce((s, x) => s + num(x.grams), 0);
        const c = (p.fils || []).reduce((s, x) => s + num(x.grams) * priceG(x.filamentId), 0);
        return (
          <div key={p.id || i} className="part-card" style={{ border: "1px solid var(--t5)", borderRadius: 10, padding: 10, marginBottom: 8, background: "var(--t28)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.1fr 64px 64px 34px", gap: 8, alignItems: "end", marginBottom: 8 }}>
              <div><div style={mini}>Parte</div><In value={p.name} onChange={(e) => upd(i, { name: e.target.value })} placeholder="ex: Base" /></div>
              <div><div style={mini}>Impressora</div>
                <Combo value={p.printerId} onChange={(v) => upd(i, { printerId: v })} placeholder="—"
                  options={[{ value: "", label: "—" }].concat(printers.map((x) => ({ value: x.id, label: x.name, sub: num(x.watts) + "W" })))} />
              </div>
              <div><div style={mini}>Horas</div><In type="number" min="0" value={p.hours === "" ? "" : hh} onChange={(e) => setHM(e.target.value, mm)} placeholder="h" /></div>
              <div><div style={mini}>Min</div><In type="number" min="0" max="59" value={p.hours === "" ? "" : mm} onChange={(e) => setHM(hh, e.target.value)} placeholder="min" /></div>
              {list.length > 1
                ? <button title="Remover esta parte" onClick={() => onChange(list.filter((_, j) => j !== i))} style={{ background: "none", border: "1px solid var(--t252)", borderRadius: 9, cursor: "pointer", color: "var(--t251)", height: 38, display: "grid", placeItems: "center" }}><Trash2 size={14} /></button>
                : <span />}
            </div>
            {(p.fils || []).map((x, k) => {
              const fl = filOf(x.filamentId);
              return (
                <div key={k} style={{ display: "grid", gridTemplateColumns: "1fr 90px 84px 30px", gap: 8, alignItems: "center", marginBottom: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ width: 13, height: 13, borderRadius: "50%", background: fl ? (fl.colorHex || "var(--t253)") : "var(--t28)", border: "1.5px solid var(--t51)", flexShrink: 0 }} />
                    <Combo style={{ flex: 1 }} value={x.filamentId} onChange={(v) => updFil(i, k, { filamentId: v })} placeholder="— selecionar —"
                      options={filaments.map((y) => ({ value: y.id, label: y.name, sub: y.type + ", " + (y.color || "sem cor") + finTxt(y) + " · " + fmtN(y.stockG) + "g" }))} />
                  </div>
                  <In type="number" min="0" value={x.grams} onChange={(e) => updFil(i, k, { grams: e.target.value })} placeholder="g" title={"Gramas totais deste filamento " + (unitLabel || "")} />
                  <div style={{ font: "600 12px 'JetBrains Mono',monospace", color: "var(--t6)", textAlign: "right" }}>{fmt(num(x.grams) * priceG(x.filamentId))}</div>
                  {(p.fils || []).length > 1
                    ? <button title="Remover filamento" onClick={() => upd(i, { fils: p.fils.filter((_, j) => j !== k) })} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t251)" }}><XIc size={14} /></button>
                    : <span />}
                </div>
              );
            })}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 2 }}>
              <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
                <Btn small kind="ghost" onClick={() => upd(i, { fils: [...(p.fils || []), { filamentId: "", grams: "" }] })}><Plus size={12} />Cor nesta parte</Btn>
                {onGcode && <button type="button" className="gc-btn gc-btn-sm" onClick={() => onGcode(i)} title="Ler o G-code desta parte: preenche as cores, os gramas e o tempo dela">📄 G-code desta parte</button>}
              </span>
              <span style={{ font: "500 11.5px Inter,sans-serif", color: "var(--t243)" }}>{fmtN(g, 1)}g · {fmtHM(p.hours)} · filamento {fmt(c)}</span>
            </div>
          </div>
        );
      })}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Btn small kind="ghost" onClick={() => onChange([...list, newPart(printers, filaments, list.length + 1)])}><Plus size={13} />Adicionar parte</Btn>
        {list.length > 0 && (
          <span style={{ font: "500 12px Inter,sans-serif", color: "var(--t7)" }}>
            {Object.entries(byPr).map(([pid, h]) => `${prName(pid)}: ${fmtHM(h)}`).join(" · ")}
            {"  —  "}máquina <b>{fmtHM(partsHours(list))}</b> · pronta em <b>{fmtHM(partsWall(list))}</b>
          </span>
        )}
      </div>
    </div>
  );
}

/* ------------------------- cost calculation core ---------------------- */
/* energyOverride/deprOverride: usados no modo "em partes" (cada parte com sua impressora) */
