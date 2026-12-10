/* Parte ui/janelas-campos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { modalCode } from "../base/cores-kits.jsx";
import { ChevDownIc, Plus, XIc, num, useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";

/* ===== v4.65: janelas de confirmação/texto no visual do app (substituem as janelas cinza do navegador) ===== */
export const DLG = { open: null };
export const nativeDlg = () => typeof window !== "undefined" && (window.__useNativeDialogs || !DLG.open);
export const askConfirm = (msg, o) => (nativeDlg() ? Promise.resolve(window.confirm(msg)) : DLG.open({ kind: "confirm", msg: String(msg), ...(o || {}) }));
export const askText = (msg, o) => (nativeDlg() ? Promise.resolve(window.prompt(msg)) : DLG.open({ kind: "text", msg: String(msg), ...(o || {}) }));
export const showAlert = (msg) => (nativeDlg() ? Promise.resolve(window.alert(msg)) : DLG.open({ kind: "alert", msg: String(msg) }));
export const AppDialog = ({ dlg, done }) => {
  const [val, setVal] = useState("");
  const inRef = useRef(null);
  useEffect(() => { setVal(dlg && dlg.value ? dlg.value : ""); if (dlg && dlg.kind === "text") setTimeout(() => inRef.current && inRef.current.focus(), 30); }, [dlg]);
  const ok = () => done(dlg.kind === "text" ? (val.trim() ? val : null) : dlg.kind === "alert" ? undefined : true);
  const cancel = () => done(dlg.kind === "text" ? null : dlg.kind === "alert" ? undefined : false);
  useEffect(() => {
    if (!dlg) return;
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
      else if (e.key === "Enter" && !(e.target && e.target.tagName === "TEXTAREA")) { e.preventDefault(); e.stopPropagation(); ok(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });
  if (!dlg) return null;
  const parts = dlg.msg.split(/\n\s*\n/);
  const hasTitle = !dlg.title && parts.length > 1 && parts[0].length <= 48 && !/\n/.test(parts[0]);
  const oneLine = dlg.kind === "confirm" && !dlg.title && !/\n/.test(dlg.msg) && dlg.msg.length <= 90;
  const title = dlg.title || (hasTitle ? parts[0].replace(/^⚠\s*/, "") : dlg.kind === "text" ? dlg.msg.replace(/:$/, "") : dlg.kind === "alert" ? "Atenção" : oneLine ? dlg.msg : "Confirmar");
  const undoHint = /^(Excluir|Remover)\b/.test(dlg.msg) && !/não pode ser desfeita/i.test(dlg.msg) ? "Se precisar, dá para desfazer pela aba Ações (até 7 dias)." : "";
  const body = dlg.kind === "text" ? "" : hasTitle ? parts.slice(1).join("\n\n") : oneLine ? undoHint : dlg.msg;
  const danger = dlg.kind === "confirm" && /\b(Excluir|Apagar|APAGAR|Remover)\b/.test(dlg.msg.split("\n")[0]);
  const verb = (dlg.msg.match(/^(Excluir|Apagar|Remover|Restaurar|Aprovar|Comprimir|Concluir|Marcar)\b/) || [])[1];
  const okLabel = dlg.ok || (dlg.kind === "text" ? "Salvar" : dlg.kind === "alert" ? "Entendi" : verb || "Confirmar");
  return (
    <div className="neo-dlgov" onMouseDown={(e) => { if (e.target === e.currentTarget) cancel(); }}>
      <div className={"neo-dlg app-dlg" + (danger ? " danger" : "")} role="dialog" aria-modal="true">
        <i className="glow-run" aria-hidden="true" />
        <div className="hd"><span className="ic">{danger ? "🗑" : dlg.kind === "alert" ? "!" : dlg.kind === "text" ? "✎" : "?"}</span><b>{title}</b></div>
        {body && body !== title && <div className="bd">{body}</div>}
        {dlg.kind === "text" && <input ref={inRef} className="dlg-input" value={val} onChange={(e) => setVal(e.target.value)} placeholder={dlg.placeholder || "Digite aqui…"} />}
        <div className="ft">
          {dlg.kind !== "alert" && <button className="neo-bg2 dlg-cancel" onClick={cancel}>{dlg.cancel || "Cancelar"}</button>}
          <button className={"neo-bp dlg-ok" + (danger ? " red" : "")} onClick={ok}>{okLabel}</button>
        </div>
      </div>
    </div>
  );
};
export const Modal = ({ title, onClose, children, wide, code, cls }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); onClose && onClose(); return; }
      if (e.key === "Enter") {
        const t = e.target, tag = t && t.tagName;
        if (tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || (t && t.isContentEditable)) return;
        const dlg = t && t.closest ? t.closest("[data-modal]") : null;
        const btns = Array.from((dlg || document).querySelectorAll("button"));
        const prim = btns.reverse().find((b) => /salvar|adicionar|cadastrar|usar|confirmar|aplicar|criar|registrar|lan.ar/i.test(b.textContent || ""));
        if (prim) { e.preventDefault(); prim.click(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
  <div className="neo-ov">
    <div data-modal className={"neo-modal" + (cls ? " " + cls : "")} onClick={(e) => e.stopPropagation()} style={{ maxWidth: wide ? 780 : 520 }}>
      <i className="glow-run" aria-hidden="true" />
      <div className="neo-mhead">
        <span className="neo-code">{code || modalCode(title)}</span>
        <h3>{title}</h3>
        <button onClick={onClose} className="neo-mx" aria-label="Fechar" title="Fechar (Esc)"><XIc size={17} /></button>
      </div>
      <div className="neo-mbody">{children}</div>
    </div>
  </div>
  );
};

export const L = ({ children }) => <label style={{ display: "block", font: "600 11px Inter,sans-serif", color: "var(--t18)", marginBottom: 6, letterSpacing: ".08em", textTransform: "uppercase" }}>{children}</label>;
export const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid var(--t215)", borderRadius: 10, font: "400 14px Inter,sans-serif", color: "var(--t30)", background: "var(--t140)", boxSizing: "border-box", outline: "none", transition: "border-color .15s, box-shadow .15s" };
export const In = (props) => <input {...props} style={{ ...inputStyle, ...props.style }} />;
/* v4.68: tempo em horas + minutos (guarda horas decimais, ex.: 2h30 = 2.5) */
export const HMIn = ({ value, onChange, cls }) => {
  const empty = value === "" || value == null;
  const t = Math.round(num(value) * 60), hh = Math.floor(t / 60), mm = t % 60;
  const setHM = (h, m) => onChange(h === "" && m === "" ? "" : Math.max(0, num(h)) + Math.max(0, Math.min(59, num(m))) / 60);
  const unit = { position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", font: "600 12px Inter,sans-serif", color: "var(--t53)", pointerEvents: "none" };
  return (
    <div className={"hm-in" + (cls ? " " + cls : "")} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      <div style={{ position: "relative" }}><In className="hm-h" type="number" min="0" value={empty ? "" : hh} onChange={(e) => setHM(e.target.value, empty ? "" : mm)} placeholder="0" style={{ paddingRight: 30 }} /><span style={unit}>h</span></div>
      <div style={{ position: "relative" }}><In className="hm-m" type="number" min="0" max="59" value={empty ? "" : mm} onChange={(e) => setHM(empty ? "" : hh, e.target.value)} placeholder="0" style={{ paddingRight: 40 }} /><span style={unit}>min</span></div>
    </div>
  );
};
export const Sel = (props) => <select {...props} style={{ ...inputStyle, ...props.style }} />;
export const Row = ({ children, cols = 2 }) => <div className={"neo-row c" + cols} style={{ display: "grid", gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gap: 12, marginBottom: 12 }}>{children}</div>;

export const Combo = ({ value, onChange, options, placeholder = "Selecionar…", style }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const boxRef = useRef(null);
  const inRef = useRef(null);
  const sel = options.find((o) => o.value === value);
  const list = !q ? options : options.filter((o) => ((o.label || "") + " " + (o.sub || "")).toLowerCase().includes(q.toLowerCase()));
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  useEffect(() => { if (open) { setQ(""); setHi(0); const t = setTimeout(() => inRef.current && inRef.current.focus(), 10); return () => clearTimeout(t); } }, [open]);
  const pick = (o) => { onChange(o.value); setOpen(false); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); setHi((h) => Math.min(list.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (list[hi]) pick(list[hi]); }
    else if (e.key === "Escape") { e.stopPropagation(); setOpen(false); }
  };
  return (
    <div ref={boxRef} className="neo-combo" style={{ position: "relative", ...style }}>
      <button type="button" onClick={() => setOpen((v) => !v)} style={{ ...inputStyle, textAlign: "left", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", ...(open ? { borderColor: "var(--t29)", boxShadow: "0 0 0 3px var(--t136)" } : null) }}>
        <span style={{ flex: 1, color: sel ? "var(--t36)" : "var(--t4)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sel ? sel.label : placeholder}</span>
        <ChevDownIc size={16} style={{ color: "var(--t7)", flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
      </button>
      {open && (
        <div style={{ position: "absolute", zIndex: 80, top: "calc(100% + 6px)", left: 0, right: 0, background: "var(--t143)", border: "1px solid var(--t66)", borderRadius: 12, boxShadow: "0 18px 40px var(--t150), 0 0 20px var(--t41)", overflow: "hidden", backdropFilter: "blur(10px)" }}>
          <div style={{ padding: 8, borderBottom: "1px solid var(--t16)" }}>
            <input ref={inRef} value={q} onChange={(e) => { setQ(e.target.value); setHi(0); }} onKeyDown={onKey} placeholder="Buscar…" style={{ ...inputStyle, padding: "7px 10px" }} />
          </div>
          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {list.length === 0 ? <div style={{ padding: "10px 12px", font: "400 13px Inter,sans-serif", color: "var(--t53)" }}>Nada encontrado.</div>
              : list.map((o, i) => (
                <div key={(o.value === "" ? "__none" : o.value)} onMouseEnter={() => setHi(i)} onMouseDown={(e) => { e.preventDefault(); pick(o); }} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", cursor: "pointer", background: i === hi ? "var(--t52)" : "transparent", boxShadow: i === hi ? "inset 3px 0 0 var(--t19)" : "none", borderBottom: "1px solid var(--t240)" }}>
                  <span style={{ flex: 1, font: "500 13.5px Inter,sans-serif", color: (o.value === "" ? "var(--t53)" : "var(--t36)"), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{o.label}</span>
                  {o.sub && <span style={{ font: "400 11.5px Inter,sans-serif", color: "var(--t53)", flexShrink: 0 }}>{o.sub}</span>}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const Btn = ({ children, onClick, kind = "primary", small, style, disabled, title, className }) => {
  const base = {
    display: "inline-flex", alignItems: "center", gap: 6, cursor: disabled ? "default" : "pointer",
    borderRadius: small ? 9 : 11, font: `600 ${small ? 12.5 : 14}px Inter,sans-serif`,
    padding: small ? "6px 12px" : "10px 18px", border: "1px solid transparent",
    opacity: disabled ? 0.45 : 1,
  };
  const kinds = {
    primary: { background: "linear-gradient(135deg,#FF9A3D,#F5821F)", color: "#1a0d02", boxShadow: "0 6px 18px var(--t117)" },
    orange: { background: "linear-gradient(135deg,#FF9A3D,#F5821F)", color: "#1a0d02", boxShadow: "0 6px 18px var(--t117)" },
    ghost: { background: "var(--t40)", color: "var(--t7)", border: "1px solid var(--t31)" },
    danger: { background: "var(--t40)", color: "var(--t63)", border: "1px solid var(--t111)" },
  };
  return <button disabled={disabled} onClick={onClick} title={title} className={"neo-btn k-" + kind + (className ? " " + className : "")} style={{ ...base, ...kinds[kind], ...style }}>{children}</button>;
};

export const BrandMark = ({ size = 160, opacity = 1 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width={size} height={size} style={{ opacity }}>
    <defs>
      <linearGradient id="brandmarkGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--t241)" /><stop offset="1" stopColor="var(--t242)" />
      </linearGradient>
      <clipPath id="brandmarkClip"><path d="M60 22 L100 98 L78 98 L60 60 L42 98 L20 98 Z" /></clipPath>
    </defs>
    <g clipPath="url(#brandmarkClip)">
      <rect x="18" y="24" width="84" height="9" fill="url(#brandmarkGrad)" />
      <rect x="18" y="36" width="84" height="9" fill="url(#brandmarkGrad)" />
      <rect x="18" y="48" width="84" height="9" fill="url(#brandmarkGrad)" />
      <rect x="18" y="60" width="84" height="9" fill="url(#brandmarkGrad)" />
      <rect x="18" y="72" width="84" height="9" fill="url(#brandmarkGrad)" />
      <rect x="18" y="84" width="84" height="9" fill="url(#brandmarkGrad)" />
      <rect x="18" y="96" width="84" height="2" fill="url(#brandmarkGrad)" />
    </g>
  </svg>
);

/* v5.0: estado vazio com ícone em destaque e botão de ação */
export const Empty = ({ icon: Icon, text, hint, action, onAction }) => (
  <div className="neo-emptyx">
    <div className="bm"><BrandMark size={200} opacity={.045} /></div>
    <div className="in">
      <div className="orb"><span className="r1" /><span className="r2" /><Icon size={28} /></div>
      <div className="tx">{text}</div>
      {hint && <div className="hn">{hint}</div>}
      {action && onAction && <button type="button" className="neo-emptyx-btn" onClick={onAction}><Plus size={15} />{action}</button>}
    </div>
  </div>
);

export const Card = ({ children, style }) => (
  <div className="g-card" style={{ background: "var(--t28)", border: "1px solid var(--t5)", borderRadius: 14, padding: 18, ...style }}>{children}</div>
);

/* ===================== v4.45: CENTRAL DE COMANDO (pecas visuais) ===================== */
/* clareia/escurece uma cor #rgb ou #rrggbb (amt de -1 a 1) */
