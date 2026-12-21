/* v5.14 — Carretel 3D (Modelo I, "Carretel Flutuante Premium").
   Desenho feito só com SVG (sem imagem por cor e sem biblioteca 3D):
   - o carretel (preto grafite) é um círculo "deitado" em perspectiva; o filamento enrolado
     é uma pilha de elipses da cor cadastrada (cada elipse vira um sulco do fio);
   - a quantidade de fio enrolado acompanha o estoque (carretel cheio = fio até a borda);
   - abaixo, um medidor em meia-lua com o percentual (estoque ÷ capacidade de referência).
   Acabamento (v5.33): brilho (padrão, com reflexo), fosco (sem reflexo), seda, metálico e translúcido,
   pelo campo f.finish ou descoberto pelo nome (base/acabamentos.js). */
import { useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { finishInfo } from "../base/acabamentos.js";

const hex2rgb = (h) => {
  let s = String(h || "").trim().replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(s)) return [110, 120, 125];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const rgb2hex = (r) => "#" + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/* mistura a cor com branco (t>0) ou com preto (t<0) */
const tone = (h, t) => { const c = hex2rgb(h); return rgb2hex(c.map((v) => (t >= 0 ? v + (255 - v) * t : v * (1 + t)))); };
const luma = (h) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/* "escuro de verdade" (preto, chumbo): olha o canal mais forte, assim azul puro não vira preto */
const isBlackish = (h) => Math.max(...hex2rgb(h)) < 70;

/* v5.33: o acabamento vem de base/acabamentos.js (campo f.finish ou descoberto pelo nome);
   aqui só interessa o "jeito de desenhar": gloss (brilho normal), matte (fosco), silk, metal ou transl */
export const filFinish = (f) => finishInfo(f).look;

/* quantos carretéis de 1 kg o cadastro representa (ex.: 3000 g comprados = 3 carretéis) */
export const spoolCount = (qtyG) => Math.max(1, Math.round((Number(qtyG) || 0) / 1000));
const capTxt = (g) => { g = Number(g) || 0; return g >= 1000 ? `de ${String(+(g / 1000).toFixed(1)).replace(".", ",")} kg` : `de ${Math.round(g)} g`; };

/* cor do medidor: acompanha o filamento, mas com contraste no fundo escuro */
export const gaugeColor = (hex) => (isBlackish(hex) ? "#9AA6AC" : luma(hex) > 0.9 ? "#E9EEF0" : luma(hex) < 0.2 ? tone(hex, 0.22) : hex);

let SEQ = 0;
export function Carretel({ f, pct, capG, low, size = 132, gauge = true, animate = true }) {
  const [id] = useState(() => "cr" + (++SEQ));
  const [on, setOn] = useState(!animate);
  useEffect(() => { if (!animate) return; const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, [animate]);
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const fin = filFinish(f);
  let base = (f && f.colorHex) || "#7A8488";
  const dark = isBlackish(base);
  if (dark) base = "#30353A";                       /* preto: cinza-chumbo para aparecer no carretel */
  const veryLight = luma(base) > 0.9;
  const edge = veryLight ? "#C9D0D3" : tone(base, -0.42); /* sulcos entre as voltas */
  const hi = tone(base, dark ? 0.35 : 0.5), lo = tone(base, -0.55);

  /* geometria (coordenadas locais do carretel; o grupo é rodado e achatado = perspectiva) */
  const R = 50, RIM_IN = 44, HUB = 16, HOLE = 8.5, D = 56;
  const rf = HUB + 6 + (R - 2.5 - HUB - 6) * Math.max(0.08, p / 100); /* raio do fio enrolado */
  const steps = 15;
  const layers = [];
  for (let i = 0; i <= steps; i++) layers.push(D - 2 - ((D - 6) * i) / steps);

  /* janelas do carretel (6 aberturas entre os raios) */
  const win = [];
  const sw = 4.2; /* meia largura do raio */
  for (let k = 0; k < 6; k++) {
    const a0 = (k * 60 - 90) * Math.PI / 180, a1 = ((k + 1) * 60 - 90) * Math.PI / 180;
    const ro = RIM_IN - 1.5, ri = HUB + 3;
    const o0 = a0 + Math.asin(sw / ro), o1 = a1 - Math.asin(sw / ro), i0 = a0 + Math.asin(sw / ri), i1 = a1 - Math.asin(sw / ri);
    const P = (r, a) => `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
    win.push(`M${P(ro, o0)}A${ro},${ro} 0 0 1 ${P(ro, o1)}L${P(ri, i1)}A${ri},${ri} 0 0 0 ${P(ri, i0)}Z`);
  }
  const circ = (r) => `M${-r},0a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
  const flangePath = circ(R) + win.join("") + circ(HOLE);

  /* brilho do fio conforme acabamento */
  const shine = fin === "silk"
    ? [[0, hi, 0.9], [0.22, base, 1], [0.34, tone(base, 0.75), 1], [0.42, base, 1], [0.78, lo, 1], [1, tone(base, -0.7), 1]]
    : fin === "metal"
      ? [[0, tone(base, 0.7), 1], [0.18, tone(base, -0.25), 1], [0.36, tone(base, 0.6), 1], [0.55, tone(base, -0.3), 1], [0.72, tone(base, 0.25), 1], [1, tone(base, -0.65), 1]]
      : fin === "matte"
        ? [[0, tone(base, 0.1), 1], [0.5, base, 1], [1, tone(base, -0.28), 1]]   /* fosco: quase sem variação de luz */
        : [[0, tone(base, 0.22), 1], [0.3, base, 1], [0.8, tone(base, -0.32), 1], [1, tone(base, -0.55), 1]];
  const fop = fin === "transl" ? 0.62 : 1;

  /* medidor em meia-lua */
  const W = 140, H = gauge ? 146 : 104, gx = 70, gy = 142, gr = 56;
  const arcLen = Math.PI * gr;
  const gcol = gaugeColor((f && f.colorHex) || base);
  const ticks = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI + (Math.PI * i) / 10; const r1 = gr - 9, r2 = gr - (i % 5 === 0 ? 15 : 12); ticks.push(<line key={i} x1={gx + r1 * Math.cos(a)} y1={gy + r1 * Math.sin(a)} x2={gx + r2 * Math.cos(a)} y2={gy + r2 * Math.sin(a)} />); }

  const G = "translate(60 50) rotate(24) scale(0.56 0.9)";
  return (
    <svg className={"crt" + (low ? " low" : "")} viewBox={`0 0 ${W} ${H}`} width={size} height={size * H / W} role="img" aria-label={`${(f && f.name) || "Filamento"}: ${Math.round(p)}%`}>
      <defs>
        <linearGradient id={id + "fl"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5C666E" /><stop offset=".45" stopColor="#2A3036" /><stop offset="1" stopColor="#121518" /></linearGradient>
        <linearGradient id={id + "rm"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3A4249" /><stop offset="1" stopColor="#0B0D0F" /></linearGradient>
        <linearGradient id={id + "fi"} gradientUnits="userSpaceOnUse" x1="0" y1={-rf} x2="0" y2={rf}>
          {shine.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}
        </linearGradient>
        <radialGradient id={id + "sh"} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <linearGradient id={id + "ga"} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={gcol} stopOpacity=".75" /><stop offset="1" stopColor={gcol} /></linearGradient>
      </defs>

      {/* sombra discreta embaixo do carretel */}
      <ellipse cx="80" cy="96" rx="44" ry="5" fill={`url(#${id}sh)`} />

      <g transform={G}>
        {/* aba de trás */}
        <path d={circ(R)} transform={`translate(${D + 4} 0)`} fill={`url(#${id}rm)`} />
        <path d={circ(R)} transform={`translate(${D} 0)`} fill="#1A1E22" stroke="#4A535B" strokeWidth="1" />
        {/* miolo */}
        <rect x="0" y={-HUB} width={D} height={HUB * 2} fill="#14181B" />
        {/* fio enrolado: uma elipse por volta (sulcos) */}
        <g opacity={fop}>
          {layers.map((x, i) => <path key={i} d={circ(rf)} transform={`translate(${x.toFixed(2)} 0)`} fill={`url(#${id}fi)`} stroke={edge} strokeOpacity={dark ? 0.9 : 0.55} strokeWidth="0.9" />)}
          {/* frente do rolo, vista pelas janelas: anéis das voltas */}
          <path d={circ(rf)} transform="translate(3 0)" fill={tone(base, dark ? 0 : -0.3)} />
          {[0.92, 0.82, 0.72, 0.62].map((k, i) => rf * k > HUB + 2 && <path key={i} d={circ(rf * k)} transform="translate(3 0)" fill="none" stroke={edge} strokeOpacity=".5" strokeWidth=".8" />)}
          {(fin === "silk" || fin === "metal" || fin === "gloss" || fin === "transl") && <path d={`M-1,${-rf * 0.86} L${D - 4},${-rf * 0.86}`} stroke="#fff" strokeOpacity={fin === "metal" ? 0.55 : fin === "silk" ? 0.4 : 0.22} strokeWidth={fin === "gloss" ? 1.4 : 2} strokeLinecap="round" />}
        </g>
        {/* aba da frente: espessura da borda + face com raios */}
        <path d={circ(R) + circ(RIM_IN)} fillRule="evenodd" transform="translate(2 0)" fill="#0E1113" />
        <path d={flangePath} fillRule="evenodd" fill={`url(#${id}fl)`} stroke="#6E7A83" strokeOpacity=".55" strokeWidth=".8" />
        <path d={circ(R - 2.2)} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="1.2" />
        <path d={circ(HUB + 3)} fill="none" stroke="#7D8992" strokeOpacity=".35" strokeWidth="1" />
        <path d={`M${-R + 3},-6 A${R - 3},${R - 3} 0 0 1 -6,${-R + 3}`} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {gauge && <g className="crt-g">
        <path d={`M${gx - gr},${gy} A${gr},${gr} 0 0 1 ${gx + gr},${gy}`} fill="none" stroke="rgba(127,154,155,.16)" strokeWidth="7" strokeLinecap="round" />
        {p > 0 && <path d={`M${gx - gr},${gy} A${gr},${gr} 0 0 1 ${gx + gr},${gy}`} fill="none" stroke={`url(#${id}ga)`} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={arcLen} strokeDashoffset={on ? arcLen * (1 - p / 100) : arcLen} className="crt-arc" style={{ filter: `drop-shadow(0 0 4px ${gcol}88)` }} />}
        <g stroke="rgba(160,185,186,.35)" strokeWidth="1">{ticks}</g>
      </g>}

      {gauge && <>
        <text x={gx} y={gy - 17} textAnchor="middle" className="crt-pct">{Math.round(p)}%</text>
        <text x={gx} y={gy - 5} textAnchor="middle" className="crt-cap">{capTxt(capG)}</text>
      </>}
    </svg>
  );
}
