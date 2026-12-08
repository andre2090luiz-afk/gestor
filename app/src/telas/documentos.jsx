/* Tela documentos
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { LOGO_DOC } from "../base/cores-kits.jsx";
import { PrintIc, useEffect } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn } from "../ui/janelas-campos.jsx";

export function PrintFrame({ children, onClose, title }) {
  useEffect(() => { const k = (e) => { if (e.key === "Escape" && !document.querySelector(".neo-dlgov")) { e.preventDefault(); onClose && onClose(); } }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="print-doc neo-printov" style={{ position: "fixed", inset: 0, background: "var(--t284)", backdropFilter: "blur(6px)", zIndex: 60, overflowY: "auto", padding: "26px 16px" }} onClick={onClose}>
      <div className="no-print" style={{ maxWidth: 780, margin: "0 auto 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--t37)", font: "700 15px 'Space Grotesk',sans-serif" }}><span className="neo-code">DOCUMENTO</span>{title}</span>
        <div style={{ display: "flex", gap: 10 }}>
          <Btn kind="orange" onClick={(e) => { e.stopPropagation(); window.print(); }}><PrintIc size={15} />Imprimir / Salvar PDF</Btn>
          <Btn kind="ghost" onClick={onClose}>Fechar</Btn>
        </div>
      </div>
      <div className="print-sheet" onClick={(e) => e.stopPropagation()} style={{ background: "#fff", maxWidth: 780, margin: "0 auto", borderRadius: 10, boxShadow: "0 24px 60px var(--t285)", padding: "34px 38px", minHeight: 500 }}>
        {children}
      </div>
    </div>
  );
}

export function DocHeader({ docTitle, docCode }) {
  const { data } = useApp();
  const si = data.storeInfo || {};
  return (
    <React.Fragment>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
        <img src={LOGO_DOC} alt={si.name} style={{ width: 200, height: "auto" }} />
        <div style={{ textAlign: "right", font: "400 11.5px Inter,sans-serif", color: "#45565A", lineHeight: 1.6 }}>
          <div style={{ font: "700 16px 'Space Grotesk',sans-serif", color: "#0A6E6D" }}>{si.name}</div>
          {si.cnpj && <div>CNPJ: {si.cnpj}</div>}
          {si.address && <div>{si.address}</div>}
          {si.city && <div>{si.city}</div>}
          {si.phone && <div>📱 {si.phone}</div>}
          {si.email && <div>E-mail: {si.email}</div>}
          {si.instagram && <div>Instagram: @{String(si.instagram).replace("@", "")}</div>}
        </div>
      </div>
      <div style={{ height: 4, background: "linear-gradient(90deg,#0D8B8A 0%,#0D8B8A 62%,#F47A20 62%,#F47A20 100%)", borderRadius: 99, margin: "16px 0 20px" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
        <div style={{ font: "700 22px 'Space Grotesk',sans-serif", color: "#22302F" }}>{docTitle}</div>
        {docCode && <div style={{ font: "600 13px 'JetBrains Mono',monospace", color: "var(--t257)" }}>{docCode}</div>}
      </div>
    </React.Fragment>
  );
}

export function DocFooter() {
  const { data } = useApp();
  const si = data.storeInfo || {};
  return (
    <div style={{ marginTop: 30, paddingTop: 14, borderTop: "1px solid #E3EAEA", textAlign: "center", font: "500 11.5px Inter,sans-serif", color: "var(--t257)" }}>
      {si.name} — {si.tagline || "suas ideias, impressas em 3D"}{si.phone ? ` · ${si.phone}` : ""}{si.instagram ? ` · Instagram: @${String(si.instagram).replace("@", "")}` : ""}
    </div>
  );
}
