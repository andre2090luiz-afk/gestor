/* Parte base/calculadora
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { Plus, XIc, fmt, fmtN, num, useState } from "./ordenacao-icones-nuvem.jsx";
import { finTxt, lowTxt } from "./acabamentos.js";
import { ExtrasEditor, PartsEditor, extrasCostOf, fmtHM, newPart, partsHours, partsMachineCost, partsWall, scaleParts } from "../ui/editores.jsx";
import { Btn, Combo, In, L, Modal, Row } from "../ui/janelas-campos.jsx";
import { GcodeModal } from "../telas/gcode.jsx";

/* ------------------------- cost calculation core ---------------------- */
/* energyOverride/deprOverride: usados no modo "em partes" (cada parte com sua impressora) */
export function calcPrint({ mode, pieces, materialCost, hoursTotal, watts, kwhPrice, deprPerH, failureRate, laborH, laborRate, fixed, margin, extrasCost, maintMarginPct, energyOverride, deprOverride }) {
  const q = Math.max(1, num(pieces));
  const matPieces = num(materialCost);
  const energy = energyOverride != null ? num(energyOverride) : (num(watts) / 1000) * num(hoursTotal) * num(kwhPrice);
  const depr = mode === "completo" ? (deprOverride != null ? num(deprOverride) : num(deprPerH) * num(hoursTotal)) : 0;
  const labor = mode === "completo" ? num(laborH) * num(laborRate) : 0;
  const fix = mode === "completo" ? num(fixed) : 0;
  const extras = num(extrasCost);
  const preMaint = matPieces + energy + depr + labor + fix + extras;
  const maint = mode === "completo" ? preMaint * (num(maintMarginPct) / 100) : 0;
  const subtotal = preMaint + maint;
  const fail = mode === "completo" ? subtotal * (num(failureRate) / 100) : 0;
  const totalCost = subtotal + fail;
  const totalPrice = totalCost * (1 + num(margin) / 100);
  return { matPieces, energy, depr, labor, fix, extras, maint, fail, totalCost, totalPrice, unitCost: totalCost / q, unitPrice: totalPrice / q, qty: q };
}

/* ------------------- multichannel pricing (revenda/varejo/marketplaces) ------------------- */
export function calcChannelPrices(unitCost, settings) {
  const cost = num(unitCost);
  const s = settings || {};
  const withMultiplier = (mult) => { const price = cost * num(mult); return { price, profit: price - cost, feePct: 0 }; };
  // price such that, after the marketplace fee is deducted, profit over cost matches defaultMargin
  const withFee = (feePct) => {
    const fee = num(feePct) / 100;
    const marginFrac = num(s.defaultMargin) / 100;
    const price = fee < 1 ? (cost * (1 + marginFrac)) / (1 - fee) : 0;
    const profit = price * (1 - fee) - cost;
    return { price, profit, feePct: num(feePct) };
  };
  return {
    resale: { label: "Revendedor", ...withMultiplier(s.resaleMultiplier || 3) },
    final: { label: "Consumidor final", ...withMultiplier(s.finalMultiplier || 5) },
    shopee: { label: "Shopee", ...withFee(s.shopeeFeePct) },
    mlClassic: { label: "Mercado Livre clássico", ...withFee(s.mlClassicFeePct) },
    mlPremium: { label: "Mercado Livre premium", ...withFee(s.mlPremiumFeePct) },
    tiktok: { label: "TikTok Shop", ...withFee(s.tiktokFeePct) },
  };
}

/* --------------------------- Calculator modal -------------------------- */
export function CalcModal({ data, onClose, onApply, prefill }) {
  const s = data.settings;
  const pf = prefill || {};
  const pieces0 = Math.max(1, num(pf.qty) || 1);
  const h0 = pf.hours ? num(pf.hours) * pieces0 : 0;
  const pfParts = pf.printMode === "partes" && (pf.parts || []).length ? scaleParts(pf.parts, pieces0) : null;
  const [f, setF] = useState({
    mode: "completo",
    print: pfParts ? "partes" : "unica",
    pieces: pieces0,
    hoursH: h0 ? Math.floor(h0) : "", hoursM: h0 ? Math.round((h0 % 1) * 60) : "",
    printerId: data.printers[0] ? data.printers[0].id : "", manualWatts: "",
    manualKg: "", laborH: 0.5, fixed: "", margin: s.defaultMargin,
  });
  const pfFils = (pf.fils || []).filter((x) => x.filamentId);
  const [fils, setFils] = useState(
    pfFils.length
      ? pfFils.map((x) => ({ filamentId: x.filamentId, grams: num(x.grams) > 0 ? String(+(num(x.grams) * pieces0).toFixed(1)) : "" }))
      : pf.filamentId || pf.grams
      ? [{ filamentId: pf.filamentId || "", grams: pf.grams ? String(+(num(pf.grams) * pieces0).toFixed(1)) : "" }]
      : [{ filamentId: data.filaments[0] ? data.filaments[0].id : "", grams: "" }]
  );
  const [parts, setParts] = useState(pfParts || [
    { ...newPart(data.printers, data.filaments, 1), fils: fils.map((x) => ({ ...x })) },
  ]);
  const [extras, setExtras] = useState((pf.extras || []).map((e) => ({ materialId: e.materialId, qty: +(num(e.qty) * pieces0).toFixed(2) })));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setFil = (i, patch) => setFils(fils.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const emPartes = f.print === "partes";
  const [gc, setGc] = useState(null);

  const pr = data.printers.find((x) => x.id === f.printerId);
  const watts = f.manualWatts !== "" ? num(f.manualWatts) : pr ? num(pr.watts) : 0;
  const deprPerH = pr && num(pr.lifeH) > 0 ? num(pr.price) / num(pr.lifeH) : 0;
  const extrasCost = extrasCostOf(extras, data.materials);

  const priceKgOf = (row) => {
    const fil = data.filaments.find((x) => x.id === row.filamentId);
    if (fil) return (num(fil.price) / Math.max(1, num(fil.qtyG))) * 1000;
    return num(f.manualKg);
  };
  /* linhas de filamento efetivas: no modo partes, todas as cores de todas as partes */
  const filRows = emPartes ? parts.flatMap((p) => p.fils || []) : fils;
  const materialCost = filRows.reduce((sum, r) => sum + num(r.grams) * (priceKgOf(r) / 1000), 0);
  const gramsAll = filRows.reduce((sum, r) => sum + num(r.grams), 0);
  const hoursTotal = emPartes ? partsHours(parts) : num(f.hoursH) + num(f.hoursM) / 60;
  const wallHours = emPartes ? partsWall(parts) : hoursTotal;
  const machine = emPartes ? partsMachineCost(parts, data.printers, s.kwhPrice) : null;
  const hasManual = !emPartes && fils.some((r) => !data.filaments.find((x) => x.id === r.filamentId));
  const usoPorFil = filRows.reduce((m, r) => { if (r.filamentId) m[r.filamentId] = (m[r.filamentId] || 0) + num(r.grams); return m; }, {});
  const lowFils = Object.entries(usoPorFil).map(([id, g]) => ({ fil: data.filaments.find((x) => x.id === id), g })).filter((x) => x.fil && num(x.fil.stockG) < x.g);

  const r = calcPrint({
    mode: f.mode, pieces: f.pieces, materialCost, hoursTotal,
    watts, kwhPrice: s.kwhPrice, deprPerH, failureRate: s.failureRate,
    laborH: f.laborH, laborRate: s.laborRate, fixed: f.fixed, margin: f.margin, extrasCost,
    maintMarginPct: s.maintMarginPct,
    energyOverride: machine ? machine.energy : null, deprOverride: machine ? machine.depr : null,
  });
  const profitPerHour = hoursTotal > 0 ? (r.totalPrice - r.totalCost) / hoursTotal : 0;

  const row = (lbl, val, hide) => hide ? null : (
    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 8, padding: "4px 0", font: "400 13px Inter,sans-serif", color: "var(--t6)", alignItems: "center" }}>
      <span>{lbl}</span>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right" }}>{fmt(val)}</span>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right", color: "var(--t243)" }}>{fmt(val / r.qty)}</span>
    </div>
  );
  const toggleBtn = (on) => ({
    flex: 1, padding: "8px 0", borderRadius: 9, cursor: "pointer",
    border: on ? "1.5px solid var(--t235)" : "1px solid var(--t51)",
    background: on ? "var(--t88)" : "var(--t28)",
    font: "600 13px Inter,sans-serif", color: on ? "var(--t7)" : "var(--t4)",
  });

  return (
    <Modal title="Calculadora de precificação — por impressão" onClose={onClose} wide>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {["simples", "completo"].map((m) => (
          <button key={m} onClick={() => setF({ ...f, mode: m })} style={toggleBtn(f.mode === m)}>{m === "simples" ? "Cálculo simples" : "Cálculo completo"}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <button onClick={() => setF({ ...f, print: "unica" })} style={toggleBtn(!emPartes)}>Peça única <span style={{ fontWeight: 400, opacity: .8 }}>(uma impressora, multicolor ok)</span></button>
        <button onClick={() => setF({ ...f, print: "partes" })} style={toggleBtn(emPartes)}>Em partes <span style={{ fontWeight: 400, opacity: .8 }}>(cada parte na sua impressora)</span></button>
      </div>
      <div className="gc-calc">
        <span>Tem o G-code? O Gestor lê o arquivo e preenche {emPartes ? "a parte" : "filamentos, tempo e impressora"} sozinho.</span>
        {!emPartes && <button type="button" className="gc-btn" onClick={() => setGc({ part: -1 })}>📄 Ler G-code do fatiador</button>}
      </div>
      <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t243)", marginBottom: 14 }}>
        {emPartes
          ? "Lance cada parte com a impressora, o tempo e o filamento total que ela usa (como sai no fatiador). Energia e desgaste são calculados com a impressora de cada parte."
          : "Copie os valores direto do fatiador: o filamento total de cada cor e o tempo total. O resultado sai em duas colunas: impressão inteira e por peça."}
      </div>

      <div style={{ font: "600 11px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>1 · A impressão</div>
      {emPartes ? (
        <React.Fragment>
          <Row cols={3}>
            <div><L>Peças nesta impressão</L><In type="number" min="1" value={f.pieces} onChange={set("pieces")} /></div>
            <div /><div />
          </Row>
          <div style={{ border: "1px dashed var(--t51)", borderRadius: 10, padding: 12, marginBottom: 12, background: "var(--t68)" }}>
            <PartsEditor parts={parts} onChange={setParts} printers={data.printers} filaments={data.filaments} unitLabel="nesta impressão" onGcode={(i) => setGc({ part: i })} />
            {lowFils.length > 0 && (
              <div style={{ font: "600 12px Inter,sans-serif", color: "var(--t251)", background: "var(--t254)", borderRadius: 8, padding: "8px 12px", marginTop: 8 }}>
                ⚠ Estoque insuficiente: {lowFils.map((x) => `${x.fil.name} precisa de ${fmtN(x.g)}g e tem ${fmtN(x.fil.stockG)}g`).join(" · ")}
              </div>
            )}
          </div>
        </React.Fragment>
      ) : (
        <React.Fragment>
          <Row cols={3}>
            <div><L>Peças nesta impressão</L><In type="number" min="1" value={f.pieces} onChange={set("pieces")} /></div>
            <div><L>Tempo total</L>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <In type="number" min="0" value={f.hoursH} onChange={set("hoursH")} placeholder="h" />
                <span style={{ font: "600 13px Inter,sans-serif", color: "var(--t243)" }}>h</span>
                <In type="number" min="0" max="59" value={f.hoursM} onChange={set("hoursM")} placeholder="min" />
                <span style={{ font: "600 13px Inter,sans-serif", color: "var(--t243)" }}>m</span>
              </div>
            </div>
            <div><L>Impressora {pr && f.manualWatts === "" ? `· ${num(pr.watts)}W` : ""}</L>
              <Combo value={f.printerId} onChange={(v) => setF({ ...f, printerId: v })} placeholder="— manual —"
                options={[{ value: "", label: "— manual —" }].concat(data.printers.map((x) => ({ value: x.id, label: x.name, sub: num(x.watts) + "W" })))} />
            </div>
          </Row>

          <div style={{ border: "1px dashed var(--t51)", borderRadius: 10, padding: 12, marginBottom: 12, background: "var(--t68)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t6)" }}>Filamentos da impressão (adicione mais para multicolor)</span>
              <Btn small kind="ghost" onClick={() => setFils([...fils, { filamentId: data.filaments[0] ? data.filaments[0].id : "", grams: "" }])}><Plus size={13} />Filamento</Btn>
            </div>
            <div className="calc-fr" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 84px 76px 28px", gap: 8, font: "600 10.5px Inter,sans-serif", color: "var(--t53)", textTransform: "uppercase", marginBottom: 4 }}>
              <span>Filamento</span><span>Total usado (g)</span><span style={{ textAlign: "right" }}>Custo</span><span />
            </div>
            {fils.map((rw, i) => {
              const fil = data.filaments.find((x) => x.id === rw.filamentId);
              const cost = num(rw.grams) * (priceKgOf(rw) / 1000);
              return (
                <div key={i} className="calc-fr" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 84px 76px 28px", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span title={fil ? fil.color : "manual"} style={{ width: 14, height: 14, borderRadius: "50%", background: fil ? (fil.colorHex || "var(--t253)") : "var(--t28)", border: "1.5px solid var(--t51)", flexShrink: 0 }} />
                    <Combo style={{ flex: 1 }} value={rw.filamentId} onChange={(v) => setFil(i, { filamentId: v })} placeholder="— manual —"
                      options={[{ value: "", label: "— manual (R$/kg abaixo) —" }].concat(data.filaments.map((x) => ({ value: x.id, label: x.name, sub: x.type + ", " + (x.color || "sem cor") + finTxt(x) + lowTxt(x, data.settings) + " · " + fmtN(x.stockG) + "g" })))} />
                  </div>
                  <In type="number" min="0" value={rw.grams} onChange={(ev) => setFil(i, { grams: ev.target.value })} title="Filamento total usado (fatiador)" />
                  <div style={{ font: "600 12.5px 'JetBrains Mono',monospace", color: "var(--t6)", textAlign: "right" }}>{fmt(cost)}</div>
                  {fils.length > 1 ? <button onClick={() => setFils(fils.filter((_, idx) => idx !== i))} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t251)" }}><XIc size={15} /></button> : <span />}
                </div>
              );
            })}
            {hasManual && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
                <div><L>Preço por kg (linhas manuais)</L><In type="number" value={f.manualKg} onChange={set("manualKg")} placeholder="ex: 120" /></div>
                <div />
              </div>
            )}
            {lowFils.length > 0 && (
              <div style={{ font: "600 12px Inter,sans-serif", color: "var(--t251)", background: "var(--t254)", borderRadius: 8, padding: "8px 12px", marginTop: 6 }}>
                ⚠ Estoque insuficiente: {lowFils.map((x) => `${x.fil.name} precisa de ${fmtN(x.g)}g e tem ${fmtN(x.fil.stockG)}g`).join(" · ")}
              </div>
            )}
            {gramsAll > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", font: "600 12.5px Inter,sans-serif", color: "var(--t7)", borderTop: "1px dashed var(--t51)", paddingTop: 8, marginTop: 4 }}>
                <span>Total: {fmtN(gramsAll, 1)}g de filamento</span>
                <span style={{ fontFamily: "'JetBrains Mono',monospace" }}>{fmt(materialCost)}</span>
              </div>
            )}
          </div>

          <Row>
            <div><L>Consumo da impressora (W) {pr && f.manualWatts === "" ? `· auto: ${num(pr.watts)}W` : ""}</L>
              <In type="number" placeholder="ex: 150" value={f.manualWatts} onChange={set("manualWatts")} />
            </div>
            <div />
          </Row>
        </React.Fragment>
      )}

      <div style={{ font: "600 11px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>2 · Materiais do lote</div>
      <ExtrasEditor extras={extras} onChange={setExtras} materials={data.materials} lote />

      {f.mode === "completo" && (
        <React.Fragment>
          <div style={{ font: "600 11px Inter,sans-serif", color: "var(--t7)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>3 · Custos adicionais</div>
          <Row cols={3}>
            <div><L>Mão de obra do lote (h)</L><In type="number" value={f.laborH} onChange={set("laborH")} /></div>
            <div><L>Custos fixos do lote (R$)</L><In type="number" value={f.fixed} onChange={set("fixed")} placeholder="cola, fita, lixa…" /></div>
            <div><L>Margem de lucro (%)</L><In type="number" value={f.margin} onChange={set("margin")} /></div>
          </Row>
        </React.Fragment>
      )}
      {f.mode === "simples" && (
        <Row><div><L>Margem de lucro (%)</L><In type="number" value={f.margin} onChange={set("margin")} /></div><div /></Row>
      )}

      <div style={{ background: "var(--t68)", border: "1px solid var(--t85)", borderRadius: 12, padding: "12px 16px", marginTop: 6 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 8, font: "600 10.5px Inter,sans-serif", color: "var(--t4)", textTransform: "uppercase", letterSpacing: ".06em", paddingBottom: 6, borderBottom: "1px solid var(--t85)" }}>
          <span>Item</span><span style={{ textAlign: "right" }}>Impressão ({r.qty} pç)</span><span style={{ textAlign: "right" }}>Por peça</span>
        </div>
        {row(`Filamento (${fmtN(gramsAll, 1)}g)`, r.matPieces)}
        {row(emPartes ? `Energia elétrica (${parts.length} partes · ${fmtHM(hoursTotal)} de máquina)` : `Energia elétrica (${fmtN(hoursTotal, 2)}h × ${fmtN(watts)}W)`, r.energy)}
        {row(emPartes ? "Depreciação das impressoras" : "Depreciação da impressora", r.depr, f.mode !== "completo")}
        {row("Mão de obra", r.labor, f.mode !== "completo")}
        {row("Custos fixos", r.fix, f.mode !== "completo" || !num(f.fixed))}
        {row("Materiais extras", r.extras, !r.extras)}
        {row(`Margem de manutenção (${num(s.maintMarginPct)}%)`, r.maint, f.mode !== "completo")}
        {row(`Taxa de falha (${num(s.failureRate)}%)`, r.fail, f.mode !== "completo")}
        <div style={{ borderTop: "1px dashed var(--t51)", margin: "6px 0" }} />
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 8, padding: "4px 0", font: "600 14px Inter,sans-serif", color: "var(--t36)" }}>
          <span>CUSTO</span>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right" }}>{fmt(r.totalCost)}</span>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right" }}>{fmt(r.unitCost)}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 8, padding: "4px 0", font: "700 15.5px 'Space Grotesk',sans-serif", color: "var(--t7)" }}>
          <span>PREÇO SUGERIDO</span>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right" }}>{fmt(r.totalPrice)}</span>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", textAlign: "right" }}>{fmt(r.unitPrice)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", font: "400 11.5px Inter,sans-serif", color: "var(--t243)", marginTop: 4, flexWrap: "wrap", gap: 8 }}>
          <span>Lucro do lote: <b style={{ color: "var(--t7)" }}>{fmt(r.totalPrice - r.totalCost)}</b></span>
          {emPartes && <span>Tempo de máquina: <b style={{ color: "var(--t6)" }}>{fmtHM(hoursTotal)}</b> · pronta em: <b style={{ color: "var(--t6)" }}>{fmtHM(wallHours)}</b></span>}
          <span>Lucro por hora de máquina: <b style={{ color: "var(--t86)" }}>{fmt(profitPerHour)}/h</b></span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 16, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={onClose}>Fechar</Btn>
        {onApply && <Btn onClick={() => {
          const perPiece = extras.map((e) => ({ materialId: e.materialId, qty: +(num(e.qty) / r.qty).toFixed(3) }));
          const agg = Object.entries(usoPorFil).filter(([id, g]) => data.filaments.find((x) => x.id === id) && g > 0)
            .map(([id, g]) => ({ filamentId: id, grams: +(g / r.qty).toFixed(2) }));
          const mainFil = agg.slice().sort((a, b) => b.grams - a.grams)[0];
          onApply({
            ...r, mainFilamentId: mainFil ? mainFil.filamentId : "", gramsPerPiece: +(gramsAll / r.qty).toFixed(2),
            hoursPerPiece: +(hoursTotal / r.qty).toFixed(3), filsPerPiece: agg,
            printMode: emPartes ? "partes" : "unica",
            parts: emPartes ? scaleParts(parts.map((p) => ({ ...p, fils: (p.fils || []).filter((x) => x.filamentId && num(x.grams) > 0) })), 1 / r.qty) : null,
          }, perPiece);
          onClose();
        }}>Usar este custo</Btn>}
      </div>
      {gc && <GcodeModal filaments={data.filaments} printers={data.printers} parte={gc.part >= 0 ? ((parts[gc.part] || {}).name || "Parte") : ""} mostrarImpressora
        onClose={() => setGc(null)}
        onApply={({ fils: gf, hours, printerId, qtd }) => {
          /* a calculadora trabalha com a impressão inteira: volta do "por peça" para o total da mesa */
          const tot = gf.map((y) => ({ filamentId: y.filamentId, grams: String(+(y.grams * qtd).toFixed(2)) }));
          const hTot = hours * qtd;
          if (gc.part >= 0) {
            setParts(parts.map((pt, j) => j !== gc.part ? pt : { ...pt, fils: tot, hours: hTot || pt.hours, printerId: printerId || pt.printerId }));
          } else {
            setFils(tot.length ? tot : fils);
            setF({ ...f, pieces: qtd, hoursH: hTot ? Math.floor(hTot) : f.hoursH, hoursM: hTot ? Math.round((hTot % 1) * 60) : f.hoursM, printerId: printerId || f.printerId });
          }
          setGc(null);
        }} />}
    </Modal>
  );
}

/* ================================ APP ================================ */
