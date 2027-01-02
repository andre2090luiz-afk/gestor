/* App: estado, regras e menu do Gestor (as telas ficam em telas/)
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { ACT_CAT, ACT_DELTA_FIELDS, ACT_ENT, ACT_FIELD, ACT_HIDE_FIELDS, ACT_KEY_ORDER, FIN_UI, actFmtVal, actNumLike, actStrip, actionsLoad, actionsSave, diffData, stableComponent, undoChanges } from "./base/acoes-historico.jsx";
import { CalcModal } from "./base/calculadora.jsx";
import { ColorDot, DEFAULTS, LOGO_NAV, LOGO_NAV_L, LOGO_WIDE, STATUSES, STATUS_STYLE, THEME, applyTheme, ca, colorKey, hasNiche, nichesText, normalizeData, projNiches } from "./base/cores-kits.jsx";
import { TagIc, APP_VERSION, AUTOBACKUP_DAYS, AUTOBACKUP_KEY, BACKUP_EVERY_MS, BACKUP_KEY, BACKUP_STAMP, BanknoteIc, BoxSellIc, Boxes, CalendarIc, CheckCircle2, ClipboardIc, ClockIc, DownloadIc, FileTextIc, LAST_BACKUP_KEY, LAST_CLOUD_PUSH, LayoutDashboard, InstagramIc, ReceiptIc, STORAGE_KEY, SettingsIc, ShoppingCart, UsersIc, Wallet, WarehouseIc, addDays, cloudDownloadPhotos, cloudGetData, cloudListPhotoKeys, cloudTrocaData, cloudUploadPhotos, fmt, fmtDate, fmtN, hydratePhotos, idbAllKeys, idbGetMany, idbPutMany, monthKey, nowStamp, num, sb, stripPhotos, todayISO, uid, useEffect, useMemo, useRef, useState } from "./base/ordenacao-icones-nuvem.jsx";
import { PIX_TYPES, pixReady } from "./base/pix.jsx";
import { LAST_CLOUD_STORE, collectRefs, emOrdem, mergeData, mesmosDados } from "./base/sincronizar.jsx";
import { AppCtx } from "./contexto.jsx";
import { entradaEstoque, mexeEstoque } from "./base/estoque-falta.js";
import { filMinG, finTxt, isFilLow, lowTxt } from "./base/acabamentos.js";
import { ML_STATE, PRECOS_AUTO, mlVolta, precosChamar, precosLer } from "./base/precos.js";
import { BuyModal } from "./telas/compras.jsx";
import { Acoes } from "./telas/acoes.jsx";
import { Agenda } from "./telas/agenda.jsx";
import { ClientDetailModal, ClientModal, Clients } from "./telas/clientes.jsx";
import { CommandCenter, Dash, PrinterQueueBoard, ProductionProgress } from "./telas/comando.jsx";
import { SectionHead, SubTabs } from "./telas/comuns.jsx";
import { Config, ListEditor, StoragePanel, UsersAdminPanel } from "./telas/configuracoes.jsx";
import { DocFooter, DocHeader, PrintFrame } from "./telas/documentos.jsx";
import { Login, PendingApprovalScreen, ResetPasswordScreen } from "./telas/entrada.jsx";
import { FilamentModal, MaterialModal, MovementModal, Stock } from "./telas/estoque-material.jsx";
import { PrintProdHistoryDoc, ProdAdjustModal, ProdHistoryModal, Products, SellModal } from "./telas/estoque-produtos.jsx";
import { Receitas } from "./telas/receitas.jsx";
import { SlidersIc } from "./base/ordenacao-icones-nuvem.jsx";
import { CashflowModal, Financeiro, FixedCostModal } from "./telas/financeiro.jsx";
import { MaintModal, PrinterModal, Printers } from "./telas/impressoras.jsx";
import { ExpenseModal, Expenses } from "./telas/investimentos.jsx";
import { PixModal, PrintQuoteDoc, QuoteModal, Quotes } from "./telas/orcamentos.jsx";
import { Site, SiteModal } from "./telas/site.jsx";
import { useSite } from "./base/site.js";
import { CalibrationModal, FailModal, KitRow, OrderModal, Orders, PayModal, PrintModal, QuickDoneModal, QuickPrintModal, QuickRegModal } from "./telas/pedidos.jsx";
import { Pendencias } from "./telas/pendencias.jsx";
import { CatalogModal, KitModal, KitsTab, PrintCatalogDoc, ProjectModal, ProjectViewModal, Projects } from "./telas/projetos.jsx";
import { GiftPanel, ItemPanel, ReportDoc, Reports } from "./telas/relatorios.jsx";
import { isoShapeOf } from "./ui/comando-pecas.jsx";
import { partsHours, partsWall } from "./ui/editores.jsx";
import { AppDialog, Btn, DLG, In, L, Modal, Sel, askConfirm } from "./ui/janelas-campos.jsx";
import { SaveBadge } from "./ui/paginacao.jsx";

const MUSE_URL = "https://muse.ai/library/artifacts/painel-do-instagram-printar-3d"; /* endereço direto do painel, enviado pelo André; pede login no Muse */

export function App() {
  const [data, setDataRaw] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeData(JSON.parse(raw));
    } catch (e) {}
    return DEFAULTS;
  });
  /* ---------- v4.41: registro de acoes (historico com desfazer) ---------- */
  const actRef = useRef(null);
  if (actRef.current === null) actRef.current = actionsLoad();
  const actPrev = useRef(null), actSkip = useRef(false), actMeta = useRef(null);
  const [actTick, setActTick] = useState(0);
  const setData = (u) => setDataRaw(u);
  const setDataQuiet = (u) => { actSkip.current = true; setDataRaw(u); }; /* carregar/hidratar fotos: nao vira acao */
  const logAs = (label, extra) => { actMeta.current = { label, ...(extra || {}) }; };
  const actItemName = (k, it, d) => {
    if (!it) return "";
    if (k === "orders") { const p = (d.projects || []).find((x) => x.id === it.projectId); return `${(p && p.name) || it.projectName || "item"} × ${fmtN(it.qty)}`; }
    if (k === "quotes") { const c = (d.clients || []).find((x) => x.id === it.clientId); return `${it.code || ""}${c ? ` (${c.name})` : ""}`; }
    if (k === "products") { const p = (d.projects || []).find((x) => x.id === it.projectId); return p ? p.name : "produto"; }
    return it.name || it.desc || it.code || "";
  };
  const describeAction = (ch, d, dPrev) => {
    const keys = ACT_KEY_ORDER.filter((k) => ch[k]).concat(Object.keys(ch).filter((k) => !ACT_KEY_ORDER.includes(k)));
    let label = "";
    for (const k of keys) {
      const c = ch[k], ent = ACT_ENT[k] || k;
      if (c.type === "value") { label = k === "settings" || k === "storeInfo" ? "Alterou as configurações" : `Alterou ${k}`; break; }
      if (c.removed.length) { label = `Excluiu ${ent} ${actItemName(k, c.removed[0].item, dPrev)}${c.removed.length > 1 ? ` (+${c.removed.length - 1})` : ""}`; break; }
      if (c.added.length) { label = `${k === "cashflow" || k === "expenses" ? "Lançou" : "Criou"} ${ent} ${actItemName(k, c.added[0], d)}${c.added.length > 1 ? ` (+${c.added.length - 1})` : ""}`; break; }
      if (c.changed.length) {
        const x = c.changed[0]; const it = (d[k] || []).find((y) => y.id === x.id) || (dPrev[k] || []).find((y) => y.id === x.id);
        const fs = Object.keys(x.after).concat(Object.keys(x.before)).filter((f, i, a) => a.indexOf(f) === i && !ACT_HIDE_FIELDS.has(f));
        const what = fs.slice(0, 2).map((f) => (typeof x.after[f] === "object" || typeof x.before[f] === "object") ? (ACT_FIELD[f] || f) : `${ACT_FIELD[f] || f}: ${actFmtVal(f, x.before[f])} → ${actFmtVal(f, x.after[f])}`).join(", ");
        label = `Alterou ${ent} ${actItemName(k, it, d)}${what ? ` (${what})` : ""}`; break;
      }
    }
    const details = [];
    keys.forEach((k) => {
      const c = ch[k], ent = ACT_ENT[k] || k;
      if (c.type === "value") { details.push(k === "settings" ? "Configurações gerais" : k === "storeInfo" ? "Dados da empresa" : k); return; }
      c.removed.forEach((r) => details.push(`🗑 ${ent}: ${actItemName(k, r.item, dPrev)}`));
      c.added.forEach((a) => details.push(`＋ ${ent}: ${actItemName(k, a, d)}${k === "cashflow" && a.value != null ? ` · ${a.kind === "out" ? "−" : "+"}${fmt(a.value)}` : ""}`));
      c.changed.forEach((x) => {
        const it = (d[k] || []).find((y) => y.id === x.id) || {};
        const fs = Object.keys(x.after).concat(Object.keys(x.before)).filter((f, i, a) => a.indexOf(f) === i && !ACT_HIDE_FIELDS.has(f));
        if (!fs.length) return;
        const parts = fs.slice(0, 3).map((f) => {
          const b = x.before[f], a = x.after[f];
          if (typeof a === "object" || typeof b === "object") return ACT_FIELD[f] || f;
          const dl = ACT_DELTA_FIELDS.has(f) && actNumLike(a) && actNumLike(b) ? ` (${num(a) - num(b) > 0 ? "+" : "−"}${f === "stockG" ? fmtN(Math.abs(num(a) - num(b))) + "g" : f === "hoursUsed" ? fmtN(Math.abs(num(a) - num(b)), 1) + "h" : fmtN(Math.abs(num(a) - num(b)))})` : "";
          return `${ACT_FIELD[f] || f} ${actFmtVal(f, b)} → ${actFmtVal(f, a)}${dl}`;
        });
        details.push(`✎ ${ent} ${actItemName(k, it, d)}: ${parts.join(" · ")}`);
      });
    });
    const cats = Array.from(new Set(keys.map((k) => ACT_CAT[k] || "Outros")));
    return { label: label || "Alteração", details: details.slice(0, 14), cats };
  };
  useEffect(() => {
    const prev = actPrev.current; actPrev.current = data;
    if (!prev || prev === data) return;
    if (actSkip.current) { actSkip.current = false; actMeta.current = null; return; }
    try {
      const ch = diffData(prev, data);
      if (!Object.keys(ch).length) { actMeta.current = null; return; }
      const meta = actMeta.current || {}; actMeta.current = null;
      const desc = describeAction(ch, data, prev);
      const entry = { id: uid(), ts: Date.now(), label: meta.label || desc.label, details: desc.details, cats: desc.cats, changes: actStrip(ch), ...(meta.undoOf ? { undoOf: meta.undoOf, kind: meta.kind, target: meta.target } : {}) };
      let list = [entry, ...actRef.current];
      /* a acao desfeita fica riscada; a original (alvo) fica riscada quando foi desfeita e volta ao normal quando refeita */
      if (meta.undoOf) list = list.map((a) => (a.id === meta.undoOf ? { ...a, undone: true } : a.id === meta.target && meta.target !== meta.undoOf ? { ...a, undone: meta.kind === "undo" } : a));
      actRef.current = actionsSave(list);
      if (tab === "acoes") setActTick((t) => t + 1);
    } catch (e) { actMeta.current = null; }
  }, [data]);
  const undoAction = async (a) => {
    const { next, conflicts } = undoChanges(data, a.changes);
    if (conflicts.length && !await askConfirm(`⚠ Algumas coisas desta ação foram alteradas depois:\n\n• ${conflicts.slice(0, 8).join("\n• ")}${conflicts.length > 8 ? `\n• … e mais ${conflicts.length - 8}` : ""}\n\nQuantidades (estoque, horas, filamento) voltam só a diferença desta ação.\nOs outros campos voltam ao valor de antes desta ação.\n\nDesfazer mesmo assim?`)) return;
    /* desfazer um "Desfez" = refazer; desfazer um "Refez" = desfazer de novo */
    const target = a.target ? actRef.current.find((x) => x.id === a.target) : a;
    const base = target ? target.label : a.label.replace(/^(Desfez|Refez): /, "");
    const kind = a.kind === "undo" ? "redo" : "undo";
    logAs(`${kind === "redo" ? "Refez" : "Desfez"}: ${base}`, { undoOf: a.id, kind, target: a.target || a.id });
    setData(next);
    /* fotos de itens que voltaram: busca no armazem do navegador */
    try {
      const refs = new Set(); collectRefs(next, refs);
      if (refs.size) { const map = await idbGetMany([...refs]); if (Object.keys(map).length) setDataQuiet((d) => hydratePhotos(d, map)); }
    } catch (e) {}
    notify(conflicts.length ? "Ação desfeita (com avisos de alterações posteriores)" : "Ação desfeita");
  };

  const [needBackup, setNeedBackup] = useState(false);
  const [tab, setTab] = useState("dash");
  /* v4.45: botao "Instalar o app" quando o Chrome permitir */
  const [canInstall, setCanInstall] = useState(() => !!(typeof window !== "undefined" && window.__pwaPrompt));
  useEffect(() => { const h = () => setCanInstall(!!window.__pwaPrompt); window.addEventListener("pwa-installable", h); return () => window.removeEventListener("pwa-installable", h); }, []);
  const installApp = async () => { const ev = window.__pwaPrompt; if (!ev) return; ev.prompt(); try { await ev.userChoice; } catch (e) { /* cancelado */ } window.__pwaPrompt = null; setCanInstall(false); };
  const [modal, setModal] = useState(null);
  const [theme, setTheme] = useState(THEME.cur);
  const [moreOpen, setMoreOpen] = useState(false);
  const [animPref, setAnimPref] = useState(() => { try { return localStorage.getItem("gestor3d-anim") === "off" ? "off" : "on"; } catch (e) { return "on"; } });
  const changeTheme = (t) => { applyTheme(t); setTheme(t); };
  const [dlg, setDlg] = useState(null);
  DLG.open = (cfg) => new Promise((res) => setDlg({ ...cfg, res }));
  const [toast, setToast] = useState(null);
  const toastT = useRef(null);
  const importRef = useRef(null);
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(!sb);
  const [offlineMode, setOfflineMode] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileChecked, setProfileChecked] = useState(!sb);
  /* v4.66: contas aprovadas usam os dados da loja (store_id); senão, os próprios */
  const cloudId = session ? ((profile && (profile.approved || profile.is_admin) && profile.store_id) || session.user.id) : null;
  const cloudIdRef = useRef(null); cloudIdRef.current = cloudId;
  const syncRef = useRef({ id: null, base: null, at: 0 });
  const dataRef = useRef(data); dataRef.current = data;
  const pulledRef = useRef(false);
  const cloudTimer = useRef(null);
  /* controle de gravacao: sequencia (evita gravacao antiga sobrescrever nova) e estado visivel */
  const saveSeq = useRef(0);
  const photoFailRef = useRef({});          // fotos que o IndexedDB recusou — tenta de novo na proxima gravacao
  const [saveState, setSaveState] = useState({ ok: true, at: 0, err: "", photoWarn: false });

  const [undoSnap, setUndoSnap] = useState(null);
  const notify = (msg, snap) => {
    setToast(msg);
    setUndoSnap(snap || null);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => { setToast(null); setUndoSnap(null); }, snap ? 8000 : 3800);
  };
  const notifyUndo = (msg) => notify(msg, data);
  const doUndo = () => { if (undoSnap) setData(undoSnap); setUndoSnap(null); setToast(null); clearTimeout(toastT.current); };

  /* hidrata as fotos do IndexedDB ao abrir + checa idade do ultimo backup */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const refs = new Set(); collectRefs(data, refs);
        if (refs.size) { const map = await idbGetMany([...refs]); if (alive) setDataQuiet((d) => hydratePhotos(d, map)); }
      } catch (e) {}
      const last = +(localStorage.getItem(LAST_BACKUP_KEY) || 0);
      if (alive) setNeedBackup(!last || (Date.now() - last) / 86400000 > 7);
    })();
    return () => { alive = false; };
  }, []);

  /* ================= GRAVACAO ==================
     REGRA DE OURO: o texto (projetos, pedidos, clientes) vai para o localStorage
     PRIMEIRO e de forma SINCRONA. As fotos (IndexedDB) e a nuvem vem depois, isoladas.
     Assim uma falha de foto nunca mais impede o restante de salvar. */
  useEffect(() => {
    const seq = ++saveSeq.current;

    /* ---- passo 1: texto, sincrono, antes de qualquer await ---- */
    const photos = {};
    let light = null, payload = null, okText = false, errMsg = "";
    try { light = stripPhotos(data, photos); payload = JSON.stringify(light); }
    catch (e) { errMsg = "Falha ao preparar os dados para gravar."; }

    if (payload != null) {
      /* a copia interna de seguranca rotaciona no maximo a cada 30 min:
         gravar ela a cada tecla dobrava o consumo do localStorage (limite ~5 MB) */
      try {
        const lastBak = +(localStorage.getItem(BACKUP_STAMP) || 0);
        if (Date.now() - lastBak > BACKUP_EVERY_MS) {
          const prev = localStorage.getItem(STORAGE_KEY);
          if (prev) { localStorage.setItem(BACKUP_KEY, prev); localStorage.setItem(BACKUP_STAMP, String(Date.now())); }
        }
      } catch (e) { /* copia e opcional — nunca atrapalha a gravacao principal */ }

      try { localStorage.setItem(STORAGE_KEY, payload); okText = true; }
      catch (e) {
        /* cota estourada: libera a copia interna e tenta de novo */
        try {
          localStorage.removeItem(BACKUP_KEY); localStorage.removeItem(BACKUP_STAMP);
          localStorage.setItem(STORAGE_KEY, payload); okText = true;
        } catch (e2) { errMsg = "Espaço do navegador cheio — não foi possível gravar."; }
      }
    }

    if (seq === saveSeq.current) {
      setSaveState((s) => okText
        ? { ok: true, at: Date.now(), err: "", photoWarn: s.photoWarn }
        : { ok: false, at: s.at, err: errMsg || "Não foi possível gravar neste navegador.", photoWarn: s.photoWarn });
    }
    /* ---- passo 2: fotos e nuvem, isolados — ja com o texto salvo ---- */
    (async () => {
      const entries = Object.entries({ ...photoFailRef.current, ...photos });
      if (entries.length) {
        try {
          let existing = new Set();
          try { existing = new Set(await idbAllKeys()); } catch (e) {}
          const toPut = entries.filter(([k]) => !existing.has(k));
          if (toPut.length) await idbPutMany(toPut);
          photoFailRef.current = {};
          if (seq === saveSeq.current) setSaveState((s) => s.photoWarn ? { ...s, photoWarn: false } : s);
        } catch (e) {
          /* guarda as fotos que falharam para tentar de novo na proxima gravacao */
          const keep = {}; entries.forEach(([k, v]) => { keep[k] = v; }); photoFailRef.current = keep;
          if (seq === saveSeq.current) setSaveState((s) => ({ ...s, photoWarn: true }));
        }
      }
      if (okText && sb && session && pulledRef.current) {
        clearTimeout(cloudTimer.current);
        cloudTimer.current = setTimeout(() => { if (cloudIdRef.current) pushToCloud(cloudIdRef.current, dataRef.current).catch(() => {}); }, 1200);
      }
    })();
  }, [data]);

  /* ---------- nuvem: base do último estado sincronizado (para juntar alterações de 2 aparelhos) ---------- */
  const BASE_KEY = (id) => "__cloudbase__:" + id;
  const saveBase = async (id, light, atISO) => {
    syncRef.current = { id, base: JSON.stringify(light), at: Date.parse(atISO) || Date.now() };
    try { await idbPutMany([[BASE_KEY(id), JSON.stringify({ base: syncRef.current.base, at: atISO })]]); } catch (e) { /* sem IndexedDB */ }
  };
  const loadBase = async (id) => {
    if (syncRef.current.id === id && syncRef.current.base) return syncRef.current;
    try { const m = await idbGetMany([BASE_KEY(id)]); const v = m[BASE_KEY(id)]; if (v) { const o = JSON.parse(v); syncRef.current = { id, base: o.base, at: Date.parse(o.at) || 0 }; return syncRef.current; } } catch (e) { /* sem base */ }
    return null;
  };
  const hydrateLight = async (id, light) => {
    const refs = new Set(); collectRefs(light, refs);
    const local = {}; try { stripPhotos(dataRef.current, local); } catch (e) { /* sem fotos locais */ }
    let have = new Set(); try { have = new Set(await idbAllKeys()); } catch (e) {}
    const missing = [...refs].filter((k) => !have.has(k) && !local[k]);
    let dl = {};
    if (missing.length) { try { dl = await cloudDownloadPhotos(id, missing); const puts = Object.entries(dl); if (puts.length) await idbPutMany(puts); } catch (e) { /* baixa depois */ } }
    let map = {}; try { map = await idbGetMany([...refs]); } catch (e) { /* sem IndexedDB */ }
    return normalizeData(hydratePhotos(light, { ...local, ...dl, ...map }));
  };
  /* v5.44: põe na tela os dados juntados sem apagar o que foi digitado enquanto eles chegavam, e espera gravar no aparelho */
  const aplicar = async (id, enviado, novo) => {
    const hydrated = await hydrateLight(id, novo);
    if (cloudIdRef.current !== id) return;
    const antes = saveSeq.current;
    setDataQuiet((d) => {
      const fotos = {}; const agora = stripPhotos(d, fotos);
      if (emOrdem(agora) === emOrdem(enviado)) return hydrated;
      const juntado = mergeData(enviado, agora, stripPhotos(hydrated, fotos));
      return normalizeData(hydratePhotos(juntado, fotos));
    });
    for (let i = 0; i < 100 && saveSeq.current === antes; i++) await new Promise((r) => setTimeout(r, 20));
  };
  const agendarEnvio = (ms) => { clearTimeout(cloudTimer.current); cloudTimer.current = setTimeout(() => { if (cloudIdRef.current) pushToCloud(cloudIdRef.current, dataRef.current).catch(() => {}); }, ms); };
  const marcarEnvio = (id, atISO) => { try { localStorage.setItem(LAST_CLOUD_PUSH, atISO); localStorage.setItem(LAST_CLOUD_STORE, id); } catch (e) { /* espaço cheio */ } };
  const takeRemote = async (id, row, msg, antes) => {
    pushingRef.current = true;
    try {
      await aplicar(id, antes, row.data); /* antes = como o aparelho estava quando pediu os dados */
      if (cloudIdRef.current !== id) return;
      const at = row.updated_at || new Date().toISOString();
      await saveBase(id, row.data, at); marcarEnvio(id, at);
      if (msg) notify(msg); siteRef.current.sincronizar(row.data);
      agendarEnvio(1200); /* o que foi digitado no meio do caminho sobe logo depois */
    } finally { pushingRef.current = false; }
  };

  /* ---------- nuvem: envia estado atual (texto + fotos novas); se outro aparelho salvou antes, junta as alterações ---------- */
  const pushingRef = useRef(false);
  const siteRef = useRef(null); /* v5.44: site (preenchido mais abaixo, em useSite) */
  const perdidoRef = useRef(null); /* v5.44: gravação cuja resposta não voltou (internet caiu no meio) */
  const pushToCloud = async (uid, curData) => {
    if (pushingRef.current) { agendarEnvio(1500); return; }
    pushingRef.current = true;
    try {
      const photos = {}; const enviado = stripPhotos(curData, photos);
      const concluir = async (de, light, juntou, atISO) => {
        /* primeiro a tela e o aparelho, só depois a base: se fechar no meio, a próxima abertura junta de novo sem apagar nada */
        if (juntou) await aplicar(uid, de, light);
        await saveBase(uid, light, atISO); marcarEnvio(uid, atISO); perdidoRef.current = null;
        siteRef.current.sincronizar(light);
      };
      await loadBase(uid);
      let base = syncRef.current.id === uid && syncRef.current.base ? JSON.parse(syncRef.current.base) : null;
      let baseAt = base ? syncRef.current.at : 0, light = enviado, juntou = false, cloudKeys = null;
      for (let vez = 0; vez < 8; vez++) {
        const { data: meta, error } = await sb.from("stores").select("updated_at").eq("id", uid).maybeSingle();
        if (error) throw error;
        const visto = meta ? meta.updated_at : null;
        const cloudAt = visto ? Date.parse(visto) : 0;
        const pp = perdidoRef.current;
        if (pp && pp.uid === uid && Date.parse(pp.atISO) === cloudAt) { await concluir(pp.de, pp.light, pp.juntou, pp.atISO); agendarEnvio(300); return; } /* tinha gravado, sim */
        if (meta && (!base || cloudAt !== baseAt)) {
          const row = await cloudGetData(uid);
          if (!row) continue;
          if (row.updated_at !== visto) continue;
          const dela = row.data || {};
          /* sem base (nunca conferiu com a nuvem): junta as duas listas e, no que bate, vale a nuvem */
          light = base ? mergeData(base, light, dela) : mergeData({}, dela, light);
          base = dela; baseAt = cloudAt; juntou = true;
        }
        if (meta && emOrdem(base) === emOrdem(light)) {
          if (juntou) await concluir(enviado, light, true, visto); else siteRef.current.sincronizar(light);
          return; /* nada novo para enviar */
        }
        if (!cloudKeys) cloudKeys = await cloudListPhotoKeys(uid);
        const refs = new Set(); collectRefs(light, refs);
        const toUp = Object.entries(photos).filter(([k]) => refs.has(k) && !cloudKeys.has(k));
        if (toUp.length) { await cloudUploadPhotos(uid, toUp); toUp.forEach(([k]) => cloudKeys.add(k)); }
        const atISO = new Date(Math.max(Date.now(), cloudAt + 10)).toISOString(); /* sempre depois do que está lá, mesmo com o relógio atrasado */
        perdidoRef.current = { uid, atISO, de: enviado, light, juntou };
        if (await cloudTrocaData(uid, light, atISO, visto)) {
          await concluir(enviado, light, juntou, atISO);
          if (juntou) { notify("Juntei suas alterações com as do outro aparelho ✓"); agendarEnvio(1200); }
          return;
        }
        perdidoRef.current = null; /* outro aparelho gravou antes: lê de novo, junta e tenta outra vez */
        await new Promise((r) => setTimeout(r, 80 + Math.random() * 250 * (vez + 1)));
      }
      agendarEnvio(3000);
    } finally { pushingRef.current = false; }
  };

  /* ---------- nuvem: confere de tempos em tempos se o outro aparelho salvou algo ---------- */
  const syncNow = async () => {
    const id = cloudIdRef.current;
    if (!sb || !id || !pulledRef.current || pushingRef.current) return;
    try {
      const { data: meta } = await sb.from("stores").select("updated_at").eq("id", id).maybeSingle();
      const cloudAt = meta && meta.updated_at ? Date.parse(meta.updated_at) : 0;
      const b = await loadBase(id);
      if (!cloudAt || (b && b.base && cloudAt === b.at)) return;
      const photos = {}; const localLight = stripPhotos(dataRef.current, photos);
      if (syncRef.current.id === id && mesmosDados(syncRef.current.base, localLight)) { const row = await cloudGetData(id); if (row && row.data) await takeRemote(id, row, "Dados atualizados de outro aparelho", localLight); }
      else await pushToCloud(id, dataRef.current);
    } catch (e) { /* sem conexão: tenta depois */ }
  };
  useEffect(() => {
    if (!sb || !session) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") syncNow(); }, 30000);
    const onVis = () => { if (document.visibilityState === "visible") syncNow(); };
    document.addEventListener("visibilitychange", onVis); window.addEventListener("focus", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("focus", onVis); };
  }, [session && session.user.id]);

  /* ---------- nuvem: sessao de login ---------- */
  useEffect(() => {
    if (!sb) { setAuthChecked(true); return; }
    let sub = null;
    const applySession = (ses) => setSession((prev) => {
      const pid = prev ? prev.user.id : null;
      const nid = ses ? ses.user.id : null;
      if (pid === nid) return prev;            // mesma conta: nao muda o estado (evita redesenhar a tela e zerar formularios ao alternar janelas)
      if (!nid) pulledRef.current = false;
      return ses;
    });
    sb.auth.getSession().then(({ data }) => { applySession((data && data.session) || null); setAuthChecked(true); });
    const r = sb.auth.onAuthStateChange((evt, ses) => { if (evt === "PASSWORD_RECOVERY") setRecoveryMode(true); applySession(ses); });
    sub = r && r.data ? r.data.subscription : null;
    return () => { if (sub) sub.unsubscribe(); };
  }, []);

  /* ---------- nuvem: perfil (aprovação de acesso) ---------- */
  useEffect(() => {
    if (!sb || !session) { setProfileChecked(!sb); return; }
    let alive = true;
    setProfileChecked(false);
    (async () => {
      try {
        let { data: prof, error } = await sb.from("profiles").select("id, email, approved, is_admin, store_id").eq("id", session.user.id).maybeSingle();
        if (error && /store_id/.test(error.message || "")) ({ data: prof, error } = await sb.from("profiles").select("id, email, approved, is_admin").eq("id", session.user.id).maybeSingle());
        if (!alive) return;
        if (error) { setProfile(null); } else { setProfile(prof || null); }
      } catch (e) { if (alive) setProfile(null); }
      if (alive) setProfileChecked(true);
    })();
    return () => { alive = false; };
  }, [session && session.user.id]);

  /* ---------- nuvem: ao logar, puxa/junta (v4.66: usa a loja certa e junta alterações feitas offline) ---------- */
  useEffect(() => {
    if (!sb || !session || !profileChecked || !cloudId) return;
    let alive = true;
    pulledRef.current = false;
    (async () => {
      const id = cloudId;
      try {
        const localLight = stripPhotos(dataRef.current, {});
        const row = await cloudGetData(id);
        const b = await loadBase(id);
        const cloudMs = row && row.updated_at ? Date.parse(row.updated_at) : 0;
        if (!row || !row.data || !Object.keys(row.data).length) {
          if (id === session.user.id) { pulledRef.current = true; await pushToCloud(id, dataRef.current); }
        } else if (b && b.base) {
          if (!mesmosDados(b.base, localLight)) {
            /* mudei coisas offline: junta com o que está na nuvem e envia */
            pulledRef.current = true;
            await pushToCloud(id, dataRef.current);
            if (alive) notify("Dados sincronizados com a nuvem");
          } else if (cloudMs !== b.at) { if (alive) await takeRemote(id, row, "Dados sincronizados da nuvem", localLight); }
        } else {
          const localPush = Date.parse(localStorage.getItem(LAST_CLOUD_PUSH) || "") || 0;
          const lastStore = localStorage.getItem(LAST_CLOUD_STORE);
          const sameStore = lastStore ? lastStore === id : id === session.user.id;
          if (sameStore && localPush > cloudMs) { pulledRef.current = true; syncRef.current = { id, base: JSON.stringify(row.data), at: cloudMs }; await pushToCloud(id, dataRef.current); }
          else if (alive) await takeRemote(id, row, "Dados sincronizados da nuvem", localLight);
        }
        pulledRef.current = true; agendarEnvio(1200);
      } catch (e) { pulledRef.current = true; if (alive) notify("Sem conexão com a nuvem — usando dados do aparelho"); }
    })();
    return () => { alive = false; };
  }, [session && session.user.id, cloudId, profileChecked]);

  const up = (patch) => setData((d) => ({ ...d, ...patch }));

  /* ---------- backup ---------- */
  const baixarBackup = (sufixo) => {
    const blob = new Blob([JSON.stringify(dataRef.current, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `printar3d-backup-${todayISO()}${sufixo || ""}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const exportBackup = () => {
    baixarBackup();
    try { localStorage.setItem(LAST_BACKUP_KEY, String(Date.now())); } catch (e) {}
    setNeedBackup(false);
    notify("Backup exportado");
  };

  /* backup automatico: a cada N dias de uso o app baixa sozinho um .json */
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const d = dataRef.current;
        const temDado = (d.projects || []).length || (d.orders || []).length || (d.clients || []).length;
        if (!temDado) return;
        const last = +(localStorage.getItem(AUTOBACKUP_KEY) || 0);
        if (last && (Date.now() - last) < AUTOBACKUP_DAYS * 86400000) return;
        baixarBackup("-auto");
        localStorage.setItem(AUTOBACKUP_KEY, String(Date.now()));
        notify(`Backup automático baixado (a cada ${AUTOBACKUP_DAYS} dias). Está na sua pasta de downloads.`);
      } catch (e) {}
    }, 12000);
    return () => clearTimeout(t);
  }, []);
  const importBackup = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || typeof parsed !== "object" || !("filaments" in parsed)) throw new Error();
        setDataQuiet(normalizeData(parsed));
        notify("Backup restaurado com sucesso");
      } catch { notify("Arquivo inválido. Escolha um backup exportado pelo Gestor PrintAR 3D."); }
    };
    reader.readAsText(file);
  };
  const restoreInternal = async () => {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) { notify("Ainda não há cópia de segurança interna."); return; }
    if (!await askConfirm("Restaurar a última cópia de segurança interna? Os dados atuais serão substituídos.")) return;
    try {
      const parsed = JSON.parse(raw);
      const refs = new Set(); collectRefs(parsed, refs);
      const map = await idbGetMany([...refs]);
      setDataQuiet(normalizeData(hydratePhotos(parsed, map)));
      notify("Cópia de segurança interna restaurada");
    } catch (e) { notify("Não foi possível restaurar a cópia interna."); }
  };

  /* ---------- derived ---------- */
  const thisMonth = monthKey(todayISO());
  const filMap = useMemo(() => Object.fromEntries(data.filaments.map((f) => [f.id, f])), [data.filaments]);
  const projMap = useMemo(() => Object.fromEntries(data.projects.map((p) => [p.id, p])), [data.projects]);
  const matMap = useMemo(() => Object.fromEntries(data.materials.map((m) => [m.id, m])), [data.materials]);
  const cliMap = useMemo(() => Object.fromEntries(data.clients.map((c) => [c.id, c])), [data.clients]);
  /* Projeto em partes: nome das partes que usam um filamento (rotulo da troca de cor no pedido) */
  const isPartsProj = (p) => !!(p && p.printMode === "partes" && (p.parts || []).length);
  const partsLabel = (p, fid) => isPartsProj(p) ? p.parts.filter((pt) => (pt.fils || []).some((x) => x.filamentId === fid)).map((pt) => pt.name || "Parte").join(", ") : "";
  /* Horas por peca ate ficar pronta (impressoras em paralelo). Peca unica = tempo normal. */
  const projWallHours = (p, override) => isPartsProj(p) ? partsWall(p.parts, override) : num(p && p.hours);
  /* Horas de uso por impressora, por peca: [{ printerId, hours }] */
  const orderPrinterHours = (p, order) => isPartsProj(p)
    ? p.parts.map((pt) => ({ printerId: ((order && order.partPrinters) || {})[pt.id] || pt.printerId || "", hours: num(pt.hours), part: pt.name }))
    : [{ printerId: (order && order.printerId) || "", hours: num(p && p.hours) }];
  /* Slots de filamento do projeto (chave estavel para o pedido escolher a cor). */
  const projSlots = (p) => !p ? [] : [
    ...(p.filamentId ? [{ key: "main", label: partsLabel(p, p.filamentId) || p.slotLabel || "Principal", filamentId: p.filamentId, grams: num(p.grams), alts: p.altFils || [] }] : []),
    ...((p.moreFils || []).filter((x) => x.filamentId).map((x, i) => ({ key: x.id || ("mf" + i), label: partsLabel(p, x.filamentId) || x.label || `Filamento ${i + 2}`, filamentId: x.filamentId, grams: num(x.grams), alts: x.altFils || [] }))),
  ];
  /* Custo do filamento por peca (R$), somando todos os slots. */
  const filCostPerPiece = (slots, choices) => slots.reduce((s, sl) => {
    const fid = (choices || {})[sl.key] || sl.filamentId;
    const fl = filMap[fid];
    return s + (fl ? num(sl.grams) * (num(fl.price) / Math.max(1, num(fl.qtyG))) : 0);
  }, 0);
  /* Custo do pedido = custo do projeto +/- diferenca de preco do filamento escolhido. */
  const orderUnitCost = (p, choices) => {
    if (!p) return 0;
    const slots = projSlots(p);
    return num(p.cost) + (filCostPerPiece(slots, choices) - filCostPerPiece(slots, null));
  };
  /* Filamentos realmente consumidos por peca, aplicando as trocas de cor do pedido. */
  const orderFilaments = (p, order) => projSlots(p).map((s) => ({
    filamentId: ((order && order.filChoices) || {})[s.key] || s.filamentId,
    grams: s.grams,
  }));

  /* v4.41: cor escolhida por item (orcamento/pedido) */
  const itemColors = (p, choices) => projSlots(p).map((s) => ({ key: s.key, label: s.label, fil: filMap[((choices || {})[s.key]) || s.filamentId] })).filter((x) => x.fil);
  const colorName = (fl) => (fl && (fl.color || fl.name)) || "—";
  const itemColorsText = (p, choices) => { const cs = itemColors(p, choices); return cs.length === 1 ? colorName(cs[0].fil) : cs.map((c) => `${c.label}: ${colorName(c.fil)}`).join(" · "); };
  const itemColorsLine = (p, choices, light) => {
    const cs = itemColors(p, choices);
    if (!cs.length) return null;
    return (
      <div className="item-colors" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", font: "500 11px Inter,sans-serif", color: light ? "var(--t3)" : "var(--t243)", marginTop: 2 }}>
        <span>{cs.length === 1 ? "Cor:" : "Cores:"}</span>
        {cs.map((c) => (
          <span key={c.key} style={{ display: "inline-flex", alignItems: "center", gap: 4, color: light ? "#22302F" : "var(--t6)" }}>
            {cs.length > 1 && <span style={{ color: light ? "var(--t257)" : "var(--t53)" }}>{c.label}:</span>}
            {colorName(c.fil)}<ColorDot hex={c.fil.colorHex} size={11} title={c.fil.name} />
          </span>
        ))}
      </div>
    );
  };
  /* opcoes de filamento com as cores disponiveis do projeto primeiro (★) */
  const filOptionsFor = (p) => {
    const disp = new Set(projColors(p).map((c) => colorKey(c.name)));
    const isD = (x) => disp.has(colorKey(x.color));
    return data.filaments.slice().sort((a, b) => (isD(b) ? 1 : 0) - (isD(a) ? 1 : 0))
      .map((x) => ({ value: x.id, label: (isD(x) ? "★ " : "") + x.name, sub: (x.color || "sem cor") + finTxt(x) + (isD(x) ? " · cor disponível" : "") + " · " + fmtN(x.stockG) + "g" + lowTxt(x, data.settings) }));
  };

  // nome do projeto do pedido; se o projeto foi excluido, usa o nome gravado no pedido
  const projName = (o) => { const p = projMap[o.projectId]; return (p && p.name) || o.projectName || "—"; };
  /* v5.2: item do orcamento pode usar parte do estoque (stockQty) e produzir o resto */
  const stockPart = (it) => Math.min(num(it.qty), it.stockQty != null && it.stockQty !== "" ? num(it.stockQty) : num(it.qty));
  const stockTxt = (it) => { const sq = stockPart(it), q = num(it.qty); return sq < q ? `${fmtN(sq)} pronta entrega + ${fmtN(q - sq)} sob encomenda` : "pronta entrega"; };
  /* v5.2: falhas de impressao (gramas pesadas na balanca) — baixam do filamento ao concluir o pedido */
  const failCostOf = (o) => ((o && o.fails) || []).filter((x) => x.applied).reduce((s, x) => s + num(x.cost), 0);
  const filPerG = (fl) => (fl ? num(fl.price) / Math.max(1, num(fl.qtyG)) : 0);
  /* v5.5: avulsa registrada parte por parte (chave "" = peca unica, "q0","q1"… = partes) */
  const qKeys = (o) => ((o.quickParts || []).length ? o.quickParts.map((_, i) => "q" + i) : [""]);
  const qDone = (o, k) => num((o.qdone || {})[k]);
  const qPart = (o, k) => (k ? (o.quickParts || [])[num(k.slice(1))] || {} : null);
  const qName = (o, k) => (k ? qPart(o, k).name || "Parte " + (num(k.slice(1)) + 1) : "Peça");
  const qPrinter = (o, k) => (k ? qPart(o, k).printerId || "" : o.printerId || "");
  const qComplete = (o) => qKeys(o).every((k) => qDone(o, k) >= num(o.qty));
  const qUse = (o, k, qty) => {
    const fr = num(qty) / Math.max(1, num(o.qty)), fils = {}, hours = {};
    const add = (list) => (list || []).forEach((x) => { if (x.filamentId) fils[x.filamentId] = (fils[x.filamentId] || 0) + num(x.grams) * fr; });
    if (k) { const pt = qPart(o, k); add(pt.fils); hours[pt.printerId || ""] = num(pt.hours) * fr; }
    else { add(o.quickFils); hours[o.printerId || ""] = num(o.quickHours) * fr; }
    return { fils, hours };
  };
  /* o que ainda nao foi baixado (partes que faltam; avulsas antigas em partes sem filamento por parte baixam tudo no fim) */
  const qRemain = (o) => {
    const fils = {}, hours = {};
    const plus = (u) => { Object.entries(u.fils).forEach(([k, g]) => (fils[k] = (fils[k] || 0) + g)); Object.entries(u.hours).forEach(([k, h]) => (hours[k] = (hours[k] || 0) + h)); };
    qKeys(o).forEach((k) => plus(qUse(o, k, Math.max(0, num(o.qty) - qDone(o, k)))));
    if ((o.quickParts || []).length && !o.quickParts.some((pt) => (pt.fils || []).length)) (o.quickFils || []).forEach((x) => (fils[x.filamentId] = (fils[x.filamentId] || 0) + num(x.grams)));
    return { fils, hours };
  };
  const applyUse = (filaments, printers, u, sign) => ({
    filaments: filaments.map((x) => (u.fils[x.id] ? mexeEstoque(x, "stockG", sign * u.fils[x.id]) : x)),
    printers: printers.map((x) => (u.hours[x.id] ? { ...x, hoursUsed: Math.max(0, +(num(x.hoursUsed) + sign * u.hours[x.id]).toFixed(4)) } : x)),
  });
  const prodQty = (projectId) => { const e = data.products.find((x) => x.projectId === projectId); return e ? num(e.qty) : 0; };
  const reservedQty = (projectId, exceptQuoteId) => (data.quotes || [])
    .filter((q) => q.status === "Pendente" && (!q.validUntil || q.validUntil >= todayISO()) && q.id !== exceptQuoteId)
    .reduce((s, q) => s + (q.items || []).filter((it) => it.fromStock && it.projectId === projectId).reduce((a, it) => a + stockPart(it), 0), 0);
  const availableQty = (projectId, exceptQuoteId) => Math.max(0, prodQty(projectId) - reservedQty(projectId, exceptQuoteId));
  const prodHistory = (projectId, from, to) => {
    const evs = [];
    data.orders.filter((o) => o.projectId === projectId && isDone(o)).forEach((o) => {
      const cli = cliMap[o.clientId];
      if (o.dest === "estoque") evs.push({ id: o.id, date: o.date, ts: o.ts, kind: "in", delta: num(o.qty), label: "Produção para estoque", detail: "" });
      else if (o.fromStock) evs.push({ id: o.id, date: o.date, ts: o.ts, kind: "out", delta: -num(o.qty), label: "Venda do estoque", detail: `${cli ? cli.name : "venda avulsa"} · ${fmt(o.price)}${o.quoteCode ? ` · ${o.quoteCode}` : ""}` });
      else evs.push({ id: o.id, date: o.date, ts: o.ts, kind: "direct", delta: 0, label: "Venda direta (produção sob demanda)", detail: `${cli ? cli.name : "venda avulsa"} · ${fmt(o.price)}${o.quoteCode ? ` · ${o.quoteCode}` : ""}` });
    });
    (data.prodMoves || []).filter((m) => m.projectId === projectId).forEach((m) =>
      evs.push({ id: m.id, date: m.date, ts: m.ts, kind: num(m.delta) >= 0 ? "in" : "out", delta: num(m.delta), label: m.note || "Ajuste manual", detail: "" }));
    evs.sort((a, b) => ((a.ts || a.date || "") < (b.ts || b.date || "") ? -1 : 1));
    let saldo = 0;
    evs.forEach((e) => { saldo += e.delta; e.saldo = saldo; });
    return evs.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  };

  const isDone = (o) => ["Concluído", "Entregue"].includes(o.status);
  const isSale = (o) => o.dest !== "estoque" && o.dest !== "brinde" && o.dest !== "avulso";
  const salesOrders = data.orders.filter((o) => isDone(o) && isSale(o));
  const producedOrders = data.orders.filter((o) => isDone(o) && !o.fromStock);

  const monthRevenue = salesOrders.filter((o) => monthKey(o.date) === thisMonth).reduce((s, o) => s + num(o.price), 0);
  const monthCost = salesOrders.filter((o) => monthKey(o.date) === thisMonth).reduce((s, o) => s + num(o.cost), 0);
  const monthExpenses = data.expenses.filter((e) => monthKey(e.date) === thisMonth).reduce((s, e) => s + num(e.value), 0);
  const monthProfit = monthRevenue - monthCost - monthExpenses;
  const monthPrints = producedOrders.filter((o) => monthKey(o.date) === thisMonth).reduce((s, o) => s + num(o.qty), 0);
  const monthHours = producedOrders.filter((o) => monthKey(o.date) === thisMonth)
    .reduce((s, o) => s + num(projMap[o.projectId] ? projMap[o.projectId].hours : 0) * num(o.qty), 0);
  const stockTotal = data.filaments.reduce((s, f) => s + num(f.stockG), 0);
  const productsTotal = data.products.reduce((s, p) => s + num(p.qty), 0);

  const lowStock = data.filaments.filter((f) => isFilLow(f, data.settings)); /* v5.33: limite próprio de cada filamento (ou o geral) */
  const lowMaterials = data.materials.filter((m) => num(m.stock) <= num(m.minStock));
  const maintDue = data.printers.filter((p) => num(p.hoursUsed) - num(p.lastMaintH || 0) >= num(data.settings.maintEveryH));
  const lateOrders = data.orders.filter((o) => o.dueDate && o.dueDate < todayISO() && !isDone(o));

  const activeProjects = data.projects.filter((p) => p.active !== false);
  /* ---------- v4.39: cores disponiveis e kits ---------- */
  const projColors = (p) => (p && p.colorsOn ? (p.extraColors || []).filter((c) => c && c.name) : []);
  const projOwnColors = (p) => projFilaments(p).map((x) => filMap[x.filamentId]).filter(Boolean).map((fl) => fl.color);
  const kitMap = Object.fromEntries((data.kits || []).map((k) => [k.id, k]));
  const refPrice = (p) => (num(p.salePrice) > 0 ? num(p.salePrice) : num(p.cost) * (1 + num(data.settings.defaultMargin) / 100));
  const kitLines = (k) => ((k && k.items) || []).map((it) => ({ ...it, p: projMap[it.projectId] })).filter((x) => x.p && num(x.qty) > 0);
  const kitSum = (k) => kitLines(k).reduce((s, x) => s + num(x.qty) * refPrice(x.p), 0);
  const kitCost = (k) => kitLines(k).reduce((s, x) => s + num(x.qty) * num(x.p.cost), 0);
  const kitReady = (k) => kitLines(k).length > 0 && kitLines(k).every((x) => availableQty(x.p.id) >= num(x.qty));
  const kitHasColors = (k) => kitLines(k).some((x) => projColors(x.p).length > 0);
  const kitItemsText = (k) => kitLines(k).map((x) => `${fmtN(x.qty)}× ${x.p.name}`).join(" · ");
  /* item de catalogo (projeto ou kit) num formato unico */
  const catEntry = (id) => {
    const p = projMap[id];
    if (p) return { id, kit: false, name: p.name, image: p.image, gallery: p.gallery || [], niches: projNiches(p), desc: p.catalogDesc || "",
      price: num(p.salePrice) > 0 ? num(p.salePrice) : null, colors: projColors(p), colorsNote: "", items: "", savings: 0 };
    const k = kitMap[id];
    if (k) { const sum = kitSum(k); return { id, kit: true, name: k.name, image: k.image, gallery: k.gallery || [], niches: projNiches(k), desc: k.desc || "",
      price: num(k.price) > 0 ? num(k.price) : null, colors: [], colorsNote: kitHasColors(k) ? "Consultar cores disponíveis" : "", items: kitItemsText(k),
      savings: num(k.price) > 0 && sum > num(k.price) + 0.004 ? sum - num(k.price) : 0, ready: kitReady(k) }; }
    return null;
  };
  const projFilaments = (p) => [
    ...(p && p.filamentId ? [{ filamentId: p.filamentId, grams: num(p.grams) }] : []),
    ...(((p && p.moreFils) || []).filter((x) => x.filamentId).map((x) => ({ filamentId: x.filamentId, grams: num(x.grams) }))),
  ];
  const pendingOrdersList = data.orders.filter((o) => !isDone(o));
  /* v5.3: pedidos que nasceram juntos (mesmo orcamento ou pedido dividido) — a cobranca espera a producao do grupo inteiro */
  const groupKey = (o) => (o.quoteCode ? "q:" + o.quoteCode : o.groupId ? "g:" + o.groupId : "");
  const pendGroups = {};
  data.orders.forEach((o) => { const k = groupKey(o); if (k && !o.fromStock && !o.quick && !isDone(o)) (pendGroups[k] = pendGroups[k] || []).push(o); });
  const isHeld = (o) => !!(isDone(o) && !o.paid && !o.quick && groupKey(o) && pendGroups[groupKey(o)]);
  const heldFor = (o) => { const k = groupKey(o); return k && !o.fromStock && !isDone(o) ? data.orders.filter((x) => groupKey(x) === k && isHeld(x)) : []; };
  const heldSales = data.orders.filter((o) => isSale(o) && isHeld(o));
  const unpaidSales = data.orders.filter((o) => isDone(o) && isSale(o) && !o.paid && !isHeld(o));
  /* v5.9: forma de pagamento — order.pay = { m: "pix"|"dinheiro"|"cartao", n (parcelas), rate (taxa total %), days, at (dia do pagamento) } */
  const PAY_M = [["pix", "PIX"], ["dinheiro", "Dinheiro"], ["cartao", "💳 Cartão via link"]];
  const cardCfg = () => { const st = data.settings || {}; const rates = {}; for (let k = 1; k <= 12; k++) rates[k] = st["cardRate" + k]; return { name: st.cardName || "Mercado Pago", days: st.cardDays === "" || st.cardDays == null ? 7 : num(st.cardDays), sale: num(st.cardSaleFee), rates }; };
  const cardRateFor = (n) => { const c = cardCfg(); const r = c.rates[n]; return r === "" || r == null ? null : Math.round((c.sale + num(r)) * 100) / 100; };
  const newPay = (m, n) => { if (m !== "cartao") return { m }; const r = cardRateFor(n || 1); return { m, n: n || 1, rate: r == null ? "" : r, days: cardCfg().days }; };
  const payFinal = (pay, paid, at) => {
    if (!pay || !pay.m) return undefined;
    if (pay.m !== "cartao") return { m: pay.m, ...(paid ? { at: pay.at || at } : {}) };
    return { m: "cartao", n: num(pay.n) || 1, rate: pay.rate === "" ? "" : num(pay.rate), days: pay.days == null || pay.days === "" ? cardCfg().days : num(pay.days), ...(paid ? { at: pay.at || at } : {}) };
  };
  const isCard = (o) => !!(o && o.pay && o.pay.m === "cartao");
  const cardFee = (o) => (isCard(o) && o.paid ? Math.round(num(o.price) * num(o.pay.rate)) / 100 : 0);
  const cardNet = (o) => num(o.price) - cardFee(o);
  const cardDue = (o) => addDays((o.pay && o.pay.at) || o.date || todayISO(), o.pay && o.pay.days != null && o.pay.days !== "" ? num(o.pay.days) : cardCfg().days);
  const cardWaiting = (o) => isCard(o) && !!o.paid && cardDue(o) > todayISO();
  const payLabel = (pay) => (!pay || !pay.m ? "" : pay.m === "cartao" ? `cartão ${num(pay.n) || 1}x` : pay.m === "pix" ? "PIX" : "dinheiro");
  const cardWaitList = data.orders.filter((o) => isSale(o) && cardWaiting(o)).sort((a, b) => (cardDue(a) < cardDue(b) ? -1 : 1));
  const cardWaitTotal = cardWaitList.reduce((s, o) => s + cardNet(o), 0);
  /* caixinha da forma de pagamento (função, não componente — usada em várias janelas) */
  const payBox = (pay, setPay, price, at) => {
    const pp = pay || {};
    const c = cardCfg();
    const card = pp.m === "cartao";
    const n = num(pp.n) || 1;
    const rate = pp.rate === "" || pp.rate == null ? null : num(pp.rate);
    const fee = card && rate != null ? Math.round(num(price) * rate) / 100 : 0;
    const days = pp.days == null || pp.days === "" ? c.days : num(pp.days);
    const due = addDays(pp.at || at || todayISO(), days);
    const def = cardRateFor(n);
    const split = card && rate != null && def != null && Math.abs(def - rate) < 0.001 && c.sale > 0;
    const feeSale = split ? Math.round(num(price) * c.sale) / 100 : 0;
    return (
      <div className="pay-box">
        <L>Forma de pagamento</L>
        <div className="pay-ms">{PAY_M.map(([k, lb]) => <button type="button" key={k} data-m={k} className={"pay-m" + (pp.m === k ? " on" : "")} onClick={() => setPay(pp.m === k ? null : newPay(k, n))}>{lb}</button>)}</div>
        {card && <React.Fragment>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 12, marginTop: 10 }}>
            <div><L>Parcelas</L><Sel className="pay-n" value={n} onChange={(e) => { const nn = +e.target.value; const r = cardRateFor(nn); setPay({ ...pp, n: nn, rate: r == null ? "" : r }); }}>
              {Array.from({ length: 12 }).map((_, i) => { const r = cardRateFor(i + 1); return <option key={i} value={i + 1}>{`${i + 1}x${r == null ? "" : " · " + fmtN(r, 2) + "%"}`}</option>; })}
            </Sel></div>
            <div><L>Taxa total (%)</L><In className="pay-rate" type="number" step="0.01" value={pp.rate == null ? "" : pp.rate} placeholder="digite" onChange={(e) => setPay({ ...pp, rate: e.target.value === "" ? "" : e.target.value })} /></div>
          </div>
          <div className="pay-hint">{c.name}{def != null && c.sale > 0 ? ` · ${fmtN(c.sale, 2)}% da venda + ${fmtN(def - c.sale, 2)}% do ${n}x` : ""} · a taxa é sua: o cliente paga o preço normal.</div>
          {rate == null && <div className="pay-warn">Sem taxa cadastrada para {n}x — digite a taxa aqui ou cadastre em Configurações → Pagamentos.</div>}
          {num(price) > 0 && <div className="pay-sum">
            Cliente paga <b>{n}x de {fmt(num(price) / n)} = {fmt(num(price))}</b><br />
            {split ? <React.Fragment>Taxa da venda ({fmtN(c.sale, 2)}%): <span className="fee">− {fmt(feeSale)}</span><br />Parcelamento {n}x ({fmtN(rate - c.sale, 2)}%): <span className="fee">− {fmt(fee - feeSale)}</span><br /></React.Fragment>
              : <React.Fragment>Taxa ({fmtN(rate || 0, 2)}%): <span className="fee">− {fmt(fee)}</span><br /></React.Fragment>}
            Você recebe <b className="pay-net">{fmt(num(price) - fee)}</b> em <b>{fmtDate(due).slice(0, 5)}</b> <span style={{ color: "var(--t4)" }}>({days} dias)</span>
          </div>}
        </React.Fragment>}
      </div>
    );
  };
  const backlogHours = pendingOrdersList.filter((o) => !o.fromStock)
    .reduce((s, o) => s + (projMap[o.projectId] ? projWallHours(projMap[o.projectId], o.partPrinters) : 0) * num(o.qty), 0);
  const monthFixedTotal = (data.fixedCosts || []).reduce((s, c) => s + num(c.value), 0);
  const RP_STOCK_CATS = ["Filamento", "Material", "Embalagem"];
  const monthsIn = (a, b) => { let m = 0, g = 0; const d = new Date(a + "T12:00:00"), e = new Date(b + "T12:00:00"); while (d <= e && g < 40000) { m += 1 / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(d.getDate() + 1); g++; } return m; };
  const dataStart = () => [...data.orders.map((o) => o.date), ...data.expenses.map((e) => e.date), ...data.printers.map((p) => p.date)].filter(Boolean).sort()[0] || todayISO();
  const clampRange = (a, b) => [a < "1900" ? dataStart() : a, b > "9000" ? todayISO() : b];
  const addMonthsISO = (iso, m) => { const d = new Date(iso + "T12:00:00"); const dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + m); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.toISOString().slice(0, 10); };
  /* v5.28: desgaste dos equipamentos. Cada um vale 1/36 do preço por mês, contado só a partir da data
     da compra e por no máximo 36 meses (antes: todos os equipamentos em qualquer período, para sempre). */
  const equipList = () => data.expenses.filter((e) => (e.category || e.cat) === "Equipamento");
  const equipFimVida = (e) => addDays(addMonthsISO(e.date, 36), -1);
  const desgasteEntre = (a, b) => (a <= b ? equipList().reduce((s, e) => {
    const ini = e.date && e.date > a ? e.date : a;
    const fim = e.date && equipFimVida(e) < b ? equipFimVida(e) : b;
    return ini <= fim ? s + (num(e.value) / 36) * monthsIn(ini, fim) : s;
  }, 0) : 0);
  /* quanto os equipamentos ainda valem numa data (preço menos o desgaste até ali) */
  const equipValorEm = (d) => equipList().reduce((s, e) => {
    if (!e.date) return s + num(e.value);
    if (e.date > d) return s;
    const fim = equipFimVida(e) < d ? equipFimVida(e) : d;
    return s + Math.max(0, num(e.value) - (num(e.value) / 36) * monthsIn(e.date, fim));
  }, 0);
  const realProfit = (a0, b0) => {
    const [a, b] = clampRange(a0, b0);
    const inR = (d) => d && d >= a && d <= b;
    const isEq = (e) => (e.category || e.cat) === "Equipamento";
    const sales = salesOrders.filter((o) => inR(o.date));
    const rev = sales.reduce((s, o) => s + num(o.price), 0);
    const cpv = sales.reduce((s, o) => s + num(o.cost), 0);
    const op = data.expenses.filter((e) => inR(e.date) && !isEq(e) && !RP_STOCK_CATS.includes(e.category || e.cat)).reduce((s, e) => s + num(e.value), 0);
    const months = a <= b ? monthsIn(a, b) : 0;
    const fixed = monthFixedTotal * months;
    const desg = desgasteEntre(a, b);
    const card = sales.reduce((s, o) => s + cardFee(o), 0);
    return { rev, cpv, op, fixed, desg, card, profit: rev - cpv - op - fixed - desg - card, months };
  };
  const openQuotes = (data.quotes || []).filter((q) => q.status === "Pendente");

  const last6 = useMemo(() => {
    const out = [];
    const d = new Date();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const k = dt.toISOString().slice(0, 7);
      const label = dt.toLocaleDateString("pt-BR", { month: "short" });
      const rev = salesOrders.filter((o) => monthKey(o.date) === k).reduce((s, o) => s + num(o.price), 0);
      const cost = salesOrders.filter((o) => monthKey(o.date) === k).reduce((s, o) => s + num(o.cost), 0);
      const last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
      const rp = realProfit(k + "-01", `${k}-${String(last).padStart(2, "0")}`);
      out.push({ mes: label, Faturamento: +rev.toFixed(2), Gastos: +(rp.rev - rp.profit).toFixed(2), Lucro: +rp.profit.toFixed(2) });
    }
    return out;
  }, [data]);

  const revenueByNiche = useMemo(() => {
    const m = {};
    salesOrders.forEach((o) => {
      const p = projMap[o.projectId];
      const n = (p && p.niche) || "Sem nicho";
      m[n] = (m[n] || 0) + num(o.price);
    });
    return Object.entries(m).map(([name, value]) => ({ name, value: +value.toFixed(2) })).filter((x) => x.value > 0);
  }, [data]);

  /* ---------- mutations ---------- */
  const saveItem = (key, item) => {
    setData((d) => {
      const list = d[key];
      const i = list.findIndex((x) => x.id === item.id);
      const next = i >= 0 ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
      return { ...d, [key]: next };
    });
  };
  const ENTITY_LABEL = { projects: "Projeto", filaments: "Filamento", materials: "Material", printers: "Impressora", clients: "Cliente", quotes: "Orçamento", kits: "Kit", fixedCosts: "Custo fixo", products: "Produto", recipes: "Receita", orders: "Pedido", expenses: "Investimento", cashflow: "Lançamento", prodMoves: "Movimentação" };
  /* v5.12: permissões por pessoa (Configurações > Usuários e acesso). O administrador sempre vê tudo;
     quem não tem permissão salva também vê tudo (como era antes). */
  const myEmail = session && session.user && session.user.email ? String(session.user.email).toLowerCase() : "";
  const isOwner = !sb || !session || offlineMode || !profile || !!profile.is_admin;
  const perm = isOwner ? null : ((data.settings.perms || {})[myEmail] || null);
  const canTab = (id) => !perm || id === "dash" || (perm.tabs || []).includes(id);
  const canMoney = !perm || perm.money !== false;
  const canDel = !perm || perm.del !== false;
  useEffect(() => { if (!canTab(tab)) setTab("dash"); }, [tab, perm]);
  /* v5.44: ligação com o site (peças publicadas e o que os clientes enviam) */
  const site = useSite({ ligado: !!(sb && session && cloudId && !offlineMode && profile && (profile.approved || profile.is_admin)), podeVer: canTab("site"), notify });
  siteRef.current = site;
  const delItem = (key, id) => {
    if (!canDel) { notify("Sua conta não tem permissão para excluir. Peça ao administrador."); return; }
    const snap = data;
    setData((d) => ({ ...d, [key]: d[key].filter((x) => x.id !== id) }));
    notify(`${ENTITY_LABEL[key] || "Item"} excluído`, snap);
  };

  const addNiche = (name) => {
    const n = (name || "").trim();
    if (!n) return;
    setData((d) => d.settings.niches.includes(n) ? d : { ...d, settings: { ...d.settings, niches: [...d.settings.niches, n] } });
  };

  const materialMovement = (materialId, type, qty, note) => {
    setData((d) => ({
      ...d,
      materials: d.materials.map((m) => m.id === materialId ? {
        ...m,
        ...(type === "entrada" ? entradaEstoque(m, "stock", qty) : mexeEstoque(m, "stock", num(qty))),
        movements: [{ id: uid(), date: todayISO(), type, qty: num(qty), note: note || "" }, ...(m.movements || [])],
      } : m),
    }));
  };

  const changeProductStock = (list, projectId, delta) => {
    const ex = list.find((x) => x.projectId === projectId);
    if (ex) return list.map((x) => x.projectId === projectId ? { ...x, qty: Math.max(0, num(x.qty) + delta) } : x);
    return delta > 0 ? [...list, { id: uid(), projectId, qty: delta }] : list;
  };

  /* v4.41: baixa de filamento / horas / materiais para N pecas (sign = -1 devolve).
     printerId: impressora escolhida no registro da impressao (peca unica); em partes vale a de cada parte. */
  const consumeIn = (d, p, order, pieces, printerId, sign = 1, note) => {
    const q = num(pieces);
    const out = { filaments: d.filaments, printers: d.printers, materials: d.materials, grams: 0, hours: 0 };
    if (!p || !(q > 0)) return out;
    const filsUsed = orderFilaments(p, order);
    out.grams = filsUsed.reduce((s, x) => s + num(x.grams), 0) * q;
    if (filsUsed.length) out.filaments = d.filaments.map((f) => {
      const per = filsUsed.filter((x) => x.filamentId === f.id).reduce((s, x) => s + num(x.grams), 0);
      return per > 0 ? mexeEstoque(f, "stockG", sign * per * q) : f;
    });
    const prH = (isPartsProj(p) || !printerId ? orderPrinterHours(p, order) : [{ printerId, hours: num(p.hours) }]).filter((x) => x.printerId && x.hours > 0);
    out.hours = prH.reduce((s, x) => s + x.hours, 0) * q;
    if (prH.length) out.printers = d.printers.map((pr) => {
      const h = prH.filter((x) => x.printerId === pr.id).reduce((s, x) => s + x.hours, 0) * q;
      return h > 0 ? { ...pr, hoursUsed: Math.max(0, +(num(pr.hoursUsed) + sign * h).toFixed(4)) } : pr;
    });
    if (p.extras && p.extras.length) out.materials = d.materials.map((m) => {
      const ex = p.extras.find((e) => e.materialId === m.id);
      if (!ex) return m;
      const mq = num(ex.qty) * q;
      return { ...mexeEstoque(m, "stock", sign * mq),
        movements: [{ id: uid(), date: todayISO(), type: sign > 0 ? "saida" : "entrada", qty: mq, note: note || (sign > 0 ? `Produção: ${p.name}` : `Estorno de produção: ${p.name}`) }, ...(m.movements || [])] };
    });
    return out;
  };
  /* ---------- v4.44: impressao por parte ---------- */
  /* registros antigos sem parte (peca inteira) contam para todas as partes */
  const partPrinted = (o, pid) => ((o && o.prints) || []).filter((x) => !x.partId || x.partId === pid).reduce((s, x) => s + num(x.qty), 0);
  const piecesPrinted = (o, p) => (p && isPartsProj(p) ? Math.min(...p.parts.map((pt) => partPrinted(o, pt.id))) : ((o && o.prints) || []).reduce((s, x) => s + num(x.qty), 0));
  /* filamentos de uma parte, ja com a cor escolhida no pedido (troca de filamento) */
  const partFils = (p, order, part) => {
    const map = {};
    projSlots(p).forEach((s) => { map[s.filamentId] = ((order && order.filChoices) || {})[s.key] || s.filamentId; });
    return (part.fils || []).filter((x) => x.filamentId && num(x.grams) > 0).map((x) => ({ filamentId: map[x.filamentId] || x.filamentId, grams: num(x.grams) }));
  };
  const partPrinterOf = (order, part) => ((order && order.partPrinters) || {})[part.id] || part.printerId || "";
  /* v4.67: o que esta imprimindo AGORA em cada impressora (marcado em "Comecei a imprimir") */
  const fmtDur = (m) => { m = Math.max(0, Math.round(m)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`; };
  const printingJob = (prId) => {
    for (const o of data.orders) {
      if (isDone(o)) continue;
      for (const x of o.printing || []) {
        if (x.printerId !== prId) continue;
        if (o.quick) {
          const qp = x.partId ? (o.quickParts || [])[num(String(x.partId).slice(1))] : null;
          const hours = qp ? num(qp.hours) : num(o.quickHours);
          /* v5.7: parte da avulsa mostra so as cores dela (avulsas antigas sem cor por parte: todas) */
          const fls = (qp && (qp.fils || []).length ? qp.fils : (o.quickFils || [])).map((y) => filMap[y.filamentId]).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
          const uniq = fls.filter((fl, k) => fls.findIndex((z) => z.id === fl.id) === k);
          const mins = Math.max(0, (Date.now() - new Date(x.at).getTime()) / 60000);
          const pct = hours > 0 ? Math.min(1, mins / (hours * 60)) : 0;
          return { o, p: { name: o.projectName }, pt: qp ? { name: qp.name } : null, x, qty: num(o.qty) || 1, hours, fils: uniq, colors: uniq.map((fl) => fl.colorHex).filter(Boolean), mins, pct, left: hours * 60 - mins, shape: isoShapeOf({ name: o.projectName, niches: [] }), quick: true };
        }
        const p = projMap[o.projectId]; if (!p) continue;
        const pt = x.partId ? (p.parts || []).find((y) => y.id === x.partId) : null;
        if (x.partId && !pt) continue;
        const qty = Math.max(1, Math.round(num(x.qty)) || 1);
        const hours = (pt ? num(pt.hours) : isPartsProj(p) ? partsHours(p.parts) : num(p.hours)) * qty;
        const fls = (pt ? partFils(p, o, pt).map((y) => filMap[y.filamentId]) : itemColors(p, o.filChoices).map((c) => c.fil)).filter(Boolean);
        const uniq = fls.filter((fl, k) => fls.findIndex((z) => z.id === fl.id) === k);
        const mins = Math.max(0, (Date.now() - new Date(x.at).getTime()) / 60000);
        const pct = hours > 0 ? Math.min(1, mins / (hours * 60)) : 0;
        return { o, p, pt, x, qty, hours, fils: uniq, colors: uniq.map((fl) => fl.colorHex).filter(Boolean), mins, pct, left: hours * 60 - mins, shape: isoShapeOf(p) };
      }
    }
    return null;
  };
  const finishQuick = (order, prId, cancel) => {
    logAs(`${cancel ? "Cancelou" : "Terminou"} impressão avulsa: ${order.projectName || "—"}`);
    if (order.quickQ) {
      if (cancel) {
        setData((d) => { const cur = d.orders.find((x) => x.id === order.id) || order; return applyOrderStatus(d, { ...cur, note: [cur.note, "impressão cancelada no meio (material contado como perda)"].filter(Boolean).join(" · ") }, "Concluído"); });
        setModal(null); notify("Impressão cancelada — o que faltava baixar foi contado como perda"); return;
      }
      const rows = (order.printing || []).filter((x) => !prId || x.printerId === prId).map((x) => ({ k: x.partId || "", qty: Math.max(0, num(order.qty) - qDone(order, x.partId || "")), printerId: x.printerId })).filter((r) => r.qty > 0);
      if (rows.length) registerQuick(order, { date: todayISO(), rows }, true);
      else setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === order.id ? { ...o, printing: (o.printing || []).filter((x) => x.printerId !== prId) } : o)) }));
      setModal(null);
      return;
    }
    setData((d) => ({ ...d, orders: d.orders.map((o) => {
      if (o.id !== order.id) return o;
      const keep = (o.printing || []).filter((x) => x.printerId !== prId);
      return { ...o, printing: keep, ...(keep.length ? {} : { status: "Entregue" }), ...(cancel ? { note: [o.note, "impressão cancelada no meio (material contado como perda)"].filter(Boolean).join(" · ") } : {}) };
    }) }));
    setModal(null);
    notify(cancel ? "Impressão cancelada — o material fica como perda" : "Impressão avulsa concluída");
  };
  const registerQuick = (order, { date, rows }, quiet) => {
    rows = rows.filter((r) => num(r.qty) > 0);
    if (!rows.length) return;
    const willDone = qKeys(order).every((k) => qDone(order, k) + rows.filter((r) => r.k === k).reduce((a, r) => a + num(r.qty), 0) >= num(order.qty));
    logAs(`Registrou impressão avulsa: ${order.projectName} — ${rows.map((r) => `${r.k ? qName(order, r.k) + " " : ""}${fmtN(r.qty)}×`).join(", ")}`);
    setData((d) => {
      const cur = d.orders.find((x) => x.id === order.id); if (!cur) return d;
      let o = { ...cur, qdone: { ...(cur.qdone || {}) }, qprints: [...(cur.qprints || [])] };
      rows.forEach((r) => { if (r.printerId && r.printerId !== qPrinter(o, r.k)) { if (r.k) o.quickParts = o.quickParts.map((pt, i) => ("q" + i === r.k ? { ...pt, printerId: r.printerId } : pt)); else o.printerId = r.printerId; } });
      let filaments = d.filaments, printers = d.printers;
      rows.forEach((r) => {
        const u = qUse(o, r.k, num(r.qty)); const ap = applyUse(filaments, printers, u, 1);
        filaments = ap.filaments; printers = ap.printers;
        o.qdone[r.k] = qDone(o, r.k) + num(r.qty);
        o.qprints.push({ id: uid(), date: date || todayISO(), k: r.k, qty: num(r.qty), printerId: qPrinter(o, r.k), use: u });
      });
      o.printing = (o.printing || []).filter((x) => !rows.some((r) => (x.partId || "") === r.k));
      if (["Orçamento", "Aprovado"].includes(o.status)) o.status = "Em produção";
      let nd = { ...d, filaments, printers, orders: d.orders.map((x) => (x.id === o.id ? o : x)) };
      if (qComplete(o)) nd = applyOrderStatus(nd, o, "Concluído");
      return nd;
    });
    if (!quiet || willDone) notify(willDone ? `Impressão avulsa concluída: ${order.projectName}` : "Impressão registrada — material baixado do estoque");
  };
  const removeQPrint = (order, id) => {
    const pr = (order.qprints || []).find((x) => x.id === id); if (!pr || order.processed) return;
    logAs(`Apagou registro da impressão avulsa: ${order.projectName}`);
    setData((d) => {
      const cur = d.orders.find((x) => x.id === order.id); if (!cur) return d;
      const ap = applyUse(d.filaments, d.printers, pr.use || { fils: {}, hours: {} }, -1);
      return { ...d, filaments: ap.filaments, printers: ap.printers, orders: d.orders.map((x) => (x.id === cur.id ? { ...cur, qdone: { ...(cur.qdone || {}), [pr.k]: Math.max(0, qDone(cur, pr.k) - num(pr.qty)) }, qprints: (cur.qprints || []).filter((y) => y.id !== id) } : x)) };
    });
  };
  const startQuickPart = (order, k, printerId) => {
    if (!printerId) { notify("Escolha a impressora."); return; }
    const at = new Date().toISOString();
    logAs(`Começou a imprimir: ${k ? qName(order, k) + " de " : ""}${order.projectName} (avulsa)`);
    setData((d) => ({ ...d, orders: d.orders.map((o) => {
      if (o.id === order.id) {
        const keep = (o.printing || []).filter((x) => x.printerId !== printerId && (x.partId || "") !== k);
        let n = { ...o, printing: [...keep, { partId: k, printerId, qty: num(o.qty) || 1, at }], ...(["Orçamento", "Aprovado"].includes(o.status) ? { status: "Em produção" } : {}) };
        if (printerId !== qPrinter(o, k)) { if (k) n.quickParts = o.quickParts.map((pt, i) => ("q" + i === k ? { ...pt, printerId } : pt)); else n.printerId = printerId; }
        return n;
      }
      const keep = (o.printing || []).filter((x) => x.printerId !== printerId);
      return keep.length !== (o.printing || []).length ? { ...o, printing: keep, ...(o.quick && !o.quickQ && !keep.length ? { status: "Entregue" } : {}) } : o;
    }) }));
  };
  const stopQuickPart = (order, k) => setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === order.id ? { ...o, printing: (o.printing || []).filter((x) => (x.partId || "") !== k) } : o)) }));
  const isPrintingNow = (o, partId) => (o.printing || []).find((x) => (x.partId || "") === (partId || ""));
  const startPrinting = (order, { partId, printerId, qty }) => {
    const p = projMap[order.projectId]; if (!p || !printerId) return;
    const pt = partId ? (p.parts || []).find((y) => y.id === partId) : null;
    const pr = data.printers.find((x) => x.id === printerId);
    logAs(`Começou a imprimir: ${pt ? (pt.name || "parte") + " de " : ""}${p.name}${num(qty) > 1 ? ` (${fmtN(qty)}×)` : ""} na ${pr ? pr.name : "impressora"}`);
    const at = new Date().toISOString();
    setData((d) => ({ ...d, orders: d.orders.map((o) => {
      const keep = (o.printing || []).filter((x) => x.printerId !== printerId && !(o.id === order.id && (x.partId || "") === (partId || "")));
      if (o.id === order.id) return { ...o, printing: [...keep, { partId: partId || "", printerId, qty: Math.max(1, Math.round(num(qty)) || 1), at }], ...(["Orçamento", "Aprovado"].includes(o.status) ? { status: "Em produção" } : {}) };
      return (o.printing || []).length !== keep.length ? { ...o, printing: keep, ...(o.quick && !o.quickQ && !keep.length ? { status: "Entregue" } : {}) } : o;
    }) }));
    notify(`Comando avisado: ${pt ? pt.name || "parte" : p.name} imprimindo na ${pr ? pr.name : "impressora"}`);
  };
  const stopPrinting = (order, partId) => {
    const p = projMap[order.projectId];
    const pt = partId && p ? (p.parts || []).find((y) => y.id === partId) : null;
    logAs(`Parou de imprimir: ${pt ? (pt.name || "parte") + " de " : ""}${p ? p.name : projName(order)}`);
    setData((d) => ({ ...d, orders: d.orders.map((o) => o.id === order.id ? { ...o, printing: (o.printing || []).filter((x) => (x.partId || "") !== (partId || "")) } : o) }));
  };
  const consumePartIn = (d, p, order, part, pieces, printerId, sign = 1) => {
    const q = num(pieces);
    const out = { filaments: d.filaments, printers: d.printers, grams: 0, hours: 0 };
    if (!(q > 0)) return out;
    const fs = partFils(p, order, part);
    out.grams = fs.reduce((s, x) => s + x.grams, 0) * q;
    out.filaments = d.filaments.map((f) => { const per = fs.filter((x) => x.filamentId === f.id).reduce((s, x) => s + x.grams, 0); return per > 0 ? mexeEstoque(f, "stockG", sign * per * q) : f; });
    const pid = printerId || partPrinterOf(order, part);
    out.hours = num(part.hours) * q;
    if (pid && out.hours > 0) out.printers = d.printers.map((pr) => (pr.id === pid ? { ...pr, hoursUsed: Math.max(0, +(num(pr.hoursUsed) + sign * out.hours).toFixed(4)) } : pr));
    return out;
  };
  const consumeExtrasIn = (d, p, pieces, sign = 1) => {
    const q = num(pieces);
    if (!(q > 0) || !p.extras || !p.extras.length) return d.materials;
    return d.materials.map((m) => {
      const ex = p.extras.find((e) => e.materialId === m.id);
      if (!ex) return m;
      const mq = num(ex.qty) * q;
      return { ...mexeEstoque(m, "stock", sign * mq), movements: [{ id: uid(), date: todayISO(), type: sign > 0 ? "saida" : "entrada", qty: mq, note: `${sign > 0 ? "Produção" : "Estorno de produção"}: ${p.name}` }, ...(m.movements || [])] };
    });
  };
  /* pedido em partes que ja teve parte registrada: inicia o controle por parte */
  const ensurePartDone = (o, p) => {
    if (o.partDone) return o;
    const legacy = num(o.consumedQty);
    return { ...o, partDone: Object.fromEntries(p.parts.map((pt) => [pt.id, legacy])), extrasQty: legacy };
  };
  const setOrderStatus = (order, status) => setData((d) => applyOrderStatus(d, order, status));
  const applyOrderStatus = (d, order, status) => {
    {
      let filaments = d.filaments, printers = d.printers, materials = d.materials, products = d.products;
      let cashflow = d.cashflow || [];
      let o = { ...order, status };
      const done = ["Concluído", "Entregue"].includes(status);
      if (done && !order.processed) {
        o.ts = o.ts || nowStamp();
        const p = d.projects.find((x) => x.id === order.projectId);
        if (p) {
          /* pecas que ainda nao tiveram baixa (as impressoes registradas ja baixaram as delas) */
          const rest = Math.max(0, num(order.qty) - num(order.consumedQty));
          const prHours = orderPrinterHours(p, order).filter((x) => x.printerId && x.hours > 0);
          let gramsUsed = 0, hoursUsed = 0;
          if (!order.fromStock && isPartsProj(p) && order.partDone) {
            /* em partes: baixa so o que falta de cada parte + materiais das pecas que faltam */
            let dd = { ...d };
            const pd = { ...order.partDone };
            p.parts.forEach((pt) => {
              const r = Math.max(0, num(order.qty) - num(pd[pt.id]));
              if (r > 0) { const c = consumePartIn(dd, p, order, pt, r, null, 1); dd = { ...dd, filaments: c.filaments, printers: c.printers }; gramsUsed += c.grams; hoursUsed += c.hours; pd[pt.id] = num(pd[pt.id]) + r; }
            });
            const rx = Math.max(0, num(order.qty) - num(order.extrasQty));
            materials = consumeExtrasIn(dd, p, rx, 1);
            filaments = dd.filaments; printers = dd.printers;
            o.partDone = pd; o.extrasQty = num(order.extrasQty) + rx; o.consumedQty = Math.max(num(order.consumedQty), num(order.qty));
          } else if (!order.fromStock && rest > 0) {
            const c = consumeIn(d, p, order, rest, null, 1);
            filaments = c.filaments; printers = c.printers; materials = c.materials;
            gramsUsed = c.grams; hoursUsed = c.hours;
            o.consumedQty = num(order.consumedQty) + rest;
          }
          if (order.dest === "estoque") {
            products = changeProductStock(d.products, order.projectId, num(order.qty));
            notify(`Produção concluída: -${fmtN(gramsUsed)}g de filamento · +${fmtN(order.qty)} un de "${p.name}" no estoque de produtos`);
          } else if (order.dest === "brinde" && !order.fromStock) {
            // Brinde/Teste apenas consome material e coloca a peca no estoque.
            // Nada vai para o financeiro: se a peca for vendida depois, a venda
            // (com receita e custo) e registrada na saida do estoque.
            products = changeProductStock(d.products, order.projectId, num(order.qty));
            notify(`Brinde/Teste registrado: -${fmtN(gramsUsed)}g de filamento · +${fmtN(order.qty)} un no estoque de produtos`);
          } else if (!order.fromStock) {
            notify(`Baixa automática: -${fmtN(gramsUsed)}g de filamento${(p.extras && p.extras.length) ? " · materiais extras" : ""}${hoursUsed > 0 ? ` · +${fmtN(hoursUsed, 1)}h ${prHours.length > 1 ? "nas impressoras" : "na impressora"}` : ""}`);
          }
          o.processed = true;
        }
        /* v5.4: avulsa que foi para a producao — material, horas e extras baixam so ao concluir */
        if (order.quickQ) {
          const u = applyUse(filaments, printers, qRemain(order), 1);
          filaments = u.filaments; printers = u.printers;
          materials = materials.map((m) => { const ex = (order.quickExtras || []).find((e) => e.materialId === m.id); if (!ex || !(num(ex.qty) > 0)) return m; return { ...mexeEstoque(m, "stock", num(ex.qty)), movements: [{ id: uid(), date: todayISO(), type: "saida", qty: num(ex.qty), note: `Impressão avulsa: ${order.projectName || ""}` }, ...(m.movements || [])] }; });
          o.printing = [];
          o.processed = true;
        }
        /* v5.2: falhas lancadas — saem do estoque de filamento e entram no custo do pedido */
        const fl = (order.fails || []).filter((x) => !x.applied && num(x.grams) > 0);
        if (fl.length) {
          filaments = filaments.map((f) => { const g = fl.filter((x) => x.filamentId === f.id).reduce((s, x) => s + num(x.grams), 0); return g > 0 ? mexeEstoque(f, "stockG", g) : f; });
          o.fails = (order.fails || []).map((x) => (fl.includes(x) ? { ...x, applied: true } : x));
          o.cost = (num(o.cost) + fl.reduce((s, x) => s + num(x.cost), 0)).toFixed(2);
          o.processed = true;
        }
      }
      return { ...d, filaments, printers, materials, products, cashflow, orders: d.orders.map((x) => (x.id === order.id ? o : x)) };
    }
  };
  /* v4.41: registrar impressao parcial. extraDest: "estoque" | "brinde" para pecas alem do pedido.
     finishShort: concluir com o que foi impresso (menos que o pedido). */
  const registerPrint = (order, { qty, printerId, date, extraDest, finishShort, parts: partRegs }) => {
    const p = projMap[order.projectId];
    if (!p) return;
    let msg = "";
    const regs = isPartsProj(p) && partRegs ? partRegs.filter((r) => num(r.qty) > 0 && p.parts.some((pt) => pt.id === r.partId)) : null;
    if (regs) {
      const c0 = data.orders.find((x) => x.id === order.id) || order;
      const tot0 = num(c0.qty), before = piecesPrinted(c0, p);
      const sim = { ...c0, prints: [...(c0.prints || []), ...regs.map((r) => ({ partId: r.partId, qty: r.qty }))] };
      const after = piecesPrinted(sim, p);
      const names = regs.map((r) => `${fmtN(r.qty)}× ${(p.parts.find((pt) => pt.id === r.partId) || {}).name || "parte"}`).join(" + ");
      logAs(`Registrou impressão (parte): ${names} de ${p.name} × ${fmtN(tot0)}${after >= tot0 ? " — produção completa" : ` (${fmtN(after)}/${fmtN(tot0)} peças prontas)`}${after > before && after < tot0 ? "" : ""}`);
    } else {
      const c0 = data.orders.find((x) => x.id === order.id) || order;
      const pr0 = printedOf(c0), tot0 = num(c0.qty), qq = Math.max(0, Math.round(num(qty)));
      const nm = `${p.name} × ${fmtN(tot0)}`;
      logAs(finishShort ? `Concluiu com ${fmtN(pr0)} de ${fmtN(tot0)}: ${p.name}`
        : pr0 + qq >= tot0 ? `Registrou impressão: ${fmtN(qq)} de ${nm} — produção completa${pr0 + qq > tot0 ? ` (${fmtN(pr0 + qq - tot0)} a mais ${extraDest === "brinde" ? "de brinde" : "para o estoque"})` : ""}`
        : `Registrou impressão: ${fmtN(qq)} de ${nm} (${fmtN(pr0 + qq)}/${fmtN(tot0)})`);
    }
    setData((d) => {
      const cur = d.orders.find((x) => x.id === order.id) || order;
      const q = regs ? 0 : Math.max(0, Math.round(num(qty)));
      let dd = d;
      let o = { ...cur };
      if (o.printing && o.printing.length) o.printing = regs ? o.printing.filter((x) => !regs.some((r) => r.partId === x.partId)) : q > 0 || finishShort ? [] : o.printing;
      if (regs && regs.length) {
        o = ensurePartDone(o, p);
        const pd = { ...o.partDone }; let g = 0, h = 0;
        regs.forEach((r) => {
          const pt = p.parts.find((x) => x.id === r.partId);
          const rq = Math.max(0, Math.round(num(r.qty)));
          const pid = r.printerId || partPrinterOf(o, pt);
          const c = consumePartIn(dd, p, o, pt, rq, pid, 1);
          dd = { ...dd, filaments: c.filaments, printers: c.printers }; g += c.grams; h += c.hours;
          o.prints = [...(o.prints || []), { id: uid(), date: date || todayISO(), qty: rq, printerId: pid, partId: pt.id }];
          pd[pt.id] = num(pd[pt.id]) + rq;
        });
        o.partDone = pd;
        const pieces = piecesPrinted(o, p);
        if (pieces > num(o.extrasQty)) { dd = { ...dd, materials: consumeExtrasIn(dd, p, pieces - num(o.extrasQty), 1) }; o.extrasQty = pieces; }
        o.consumedQty = Math.max(num(o.consumedQty), Math.min(pieces, num(o.qty)));
        if (["Orçamento", "Aprovado"].includes(o.status)) o.status = "Em produção";
        msg = `Parte registrada · −${fmtN(g)}g de filamento${h > 0 ? ` · +${fmtN(h, 1)}h` : ""} · ${fmtN(pieces)} de ${fmtN(o.qty)} peça(s) pronta(s)`;
      }
      if (q > 0) {
        const c = consumeIn(dd, p, o, q, printerId, 1);
        dd = { ...dd, filaments: c.filaments, printers: c.printers, materials: c.materials };
        o.prints = [...(o.prints || []), { id: uid(), date: date || todayISO(), qty: q, printerId: isPartsProj(p) ? "" : (printerId || "") }];
        o.consumedQty = num(o.consumedQty) + q;
        if (!o.printerId && printerId && !isPartsProj(p)) o.printerId = printerId;
        if (["Orçamento", "Aprovado"].includes(o.status)) o.status = "Em produção";
        msg = `+${fmtN(q)} impressa(s) · −${fmtN(c.grams)}g de filamento${c.hours > 0 ? ` · +${fmtN(c.hours, 1)}h` : ""}`;
      }
      const printed = piecesPrinted(o, p);
      const total = num(o.qty);
      if (finishShort && printed > 0 && printed < total) {
        /* conclui com menos pecas: quantidade e custo acompanham; o valor de venda fica como estava */
        const unit = num(o.cost) / Math.max(1, total);
        o = { ...o, qtyOrdered: total, qty: printed, cost: (unit * printed).toFixed(2) };
        dd = { ...dd, orders: dd.orders.map((x) => (x.id === o.id ? o : x)) };
        dd = applyOrderStatus(dd, o, "Concluído");
        msg = `Pedido concluído com ${fmtN(printed)} de ${fmtN(total)} peça(s)`;
      } else if (printed >= total && total > 0) {
        const extra = printed - total;
        dd = { ...dd, orders: dd.orders.map((x) => (x.id === o.id ? o : x)) };
        dd = applyOrderStatus(dd, o, "Concluído");
        if (extra > 0) {
          if (extraDest === "brinde") {
            dd = { ...dd, orders: [...dd.orders, {
              id: uid(), projectId: o.projectId, projectName: p.name, clientId: o.clientId || "", qty: extra, date: todayISO(), dueDate: "", price: "",
              cost: (orderUnitCost(p, o.filChoices) * extra).toFixed(2), status: "Entregue", printerId: "", paid: false, processed: true, fromStock: true,
              dest: "brinde", ts: nowStamp(), giftNote: `peça(s) a mais do pedido ${projName(o)} × ${fmtN(total)}`,
              ...(o.filChoices ? { filChoices: o.filChoices } : {}), extraOf: o.id,
            }] };
          } else {
            dd = { ...dd, products: changeProductStock(dd.products, o.projectId, extra) };
          }
        }
        msg = `Produção completa: ${fmtN(printed)} de ${fmtN(total)} — pedido concluído${extra > 0 ? ` · ${fmtN(extra)} a mais ${extraDest === "brinde" ? "de brinde para o cliente" : "para o estoque"}` : ""}`;
      } else {
        dd = { ...dd, orders: dd.orders.map((x) => (x.id === o.id ? o : x)) };
        if (q > 0) msg += ` · ${fmtN(printed)} de ${fmtN(total)} (faltam ${fmtN(total - printed)})`;
      }
      return dd;
    });
    setTimeout(() => { if (msg) notify(msg); }, 0);
  };
  /* apaga um registro de impressao (antes de concluir) e devolve filamento/horas/materiais */
  const addFails = (order, list) => {
    const rows = list.filter((x) => x.filamentId && num(x.grams) > 0).map((x) => ({ id: uid(), date: todayISO(), filamentId: x.filamentId, grams: +num(x.grams).toFixed(1), partId: x.partId || "", cost: +(num(x.grams) * filPerG(filMap[x.filamentId])).toFixed(2) }));
    if (!rows.length) return false;
    const g = rows.reduce((s, x) => s + x.grams, 0);
    logAs(`Lançou falha: ${projName(order)} — ${rows.map((x) => `${fmtN(x.grams)}g ${(filMap[x.filamentId] || {}).name || "filamento"}`).join(", ")}`);
    setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === order.id ? { ...o, fails: [...(o.fails || []), ...rows] } : o)) }));
    notify(`Falha lançada: ${fmtN(g)}g — sai do estoque de filamento quando concluir o pedido`);
    return true;
  };
  const removeFail = (order, failId) => {
    logAs(`Apagou falha lançada: ${projName(order)}`);
    setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === order.id ? { ...o, fails: (o.fails || []).filter((x) => x.id !== failId) } : o)) }));
  };
  const removePrint = (order, printId) => {
    const p = projMap[order.projectId];
    { const pr = (order.prints || []).find((x) => x.id === printId); const pt = pr && pr.partId && p && isPartsProj(p) ? p.parts.find((x) => x.id === pr.partId) : null; logAs(`Apagou registro de impressão: ${pr ? fmtN(pr.qty) : ""}${pt ? `× ${pt.name || "parte"}` : ""} de ${projName(order)} × ${fmtN(order.qty)}`); }
    setData((d) => {
      const cur = d.orders.find((x) => x.id === order.id) || order;
      const pr = (cur.prints || []).find((x) => x.id === printId);
      if (!pr || cur.processed) return d;
      const pt = pr.partId && p && isPartsProj(p) ? p.parts.find((x) => x.id === pr.partId) : null;
      if (pt) {
        /* registro de uma parte: devolve so aquela parte (e os materiais se a peca deixou de estar completa) */
        const c = consumePartIn(d, p, cur, pt, num(pr.qty), pr.printerId, -1);
        let o = { ...cur, prints: cur.prints.filter((x) => x.id !== printId), partDone: { ...(cur.partDone || {}), [pt.id]: Math.max(0, num((cur.partDone || {})[pt.id]) - num(pr.qty)) } };
        let materials = d.materials;
        const pieces = piecesPrinted(o, p);
        if (pieces < num(o.extrasQty)) { materials = consumeExtrasIn(d, p, num(o.extrasQty) - pieces, -1); o.extrasQty = pieces; }
        o.consumedQty = Math.min(num(o.consumedQty), pieces);
        return { ...d, filaments: c.filaments, printers: c.printers, materials, orders: d.orders.map((x) => (x.id === o.id ? o : x)) };
      }
      const c = consumeIn(d, p, cur, num(pr.qty), pr.printerId, -1);
      const o = { ...cur, prints: cur.prints.filter((x) => x.id !== printId), consumedQty: Math.max(0, num(cur.consumedQty) - num(pr.qty)) };
      return { ...d, filaments: c.filaments, printers: c.printers, materials: c.materials, orders: d.orders.map((x) => (x.id === o.id ? o : x)) };
    });
    notify("Registro de impressão apagado — filamento e horas devolvidos");
  };

  const sellFromStock = async (form) => {
    const p = projMap[form.projectId];
    if (!p) return false;
    const gift = form.mode === "brinde";
    const res = reservedQty(form.projectId);
    const avail = availableQty(form.projectId);
    const want = num(form.qty);
    if (avail <= 0) { notify(res > 0 ? "Estoque deste produto está reservado em orçamento pendente." : "Sem estoque suficiente deste produto."); return false; }
    let q = want; let price = gift ? 0 : num(form.price);
    if (want > avail) {
      if (!await askConfirm(`⚠ Você pediu ${fmtN(want)} un, mas só ${fmtN(avail)} estão disponíveis${res > 0 ? ` (${fmtN(res)} reservadas em orçamento pendente)` : ""}.\n\n${gift ? `Dar as ${fmtN(avail)} disponíveis como brinde?` : "Vender as " + fmtN(avail) + " disponíveis? O valor será ajustado proporcionalmente."}`)) return false;
      if (!gift) price = +(price * avail / want).toFixed(2);
      q = avail;
    }
    const cli = cliMap[form.clientId];
    const cost = num(p.cost) * q;
    if (gift) {
      if (!await askConfirm(`CONFIRMAR BRINDE\n\n${fmtN(q)}× ${p.name}\nCliente: ${cli ? cli.name : "sem cliente"}\nReceita: R$ 0,00 (brinde — não entra no faturamento)\nCusto do produto já produzido: ${fmt(cost)}\n\nAs peças saem do estoque. Confirmar?`)) return false;
    } else if (!await askConfirm(`CONFIRMAR VENDA\n\n${fmtN(q)}× ${p.name}\nCliente: ${cli ? cli.name : "venda avulsa"}\nValor da venda: ${fmt(price)}\nCusto do produto: ${fmt(cost)}\nLucro: ${fmt(price - cost)}\n\nConfirmar?`)) return false;
    setData((d) => {
      let products = changeProductStock(d.products, form.projectId, -q);
      return {
        ...d,
        products,
        orders: [...d.orders, {
          id: uid(), projectId: form.projectId, projectName: p.name, clientId: form.clientId || "", qty: q,
          date: form.date, dueDate: "", price: gift ? "" : price, cost: cost.toFixed(2),
          status: "Entregue", printerId: "", paid: gift ? false : !!form.paid, processed: true, fromStock: true,
          ...(!gift && form.pay ? { pay: payFinal(form.pay, !!form.paid, form.date) } : {}),
          dest: gift ? "brinde" : "venda", ts: nowStamp(),
          ...(gift ? { giftNote: (form.giftNote || "").trim() } : {}),
        }],
      };
    });
    notify(gift
      ? `Brinde registrado: ${fmtN(q)}× ${p.name}${cli ? ` para ${cli.name}` : ""} · sem receita (saiu do estoque)`
      : `Venda confirmada: ${fmtN(q)}× ${p.name}${cli ? ` para ${cli.name}` : ""} · ${fmt(price)} (lucro ${fmt(price - cost)})`);
    return true;
  };

  const clientOrders = (clientId) => data.orders.filter((o) => o.clientId === clientId);

  /* ---------- orçamentos ---------- */
  const nextQuoteCode = (dateISO) => {
    const key = (dateISO || todayISO()).replace(/-/g, "");
    const n = (data.quotes || []).filter((q) => (q.code || "").indexOf(`ORC-${key}`) === 0).length + 1;
    return `ORC-${key}-${String(n).padStart(4, "0")}`;
  };
  const quoteHours = (q) => (q.items || []).reduce((s, it) => {
    const p = projMap[it.projectId];
    return s + (p ? projWallHours(p) * num(it.qty) : 0);
  }, 0);
  const quoteTotal = (q) => Math.max(0, (q.items || []).reduce((s, it) => s + num(it.qty) * num(it.unitPrice), 0) - num(q.discount));
  const estimateDeadline = (extraHours) => {
    /* v4.43: impressoras trabalham juntas — o prazo considera a fila de cada uma */
    const perDay = Math.max(1, num(data.settings.prodHoursPerDay) || 8);
    const h = data.printers.length > 1 ? parallelFinishHours(extraHours) : backlogHours + num(extraHours);
    const days = Math.max(1, Math.ceil(h / perDay) + 1);
    return { days, date: addDays(todayISO(), days), hours: h };
  };
  const setQuoteStatus = (quote, status, pay) => {
    if (status === "Aprovado" && quote.status !== "Aprovado") {
      setData((d) => {
        let products = d.products;
        const newOrders = [];
        (quote.items || []).filter((it) => it.projectId && projMap[it.projectId]).forEach((it) => {
          const p = projMap[it.projectId];
          const unitPrice = num(it.unitPrice);
          const mk = (qty, fromStock) => ({
            id: uid(), projectId: it.projectId, clientId: quote.clientId || "", qty,
            date: todayISO(), dueDate: fromStock ? todayISO() : (quote.deadline || ""), price: (qty * unitPrice).toFixed(2),
            cost: (orderUnitCost(p, it.filChoices) * qty).toFixed(2), status: fromStock ? "Concluído" : "Aprovado", printerId: "", paid: !!pay, ...(pay ? { pay: { ...pay } } : {}),
            processed: fromStock, fromStock, dest: "venda", quoteCode: quote.code, ...(quote.channel ? { channel: quote.channel } : {}), ts: fromStock ? nowStamp() : undefined,
            ...(it.filChoices && Object.keys(it.filChoices).length ? { filChoices: { ...it.filChoices } } : {}),
          });
          if (it.fromStock) {
            const cur = products.find((x) => x.projectId === it.projectId);
            const take = Math.min(num(it.qty), cur ? num(cur.qty) : 0);
            if (take > 0) {
              products = changeProductStock(products, it.projectId, -take);
              newOrders.push(mk(take, true));
            }
            const remainder = num(it.qty) - take;
            if (remainder > 0) newOrders.push(mk(remainder, false));
          } else {
            newOrders.push(mk(num(it.qty), false));
          }
        });
        /* v4.42: desconto do orcamento dividido entre os pedidos (proporcional ao valor, fechando no centavo) */
        const disc = Math.round(Math.min(num(quote.discount), newOrders.reduce((s, o) => s + num(o.price), 0)) * 100);
        if (disc > 0) {
          const cents = newOrders.map((o) => Math.round(num(o.price) * 100));
          const tot = cents.reduce((s, c) => s + c, 0);
          const share = cents.map((c) => Math.floor((disc * c) / tot));
          let rest = disc - share.reduce((s, c) => s + c, 0);
          const order = cents.map((c, i) => i).sort((a, b) => cents[b] - cents[a]);
          for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) share[order[k]] += 1;
          newOrders.forEach((o, i) => { o.price = ((cents[i] - share[i]) / 100).toFixed(2); if (share[i] > 0) o.discount = (share[i] / 100).toFixed(2); });
        }
        return { ...d, products, orders: [...d.orders, ...newOrders], quotes: d.quotes.map((q) => q.id === quote.id ? { ...q, status, events: [...(q.events || []), { d: todayISO(), t: "approved" }] } : q) };
      });
      const reservedCount = (quote.items || []).filter((it) => it.fromStock).length;
      notify(`Orçamento aprovado — pedido(s) criado(s)${reservedCount > 0 ? " · itens de pronta entrega já saíram do estoque e estão em A receber" : ""}`);
    } else {
      setData((d) => ({ ...d, quotes: d.quotes.map((q) => q.id === quote.id ? { ...q, status, ...(status === "Recusado" ? { events: [...(q.events || []), { d: todayISO(), t: "refused" }] } : null) } : q) }));
      if (status === "Recusado") notify("Orçamento recusado — reservas de estoque liberadas");
    }
  };

  const NAV_ALL = [
    { group: "Visão geral", items: [
      { id: "dash", label: "Comando", icon: LayoutDashboard },
      { id: "pen", label: "Pendências", icon: ClipboardIc, badge: pendingOrdersList.length + unpaidSales.length },
    ]},
    { group: "Vendas", items: [
      { id: "orc", label: "Orçamentos", icon: ReceiptIc, badge: openQuotes.length },
      { id: "ped", label: "Pedidos", icon: ShoppingCart },
      { id: "agenda", label: "Agenda", icon: CalendarIc },
      { id: "cli", label: "Clientes", icon: UsersIc },
    ]},
    /* v5.36: o painel do Instagram fica no Muse (Meta). O botão só abre o site em outra janela; nenhum dado passa entre os dois */
    { group: "Marketing", items: [
      { id: "site", label: "Site", icon: TagIc, badge: site.pendentes },
      { id: "muse", label: "Abrir o Muse ↗", icon: InstagramIc, action: () => window.open(MUSE_URL, "_blank", "noopener"), hint: "Abre o painel do Instagram, no Muse, em outra janela" },
    ]},
    { group: "Produção", items: [
      { id: "proj", label: "Projetos", icon: Boxes },
      { id: "stk", label: "Estoque de Material", icon: WarehouseIc },
      { id: "prod", label: "Estoque de Produtos", icon: BoxSellIc },
      { id: "rec", label: "Receitas de impressão", icon: SlidersIc },
    ]},
    { group: "Dinheiro", items: [
      { id: "inv", label: "Investimentos", icon: Wallet },
      { id: "fin", label: "Financeiro", icon: BanknoteIc },
      { id: "rel", label: "Relatórios", icon: FileTextIc },
    ]},
    { group: "Sistema", items: [
      { id: "acoes", label: "Ações", icon: ClockIc },
      { id: "cfg", label: "Configurações", icon: SettingsIc },
      { id: "backup", label: "Backup", icon: DownloadIc, action: () => setModal({ type: "backupAsk" }), dot: needBackup, hint: needBackup ? "Faz mais de 7 dias (ou nunca) que você não exporta um backup — clique para baixar" : "Baixar uma cópia de todos os dados" },
    ]},
  ];
  /* v5.12: menu só com as áreas liberadas para esta conta (backup só para quem vê o financeiro) */
  const NAV = NAV_ALL.map((g) => ({ ...g, items: g.items.filter((t) => t.id === "backup" ? canMoney : t.id === "muse" || canTab(t.id)) })).filter((g) => g.items.length > 0);

  /* ============ RELATORIOS v4.32: brindes/perdas e desempenho por item ============ */
  const daysSince = (iso) => iso ? Math.max(0, Math.floor((new Date(todayISO() + "T12:00:00") - new Date(iso + "T12:00:00")) / 86400000)) : null;
  /* preco de venda de referencia: o do catalogo, ou custo + margem padrao */
  const refSalePrice = (p) => !p ? 0 : (num(p.salePrice) > 0 ? num(p.salePrice) : num(p.cost) * (1 + num(data.settings.defaultMargin) / 100));
  const monthLabel = (mk) => { const [y, m] = String(mk).split("-"); return m && y ? `${m}/${y}` : mk; };
  const GIFT_GROUPS = { produto: "Produto", cliente: "Cliente", mes: "Mês", motivo: "Motivo" };

  /* Brindes e perdas.
     Perda real = brinde que SAIU do estoque de graca (fromStock) + calibracoes.
     Pedido "Brinde / Teste" de producao NAO e perda: a peca vai para o estoque.
     Ele aparece so como informacao ("testes em estoque") para nao contar duas vezes. */
  const giftReport = (from, to, f) => {
    f = f || {};
    const inR = (d) => d && d >= from && d <= to;
    const mq = (f.motivo || "").trim().toLowerCase();
    const okOrder = (o) => {
      const p = projMap[o.projectId];
      if (f.clientId && o.clientId !== f.clientId) return false;
      if (f.projectId && o.projectId !== f.projectId) return false;
      if (f.niche && !hasNiche(p, f.niche)) return false;
      if (mq && !(o.giftNote || "").toLowerCase().includes(mq)) return false;
      return true;
    };
    const rows = [];
    data.orders.filter((o) => o.dest === "brinde" && o.fromStock && isDone(o) && inR(o.date) && okOrder(o)).forEach((o) => {
      const p = projMap[o.projectId]; const c = cliMap[o.clientId];
      rows.push({ id: o.id, kind: "brinde", date: o.date, product: projName(o), client: c ? c.name : "Sem cliente",
        niche: (p && p.niche) || "Sem nicho", motivo: (o.giftNote || "").trim() || "Sem motivo",
        qty: num(o.qty), cost: num(o.cost), lost: num(o.qty) * refSalePrice(p) });
    });
    /* v5.2: falhas de impressao lancadas (ja baixadas ao concluir) */
    if (f.fails !== false) data.orders.filter((o) => isDone(o) && (o.fails || []).some((x) => x.applied)).forEach((o) => {
      const p = projMap[o.projectId]; const c = cliMap[o.clientId];
      if (f.clientId && o.clientId !== f.clientId) return;
      if (f.projectId && o.projectId !== f.projectId) return;
      if (f.niche && !hasNiche(p, f.niche)) return;
      o.fails.filter((x) => x.applied && inR(x.date)).forEach((x) => {
        const fl = filMap[x.filamentId];
        const motivo = `Falha de impressão — ${fmtN(x.grams)} g ${fl ? fl.name : "filamento"}`;
        if (mq && !motivo.toLowerCase().includes(mq)) return;
        rows.push({ id: x.id, kind: "falha", date: x.date, product: projName(o), client: c ? c.name : "Sem cliente", niche: (p && p.niche) || "Sem nicho", motivo, qty: 0, cost: num(x.cost), lost: 0 });
      });
    });
    /* calibracao nao tem cliente/produto/motivo: some quando um desses filtros esta ativo */
    const filtering = !!(f.clientId || f.projectId || f.niche || mq);
    const calibOn = f.calib !== false && !filtering;
    if (calibOn) (data.cashflow || []).filter((e) => e.cat === "Calibração" && e.kind === "out" && inR(e.date)).forEach((e) => {
      rows.push({ id: e.id, kind: "calib", date: e.date, product: "Calibração", client: "—", niche: "—", motivo: "Calibração",
        qty: 0, cost: num(e.value), lost: 0, desc: e.desc });
    });
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const tests = data.orders.filter((o) => o.dest === "brinde" && !o.fromStock && isDone(o) && inR(o.date) && okOrder(o))
      .map((o) => ({ id: o.id, date: o.date, product: projName(o), qty: num(o.qty), cost: num(o.cost), inStock: o.projectId ? prodQty(o.projectId) : 0 }))
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    const group = GIFT_GROUPS[f.group] ? f.group : "produto";
    const keyOf = (r) => group === "cliente" ? r.client : group === "mes" ? monthLabel(monthKey(r.date)) : group === "motivo" ? r.motivo : r.product;
    const gm = {};
    rows.forEach((r) => {
      const k = keyOf(r);
      if (!gm[k]) gm[k] = { key: k, sortKey: group === "mes" ? monthKey(r.date) : k, n: 0, qty: 0, cost: 0, lost: 0 };
      gm[k].n += 1; gm[k].qty += r.qty; gm[k].cost += r.cost; gm[k].lost += r.lost;
    });
    const groups = Object.values(gm).sort((a, b) => group === "mes" ? (a.sortKey < b.sortKey ? -1 : 1) : b.cost - a.cost);
    const gifts = rows.filter((r) => r.kind === "brinde");
    const total = {
      cost: rows.reduce((s, r) => s + r.cost, 0),
      giftCost: gifts.reduce((s, r) => s + r.cost, 0),
      calibCost: rows.filter((r) => r.kind === "calib").reduce((s, r) => s + r.cost, 0),
      failCost: rows.filter((r) => r.kind === "falha").reduce((s, r) => s + r.cost, 0),
      lost: gifts.reduce((s, r) => s + r.lost, 0),
      qty: gifts.reduce((s, r) => s + r.qty, 0),
      gifts: gifts.length, calibs: rows.length - gifts.length,
      testQty: tests.reduce((s, t) => s + t.qty, 0), testCost: tests.reduce((s, t) => s + t.cost, 0),
    };
    return { rows, tests, groups, group, total, calibOn, filtering };
  };
  const giftFilterText = (f) => {
    f = f || {};
    const parts = [];
    if (f.clientId) parts.push("cliente: " + (cliMap[f.clientId] ? cliMap[f.clientId].name : "—"));
    if (f.projectId) parts.push("produto: " + (projMap[f.projectId] ? projMap[f.projectId].name : "—"));
    if (f.niche) parts.push("nicho: " + f.niche);
    if ((f.motivo || "").trim()) parts.push(`motivo contém "${f.motivo.trim()}"`);
    parts.push("agrupado por " + (GIFT_GROUPS[f.group] || "Produto").toLowerCase());
    return parts.join(" · ");
  };

  /* Desempenho por item (projeto) no periodo */
  const ITEM_SORTS = { vendidos: "Mais vendidos", lucro: "Maior lucro", faturamento: "Maior faturamento", margem: "Maior margem", brindes: "Mais brindes", parado: "Mais tempo parado", nome: "Nome (A–Z)" };
  const itemReport = (from, to, f) => {
    f = f || {};
    const inR = (d) => d && d >= from && d <= to;
    const t = (f.q || "").trim().toLowerCase();
    const lastSale = {}, lastAny = {};
    data.orders.forEach((o) => {
      if (!o.projectId) return;
      if (!lastAny[o.projectId] || o.date > lastAny[o.projectId]) lastAny[o.projectId] = o.date;
      if (isDone(o) && isSale(o) && (!lastSale[o.projectId] || o.date > lastSale[o.projectId])) lastSale[o.projectId] = o.date;
    });
    const sum = (list, fn) => list.reduce((s, o) => s + fn(o), 0);
    let rows = data.projects
      .filter((p) => f.status === "todos" ? true : f.status === "inativos" ? p.active === false : p.active !== false)
      .filter((p) => !f.niche || hasNiche(p, f.niche))
      .filter((p) => !t || (p.name || "").toLowerCase().includes(t))
      .map((p) => {
        const os = data.orders.filter((o) => o.projectId === p.id && isDone(o) && inR(o.date));
        const prod = os.filter((o) => !o.fromStock);
        const sold = os.filter(isSale);
        const gift = os.filter((o) => o.dest === "brinde" && o.fromStock);
        const producedQty = sum(prod, (o) => num(o.qty));
        const soldQty = sum(sold, (o) => num(o.qty));
        const revenue = sum(sold, (o) => num(o.price));
        const cost = sum(sold, (o) => num(o.cost));
        const profit = revenue - cost;
        const gPer = projFilaments(p).reduce((s, x) => s + num(x.grams), 0);
        return {
          id: p.id, name: p.name, niche: nichesText(p), active: p.active !== false, image: p.image,
          producedQty, soldQty, giftQty: sum(gift, (o) => num(o.qty)), giftCost: sum(gift, (o) => num(o.cost)),
          stock: prodQty(p.id), revenue, cost, profit, margin: revenue > 0 ? (profit / revenue) * 100 : null,
          ticket: soldQty > 0 ? revenue / soldQty : 0, grams: producedQty * gPer, hours: producedQty * num(p.hours),
          lastSale: lastSale[p.id] || "", idle: daysSince(lastSale[p.id]), lastOrder: lastAny[p.id] || "",
        };
      });
    if (f.mode === "vendidos") rows = rows.filter((r) => r.soldQty > 0);
    if (f.mode === "parados") rows = rows.filter((r) => r.soldQty === 0);
    const sort = ITEM_SORTS[f.sort] ? f.sort : "vendidos";
    const idleVal = (r) => r.idle == null ? Infinity : r.idle;
    rows.sort((a, b) => {
      if (sort === "nome") return (a.name || "").localeCompare(b.name || "");
      if (sort === "lucro") return b.profit - a.profit;
      if (sort === "faturamento") return b.revenue - a.revenue;
      if (sort === "margem") return (b.margin == null ? -Infinity : b.margin) - (a.margin == null ? -Infinity : a.margin);
      if (sort === "brindes") return b.giftQty - a.giftQty;
      if (sort === "parado") return idleVal(b) - idleVal(a);
      return b.soldQty - a.soldQty || b.revenue - a.revenue;
    });
    const total = {
      items: rows.length, producedQty: sum(rows, (r) => r.producedQty), soldQty: sum(rows, (r) => r.soldQty),
      giftQty: sum(rows, (r) => r.giftQty), stock: sum(rows, (r) => r.stock), revenue: sum(rows, (r) => r.revenue),
      cost: sum(rows, (r) => r.cost), profit: sum(rows, (r) => r.profit), grams: sum(rows, (r) => r.grams), hours: sum(rows, (r) => r.hours),
    };
    total.margin = total.revenue > 0 ? (total.profit / total.revenue) * 100 : null;
    return { rows, total, sort };
  };
  const itemFilterText = (f) => {
    f = f || {};
    const parts = [];
    parts.push(f.status === "todos" ? "ativos e inativos" : f.status === "inativos" ? "só inativos" : "só ativos");
    if (f.niche) parts.push("nicho: " + f.niche);
    if ((f.q || "").trim()) parts.push(`busca: "${f.q.trim()}"`);
    if (f.mode === "vendidos") parts.push("só itens com venda no período");
    if (f.mode === "parados") parts.push("só itens parados (sem venda no período)");
    parts.push("ordenado por " + (ITEM_SORTS[f.sort] || ITEM_SORTS.vendidos).toLowerCase());
    return parts.join(" · ");
  };

  /* =============================== PROJETOS ============================== */
  const marginTone = (m) => (m == null ? "r" : m >= 50 ? "t" : m >= 30 ? "o" : "r");

  /* ========================== PRODUTOS (ACABADOS) ========================= */
  /* idade da peca mais antiga ainda no estoque (as saidas consomem primeiro as mais antigas) */
  const oldestStockDate = (projectId) => {
    const evs = prodHistory(projectId);
    const lots = [];
    evs.forEach((e) => {
      if (e.delta > 0) lots.push({ d: e.date, q: e.delta });
      else if (e.delta < 0) { let out = -e.delta; while (out > 0 && lots.length) { const take = Math.min(out, lots[0].q); lots[0].q -= take; out -= take; if (lots[0].q <= 0) lots.shift(); } }
    });
    return lots.length ? lots[0].d : null;
  };

  /* ============================= INVESTIMENTOS =========================== */
  const ECAT_ICON = { Filamento: "🧵", Material: "🔩", Embalagem: "📦", Ferramenta: "🛠", "Manutenção": "🔧", Energia: "⚡", Equipamento: "🖨", Marketing: "📣", "Calibração": "🎯", Outro: "•" };
  const ECAT_COLOR = { Filamento: "#3FD1CE", Material: "#A88AF0", Embalagem: "#F5821F", Ferramenta: "#6FA0EA", "Manutenção": "#9AF3EC", Energia: "#FFD166", Equipamento: "#FF6B6B", Marketing: "#FF8AC0", "Calibração": "#8FA0AC", Outro: "#7F9A9B" };
  const STOCK_CATS = ["Filamento", "Material", "Embalagem"];
  const InfoTip = ({ text }) => <span className="neo-info" tabIndex={0}>i<span className="neo-infobox">{text}</span></span>;

  /* ================================ PEDIDOS =============================== */
  const AG_DRAG = { id: null };

  /* linha de KIT: varios pedidos do mesmo orcamento mostrados como um so, com expandir */
  /* ---------- v4.50: Pedidos ---------- */
  const Switch = ({ on, onChange, title, mixed }) => (
    <button type="button" role="switch" aria-checked={!!on} title={title} className={"neo-sw" + (on ? " on" : "") + (mixed ? " mix" : "")} onClick={(e) => { e.stopPropagation(); onChange(!on); }}><i /></button>
  );
  const orderType = (o) => (o.dest === "estoque" ? "estoque" : o.dest === "brinde" ? "brinde" : o.dest === "avulso" ? "avulso" : "venda");
  const destPill = (o, cli) => {
    const t = orderType(o);
    if (t === "estoque") return <span className="neo-dest o">→ Estoque</span>;
    if (t === "avulso") return <span className="neo-dest g">Avulso</span>;
    if (t === "brinde") return <span className="neo-ocli"><span className="neo-dest r">Brinde / Teste</span>{cli && <small>{cli.name}</small>}</span>;
    return <span className="neo-ocli"><span className="av">{String(cli ? cli.name : (o.client || "?")).trim().charAt(0).toUpperCase()}</span>{cli ? cli.name : (o.client || "—")}{o.fromStock && <small className="o">(do estoque)</small>}</span>;
  };
  const statusSel = (value, onChange, extra) => {
    const stl = STATUS_STYLE[value] || {};
    return (
      <select className="neo-stsel" value={value} onChange={onChange} style={{ color: stl.fg || "var(--t273)", borderColor: stl.fg ? ca(stl.fg, "99") : undefined }}>
        {extra}{STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
    );
  };
  const profitLine = (rev, cost) => rev > 0 ? <b className={rev - cost < 0 ? "neg" : ""}>lucro {fmt(rev - cost)} · {fmtN(((rev - cost) / rev) * 100, 0)}%</b> : null;

  /* ================================ CLIENTES =============================== */
  const comebackMsg = (c, lastProj) => {
    const si = data.storeInfo || {};
    return `Oi, ${firstName(c && c.name)}! Tudo bem? 😊\nAqui é da ${si.name || "PrintAR 3D"}. Faz um tempinho que a gente não se fala!${lastProj ? `\nLembrei de você — o ${lastProj} ficou bem bacana.` : ""}\nTemos novidades e posso fazer algo sob medida pra você. Quer ver umas ideias?${si.instagram ? `\n📸 ${String(si.instagram).startsWith("@") ? si.instagram : "@" + si.instagram}` : ""}`;
  };

  /* =============================== RELATÓRIOS ============================= */
  /* ===== v4.60: lucro real por período (igual ao Resultado) e uso por impressora ===== */
  const printerUsage = (a0, b0) => {
    const [a, b] = clampRange(a0, b0);
    const inR = (d) => d && d >= a && d <= b;
    const m = {};
    const add = (pid, h, v, q) => { const k = pid && printerMapById(pid) ? pid : "_"; const x = (m[k] = m[k] || { hours: 0, value: 0, pieces: 0, energy: 0 }); x.hours += h; x.value += v; x.pieces += q; };
    data.orders.forEach((o) => {
      const p = projMap[o.projectId]; if (!p) return;
      const unit = isSale(o) ? (num(o.qty) > 0 ? num(o.price) / num(o.qty) : 0) : o.dest === "estoque" ? refPrice(p) : 0;
      const prints = o.prints || [];
      if (prints.length) {
        prints.forEach((pr) => {
          if (!inR(pr.date)) return;
          if (pr.partId && isPartsProj(p)) {
            const pt = p.parts.find((x) => x.id === pr.partId); if (!pt) return;
            const tot = p.parts.reduce((s, x) => s + num(x.hours), 0) || 1;
            add(pr.printerId || pt.printerId, num(pt.hours) * num(pr.qty), (unit * num(pr.qty) * num(pt.hours)) / tot, num(pr.qty) / p.parts.length);
          } else add(pr.printerId || o.printerId, num(p.hours) * num(pr.qty), unit * num(pr.qty), num(pr.qty));
        });
      } else if (isDone(o) && !o.fromStock && inR(o.date)) add(o.printerId, num(p.hours) * num(o.qty), unit * num(o.qty), num(o.qty));
    });
    Object.entries(m).forEach(([k, x]) => { const pr = printerMapById(k); x.energy = ((pr ? num(pr.watts) : 0) / 1000) * x.hours * num(data.settings.kwhPrice); });
    return m;
  };
  const printerMapById = (id) => data.printers.find((p) => p.id === id);
  const printerPayback = (pr) => {
    const all = printerUsage("0001-01-01", "9999-12-31")[pr.id] || { value: 0, energy: 0 };
    const net = all.value - all.energy;
    const price = num(pr.price);
    const start = pr.date || dataStart();
    const months = Math.max(1, monthsIn(start, todayISO()));
    const perMonth = net / months;
    const left = Math.max(0, price - net);
    return { net, price, pct: price > 0 ? Math.min(1, Math.max(0, net / price)) : 0, done: price > 0 && net >= price, monthsLeft: perMonth > 0 ? Math.ceil(left / perMonth) : null, perMonth };
  };
  const copyText = (t) => {
    const ok = () => notify("Resumo copiado ✓ — é só colar no WhatsApp");
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(ok, () => fallback()); return; } } catch (e) { /* segue */ }
    function fallback() { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { notify("Não deu para copiar — selecione o texto e copie"); } ta.remove(); }
    fallback();
  };
  const REP_TILES = [
    ["resumo", "📊", "Resumo", "Faturamento, lucro, produção e rankings", true],
    ["pedidos", "🛒", "Pedidos", "Lista do período com pago / a receber", true],
    ["orcamentos", "📝", "Orçamentos", "Enviados, aprovados e taxa de conversão", true],
    ["projetos", "📦", "Projetos", "Catálogo com custo, preço e margem", true],
    ["clientes", "👥", "Clientes", "Quem comprou, quanto e quando", true],
    ["investimentos", "🧾", "Investimentos", "Compras e gastos por categoria", true],
    ["brindes", "🎁", "Brindes", "Brindes, calibrações e o custo real", true],
    ["itens", "🏷", "Por item", "Margem e giro de cada produto", true],
    ["impressoras", "🖨", "Impressoras", "Horas, produção em R$, energia e retorno", true],
    ["evolucao", "📈", "Evolução", "Todos os meses lado a lado: faturamento, gastos e lucro", true],
    ["canais", "📣", "Canais", "De onde vêm as vendas: Instagram, WhatsApp, Mercado Livre...", true],
  ];
  const RDelta = ({ a, b, pts }) => {
    if (pts) { const d = a - b; return <span className={"neo-rdl " + (d >= 0 ? "up" : "dn")}>{d >= 0 ? "▲" : "▼"} {fmtN(Math.abs(d), 0)} pts</span>; }
    if (!b) return a > 0 ? <span className="neo-rdl up">novo</span> : <span className="neo-rdl">—</span>;
    const d = ((a - b) / Math.abs(b)) * 100;
    return <span className={"neo-rdl " + (d >= 0 ? "up" : "dn")}>{d >= 0 ? "▲" : "▼"} {fmtN(Math.abs(d), 0)}%</span>;
  };
  
  /* ===================== PAINEIS: BRINDES E ITENS (v4.32) ===================== */
  const thR = { textAlign: "right" };
  const tdMono = { fontFamily: "'JetBrains Mono',monospace" };

  /* =============================== PENDÊNCIAS ============================== */
  /* ===================== PRODUCAO POR ETAPAS (v4.41) ===================== */
  const printedOf = (o) => piecesPrinted(o, o && projMap[o.projectId]); 

  /* ===================== FILA POR IMPRESSORA (v4.43) ===================== */
  /* horas que faltam de cada pedido em cada impressora; pecas ja impressas saem da conta */
  const printerQueue = () => {
    const hpd = Math.max(1, num(data.settings.prodHoursPerDay) || 8);
    const cols = data.printers.map((pr) => ({ pr, items: [], hours: 0 }));
    const none = { pr: null, items: [], hours: 0 };
    const colOf = (pid) => cols.find((c) => c.pr.id === pid) || none;
    pendingOrdersList.filter((o) => !o.fromStock || o.quickQ)
      .slice().sort((a, b) => ((a.dueDate || "9999") + a.date < (b.dueDate || "9999") + b.date ? -1 : 1))
      .forEach((o) => {
        const p = projMap[o.projectId];
        const left = Math.max(0, num(o.qty) - printedOf(o));
        if (p && isPartsProj(p)) {
          /* so as partes que ainda faltam, na impressora de cada uma */
          const byPid = {};
          p.parts.forEach((pt) => {
            const lp = Math.max(0, num(o.qty) - partPrinted(o, pt.id));
            if (lp <= 0) return;
            /* v5.1: parte imprimindo agora fica na impressora onde esta imprimindo de verdade */
            const run = isPrintingNow(o, pt.id);
            const runPid = run && data.printers.some((x) => x.id === run.printerId) ? run.printerId : "";
            const pid = runPid || ((o.partPrinters || {})[pt.id]) || pt.printerId || "";
            (byPid[pid] = byPid[pid] || { hours: 0, parts: [], pids: [], run: false });
            if (runPid) byPid[pid].run = true;
            byPid[pid].hours += num(pt.hours) * lp; byPid[pid].parts.push(pt.name || "Parte"); byPid[pid].pids.push(pt.id);
          });
          Object.entries(byPid).forEach(([pid, x]) => colOf(pid).items.push({ o, p, hours: x.hours, parts: x.parts, pids: x.pids, run: x.run }));
        } else if (o.quickQ) {
          /* v5.4: avulsa na fila — horas por impressora (em partes: cada parte na sua) */
          const run = (o.printing || []).length > 0;
          const hb = qRemain(o).hours;
          Object.entries(hb).filter(([, h]) => h > 0).forEach(([pid, h]) => colOf(pid).items.push({ o, p, hours: h, run }));
        } else {
          const run = (o.printing || []).find((x) => data.printers.some((y) => y.id === x.printerId));
          colOf(run ? run.printerId : o.printerId).items.push({ o, p, hours: (p ? num(p.hours) : 0) * left, run: !!run });
        }
      });
    [...cols, none].forEach((c) => {
      /* v5.1: o que esta imprimindo agora vai para o comeco da faixa */
      c.items = [...c.items.filter((it) => it.run), ...c.items.filter((it) => !it.run)];
      let cum = 0;
      c.items.forEach((it) => {
        cum += it.hours;
        it.finish = addDays(todayISO(), Math.max(0, Math.ceil(cum / hpd) - (cum > 0 ? 1 : 0)));
        it.late = !!(it.o.dueDate && it.hours > 0 && it.finish > it.o.dueDate);
      });
      c.hours = cum;
      c.freeAt = cum > 0 ? addDays(todayISO(), Math.max(0, Math.ceil(cum / hpd) - 1)) : null; /* dia em que termina a ultima peca da fila */
    });
    return { cols, none, hpd };
  };
  /* prazo com as impressoras trabalhando juntas: o que nao tem impressora (e o orcamento novo)
     vai para as maquinas menos carregadas ("enche" por nivel) */
  const parallelFinishHours = (extraHours) => {
    const q = printerQueue();
    const loads = q.cols.map((c) => c.hours).sort((a, b) => a - b);
    let free = q.none.hours + num(extraHours);
    if (!loads.length) return q.none.hours + num(extraHours);
    let level = loads[0];
    for (let i = 0; i < loads.length; i++) {
      const next = i + 1 < loads.length ? loads[i + 1] : Infinity;
      const need = (next - level) * (i + 1);
      if (free <= need) { level += free / (i + 1); free = 0; break; }
      free -= need; level = next;
    }
    return level;
  };

  /* ===================== CENTRAL DE COMANDO (v4.45) ===================== */
  const CC_DRAG = { id: null };
  const fmtDM = (iso) => (iso ? fmtDate(iso).slice(0, 5) : "—");
  /* trabalho atual de cada impressora = primeiro item da fila dela */
  const printerJob = (c) => {
    const it = c.items.find((x) => x.hours > 0);
    if (!it) return null;
    const o = it.o, p = it.p, qty = Math.max(1, num(o.qty));
    let done;
    if (it.pids && it.pids.length) done = Math.min(...it.pids.map((pid) => partPrinted(o, pid)));
    else done = printedOf(o);
    const pct = Math.max(0, Math.min(1, done / qty));
    const ch = p ? itemColors(p, o.filChoices) : [];
    const color = ch.length && ch[0].fil && ch[0].fil.colorHex ? ch[0].fil.colorHex : null;
    const blocks = it.parts ? 1 : Math.min(9, qty);
    return { it, o, p, qty, done, pct, color, blocks, blocksDone: it.parts ? (pct >= 1 ? 1 : 0) : Math.round(pct * blocks) };
  };
  const ccSendTo = (o, pid) => {
    const pr = data.printers.find((x) => x.id === pid);
    logAs(pid ? `Mandou ${projName(o)} × ${fmtN(o.qty)} para a fila da ${pr ? pr.name : "impressora"}` : `Tirou ${projName(o)} × ${fmtN(o.qty)} da fila da impressora`);
    saveItem("orders", { ...o, printerId: pid });
    notify(pid ? `${projName(o)} foi para a fila da ${pr ? pr.name : "impressora"}` : `${projName(o)} ficou sem impressora`);
  };
  /* sugestoes do assistente: so com os dados do app (sem internet) */
  const assistantTips = (q) => {
    const tips = [];
    const hpd = q.hpd;
    const idle = q.cols.filter((c) => c.hours <= 0);
    if (idle.length) {
      const cand = [
        ...q.none.items.filter((x) => !x.parts && x.hours > 0).map((x) => ({ ...x, from: null })),
        ...q.cols.flatMap((c) => c.items.filter((x) => !x.parts && x.late).map((x) => ({ ...x, from: c.pr }))),
      ];
      const pick = cand.find((x) => x.late) || cand[0];
      if (pick) {
        const to = idle[0].pr;
        const fin = addDays(todayISO(), Math.max(0, Math.ceil(pick.hours / hpd) - 1));
        const ok = !pick.o.dueDate || fin <= pick.o.dueDate;
        tips.push({ k: "move", tone: "o", text: <span>A <b>{to.name}</b> está livre. Mandando <b>{projName(pick.o)} × {fmtN(pick.o.qty)}</b>{pick.from ? <> (hoje na {pick.from.name})</> : <> (sem impressora)</>} para ela, fica pronto ~<b>{fmtDM(fin)}</b>{pick.o.dueDate ? (ok ? <> — <b>no prazo</b> (entrega {fmtDM(pick.o.dueDate)})</> : <> (entrega era {fmtDM(pick.o.dueDate)})</>) : null}.</span>,
          label: `Mover para ${to.name}`, go: () => ccSendTo(pick.o, to.id) });
      }
    }
    if (lateOrders.length) {
      const o = lateOrders.slice().sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))[0];
      tips.push({ k: "late", tone: "w", text: <span>{lateOrders.length > 1 ? <><b>{lateOrders.length} pedidos</b> passaram do prazo. O mais antigo: </> : "Passou do prazo: "}<b>{projName(o)} × {fmtN(o.qty)}</b> (previsto {fmtDM(o.dueDate)}).</span>, label: "Ver produção", go: () => setTab("pen") });
    }
    if (unpaidSales.length) {
      const by = {};
      unpaidSales.forEach((o) => { const k = o.clientId || "_"; (by[k] = by[k] || { v: 0, first: o.date, n: 0 }); by[k].v += num(o.price); by[k].n++; if (o.date < by[k].first) by[k].first = o.date; });
      const [cid, x] = Object.entries(by).sort((a, b) => (a[1].first < b[1].first ? -1 : 1))[0];
      const dd = daysSince(x.first);
      tips.push({ k: "pay", tone: "w", text: <span><b>{cliMap[cid] ? cliMap[cid].name : "Venda sem cliente"}</b> tem <b>{fmt(x.v)}</b> a pagar{dd > 0 ? <> há {dd} dia(s)</> : null}{x.n > 1 ? ` (${x.n} pedidos)` : ""}.</span>, label: "Ver recebimentos", go: () => setTab("pen") });
    }
    if (lowStock.length) {
      const f = lowStock.slice().sort((a, b) => num(a.stockG) - num(b.stockG))[0];
      tips.push({ k: "fil", tone: "", text: <span>O <b>{f.name}</b> está com <b>{fmtN(f.stockG)} g</b> — abaixo do aviso de {fmtN(filMinG(f, data.settings))} g.</span>, label: "Ver estoque", go: () => setTab("stk") });
    }
    const soon = openQuotes.filter((x) => x.validUntil && x.validUntil >= todayISO() && x.validUntil <= addDays(todayISO(), 3));
    if (soon.length) tips.push({ k: "orc", tone: "", text: <span>O orçamento <b>{soon[0].code}</b>{cliMap[soon[0].clientId] ? <> de <b>{cliMap[soon[0].clientId].name}</b></> : null} vence em <b>{fmtDM(soon[0].validUntil)}</b>.</span>, label: "Ver orçamentos", go: () => setTab("orc") });
    const fxDue = upcomingFixed().filter((u) => u.days <= 3);
    if (fxDue.length) { const u = fxDue[0]; tips.push({ k: "fix", tone: u.days < 0 ? "w" : "o", text: <span>A conta <b>{u.c.name}</b> ({fmt(u.c.value)}) {u.days < 0 ? <>venceu dia <b>{fmtDM(u.due)}</b></> : u.days === 0 ? <><b>vence hoje</b></> : <>vence em <b>{u.days} dia{u.days > 1 ? "s" : ""}</b> ({fmtDM(u.due)})</>} e ainda não está marcada como paga{fxDue.length > 1 ? ` (+${fxDue.length - 1} conta${fxDue.length > 2 ? "s" : ""})` : ""}.</span>, label: "Ver custos fixos", go: () => { FIN_UI.sub = "fixos"; FIN_UI.month = null; setTab("fin"); } }); }
    if (maintDue.length) tips.push({ k: "mnt", tone: "", text: <span>Manutenção recomendada na <b>{maintDue[0].name}</b>.</span>, label: "Ver impressoras", go: () => setTab("cfg") });
    return tips;
  };

  const QUEUE_VIEW = { v: (() => { try { return localStorage.getItem("gestor3d-pen-view") || "lista"; } catch (e) { return "lista"; } })() };

  /* ---------- v4.47: WhatsApp e apoio das Pendências ---------- */
  const waOpen = (phone, msg) => {
    const ph = String(phone || "").replace(/[^0-9]/g, "");
    if (!ph) return false;
    const tel = ph.length >= 12 ? ph : "55" + ph;
    window.open("https://wa.me/" + tel + "?text=" + encodeURIComponent(msg), "_blank");
    return true;
  };
  const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "";
  const cobrarMsg = (c, list) => {
    const si = data.storeInfo || {};
    const px = storePix();
    const total = list.reduce((s, o) => s + num(o.price), 0);
    const lines = list.map((o) => `• ${fmtN(o.qty)}× ${projName(o)} (${fmtDate(o.date).slice(0, 5)}) — ${fmt(num(o.price))}`);
    return [
      `Olá, ${firstName(c && c.name)}! Tudo bem? 😊`,
      "",
      `Passando para lembrar do pagamento ${list.length > 1 ? "dos pedidos" : "do pedido"}:`,
      ...lines,
      list.length > 1 ? `*Total: ${fmt(total)}*` : "",
      "",
      pixReady(px) ? `Se preferir, pode pagar pelo PIX (${PIX_TYPES[px.type] || "chave"}): ${px.key}` : "",
      "Qualquer dúvida, estou à disposição. Obrigado pela preferência! 🙏",
      si.name ? `— ${si.name}` : "",
    ].filter((x, i, a) => x !== "" || (a[i - 1] !== "" && i > 0)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  };
  const statusMsg = (o, fin) => {
    const c = cliMap[o.clientId];
    const done = printedOf(o), total = num(o.qty);
    const st = o.status === "Em produção" ? `está em produção: ${fmtN(done)} de ${fmtN(total)} prontas` : o.status === "Aprovado" ? "está aprovado e na fila de produção" : `está com o status "${o.status}"`;
    return `Olá, ${firstName(c && c.name)}! 😊\nSeu pedido de ${fmtN(total)}× ${projName(o)} ${st}.${fin ? `\nPrevisão de ficar pronto: ${fmtDate(fin)}.` : ""}\nQualquer novidade eu te aviso!${(data.storeInfo || {}).name ? `\n— ${data.storeInfo.name}` : ""}`;
  };
  const daysUntil = (iso) => Math.round((new Date(iso + "T12:00:00") - new Date(todayISO() + "T12:00:00")) / 86400000);
  /* barra em camadas: 10 blocos que enchem com as pecas feitas */
  const LayerBar = ({ pct, tone }) => (
    <div className={"neo-lay" + (tone === "o" ? " o" : "")}>{Array.from({ length: 10 }).map((_, i) => <i key={i} className={i < Math.round(pct / 10) ? "f" : ""} />)}</div>
  );
  const KANBAN_COLS = ["Orçamento", "Aprovado", "Em produção", "Concluído", "Entregue"];
  const PEN_DRAG = { id: null };

  /* =============================== ACOES (v4.41) =============================== */
  const ACT_FILTERS = ["Tudo", "Pedidos", "Orçamentos", "Projetos", "Clientes", "Estoque", "Financeiro", "Impressoras", "Configurações"];
  const ACT_CAT_IC = { Pedidos: "🛒", "Orçamentos": "📝", Projetos: "📦", Clientes: "👥", Estoque: "🧵", Financeiro: "🧾", Impressoras: "🖨", Receitas: "🧩", "Configurações": "⚙", Outros: "•" };
  const ACT_CAT_COL = { Pedidos: "#3FD1CE", "Orçamentos": "#F5821F", Projetos: "#A88AF0", Clientes: "#6FA0EA", Estoque: "#9AF3EC", Financeiro: "#FFD166", Impressoras: "#FF8AC0", Receitas: "#7FE9DE", "Configurações": "#8FA0AC", Outros: "#7F9A9B" };
  const ACT_TYPES = [["all", "Todos os tipos", "", ""], ["add", "Criou", "＋", "#3FD1CE"], ["edit", "Alterou", "✎", "#6FA0EA"], ["del", "Excluiu", "🗑", "#FF6B6B"], ["pay", "Pagamentos", "💰", "#FFD166"], ["undo", "Desfeitas", "↶", "#8FA0AC"]];
  const actType = (a) => a.kind === "undo" || a.kind === "redo" || /^(Desfez|Refez)/.test(a.label) ? "undo" : /^Excluiu/.test(a.label) ? "del" : /^(Criou|Lançou)/.test(a.label) ? "add" : /pago:? não → sim|^Recebeu|^Recebi|pagamento/i.test(a.label + " " + (a.details || []).join(" ")) ? "pay" : "edit";
  const ACT_FIELD_LABELS = Array.from(new Set([...Object.values(ACT_FIELD), ...Object.keys(ACT_FIELD)])).sort((a, b) => b.length - a.length);
  /* "✎ Pedido X: status A → B · pago não → sim" vira partes legíveis */
  const actParse = (line) => {
    const m = /^(✎|＋|🗑)\s(.*)$/.exec(line || "");
    if (!m) return { kind: "txt", text: line };
    if (m[1] !== "✎") { const i = m[2].indexOf(": "); return { kind: m[1] === "＋" ? "add" : "del", ent: i > 0 ? m[2].slice(0, i) : m[2], name: i > 0 ? m[2].slice(i + 2) : "" }; }
    const i = m[2].indexOf(": ");
    const head = i > 0 ? m[2].slice(0, i) : m[2];
    const parts = (i > 0 ? m[2].slice(i + 2) : "").split(" · ").filter(Boolean).map((p) => {
      const k = p.indexOf(" → ");
      if (k < 0) return { field: p };
      const left = p.slice(0, k); let right = p.slice(k + 3), dl = "";
      const dm = /^(.*) \(([+−-].*)\)$/.exec(right); if (dm) { right = dm[1]; dl = dm[2]; }
      const f = ACT_FIELD_LABELS.find((x) => left === x || left.startsWith(x + " "));
      return f ? { field: f, before: left.slice(f.length + 1), after: right, dl } : { field: "", before: left, after: right, dl };
    });
    return { kind: "edit", head, parts };
  };
  const ActDiff = ({ line }) => {
    const d = actParse(line);
    if (d.kind === "txt") return <div>{d.text}</div>;
    if (d.kind === "add") return <div><span className="neo-adtag add">＋ novo</span>{d.ent}: <b>{d.name}</b></div>;
    if (d.kind === "del") return <div><span className="neo-adtag del">🗑 apagado</span>{d.ent}: <b>{d.name}</b></div>;
    return <div><span>{d.head}:</span>{d.parts.map((p, i) => <span key={i} className="neo-adpart">{p.field ? `${p.field} ` : ""}{p.before != null && <React.Fragment><em>{p.before || "—"}</em> → <strong>{p.after || "—"}</strong>{p.dl ? <small> {p.dl}</small> : null}</React.Fragment>}</span>)}</div>;
  };
  const actPreview = (a) => (a.details || []).map((line) => {
    const d = actParse(line);
    if (d.kind === "add") return <span>{d.ent} <b>{d.name}</b> será apagado(a)</span>;
    if (d.kind === "del") return <span>{d.ent} <b>{d.name}</b> volta a existir</span>;
    if (d.kind === "edit") return <span>{d.head}: {d.parts.map((p, i) => <React.Fragment key={i}>{i ? " · " : ""}{p.field ? `${p.field} ` : ""}{p.before != null ? <React.Fragment>volta para <b>{p.before || "—"}</b>{p.dl ? ` (${p.dl.replace(/^[+−-]/, (s) => (s === "+" ? "−" : "+"))})` : ""}</React.Fragment> : "volta como era"}</React.Fragment>)}</span>;
    return <span>{d.text}</span>;
  });

  /* =============================== ORÇAMENTOS ============================== */
  const QUOTE_STYLE = {
    "Pendente": { bg: "var(--t238)", fg: "var(--st-prod)" },
    "Aprovado": { bg: "var(--t88)", fg: "var(--st-ok)" },
    "Recusado": { bg: "var(--t254)", fg: "var(--st-neg)" },
    "Expirado": { bg: "var(--t68)", fg: "var(--st-mut)" },
  };
  const waLink = (quote) => {
    const c = cliMap[quote.clientId];
    const si = data.storeInfo || {};
    const digits = c && c.phone ? String(c.phone).replace(/\D/g, "") : "";
    const first = c && c.name ? c.name.trim().split(" ")[0] : "";
    const items = (quote.items || []).map((it) => {
      const p = projMap[it.projectId];
      return `🔹 ${fmtN(it.qty)}× ${it.desc || (p ? p.name : "Item")}${p && itemColors(p, it.filChoices).length ? ` (${itemColorsText(p, it.filChoices)})` : ""} — ${fmt(num(it.qty) * num(it.unitPrice))}${it.fromStock ? ` ⚡ *${stockTxt(it).toUpperCase()}*` : ""}`;
    }).join("\n");
    const insta = si.instagram ? String(si.instagram).replace("@", "") : "";
    const contact = [si.phone ? `📱 ${si.phone}` : "", insta ? `📸 Instagram: @${insta}` : ""].filter(Boolean).join(" · ");
    const msg = `🧡 *${(si.name || "PrintAR 3D").toUpperCase()}*
_${si.tagline || "suas ideias, impressas em 3D"}_
━━━━━━━━━━━━━━━
📋 *ORÇAMENTO* ${quote.code}

Olá${first ? `, *${first}*` : ""}! 😊 Preparei seu orçamento com todo carinho:

${items}

${num(quote.discount) > 0 ? `🎁 Desconto: −${fmt(quote.discount)}\n` : ""}💰 *TOTAL: ${fmt(quoteTotal(quote))}*
━━━━━━━━━━━━━━━
🚚 Entrega estimada: *${fmtDate(quote.deadline)}*
⏳ Proposta válida até: *${fmtDate(quote.validUntil)}*

Ficou com alguma dúvida? É só responder aqui! 😉
Vamos tirar essa ideia da tela? 🚀${contact ? `\n${contact}` : ""}`;
    return `https://wa.me/${digits ? "55" + digits : ""}?text=${encodeURIComponent(msg)}`;
  };
  /* ---------- v4.49: apoio da aba Orçamentos ---------- */
  const quoteState = (q) => (q.status === "Pendente" && q.validUntil && q.validUntil < todayISO() ? "Expirado" : q.status);
  /* eventos da linha do tempo: gravados sem virar "ação" no histórico */
  const quoteEvent = (q, t) => setDataQuiet((d) => ({ ...d, quotes: (d.quotes || []).map((x) => (x.id === q.id ? { ...x, events: [...(x.events || []), { d: todayISO(), t }] } : x)) }));
  const remindMsg = (q) => {
    const c = cliMap[q.clientId];
    const si = data.storeInfo || {};
    return `Oi, ${firstName(c && c.name)}! Tudo bem? 😊\nPassando para saber se ficou alguma dúvida no orçamento ${q.code} (${fmt(quoteTotal(q))}).${q.validUntil ? `\nEle vale até ${fmtDate(q.validUntil)}.` : ""}\nSe quiser, posso ajustar quantidade, cores ou prazo. É só me chamar!${si.name ? `\n— ${si.name}` : ""}`;
  };
  const Q_EVENT_TXT = { created: "Orçamento criado", pdf: "PDF gerado", wa: "Enviado no WhatsApp", pix: "Arte do PIX gerada", reminder: "Lembrete enviado no WhatsApp", renewed: "Validade renovada", approved: "Aprovado — virou pedido", refused: "Recusado" };
  const Q_TONE = { Pendente: "#F5B544", Aprovado: "#3FD1CE", Recusado: "#FF6B6B", Expirado: "#8FA0AC" };

  /* =============================== FINANCEIRO ============================== */
  const FIN_SRC = { card: { l: "CARTÃO", c: "#6FA0EA", ic: "💳" }, sale: { l: "VENDA", c: "#3FD1CE", ic: "↑" }, recv: { l: "A RECEBER", c: "#FFAA5C", ic: "↑" }, exp: { l: "GASTO", c: "#8FA0AC", ic: "↓" }, fix: { l: "FIXO", c: "#FFD166", ic: "🗓" }, man: { l: "AVULSO", c: "#A88AF0", ic: "✍" } };
  const monthDays = (mk) => new Date(+mk.slice(0, 4), +mk.slice(5, 7), 0).getDate();
  const fixDue = (c, mk) => `${mk}-${String(Math.min(monthDays(mk), num(c.day) || 1)).padStart(2, "0")}`;
  const fixPaid = (c, mk) => (c.paidMonths || []).includes(mk);
  const shiftMonth = (mk, d) => { const x = new Date(mk + "-15T12:00:00"); x.setMonth(x.getMonth() + d); return x.toISOString().slice(0, 7); };
  /* contas fixas que ainda não foram marcadas como pagas, com o próximo vencimento (este mês ou o seguinte) */
  const upcomingFixed = () => {
    const t = todayISO(); const mk = t.slice(0, 7); const nx = shiftMonth(mk, 1);
    return (data.fixedCosts || []).map((c) => {
      const d1 = fixDue(c, mk);
      if (!fixPaid(c, mk)) return { c, due: d1, mk, days: Math.round((new Date(d1 + "T12:00:00") - new Date(t + "T12:00:00")) / 86400000) };
      const d2 = fixDue(c, nx);
      return fixPaid(c, nx) ? null : { c, due: d2, mk: nx, days: Math.round((new Date(d2 + "T12:00:00") - new Date(t + "T12:00:00")) / 86400000) };
    }).filter(Boolean).sort((a, b) => a.days - b.days);
  };
  const monthStatement = (mk) => {
    const rows = [];
    salesOrders.forEach((o) => {
      const c = cliMap[o.clientId];
      /* v5.9: cartão via link entra no dia em que cai na conta, já sem a taxa */
      if (isCard(o) && o.paid) {
        const due = cardDue(o);
        if (monthKey(due) !== mk) return;
        rows.push({ date: due, kind: "in", desc: `Cartão: ${projName(o)} × ${fmtN(o.qty)} · ${num(o.pay.n) || 1}x`, value: cardNet(o), cat: "Vendas", src: "card", title: `${projName(o)} × ${fmtN(o.qty)}${c ? " · " + c.name : ""} · ${num(o.pay.n) || 1}x`, sub: `bruto ${fmt(num(o.price))} · taxa − ${fmt(cardFee(o))} · venda ${fmtDate(o.date).slice(0, 5)}${due > todayISO() ? " · previsto" : ""}` });
        return;
      }
      if (monthKey(o.date) !== mk) return;
      rows.push({ date: o.date, kind: "in", desc: `Venda: ${projName(o)} × ${fmtN(o.qty)}${o.paid ? "" : " (a receber)"}`, value: num(o.price), cat: "Vendas", src: o.paid ? "sale" : "recv", sub: c ? c.name : "Venda sem cliente" });
    });
    data.expenses.filter((e) => monthKey(e.date) === mk).forEach((e) => {
      rows.push({ date: e.date, kind: "out", desc: `${e.category || e.cat || "Gasto"}: ${e.desc || e.name || ""}`, value: num(e.value), cat: e.category || e.cat || "Gastos", src: "exp", title: e.desc || e.name || e.category || "Gasto", sub: `Investimentos · ${e.category || e.cat || "Gasto"}` });
    });
    (data.fixedCosts || []).forEach((c) => {
      rows.push({ date: fixDue(c, mk), kind: "out", desc: `Custo fixo: ${c.name}`, value: num(c.value), cat: "Custos fixos", src: "fix", title: c.name, sub: `Custo fixo · vence dia ${num(c.day) || 1}${fixPaid(c, mk) ? " · pago" : ""}` });
    });
    (data.cashflow || []).filter((e) => monthKey(e.date) === mk).forEach((e) => {
      rows.push({ date: e.date, kind: e.kind, desc: e.desc, value: num(e.value), cat: e.cat || "Lançamento manual", manual: e, src: "man", title: e.desc, sub: `Lançamento avulso${e.cat ? " · " + e.cat : ""}` });
    });
    rows.sort((a, b) => (a.date || "") < (b.date || "") ? -1 : 1);
    const inn = rows.filter((r) => r.kind === "in").reduce((s, r) => s + r.value, 0);
    const out = rows.filter((r) => r.kind === "out").reduce((s, r) => s + r.value, 0);
    return { rows, inn, out, saldo: inn - out };
  };

  /* ============================== CONTABILIDADE ============================ */
  /* ====================== CATÁLOGO INTERATIVO (HTML) ====================== */
  const ytId = (url) => {
    if (!url) return "";
    const m = String(url).match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{6,20})/);
    return m ? m[1] : "";
  };
  const downloadFile = (name, content, mime) => {
    const blob = new Blob([content], { type: mime || "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  };
  const buildInteractiveCatalog = (ids) => {
    const si = data.storeInfo || {};
    const digits = si.phone ? String(si.phone).replace(/\D/g, "") : "";
    const insta = si.instagram ? String(si.instagram).replace("@", "") : "";
    const chosen = ids.map(catEntry).filter(Boolean); /* respeita a ordem escolhida (projetos e kits) */
    const escH = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const dotH = (c, sz) => '<span title="' + escH(c.name) + '" style="display:inline-block;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:' + escH(c.hex || "#9AA5A5") + ';border:1.5px solid rgba(0,0,0,.25)"></span>';
    const products = chosen.map((p) => {
      const kitTag = p.kit ? '<span style="background:#F47A20;color:#fff;border-radius:999px;padding:1px 7px;font-size:10px;font-weight:700;margin-right:5px">KIT</span>' : "";
      const colorsCard = p.colors.length ? '<div class="cols"><div class="colt">Cores disponíveis:</div><div class="cold">' + p.colors.map((c) => '<div class="colr">' + escH(c.name) + dotH(c, 12) + '</div>').join("") + '</div></div>'
        : p.colorsNote ? '<div class="cols"><div class="colt">' + escH(p.colorsNote) + '</div></div>' : "";
      const colorsDet = p.colors.length ? '<div class="colsd"><div class="colt">Cores disponíveis:</div><div class="coldd">' + p.colors.map((c) => '<div class="colr">' + escH(c.name) + dotH(c, 15) + '</div>').join("") + '</div></div>'
        : p.colorsNote ? '<div class="colsd"><div class="colt">🎨 ' + escH(p.colorsNote) + '</div></div>' : "";
      const kitDet = p.kit && p.items ? '<div class="kitc"><b>Contém:</b> ' + escH(p.items) + (p.savings > 0 ? '<div class="econ">economize ' + fmt(p.savings) + '</div>' : '') + '</div>' : "";
      return {
        n: p.name, c: p.niches.join(" · "), d: p.desc || "",
        pr: p.price ? fmt(p.price) : "Sob consulta 💬",
        prn: p.price ? +p.price.toFixed(2) : 0,
        ph: [p.image, ...(p.gallery || [])].filter(Boolean),
        xt: kitTag, xc: colorsCard + (p.savings > 0 ? '<div class="econ">economize ' + fmt(p.savings) + '</div>' : ''), xd: kitDet + colorsDet,
      };
    });
    const json = JSON.stringify(products).replace(/</g, "\\u003c");
    const staticCards = products.map((pp, i) => {
      return '<a class="card" data-i="' + i + '" href="#d3d-' + i + '">' +
        '<div class="ph">' + (pp.ph[0] ? '<img loading="lazy" src="' + pp.ph[0] + '" alt="' + escH(pp.n) + '">' : '<span style="color:#4A5559;font-size:34px">📦</span>') + '</div>' +
        '<div class="inf"><div class="nm">' + pp.xt + escH(pp.n) + '</div>' + (pp.c ? '<div class="nc">' + escH(pp.c) + '</div>' : '') + '<div class="pz">' + pp.pr + '</div>' + pp.xc +
        '</div></a>';
    }).join("\n");
    const SC = "</scr" + "ipt>";
    return [
'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">',
'<meta name="viewport" content="width=device-width, initial-scale=1">',
'<title>Catálogo — ' + (si.name || "PrintAR 3D") + '</title>',
'<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">',
'<style>',
'*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,sans-serif;background:#F3F6F6;color:#22302F}',
'.ribbon{height:5px;background:linear-gradient(90deg,#0D8B8A 0%,#0D8B8A 62%,#F47A20 62%,#F47A20 100%)}',
'header{background:#000;padding:24px 18px 20px;text-align:center}',
'header img{max-width:360px;width:72%;height:auto;display:inline-block}',
'header h1{font-family:"Space Grotesk",sans-serif;color:#fff;font-size:24px;margin-top:10px}header h1 span{color:#F47A20}',
'header p{color:#7CC7C9;font-size:11.5px;text-transform:uppercase;letter-spacing:.1em;margin-top:3px}',
'.contact{display:flex;gap:14px;justify-content:center;margin-top:12px;flex-wrap:wrap}',
'.contact a{color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);padding:7px 14px;border-radius:999px;font-size:12.5px;font-weight:600;text-decoration:none}',
'.search{max-width:960px;margin:16px auto 0;padding:0 14px}',
'.search input{width:100%;padding:12px 16px;border-radius:12px;border:1.5px solid #D3DEDE;font:400 14px Inter,sans-serif;outline:none;background:#fff}',
'.search input:focus{border-color:#0D8B8A}',
'.grid{max-width:960px;margin:14px auto 30px;padding:0 14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px}',
'.card{background:#fff;border-radius:14px;overflow:hidden;border:1px solid #E3EAEA;cursor:pointer;transition:transform .12s,box-shadow .12s;display:block;text-decoration:none;color:#22302F}',
'.card:active{transform:scale(.97)}.card:hover{box-shadow:0 8px 22px rgba(10,52,55,.12)}',
'.card .ph{aspect-ratio:1;background:#EAF1F0;display:grid;place-items:center;position:relative;overflow:hidden}',
'.card .ph img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block;margin:auto}',
'.card .ph .vid{position:absolute;top:8px;right:8px;background:rgba(10,52,55,.82);color:#fff;border-radius:999px;padding:3px 9px;font-size:10.5px;font-weight:700}',
'.card .inf{padding:9px 11px 11px}',
'.card .nm{font-family:"Space Grotesk",sans-serif;font-weight:600;font-size:13.5px;line-height:1.25}',
'.card .nc{color:#78898A;font-size:10.5px;margin-top:2px}',
'.card .pz{color:#0A6E6D;font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:15px;margin-top:5px}',
'.ov{position:fixed;inset:0;background:rgba(8,38,40,.72);z-index:50;display:none;overflow-y:auto;padding:18px 12px}',
'.ov.on{display:block}',
'.sheet{background:#fff;border-radius:18px;max-width:520px;margin:0 auto;overflow:hidden;position:relative}',
'.sheet .x{position:absolute;top:12px;right:12px;z-index:5;width:34px;height:34px;border-radius:50%;background:rgba(10,52,55,.78);color:#fff;border:none;font-size:17px;cursor:pointer}',
'.car{position:relative;aspect-ratio:1;background:#EAF1F0}',
'.car img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:none;margin:auto}.car img.on{display:block}',
'.car .nv{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.9);border:1px solid #D3DEDE;font-size:17px;cursor:pointer;color:#0A6E6D}',
'.car .pv{left:10px}.car .nx{right:10px}',
'.dots{position:absolute;bottom:10px;left:0;right:0;display:flex;gap:6px;justify-content:center}',
'.dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.55);border:1px solid rgba(10,52,55,.3)}',
'.dots i.on{background:#F47A20}',
'.det{padding:16px 18px 20px}',
'.det .nc{color:#B35A00;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em}',
'.det h2{font-family:"Space Grotesk",sans-serif;font-size:21px;margin-top:3px}',
'.det .ds{color:#56686B;font-size:13.5px;line-height:1.65;margin-top:8px}',
'.det .pz{color:#0A6E6D;font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:26px;margin-top:12px}',
'.det .pz small{color:#78898A;font:400 11.5px Inter,sans-serif}',
'.vwrap{margin-top:14px;border-radius:12px;overflow:hidden;aspect-ratio:16/9;background:#000}',
'.vwrap iframe{width:100%;height:100%;border:none}',
'.wa{display:flex;align-items:center;justify-content:center;gap:8px;background:#25D366;color:#fff;font-weight:700;font-size:15px;border-radius:12px;padding:14px;margin-top:16px;text-decoration:none}',
'.wa:active{filter:brightness(.92)}',
'footer{text-align:center;color:#8A9B9C;font-size:11.5px;padding:18px 14px 30px}',
'.empty{text-align:center;color:#78898A;padding:40px 14px;display:none}',
'.vfc{position:relative;width:100%;height:100%;cursor:pointer}',
'.vfc img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block;margin:auto}',
'.vfc .vpb{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.28)}',
'.vfc .vpb i{width:62px;height:44px;background:#FF0000;border-radius:11px;display:grid;place-items:center;color:#fff;font-style:normal;font-size:19px}',
'.qty{display:flex;align-items:center;gap:0;border:1.5px solid #D3DEDE;border-radius:12px;overflow:hidden;width:max-content}',
'.qty button{width:42px;height:44px;border:none;background:#F2F7F7;color:#0A6E6D;font-size:19px;font-weight:700;cursor:pointer}',
'.qty span{min-width:46px;text-align:center;font-weight:700;font-size:16px}',
'.addc{display:flex;align-items:center;justify-content:center;gap:8px;background:#F47A20;color:#fff;font-weight:700;font-size:15px;border-radius:12px;padding:14px;margin-top:12px;border:none;width:100%;cursor:pointer}',
'.addc:active{filter:brightness(.92)}',
'.cartfab{position:fixed;right:16px;bottom:16px;z-index:40;width:60px;height:60px;border-radius:50%;background:#202124;color:#fff;border:none;font-size:24px;cursor:pointer;box-shadow:0 8px 24px rgba(8,40,40,.4);display:none;place-items:center}',
'.cartfab.on{display:grid}',
'.cartfab b{position:absolute;top:-4px;right:-4px;background:#F47A20;color:#fff;border-radius:999px;min-width:24px;height:24px;display:grid;place-items:center;font-size:12.5px}',
'.chatfab{position:fixed;left:14px;bottom:16px;z-index:40;background:#25D366;color:#fff;font-weight:700;font-size:13.5px;padding:13px 17px;border-radius:999px;text-decoration:none;box-shadow:0 8px 24px rgba(18,140,74,.45);display:flex;align-items:center;gap:7px}',
'.chatfab:active{filter:brightness(.92)}',
'.pd{display:none;position:fixed;inset:0;background:rgba(8,38,40,.72);z-index:60;overflow-y:auto;padding:18px 12px}',
'.pd:target{display:block}',
'.pdsheet{background:#fff;border-radius:18px;max-width:520px;margin:0 auto;overflow:hidden;position:relative}',
'.pdx{position:absolute;top:12px;right:12px;z-index:5;width:34px;height:34px;border-radius:50%;background:rgba(10,52,55,.78);color:#fff;display:grid;place-items:center;font-size:16px;text-decoration:none}',
'.pdimg{width:100%;display:block}',
'.pdback{display:block;text-align:center;color:#78898A;font-size:13px;margin-top:12px;text-decoration:none}',
'.crow{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #EEF2F2}',
'.crow .ci{flex:1;min-width:0}.crow .cn{font-weight:600;font-size:13.5px}.crow .cs{color:#0A6E6D;font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:14px;margin-top:2px}',
'.crow .cq{display:flex;align-items:center;gap:8px}.crow .cq button{width:30px;height:30px;border-radius:8px;border:1.5px solid #D3DEDE;background:#fff;color:#0A6E6D;font-weight:700;cursor:pointer}',
'.crow .rm{background:none;border:none;color:#C43A3A;font-size:16px;cursor:pointer}',
'.ctot{display:flex;justify-content:space-between;align-items:center;padding:14px 0 4px;font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:19px}',
'.ctot span{color:#0A6E6D}',
'.cols{margin-top:6px}.colt{font-size:11px;font-weight:600;color:#64787A;margin-bottom:3px}.cold{display:flex;flex-direction:column;gap:3px;align-items:flex-start}',
'.colr{display:flex;align-items:center;gap:6px;font-size:11.5px;color:#45565A;white-space:nowrap}',
'.colsd{margin-top:12px}.coldd{display:flex;flex-direction:column;gap:5px;align-items:flex-start}.colsd .colr{font-size:13px}',
'.kitc{margin-top:10px;font-size:13px;color:#45565A;background:#F2F7F7;border-radius:10px;padding:8px 10px}.econ{font-size:11.5px;font-weight:700;color:#B35A00;margin-top:3px}',
'</style></head><body>',
'<div class="ribbon"></div>',
'<header>',
'<img src="' + LOGO_WIDE + '" alt="PrintAR 3D">',
'<div class="contact">',
(digits ? '<a href="https://wa.me/55' + digits + '">📱 WhatsApp</a>' : ''),
(insta ? '<a href="https://instagram.com/' + insta + '">📸 Instagram: @' + insta + '</a>' : ''),
'</div></header>',

'<noscript><div style="max-width:960px;margin:10px auto 0;padding:10px 14px;background:#F2F7F7;border:1px solid #C9E2E2;border-radius:10px;color:#335558;font-size:12.5px">💡 Toque em um produto para ver as fotos e pedir pelo WhatsApp. Para montar um pedido com vários itens no carrinho, abra este catálogo no navegador.</div></noscript>',
'<div class="grid" id="grid">',
staticCards,
'</div>',
products.map((pp, i) => {
  const waHref = "https://wa.me/55" + digits + "?text=" + encodeURIComponent("Olá! 😊 Vi o catálogo e tenho interesse em: " + pp.n);
  return '<div class="pd" id="d3d-' + i + '"><div class="pdsheet">' +
    '<a class="pdx" href="#voltar">✕</a>' +
    pp.ph.map((im) => '<img class="pdimg" loading="lazy" src="' + im + '" alt="' + escH(pp.n) + '">').join("") +
    '<div class="det">' + (pp.c ? '<div class="nc">' + escH(pp.c) + '</div>' : '') +
    '<h2>' + escH(pp.n) + '</h2>' +
    (pp.d ? '<div class="ds">' + escH(pp.d) + '</div>' : '') +
    '<div class="pz">' + pp.pr + ' <small>valor de referência</small></div>' + pp.xd +
    '<a class="wa" href="' + waHref + '">💬 Pedir pelo WhatsApp</a>' +
    '<a class="pdback" href="#voltar">← Voltar ao catálogo</a>' +
    '</div></div></div>';
}).join("\n"),

'<div class="ov" id="ov" onclick="if(event.target===this)closeOv()"><div class="sheet" id="sheet"></div></div>',
'<div class="ov" id="cov" onclick="if(event.target===this)closeCart()"><div class="sheet" id="csheet" style="padding:18px"></div></div>',
'<button class="cartfab" id="fab" onclick="openCart()">🛒<b id="fabn">0</b></button>',
(digits ? '<a class="chatfab" href="https://wa.me/55' + digits + '?text=' + encodeURIComponent('Olá! Vim pelo catálogo da ' + (si.name || 'PrintAR 3D') + ' 😊') + '">💬 Falar com a ' + (si.name || 'PrintAR 3D') + '</a>' : ''),
'<footer>Catálogo gerado em ' + fmtDate(todayISO()) + ' · ' + (si.name || "PrintAR 3D") + (si.city ? ' · ' + si.city : '') + '</footer>',
'<script>',
'var P=' + json + ';',
'var WA="' + digits + '";var CUR=0;',
'function esc(s){var d=document.createElement("div");d.textContent=s||"";return d.innerHTML}',
'document.querySelectorAll(".card").forEach(function(c){c.addEventListener("click",function(ev){ev.preventDefault();openOv(+c.getAttribute("data-i"))})});',
'document.querySelectorAll(".pd").forEach(function(d){d.style.display="none"});',
'function openOv(i){var p=P[i];CUR=0;PQ=1;',
'var h="<button class=x onclick=closeOv()>✕</button>";',
'if(p.ph.length){h+="<div class=car>";p.ph.forEach(function(im,j){h+="<img src=\'"+im+"\'"+(j===0?" class=on":"")+">"});',
'if(p.ph.length>1){h+="<button class=\'nv pv\' onclick=\'mv(-1)\'>‹</button><button class=\'nv nx\' onclick=\'mv(1)\'>›</button><div class=dots>";',
'p.ph.forEach(function(_,j){h+="<i"+(j===0?" class=on":"")+"></i>"});h+="</div>"}h+="</div>"}',
'h+="<div class=det>"+(p.c?"<div class=nc>"+esc(p.c)+"</div>":"")+"<h2>"+esc(p.n)+"</h2>";',
'if(p.d)h+="<div class=ds>"+esc(p.d)+"</div>";',
'h+="<div class=pz>"+p.pr+" <small>valor de referência</small></div>";',
'if(p.xd)h+=p.xd;',

'h+="<div style=\'display:flex;gap:12px;align-items:center;margin-top:16px\'><div class=qty><button onclick=\'chQ(-1)\'>−</button><span id=pq>1</span><button onclick=\'chQ(1)\'>+</button></div><span style=\'color:#78898A;font-size:12.5px\'>quantidade</span></div>";',
'h+="<button class=addc onclick=\'addCart("+i+")\'>🛒 Adicionar ao carrinho</button>";',
'if(WA)h+="<a class=wa style=\'margin-top:10px\' href=\'https://wa.me/55"+WA+"?text="+encodeURIComponent("Olá! 😊 Vi o catálogo e tenho interesse em: "+p.n)+"\'>💬 Ou pedir só este pelo WhatsApp</a>";',
'h+="</div>";',
'document.getElementById("sheet").innerHTML=h;document.getElementById("ov").classList.add("on");document.body.style.overflow="hidden"}',
'function closeOv(){document.getElementById("ov").classList.remove("on");document.body.style.overflow=""}',
'function mv(d){var ims=document.querySelectorAll(".car img");var ds=document.querySelectorAll(".dots i");if(!ims.length)return;',
'ims[CUR].classList.remove("on");if(ds[CUR])ds[CUR].classList.remove("on");CUR=(CUR+d+ims.length)%ims.length;',
'ims[CUR].classList.add("on");if(ds[CUR])ds[CUR].classList.add("on")}',

'var CART={};try{CART=JSON.parse(localStorage.getItem("printar3d-cart")||"{}")}catch(e){CART={}}',
'var PQ=1;function chQ(d){PQ=Math.max(1,PQ+d);var s=document.getElementById("pq");if(s)s.textContent=PQ}',
'function svCart(){try{localStorage.setItem("printar3d-cart",JSON.stringify(CART))}catch(e){}updFab()}',
'function cartN(){var n=0;for(var k in CART)n+=CART[k].q;return n}',
'function updFab(){var n=cartN();var f=document.getElementById("fab");document.getElementById("fabn").textContent=n;f.classList.toggle("on",n>0)}',
'function addCart(i){var p=P[i];if(!CART[p.n])CART[p.n]={n:p.n,pr:p.prn,q:0};CART[p.n].q+=PQ;svCart();closeOv();openCart()}',
'function fmtBR(v){return "R$ "+v.toFixed(2).replace(".",",")}',
'function openCart(){var h="<button class=x onclick=closeCart()>✕</button><h2 style=\'font-family:Space Grotesk,sans-serif;margin:4px 0 8px\'>🛒 Meu pedido</h2>";var tot=0;var any=false;',
'var hasUnp=false;for(var k in CART){var it=CART[k];if(it.q<=0)continue;any=true;if(it.pr>0)tot+=it.pr*it.q;else hasUnp=true;',
'h+="<div class=crow><div class=ci><div class=cn>"+esc(it.n)+"</div><div class=cs>"+(it.pr>0?it.q+" × "+fmtBR(it.pr)+" = "+fmtBR(it.pr*it.q):"valor a combinar 💬")+"</div></div>"+',
'"<div class=cq><button onclick=\'cq(\\""+encodeURIComponent(k)+"\\",-1)\'>−</button><b>"+it.q+"</b><button onclick=\'cq(\\""+encodeURIComponent(k)+"\\",1)\'>+</button></div>"+',
'"<button class=rm onclick=\'rmC(\\""+encodeURIComponent(k)+"\\")\'>🗑</button></div>"}',
'if(!any)h+="<div style=\'color:#78898A;text-align:center;padding:26px 8px\'>Seu carrinho está vazio.<br>Toque em um produto e adicione! 😊</div>";',
'else{if(tot>0)h+="<div class=ctot>"+(hasUnp?"Total parcial estimado":"Total estimado")+" <span>"+fmtBR(tot)+"</span></div>";',
'var msg="🛒 *NOVO PEDIDO — Catálogo*\\n\\n";for(var k2 in CART){var t=CART[k2];if(t.q>0)msg+="🔹 "+t.q+"× "+t.n+" — "+(t.pr>0?fmtBR(t.pr*t.q):"(valor a combinar)")+"\\n"}',
'if(tot>0)msg+="\\n💰 *"+(hasUnp?"Total parcial estimado":"Total estimado")+": "+fmtBR(tot)+"*";',
'msg+="\\n\\nPode confirmar meu pedido? 😊";',
'if(WA)h+="<a class=wa href=\'https://wa.me/55"+WA+"?text="+encodeURIComponent(msg)+"\'>💬 Enviar pedido pelo WhatsApp</a>";',
'h+="<div style=\'color:#8A9B9C;font-size:11px;text-align:center;margin-top:8px\'>Valores de referência — confirmamos tudo pelo WhatsApp 😉</div>"}',
'document.getElementById("csheet").innerHTML=h;document.getElementById("cov").classList.add("on");document.body.style.overflow="hidden"}',
'function closeCart(){document.getElementById("cov").classList.remove("on");document.body.style.overflow=""}',
'function cq(k,d){k=decodeURIComponent(k);if(!CART[k])return;CART[k].q+=d;if(CART[k].q<=0)delete CART[k];svCart();openCart()}',
'function rmC(k){k=decodeURIComponent(k);delete CART[k];svCart();openCart()}',
'function openOv2(i){PQ=1;openOv(i)}',
'updFab();',
SC,
'</body></html>'].join("\n");
  };

  /* ============================ PIX (v4.38) ============================ */
  const storePix = () => { const si = data.storeInfo || {}; const p = si.pix || {}; return { type: p.type || "cnpj", key: p.key || "", name: p.name || si.name || "", city: p.city || String(si.city || "").split(/\s*[-/]\s*/)[0] }; };
  /* ===================== v5.30: preços automáticos (Onde comprar) ===================== */
  const [precosAuto, setPrecosAuto] = useState({});
  const [precosSt, setPrecosSt] = useState(null);      /* { ml, ml_desde, client_id } ou null (sem nuvem / robô não instalado) */
  const [precosBusy, setPrecosBusy] = useState(false);
  const precosNuvem = PRECOS_AUTO && !!(sb && session && cloudId);
  const precosAtualizar = async () => { try { setPrecosAuto(await precosLer()); } catch (e) { /* tabela ainda não criada */ } };
  useEffect(() => {
    if (!precosNuvem) return;
    let vivo = true;
    (async () => {
      const q = new URLSearchParams(location.search);
      if (q.get("state") === ML_STATE && q.get("code")) {
        /* voltou do login do Mercado Livre: troca o código pelas chaves e limpa o endereço */
        try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) { /* sem histórico */ }
        try { await precosChamar({ acao: "ligar_ml", code: q.get("code"), redirect_uri: mlVolta() }); notify("Mercado Livre ligado ✓ Os preços já foram conferidos."); }
        catch (e) { notify("Não consegui ligar o Mercado Livre: " + e.message); }
      }
      try { const st = await precosChamar({ acao: "status" }); if (vivo) setPrecosSt(st); } catch (e) { if (vivo) setPrecosSt(null); }
      if (vivo) precosAtualizar();
    })();
    return () => { vivo = false; };
  }, [precosNuvem, cloudId]);
  const conferirPrecos = async () => {
    if (precosBusy) return;
    setPrecosBusy(true);
    try { const r = await precosChamar({ acao: "conferir" }); await precosAtualizar(); notify(r.erro ? "Não consegui conferir: " + r.erro : `Preços conferidos: ${r.lidos || 0} de ${r.links || 0} link(s)`); }
    catch (e) { notify("Não consegui conferir agora: " + e.message); }
    setPrecosBusy(false);
  };
  const openPix = (ref, clientId, valor) => {
    if (!pixReady(storePix())) { notify("Cadastre o PIX em Configurações → Dados da empresa."); return; }
    setModal({ type: "pix", ref, clientId, valor: num(valor) });
  };

  /* ===================== MOVIMENTAÇÕES DE PRODUTO ===================== */
  const MOVE_STYLE = {
    in: { icon: "➕", color: "#0A6E6D", bg: "#E1F1F1" },
    out: { icon: "➖", color: "var(--t283)", bg: "#F9E7E7" },
    direct: { icon: "⟶", color: "#B35A00", bg: "#FFF4E8" },
  };

  /* ---------- painel de armazenamento (Configuracoes) ---------- */
  const LS_LIMITE = 5 * 1024 * 1024;   

  const CFG_SECS = [
    ["empresa", "🏢", "Empresa e PIX"], ["pagamentos", "💳", "Pagamentos"], ["usuarios", "👥", "Usuários e acesso"], ["impressoras", "🖨", "Impressoras"], ["comando", "🎛", "Central de Comando"], ["aparencia", "🌗", "Aparência"], ["custos", "💲", "Custos e preços"],
    ["canais", "🛒", "Canais de venda"], ["alertas", "🔔", "Alertas e prazos"], ["listas", "🏷", "Listas"], ["backup", "💾", "Backup e dados"], ["perigo", "⚠", "Zona de perigo"], ["sobre", "ℹ", "Sobre"],
  ];
  const CFG_INDEX = [
    ["Nome da empresa", "empresa"], ["Slogan", "empresa"], ["CNPJ / CPF", "empresa"], ["WhatsApp / Telefone", "empresa"], ["E-mail", "empresa"], ["Instagram", "empresa"], ["Endereço", "empresa"], ["Cidade / UF", "empresa"],
    ["PIX · chave, tipo, favorecido", "empresa"], ["Cartão via link · maquininha (Mercado Pago)", "pagamentos", "cardName"], ["Cartão · dias para cair na conta", "pagamentos", "cardDays"], ["Cartão · taxa por venda", "pagamentos", "cardSaleFee"], ["Cartão · taxas do parcelamento 1x a 12x", "pagamentos", "cardRate1"], ["Usuários e acesso · aprovar esposa, sócio, funcionário", "usuarios"], ["Impressoras · cadastrar, editar, manutenção", "impressoras"], ["Aparência · tema escuro ou claro", "aparencia"], ["Seu nome (saudação)", "comando", "ownerName"], ["Meta de faturamento do mês", "comando", "monthlyGoal"],
    ["Valor do kWh (energia)", "custos", "kwhPrice"], ["Taxa de falha", "custos", "failureRate"], ["Valor da sua hora de trabalho", "custos", "laborRate"], ["Margem de lucro padrão", "custos", "defaultMargin"], ["Margem de manutenção", "custos", "maintMarginPct"], ["Vida útil padrão da impressora", "custos", "printerLifeH"],
    ["Margem revendedor (%)", "canais", "resaleMultiplier"], ["Margem consumidor final (%) · preço FINAL", "canais", "finalMultiplier"], ["Taxa Shopee", "canais", "shopeeFeePct"], ["Taxa Mercado Livre clássico", "canais", "mlClassicFeePct"], ["Taxa Mercado Livre premium", "canais", "mlPremiumFeePct"], ["Taxa TikTok Shop", "canais", "tiktokFeePct"],
    ["Alerta de estoque baixo (filamento)", "alertas", "lowStockG"], ["Manutenção a cada (h)", "alertas", "maintEveryH"], ["Horas de impressão por dia", "alertas", "prodHoursPerDay"], ["Validade padrão do orçamento", "alertas", "quoteValidityDays"],
    ["Categorias de gastos", "listas"], ["Tipos de filamento", "listas"], ["Nichos de mercado", "listas"], ["Backup · exportar, importar, restaurar", "backup"], ["Armazenamento e fotos", "backup"], ["Apagar todos os dados", "perigo"], ["Versão do app", "sobre"],
  ];
  const CFG_UI = { sec: "empresa" };

  /* etapa 2: tudo que as telas usam do App, entregue pelo contexto (ver contexto.jsx) */
  const appCtx = { site, saveState, NAV_ALL, precosAuto, precosSt, precosBusy, precosNuvem, conferirPrecos, desgasteEntre, equipValorEm, canDel, canMoney, canTab, perm, ACT_CAT_COL, ACT_CAT_IC, ACT_FILTERS, ACT_TYPES, AG_DRAG, ActDiff, CC_DRAG, CFG_INDEX, CFG_SECS, CFG_UI, ECAT_COLOR, ECAT_ICON, FIN_SRC, GIFT_GROUPS, ITEM_SORTS, InfoTip, KANBAN_COLS, LS_LIMITE, LayerBar, MOVE_STYLE, PEN_DRAG, QUEUE_VIEW, Q_EVENT_TXT, Q_TONE, RDelta, REP_TILES, STOCK_CATS, Switch, actPreview, actRef, actType, activeProjects, addFails, addNiche, animPref, assistantTips, availableQty, backlogHours, buildInteractiveCatalog, cardCfg, cardDue, cardFee, cardNet, cardWaitList, cardWaitTotal, cardWaiting, catEntry, ccSendTo, changeProductStock, changeTheme, clampRange, cliMap, clientOrders, cloudId, cobrarMsg, colorName, comebackMsg, data, daysSince, daysUntil, delItem, destPill, downloadFile, estimateDeadline, exportBackup, failCostOf, filCostPerPiece, filMap, filOptionsFor, filPerG, finishQuick, firstName, fixDue, fixPaid, fmtDM, fmtDur, giftFilterText, giftReport, heldFor, heldSales, importBackup, importRef, isDone, isHeld, isPartsProj, isPrintingNow, isSale, itemColors, itemColorsLine, itemColorsText, itemFilterText, itemReport, kitCost, kitItemsText, kitLines, kitMap, kitReady, kitSum, last6, lateOrders, logAs, lowMaterials, lowStock, maintDue, marginTone, matMap, materialMovement, modal, monthDays, monthFixedTotal, monthHours, monthProfit, monthRevenue, monthStatement, newPay, nextQuoteCode, notify, oldestStockDate, openPix, orderFilaments, orderPrinterHours, orderType, orderUnitCost, parallelFinishHours, partFils, partPrinted, partPrinterOf, payBox, payFinal, payLabel, pendingOrdersList, piecesPrinted, printedOf, printerJob, printerPayback, printerQueue, printerUsage, printingJob, prodHistory, prodQty, profile, profitLine, projColors, projFilaments, projMap, projName, projOwnColors, projSlots, projWallHours, qComplete, qDone, qKeys, qName, qPart, qPrinter, qRemain, qUse, quoteEvent, quoteHours, quoteState, quoteTotal, realProfit, refPrice, registerPrint, registerQuick, remindMsg, removeFail, removePrint, removeQPrint, reservedQty, restoreInternal, salesOrders, saveItem, sellFromStock, session, setAnimPref, setData, setDataQuiet, setModal, setOfflineMode, setOrderStatus, setProfile, setQuoteStatus, setRecoveryMode, setTab, shiftMonth, startPrinting, startQuickPart, statusMsg, statusSel, stockTotal, stockTxt, stopPrinting, stopQuickPart, storePix, tdMono, thR, theme, thisMonth, undoAction, unpaidSales, up, upcomingFixed, waLink, waOpen };
  /* cada abertura de janela ganha uma chave propria: abrir outra janela do mesmo tipo comeca do zero */
  const modalKey = modal ? (modal.__k || (modal.__k = uid())) : "none";
  if (sb && recoveryMode) return <AppCtx.Provider value={appCtx}><ResetPasswordScreen /></AppCtx.Provider>;
  if (sb && authChecked && !session && !offlineMode) return <AppCtx.Provider value={appCtx}><Login /></AppCtx.Provider>;
  if (sb && session && !offlineMode && profileChecked && profile && profile.approved === false && !profile.is_admin) return <AppCtx.Provider value={appCtx}><PendingApprovalScreen /></AppCtx.Provider>;

  return (
    <AppCtx.Provider value={appCtx}>
    <div style={{ minHeight: "100vh", background: "var(--t9)", fontFamily: "Inter,sans-serif", color: "var(--t36)" }}>
      <div className="neo-bg no-print" /><div className="neo-scan no-print" />
      <aside className="app-aside" style={{ position: "fixed", top: saveState.ok ? 0 : 64, left: 0, bottom: 0, width: 216, background: "var(--t28)", display: "flex", flexDirection: "column", zIndex: 20, overflowY: "auto" }}>
        <div className="neo-brand">
          <img src={THEME.cur === "light" ? LOGO_NAV_L : LOGO_NAV} alt="PrintAR 3D" />
          <small><span>CENTRAL DE COMANDO</span><b>v{APP_VERSION}</b></small>
        </div>
        <nav style={{ flex: 1, padding: "10px 8px 16px" }}>
          {NAV.map((g) => (
            <div key={g.group} style={{ marginBottom: 10 }}>
              <div style={{ font: "700 9.5px Inter,sans-serif", color: "var(--t268)", textTransform: "uppercase", letterSpacing: ".12em", padding: "8px 10px 5px" }}>{g.group}</div>
              {g.items.map((t) => (
                <button key={t.id} title={t.hint} className={"neo-nav-btn" + (tab === t.id ? " on" : "") + (t.action ? " bk" : "")} onClick={() => (t.action ? t.action() : setTab(t.id))} style={{
                  display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "8.5px 10px", cursor: "pointer",
                  background: "none", border: "none", borderRadius: 9, textAlign: "left",
                  font: "500 13px Inter,sans-serif", color: "var(--t293)", marginBottom: 2,
                }}>
                  <t.icon size={15} /><span style={{ flex: 1 }}>{t.label}</span>
                  {t.dot && <span className="neo-dot" />}
                  {!!t.badge && <span style={{ background: "#F47A20", color: "#fff", borderRadius: 999, padding: "1px 7px", font: "700 10.5px Inter,sans-serif" }}>{t.badge}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div style={{ padding: "10px 14px 14px", borderTop: "1px solid rgba(255,255,255,.08)", font: "400 10.5px Inter,sans-serif", color: "var(--t268)" }}>
          {canInstall && <button className="neo-install" onClick={installApp}><DownloadIc size={14} />Instalar o app</button>}
          <SaveBadge state={saveState} />
          {sb && session ? <span>Conectado: {session.user.email}<br /><a onClick={async () => { await sb.auth.signOut(); }} style={{ color: "var(--t294)", cursor: "pointer" }}>Sair</a> · Colíder · MT — v{APP_VERSION}</span> : <span>{offlineMode ? "Offline · " : ""}Colíder · MT — v{APP_VERSION}</span>}
        </div>
      </aside>

      {!saveState.ok && (
        <div className="no-print" style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 9000,
          display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
          background: "#7A1F1C", borderBottom: "2px solid var(--t275)", padding: "11px 18px",
          font: "600 13.5px Inter,sans-serif", color: "var(--t295)", boxShadow: "0 4px 18px var(--t189)",
        }}>
          <span style={{ fontSize: 17 }}>⛔</span>
          <span style={{ flex: 1, minWidth: 260 }}>
            SEUS DADOS NÃO ESTÃO SENDO SALVOS NESTE NAVEGADOR.
            <span style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t296)", display: "block" }}>
              {saveState.err} Tudo que você lançar agora se perde ao fechar a aba. Exporte um backup AGORA e abra o arquivo em outro navegador.
            </span>
          </span>
          <Btn kind="orange" onClick={exportBackup}><DownloadIc size={15} />Baixar backup agora</Btn>
        </div>
      )}
      {/* v5.0: barra de navegação embaixo no celular */}
      <nav className="neo-mnav no-print" aria-label="Navegação">
        {[["dash"], ["pen"], ["ped"], ["orc"]].map(([id]) => { const t = NAV.flatMap((g) => g.items).find((x) => x.id === id); if (!t) return null; return (
          <button key={id} className={"neo-mnav-b" + (tab === id && !moreOpen ? " on" : "")} data-mtab={id} onClick={() => { setMoreOpen(false); setTab(id); window.scrollTo(0, 0); }}>
            <span className="ic"><t.icon size={20} />{!!t.badge && <em>{t.badge > 99 ? "99+" : t.badge}</em>}</span><span className="lb">{t.label}</span>
          </button>
        ); })}
        <button className={"neo-mnav-b" + (moreOpen || !["dash", "pen", "ped", "orc"].includes(tab) ? " on" : "")} data-mtab="mais" onClick={() => setMoreOpen((v) => !v)}>
          <span className="ic"><LayoutDashboard size={20} style={{ display: "none" }} /><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>{needBackup && <em className="dot" />}</span><span className="lb">Mais</span>
        </button>
      </nav>
      {moreOpen && (
        <div className="neo-msheet-bg no-print" onClick={() => setMoreOpen(false)}>
          <div className="neo-msheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Todas as áreas">
            <div className="grab" />
            {NAV.map((g) => (
              <div key={g.group} className="grp">
                <div className="gt">{g.group}</div>
                <div className="gi">
                  {g.items.map((t) => (
                    <button key={t.id} data-mtab={t.id} className={tab === t.id ? "on" : ""} onClick={() => { setMoreOpen(false); if (t.action) t.action(); else { setTab(t.id); window.scrollTo(0, 0); } }}>
                      <span className="ic"><t.icon size={19} />{!!t.badge && <em>{t.badge}</em>}{t.dot && <em className="dot" />}</span>{t.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="ft"><SaveBadge state={saveState} />{sb && session ? <span>{session.user.email} · <a onClick={async () => { setMoreOpen(false); await sb.auth.signOut(); }}>Sair</a></span> : null}<span>v{APP_VERSION}</span></div>
          </div>
        </div>
      )}
      <main className="app-main" style={{ marginLeft: 216, maxWidth: 1260, padding: "22px 24px 60px", paddingTop: saveState.ok ? 22 : 86 }}>
        {saveState.ok && saveState.photoWarn && (
          <div className="no-print" style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--t238)", border: "1px solid var(--t297)", borderRadius: 10, padding: "10px 14px", marginBottom: 16, font: "500 13px Inter,sans-serif", color: "var(--t86)" }}>
            <span style={{ flex: 1 }}>⚠ As fotos não estão sendo gravadas neste navegador (os dados estão salvos normalmente). Imagens novas podem sumir ao recarregar — tente outro navegador ou libere espaço.</span>
          </div>
        )}
        <div key={tab} className="neo-page">
        {tab === "dash" && <Dash />}
        {tab === "pen" && <Pendencias />}
        {tab === "orc" && <Quotes />}
        {tab === "proj" && <Projects />}
        {tab === "stk" && <Stock />}
        {tab === "prod" && <Products />}
        {tab === "rec" && <Receitas />}
        {tab === "site" && <Site />}
        {tab === "inv" && <Expenses />}
        {tab === "fin" && <Financeiro />}
        {tab === "ped" && <Orders />}
        {tab === "agenda" && <Agenda />}
        {tab === "cli" && <Clients />}
        {tab === "rel" && <Reports />}
        {tab === "acoes" && <Acoes />}
        {tab === "cfg" && <Config />}
        </div>
      </main>

      {toast && (
        <div className="neo-toast" style={{ position: "fixed", bottom: 22, left: "50%", transform: "translateX(-50%)", background: "var(--t28)", color: "var(--t37)", padding: "11px 18px", borderRadius: 10, font: "500 13px Inter,sans-serif", boxShadow: "0 10px 30px var(--t298)", zIndex: 90, display: "flex", gap: 8, alignItems: "center", maxWidth: "90vw" }}>
          <CheckCircle2 size={16} color="var(--t299)" /><span>{toast}</span>
          {undoSnap && <button onClick={doUndo} style={{ marginLeft: 6, background: "none", border: "1px solid var(--t300)", color: "var(--t299)", borderRadius: 7, padding: "4px 10px", cursor: "pointer", font: "600 12.5px Inter,sans-serif" }}>Desfazer</button>}
        </div>
      )}

      {modal && modal.type === "calc" && <CalcModal key={modalKey} data={data} onClose={() => setModal(null)} />}
      {modal && modal.type === "project" && <ProjectModal key={modalKey} item={modal.item} isCopy={modal.isCopy} />}
      {modal && modal.type === "filament" && <FilamentModal key={modalKey} item={modal.item} restock={modal.restock} />}
      {modal && modal.type === "buy" && <BuyModal key={modalKey} filamentId={modal.filamentId} materialId={modal.materialId} />}
      {modal && modal.type === "material" && <MaterialModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "movement" && <MovementModal key={modalKey} />}
      {modal && modal.type === "sell" && <SellModal key={modalKey} presetProjectId={modal.presetProjectId} presetMode={modal.presetMode} />}
      {modal && modal.type === "prodAdjust" && <ProdAdjustModal key={modalKey} presetProject={modal.projectId} />}
      {modal && modal.type === "printer" && <PrinterModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "maint" && <MaintModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "expense" && <ExpenseModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "projectView" && <ProjectViewModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "site" && <SiteModal key={modalKey} projectId={modal.projectId} />}
      {modal && modal.type === "kit" && <KitModal key={modalKey} item={modal.item} isCopy={modal.isCopy} />}
      {modal && modal.type === "print" && <PrintModal key={modalKey} orderId={modal.orderId} />}
      {modal && modal.type === "order" && <OrderModal key={modalKey} item={modal.item} presetProject={modal.projectId} />}
      {modal && modal.type === "calib" && <CalibrationModal key={modalKey} />}
      {modal && modal.type === "quick" && <QuickPrintModal key={modalKey} />}
      {modal && modal.type === "quickDone" && <QuickDoneModal key={modalKey} />}
      {modal && modal.type === "fail" && <FailModal key={modalKey} />}
      {modal && modal.type === "pay" && <PayModal key={modalKey} />}
      {modal && modal.type === "quickReg" && <QuickRegModal key={modalKey} />}
      {modal && modal.type === "client" && <ClientModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "clientDetail" && <ClientDetailModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "quote" && <QuoteModal key={modalKey} novo={modal.novo} item={modal.item} presetClient={modal.clientId} presetProject={modal.projectId} />}
      {modal && modal.type === "fixedCost" && <FixedCostModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "cashflow" && <CashflowModal key={modalKey} item={modal.item} />}
      {modal && modal.type === "catalog" && <CatalogModal key={modalKey} />}
      {modal && modal.type === "printQuote" && <PrintQuoteDoc key={modalKey} quote={modal.quote} />}
      <AppDialog dlg={dlg} done={(v) => { const r = dlg && dlg.res; setDlg(null); if (r) r(v); }} />
      {modal && modal.type === "backupAsk" && (() => {
        let lb = 0; try { lb = +(localStorage.getItem(LAST_BACKUP_KEY) || 0); } catch (e) { /* sem acesso */ }
        const dd = lb ? Math.floor((Date.now() - lb) / 86400000) : null;
        return (
          <Modal key={modalKey} code="BACKUP" title="Fazer backup agora?" onClose={() => setModal(null)}>
            <div className="bk-ask" style={{ font: "500 13.5px/1.6 Inter,sans-serif", color: "var(--t6)" }}>
              <div style={{ font: "700 14px Inter,sans-serif", color: dd == null || dd > 7 ? "var(--t48)" : "var(--t7)", marginBottom: 6 }}>{dd == null ? "Você ainda não fez nenhum backup." : dd === 0 ? "Último backup: hoje." : `Último backup: há ${dd} dia${dd > 1 ? "s" : ""}.`}</div>
              O app vai baixar um arquivo com <b>todos os seus dados</b> (pedidos, clientes, projetos, estoque, financeiro). Guarde no Google Drive ou num pen drive — se trocar de computador ou limpar o navegador, é só importar de volta em Configurações → Backup.
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
              <Btn kind="ghost" onClick={() => setModal(null)}>Agora não</Btn>
              <Btn className="bk-ok" onClick={() => { setModal(null); exportBackup(); }}><DownloadIc size={15} />Confirmar backup</Btn>
            </div>
          </Modal>
        );
      })()}
      {modal && modal.type === "pix" && <PixModal key={modalKey} refTxt={modal.ref} clientId={modal.clientId} valor={modal.valor} />}
      {modal && modal.type === "report" && <ReportDoc key={modalKey} report={modal.report} from={modal.from} to={modal.to} label={modal.label} filters={modal.filters} />}
      {modal && modal.type === "printCatalog" && <PrintCatalogDoc key={modalKey} ids={modal.ids} />}
      {modal && modal.type === "prodHistory" && <ProdHistoryModal key={modalKey} presetProject={modal.projectId} />}
      {modal && modal.type === "printProdHistory" && <PrintProdHistoryDoc key={modalKey} projectId={modal.projectId} from={modal.from} to={modal.to} />}
    </div>
    </AppCtx.Provider>
  );
}
