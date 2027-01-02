/* Parte base/sincronizar
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { PHOTO_REF, num } from "./ordenacao-icones-nuvem.jsx";

/* ===== v4.66: junta alterações de dois aparelhos/usuários (base = último estado sincronizado) =====
   v5.44: quando os dois mexem no MESMO item, junta campo por campo; estoque e horas somam as duas diferenças. */
const SOMA = { filaments: ["stockG"], materials: ["stock"], printers: ["hoursUsed"], products: ["qty"] };
const numero = (v) => (typeof v === "number" && isFinite(v)) || (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v.trim()));
/* texto para comparar dois dados sem ligar para a ordem dos campos (o banco devolve em outra ordem) */
export const emOrdem = (v) => JSON.stringify(v === undefined ? null : v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((c) => [c, x[c]])) : x));
export const mesmosDados = (baseTexto, dados) => baseTexto === JSON.stringify(dados) || (!!baseTexto && emOrdem(JSON.parse(baseTexto)) === emOrdem(dados));
export function mergeData(base, local, remote, soma) {
  base = base || {}; local = local || {}; remote = remote || {};
  const J = emOrdem;
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const isIdArr = (a) => Array.isArray(a) && a.every((x) => x && typeof x === "object" && "id" in x);
  const out = { ...remote };
  new Set([...Object.keys(local), ...Object.keys(remote)]).forEach((k) => {
    const b = base[k], l = local[k], r = remote[k];
    if (J(l) === J(b)) { out[k] = r === undefined ? l : r; return; }      /* só a nuvem mudou (ou ninguém) */
    if (r === undefined || J(r) === J(b) || J(r) === J(l)) { out[k] = l; return; } /* só eu mudei (ou os dois iguais) */
    if (soma && soma.includes(k) && numero(b) && numero(l) && numero(r)) {
      const v = Math.max(0, +(Number(r) + Number(l) - Number(b)).toFixed(4));
      out[k] = typeof l === "string" ? String(v) : v; return;
    }
    if (isIdArr(l) && isIdArr(r) && (b === undefined || b === null || isIdArr(b))) {
      const bm = new Map((b || []).map((x) => [x.id, x]));
      const lm = new Map(l.map((x) => [x.id, x]));
      const res = []; const seen = new Set();
      r.forEach((x) => {
        seen.add(x.id);
        const bx = bm.get(x.id);
        if (lm.has(x.id)) res.push(bx ? mergeData(bx, lm.get(x.id), x, SOMA[k]) : lm.get(x.id));
        else if (!bx || J(x) !== J(bx)) res.push(x);                      /* novo lá (ou apagado aqui e alterado lá: fica) */
        /* senão: apagado aqui → sai */
      });
      l.forEach((x) => { if (!seen.has(x.id) && (!bm.has(x.id) || J(x) !== J(bm.get(x.id)))) res.push(x); }); /* novo aqui (ou alterado aqui e apagado lá) */
      out[k] = res; return;
    }
    if (isObj(l) && isObj(r)) { out[k] = mergeData(isObj(b) ? b : {}, l, r); return; }
    out[k] = l;                                                           /* os dois mudaram o mesmo valor: fica o último a salvar */
  });
  return out;
}
export const LAST_CLOUD_STORE = "gestor3d-last-cloud-store";
export function collectRefs(node, set) {
  if (Array.isArray(node)) { node.forEach((v) => collectRefs(v, set)); return; }
  if (node && typeof node === "object") { for (const k in node) collectRefs(node[k], set); return; }
  if (typeof node === "string" && node.indexOf(PHOTO_REF) === 0) set.add(node.slice(PHOTO_REF.length));
}
/* normaliza um backup/estado carregado com os DEFAULTS (mesma logica de antes, reutilizavel) */
/* junta a lista salva pelo usuario com novas categorias padrao (sem duplicar, sem perder as personalizadas) */
export function mergeCats(saved, defaults) {
  if (!saved || !saved.length) return defaults;
  const out = saved.slice();
  defaults.forEach((c) => { if (!out.includes(c)) out.push(c); });
  return out;
}
// remove os dados da antiga funcao de "cores por slot" (recurso descontinuado)
export function stripSlotColors(list) {
  return (list || []).map((p) => {
    const { altFils, slotLabel, ...rest } = p || {};
    if (rest.moreFils) rest.moreFils = rest.moreFils.map((m) => { const { altFils: a2, label, ...r2 } = m || {}; return r2; });
    return rest;
  });
}
/* v4.34: a purga deixou de existir. Projetos antigos com purga tem os gramas somados
   ao filamento, para o custo e a baixa de estoque continuarem exatamente iguais. */
export function foldPurge(list) {
  return (list || []).map((p) => {
    if (!p) return p;
    let out = p;
    if (num(p.purgeG) > 0) out = { ...out, grams: +(num(p.grams) + num(p.purgeG)).toFixed(2) };
    if ("purgeG" in out) { const { purgeG, ...rest } = out; out = rest; }
    if ((out.moreFils || []).some((m) => m && "purge" in m)) {
      out = { ...out, moreFils: out.moreFils.map((m) => { if (!m || !("purge" in m)) return m; const { purge, ...r } = m; return num(purge) > 0 ? { ...r, grams: +(num(r.grams) + num(purge)).toFixed(2) } : r; }) };
    }
    return out;
  });
}
/* ============================ PIX (v4.38) ============================
   QR estatico SEM valor (o cliente digita o valor no app do banco).
   Payload no padrao BR Code do Banco Central (EMV) com CRC16-CCITT. */
