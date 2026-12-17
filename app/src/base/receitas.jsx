/* v5.24: Receitas de impressão (ajustes do fatiador Anycubic Slicer Next / OrcaSlicer).
   Funções de apoio: catálogo dos ajustes, valores de fábrica, formatação, receitas prontas e leitura de .3mf.
   Parte do Gestor PrintAR 3D. */
import { FATIADOR } from "./fatiador-catalogo.js";
import { uid } from "./ordenacao-icones-nuvem.jsx";

export const RC_CATS = ["Suporte", "Qualidade", "Rápida", "Resistente", "Multicor", "Peças finas", "Outra"];
export const RC_ICONS = ["🧩", "✨", "🔖", "🎨", "⚡", "💪", "🦉", "🎄", "🔑", "📱", "🏷️", "🧪", "🌡️", "🧱"];
export const RC_MATS = ["PLA", "PETG", "TPU", "ABS", "ASA"];
export const RC_PRINTERS = ["Kobra X", "Kobra 4 Combo"];
export const RC_BASE_PRINTER = "Kobra X"; /* o catálogo de fábrica que vem pronto é o da Kobra X */

/* perfis de qualidade da Kobra X 0,4 (mesmos nomes do fatiador) */
export const RC_PROFS = Object.keys(FATIADOR.profs);
export const profLabel = (p) => String(p || "").replace(/^(\d)\.(\d+)mm/, "$1,$2 mm");

/* ---------- lugar de cada ajuste no fatiador (aba › grupo) ---------- */
export const RC_WHERE = {};
FATIADOR.pages.forEach((p, pi) => p.g.forEach((g, gi) => g.k.forEach((k, ki) => {
  if (!RC_WHERE[k]) RC_WHERE[k] = { page: (p.fil ? "Filamento › " : "") + p.n, group: g.n, order: pi * 10000 + gi * 100 + ki, fil: !!p.fil };
})));
export const RC_N = Object.keys(FATIADOR.defs).length;
export const rcDef = (k) => FATIADOR.defs[k] || { l: k, en: k };
export const rcWhere = (k) => RC_WHERE[k] || { page: "Outros", group: "", order: 999999 };

/* busca sem acento e sem maiúscula */
export const rcNorm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const SEARCH = Object.keys(FATIADOR.defs).map((k) => {
  const d = FATIADOR.defs[k], w = rcWhere(k);
  return { k, lab: rcNorm(d.l), en: rcNorm(d.en), txt: rcNorm([d.l, d.en, k.replace(/_/g, " "), w.page, w.group].join(" | ")) };
}).sort((a, b) => rcWhere(a.k).order - rcWhere(b.k).order);
/* primeiro o que COMEÇA com a palavra no nome em português, depois o que tem a palavra no nome, depois o resto */
export const rcSearch = (q, skip, max = 40) => {
  const words = rcNorm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const s of SEARCH) {
    if (skip && skip.has(s.k)) continue;
    if (!words.every((w) => s.txt.includes(w))) continue;
    const w0 = words[0];
    const score = s.lab.startsWith(w0) || s.en.startsWith(w0) ? 0 : (" " + s.lab).includes(" " + w0) || (" " + s.en).includes(" " + w0) ? 1 : words.every((w) => s.lab.includes(w) || s.en.includes(w)) ? 2 : 3;
    hits.push({ k: s.k, score });
  }
  return hits.sort((a, b) => a.score - b.score || rcWhere(a.k).order - rcWhere(b.k).order).slice(0, max).map((h) => h.k);
};

/* ---------- valores de fábrica ----------
   Kobra X: catálogo (perfil 0,16 mm High Quality) + diferenças de cada perfil.
   Outras impressoras (ou valores mais exatos): aprendidos ao ler um .3mf salvo no fatiador
   (data.settings.slicerLearned[impressora] = { prof, at, vals }). */
export function rcBase(printer, prof, learnedAll) {
  const learned = (learnedAll || {})[printer];
  const profDiff = FATIADOR.profs[prof] || {};
  let vals = { ...FATIADOR.base };
  if (learned && learned.vals) {
    if (learned.prof === prof) vals = { ...vals, ...learned.vals };
    else {
      const lp = FATIADOR.profs[learned.prof] || {};
      Object.keys(learned.vals).forEach((k) => { if (!(k in lp)) vals[k] = learned.vals[k]; });
      vals = { ...vals, ...profDiff };
    }
  } else vals = { ...vals, ...profDiff };
  const exact = printer === RC_BASE_PRINTER || !!learned;
  return { vals, exact, learned: !!learned };
}

/* ---------- mostrar um valor como no fatiador ---------- */
const isBoolT = (t) => t === "coBool" || t === "coBools";
export const rcIsBool = (k) => isBoolT(rcDef(k).t);
export const rcFmt = (k, v) => {
  if (v == null || v === "") return "—";
  const d = rcDef(k);
  const s = String(v);
  if (isBoolT(d.t)) return s === "1" || s === "true" ? "ligado" : "desligado";
  if (d.e) { const e = d.e.find((x) => x[0] === s); if (e) return e[1]; }
  let out = /^-?\d+(\.\d+)?%?$/.test(s) ? s.replace(".", ",") : s;
  const u = rcUnit(k);
  if (u && !/%$/.test(s)) out += " " + u;
  return out;
};
/* unidade curta ("mm ou %" vira "mm"; textos longos não entram) */
export const rcUnit = (k) => { const u = String(rcDef(k).u || "").split(/ ou | or /)[0].trim(); return u.length <= 9 ? u : ""; };
export const rcSame = (a, b) => String(a == null ? "" : a) === String(b == null ? "" : b);

/* ---------- receitas prontas (valores de partida, para afinar nos testes) ---------- */
const it = (k, v) => ({ k, v: String(v) });
export const RC_PRESETS = () => {
  const base = { printers: ["Kobra X", "Kobra 4 Combo"], material: "PLA", preset: true, projectIds: [], uses: 0, lastUsed: "", fav: false };
  return [
    { ...base, id: "rc-suporte", name: "Suporte que sai fácil", cat: "Suporte", icon: "🧩", fav: true, prof: "0.16mm High Quality",
      why: "Peça com balanço (braço, queixo, aba). O suporte segura, mas solta com a mão sem marcar a peça.",
      items: [it("enable_support", 1), it("support_type", "tree(auto)"), it("support_on_build_plate_only", 1), it("support_top_z_distance", 0.24), it("support_object_xy_distance", 0.5), it("support_interface_top_layers", 3)],
      tip: "Truque da Kobra X (4 cores): coloque PETG em um dos carretéis e escolha ele em Suporte › Filamento para Suportes › Interface de suporte/jangada. PLA e PETG não grudam um no outro, então o suporte sai quase sozinho (gasta um pouco mais na torre de purga)." },
    { ...base, id: "rc-pla016", name: "PLA padrão 0,16", cat: "Qualidade", icon: "✨", fav: true, prof: "0.16mm High Quality",
      why: "O dia a dia: acabamento bonito sem demorar demais. Base para chaveiros, nomes e vasos.",
      items: [it("layer_height", 0.16), it("wall_loops", 3), it("wall_generator", "arachne"), it("sparse_infill_density", "15%")],
      tip: "Arachne deixa letras e cantos finos mais bem preenchidos." },
    { ...base, id: "rc-fino", name: "Carimbo e detalhe fino", cat: "Peças finas", icon: "🔖", fav: true, printers: ["Kobra X"], prof: "0.12mm High Quality",
      why: "Letras pequenas, carimbos e cortadores: camada fina, parede mais lenta e topo liso (alisamento).",
      items: [it("layer_height", 0.12), it("wall_generator", "arachne"), it("wall_loops", 3), it("outer_wall_speed", 40), it("ironing_type", "topmost"), it("sparse_infill_density", "100%")],
      tip: "Carimbo precisa ser maciço (100%) para não afundar ao bater. O alisamento deixa a face do carimbo lisinha." },
    { ...base, id: "rc-multicor", name: "4 cores gastando menos", cat: "Multicor", icon: "🎨", printers: ["Kobra X"], prof: "0.20mm Standard",
      why: "Troca de cor jogando a sobra dentro do preenchimento e do suporte, para a torre de purga gastar menos.",
      items: [it("enable_prime_tower", 1), it("flush_into_infill", 1), it("flush_into_support", 1)],
      tip: "Só funciona bem quando a peça tem preenchimento escondido. Em peça pequena e maciça a economia é pouca." },
    { ...base, id: "rc-rascunho", name: "Rascunho rápido 0,28", cat: "Rápida", icon: "⚡", prof: "0.28mm Standard",
      why: "Testar tamanho e encaixe antes da peça final. Fica feia, mas sai bem mais rápido.",
      items: [it("layer_height", 0.28), it("wall_loops", 2), it("sparse_infill_density", "10%"), it("sparse_infill_pattern", "lightning")],
      tip: "Preenchimento relâmpago só segura o topo: não use em peça que vai levar esforço." },
    { ...base, id: "rc-resistente", name: "Chaveiro resistente", cat: "Resistente", icon: "💪", prof: "0.20mm Standard",
      why: "Peças que levam tranco (chaveiro, suporte de celular): mais paredes e mais preenchimento.",
      items: [it("wall_loops", 4), it("sparse_infill_density", "40%"), it("sparse_infill_pattern", "gyroid")],
      tip: "Mais paredes ajudam mais que mais preenchimento. Para argola de chaveiro, imprima a argola deitada." },
  ].map((r) => ({ ...r, createdAt: Date.now() }));
};
export const rcNew = () => ({ id: uid(), name: "", cat: "Suporte", icon: "🧩", printers: ["Kobra X"], material: "PLA", prof: "0.16mm High Quality", why: "", items: [], tip: "", projectIds: [], uses: 0, lastUsed: "", fav: false, createdAt: Date.now() });

/* ---------- ler o .3mf salvo pelo fatiador ----------
   O .3mf é um zip. Dentro dele, Metadata/project_settings.config tem TODOS os ajustes da impressão
   e "different_settings_to_system" diz quais foram mudados em relação ao perfil de fábrica. */
export async function unzipEntry(buf, wanted) {
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("não é um arquivo .3mf (zip) válido");
  let n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nl));
    if (wanted instanceof RegExp ? wanted.test(name) : name === wanted) {
      const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true);
      const raw = new Uint8Array(buf, off + 30 + lnl + lxl, csize);
      if (method === 0) return dec.decode(raw);
      if (method !== 8) throw new Error("compressão do zip não suportada");
      const ds = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return await new Response(ds).text();
    }
    p += 46 + nl + xl + cl;
  }
  return null;
}
const first = (v) => (Array.isArray(v) ? (v.length ? v[0] : "") : v);
export const rcPrinterName = (id) => String(id || "").replace(/^Anycubic\s+/i, "").replace(/\s+\d+(\.\d+)?\s*nozzle$/i, "").trim() || "Impressora";
export const rcProfName = (id) => String(id || "").replace(/\s*@.*$/, "").trim();

export async function rcRead3mf(file) {
  const buf = await file.arrayBuffer();
  const txt = await unzipEntry(buf, "Metadata/project_settings.config");
  if (!txt) throw new Error("esse arquivo não tem as configurações do fatiador (salve o projeto pelo Anycubic Slicer Next e tente de novo)");
  const cfg = JSON.parse(txt);
  const diffs = Array.isArray(cfg.different_settings_to_system) ? cfg.different_settings_to_system : [];
  /* posição 0 = processo; do meio = filamentos; última = impressora (essa não entra na receita) */
  const changed = new Set(diffs.slice(0, Math.max(1, diffs.length - 1)).join(";").split(";").filter(Boolean));
  const printer = rcPrinterName(cfg.printer_settings_id);
  const prof = rcProfName(cfg.print_settings_id);
  const items = [], vals = {};
  Object.keys(FATIADOR.defs).forEach((k) => {
    if (!(k in cfg)) return;
    const v = String(first(cfg[k]));
    if (changed.has(k)) items.push({ k, v }); else vals[k] = v;
  });
  items.sort((a, b) => rcWhere(a.k).order - rcWhere(b.k).order);
  return { printer, prof, profOk: RC_PROFS.includes(prof), filament: String(first(cfg.filament_settings_id) || ""), material: String(first(cfg.filament_type) || ""),
    version: String(cfg.version || ""), items, vals, changedOutside: [...changed].filter((k) => !FATIADOR.defs[k]).length };
}

/* texto para copiar (WhatsApp, bloco de notas) */
export const rcText = (r, base) => {
  const lines = [`RECEITA: ${r.name}`, `Perfil de partida: ${profLabel(r.prof)} · ${r.material}`, ""];
  let last = "";
  [...(r.items || [])].sort((a, b) => rcWhere(a.k).order - rcWhere(b.k).order).forEach((x) => {
    const w = rcWhere(x.k);
    const head = w.page + (w.group ? " › " + w.group : "");
    if (head !== last) { lines.push("[" + head + "]"); last = head; }
    lines.push(`- ${rcDef(x.k).l}: ${rcFmt(x.k, base[x.k])} → ${rcFmt(x.k, x.v)}`);
  });
  if (r.tip) lines.push("", "Dica: " + r.tip);
  return lines.join("\n");
};
