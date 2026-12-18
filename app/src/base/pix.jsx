/* Parte base/pix
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */


/* ============================ PIX (v4.38) ============================
   QR estatico. v5.29: pode levar o valor (campo 54); sem valor o cliente digita no app do banco.
   Payload no padrao BR Code do Banco Central (EMV) com CRC16-CCITT. */
export const PIX_TYPES = { cnpj: "CNPJ", cpf: "CPF", celular: "Celular", email: "E-mail", aleatoria: "Chave aleatória" };
export const pixAscii = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 .,\-]/g, "").replace(/\s+/g, " ").trim();
export const pixKeyNormalized = (pix) => {
  const k = String((pix && pix.key) || "").trim();
  if (!k) return "";
  const d = k.replace(/\D/g, "");
  switch (pix.type) {
    case "cnpj": return d.length === 14 ? d : "";
    case "cpf": return d.length === 11 ? d : "";
    case "celular": { if (d.length === 13 && d.startsWith("55")) return "+" + d; return d.length === 10 || d.length === 11 ? "+55" + d : ""; }
    case "email": return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k) ? k.toLowerCase() : "";
    default: return k.length >= 8 ? k.toLowerCase() : "";
  }
};
export const pixKeyDisplay = (pix) => {
  const n = pixKeyNormalized(pix);
  if (!n) return String((pix && pix.key) || "");
  if (pix.type === "cnpj") return n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (pix.type === "cpf") return n.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  if (pix.type === "celular") return n.replace(/^\+55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
  return n;
};
export const pixReady = (pix) => !!(pix && pixKeyNormalized(pix) && pixAscii(pix.name) && pixAscii(pix.city));
export const pixCRC16 = (str) => {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
};
export const pixEmv = (id, v) => id + String(v.length).padStart(2, "0") + v;
export const pixValorTxt = (v) => { const n = Math.round((parseFloat(v) || 0) * 100) / 100; return n > 0 ? n.toFixed(2) : ""; };
export const pixPayload = (pix, valor) => {
  if (!pixReady(pix)) return "";
  const vt = pixValorTxt(valor);
  const p = pixEmv("00", "01")
    + pixEmv("26", pixEmv("00", "br.gov.bcb.pix") + pixEmv("01", pixKeyNormalized(pix)))
    + pixEmv("52", "0000") + pixEmv("53", "986") + (vt ? pixEmv("54", vt) : "") + pixEmv("58", "BR")
    + pixEmv("59", pixAscii(pix.name).slice(0, 25)) + pixEmv("60", pixAscii(pix.city).slice(0, 15))
    + pixEmv("62", pixEmv("05", "***")) + "6304";
  return p + pixCRC16(p);
};
/* matriz do QR (biblioteca qrcode-generator embutida no arquivo — funciona offline) */
export const qrMatrix = (text) => {
  if (!text || typeof qrcode !== "function") return null;
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(); const m = [];
  for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q.isDark(r, c)); m.push(row); }
  return m;
};
export function QRSvg({ text, size = 180, color = "#111" }) {
  const m = qrMatrix(text);
  if (!m) return null;
  const n = m.length, quiet = 4, tot = n + quiet * 2;
  let d = "";
  m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + quiet} ${r + quiet}h1v1h-1z`; }));
  return (
    <svg className="pix-qr" width={size} height={size} viewBox={`0 0 ${tot} ${tot}`} shapeRendering="crispEdges" style={{ display: "block", background: "#fff" }}>
      <rect width={tot} height={tot} fill="#fff" /><path d={d} fill={color} />
    </svg>
  );
}
/* arte em PNG para mandar no WhatsApp */
export const pixArtPNG = (pix, ref, logo, valor) => new Promise((resolve) => {
  const W = 900, H = 1240;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext && cv.getContext("2d");
  if (!g) return resolve("");
  const draw = (img) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    if (img) { const w = 420, h = (img.height / img.width) * w; g.drawImage(img, (W - w) / 2, 60, w, h); }
    g.textAlign = "center"; g.fillStyle = "#0A6E6D"; g.font = "700 54px 'Space Grotesk', Arial, sans-serif";
    g.fillText("Pagamento via PIX", W / 2, 250);
    g.fillStyle = "#64787A"; g.font = "400 26px Inter, Arial, sans-serif";
    const vt = pixValorTxt(valor);
    if (vt) {
      g.fillText("Escaneie o QR no app do seu banco", W / 2, 298);
      g.fillStyle = "#22302F"; g.font = "700 46px 'Space Grotesk', Arial, sans-serif";
      g.fillText("R$ " + (+vt).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), W / 2, 360);
    } else g.fillText("Escaneie o QR no app do seu banco e informe o valor", W / 2, 298);
    const m = qrMatrix(pixPayload(pix, valor)) || []; const n = m.length || 1; const box = 520; const cell = Math.floor(box / (n + 8)); const qs = cell * (n + 8);
    const x0 = (W - qs) / 2, y0 = vt ? 395 : 340;
    g.fillStyle = "#fff"; g.fillRect(x0, y0, qs, qs); g.strokeStyle = "#D3DEDE"; g.lineWidth = 2; g.strokeRect(x0 - 10, y0 - 10, qs + 20, qs + 20);
    g.fillStyle = "#111"; m.forEach((row, r) => row.forEach((on, c) => { if (on) g.fillRect(x0 + (c + 4) * cell, y0 + (r + 4) * cell, cell, cell); }));
    let y = y0 + qs + 80;
    g.fillStyle = "#64787A"; g.font = "600 26px Inter, Arial, sans-serif"; g.fillText("Chave PIX (" + (PIX_TYPES[pix.type] || "chave") + ")", W / 2, y);
    y += 52; g.fillStyle = "#22302F"; g.font = "700 40px 'JetBrains Mono', 'Courier New', monospace"; g.fillText(pixKeyDisplay(pix), W / 2, y);
    y += 56; g.fillStyle = "#45565A"; g.font = "400 28px Inter, Arial, sans-serif"; g.fillText("Favorecido: " + pix.name, W / 2, y);
    if (ref) { y += 44; g.fillStyle = "#78898A"; g.font = "400 24px Inter, Arial, sans-serif"; g.fillText("Ref.: " + ref, W / 2, y); }
    g.fillStyle = "#0D8B8A"; g.fillRect(60, H - 70, (W - 120) * 0.62, 12);
    g.fillStyle = "#F47A20"; g.fillRect(60 + (W - 120) * 0.62, H - 70, (W - 120) * 0.38, 12);
    resolve(cv.toDataURL("image/png"));
  };
  if (!logo) return draw(null);
  const im = new Image(); im.onload = () => draw(im); im.onerror = () => draw(null); im.src = logo;
});

/* ===================== CORES DISPONIVEIS + KITS (v4.39) =====================
   Cores: so as ADICIONAIS (a cor original ja aparece na foto). Opcoes = cores dos filamentos
   cadastrados (sem repetir) que o projeto nao usa, mais cores livres ("+ outra cor"). */
