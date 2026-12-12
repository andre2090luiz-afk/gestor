/* Tela Receitas de impressão (v5.24)
   Cada receita guarda o que mudar no fatiador (Anycubic Slicer Next) para um tipo de impressão.
   Parte do Gestor PrintAR 3D. */
import { Plus, Trash2, Pencil, todayISO, fmtDate, useEffect, useMemo, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { Btn, Combo, In, Modal, Sel, askConfirm } from "../ui/janelas-campos.jsx";
import { useApp } from "../contexto.jsx";
import {
  RC_BASE_PRINTER, RC_CATS, RC_ICONS, RC_MATS, RC_PRESETS, RC_PRINTERS, RC_PROFS, profLabel, rcBase, rcDef, rcFmt, rcIsBool, rcNew,
  RC_N, rcRead3mf, rcSame, rcSearch, rcText, rcUnit, rcWhere,
} from "../base/receitas.jsx";

export const RC_UI = { cat: "Todas", printer: "", q: "", checks: {}, printerOf: {} };

const groupItems = (items) => {
  const out = [];
  [...(items || [])].sort((a, b) => rcWhere(a.k).order - rcWhere(b.k).order).forEach((x) => {
    const w = rcWhere(x.k), head = "Aba " + w.page + (w.group ? " › " + w.group : "");
    if (!out.length || out[out.length - 1].head !== head) out.push({ head, rows: [] });
    out[out.length - 1].rows.push(x);
  });
  return out;
};

export function Receitas() {
  const { data, setData, saveItem, delItem, notify, projMap } = useApp();
  const recipes = data.recipes || [];
  const learned = (data.settings && data.settings.slicerLearned) || {};
  const [help, setHelp] = useState(false);
  const [cat, setCatS] = useState(RC_UI.cat);
  const setCat = (v) => { RC_UI.cat = v; setCatS(v); };
  const [printer, setPrinterS] = useState(RC_UI.printer);
  const setPrinter = (v) => { RC_UI.printer = v; setPrinterS(v); };
  const [q, setQS] = useState(RC_UI.q);
  const setQ = (v) => { RC_UI.q = v; setQS(v); };
  const [view, setView] = useState(null); /* id da receita aberta */
  const [edit, setEdit] = useState(null); /* { rec, mode } */

  /* primeira vez: já vem com as receitas prontas */
  useEffect(() => {
    if (data.settings && data.settings.recipesSeeded) return;
    setData((d) => ({ ...d, recipes: [...RC_PRESETS().filter((p) => !(d.recipes || []).some((r) => r.id === p.id)), ...(d.recipes || [])], settings: { ...d.settings, recipesSeeded: true } }));
  }, []);

  const printers = useMemo(() => Array.from(new Set([...RC_PRINTERS, ...Object.keys(learned), ...recipes.flatMap((r) => r.printers || [])])), [recipes, learned]);
  const cats = ["Todas", "★ Favoritas", ...RC_CATS.filter((c) => recipes.some((r) => r.cat === c))];
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const list = recipes.filter((r) => (cat === "Todas" || (cat === "★ Favoritas" ? r.fav : r.cat === cat))
    && (!printer || (r.printers || []).includes(printer))
    && (!q || norm(r.name + " " + r.why + " " + r.cat).includes(norm(q))))
    .sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.uses || 0) - (a.uses || 0) || String(a.name).localeCompare(String(b.name)));
  const cnt = (c) => c === "Todas" ? recipes.length : c === "★ Favoritas" ? recipes.filter((r) => r.fav).length : recipes.filter((r) => r.cat === c).length;
  const viewRec = view ? recipes.find((r) => r.id === view) : null;

  return (
    <div className="neo-products rc-page">
      <div className="neo-pagehead">
        <span className="neo-code">FATIADOR</span><h2>Receitas de impressão</h2>
        <button className={"neo-help" + (help ? " on" : "")} onClick={() => setHelp(!help)} title="Como funciona">?</button>
        <div className="neo-oacts" style={{ marginLeft: "auto" }}>
          <Btn kind="orange" onClick={() => setEdit({ rec: rcNew(), mode: "zero", isNew: true })}><Plus size={16} />Nova receita</Btn>
        </div>
      </div>
      {help && <div className="neo-hud neo-helpbox">💡 Cada receita é uma lista do que mudar no fatiador (Anycubic Slicer Next) para um tipo de peça: suporte que sai fácil, detalhe fino, multicor… Abra a receita, escolha a impressora e vá marcando cada ajuste conforme muda no fatiador. O valor riscado é o de fábrica do perfil, o laranja é o que você deve colocar. Para criar uma receita a partir de uma peça que ficou boa, use <b>Nova receita › Ler de um arquivo .3mf</b>: o Gestor descobre sozinho o que você mudou.</div>}
      <div className="neo-penbar rc-bar">
        <div className="neo-fchips">
          {cats.map((c) => <button key={c} className={"neo-fchip" + (cat === c ? " on" : "")} onClick={() => setCat(c)}>{c} {cnt(c)}</button>)}
        </div>
        <Sel value={printer} onChange={(e) => setPrinter(e.target.value)} style={{ width: 200, marginLeft: "auto", height: 36, padding: "6px 10px" }} title="Impressora">
          <option value="">Impressora: todas</option>
          {printers.map((p) => <option key={p} value={p}>{p}</option>)}
        </Sel>
        <div className="neo-search" style={{ marginLeft: 0 }}><input placeholder="Procurar receita…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="rc-grid">
        {list.map((r) => (
          <button key={r.id} className="rc" data-rc={r.id} onClick={() => setView(r.id)} title={r.name}>
            {r.fav ? <span className="rc-star">★</span> : !r.preset ? <span className="rc-mine">SUA</span> : null}
            <div className="rc-top"><div className={"rc-ic rc-ic-" + RC_CATS.indexOf(r.cat)}>{r.icon || "🧩"}</div><div><div className="rc-cat">{r.cat}</div><h4>{r.name || "Sem nome"}</h4></div></div>
            <p className="rc-why">{r.why || "—"}</p>
            <div className="rc-chips">{(r.printers || []).map((p) => <span key={p} className="rc-ch t">{p}</span>)}<span className="rc-ch">{r.material}</span><span className="rc-ch">{profLabel(r.prof)}</span></div>
            <div className="rc-foot"><span>{(r.items || []).length} ajuste{(r.items || []).length === 1 ? "" : "s"}</span><span>{r.uses ? `usada ${r.uses}× · última ${fmtDate(r.lastUsed).slice(0, 5)}` : "ainda não usada"}</span></div>
          </button>
        ))}
        <button className="rc rc-new" onClick={() => setEdit({ rec: rcNew(), mode: "zero", isNew: true })}><div className="rc-plus">＋</div>Nova receita<small>do zero, duplicando uma pronta ou lendo um .3mf</small></button>
      </div>
      {list.length === 0 && recipes.length > 0 && <div className="rc-empty">Nenhuma receita com esse filtro.</div>}
      {viewRec && <ReceitaVer r={viewRec} onClose={() => setView(null)} learned={learned} projMap={projMap}
        onEdit={() => { setView(null); setEdit({ rec: { ...viewRec, items: [...(viewRec.items || [])] }, mode: "zero" }); }}
        onDup={() => { setView(null); setEdit({ rec: { ...viewRec, id: rcNew().id, name: viewRec.name + " (cópia)", preset: false, uses: 0, lastUsed: "", fav: false, items: [...(viewRec.items || [])], createdAt: Date.now() }, mode: "zero", isNew: true }); }}
        onFav={() => saveItem("recipes", { ...viewRec, fav: !viewRec.fav })}
        onUsed={() => { saveItem("recipes", { ...viewRec, uses: (viewRec.uses || 0) + 1, lastUsed: todayISO() }); notify(`Receita "${viewRec.name}" marcada como usada hoje`); }} />}
      {edit && <ReceitaEditar init={edit} recipes={recipes} learned={learned} onClose={() => setEdit(null)}
        onLearn={(printer, prof, vals) => setData((d) => ({ ...d, settings: { ...d.settings, slicerLearned: { ...((d.settings || {}).slicerLearned || {}), [printer]: { prof, at: todayISO(), vals } } } }))}
        onDelete={edit.isNew ? null : async () => { if (await askConfirm(`Excluir a receita "${edit.rec.name}"?`, { danger: true })) { delItem("recipes", edit.rec.id); setEdit(null); } }}
        onSave={(r) => { saveItem("recipes", r); setEdit(null); notify(`Receita "${r.name}" salva`); setView(r.id); }} />}
    </div>
  );
}

/* ---------------- janela: ver a receita (lista para seguir no fatiador) ---------------- */
function ReceitaVer({ r, onClose, onEdit, onDup, onFav, onUsed, learned, projMap }) {
  const ps = (r.printers && r.printers.length ? r.printers : [RC_BASE_PRINTER]);
  const [printer, setPrinterS] = useState(RC_UI.printerOf[r.id] && ps.includes(RC_UI.printerOf[r.id]) ? RC_UI.printerOf[r.id] : ps[0]);
  const setPrinter = (p) => { RC_UI.printerOf[r.id] = p; setPrinterS(p); };
  const [checks, setChecksS] = useState(() => RC_UI.checks[r.id] || {});
  const setChecks = (c) => { RC_UI.checks[r.id] = c; setChecksS(c); };
  const [copied, setCopied] = useState(false);
  const base = rcBase(printer, r.prof, learned);
  const groups = groupItems(r.items);
  const total = (r.items || []).length, done = (r.items || []).filter((x) => checks[x.k]).length;
  const copy = () => {
    const t = rcText(r, base.vals);
    const ok = () => { setCopied(true); setTimeout(() => setCopied(false), 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, () => {});
  };
  return (
    <Modal title={<span className="rc-mt"><span>{r.icon}</span>{r.name}<button className={"rc-fav" + (r.fav ? " on" : "")} onClick={onFav} title={r.fav ? "Tirar das favoritas" : "Marcar como favorita"}>★</button></span>} code="RECEITA" onClose={onClose} wide cls="rc-j">
      {r.why && <p className="rc-sub">{r.why}</p>}
      <div className="rc-sel">
        <span className="rc-lb">IMPRESSORA</span>
        <div className="rc-seg">{ps.map((p) => <button key={p} className={printer === p ? "on" : ""} onClick={() => setPrinter(p)}>{p}</button>)}</div>
        <span className="rc-lb">MATERIAL</span><span className="rc-ch">{r.material}</span>
        <span className="rc-ch rc-start">Comece pelo perfil: <b>{profLabel(r.prof)}</b></span>
      </div>
      {!base.exact && <div className="rc-warn">Ainda não tenho os valores de fábrica da <b>{printer}</b>: os riscados abaixo são os da Kobra X. Para acertar, crie uma receita lendo um .3mf salvo nessa impressora (o Gestor aprende os valores dela).</div>}
      {total > 0 && <>
        <div className="rc-progl"><span>Marque cada item conforme muda no fatiador</span><span>{done} de {total} feitos</span></div>
        <div className="rc-prog"><i style={{ width: (total ? (done / total) * 100 : 0) + "%" }} /></div>
      </>}
      {total === 0 && <div className="rc-empty">Essa receita ainda não tem ajustes. Clique em Editar para colocar.</div>}
      {groups.map((g) => (
        <div key={g.head}>
          <div className="rc-grp">{g.head}</div>
          {g.rows.map((x) => {
            const d = rcDef(x.k), from = base.vals[x.k], same = rcSame(from, x.v);
            return (
              <button key={x.k} className={"rc-row" + (checks[x.k] ? " done" : "")} onClick={() => setChecks({ ...checks, [x.k]: !checks[x.k] })} title={d.h || ""}>
                <span className="rc-cb">{checks[x.k] ? "✓" : ""}</span>
                <span className="rc-nm">{d.l}<small>{d.en}{d.h ? " · " + d.h.slice(0, 90) + (d.h.length > 90 ? "…" : "") : ""}</small></span>
                <span className="rc-val">{same ? <><span className="rc-same">já vem assim</span><span className="rc-pa">{rcFmt(x.k, x.v)}</span></> : <><span className="rc-de">{rcFmt(x.k, from)}</span><span className="rc-ar">→</span><span className="rc-pa">{rcFmt(x.k, x.v)}</span></>}</span>
              </button>
            );
          })}
        </div>
      ))}
      {r.tip && <div className="rc-tip">💡 {r.tip}</div>}
      {(r.projectIds || []).length > 0 && <div className="rc-used">Usada nos projetos: {(r.projectIds || []).map((id) => projMap[id] ? <span key={id} className="rc-ch t">{projMap[id].name}</span> : null)}</div>}
      <div className="rc-btns">
        {done > 0 && <Btn kind="ghost" onClick={() => setChecks({})}>Desmarcar tudo</Btn>}
        <Btn kind="ghost" onClick={copy}>{copied ? "Copiado ✓" : "Copiar lista"}</Btn>
        <Btn kind="ghost" onClick={onDup}>Duplicar</Btn>
        <Btn kind="ghost" onClick={onEdit}><Pencil size={14} />Editar</Btn>
        <Btn kind="orange" onClick={onUsed}>Usei hoje ✓</Btn>
      </div>
      {r.uses > 0 && <div className="rc-usedinfo">Usada {r.uses}× · última vez em {fmtDate(r.lastUsed)}</div>}
    </Modal>
  );
}

/* ---------------- janela: cadastrar / editar ---------------- */
function ValorIn({ k, v, onChange }) {
  const d = rcDef(k);
  if (rcIsBool(k)) return <Sel className="rc-vin" value={String(v) === "1" ? "1" : "0"} onChange={(e) => onChange(e.target.value)}><option value="1">ligado</option><option value="0">desligado</option></Sel>;
  if (d.e) return <Sel className="rc-vin" value={v} onChange={(e) => onChange(e.target.value)}>{!d.e.some((x) => x[0] === v) && <option value={v}>{v}</option>}{d.e.map((x) => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</Sel>;
  return <span className="rc-vwrap"><In className="rc-vin" value={String(v).replace(".", ",")} onChange={(e) => onChange(e.target.value.replace(",", "."))} />{rcUnit(k) && !/%$/.test(String(v)) && <i>{rcUnit(k)}</i>}</span>;
}

function ReceitaEditar({ init, recipes, learned, onClose, onSave, onDelete, onLearn }) {
  const { data } = useApp();
  const [r, setR] = useState(init.rec);
  const [mode, setMode] = useState(init.isNew ? init.mode : "zero");
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [imp, setImp] = useState(null); /* resultado da leitura do .3mf */
  const [impSel, setImpSel] = useState({});
  const [impErr, setImpErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const set = (k, v) => setR((x) => ({ ...x, [k]: v }));
  const basePrinter = (r.printers || [])[0] || RC_BASE_PRINTER;
  const base = rcBase(basePrinter, r.prof, learned);
  const have = new Set((r.items || []).map((x) => x.k));
  const results = q.trim().length >= 2 ? rcSearch(q, have, 30) : [];
  const addKey = (k) => { setR((x) => ({ ...x, items: [...(x.items || []), { k, v: String(base.vals[k] != null ? base.vals[k] : "") }] })); setQ(""); setHi(0); };
  const setVal = (k, v) => setR((x) => ({ ...x, items: x.items.map((it) => it.k === k ? { ...it, v } : it) }));
  const rmKey = (k) => setR((x) => ({ ...x, items: x.items.filter((it) => it.k !== k) }));
  const togPrinter = (p) => set("printers", (r.printers || []).includes(p) ? r.printers.filter((x) => x !== p) : [...(r.printers || []), p]);
  const printers = Array.from(new Set([...RC_PRINTERS, ...Object.keys(learned || {}), ...(r.printers || [])]));
  const projOpts = (data.projects || []).filter((p) => !(r.projectIds || []).includes(p.id)).map((p) => ({ value: p.id, label: p.name }));

  const readFile = async (f) => {
    if (!f) return;
    setBusy(true); setImpErr(""); setImp(null);
    try {
      const res = await rcRead3mf(f);
      res.fileName = f.name;
      const sel = {};
      res.items.forEach((x) => { sel[x.k] = !/line_width$/.test(x.k); }); /* larguras de linha costumam ser só arredondamento */
      setImp(res); setImpSel(sel);
      onLearn(res.printer, res.prof, res.vals);
    } catch (e) { setImpErr(String(e && e.message || e)); }
    setBusy(false);
  };
  const useImport = () => {
    const items = imp.items.filter((x) => impSel[x.k]);
    setR((x) => ({ ...x, items, printers: [imp.printer], prof: imp.profOk ? imp.prof : x.prof, material: RC_MATS.includes(imp.material) ? imp.material : x.material,
      name: x.name || imp.fileName.replace(/\.3mf$/i, ""), why: x.why || "" }));
    setMode("zero"); setImp(null);
  };
  const canSave = r.name.trim() && (r.printers || []).length > 0;
  const groups = groupItems(r.items);
  return (
    <Modal title={init.isNew ? "Cadastrar receita de impressão" : "Editar receita"} code={init.isNew ? "NOVA RECEITA" : "RECEITA"} onClose={onClose} wide cls="rc-j rc-ed">
      {init.isNew && <div className="rc-ways">
        <button className={"rc-way" + (mode === "zero" ? " on" : "")} onClick={() => setMode("zero")}>✏️ Começar do zero<small>escolho os ajustes na lista</small></button>
        <button className={"rc-way" + (mode === "dup" ? " on" : "")} onClick={() => setMode("dup")}>📋 Duplicar uma receita<small>parto de uma pronta e mudo</small></button>
        <button className={"rc-way" + (mode === "3mf" ? " on" : "")} onClick={() => setMode("3mf")}>📂 Ler de um arquivo .3mf<small>o Gestor descobre o que mudei</small></button>
      </div>}

      {mode === "dup" && <div className="rc-duplist">
        {recipes.length === 0 && <div className="rc-empty">Nenhuma receita para duplicar ainda.</div>}
        {recipes.map((x) => <button key={x.id} className="rc-dupit" onClick={() => { setR({ ...x, id: init.rec.id, name: x.name + " (cópia)", preset: false, uses: 0, lastUsed: "", fav: false, items: [...(x.items || [])], createdAt: Date.now() }); setMode("zero"); }}>
          <span className="rc-dupic">{x.icon}</span><span><b>{x.name}</b><small>{(x.items || []).length} ajustes · {(x.printers || []).join(", ")}</small></span></button>)}
      </div>}

      {mode === "3mf" && <div>
        <input ref={fileRef} type="file" accept=".3mf" style={{ display: "none" }} onChange={(e) => { readFile(e.target.files[0]); e.target.value = ""; }} />
        {!imp && <button className="rc-drop" onClick={() => fileRef.current && fileRef.current.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); readFile(e.dataTransfer.files[0]); }}>
          <span style={{ fontSize: 28 }}>📂</span><b>{busy ? "Lendo o arquivo…" : "Escolher o arquivo .3mf"}</b>
          <small>No Anycubic Slicer Next, salve o projeto da peça que ficou boa (Arquivo › Salvar projeto) e escolha o arquivo aqui. Pode arrastar o arquivo para cá.</small>
        </button>}
        {impErr && <div className="rc-warn">Não consegui ler: {impErr}</div>}
        {imp && <>
          <div className="rc-file"><span style={{ fontSize: 20 }}>📄</span><div style={{ flex: 1 }}><b>{imp.fileName}</b><small>Anycubic Slicer Next {imp.version} · {imp.printer} · perfil {profLabel(imp.prof)}{imp.material ? " · " + imp.material : ""}</small></div>
            <button className="rc-ch t" onClick={() => fileRef.current && fileRef.current.click()}>trocar arquivo</button></div>
          {imp.items.length === 0 ? <div className="rc-empty">Nesse arquivo está tudo igual ao perfil de fábrica ({profLabel(imp.prof)}). Nada para levar para a receita.</div> : <>
            <div className="rc-found">Encontrei <b>{imp.items.length} ajuste{imp.items.length === 1 ? "" : "s"}</b> diferente{imp.items.length === 1 ? "" : "s"} do perfil de fábrica. Desmarque o que não quiser na receita:</div>
            {groupItems(imp.items).map((g) => <div key={g.head}><div className="rc-grp">{g.head}</div>
              {g.rows.map((x) => { const from = rcBase(imp.printer, imp.prof, null).vals[x.k]; return (
                <button key={x.k} className={"rc-row" + (impSel[x.k] ? "" : " off")} onClick={() => setImpSel({ ...impSel, [x.k]: !impSel[x.k] })}>
                  <span className={"rc-cb" + (impSel[x.k] ? " on" : "")}>{impSel[x.k] ? "✓" : ""}</span>
                  <span className="rc-nm">{rcDef(x.k).l}<small>{rcDef(x.k).en}</small></span>
                  <span className="rc-val">{from != null && !rcSame(from, x.v) && <><span className="rc-de">{rcFmt(x.k, from)}</span><span className="rc-ar">→</span></>}<span className="rc-pa">{rcFmt(x.k, x.v)}</span></span>
                </button>); })}
            </div>)}
          </>}
          <div className="rc-btns"><span className="rc-note">Os valores de fábrica dessa impressora ficaram guardados no Gestor. Depois você dá nome, categoria e dica.</span>
            <Btn kind="ghost" onClick={onClose}>Cancelar</Btn>
            <Btn kind="orange" onClick={useImport} disabled={!imp.items.some((x) => impSel[x.k])}>Continuar com {imp.items.filter((x) => impSel[x.k]).length} ajustes →</Btn></div>
        </>}
      </div>}

      {mode === "zero" && <>
        <div className="rc-fm">
          <div><label>Nome da receita</label><In value={r.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex.: Suporte que sai fácil" /></div>
          <div><label>Categoria</label><div className="rc-pills">{RC_CATS.map((c) => <button key={c} className={"rc-ch" + (r.cat === c ? " t" : "")} onClick={() => set("cat", c)}>{c}</button>)}</div></div>
          <div><label>Impressora</label><div className="rc-seg multi">{printers.map((p) => <button key={p} className={(r.printers || []).includes(p) ? "on" : ""} onClick={() => togPrinter(p)}>{p}{(r.printers || []).includes(p) ? " ✓" : ""}</button>)}</div></div>
          <div><label>Material · perfil de partida</label><div style={{ display: "flex", gap: 8 }}>
            <Sel value={r.material} onChange={(e) => set("material", e.target.value)} style={{ width: 96 }}>{RC_MATS.map((m) => <option key={m}>{m}</option>)}</Sel>
            <Sel value={r.prof} onChange={(e) => set("prof", e.target.value)} style={{ flex: 1 }}>{RC_PROFS.map((p) => <option key={p} value={p}>{profLabel(p)}</option>)}</Sel></div></div>
          <div><label>Ícone</label><div className="rc-emo">{RC_ICONS.map((e) => <button key={e} className={r.icon === e ? "on" : ""} onClick={() => set("icon", e)}>{e}</button>)}</div></div>
          <div><label>Para que serve</label><In value={r.why} onChange={(e) => set("why", e.target.value)} placeholder="Ex.: peça com balanço; o suporte solta com a mão" /></div>
        </div>
        <div className="rc-grp" style={{ marginTop: 16 }}>Ajustes que mudam · {(r.items || []).length}</div>
        {groups.map((g) => <div key={g.head}><div className="rc-sgrp">{g.head}</div>
          {g.rows.map((x) => { const from = base.vals[x.k]; return (
            <div key={x.k} className="rc-row ed">
              <span className="rc-nm">{rcDef(x.k).l}<small>{rcDef(x.k).en}</small></span>
              <span className="rc-val"><span className="rc-de">{rcFmt(x.k, from)}</span><span className="rc-ar">→</span><ValorIn k={x.k} v={x.v} onChange={(v) => setVal(x.k, v)} />
                <button className="rc-rm" onClick={() => rmKey(x.k)} title="Tirar da receita"><Trash2 size={15} /></button></span>
            </div>); })}
        </div>)}
        <div className="rc-dd">
          <input className="rc-q" value={q} placeholder={`🔍 Procurar entre os ${RC_N} ajustes do fatiador (ex.: distância, parede, alisamento)`}
            onChange={(e) => { setQ(e.target.value); setHi(0); }}
            onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); } else if (e.key === "Enter" && results[hi]) { e.preventDefault(); e.stopPropagation(); addKey(results[hi]); } }} />
          {q.trim().length >= 2 && <div className="rc-dlist">
            {results.length === 0 && <div className="rc-dnone">Nenhum ajuste com esse nome. Tente outra palavra (em português ou em inglês).</div>}
            {results.map((k, i) => { const w = rcWhere(k), prev = i > 0 ? rcWhere(results[i - 1]) : null, head = w.page + (w.group ? " › " + w.group : "");
              return <React.Fragment key={k}>{(!prev || prev.page + (prev.group ? " › " + prev.group : "") !== head) && <div className="rc-dhd">ABA {head.toUpperCase()}</div>}
                <button className={"rc-dit" + (i === hi ? " hi" : "")} onMouseEnter={() => setHi(i)} onClick={() => addKey(k)}><span>{rcDef(k).l}<small>{rcDef(k).en}</small></span><span className="rc-df">fábrica: {rcFmt(k, base.vals[k])}</span></button></React.Fragment>; })}
          </div>}
        </div>
        {!base.exact && <div className="rc-warn" style={{ marginTop: 8 }}>Valores de fábrica da Kobra X (ainda não tenho os da {basePrinter}).</div>}
        <div className="rc-fm" style={{ marginTop: 12 }}>
          <div><label>Dica (opcional)</label><In value={r.tip} onChange={(e) => set("tip", e.target.value)} placeholder="Ex.: na árvore, girar 45° antes de fatiar" /></div>
          <div><label>Projetos que usam (opcional)</label><div className="rc-projs">
            {(r.projectIds || []).map((id) => { const p = (data.projects || []).find((x) => x.id === id); return <button key={id} className="rc-ch t" onClick={() => set("projectIds", r.projectIds.filter((x) => x !== id))} title="Tirar">{p ? p.name : "projeto"} ✕</button>; })}
            {projOpts.length > 0 && <Combo value="" onChange={(v) => v && set("projectIds", [...(r.projectIds || []), v])} options={projOpts} placeholder="+ escolher projeto" style={{ minWidth: 180, flex: 1 }} />}
          </div></div>
        </div>
        <div className="rc-btns">
          {onDelete && <Btn kind="danger" onClick={onDelete} style={{ marginRight: "auto" }}><Trash2 size={14} />Excluir</Btn>}
          <Btn kind="ghost" onClick={onClose}>Cancelar</Btn>
          <Btn kind="orange" disabled={!canSave} onClick={() => onSave({ ...r, name: r.name.trim(), updatedAt: Date.now() })} title={canSave ? "" : "Dê um nome e escolha pelo menos uma impressora"}>Salvar receita</Btn>
        </div>
      </>}
    </Modal>
  );
}
