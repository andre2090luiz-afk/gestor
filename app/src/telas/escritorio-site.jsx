/* v5.46: o Site dentro da sala 3D do Comando. Só lê o que a área Site já carrega (useSite); nunca grava nada no site.
   resumoSite -> o que o totem mostra. PainelSite -> o painel da direita, com os períodos. */
import { fmt, fmtN, sb, useEffect, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { SITE_TIPOS } from "../base/site.js";

const DIA = 864e5;
export const hojeSite = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Cuiaba" });
/* contas em UTC ao meio-dia: o dia nunca escorrega por causa do fuso */
const ms = (d) => Date.parse(d + "T12:00:00Z"), iso = (t) => new Date(t).toISOString().slice(0, 10), antes = (d, n) => iso(ms(d) - n * DIA);
const dm = (d) => d.slice(8, 10) + "/" + d.slice(5, 7);
const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/* dias sem visita não têm linha na tabela: aqui entram com zero */
const porDia = (linhas, hoje, n) => { const m = new Map(linhas.map((x) => [x.dia, x])); return Array.from({ length: n }, (_, i) => { const dia = antes(hoje, n - 1 - i), x = m.get(dia); return { dia, p: x ? x.pessoas : 0, a: x ? x.acessos : 0 }; }); };
const soma = (l, k) => l.reduce((s, x) => s + x[k], 0);

const TIPOS = { pedido: ["Pedido novo", "Pedidos novos", "#E2650F"], ideia: ["Ideia", "Ideias", "#14A6A4"], avaliacao: ["Avaliação", "Avaliações", "#D9A21B"], novidades: ["Cadastro", "Cadastros", "#6FA0EA"], sorteio: ["Sorteio", "Sorteios", "#9B7BD4"] };
const pendentesDe = (site) => site.entradas.filter((e) => e.situacao === "pendente");
const avisoDe = (site) => !site.ligado ? "Entre na sua conta para ver o site" : site.estado === "carregando" ? "Abrindo o site…" : site.estado === "erro" && !site.pecas.length && !site.entradas.length ? "Sem conexão com o site" : null;

export function resumoSite(site) {
  const hoje = hojeSite(), d = site.painel ? porDia(site.painel.visitas, hoje, 30) : null, pen = pendentesDe(site), noAr = site.pecas.filter((x) => x.publicado);
  const conta = Object.keys(TIPOS).map((k) => ({ k, n: pen.filter((e) => e.tipo === k).length })).filter((x) => x.n);
  const linha = ({ k, n }) => ({ n, nome: TIPOS[k][n > 1 ? 1 : 0], cor: TIPOS[k][2] });
  const tipos = conta.length <= 3 ? conta.map(linha) : [...conta.slice(0, 2).map(linha), { n: conta.slice(2).reduce((s, x) => s + x.n, 0), nome: "Outros avisos", cor: "#6FA0EA" }];
  /* na vitrine: as mais vendidas primeiro, depois as mais novas */
  const fotos = noAr.filter((x) => x.fotos && x.fotos.frente).sort((a, b) => (a.ordem_vendidos || 1e6) - (b.ordem_vendidos || 1e6) || String(b.publicado_em || "").localeCompare(String(a.publicado_em || ""))).slice(0, 8).map((x) => ({ id: x.fotos.frente, n: x.plaquinha || x.nome }));
  return { aviso: avisoDe(site), hoje: d && d[29].p, d7: d && soma(d.slice(-7), "p"), d30: d && soma(d, "p"), barras: d ? d.slice(-14).map((x) => x.p) : Array(14).fill(0), pecas: noAr.length, tipos, n: pen.length, fotos };
}

const PERIODOS = [["hoje", "Hoje", 1], ["7", "7 dias", 7], ["30", "30 dias", 30], ["90", "3 meses", 90], ["tudo", "Tudo", 0]];
const ULT = { per: "7", linhas: null }; /* lembra enquanto o Gestor está aberto */
/* até 31 dias: uma barra por dia; até 4 meses: por semana; mais que isso: por mês */
const barras = (l, hoje) => {
  if (l.length <= 31) return l.map((x, i) => ({ v: x.p, t: dm(x.dia), r: l.length <= 7 ? (x.dia === hoje ? "hoje" : SEM[new Date(ms(x.dia)).getUTCDay()]) : (l.length - 3 - i) % 7 === 0 ? dm(x.dia) : "" }));
  if (l.length <= 124) { const g = []; for (let f = l.length; f > 0; f -= 7) { const s = l.slice(Math.max(0, f - 7), f); g.unshift({ v: soma(s, "p"), t: `${dm(s[0].dia)} a ${dm(s[s.length - 1].dia)}`, d: s[0].dia }); } return g.map((x, i) => ({ ...x, r: (g.length - 2 - i) % 3 === 0 ? dm(x.d) : "" })); }
  const m = new Map(); l.forEach((x) => m.set(x.dia.slice(0, 7), (m.get(x.dia.slice(0, 7)) || 0) + x.p));
  const g = [...m].slice(-12); return g.map(([k, v]) => ({ v, t: MES[+k.slice(5) - 1] + "/" + k.slice(2, 4), r: MES[+k.slice(5) - 1] }));
};
const detalhe = (e) => {
  const d = e.dados || {};
  if (e.tipo === "pedido") { const l = d.itens || []; return l.slice(0, 2).map((x) => `${x.quantidade}× ${x.nome}`).join(", ") + (l.length > 2 ? ` e mais ${l.length - 2}` : ""); }
  if (e.tipo === "avaliacao") return "★".repeat(Number(d.nota) || 0) + " " + (d.comentario || "");
  return d.descricao || (e.tipo === "novidades" ? "quer receber novidades" : e.tipo === "sorteio" ? "entrou no sorteio" : "");
};

export function PainelSite({ site, canMoney, exemplo, onAbrir }) {
  const [per, setPerS] = useState(ULT.per), setPer = (v) => { ULT.per = v; setPerS(v); };
  const [todas, setTodas] = useState(ULT.linhas), [falhou, setFalhou] = useState(false), [vez, setVez] = useState(0);
  const longo = per === "90" || per === "tudo", aviso = avisoDe(site), hoje = hojeSite();
  /* a área Site só traz 31 dias; os períodos longos leem a contagem inteira (só leitura) */
  useEffect(() => {
    if (!longo || aviso || exemplo) return;
    let vivo = true; setFalhou(false);
    sb.from("site_visitas").select("dia, pessoas, acessos").order("dia", { ascending: false }).limit(1000).then((r) => { if (r.error) throw r.error; const l = (r.data || []).map((x) => ({ ...x, dia: String(x.dia).slice(0, 10) })); ULT.linhas = l; if (vivo) setTodas(l); }).then(null, () => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [longo, aviso, site.painel, vez]);
  if (aviso) return <><div className="neo-tip" style={{ marginTop: 12 }}>{aviso}{site.ligado ? "." : ". O site conversa com o Gestor pela nuvem."}</div>{site.ligado && site.estado === "erro" && <button className="esc-bt" onClick={site.carregar}>Tentar de novo</button>}</>;

  const linhas = longo ? (exemplo ? site.historico : todas) : site.painel ? site.painel.visitas : null;
  const nDias = PERIODOS.find((x) => x[0] === per)[2] || (linhas && linhas.length ? Math.max(1, Math.round((ms(hoje) - ms(linhas.reduce((m, x) => (x.dia < m ? x.dia : m), hoje))) / DIA) + 1) : 1);
  const l = linhas ? porDia(linhas, hoje, nDias) : null, ontem = linhas ? porDia(linhas, hoje, 2)[0].p : 0;
  const g = l ? barras(per === "hoje" ? porDia(linhas, hoje, 7) : l, hoje) : [], mx = Math.max(1, ...g.map((x) => x.v));
  const pen = pendentesDe(site), noAr = site.pecas.filter((x) => x.publicado).length, rasc = site.pecas.length - noAr;
  return <>
    {exemplo && <div className="neo-tip" style={{ marginTop: 12 }}>Dados de exemplo: esta cópia de teste não fala com o site de verdade.</div>}
    {site.estado === "erro" && <div className="neo-tip" style={{ marginTop: 12 }}>Sem conexão com o site. Os números podem estar desatualizados.</div>}
    <div className="esc-per" role="group" aria-label="Período das visitas">{PERIODOS.map(([k, n]) => <button key={k} className={per === k ? "on" : ""} aria-pressed={per === k} onClick={() => setPer(k)}>{n}</button>)}</div>
    {l ? <>
      <div className="esc-g2" data-site-visitas><div className="esc-cx"><small>Visitas</small><b>{fmtN(soma(l, "p"))}</b><em>{per === "hoje" ? `ontem: ${fmtN(ontem)}` : "pessoas no catálogo"}</em></div><div className="esc-cx"><small>Acessos</small><b>{fmtN(soma(l, "a"))}</b><em>vezes que foi aberto</em></div></div>
      <div className="esc-bv" role="img" aria-label={"Visitas: " + g.map((x) => `${x.t}: ${x.v}`).join(", ")}>{g.map((x, i) => <div key={i} title={`${x.t}: ${fmtN(x.v)} visita${x.v === 1 ? "" : "s"}`}>{g.length <= 13 && <b>{fmtN(x.v)}</b>}<i className={i === g.length - 1 ? "o" : ""} style={{ height: Math.max(3, x.v / mx * 62) }} /><span>{x.r}</span></div>)}</div>
      <small className="esc-bl">{per === "hoje" ? "Últimos 7 dias" : per === "tudo" ? `Desde ${dm(l[0].dia)}/${l[0].dia.slice(0, 4)}` : `De ${dm(l[0].dia)} até hoje`}{g.length !== l.length && per !== "hoje" ? (nDias <= 124 ? ", uma barra por semana" : ", uma barra por mês") : ""}</small>
    </> : falhou ? <><div className="neo-tip">Não consegui buscar esse período.</div><button className="esc-bt s" onClick={() => setVez(vez + 1)}>Tentar de novo</button></> : <div className="neo-tip">{longo ? "Buscando as visitas…" : "A contagem de visitas não respondeu."}</div>}
    <h3>Para responder<small>{pen.length ? `${pen.length} novo${pen.length === 1 ? "" : "s"}` : "tudo em dia"}</small></h3>
    {!pen.length && <div className="neo-tip">Nenhum pedido, ideia ou avaliação esperando você.</div>}
    {pen.slice(0, 8).map((e) => <button key={e.id} data-esc-site={e.id} className="esc-li" title="Abrir a área Site" onClick={onAbrir}><div><b>{(SITE_TIPOS[e.tipo] || ["", e.tipo])[1]} · {e.nome}</b><small>{detalhe(e)}</small></div><span className={e.tipo === "pedido" ? "lar" : ""}>{e.tipo === "pedido" && canMoney && e.dados && e.dados.total ? fmt(Number(e.dados.total)) : e.criada_em ? dm(new Date(e.criada_em).toLocaleDateString("sv-SE", { timeZone: "America/Cuiaba" })) : ""}</span></button>)}
    {pen.length > 8 && <small className="esc-bl">e mais {pen.length - 8} na área Site</small>}
    <h3>Catálogo</h3>
    <div className="esc-ln"><span>Peças no ar</span><b>{fmtN(noAr)}</b></div>
    <div className="esc-ln"><span>Rascunhos, fora do ar</span><b>{fmtN(rasc)}</b></div>
    <div className="esc-ln"><span>Última atualização</span><b>{site.painel && site.painel.mexido ? new Date(site.painel.mexido).toLocaleString("pt-BR", { timeZone: "America/Cuiaba", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ") : "ainda não teve"}</b></div>
    <button className="esc-bt" onClick={onAbrir}>Abrir a área Site</button>
    {site.painel && site.painel.endereco && <a className="esc-bt s" href={site.painel.endereco + "/?loja"} target="_blank" rel="noreferrer">Ver o catálogo no ar</a>}
  </>;
}
