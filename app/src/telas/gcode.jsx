/* Janela "Ler G-code do fatiador" (v5.25)
   O André escolhe o .gcode exportado do Anycubic Slicer Next; o Gestor soma o filamento de cada entrada,
   liga cada entrada a um filamento do estoque (pela cor) e preenche o projeto: gramas por peça, tempo e custo.
   Parte do Gestor PrintAR 3D. */
import { fmt, fmtN, num, useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { Btn, In, Modal } from "../ui/janelas-campos.jsx";
import { fmtHM } from "../ui/editores.jsx";
import { gcAcharFilamento, gcAcharImpressora, gcLerArquivo } from "../base/gcode.js";

export function GcodeModal({ filaments, printers, parte, mostrarImpressora, rotulo, onApply, onClose, arquivoInicial, podeGuardar }) {
  const [res, setRes] = useState(null);
  const [map, setMap] = useState({});
  const [pecas, setPecas] = useState(1);
  const [comDescarte, setComDescarte] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [nome, setNome] = useState("");
  const [prId, setPrId] = useState("");
  const fileRef = useRef(null);
  const [arq, setArq] = useState(null);
  const [guardar, setGuardar] = useState(true);
  const filMap = Object.fromEntries((filaments || []).map((f) => [f.id, f]));
  const custoG = (fid) => { const x = filMap[fid]; return x ? num(x.price) / Math.max(1, num(x.qtyG)) : 0; };

  const ler = async (file) => {
    if (!file) return;
    setBusy(true); setErr("");
    try {
      const r = await gcLerArquivo(file);
      if (!r.entradas.length) throw new Error("não achei filamento saindo em nenhuma entrada neste arquivo");
      const m = {}; r.entradas.forEach((e) => { m[e.idx] = gcAcharFilamento(filaments, e.cor, e.tipo); });
      setMap(m); setRes(r); setNome(file.name); setArq(file);
      setPrId(gcAcharImpressora(printers, r.impressora + " " + file.name));
    } catch (e) { setErr(String(e.message || e)); }
    setBusy(false);
  };

  useEffect(() => { if (arquivoInicial) ler(arquivoInicial); }, []);
  const q = Math.max(1, Math.round(num(pecas)) || 1);
  const linhas = res ? res.entradas.map((e) => {
    const g = (comDescarte ? e.total : e.peca) / q;
    return { ...e, g, fid: map[e.idx] || "", custo: g * custoG(map[e.idx]) };
  }) : [];
  const totG = linhas.reduce((s, x) => s + x.g, 0), totC = linhas.reduce((s, x) => s + x.custo, 0);
  const descTot = res ? res.entradas.reduce((s, e) => s + e.descarte, 0) : 0;
  const errado = linhas.filter((x) => x.fatiador != null && Math.abs(x.fatiador - x.total) > Math.max(0.5, x.total * 0.05));
  const horas = res ? res.horas / q : 0;

  const aplicar = () => {
    const fils = linhas.filter((x) => x.fid && x.g > 0).reduce((acc, x) => {
      const ja = acc.find((y) => y.filamentId === x.fid);
      if (ja) ja.grams += x.g; else acc.push({ filamentId: x.fid, grams: x.g });
      return acc;
    }, []).map((x) => ({ ...x, grams: +x.grams.toFixed(2) }));
    onApply({ fils, hours: +horas.toFixed(4), arquivo: nome, printerId: prId, qtd: q, file: arq, guardar: !!(podeGuardar && guardar) });
  };

  return (
    <Modal title={parte ? "Ler G-code — " + parte : "Ler G-code do fatiador"} code="GC-01" onClose={onClose} wide cls="gc-j">
      {!res && <div>
        <p className="gc-sub">Escolha o arquivo <b>.gcode</b> que o Anycubic Slicer Next exportou. O Gestor lê o arquivo linha por linha e soma quanto filamento sai de cada entrada: o peso fica exato, mesmo quando a tabela do fatiador erra.</p>
        <input ref={fileRef} type="file" accept=".gcode,.gco,.g,.3mf" style={{ display: "none" }} onChange={(e) => { ler(e.target.files[0]); e.target.value = ""; }} />
        <button className="gc-drop" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); ler(e.dataTransfer.files[0]); }}>
          <span className="gc-drop-ic">📄</span>
          <b>{busy ? "Lendo o G-code…" : "Escolher o arquivo .gcode"}</b>
          <small>ou arraste o arquivo para cá</small>
        </button>
        {err && <div className="gc-err">⚠️ {err}</div>}
        <div className="gc-how"><b>Como exportar no fatiador:</b> Fatiar placa › setinha ao lado de Imprimir placa › <i>Exportar arquivo G-code</i>.</div>
      </div>}
      {res && <div>
        <div className="gc-file">📄 <b>{nome}</b>{res.gerador && <span> · {res.gerador}</span>}
          <button className="gc-trocar" onClick={() => { setRes(null); setErr(""); }}>trocar arquivo</button></div>
        <div className="gc-kpis">
          <div><span>Tempo da mesa</span><b>{res.horas ? fmtHM(res.horas) : "—"}</b></div>
          <div><span>Filamento da mesa</span><b>{fmtN(res.entradas.reduce((s, e) => s + e.total, 0), 1)} g</b></div>
          <div><span>Trocas de cor</span><b>{res.trocas}{res.pausas > 0 && <small className="gc-pz"> · {res.pausas} pausa{res.pausas > 1 ? "s" : ""}</small>}</b></div>
          <div><span>Descarte (purga)</span><b>{fmtN(descTot, 1)} g</b></div>
        </div>
        <div className="gc-pecas">
          <label>{parte ? "Quantas desta parte saem nesta mesa?" : "Quantas peças saem nesta mesa?"}</label>
          <In type="number" min="1" value={pecas} onChange={(e) => setPecas(e.target.value)} style={{ width: 80 }} />
          <span>o Gestor divide tudo por {q} para dar o valor <b>por peça</b></span>
          {(parte || mostrarImpressora) && (printers || []).length > 0 && <span className="gc-pr">Impressora:
            <select value={prId} onChange={(e) => setPrId(e.target.value)}>
              <option value="">{parte ? "— manter a da parte —" : "— manter a escolhida —"}</option>
              {printers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select></span>}
        </div>
        <div className="gc-tab">
          <div className="gc-h"><span>ENTRADA</span><span>FILAMENTO DO ESTOQUE</span><span>PEÇA</span><span>DESCARTE</span><span>POR PEÇA</span><span>CUSTO</span></div>
          {linhas.map((x) => {
            const f = filMap[x.fid];
            return (
              <div className="gc-r" key={x.idx}>
                <span className="gc-ent"><i style={{ background: x.cor || "#888" }} />{x.entrada}{x.tipo && <small>{x.tipo}</small>}</span>
                <span className="gc-fil"><i style={{ background: f ? f.colorHex : "transparent" }} />
                  <select value={x.fid} onChange={(e) => setMap({ ...map, [x.idx]: e.target.value })}>
                    <option value="">— escolher —</option>
                    {(filaments || []).map((y) => <option key={y.id} value={y.id}>{y.name} ({y.type}, {y.color || "sem cor"})</option>)}
                  </select></span>
                <span className="gc-n" data-l="peça">{fmtN(x.peca, 2)} g</span>
                <span className="gc-n gc-d" data-l="descarte">{fmtN(x.descarte, 2)} g</span>
                <span className="gc-n gc-b" data-l="por peça">{fmtN(x.g, 2)} g</span>
                <span className="gc-n" data-l="custo">{fmt(x.custo)}</span>
              </div>
            );
          })}
          <div className="gc-r gc-t"><span /><span>Total por peça</span><span /><span /><span className="gc-n gc-b">{fmtN(totG, 2)} g</span><span className="gc-n gc-b">{fmt(totC)}</span></div>
        </div>
        <label className="gc-chk"><input type="checkbox" checked={comDescarte} onChange={(e) => setComDescarte(e.target.checked)} />
          Contar o descarte (purga das trocas de cor) no peso e no custo <small>(recomendado: esse filamento também é gasto)</small></label>
        {errado.length > 0 && <div className="gc-warn">🔎 A tabela do fatiador mostrava {errado.map((x) => `entrada ${x.entrada} = ${fmtN(x.fatiador, 2)} g`).join(", ")}. Pelo G-code o certo é {errado.map((x) => `${fmtN(x.total, 2)} g`).join(", ")}. O Gestor usa o valor do G-code.</div>}
        {linhas.some((x) => !x.fid) && <div className="gc-warn">Escolha o filamento de cada entrada para o custo sair certo.</div>}
        {podeGuardar && <label className="gc-chk gc-guardar"><input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} />
          Guardar este G-code nos arquivos do projeto <small>(fica na nuvem para reimprimir depois)</small></label>}
        <div className="gc-foot">
          <span>Vai preencher {parte ? <>na parte <b>{parte}</b></> : mostrarImpressora ? "na calculadora" : "no projeto"}: <b>{linhas.filter((x) => x.fid).length} filamento(s)</b>, <b>{fmtN(totG, 1)} g</b> e <b>{horas ? fmtHM(horas) : "tempo em branco"}</b> por peça.</span>
          <Btn onClick={aplicar} disabled={!linhas.some((x) => x.fid)}>{parte ? "Usar nesta parte" : rotulo ? rotulo : mostrarImpressora ? "Usar na calculadora" : "Usar no projeto"}</Btn>
        </div>
      </div>}
    </Modal>
  );
}
