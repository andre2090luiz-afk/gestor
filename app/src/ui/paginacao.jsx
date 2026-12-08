/* Parte ui/paginacao
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { Btn } from "./janelas-campos.jsx";

/* ================================ APP ================================ */
export function Pager({ total, page, per, setPage }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return null;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "center", padding: "14px 0 4px", font: "500 13px Inter,sans-serif", color: "var(--t4)", flexWrap: "wrap" }}>
      <Btn small kind="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Anterior</Btn>
      <span>Página {page} de {pages} · {total} itens</span>
      <Btn small kind="ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Próxima ›</Btn>
    </div>
  );
}
/* selo de gravacao no rodape: mostra se o ultimo salvamento foi gravado mesmo */
export function SaveBadge({ state }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(t); }, []);
  if (!state.ok) {
    return <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--t255)", font: "700 10.5px Inter,sans-serif", marginBottom: 6 }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#F0605F", display: "inline-block" }} />NÃO SALVO
    </div>;
  }
  if (!state.at) return null;
  const secs = Math.max(0, Math.round((Date.now() - state.at) / 1000));
  const quando = secs < 20 ? "agora" : secs < 60 ? `há ${secs}s` : secs < 3600 ? `há ${Math.round(secs / 60)} min` : `há ${Math.round(secs / 3600)}h`;
  return <div style={{ display: "flex", alignItems: "center", gap: 5, color: state.photoWarn ? "var(--t86)" : "var(--t256)", font: "600 10.5px Inter,sans-serif", marginBottom: 6 }}>
    <span style={{ width: 7, height: 7, borderRadius: "50%", background: state.photoWarn ? "#F47A20" : "#2F9E8C", display: "inline-block" }} />
    {state.photoWarn ? `salvo ${quando} · fotos pendentes` : `salvo ${quando}`}
  </div>;
}

/* ============================ ACOES / HISTORICO (v4.41) ============================
   Cada mudanca nos dados vira uma "acao" com o antes/depois de tudo o que mudou
   (pedido, filamento, impressora, estoque, financeiro... tudo junto).
   Desfazer aplica o "antes" por cima do estado atual:
   - quantidades (estoque, horas, gramas) voltam pela DIFERENCA, sem estragar o que veio depois;
   - outros campos voltam se ninguem mexeu depois; se mexeram, e conflito e o sistema avisa.
   Guardado 7 dias no navegador (chave separada, fotos ficam como etiqueta leve). */
