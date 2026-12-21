/* Parte base/acoes-historico
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { fmt, fmtDate, fmtN, num, stripPhotos } from "./ordenacao-icones-nuvem.jsx";

/* ============================ ACOES / HISTORICO (v4.41) ============================
   Cada mudanca nos dados vira uma "acao" com o antes/depois de tudo o que mudou
   (pedido, filamento, impressora, estoque, financeiro... tudo junto).
   Desfazer aplica o "antes" por cima do estado atual:
   - quantidades (estoque, horas, gramas) voltam pela DIFERENCA, sem estragar o que veio depois;
   - outros campos voltam se ninguem mexeu depois; se mexeram, e conflito e o sistema avisa.
   Guardado 7 dias no navegador (chave separada, fotos ficam como etiqueta leve). */
export const ACTIONS_LS = "gestor3d-actions-v1";
export const ACTIONS_DAYS = 7;
export const ACT_UI = { cat: "Tudo", q: "", open: {} }; /* filtro da aba Acoes sobrevive ao redesenho da tela */
export const ACT_DELTA_FIELDS = new Set(["stockG", "qty", "hoursUsed", "stock", "consumedQty"]);
export const ACT_ENT = { orders: "pedido", quotes: "orçamento", projects: "projeto", kits: "kit", clients: "cliente", filaments: "filamento", materials: "material", products: "estoque de produto", expenses: "investimento", cashflow: "lançamento do caixa", fixedCosts: "custo fixo", printers: "impressora" };
export const ACT_KEY_ORDER = ["quotes", "orders", "projects", "kits", "clients", "expenses", "fixedCosts", "cashflow", "filaments", "materials", "printers", "products", "settings", "storeInfo"];
export const ACT_CAT = { orders: "Pedidos", quotes: "Orçamentos", projects: "Projetos", kits: "Projetos", clients: "Clientes", filaments: "Estoque", materials: "Estoque", products: "Estoque", recipes: "Receitas", expenses: "Financeiro", cashflow: "Financeiro", fixedCosts: "Financeiro", printers: "Impressoras", settings: "Configurações", storeInfo: "Configurações" };
export const ACT_FIELD = { status: "status", paid: "pago", qty: "quantidade", price: "valor", cost: "custo", stockG: "estoque", hoursUsed: "horas de uso", stock: "estoque", name: "nome", salePrice: "preço de venda", dueDate: "entrega", date: "data", unitPrice: "preço", items: "itens", discount: "desconto", value: "valor", clientId: "cliente", printedQty: "impressas", prints: "impressões", active: "ativo", pix: "PIX", consumedQty: "peças já baixadas", paidMonths: "meses pagos", partDone: "partes prontas", events: "histórico", quoteCode: "orçamento" };
export const ACT_HIDE_FIELDS = new Set(["ts", "movements", "consumedQty", "updatedAt", "stockGFalta", "stockFalta"]);
export const actSame = (x, y) => x === y || JSON.stringify(x) === JSON.stringify(y);
export const actIsIdList = (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((x) => x && typeof x === "object" && x.id != null);
export const actNumLike = (v) => typeof v === "number" || (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v.trim()));
export const actStrip = (v) => stripPhotos(v, {});
export function actionsLoad() {
  try { const a = JSON.parse(localStorage.getItem(ACTIONS_LS) || "[]"); return Array.isArray(a) ? actionsPrune(a) : []; } catch (e) { return []; }
}
export function actionsPrune(list) {
  const lim = Date.now() - ACTIONS_DAYS * 86400000;
  return list.filter((a) => a && a.ts >= lim).slice(0, 800);
}
export function actionsSave(list) {
  let l = actionsPrune(list);
  for (let i = 0; i < 6; i++) {
    try { localStorage.setItem(ACTIONS_LS, JSON.stringify(l)); return l; }
    catch (e) { l = l.slice(0, Math.floor(l.length * 0.7)); } /* sem espaco: guarda as mais recentes */
  }
  return l;
}
/* diferenca entre dois estados (so as colecoes que mudaram de referencia) */
export function diffData(prev, next) {
  const ch = {};
  new Set([...Object.keys(prev || {}), ...Object.keys(next || {})]).forEach((k) => {
    const a = prev[k], b = next[k];
    if (a === b) return;
    const listish = (Array.isArray(a) || a == null) && (Array.isArray(b) || b == null) && (actIsIdList(a) || actIsIdList(b) || (Array.isArray(a) && Array.isArray(b) && !a.length && !b.length));
    if (listish) {
      const A = a || [], B = b || [];
      const am = new Map(A.map((x) => [x.id, x])), bm = new Map(B.map((x) => [x.id, x]));
      const added = [], removed = [], changed = [];
      B.forEach((x) => {
        const o = am.get(x.id);
        if (!o) { added.push(x); return; }
        if (o === x) return;
        const before = {}, after = {};
        new Set([...Object.keys(o), ...Object.keys(x)]).forEach((f) => { if (!actSame(o[f], x[f])) { before[f] = o[f]; after[f] = x[f]; } });
        if (Object.keys(before).length || Object.keys(after).length) changed.push({ id: x.id, before, after });
      });
      A.forEach((x, i) => { if (!bm.has(x.id)) removed.push({ item: x, index: i }); });
      if (added.length || removed.length || changed.length) ch[k] = { type: "list", added, removed, changed };
    } else if (!actSame(a, b)) ch[k] = { type: "value", before: a, after: b };
  });
  return ch;
}
/* desfaz uma acao por cima do estado atual. Retorna { next, conflicts } */
export function undoChanges(cur, changes) {
  const next = { ...cur };
  const conflicts = [];
  Object.entries(changes || {}).forEach(([k, c]) => {
    const ent = ACT_ENT[k] || k;
    if (c.type === "value") {
      if (!actSame(actStrip(cur[k]), c.after)) conflicts.push(`${ACT_CAT[k] || k}: foi alterado depois`);
      next[k] = c.before;
      return;
    }
    let arr = (cur[k] || []).slice();
    (c.added || []).forEach((it) => {
      const i = arr.findIndex((x) => x.id === it.id);
      if (i < 0) return;
      const now = arr[i];
      if (k === "products" && it.qty != null) {
        /* linha de estoque criada pela acao: tira so a quantidade que a acao colocou */
        const q = num(now.qty) - num(it.qty);
        if (q > 0) { arr[i] = { ...now, qty: q }; return; }
      } else if (!actSame(actStrip(now), it)) conflicts.push(`${ent} "${it.name || it.code || it.desc || it.id}" foi alterado depois de criado`);
      arr.splice(i, 1);
    });
    (c.removed || []).slice().sort((x, y) => x.index - y.index).forEach(({ item, index }) => {
      if (arr.some((x) => x.id === item.id)) return;
      arr.splice(Math.min(index, arr.length), 0, item);
    });
    (c.changed || []).forEach(({ id, before, after }) => {
      const i = arr.findIndex((x) => x.id === id);
      if (i < 0) { conflicts.push(`${ent} foi excluído depois — essa parte não volta`); return; }
      const now = { ...arr[i] };
      new Set([...Object.keys(before), ...Object.keys(after)]).forEach((f) => {
        const b = before[f], a = after[f], cv = actStrip(now[f]);
        if (actSame(cv, a)) { if (b === undefined) delete now[f]; else now[f] = b; return; }
        if (ACT_DELTA_FIELDS.has(f) && actNumLike(b) && actNumLike(a) && actNumLike(cv)) {
          const v = +(num(cv) + (num(b) - num(a))).toFixed(4);
          now[f] = typeof now[f] === "string" ? String(Math.max(0, v)) : Math.max(0, v);
          return;
        }
        if (actIsIdList(b) || actIsIdList(a) || (Array.isArray(a) && Array.isArray(cv))) {
          /* lista dentro do item (ex.: impressoes, movimentos): tira o que a acao pos e devolve o que tirou */
          const bl = b || [], al = a || [];
          const addedIds = new Set(al.filter((x) => x && x.id != null && !bl.some((y) => y && y.id === x.id)).map((x) => x.id));
          const removedIt = bl.filter((x) => x && x.id != null && !al.some((y) => y && y.id === x.id));
          let list = (Array.isArray(now[f]) ? now[f] : []).filter((x) => !(x && addedIds.has(x.id)));
          removedIt.forEach((x) => { if (!list.some((y) => y && y.id === x.id)) list.push(x); });
          now[f] = list;
          return;
        }
        conflicts.push(`${ent} "${arr[i].name || arr[i].code || ""}": ${ACT_FIELD[f] || f} foi alterado depois`.replace(' "": ', ": "));
        if (b === undefined) delete now[f]; else now[f] = b;
      });
      arr[i] = now;
    });
    next[k] = arr;
  });
  return { next, conflicts };
}
export const actFmtVal = (f, v) => {
  if (v === undefined || v === null || v === "") return "—";
  if (typeof v === "boolean") return v ? "sim" : "não";
  if (Array.isArray(v)) return `${v.length} item(ns)`;
  if (typeof v === "object") return "…";
  if (["price", "cost", "unitPrice", "value", "salePrice", "discount"].includes(f) && actNumLike(v)) return fmt(v);
  if (f === "stockG" && actNumLike(v)) return fmtN(v) + "g";
  if (f === "hoursUsed" && actNumLike(v)) return fmtN(v, 1) + "h";
  if ((f === "date" || f === "dueDate") && /^\d{4}-\d{2}-\d{2}$/.test(String(v))) return fmtDate(v);
  const s = String(v); return s.length > 40 ? s.slice(0, 40) + "…" : s;
};

/* v4.42: telas "estaveis". Os componentes internos do App eram recriados a cada atualizacao
   dos dados (ou quando um aviso sumia), e o React remontava a tela: abas internas voltavam ao
   inicio e janelas perdiam o que estava sendo digitado. Aqui cada tela ganha uma identidade fixa
   que sempre chama a versao mais nova da funcao — a tela so ATUALIZA, nao remonta. */
export const STABLE_COMPONENTS = new Map();
export function stableComponent(name, fn) {
  let e = STABLE_COMPONENTS.get(name);
  if (!e) {
    const holder = { fn };
    const C = function StableScreen(props) { return holder.fn(props); };
    C.displayName = name;
    e = { holder, C };
    STABLE_COMPONENTS.set(name, e);
  }
  e.holder.fn = fn;
  return e.C;
}
/* estado de tela que continua igual ao trocar de aba */
export const REP_UI = { mode: "mensal", month: null, from: null, to: null, rep: "resumo" };
export const PJ_UI = { niche: "Todos", q: "", sort: "vendidos", help: false };
export const STK_UI = { view: "spools", type: "Todos", fin: "", sort: "menos", mcat: "Todos", help: false };
export const PRD_UI = { f: "Todos", sort: "qtd", q: "" };
export const EXP_UI = { month: null, cat: "Todas", q: "" };
export const AG_UI = { ym: null, view: "mes", wk: null };
export const ORD_UI = { per: "mes", from: "", to: "", type: "todos", sit: "todos", q: "" };
export const CLI_UI = { seg: "todos", q: "", niche: "Todos", sort: "gasto" };
export const PEN_UI = { filter: "todos", q: "" };
export const Q_UI = { st: "Todos", q: "", month: "", open: null };
export const FIN_UI = { sub: "fluxo", month: null, src: "all", q: "" };
