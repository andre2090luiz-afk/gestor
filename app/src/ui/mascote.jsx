/* v5.22 — Mascote robô da PrintAR (no lugar da logo "A" girando, ao lado do Assistente PrintAR na tela Comando).
   Imagens: ilustracoes/mascote/*.webp (320 px, fundo transparente, todas na mesma escala e com o rosto no mesmo ponto,
   por isso dá para trocar de expressão sem o robô "pular").
   Como ele se comporta:
   - a expressão base segue o aviso que o Assistente está mostrando (ver HUMOR abaixo);
   - flutua de leve o tempo todo e pisca de vez em quando (quando está com a cara normal);
   - ao abrir o Gestor ele acena; de tempos em tempos dá um pulinho/aceno;
   - quando uma venda nova é registrada, comemora por alguns segundos;
   - sem mexer no Gestor por 3 minutos, dorme; ao voltar, acena;
   - clicar nele faz um carinho (olhos de coração).
   Com as animações desligadas (Configurações) ou "reduzir movimento" do sistema, ele fica parado, só troca a expressão. */
import { useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";

export const MASC_DIR = "ilustracoes/mascote/";
export const MASC_CARAS = ["neutro", "piscando", "feliz", "acenando", "comemorando", "pensativo", "preocupado", "surpreso", "apaixonado", "dormindo", "piscadinha"];

/* aviso do Assistente (k + tom) -> expressão */
export const mascHumor = (aviso) => {
  if (!aviso) return "neutro";
  const k = aviso.k, w = aviso.tone === "w";
  if (k === "late") return "preocupado";
  if (k === "fix") return w ? "preocupado" : "pensativo";
  if (k === "pay" || k === "orc" || k === "mnt") return "pensativo";
  if (k === "fil" || k === "mat") return "surpreso";
  if (k === "move") return "piscadinha";
  return "neutro";
};

const SONO_MS = 3 * 60 * 1000;
let jaAcenou = false; /* acena só na primeira vez que a tela Comando aparece em cada abertura do Gestor */

export function Mascote({ humor = "neutro", vendas = 0, parado = false, className = "" }) {
  const [evento, setEvento] = useState(jaAcenou ? null : "acenando"); /* expressão passageira por cima do humor */
  const [pisca, setPisca] = useState(false);
  const [pulo, setPulo] = useState(jaAcenou ? 0 : 1);
  const [dorme, setDorme] = useState(false);
  const tEv = useRef(null), vendasAnt = useRef(vendas), dormeRef = useRef(false);

  const mostra = (cara, ms) => { clearTimeout(tEv.current); setEvento(cara); setPulo((x) => x + 1); tEv.current = setTimeout(() => setEvento(null), ms); };

  useEffect(() => { if (!jaAcenou) { jaAcenou = true; tEv.current = setTimeout(() => setEvento(null), 2600); } return () => clearTimeout(tEv.current); }, []);

  /* venda nova -> comemora */
  useEffect(() => { if (vendas > vendasAnt.current) mostra("comemorando", 4200); vendasAnt.current = vendas; }, [vendas]);

  /* pisca a cada 3–7 s */
  useEffect(() => {
    let t; const prox = () => { t = setTimeout(() => { setPisca(true); setTimeout(() => setPisca(false), 160); prox(); }, 3000 + Math.random() * 4000); };
    prox(); return () => clearTimeout(t);
  }, []);

  /* de vez em quando (40–80 s): pulinho; se está tudo em dia, sorri ou acena */
  useEffect(() => {
    let t; const prox = () => { t = setTimeout(() => {
      if (!dormeRef.current) { if (humor === "neutro") mostra(Math.random() < 0.5 ? "feliz" : "acenando", 2200); else setPulo((x) => x + 1); }
      prox(); }, 40000 + Math.random() * 40000); };
    prox(); return () => clearTimeout(t);
  }, [humor]);

  /* sono: 3 min sem mexer no Gestor */
  useEffect(() => {
    let t; const arma = () => { clearTimeout(t); t = setTimeout(() => { dormeRef.current = true; setDorme(true); }, SONO_MS); };
    const acorda = () => { if (dormeRef.current) { dormeRef.current = false; setDorme(false); mostra("acenando", 2200); } arma(); };
    const evs = ["pointermove", "keydown", "touchstart", "wheel"];
    evs.forEach((e) => window.addEventListener(e, acorda, { passive: true }));
    arma(); return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, acorda)); };
  }, []);

  const cara = dorme ? "dormindo" : evento || (pisca && humor === "neutro" ? "piscando" : humor);
  const titulo = { dormindo: "Zzz… mexa no Gestor para me acordar", preocupado: "Tem coisa precisando de atenção", surpreso: "Opa, tem estoque baixo!", comemorando: "Venda nova! 🎉" }[cara] || "Oi! Clique em mim";
  return (
    <div className={"masc" + (parado ? " parado" : "") + (dorme ? " dorme" : "") + " " + className} title={titulo}
      onClick={() => !dorme && mostra("apaixonado", 2400)} role="img" aria-label={"Mascote PrintAR: " + cara}>
      <div className="masc-sombra" />
      <div key={pulo} className={"masc-corpo" + (pulo ? " pula" : "")}>
        {MASC_CARAS.map((c) => <img key={c} src={MASC_DIR + c + ".webp"} alt="" draggable="false" className={c === cara ? "on" : ""} />)}
      </div>
    </div>
  );
}
