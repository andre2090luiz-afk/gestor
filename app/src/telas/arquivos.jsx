/* v5.29: quadro "Arquivos de impressão" dentro do projeto */
import { ARQ_INFO, ARQ_MAX, arqApagar, arqBaixar, arqEnviar, arqLegivel, arqNuvemOk, fmtMB } from "../base/arquivos.js";
import { fmtDate, todayISO, uid, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { askConfirm, askText } from "../ui/janelas-campos.jsx";

export function ArquivosProjeto({ files, onChange, projId, parts, onLer }) {
  const { cloudId, data, notify, session, up } = useApp();
  /* pasta do Drive para arquivos grandes (André escolheu em 17/12; dá para trocar no ✎) */
  const pasta = (data.settings || {}).driveFolder || "https://drive.google.com/drive/folders/17CpiEspdGpmH2HQonlWCh9CUA6CrCfe1";
  const trocarPasta = async () => { const v = await askText("Link da pasta do Google Drive para os arquivos grandes:", { value: pasta }); if (v && /^https?:\/\//i.test(v.trim())) { up({ settings: { ...data.settings, driveFolder: v.trim() } }); notify("Pasta do Drive atualizada"); } };
  const [busy, setBusy] = useState("");
  const inRef = useRef(null);
  const lista = files || [];
  const nuvem = arqNuvemOk(session, cloudId);
  const partes = (parts || []).filter((p) => p && p.id);
  /* espaço usado: arquivos de todos os projetos (este com a lista atual, ainda sem salvar), sem contar duas vezes o mesmo arquivo */
  const vistos = new Set(); let usado = 0;
  [...(data.projects || []).filter((p) => p.id !== projId).flatMap((p) => p.files || []), ...lista].forEach((a) => { if (a && a.key && !vistos.has(a.key)) { vistos.add(a.key); usado += +a.stored || 0; } });

  const enviar = async (fl) => {
    const arr = [...(fl || [])]; if (!arr.length) return;
    if (!nuvem) { notify("Entre na sua conta da nuvem para guardar arquivos. Links do Drive funcionam sempre."); return; }
    const novos = [];
    for (const file of arr) {
      setBusy(`Enviando ${file.name}…`);
      try { novos.push(await arqEnviar(cloudId, projId, file)); }
      catch (e) { notify(e && e.grande ? `${file.name} passa de ${fmtMB(ARQ_MAX)} mesmo compactado. Guarde no Google Drive e use "Link do Drive".` : `Não consegui enviar ${file.name}. Confira a internet e tente de novo.`); }
    }
    setBusy("");
    if (novos.length) { onChange([...lista, ...novos]); notify(novos.length > 1 ? `${novos.length} arquivos guardados no projeto` : "Arquivo guardado no projeto"); }
  };
  const addLink = async () => {
    const url = await askText("Cole o link do arquivo (Google Drive ou outro):");
    if (!url || !/^https?:\/\//i.test(url.trim())) { if (url) notify("O link precisa começar com https://"); return; }
    const nome = await askText("Nome para este link:", { value: "Arquivo no Google Drive" });
    if (nome == null) return;
    onChange([...lista, { id: uid(), name: nome.trim() || "Link", kind: "link", url: url.trim(), date: todayISO() }]);
  };
  const baixar = async (a) => {
    if (a.kind === "link") { window.open(a.url, "_blank", "noopener"); return; }
    if (!nuvem) { notify("Entre na sua conta da nuvem para baixar."); return; }
    setBusy(`Baixando ${a.name}…`);
    try {
      const bl = await arqBaixar(a);
      const u = URL.createObjectURL(bl); const el = document.createElement("a"); el.href = u; el.download = a.name; document.body.appendChild(el); el.click(); el.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    } catch (e) { notify("Não achei esse arquivo na nuvem."); }
    setBusy("");
  };
  const ler = async (a) => {
    if (!nuvem) { notify("Entre na sua conta da nuvem para ler o arquivo."); return; }
    setBusy(`Abrindo ${a.name}…`);
    try { const bl = await arqBaixar(a); setBusy(""); onLer(new File([bl], a.name), a); }
    catch (e) { setBusy(""); notify("Não achei esse arquivo na nuvem."); }
  };
  const apagar = async (a) => {
    if (!await askConfirm(`Apagar "${a.name}" do projeto${a.kind === "link" ? "" : " e da nuvem"}?`)) return;
    /* projeto duplicado aponta para o mesmo arquivo: só apaga da nuvem se nenhum outro projeto usa */
    const emOutro = (data.projects || []).some((p) => p.id !== projId && (p.files || []).some((x) => x.key === a.key));
    if (a.key && !emOutro) await arqApagar([a.key]);
    onChange(lista.filter((x) => x.id !== a.id));
  };
  const setParte = (a, partId) => onChange(lista.map((x) => (x.id === a.id ? { ...x, partId } : x)));

  return (
    <div className="arq-box">
      <div className="arq-head">
        <span>📁 Arquivos de impressão</span>
        <div className="arq-bts">
          <button type="button" className="arq-btn arq-add" disabled={!!busy} onClick={() => (nuvem ? inRef.current && inRef.current.click() : notify("Entre na sua conta da nuvem para guardar arquivos. Links do Drive funcionam sempre."))}>＋ Adicionar arquivo</button>
          <button type="button" className="arq-btn arq-pasta" onClick={() => window.open(pasta, "_blank", "noopener")} title="Abre a pasta Modelagem 3D no Google Drive">📂 Pasta do Drive</button>
          <button type="button" className="arq-btn arq-link" onClick={addLink}>🔗 Link do Drive</button>
        </div>
      </div>
      <input ref={inRef} type="file" multiple accept=".3mf,.stl,.gcode,.gco,.g" style={{ display: "none" }} onChange={(e) => { enviar(e.target.files); e.target.value = ""; }} />
      <div className="arq-sub">{nuvem ? "G-code, .gcode.3mf, .3mf ou .stl · ficam guardados na nuvem, junto com o projeto" : "Para guardar arquivos, entre na sua conta da nuvem. Links do Google Drive funcionam sempre."}</div>
      {busy && <div className="arq-busy">⏳ {busy}</div>}
      {lista.map((a) => {
        const inf = ARQ_INFO[a.kind] || ARQ_INFO.outro;
        return (
          <div className="arq-row" key={a.id} data-arq={a.kind}>
            <span className="arq-ic">{inf.ic}</span>
            <div className="arq-txt">
              <div className="arq-nome">{a.name}{a.usedCalc && <span className="arq-tag">usado no cálculo</span>}</div>
              <div className="arq-info">{inf.lb}{a.size ? " · " + fmtMB(a.size) : ""}{a.date ? " · " + fmtDate(a.date).slice(0, 5) : ""}
                {partes.length > 0 && <select className="arq-parte" value={a.partId || ""} onChange={(e) => setParte(a, e.target.value)}>
                  <option value="">peça inteira</option>{partes.map((p) => <option key={p.id} value={p.id}>{p.name || "Parte"}</option>)}</select>}
              </div>
            </div>
            <div className="arq-acts">
              <button type="button" disabled={!!busy} onClick={() => baixar(a)}>{a.kind === "link" ? "↗ Abrir" : "⬇ Baixar"}</button>
              {arqLegivel(a) && onLer && <button type="button" className="arq-ler" disabled={!!busy} onClick={() => ler(a)}>📊 Ler de novo</button>}
              <button type="button" className="arq-del" title="Apagar" onClick={() => apagar(a)}>🗑</button>
            </div>
          </div>
        );
      })}
      <div className="arq-foot"><span>Arquivo acima de 50 MB? Coloque na "Pasta do Drive", copie o link do arquivo e use "Link do Drive". <a className="arq-trocar" onClick={trocarPasta}>trocar pasta ✎</a></span>{nuvem && <span>Arquivos na nuvem: {fmtMB(usado)} de 1 GB</span>}</div>
    </div>
  );
}
