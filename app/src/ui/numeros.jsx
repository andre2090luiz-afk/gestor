/* Parte ui/numeros
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { ca } from "../base/cores-kits.jsx";
import { fmtN, useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { smoothPath } from "./comando-pecas.jsx";
import { Card } from "./janelas-campos.jsx";

/* ===================== v4.46: NUMEROS DO NEGOCIO (pecas animadas) ===================== */
export const reduceMotion = () => { try { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
/* numero que "conta" ate o valor */
export const CountUp = ({ value, format, ms = 700 }) => {
  const v = Number(value) || 0;
  const [shown, setShown] = useState(reduceMotion() ? v : 0);
  const fromRef = useRef(reduceMotion() ? v : 0);
  useEffect(() => {
    if (reduceMotion() || typeof requestAnimationFrame !== "function") { setShown(v); fromRef.current = v; return; }
    const now = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());
    const from = fromRef.current, t0 = now(); let raf;
    const step = () => {
      const k = Math.min(1, (now() - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      const cur = from + (v - from) * e; setShown(k >= 1 ? v : cur); fromRef.current = k >= 1 ? v : cur;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return <span className="neo-num">{format ? format(shown) : Math.round(shown)}</span>;
};
/* cartao que aparece ao rolar a pagina */
export const Reveal = ({ children, className, style, delay = 0, onClick, title }) => {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || reduceMotion()) { setOn(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { setOn(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    const safety = setTimeout(() => setOn(true), 2500);
    return () => { io.disconnect(); clearTimeout(safety); };
  }, []);
  return <div ref={ref} onClick={onClick} title={title} className={"neo-rv" + (on ? " in" : "") + (className ? " " + className : "")} style={{ transitionDelay: delay + "ms", ...style }}>{children}</div>;
};
/* anel de progresso que enche ao aparecer */
export const Ring = ({ pct, size = 52, stroke = 6, color = "var(--t7)", track = "rgba(127,154,155,.15)", children }) => {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, []);
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, p = Math.max(0, Math.min(100, Number(pct) || 0));
  return (
    <div className="neo-ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {p > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={on ? C * (1 - p / 100) : C} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)", filter: `drop-shadow(0 0 4px ${ca(color, "88")})` }} />}
      </svg>
      <div className="neo-ring-c">{children}</div>
    </div>
  );
};
/* velocimetro da saude financeira */
export const Gauge = ({ score }) => {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 80); return () => clearTimeout(t); }, []);
  const s = Math.max(0, Math.min(100, score)), L = Math.PI * 90;
  const ang = -90 + (on ? s : 0) * 1.8;
  return (
    <svg viewBox="0 0 220 128" className="neo-gauge" aria-hidden="true">
      <defs><linearGradient id="neoGg"><stop offset="0" stopColor="var(--t246)" /><stop offset=".5" stopColor="var(--t58)" /><stop offset="1" stopColor="var(--t29)" /></linearGradient></defs>
      <path d="M20 115 A90 90 0 0 1 200 115" fill="none" stroke="var(--t247)" strokeWidth="14" strokeLinecap="round" />
      <path d="M20 115 A90 90 0 0 1 200 115" fill="none" stroke="url(#neoGg)" strokeWidth="14" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={on ? L * (1 - s / 100) : L} style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)" }} />
      {[0, 25, 50, 75, 100].map((t) => { const a = Math.PI * (1 - t / 100); return <line key={t} x1={110 + 70 * Math.cos(a)} y1={115 - 70 * Math.sin(a)} x2={110 + 64 * Math.cos(a)} y2={115 - 64 * Math.sin(a)} stroke="rgba(230,241,241,.35)" strokeWidth="2" />; })}
      <g style={{ transform: `rotate(${ang}deg)`, transformOrigin: "110px 115px", transition: "transform 1.2s cubic-bezier(.2,.8,.2,1)" }}>
        <line x1="110" y1="115" x2="110" y2="42" stroke="#E6F1F1" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="110" cy="115" r="7" fill="#E6F1F1" /><circle cx="110" cy="115" r="12" fill="none" stroke="var(--t26)" />
    </svg>
  );
};
/* rosca "holografica": fatias com brilho, anel externo girando, centro mostra a fatia em foco */
export const HoloDonut = ({ items, unit, totalLabel, gid = "hd" }) => {
  const [hi, setHi] = useState(-1);
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 80); return () => clearTimeout(t); }, []);
  const total = items.reduce((s, x) => s + x.value, 0) || 1;
  const R = 62, C = 2 * Math.PI * R, gap = items.length > 1 ? 3 : 0;
  let acc = 0;
  const focus = hi >= 0 ? items[hi] : null;
  return (
    <div className="neo-donut">
      {/* v5.23: o anel pontilhado que gira fica numa camada própria por cima (mesmo desenho), para o navegador não redesenhar a rosca inteira a cada quadro */}
      <div className="neo-donut-pic">
      <svg viewBox="0 0 180 180" aria-hidden="true" className="neo-donut-spin neo-spin-slow"><circle cx="90" cy="90" r="84" fill="none" stroke="var(--t144)" strokeWidth="1" strokeDasharray="2 6" /></svg>
      <svg viewBox="0 0 180 180" aria-hidden="true">
        <circle cx="90" cy="90" r="74" fill="none" stroke="var(--t93)" strokeWidth="1" />
        <circle cx="90" cy="90" r={R} fill="none" stroke="var(--t248)" strokeWidth="16" />
        {items.map((x, i) => {
          const len = Math.max(0, (x.value / total) * C - gap);
          const el = (
            <circle key={i} cx="90" cy="90" r={R} fill="none" stroke={x.color} strokeWidth={hi === i ? 20 : 16}
              strokeDasharray={`${on ? len : 0} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 90 90)"
              style={{ transition: "stroke-dasharray 1s cubic-bezier(.2,.8,.2,1), stroke-width .15s", filter: `drop-shadow(0 0 ${hi === i ? 8 : 4}px ${ca(x.glow || x.color, "aa")})`, cursor: "pointer" }}
              onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(-1)} />
          );
          acc += (x.value / total) * C;
          return el;
        })}
        <circle cx="90" cy="90" r="44" fill="var(--t249)" stroke="var(--t124)" />
        <text x="90" y="84" textAnchor="middle" className="neo-donut-l">{focus ? (focus.name.length > 14 ? focus.name.slice(0, 13) + "…" : focus.name) : totalLabel}</text>
        <text x="90" y="104" textAnchor="middle" className="neo-donut-v">{focus ? `${fmtN(focus.value / total * 100, 0)}%` : unit(total)}</text>
      </svg>
      </div>
      <div className="neo-donut-leg">
        {items.slice(0, 6).map((x, i) => (
          <div key={i} className={"neo-dl" + (hi === i ? " on" : "")} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(-1)}>
            <i style={{ background: x.color, boxShadow: `0 0 8px ${x.glow || x.color}` }} />
            <span className="n">{x.name}</span>
            <span className="v">{unit(x.value)}</span>
            <span className="p">{fmtN(x.value / total * 100, 0)}%</span>
            <div className="bar"><b style={{ width: on ? (x.value / total * 100) + "%" : 0, background: x.color }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
};
/* linha de tendencia pequena */
/* v5.0: minigráfico com área suave e ponto no último valor */
export const Spark = ({ values, color = "var(--t7)" }) => {
  const v = (values || []).map((x) => Number(x) || 0);
  if (v.length < 2 || v.every((x) => x === 0)) return null;
  const mx = Math.max(...v), mn = Math.min(...v), rg = mx - mn || 1;
  const P = v.map((x, i) => [(i / (v.length - 1)) * 66 + 2, 22 - ((x - mn) / rg) * 18]);
  const line = smoothPath(P);
  const gid = "sp" + Math.abs(v.reduce((a, x, i) => a + x * (i + 3), 0) | 0).toString(36) + String(color).length;
  const last = P[P.length - 1];
  return (
    <svg viewBox="0 0 72 26" className="neo-spark" aria-hidden="true">
      <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".32" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line}L${last[0]},26L${P[0][0]},26Z`} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill={color} />
    </svg>
  );
};

export const Stat = ({ label, value, sub, icon: Icon, accent = "#14A6A4" }) => (
  <Card style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
    <div style={{ background: ca(accent, "18"), color: accent, borderRadius: 10, padding: 9, flexShrink: 0 }}><Icon size={19} /></div>
    <div style={{ minWidth: 0 }}>
      <div style={{ font: "600 11.5px Inter,sans-serif", color: "var(--t4)", textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>
      <div style={{ font: "700 20px 'Space Grotesk',sans-serif", color: "var(--t36)", marginTop: 2, whiteSpace: "nowrap" }}>{value}</div>
      {sub && <div style={{ font: "400 12px Inter,sans-serif", color: "var(--t243)", marginTop: 2 }}>{sub}</div>}
    </div>
  </Card>
);

export const NicheChip = ({ children }) => (
  <span style={{ background: "var(--t88)", color: "var(--t7)", border: "1px solid var(--t250)", borderRadius: 999, padding: "2px 9px", font: "600 11px Inter,sans-serif", whiteSpace: "nowrap" }}>{children}</span>
);

/* --------------------- extra materials (shared editor) ----------------- */
