/* v5.29: arquivos de impressão de cada projeto (G-code, .gcode.3mf, .3mf, .stl) guardados na nuvem,
   na mesma pasta da loja onde ficam as fotos: <loja>/arquivos/<projeto>/<arquivo>.
   G-code e STL vão compactados (gzip), o que deixa o arquivo 3 a 5 vezes menor. .3mf já vem compactado. */
import { CLOUD_BUCKET, sb, todayISO, uid } from "./ordenacao-icones-nuvem.jsx";

export const ARQ_MAX = 50 * 1024 * 1024; /* limite por arquivo do plano gratuito da nuvem */
export const arqTipo = (nome) => {
  const n = String(nome || "").toLowerCase();
  if (n.endsWith(".gcode.3mf")) return "gcode3mf";
  if (/\.(gcode|gco|g)$/.test(n)) return "gcode";
  if (n.endsWith(".3mf")) return "3mf";
  if (n.endsWith(".stl")) return "stl";
  return "outro";
};
export const ARQ_INFO = {
  gcode: { ic: "📄", lb: "G-code" }, gcode3mf: { ic: "📄", lb: "G-code (.gcode.3mf)" }, "3mf": { ic: "🧊", lb: "Projeto do fatiador" },
  stl: { ic: "🔷", lb: "Modelo STL" }, outro: { ic: "📎", lb: "Arquivo" }, link: { ic: "🔗", lb: "Link" },
};
export const arqLegivel = (a) => a && (a.kind === "gcode" || a.kind === "gcode3mf");
export const fmtMB = (b) => { const mb = (+b || 0) / 1048576; return mb >= 10 ? Math.round(mb) + " MB" : mb >= 0.1 ? mb.toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round((+b || 0) / 1024)) + " KB"; };
const temGzip = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";
const passa = async (blob, stream) => new Response(blob.stream().pipeThrough(stream)).blob();

export const arqNuvemOk = (session, cloudId) => !!(sb && session && cloudId);

export async function arqEnviar(cloudId, projId, file) {
  const kind = arqTipo(file.name);
  let blob = file, gz = false;
  if ((kind === "gcode" || kind === "stl") && temGzip()) {
    try { const z = await passa(file, new CompressionStream("gzip")); if (z.size < file.size) { blob = z; gz = true; } } catch (e) { /* manda sem compactar */ }
  }
  if (blob.size > ARQ_MAX) { const e = new Error("grande"); e.grande = true; throw e; }
  const id = uid();
  const key = `${cloudId}/arquivos/${projId}/${id}`;
  const { error } = await sb.storage.from(CLOUD_BUCKET).upload(key, blob, { upsert: true, contentType: gz ? "application/gzip" : "application/octet-stream" });
  if (error) throw error;
  return { id, name: file.name, kind, size: file.size, stored: blob.size, gz, key, date: todayISO() };
}
export async function arqBaixar(a) {
  const { data, error } = await sb.storage.from(CLOUD_BUCKET).download(a.key);
  if (error || !data) throw error || new Error("não encontrado");
  return a.gz ? passa(data, new DecompressionStream("gzip")) : data;
}
export async function arqApagar(keys) {
  const ks = (keys || []).filter(Boolean);
  if (!ks.length || !sb) return;
  try { await sb.storage.from(CLOUD_BUCKET).remove(ks); } catch (e) { /* fica órfão na nuvem, sem prejuízo */ }
}
