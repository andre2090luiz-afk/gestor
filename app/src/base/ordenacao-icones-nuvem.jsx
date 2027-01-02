/* Parte base/ordenacao-icones-nuvem
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */


export const { useState, useEffect, useMemo, useRef } = React;

/* ------------------- ordenacao de tabelas (v4.33) ------------------- */
/* Clique no titulo da coluna: 1x crescente, 2x decrescente, 3x volta a ordem original.
   A escolha de cada tabela fica guardada neste computador (chave unica "gestor3d-sort"). */
export const SORT_LS = "gestor3d-sort";
export const readSorts = () => { try { return JSON.parse(localStorage.getItem(SORT_LS) || "{}") || {}; } catch (e) { return {}; } };
export function useSort(key) {
  const [sort, setSort] = useState(() => readSorts()[key] || null);
  const save = (next) => { try { const all = readSorts(); if (next) all[key] = next; else delete all[key]; localStorage.setItem(SORT_LS, JSON.stringify(all)); } catch (e) {} };
  /* atualizacao funcional: cliques rapidos seguidos nunca usam um estado antigo */
  const toggle = (col) => setSort((cur) => {
    const next = !cur || cur.col !== col ? { col, dir: "asc" } : cur.dir === "asc" ? { col, dir: "desc" } : null;
    save(next); return next;
  });
  const clear = () => { save(null); setSort(null); };
  return { sort, toggle, clear };
}
export const sortCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
export const isBlankSortVal = (v) => v == null || v === "" || (typeof v === "number" && !isFinite(v));
/* cols = { coluna: (item) => valor }. Numero compara como numero, texto em ordem alfabetica
   sem diferenciar acento/maiuscula, data ISO (AAAA-MM-DD) em ordem cronologica.
   Vazio vai sempre para o fim. Empate mantem a ordem original. */
export function sortRows(list, s, cols) {
  const srt = s && s.sort;
  if (!srt || !cols || !cols[srt.col]) return list;
  const get = cols[srt.col], dir = srt.dir === "desc" ? -1 : 1;
  return list.map((it, i) => ({ it, i, v: get(it) })).sort((a, b) => {
    const ea = isBlankSortVal(a.v), eb = isBlankSortVal(b.v);
    if (ea || eb) return ea && eb ? a.i - b.i : ea ? 1 : -1;
    let c;
    if (typeof a.v === "number" && typeof b.v === "number") c = a.v - b.v;
    else if (typeof a.v === "boolean" || typeof b.v === "boolean") c = (a.v ? 1 : 0) - (b.v ? 1 : 0);
    else c = sortCollator.compare(String(a.v), String(b.v));
    return c !== 0 ? c * dir : a.i - b.i;
  }).map((x) => x.it);
}
export function Th({ s, col, children, style, title }) {
  const on = s && s.sort && s.sort.col === col;
  const arrow = on ? (s.sort.dir === "asc" ? "▲" : "▼") : "⇅";
  return (
    <th className={"th-sort" + (on ? " on" : "")} style={style} onClick={() => s.toggle(col)}
      title={title || (on ? (s.sort.dir === "asc" ? "Crescente — clique para decrescente" : "Decrescente — clique para voltar à ordem original") : "Clique para ordenar")}>
      {children}<span className="th-arr">{arrow}</span>
    </th>
  );
}

/* ------------------------------- icons -------------------------------- */
export const Ic = (paths) => ({ size = 16, style, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ color, flexShrink: 0, ...style }} dangerouslySetInnerHTML={{ __html: paths }} />
);
export const LayoutDashboard = Ic('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>');
export const Boxes = Ic('<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>');
export const Layers = Ic('<path d="m12 2 10 5-10 5L2 7Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>');
export const PrinterIc = Ic('<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>');
export const Wallet = Ic('<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>');
export const ShoppingCart = Ic('<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>');
export const SettingsIc = Ic('<circle cx="12" cy="12" r="3"/><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>');
export const Plus = Ic('<path d="M12 5v14M5 12h14"/>');
export const Trash2 = Ic('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>');
export const Pencil = Ic('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>');
export const CalculatorIc = Ic('<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16.01" y2="15"/><line x1="8" y1="19" x2="16" y2="19"/>');
export const AlertTriangle = Ic('<path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>');
export const XIc = Ic('<path d="M18 6 6 18M6 6l12 12"/>');
export const ChevDownIc = Ic('<path d="m6 9 6 6 6-6"/>');
export const ImageIcon = Ic('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>');
export const TrendingUp = Ic('<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>');
export const ClockIc = Ic('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>');
export const CalendarIc = Ic('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>');
export const WrenchIc = Ic('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>');
export const SlidersIc = Ic('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>');
export const Package = Ic('<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m7.5 4.27 9 5.15"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>');
export const CircleDollarSign = Ic('<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 6v12"/>');
export const CheckCircle2 = Ic('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>');
export const DownloadIc = Ic('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>');
export const UploadIc = Ic('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>');
export const UsersIc = Ic('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>');
export const FileTextIc = Ic('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>');
export const WarehouseIc = Ic('<rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v11h16V9"/><line x1="10" y1="14" x2="14" y2="14"/>');
export const PrintIc = Ic('<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>');
export const TagIc = Ic('<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>');
export const PhoneIc = Ic('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>');
export const CopyIc = Ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>');
export const ZapIc = Ic('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>');
export const SearchIc = Ic('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>');
export const WaIc = Ic('<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/>');
export const ZoomIc = Ic('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>');
export const EyeIc = Ic('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>');
export const BoxSellIc = Ic('<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/><path d="m16 5-8.5 5"/>');

export const GiftIc = Ic('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8"/><path d="M16.5 8a2.5 2.5 0 0 0 0-5C13 3 12 8 12 8"/>');

export const InstagramIc = Ic('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>');
export const ReceiptIc = Ic('<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6"/><path d="M16 12h-6"/><path d="M12 16H8"/>');
export const ClipboardIc = Ic('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>');
export const BanknoteIc = Ic('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>');
export const ScaleIc = Ic('<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>');
export const WhatsIc = Ic('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>');
export const GaugeIc = Ic('<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>');
export const ArrowUpIc = Ic('<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>');
export const ArrowDownIc = Ic('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>');
export const BookOpenIc = Ic('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>');

/* ------------------------------ helpers ------------------------------ */
export const nowStamp = () => { const d = new Date(); const z = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
/* v5.23: formatadores guardados (mesmo resultado do toLocaleString, sem recriar a regra a cada número — deixa as telas mais rápidas) */
const NF_BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const NF_N = {};
export const fmt = (v) => NF_BRL.format(Number(v) || 0);
export const fmtN = (v, d = 0) => { const k = String(d); const f = NF_N[k] || (NF_N[k] = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d })); return f.format(Number(v) || 0); };
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const monthKey = (iso) => (iso || "").slice(0, 7);
export const fmtDate = (iso) => { if (!iso) return "—"; const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; };
export const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? 0 : n; };
export const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export const APP_VERSION = "5.44";
export const APP_UPDATED = "01/01/2027";
export const STORAGE_KEY = "gestor3d-data-v1";
export const BACKUP_KEY = "gestor3d-data-v1__bak";        // copia de seguranca interna (so rotaciona de vez em quando)
export const BACKUP_STAMP = "gestor3d-data-v1__bakts";    // quando a copia interna foi gravada
export const BACKUP_EVERY_MS = 30 * 60 * 1000;            // rotaciona a copia interna no maximo a cada 30 min
export const LAST_BACKUP_KEY = "gestor3d-last-backup";    // timestamp do ultimo backup exportado
export const AUTOBACKUP_KEY = "gestor3d-last-autobackup"; // timestamp do ultimo backup automatico baixado
export const AUTOBACKUP_DAYS = 3;                         // baixa um .json sozinho a cada N dias de uso
export const PHOTO_DB = "gestor3d-photos";                // banco IndexedDB so de fotos
export const PHOTO_STORE = "photos";
export const PHOTO_REF = "idbphoto:";                      // etiqueta leve que fica no lugar da foto

/* -------------------- Nuvem (Supabase): config + helpers -------------------- */
export const LAST_CLOUD_PUSH = "gestor3d-last-cloud-push";
export const SB_URL = "https://hseocpmyyibpqgiwennk.supabase.co";
export const SB_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzZW9jcG15eWlicHFnaXdlbm5rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ3NzE2MjcsImV4cCI6MjEwMDM0NzYyN30.d3HtSyqFUAzqwv1ZJWp9WIdoOqontBXwRb527gHJtKE";
export const CLOUD_BUCKET = "fotos";
export const sb = (typeof window !== "undefined" && window.supabase && SB_URL) ? window.supabase.createClient(SB_URL, SB_ANON, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export function dataURLtoBlob(u) {
  const parts = u.split(","); const head = parts[0] || ""; const body = parts[1] || "";
  const mime = (head.match(/data:(.*?);/) || [])[1] || "image/jpeg";
  const bin = atob(body); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
/* v5.23: foto para MOSTRAR na tela. As fotos ficam guardadas como texto (data:...); entregar esse texto enorme ao navegador
   a cada vez que uma tela abre custa caro. Aqui cada foto vira um endereço curto (blob:) uma única vez e é reaproveitada.
   Os dados salvos não mudam. Se der qualquer problema, devolve a própria foto como antes. */
const FOTO_URLS = new Map();
export function fotoUrl(src) {
  if (typeof src !== "string" || src.length < 2048 || src.slice(0, 5) !== "data:" || typeof URL === "undefined" || !URL.createObjectURL) return src;
  const got = FOTO_URLS.get(src); if (got) return got;
  try { const u = URL.createObjectURL(dataURLtoBlob(src)); if (FOTO_URLS.size > 600) FOTO_URLS.clear(); FOTO_URLS.set(src, u); return u; } catch (e) { return src; }
}
export function blobToDataURL(bl) { return new Promise((res) => { const r = new FileReader(); r.onerror = () => res(null); r.onload = () => res(r.result); r.readAsDataURL(bl); }); }
export async function cloudGetData(uid) { const { data, error } = await sb.from("stores").select("data, updated_at").eq("id", uid).maybeSingle(); if (error) throw error; return data; }
/* v5.44: só grava se a nuvem ainda estiver como este aparelho viu (visto = updated_at lido, null = loja ainda vazia).
   Devolve false quando outro aparelho gravou no meio; quem chamou lê de novo, junta e tenta outra vez. */
export async function cloudTrocaData(uid, light, updatedISO, visto) {
  if (visto == null) {
    const { error } = await sb.from("stores").insert({ id: uid, data: light, updated_at: updatedISO });
    if (error && error.code === "23505") return false;
    if (error) throw error;
    return true;
  }
  const { data, error } = await sb.from("stores").update({ data: light, updated_at: updatedISO }).eq("id", uid).eq("updated_at", visto).select("id");
  if (error) throw error;
  return !!(data && data.length);
}
export async function cloudListPhotoKeys(uid) { try { const { data, error } = await sb.storage.from(CLOUD_BUCKET).list(uid, { limit: 100000 }); if (error) return new Set(); return new Set((data || []).map((o) => o.name)); } catch (e) { return new Set(); } }
export async function cloudUploadPhotos(uid, entries) { for (const pair of entries) { const key = pair[0], url = pair[1]; const blob = dataURLtoBlob(url); const { error } = await sb.storage.from(CLOUD_BUCKET).upload(uid + "/" + key, blob, { upsert: true, contentType: blob.type }); if (error && !/exists|duplicate/i.test(error.message || "")) throw error; } }
export async function cloudDownloadPhotos(uid, keys) { const map = {}; for (const key of keys) { try { const { data, error } = await sb.storage.from(CLOUD_BUCKET).download(uid + "/" + key); if (!error && data) { const u = await blobToDataURL(data); if (u) map[key] = u; } } catch (e) {} } return map; }

/* -------------------- IndexedDB: armazem de fotos (grande, 100% offline) -------------------- */
export function idbOpen() {
  return new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.open(PHOTO_DB, 1); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export function idbTx(mode, fn) {
  return idbOpen().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, mode);
    const out = fn(tx.objectStore(PHOTO_STORE));
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}
export function idbGetMany(keys) {
  if (!keys.length) return Promise.resolve({});
  return idbTx("readonly", (store) => { const res = {}; keys.forEach((k) => { const r = store.get(k); r.onsuccess = () => { if (r.result != null) res[k] = r.result; }; }); return res; });
}
export function idbPutMany(entries) {
  if (!entries.length) return Promise.resolve();
  return idbTx("readwrite", (store) => { entries.forEach(([k, v]) => store.put(v, k)); });
}
export function idbAllKeys() {
  return idbTx("readonly", (store) => { const h = { keys: [] }; const r = store.getAllKeys(); r.onsuccess = () => { h.keys = r.result || []; }; return h; }).then((h) => h.keys);
}

/* hash estavel (cyrb53) para identificar e deduplicar fotos identicas */
export function photoHash(s) {
  let h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}
/* troca dataURLs de foto por etiquetas leves (e junta as fotos em out) */
export function stripPhotos(node, out) {
  if (Array.isArray(node)) return node.map((v) => stripPhotos(v, out));
  if (node && typeof node === "object") { const o = {}; for (const k in node) o[k] = stripPhotos(node[k], out); return o; }
  if (typeof node === "string" && node.indexOf("data:image") === 0) { const key = photoHash(node); out[key] = node; return PHOTO_REF + key; }
  return node;
}
/* troca as etiquetas de volta pelas fotos (map: key -> dataURL) */
export function hydratePhotos(node, map) {
  if (Array.isArray(node)) return node.map((v) => hydratePhotos(v, map));
  if (node && typeof node === "object") { const o = {}; for (const k in node) o[k] = hydratePhotos(node[k], map); return o; }
  if (typeof node === "string" && node.indexOf(PHOTO_REF) === 0) { const key = node.slice(PHOTO_REF.length); return map[key] || node; }
  return node;
}
/* ===== v4.66: junta alterações de dois aparelhos/usuários (base = último estado sincronizado) ===== */
