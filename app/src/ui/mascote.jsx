/* v5.35 — Fil, o mascote da PrintAR (bobina de filamento), ao lado do Assistente PrintAR na tela Comando.
   Imagens: ilustracoes/fil/*.webp (400x375, fundo transparente, mesma escala e o centro do rosto no mesmo ponto,
   por isso dá para trocar de gesto sem o Fil "pular"). "piscando" é o tranquilo com os olhos fechados.
   Como ele se comporta:
   - o gesto segue o aviso que o Assistente está mostrando (ver filHumor);
   - flutua de leve e pisca de vez em quando (quando está tranquilo);
   - faz joinha ao abrir o Gestor, em venda nova e quando clicam nele;
   - sem mexer no Gestor por 3 minutos, dorme; ao voltar, faz joinha.
   Com as animações desligadas (Configurações) ou "reduzir movimento" do sistema, ele fica parado, só troca o gesto. */
import { useEffect, useRef, useState } from "../base/ordenacao-icones-nuvem.jsx";

const FIL_DIR = "ilustracoes/fil/";
const FIL_GESTOS = ["neutro", "piscando", "explicando", "joinha", "preocupado", "surpreso", "dormindo"];
const FIL_TITULO = { neutro: "Oi, eu sou o Fil!", piscando: "Oi, eu sou o Fil!", explicando: "Dá uma olhada neste aviso", joinha: "Bora imprimir!", preocupado: "Tem coisa precisando de atenção", surpreso: "Opa, tem estoque acabando!", dormindo: "Zzz… mexa no Gestor para me acordar" };

/* aviso do Assistente (k + tom) -> gesto */
export const filHumor = (aviso) => {
  if (!aviso) return "neutro";
  const k = aviso.k;
  if (k === "late") return "preocupado";
  if (k === "fix") return aviso.tone === "w" ? "preocupado" : "explicando";
  if (k === "fil" || k === "mat") return "surpreso";
  if (k === "pay" || k === "orc" || k === "mnt" || k === "move") return "explicando";
  return "neutro";
};

const SONO_MS = 3 * 60 * 1000;
let vendasVistas = null; /* fora do componente: a venda costuma ser registrada em outra tela, e o joinha sai ao voltar para o Comando */
let jaCumprimentou = false; /* só na primeira vez que a tela Comando aparece em cada abertura do Gestor */

export function Mascote({ humor = "neutro", vendas = 0, parado = false }) {
  const [evento, setEvento] = useState(jaCumprimentou ? null : "joinha"); /* gesto passageiro por cima do humor */
  const [pisca, setPisca] = useState(false);
  const [pulo, setPulo] = useState(jaCumprimentou ? 0 : 1);
  const [dorme, setDorme] = useState(false);
  const tEv = useRef(null), dormeRef = useRef(false);

  const mostra = (gesto, ms) => { clearTimeout(tEv.current); setEvento(gesto); setPulo((x) => x + 1); tEv.current = setTimeout(() => setEvento(null), ms); };

  useEffect(() => { if (!jaCumprimentou) { jaCumprimentou = true; tEv.current = setTimeout(() => setEvento(null), 6000); } return () => clearTimeout(tEv.current); }, []); /* 6 s: a abertura animada cobre os primeiros 3,3 s */

  useEffect(() => { if (vendasVistas !== null && vendas > vendasVistas) mostra("joinha", 4200); vendasVistas = vendas; }, [vendas]);

  /* pisca a cada 3–7 s, só quando está tranquilo */
  useEffect(() => {
    if (humor !== "neutro" || parado) return;
    let t, t2; const prox = () => { t = setTimeout(() => { setPisca(true); t2 = setTimeout(() => setPisca(false), 160); prox(); }, 3000 + Math.random() * 4000); };
    prox(); return () => { clearTimeout(t); clearTimeout(t2); setPisca(false); };
  }, [humor, parado]);

  /* sono: 3 min sem mexer no Gestor */
  useEffect(() => {
    let t; const arma = () => { clearTimeout(t); t = setTimeout(() => { dormeRef.current = true; setDorme(true); }, SONO_MS); };
    const acorda = () => { if (dormeRef.current) { dormeRef.current = false; setDorme(false); mostra("joinha", 2200); } arma(); };
    const evs = ["pointermove", "keydown", "touchstart", "wheel"];
    evs.forEach((e) => window.addEventListener(e, acorda, { passive: true }));
    arma(); return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, acorda)); };
  }, []);

  const gesto = dorme ? "dormindo" : evento || (pisca ? "piscando" : humor);
  return (
    <div className={"masc" + (parado ? " parado" : "") + (dorme ? " dorme" : "")} title={FIL_TITULO[gesto]} data-gesto={gesto}
      onClick={() => !dorme && mostra("joinha", 2400)} role="img" aria-label="Fil, o mascote da PrintAR">
      <div className="masc-sombra" />
      <div className="masc-corpo"><div key={pulo} className={pulo ? "pula" : ""}>
        {FIL_GESTOS.map((g) => <img key={g} src={FIL_DIR + g + ".webp"} alt="" draggable="false" className={g === gesto ? "on" : ""} />)}
      </div></div>
    </div>
  );
}
