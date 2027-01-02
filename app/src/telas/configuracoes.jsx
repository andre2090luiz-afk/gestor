/* Tela configuracoes
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { calcPrint } from "../base/calculadora.jsx";
import { DEFAULTS, DEFAULT_ECATS, DEFAULT_FTYPES } from "../base/cores-kits.jsx";
import { APP_UPDATED, APP_VERSION, BACKUP_KEY, DownloadIc, ImageIcon, LAST_BACKUP_KEY, LAST_CLOUD_PUSH, PHOTO_DB, Plus, STORAGE_KEY, SearchIc, Trash2, UploadIc, XIc, cloudListPhotoKeys, fmt, fmtDate, fmtN, idbAllKeys, idbTx, num, sb, stripPhotos, useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { PIX_TYPES, QRSvg, pixKeyNormalized, pixPayload, pixReady } from "../base/pix.jsx";
import { collectRefs } from "../base/sincronizar.jsx";
import { useApp } from "../contexto.jsx";
import { Printers } from "./impressoras.jsx";
import { PRINTER_ANIM_TICK } from "../ui/comando-pecas.jsx";
import { Btn, In, L, Row, Sel, askConfirm, askText, showAlert } from "../ui/janelas-campos.jsx";
import { Ring } from "../ui/numeros.jsx";

/* ============================= CONFIGURAÇÕES =========================== */
export function ListEditor({ title, hint, items, onAdd, onRemove }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ font: "600 13px 'Space Grotesk',sans-serif", color: "var(--t7)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em" }}>{title}</div>
      {hint && <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", marginBottom: 8 }}>{hint}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {items.map((n) => (
          <span key={n} style={{ display: "inline-flex", gap: 6, alignItems: "center", background: "var(--t88)", color: "var(--t7)", border: "1px solid var(--t250)", borderRadius: 999, padding: "4px 6px 4px 12px", font: "600 12px Inter,sans-serif" }}>
            {n}
            <button onClick={() => onRemove(n)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t7)", display: "grid", placeItems: "center" }}><XIc size={12} /></button>
          </span>
        ))}
        <Btn small kind="ghost" onClick={onAdd}><Plus size={13} />Adicionar</Btn>
      </div>
    </div>
  );
}

/* v5.12: permissões por pessoa. Ficam em data.settings.perms[email] = { tabs: [...], money, del }.
   Sem permissão salva = acesso total (como era antes). */
const PERM_FULL = () => ({ tabs: ["pen", "orc", "ped", "agenda", "cli", "proj", "stk", "prod", "rec", "site", "inv", "fin", "rel", "acoes", "cfg"], money: true, del: true });
const PERM_PROD = () => ({ tabs: ["pen", "orc", "ped", "agenda", "cli", "proj", "stk", "prod", "rec"], money: false, del: false });
export function PermEditor({ email, onClose }) {
  const { NAV_ALL, data, setData, notify } = useApp();
  const key = String(email || "").toLowerCase();
  const saved = (data.settings.perms || {})[key];
  const [p, setP] = useState(() => saved ? { ...PERM_FULL(), ...saved, tabs: [...(saved.tabs || [])] } : PERM_FULL());
  const groups = NAV_ALL.map((g) => ({ ...g, items: g.items.filter((t) => !t.action && t.id !== "dash") })).filter((g) => g.items.length);
  const togTab = (id) => setP((x) => ({ ...x, tabs: x.tabs.includes(id) ? x.tabs.filter((t) => t !== id) : [...x.tabs, id] }));
  const save = () => {
    setData((d) => ({ ...d, settings: { ...d.settings, perms: { ...(d.settings.perms || {}), [key]: { tabs: p.tabs, money: !!p.money, del: !!p.del } } } }));
    notify("Permissões salvas. Valem na próxima vez que a pessoa abrir o app (ou em até 30 segundos).");
    onClose();
  };
  const isPreset = (f) => { const a = f(); return a.money === !!p.money && a.del === !!p.del && a.tabs.length === p.tabs.length && a.tabs.every((t) => p.tabs.includes(t)); };
  return (
    <div className="perm-ed">
      <div className="perm-presets">
        <span>Atalhos:</span>
        <button className={"neo-fchip" + (isPreset(PERM_FULL) ? " on" : "")} onClick={() => setP(PERM_FULL())}>Acesso total</button>
        <button className={"neo-fchip" + (isPreset(PERM_PROD) ? " on" : "")} onClick={() => setP(PERM_PROD())}>Produção e vendas (sem dinheiro)</button>
      </div>
      <div className="perm-h">ÁREAS QUE APARECEM NO MENU <small>(o Comando aparece sempre)</small></div>
      <div className="perm-groups">
        {groups.map((g) => (
          <div key={g.group} className="perm-g">
            <div className="gt">{g.group}</div>
            {g.items.map((t) => (
              <label key={t.id} className={"perm-ck" + (p.tabs.includes(t.id) ? " on" : "")}>
                <input type="checkbox" checked={p.tabs.includes(t.id)} onChange={() => togTab(t.id)} /><t.icon size={14} />{t.label}
              </label>
            ))}
          </div>
        ))}
      </div>
      <div className="perm-h">O QUE MAIS ELA PODE</div>
      <label className={"perm-sw" + (p.money ? " on" : "")}><input type="checkbox" checked={!!p.money} onChange={() => setP({ ...p, money: !p.money })} />
        <span><b>Ver faturamento e lucro</b><small>No Comando: "A receber", "Faturado no mês" e os Números do negócio (lucro, margem, meta). Também libera o botão Backup.</small></span></label>
      <label className={"perm-sw" + (p.del ? " on" : "")}><input type="checkbox" checked={!!p.del} onChange={() => setP({ ...p, del: !p.del })} />
        <span><b>Excluir coisas</b><small>Pedidos, clientes, orçamentos, materiais... Sem isso ela cria e edita, mas não apaga.</small></span></label>
      <div className="perm-foot">
        <Btn kind="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={save}>Salvar permissões</Btn>
      </div>
    </div>
  );
}

export function UsersAdminPanel() {
  const { cloudId, data, notify } = useApp();
  const [permOpen, setPermOpen] = useState(null);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState(null);
  const myStore = cloudId;
  const load = async () => {
    setErr("");
    try {
      let { data: profs, error } = await sb.from("profiles").select("id, email, approved, is_admin, store_id, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      setRows(profs || []);
    } catch (e) { setErr((e && e.message) || "Não foi possível carregar os usuários."); setRows([]); }
  };
  useEffect(() => { load(); }, []);
  const setApproved = async (pf, val) => {
    if (!val && !(await askConfirm(`Revogar o acesso de ${pf.email}?\n\nA pessoa deixa de ver os dados da loja na próxima vez que abrir o app.`, { ok: "Revogar acesso" }))) return;
    setBusyId(pf.id);
    try {
      const patch = val ? { approved: true, store_id: myStore } : { approved: false, store_id: null };
      const { error } = await sb.from("profiles").update(patch).eq("id", pf.id);
      if (error) throw error;
      setRows((r) => r.map((p) => (p.id === pf.id ? { ...p, ...patch } : p)));
      notify(val ? `${pf.email} aprovado — já pode entrar e usar os dados da loja.` : "Acesso revogado.");
    } catch (e) { notify("Erro: " + ((e && e.message) || "não foi possível atualizar")); }
    setBusyId(null);
  };
  const waiting = (rows || []).filter((p) => !p.approved && !p.is_admin).length;
  return (
    <div>
      <div className="neo-cfhead"><span className="neo-code">USUÁRIOS E ACESSO</span><h3>Quem pode usar o app</h3><span style={{ marginLeft: "auto" }}><Btn small kind="ghost" onClick={load}>Atualizar</Btn></span>
        <div className="d">Quem cria conta no app fica aguardando. Ao aprovar, a pessoa passa a ver e mexer nos <b>mesmos dados da loja</b> que você — o que um salva, o outro vê (o app confere a nuvem a cada 30 segundos e junta as alterações dos dois).</div></div>
      {err && <div className="cfg-users-err" style={{ font: "500 12.5px Inter,sans-serif", color: "var(--t84)", marginBottom: 10 }}>{/profiles/.test(err) ? "A tabela de usuários ainda não foi criada no Supabase. Rode o texto de configuração no SQL Editor (o Claude te passou)." : err}</div>}
      {rows === null ? <div className="neo-empty">Carregando…</div> : rows.length === 0 ? <div className="neo-empty">Nenhum usuário encontrado.</div> : (
        <div className="neo-cfusers">
          {rows.map((p) => {
            const st = p.is_admin ? ["ADMINISTRADOR", "#3FD1CE"] : p.approved ? ["APROVADO", "#3FD1CE"] : ["AGUARDANDO", "#FFAA5C"];
            return (
              <div key={p.id} className="neo-cfuser cfg-user" data-email={p.email}>
                <span className="av">{(p.email || "?")[0].toUpperCase()}</span>
                <div style={{ minWidth: 0 }}><b>{p.email}</b><small>conta criada em {p.created_at ? fmtDate(String(p.created_at).slice(0, 10)) : "—"}{p.approved && !p.is_admin && p.store_id && p.store_id !== myStore ? " · ⚠ ligada a outra loja" : ""}</small></div>
                <span className="pill" style={{ color: st[1] }}>{st[0]}</span>
                <span className="perm-btns">
                  {!p.is_admin && p.approved && <Btn small kind={permOpen === p.id ? "primary" : "ghost"} onClick={() => setPermOpen(permOpen === p.id ? null : p.id)}>🔑 Permissões{(data.settings.perms || {})[String(p.email || "").toLowerCase()] ? "" : " (total)"}</Btn>}
                  {!p.is_admin && (p.approved
                    ? <Btn small kind="ghost" disabled={busyId === p.id} onClick={() => setApproved(p, false)}>Revogar</Btn>
                    : <Btn small disabled={busyId === p.id} onClick={() => setApproved(p, true)}>Aprovar</Btn>)}
                </span>
                {permOpen === p.id && <div className="perm-wrap"><PermEditor email={p.email} onClose={() => setPermOpen(null)} /></div>}
              </div>
            );
          })}
        </div>
      )}
      {waiting > 0 && <div style={{ font: "600 12px Inter,sans-serif", color: "var(--t48)", marginTop: 10 }}>{waiting} conta(s) aguardando sua aprovação.</div>}
    </div>
  );
}

// ~5 MB: teto do localStorage na maioria dos navegadores
export function StoragePanel() {
  const { LS_LIMITE, actRef, cloudId, data, notify, session, setData } = useApp();
  const [m, setM] = useState(null);
  const [busy, setBusy] = useState("");
  const [nuvem, setNuvem] = useState(null);

  const medir = async () => {
    let ls = 0, lsApp = 0;
    try {
      for (const k in localStorage) {
        if (!Object.prototype.hasOwnProperty.call(localStorage, k)) continue;
        const b = (k.length + String(localStorage[k]).length) * 2;
        ls += b; if (k.indexOf("gestor3d") === 0) lsApp += b;
      }
    } catch (e) {}
    let fotos = -1, fotosBytes = 0;
    try {
      const vals = await idbTx("readonly", (store) => { const h = { v: [] }; const r = store.getAll(); r.onsuccess = () => { h.v = r.result || []; }; return h; }).then((h) => h.v);
      fotos = vals.length;
      vals.forEach((x) => { if (typeof x === "string") fotosBytes += x.length * 2; });
    } catch (e) {}
    /* fotos mais pesadas, por projeto (le do estado, que ja esta com as imagens) */
    const pesados = (data.projects || []).map((p) => {
      const imgs = [p.image, ...(p.gallery || [])].filter((x) => typeof x === "string" && x.indexOf("data:image") === 0);
      return { name: p.name, n: imgs.length, bytes: imgs.reduce((s, x) => s + x.length * 2, 0) };
    }).filter((x) => x.bytes > 0).sort((a, b) => b.bytes - a.bytes).slice(0, 5);
    setM({ ls, lsApp, fotos, fotosBytes, pesados });
  };
  useEffect(() => { medir(); }, [data]);

  useEffect(() => {
    if (!sb || !session) return;
    let vivo = true;
    (async () => {
      try { const ks = await cloudListPhotoKeys(cloudId || session.user.id); if (vivo) setNuvem({ fotos: ks.size }); }
      catch (e) { if (vivo) setNuvem({ fotos: -1 }); }
    })();
    return () => { vivo = false; };
  }, [session && session.user.id]);

  const kb = (n) => n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : (n / 1024).toFixed(1) + " KB";
  const pct = m ? Math.min(100, (m.lsApp / LS_LIMITE) * 100) : 0;
  const cor = pct >= 85 ? "#F0605F" : pct >= 70 ? "#F47A20" : "#2F9E8C";
  const ultimaNuvem = (() => { try { const v = localStorage.getItem(LAST_CLOUD_PUSH); return v ? new Date(v) : null; } catch (e) { return null; } })();

  /* reduz as imagens guardadas: 900px no maior lado, JPEG 72% */
  const comprimir = async () => {
    const alvo = (data.projects || []).filter((p) => (typeof p.image === "string" && p.image.indexOf("data:image") === 0) || (p.gallery || []).some((g) => typeof g === "string" && g.indexOf("data:image") === 0));
    if (!alvo.length) { notify("Nenhuma foto para comprimir."); return; }
    if (!await askConfirm(`Comprimir as fotos de ${alvo.length} projeto(s)?\n\nAs imagens são reduzidas para 900px e qualidade 72% — fica ótimo na tela e ocupa bem menos espaço.\n\nAs fotos originais não voltam. Exporte um backup antes se quiser guardá-las.`)) return;
    setBusy("Comprimindo…");
    const encolher = (url) => new Promise((res) => {
      try {
        const img = new Image();
        img.onload = () => {
          try {
            const esc = Math.min(1, 900 / Math.max(img.width, img.height));
            const cv = document.createElement("canvas");
            cv.width = Math.max(1, Math.round(img.width * esc));
            cv.height = Math.max(1, Math.round(img.height * esc));
            const cx = cv.getContext("2d");
            cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
            cx.drawImage(img, 0, 0, cv.width, cv.height);
            const out = cv.toDataURL("image/jpeg", 0.72);
            res(out && out.length < url.length ? out : url);
          } catch (e) { res(url); }
        };
        img.onerror = () => res(url);
        img.src = url;
      } catch (e) { res(url); }
    });
    const antes = (data.projects || []).reduce((s, p) => s + [p.image, ...(p.gallery || [])].filter((x) => typeof x === "string").reduce((a, x) => a + x.length * 2, 0), 0);
    const novos = [];
    for (const p of (data.projects || [])) {
      const img = (typeof p.image === "string" && p.image.indexOf("data:image") === 0) ? await encolher(p.image) : p.image;
      const gal = [];
      for (const g of (p.gallery || [])) gal.push((typeof g === "string" && g.indexOf("data:image") === 0) ? await encolher(g) : g);
      novos.push({ ...p, image: img, ...(p.gallery ? { gallery: gal } : {}) });
    }
    const depois = novos.reduce((s, p) => s + [p.image, ...(p.gallery || [])].filter((x) => typeof x === "string").reduce((a, x) => a + x.length * 2, 0), 0);
    setData((d) => ({ ...d, projects: novos }));
    setBusy("");
    notify(`Fotos comprimidas: ${kb(antes)} → ${kb(depois)} (${antes > 0 ? Math.round((1 - depois / antes) * 100) : 0}% menor)`);
  };

  /* apaga do IndexedDB as fotos que nenhum projeto usa mais */
  const limparOrfas = async () => {
    setBusy("Limpando…");
    try {
      const photos = {}; stripPhotos(data, photos);
      const usadas = new Set(Object.keys(photos));
      try { const r = new Set(); collectRefs(actRef.current, r); r.forEach((k) => usadas.add(k)); } catch (e) {} /* fotos das Acoes (7 dias) ficam */
      const todas = await idbAllKeys();
      const orfas = todas.filter((k) => !usadas.has(k) && !String(k).startsWith("__"));
      if (!orfas.length) { setBusy(""); notify("Nenhuma foto órfã encontrada."); return; }
      await idbTx("readwrite", (store) => { orfas.forEach((k) => store.delete(k)); });
      setBusy(""); medir();
      notify(`${orfas.length} foto(s) sem uso removida(s) do navegador.`);
    } catch (e) { setBusy(""); notify("Não foi possível limpar as fotos órfãs."); }
  };

  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ font: "600 13px 'Space Grotesk',sans-serif", color: "var(--t7)", margin: "8px 0 12px", textTransform: "uppercase", letterSpacing: ".06em" }}>Armazenamento</div>
      {!m ? <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t4)" }}>Medindo…</div> : (
        <div style={{ background: "var(--t68)", border: "1px solid var(--t5)", borderRadius: 12, padding: "14px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6, flexWrap: "wrap", gap: 8 }}>
            <span style={{ font: "600 12.5px Inter,sans-serif", color: "var(--t6)" }}>Dados (projetos, pedidos, clientes, financeiro)</span>
            <span style={{ font: "700 13px 'JetBrains Mono',monospace", color: cor }}>{kb(m.lsApp)} de ~5 MB · {pct.toFixed(1)}%</span>
          </div>
          <div style={{ height: 9, background: "var(--t1)", borderRadius: 999, overflow: "hidden", marginBottom: 4 }}>
            <div style={{ width: pct + "%", height: "100%", background: cor, borderRadius: 999, transition: "width .3s" }} />
          </div>
          {pct >= 70 && (
            <div style={{ font: "600 12px Inter,sans-serif", color: cor, marginBottom: 8 }}>
              {pct >= 85 ? "⛔ Perto do limite — comprima as fotos agora para não perder gravações." : "⚠ Passou de 70% do limite — vale comprimir as fotos."}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12, margin: "14px 0 6px" }}>
            <div>
              <div style={{ font: "600 11px Inter,sans-serif", color: "var(--t4)" }}>FOTOS NO NAVEGADOR</div>
              <div style={{ font: "700 15px 'Space Grotesk',sans-serif", color: "var(--t36)" }}>{m.fotos < 0 ? "—" : `${m.fotos} · ${kb(m.fotosBytes)}`}</div>
              <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t4)" }}>guardadas fora do limite de 5 MB</div>
            </div>
            <div>
              <div style={{ font: "600 11px Inter,sans-serif", color: "var(--t4)" }}>NUVEM</div>
              <div style={{ font: "700 15px 'Space Grotesk',sans-serif", color: sb && session ? "var(--t7)" : "var(--t196)" }}>
                {sb && session ? (nuvem ? (nuvem.fotos < 0 ? "sem resposta" : `${nuvem.fotos} fotos`) : "consultando…") : "não conectado"}
              </div>
              <div style={{ font: "400 11px Inter,sans-serif", color: "var(--t4)" }}>
                {sb && session ? (ultimaNuvem ? `última sincronia ${fmtDate(ultimaNuvem.toISOString().slice(0, 10))} ${ultimaNuvem.toTimeString().slice(0, 5)}` : "ainda não sincronizou") : "entre com sua conta para sincronizar"}
              </div>
            </div>
          </div>
          {m.pesados.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--t5)" }}>
              <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t4)", marginBottom: 6 }}>PROJETOS COM AS FOTOS MAIS PESADAS</div>
              {m.pesados.map((x, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 10, font: "400 12.5px Inter,sans-serif", color: "var(--t6)", padding: "2px 0" }}>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.name}{x.n > 1 ? ` (${x.n} fotos)` : ""}</span>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--t243)" }}>{kb(x.bytes)}</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            <Btn kind="orange" disabled={!!busy} onClick={comprimir}><ImageIcon size={15} />{busy === "Comprimindo…" ? "Comprimindo…" : "Comprimir fotos"}</Btn>
            <Btn kind="ghost" disabled={!!busy} onClick={limparOrfas}><Trash2 size={15} />Limpar fotos sem uso</Btn>
            <Btn kind="ghost" disabled={!!busy} onClick={medir}>Recalcular</Btn>
          </div>
          <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t4)", marginTop: 10 }}>
            Os dados em texto são o que tem limite apertado (~5 MB por navegador). As fotos ficam num depósito separado e bem maior, mas comprimi-las ajuda a sincronizar mais rápido e a economizar espaço na nuvem.
          </div>
        </div>
      )}
    </div>
  );
}

export function Config() {
  const { CFG_INDEX, CFG_SECS, CFG_UI, InfoTip, addNiche, animPref, changeTheme, data, exportBackup, importBackup, importRef, notify, profile, restoreInternal, session, setAnimPref, setDataQuiet, theme, up } = useApp();
  // Estado local: digitar não salva a cada tecla (senão o app remonta e o campo perde o foco).
  // O valor é gravado quando o campo perde o foco (onBlur).
  const [ls, setLs] = useState({ ...data.settings });
  const [lsi, setLsi] = useState({ ...(data.storeInfo || DEFAULTS.storeInfo) });
  const [saved, setSaved] = useState(null);
  const [sec, setSecS] = useState(CFG_UI.sec);
  const setSec = (v) => { CFG_UI.sec = v; setSecS(v); };
  const [cq, setCq] = useState("");
  const [flash, setFlash] = useState(null);
  const savedT = useRef(null);
  const markSaved = (sc) => { setSaved(sc); clearTimeout(savedT.current); savedT.current = setTimeout(() => setSaved(null), 2500); };
  const s = ls;
  const set = (k) => (e) => setLs({ ...ls, [k]: e.target.value });
  const KSEC = {}; CFG_INDEX.forEach((x) => { if (x[2]) KSEC[x[2]] = x[1]; });
  const commitS = (e) => { const changed = Object.keys(ls).some((k) => String(ls[k]) !== String(data.settings[k])); up({ settings: { ...data.settings, ...ls } }); if (changed) { const k = e && e.target && e.target.closest && e.target.closest("[data-k]"); markSaved(k ? KSEC[k.dataset.k] || (/^card/.test(k.dataset.k) ? "pagamentos" : "custos") : "comando"); } };
  const setList = (k, list) => { setLs({ ...ls, [k]: list }); up({ settings: { ...data.settings, ...ls, [k]: list } }); markSaved("listas"); };
  const F = ({ label, k, hint, step }) => (
    <div id={"cfg-f-" + k} data-k={k} className={"neo-cff" + (flash === "cfg-f-" + k ? " flash" : "")}>
      <L>{label}</L>
      <In type="number" step={step || "0.01"} value={s[k]} onChange={set(k)} onBlur={commitS} />
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
  /* v4.70: margem em % (guarda o multiplicador: 400% = ×5) */
  const PctF = ({ label, k, hint, def }) => {
    const m = s[k] === "" || s[k] == null ? "" : num(s[k]);
    const v = m === "" ? "" : Math.round((m - 1) * 10000) / 100;
    return (
      <div id={"cfg-f-" + k} data-k={k} className={"neo-cff" + (flash === "cfg-f-" + k ? " flash" : "")}>
        <L>{label}</L>
        <div style={{ position: "relative" }}>
          <In className={"pct-" + k} type="number" step="1" min="0" value={v} placeholder={String((def - 1) * 100)} onChange={(e) => setLs({ ...ls, [k]: e.target.value === "" ? "" : 1 + Math.max(0, num(e.target.value)) / 100 })} onBlur={commitS} style={{ paddingRight: 34 }} />
          <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", font: "600 13px Inter,sans-serif", color: "var(--t53)", pointerEvents: "none" }}>%</span>
        </div>
        <div className="hint">{hint} Ex.: custo R$ 10,00 → {fmt(10 * (m === "" ? def : m))}.</div>
      </div>
    );
  };
  const ecats = s.ecats || DEFAULT_ECATS;
  const ftypes = s.ftypes || DEFAULT_FTYPES;
  const si = lsi;
  const setSi = (k) => (e) => setLsi({ ...lsi, [k]: e.target.value });
  const commitSi = () => { const cur = data.storeInfo || DEFAULTS.storeInfo; const changed = JSON.stringify({ ...cur, ...lsi }) !== JSON.stringify(cur); up({ storeInfo: { ...cur, ...lsi } }); if (changed) markSaved("empresa"); };
  const go = (sc, el) => {
    setSec(sc); setCq("");
    const target = document.getElementById(el || "cfg-s-" + sc);
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: el ? "center" : "start" });
    if (el) { setFlash(el); setTimeout(() => setFlash(null), 1800); }
  };
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => { const v = es.filter((x) => x.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) { CFG_UI.sec = v.target.dataset.sec; setSecS(v.target.dataset.sec); } }, { rootMargin: "-10% 0px -70% 0px" });
    document.querySelectorAll(".neo-cfsec").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const isAdm = !!(sb && profile && profile.is_admin);
  const normq = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const results = cq.trim() ? CFG_INDEX.filter((x) => normq(x[0] + " " + (CFG_SECS.find((y) => y[0] === x[1]) || [])[2]).includes(normq(cq.trim()))).slice(0, 8) : [];
  const prAlert = data.printers.filter((p) => num(p.hoursUsed) - num(p.lastMaintH || 0) >= num(data.settings.maintEveryH) || !p.date || !num(p.price)).length;
  let lastBk = 0; try { lastBk = +(localStorage.getItem(LAST_BACKUP_KEY) || 0); } catch (e) { /* sem acesso */ }
  const bkDays = lastBk ? Math.floor((Date.now() - lastBk) / 86400000) : null;
  const badge = { impressoras: prAlert ? `${prAlert} ⚠` : null, backup: bkDays == null ? "nunca" : bkDays > 7 ? `${bkDays} d` : null };
  // exemplo ao vivo: peça de 50 g e 3 h na primeira impressora
  const exPr = data.printers[0] || { watts: 150, price: 0, lifeH: num(s.printerLifeH) || 6000, name: "impressora" };
  const fils = data.filaments.filter((f) => num(f.price) > 0 && num(f.qtyG) > 0);
  const kgPrice = fils.length ? fils.reduce((t, f) => t + (num(f.price) / num(f.qtyG)) * 1000, 0) / fils.length : 90;
  const ex = calcPrint({ mode: "completo", pieces: 1, materialCost: (kgPrice / 1000) * 50, hoursTotal: 3, watts: exPr.watts, kwhPrice: s.kwhPrice, deprPerH: num(exPr.lifeH || s.printerLifeH) > 0 ? num(exPr.price) / num(exPr.lifeH || s.printerLifeH) : 0, failureRate: s.failureRate, laborH: 0, laborRate: s.laborRate, fixed: 0, margin: s.defaultMargin, extrasCost: 0, maintMarginPct: s.maintMarginPct });
  const Head = ({ id, title, desc, right }) => <div className="neo-cfhead"><span className="neo-code">{(CFG_SECS.find((x) => x[0] === id) || [])[2].toUpperCase()}</span><h3>{title}</h3>{saved === id && <span className="neo-cfsaved cfg-saved">✓ SALVO</span>}{right}{desc && <div className="d">{desc}</div>}</div>;
  return (
    <div className="neo-cfg">
      <div className="neo-pagehead">
        <span className="neo-code">CONFIGURAÇÕES</span><h2>Ajustes do sistema</h2>
        <div className="neo-cfsearch" style={{ marginLeft: "auto" }}>
          <div className="neo-search"><SearchIc size={14} /><input className="cfg-search" value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Buscar configuração… (ex: kWh, PIX, margem)" />{cq && <button onClick={() => setCq("")}>×</button>}</div>
          {cq.trim() && <div className="neo-cfres">{results.length === 0 ? <div className="none">Nada encontrado para “{cq}”.</div> : results.map((x) => { const S = CFG_SECS.find((y) => y[0] === x[1]); return <button key={x[0]} className="cfg-res" onClick={() => go(x[1], x[2] ? "cfg-f-" + x[2] : null)}><span>{x[0]}</span><small>{S[1]} {S[2]}</small></button>; })}</div>}
        </div>
      </div>
      <div className="neo-cflay">
        <nav className="neo-cfnav">
          {CFG_SECS.filter(([id]) => id !== "usuarios" || isAdm).map(([id, ic, t]) => <button key={id} className={"cfg-nav" + (sec === id ? " on" : "") + (id === "perigo" ? " dg" : "")} data-s={id} onClick={() => go(id)}><span>{ic}</span>{t}{badge[id] && <small className="cfg-badge">{badge[id]}</small>}</button>)}
          <div className="foot">Tudo salva sozinho ao sair do campo ✓</div>
        </nav>
        <div style={{ minWidth: 0 }}>
          <div id="cfg-s-empresa" data-sec="empresa" className="neo-hud neo-cfsec">
            {Head({ id: "empresa", title: "Dados que aparecem nos PDFs", desc: "Cabeçalho dos orçamentos, do catálogo e da arte de cobrança." })}
        <Row>
          <div><L>Nome</L><In value={si.name} onChange={setSi("name")} onBlur={commitSi} /></div>
          <div><L>Slogan</L><In value={si.tagline} onChange={setSi("tagline")} onBlur={commitSi} /></div>
        </Row>
        <Row>
          <div><L>CNPJ / CPF (opcional)</L><In value={si.cnpj} onChange={setSi("cnpj")} onBlur={commitSi} /></div>
          <div><L>WhatsApp / Telefone</L><In value={si.phone} onChange={setSi("phone")} onBlur={commitSi} placeholder="(66) 9 9999-9999" /></div>
        </Row>
        <Row>
          <div><L>E-mail</L><In value={si.email} onChange={setSi("email")} onBlur={commitSi} /></div>
          <div><L>Instagram</L><In value={si.instagram} onChange={setSi("instagram")} onBlur={commitSi} placeholder="@printar3d" /></div>
        </Row>
        <Row>
          <div><L>Endereço (opcional)</L><In value={si.address} onChange={setSi("address")} onBlur={commitSi} /></div>
          <div><L>Cidade / UF</L><In value={si.city} onChange={setSi("city")} onBlur={commitSi} /></div>
        </Row>
        {(() => {
          /* PIX: nome e cidade ja vem sugeridos a partir dos dados da empresa, mas sao editaveis */
          const pix = { type: "cnpj", key: "", ...(si.pix || {}) };
          const pixFull = { ...pix, name: pix.name || si.name || "", city: pix.city || String(si.city || "").split(/\s*[-/]\s*/)[0] };
          const setPix = (k) => (e) => setLsi({ ...lsi, pix: { ...pixFull, [k]: e.target.value } });
          const keyOk = !!pixKeyNormalized(pixFull);
          return (
            <div className="pix-config" style={{ borderTop: "1px solid var(--t5)", marginTop: 10, paddingTop: 12 }}>
              <div style={{ font: "600 12.5px 'Space Grotesk',sans-serif", color: "var(--t7)", marginBottom: 8 }}>PIX para recebimentos</div>
              <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <Row>
                    <div><L>Tipo da chave</L><Sel className="pix-type" value={pixFull.type} onChange={(e) => { const nx = { ...lsi, pix: { ...pixFull, type: e.target.value } }; setLsi(nx); up({ storeInfo: { ...(data.storeInfo || DEFAULTS.storeInfo), ...nx } }); }}>{Object.entries(PIX_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel></div>
                    <div><L>Chave PIX</L><In className="pix-key" value={pixFull.key} onChange={setPix("key")} onBlur={commitSi} placeholder={pixFull.type === "celular" ? "(66) 9 9999-9999" : pixFull.type === "email" ? "voce@email.com" : ""} style={pixFull.key && !keyOk ? { borderColor: "var(--t275)" } : undefined} /></div>
                  </Row>
                  <Row>
                    <div><L>Nome do favorecido</L><In className="pix-name" value={pixFull.name} onChange={setPix("name")} onBlur={commitSi} placeholder="como aparece no banco" /></div>
                    <div><L>Cidade</L><In className="pix-city" value={pixFull.city} onChange={setPix("city")} onBlur={commitSi} /></div>
                  </Row>
                  {pixFull.key && !keyOk && <div style={{ font: "500 12px Inter,sans-serif", color: "var(--t251)", marginTop: -4 }}>Chave inválida para o tipo "{PIX_TYPES[pixFull.type]}" — confira os números.</div>}
                  <div style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", marginTop: 4 }}>O QR sai sem valor: o cliente escaneia e digita o valor no app do banco. Teste o QR ao lado com o seu banco antes de mandar para clientes.</div>
                </div>
                <div className="neo-pixart cfg-pixart">
                  <b>{si.name || "Sua loja"}</b><small>{si.tagline || ""}</small>
                  {pixReady(pixFull) ? <QRSvg text={pixPayload(pixFull)} size={120} /> : <div className="ph">preencha a chave para ver o QR</div>}
                  <div className="k">PIX · {pixFull.key || "—"}</div>
                  <em>prévia ao vivo · teste o QR com seu banco</em>
                </div>
              </div>
            </div>
          );
        })()}
          </div>
          <div id="cfg-s-pagamentos" data-sec="pagamentos" className="neo-hud neo-cfsec">
            {Head({ id: "pagamentos", title: "Cartão de crédito via link", desc: "Taxas e prazo do link de pagamento. O app preenche sozinho no pedido, ao aprovar orçamento e no Recebi — dá para mudar na hora da venda." })}
            <Row>
              <div id="cfg-f-cardName" data-k="cardName" className={"neo-cff" + (flash === "cfg-f-cardName" ? " flash" : "")}>
                <L>Maquininha / link</L>
                <In value={s.cardName || ""} onChange={set("cardName")} onBlur={commitS} placeholder="ex: Mercado Pago" />
              </div>
              {F({ label: "Cai na conta em (dias corridos)", k: "cardDays", step: "1", hint: "Contados a partir do dia em que o cliente pagou." })}
            </Row>
            <div style={{ maxWidth: 260 }}>{F({ label: "Taxa por venda (%)", k: "cardSaleFee", hint: "Cobrada em toda venda no cartão, somada à taxa do parcelamento." })}</div>
            <div style={{ marginTop: 12 }}><L>+ Taxa do parcelamento (%)</L></div>
            <div className="pay-cfgrid">
              {Array.from({ length: 12 }).map((_, i) => { const k = "cardRate" + (i + 1); const v = s[k]; return (
                <div key={k} id={"cfg-f-" + k} data-k={k} className={"neo-cff" + (flash === "cfg-f-" + k ? " flash" : "")}>
                  <small>{i + 1}x</small>
                  <In type="number" step="0.01" value={v == null ? "" : v} placeholder="—" onChange={set(k)} onBlur={commitS} />
                  {v !== "" && v != null && <em>total {fmtN(num(s.cardSaleFee) + num(v), 2)}%</em>}
                </div>
              ); })}
            </div>
            <div className="hint" style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t4)" }}>Vazio = você digita a taxa na hora da venda. {s.cardRate3 !== "" && s.cardRate3 != null ? `Exemplo: venda de R$ 100,00 em 3x → você recebe ${fmt(100 - (num(s.cardSaleFee) + num(s.cardRate3)))} em ${num(s.cardDays) || 7} dias.` : ""}</div>
          </div>
          {isAdm && <div id="cfg-s-usuarios" data-sec="usuarios" className="neo-hud neo-cfsec"><UsersAdminPanel /></div>}
          <div id="cfg-s-impressoras" data-sec="impressoras" className="neo-hud neo-cfsec"><Printers /></div>
          <div id="cfg-s-comando" data-sec="comando" className="neo-hud neo-cfsec">
            {Head({ id: "comando", title: "Tela inicial", desc: "Saudação e meta que aparecem no Comando." })}
            <Row>
              <div id="cfg-f-ownerName" data-k="ownerName" className={"neo-cff" + (flash === "cfg-f-ownerName" ? " flash" : "")}>
                <L>Seu nome (saudação)</L>
                <In value={s.ownerName || ""} onChange={set("ownerName")} onBlur={commitS} placeholder="ex: André" />
                <div className="hint">Aparece em "Bom dia, …" no topo da tela inicial.</div>
              </div>
              {F({ label: "Meta de faturamento do mês (R$)", k: "monthlyGoal", step: "50", hint: "Mostra o anel \"Meta do mês\" nos números do negócio. Deixe vazio para não usar." })}
            </Row>
          </div>
          <div id="cfg-s-aparencia" data-sec="aparencia" className="neo-hud neo-cfsec">
            {Head({ id: "aparencia", title: "Aparência", desc: "Escolha o tema deste aparelho. Cada celular ou computador guarda a sua escolha." })}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[["dark", "🌙", "Escuro", "Fundo escuro (padrão)"], ["light", "☀", "Claro", "Fundo claro, bom de dia"]].map(([k, ic, lb, ds]) => (
                <button key={k} type="button" className={"neo-theme-op" + (theme === k ? " on" : "")} data-theme-op={k} onClick={() => changeTheme(k)}>
                  <span className={"sw " + k}><i /><i /><i /></span>
                  <b>{ic} {lb}</b><small>{ds}</small>
                </button>
              ))}
            </div>
            <div style={{ font: "700 11px Inter,sans-serif", letterSpacing: ".06em", color: "#8FA3A3", margin: "18px 0 8px" }}>ANIMAÇÃO DAS IMPRESSORAS (COMANDO)</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[["on", "▶ Ligada"], ["off", "⏸ Desligada"]].map(([k, lb]) => (
                <button key={k} type="button" data-anim-op={k} className={"neo-theme-op" + (animPref === k ? " on" : "")} style={{ minWidth: 150, display: "block" }} onClick={() => { try { localStorage.setItem("gestor3d-anim", k); } catch (e) {} PRINTER_ANIM_TICK.v++; setAnimPref(k); }}><b>{lb}</b></button>
              ))}
            </div>
          </div>
          <div id="cfg-s-custos" data-sec="custos" className="neo-hud neo-cfsec">
            {Head({ id: "custos", title: "Como o app calcula custo e preço", desc: "Energia, falhas, sua hora de trabalho, margem e desgaste das máquinas." })}
            <div className="neo-cfg3">
              {F({ label: "Valor do kWh (R$)", k: "kwhPrice", hint: "Confira na sua conta de luz." })}
              {F({ label: "Taxa de falha padrão (%)", k: "failureRate", hint: "Impressões perdidas, testes e ajustes.", step: "1" })}
              {F({ label: "Valor da sua hora de trabalho (R$)", k: "laborRate", hint: "Pós-processamento, montagem, atendimento." })}
              {F({ label: "Margem de lucro padrão (%)", k: "defaultMargin", step: "5" })}
              {F({ label: "Margem de manutenção (%)", k: "maintMarginPct", step: "1", hint: "% somado ao custo para cobrir bicos, correias, limpeza." })}
              {F({ label: "Vida útil padrão da impressora (h)", k: "printerLifeH", step: "500", hint: "Usada para calcular o desgaste por hora." })}
            </div>
            <div className="neo-cfex cfg-example">
              <h5>▶ EXEMPLO AO VIVO · PEÇA DE 50 g E 3 h NA {(exPr.name || "IMPRESSORA").toUpperCase()} <InfoTip text={`Mesma conta da calculadora, no modo completo, sem mão de obra: filamento a ${fmt(kgPrice)}/kg (média dos seus filamentos), energia pelo consumo da impressora, desgaste pelo valor ÷ vida útil, mais manutenção e falhas. Muda na hora quando você altera os campos acima.`} /></h5>
              <div className="g">
                <div><small>Filamento</small><b>{fmt(ex.matPieces)}</b></div>
                <div><small>Energia</small><b>{fmt(ex.energy)}</b></div>
                <div><small>Desgaste</small><b>{fmt(ex.depr)}</b></div>
                <div><small>Falhas + manut.</small><b>{fmt(ex.fail + ex.maint)}</b></div>
                <div><small>Custo</small><b className="ex-cost" style={{ color: "var(--t84)" }}>{fmt(ex.totalCost)}</b></div>
                <div><small>Preço sugerido</small><b className="ex-price" style={{ color: "var(--t7)" }}>{fmt(ex.totalPrice)}</b></div>
              </div>
            </div>
          </div>
          <div id="cfg-s-canais" data-sec="canais" className="neo-hud neo-cfsec">
            {Head({ id: "canais", title: "Preços por canal de venda", desc: "Usados para calcular o preço e o lucro de cada produto em cada canal, a partir do custo por peça." })}
            <div className="neo-cfg3">
              {PctF({ label: "Margem revendedor (%)", k: "resaleMultiplier", def: 3, hint: "Preço = custo + esta %." })}
              {PctF({ label: "Margem consumidor final (%)", k: "finalMultiplier", def: 5, hint: "Preço FINAL dos cards = custo + esta %." })}
              {F({ label: "Taxa Shopee (%)", k: "shopeeFeePct", step: "1" })}
              {F({ label: "Taxa Mercado Livre clássico (%)", k: "mlClassicFeePct", step: "1" })}
              {F({ label: "Taxa Mercado Livre premium (%)", k: "mlPremiumFeePct", step: "1" })}
              {F({ label: "Taxa TikTok Shop (%)", k: "tiktokFeePct", step: "1" })}
            </div>
          </div>
          <div id="cfg-s-alertas" data-sec="alertas" className="neo-hud neo-cfsec">
            {Head({ id: "alertas", title: "Alertas, máquinas e prazos" })}
            <div className="neo-cfg3">
              {F({ label: "Alerta de estoque baixo — filamento (g)", k: "lowStockG", step: "50", hint: "Filamentos abaixo disso aparecem nos alertas." })}
              {F({ label: "Manutenção a cada (h)", k: "maintEveryH", step: "50", hint: "Limpeza, lubrificação, revisão das impressoras." })}
              {F({ label: "Horas de impressão por dia", k: "prodHoursPerDay", step: "1", hint: "Usada para estimar o prazo de entrega nos orçamentos, com base na fila." })}
              {F({ label: "Validade padrão do orçamento (dias)", k: "quoteValidityDays", step: "1", hint: "Preenche automaticamente o campo “válido até”." })}
            </div>
          </div>
          <div id="cfg-s-listas" data-sec="listas" className="neo-hud neo-cfsec">
            {Head({ id: "listas", title: "Listas do sistema", desc: "Categorias, tipos e nichos que aparecem nos cadastros." })}
        <ListEditor title="Categorias de gastos" hint="Usadas na aba Investimentos. Filamento, Material e Embalagem alimentam o estoque — evite removê-las."
          items={ecats}
          onAdd={async () => { const n = await askText("Nome da nova categoria:"); if (n && n.trim() && !ecats.includes(n.trim())) setList("ecats", [...ecats, n.trim()]); }}
          onRemove={async (n) => { if (["Filamento", "Material", "Embalagem"].includes(n)) { showAlert("Essa categoria é usada pelo controle de estoque e não pode ser removida."); return; } if (await askConfirm(`Remover a categoria "${n}"? Gastos antigos continuam registrados.`)) setList("ecats", ecats.filter((x) => x !== n)); }} />

        <ListEditor title="Tipos de filamento" hint="Aparecem no cadastro de filamentos (PLA, PETG, TPU…)."
          items={ftypes}
          onAdd={async () => { const n = await askText("Novo tipo de filamento:"); if (n && n.trim() && !ftypes.includes(n.trim())) setList("ftypes", [...ftypes, n.trim()]); }}
          onRemove={async (n) => { if (ftypes.length <= 1) return; if (await askConfirm(`Remover o tipo "${n}"?`)) setList("ftypes", ftypes.filter((x) => x !== n)); }} />

        <ListEditor title="Nichos de mercado" hint="Usados nos projetos e no CRM de clientes."
          items={s.niches}
          onAdd={async () => { const n = await askText("Nome do novo nicho:"); if (n) addNiche(n); }}
          onRemove={async (n) => { if (await askConfirm(`Remover o nicho "${n}"?`)) setList("niches", s.niches.filter((x) => x !== n)); }} />
          </div>
          <div id="cfg-s-backup" data-sec="backup" className="neo-hud neo-cfsec">
            {Head({ id: "backup", title: "Seus dados estão seguros?" })}
            <div className="neo-cfbk">
              <Ring pct={bkDays == null ? 0 : Math.max(0, 100 - (bkDays / 14) * 100)} size={88} stroke={8} color={bkDays == null || bkDays > 7 ? "var(--t38)" : "var(--t7)"}><b style={{ font: "700 18px 'Space Grotesk',sans-serif", color: bkDays == null || bkDays > 7 ? "var(--t48)" : "var(--t7)" }}>{bkDays == null ? "—" : bkDays}</b><small style={{ display: "block", font: "600 8.5px Inter,sans-serif", color: "var(--t18)" }}>{bkDays == null ? "SEM BACKUP" : bkDays === 1 ? "DIA" : "DIAS"}</small></Ring>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div className="cfg-bk-t" style={{ font: "700 14px Inter,sans-serif", color: bkDays == null || bkDays > 7 ? "var(--t48)" : "var(--t7)" }}>{bkDays == null ? "Você ainda não exportou nenhum backup" : bkDays === 0 ? "Backup feito hoje ✓" : `Último backup há ${bkDays} dia${bkDays > 1 ? "s" : ""}`}</div>
                <div style={{ font: "500 12px Inter,sans-serif", color: "var(--t18)", marginTop: 3 }}>{sb && session ? "Nuvem sincronizada ✓ · " : ""}Exporte um backup de vez em quando (Google Drive ou pen drive) — se trocar de computador ou limpar o navegador, é só importar de volta.</div>
                <div className="neo-oacts" style={{ marginTop: 10, flexWrap: "wrap" }}>
                  <Btn onClick={exportBackup}><DownloadIc size={15} />Exportar backup</Btn>
                  <Btn kind="ghost" onClick={() => importRef.current && importRef.current.click()}><UploadIc size={15} />Importar backup</Btn>
                  <input ref={importRef} type="file" accept="application/json,.json" style={{ display: "none" }}
                    onChange={(e) => { const file = e.target.files && e.target.files[0]; if (file) importBackup(file); e.target.value = ""; }} />
                  <Btn kind="ghost" onClick={restoreInternal}><UploadIc size={15} />Restaurar cópia interna</Btn>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 14 }}><StoragePanel /></div>
          </div>
          <div id="cfg-s-perigo" data-sec="perigo" className="neo-hud neo-cfsec neo-cfdanger">
            {Head({ id: "perigo", title: "Zona de perigo", desc: "Apaga tudo deste navegador. Não tem volta — exporte um backup antes." })}
        <Btn kind="danger" onClick={async () => {
          if (!await askConfirm("APAGAR TODOS os dados do Gestor PrintAR 3D? Essa ação não pode ser desfeita.")) return;
          if (!await askConfirm("Tem certeza mesmo? Recomendamos exportar um backup antes. Confirmar exclusão total?")) return;
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(BACKUP_KEY);
          localStorage.removeItem(LAST_BACKUP_KEY);
          try { indexedDB.deleteDatabase(PHOTO_DB); } catch (e) {}
          setDataQuiet(DEFAULTS);
          notify("Todos os dados foram apagados");
        }}><Trash2 size={15} />Apagar todos os dados</Btn>
          </div>
          <div id="cfg-s-sobre" data-sec="sobre" className="neo-hud neo-cfsec">
            {Head({ id: "sobre", title: "Sobre o app" })}
            <div style={{ font: "500 13px Inter,sans-serif", color: "var(--t6)" }}>Gestor PrintAR 3D — versão <b style={{ fontFamily: "'JetBrains Mono',monospace", color: "var(--t7)" }}>{APP_VERSION}</b> · última atualização em <b style={{ fontFamily: "'JetBrains Mono',monospace" }}>{APP_UPDATED}</b></div>
          </div>
        </div>
      </div>
    </div>
  );
}
