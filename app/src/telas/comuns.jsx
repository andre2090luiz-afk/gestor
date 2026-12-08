/* Tela comuns
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { useApp } from "../contexto.jsx";

/* =============================== SUB-TABS =============================== */
export function SubTabs({ tabs, value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 16, borderBottom: "1px solid var(--t5)", flexWrap: "wrap" }}>
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)} style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", cursor: "pointer",
          background: "none", border: "none", borderBottom: value === t.id ? "3px solid var(--t265)" : "3px solid transparent",
          font: "600 13px Inter,sans-serif", color: value === t.id ? "var(--t7)" : "var(--t243)",
        }}>
          {t.icon && <t.icon size={14} />}{t.label}
          {t.count !== undefined && t.count > 0 && <span style={{ background: "var(--t276)", color: "var(--t86)", borderRadius: 999, padding: "1px 7px", font: "700 10.5px Inter,sans-serif" }}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SectionHead({ title, count, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
      <h2 style={{ margin: 0, font: "700 21px 'Space Grotesk',sans-serif", color: "var(--t36)" }}>
        {title}{count !== undefined && <span style={{ font: "600 13px 'JetBrains Mono',monospace", color: "var(--t243)", marginLeft: 8 }}>({count})</span>}
      </h2>
      <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>{children}</div>
    </div>
  );
}
