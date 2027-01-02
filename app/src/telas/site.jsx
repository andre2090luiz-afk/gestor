/* v5.44 — Tela "Site": o que chegou pelo site, peças publicadas e a janela "Site" de cada projeto */
import { ColorDot, projNiches } from "../base/cores-kits.jsx";
import { BoxSellIc, ClipboardIc, CopyIc, Plus, TagIc, Trash2, addDays, fmt, fotoUrl, num, todayISO, uid, useEffect, useMemo, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { SITE_CATEGORIAS, SITE_EPOCAS, SITE_QUADROS, SITE_TIPOS, categoriaDoNicho, faltaNoSite, fotoDoSite, materialDe, prepararFoto, semAcento, slug, somarVisitas } from "../base/site.js";
import { TEXTOS } from "../base/site-textos.js";
import { useApp } from "../contexto.jsx";
import { Btn, Card, Combo, Empty, In, L, Modal, Row, Sel, askConfirm, inputStyle } from "../ui/janelas-campos.jsx";

const QUANDO = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const digitos = (s) => String(s || "").replace(/\D/g, "");
const ehEmail = (s) => String(s || "").includes("@");
const NOME_SIT = { pendente: "Esperando você", aceita: "Aceito", recusada: "Recusado" };
const naoDeu = "Não consegui salvar. Confira a internet e tente de novo.";

function FotoRecebida({ nome }) {
  const { site } = useApp();
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState(false);
  useEffect(() => { let vivo = true; site.fotoRecebida(nome).then((u) => vivo && setUrl(u), () => vivo && setErro(true)); return () => { vivo = false; }; }, [nome]);
  if (erro) return <div className="st-obs">A foto não chegou. Peça ao cliente para mandar de novo.</div>;
  return url ? <a className="st-foto" href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt="Foto enviada pelo cliente" /></a> : <div className="st-obs">Abrindo a foto…</div>;
}

function Entrada({ e }) {
  const { canDel, data, isDone, logAs, nextQuoteCode, notify, orderUnitCost, prodQty, projMap, projSlots, saveItem, setData, setModal, setTab, site } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const [ic, tipo] = SITE_TIPOS[e.tipo] || ["•", e.tipo];
  const d = e.dados || {};
  const corDe = (it) => { const p = site.pecas.find((x) => x.id === it.peca); const c = p && (p.cores || []).find((y) => y.id === it.cor); return c ? c.nome : it.cor; };
  const fazer = async (fn, ok) => { setOcupado(true); try { await fn(); if (ok) notify(ok); } catch (x) { notify(naoDeu); } setOcupado(false); };
  const copiar = async () => { try { await navigator.clipboard.writeText(e.contato); notify("Contato copiado"); } catch (x) { notify(e.contato); } };
  const apagar = async () => {
    if (!await askConfirm(`Apagar de vez o que ${e.nome} enviou?${e.tipo === "avaliacao" && e.situacao === "aceita" ? " A avaliação também sai do site." : ""} Não dá para desfazer.`)) return;
    fazer(() => site.apagarEntrada(e), "Apagado");
  };
  const acharCliente = () => { const tel = digitos(e.contato); return data.clients.find((c) => (ehEmail(e.contato) ? semAcento(c.email) === semAcento(e.contato) : digitos(c.phone).slice(-8) === tel.slice(-8) && tel.length >= 8)); };
  const novoCliente = () => ({ id: uid(), name: e.nome, phone: ehEmail(e.contato) ? "" : e.contato, email: ehEmail(e.contato) ? e.contato : "", team: "", kids: "", niches: [], notes: "", createdAt: todayISO() });
  /* os pedidos feitos direto daqui levam este grupo: serve para não repetir e para cobrar tudo junto */
  const grupo = "site-" + e.id;
  const naProducao = data.orders.filter((o) => o.groupId === grupo);
  const orcamento = (data.quotes || []).find((q) => q.siteId === e.id && q.status !== "Recusado");
  /* peça de uma cor só: já escolhe o filamento da cor pedida (do mesmo material, com mais estoque) */
  const filamentos = () => {
    const semFil = [];
    const filDaCor = (it) => {
      const s = projSlots(projMap[it.projeto]); if (s.length !== 1) return {};
      const mat = materialDe(data.filaments.find((x) => x.id === s[0].filamentId));
      if (it.cor === "como-na-foto") return {};
      const fil = data.filaments.filter((x) => slug(x.color) === it.cor && materialDe(x) === mat).sort((a, b) => num(b.stockG) - num(a.stockG))[0];
      if (!fil) { semFil.push(corDe(it)); return {}; }
      return { [s[0].key]: fil.id };
    };
    return { filDaCor, semFil };
  };
  /* o cliente já viu o preço no site: vira pedido aprovado, na fila de produção, sem passar por orçamento */
  const produzir = async () => {
    const itens = d.itens || [];
    const fora = itens.filter((it) => !projMap[it.projeto]);
    if (!itens.length || fora.length) { notify(fora.length ? `${fora.map((it) => it.nome).join(", ")} não está mais nos seus projetos. Use Montar orçamento` : "Este pedido está sem peças"); return; }
    setOcupado(true);
    const achado = acharCliente(), cli = achado || novoCliente();
    const { filDaCor, semFil } = filamentos();
    const total = itens.reduce((s, it) => s + num(it.preco) * num(it.quantidade), 0);
    const prontas = [...new Set(itens.map((it) => it.projeto))].filter((id) => prodQty(id) > 0);
    const certo = await askConfirm(`Enviar para produção o pedido de ${e.nome}?\n\n${itens.map((it) => `${it.quantidade}× ${it.nome} · ${corDe(it)}`).join("\n")}\nTotal: ${fmt(total)}, ainda não pago`
      + (achado ? "" : `\n\n${e.nome} vai ser cadastrado nos seus clientes.`)
      + (prontas.length ? `\n\nVocê já tem no estoque: ${prontas.map((id) => `${prodQty(id)}× ${projMap[id].name}`).join(", ")}. Para entregar do estoque, cancele e use Montar orçamento.` : ""), { ok: "Enviar para produção" });
    if (certo) {
      const novos = itens.map((it) => { const p = projMap[it.projeto], filChoices = filDaCor(it), qty = num(it.quantidade) || 1; return {
        id: uid(), projectId: it.projeto, clientId: cli.id, qty, date: todayISO(), dueDate: "", price: (num(it.preco) * qty).toFixed(2), cost: (orderUnitCost(p, filChoices) * qty).toFixed(2),
        status: "Aprovado", printerId: "", paid: false, processed: false, fromStock: false, dest: "venda", channel: "Site", groupId: grupo, siteNote: `Cliente pediu: ${corDe(it)}${it.observacao ? " · " + it.observacao : ""}`,
        ...(Object.keys(filChoices).length ? { filChoices } : {}),
      }; });
      logAs(`Pedido do site para produção: ${e.nome} · ${fmt(total)}`);
      setData((x) => (x.orders.some((o) => o.groupId === grupo) ? x : { ...x, clients: achado ? x.clients : [...x.clients, cli], orders: [...x.orders, ...novos] }));
      notify(semFil.length ? `Na fila de produção. Confira a cor do filamento: não achei ${semFil.join(", ")} no estoque` : "Pedido na fila de produção");
    }
    setOcupado(false);
  };
  /* abre o orçamento já preenchido; só vale depois que a pessoa conferir e salvar */
  const orcar = async () => {
    let cli = acharCliente();
    if (!cli && await askConfirm(`${e.nome} ainda não está nos seus clientes. Cadastrar agora?`)) { cli = novoCliente(); saveItem("clients", cli); }
    const { filDaCor, semFil } = filamentos();
    const itens = (d.itens || []).map((it) => ({ id: uid(), projectId: projMap[it.projeto] ? it.projeto : "", desc: projMap[it.projeto] ? "" : it.nome, qty: it.quantidade, unitPrice: num(it.preco).toFixed(2), filChoices: projMap[it.projeto] ? filDaCor(it) : {} }));
    if (semFil.length) notify(`Confira a cor do filamento: não achei ${semFil.join(", ")} no estoque`);
    setModal({ type: "quote", novo: true, item: {
      id: uid(), siteId: e.id, code: nextQuoteCode(), date: todayISO(), clientId: cli ? cli.id : "", validUntil: addDays(todayISO(), num(data.settings.quoteValidityDays) || 7), deadline: "", status: "Pendente", discount: 0, channel: "Site",
      items: itens,
      notes: "Pedido pelo site: " + (d.itens || []).map((it) => `${it.nome} (${corDe(it)}${it.observacao ? "; " + it.observacao : ""})`).join(", "),
    } });
  };
  return (
    <article className={"neo-hud st-ent s-" + e.situacao} data-entrada={e.tipo}>
      <header><span className="st-tipo">{ic} {tipo}</span><b>{e.nome}</b><time>{QUANDO.format(new Date(e.criada_em))}</time><span className={"st-sit s-" + e.situacao}>{NOME_SIT[e.situacao]}</span></header>
      {e.tipo === "pedido" && <div className="st-itens">
        {(d.itens || []).map((it, i) => <div key={i}><span>{it.quantidade}× <b>{it.nome}</b> · {corDe(it)}{it.observacao && <small>“{it.observacao}”</small>}</span><span>{fmt(num(it.preco) * num(it.quantidade))}</span></div>)}
        <div className="tot"><span>Total visto no site</span><span>{fmt(d.total)}</span></div>
      </div>}
      {e.tipo === "ideia" && <div className="st-ideia"><p>{d.descricao}</p>{d.foto && <FotoRecebida nome={d.foto} />}</div>}
      {e.tipo === "avaliacao" && <p><span className="st-nota" aria-label={`Nota ${d.nota} de 5`}>{"★".repeat(d.nota)}{"☆".repeat(5 - d.nota)}</span> {d.comentario}</p>}
      {e.tipo === "novidades" && <div className="st-obs">{d.novidades && <div>✓ Novidades: “{d.novidades}”</div>}{d.sorteios && <div>✓ Sorteios: “{d.sorteios}”</div>}</div>}
      {e.tipo === "sorteio" && <div className="st-obs">✓ Regras: “{d.regras}”</div>}
      {e.contato && <div className="st-contato"><span>{e.contato}</span><button onClick={copiar}><CopyIc size={13} />Copiar</button>
        {ehEmail(e.contato) ? <a href={"mailto:" + encodeURIComponent(e.contato).replace("%40", "@")}>Escrever e-mail</a>
          : <a href={"https://wa.me/" + (digitos(e.contato).length > 11 ? "" : "55") + digitos(e.contato)} target="_blank" rel="noopener noreferrer">Abrir no WhatsApp</a>}</div>}
      <footer>
        {canDel && <Btn small kind="danger" disabled={ocupado} title="Apagar de vez" onClick={apagar}><Trash2 size={13} />Apagar</Btn>}
        <span className="st-vao" />
        {e.situacao === "pendente" ? <React.Fragment>
          <Btn small kind="ghost" disabled={ocupado} onClick={() => fazer(() => site.decidir(e, "recusada"), "Recusado")}>Recusar</Btn>
          <Btn small disabled={ocupado} onClick={() => fazer(() => site.decidir(e, "aceita"), e.tipo === "avaliacao" ? "Avaliação publicada no site" : e.tipo === "pedido" ? "Aceito. Em Aceitos, use Enviar para produção" : "Aceito")}>{e.tipo === "avaliacao" ? "Aceitar e mostrar no site" : "Aceitar"}</Btn>
        </React.Fragment> : <React.Fragment>
          {!naProducao.length && <Btn small kind="ghost" disabled={ocupado} onClick={() => fazer(() => site.decidir(e, "pendente"), "Voltou para a espera")}>Voltar para a espera</Btn>}
          {e.tipo === "pedido" && e.situacao === "aceita" && (naProducao.length ? <React.Fragment>
            <span className="st-feito">✓ {naProducao.every(isDone) ? "Produção concluída" : "Na produção"}</span>
            {!naProducao.every(isDone) && <Btn small kind="ghost" onClick={() => setTab("pen")}>Ver na produção</Btn>}
          </React.Fragment> : orcamento ? <React.Fragment>
            <span className="st-feito">✓ Orçamento {orcamento.code}</span><Btn small kind="ghost" onClick={() => setTab("orc")}>Ver orçamentos</Btn>
          </React.Fragment> : <React.Fragment>
            <Btn small kind="ghost" disabled={ocupado} onClick={orcar}><Plus size={13} />Montar orçamento</Btn>
            <Btn small disabled={ocupado} onClick={produzir}><BoxSellIc size={13} />Enviar para produção</Btn>
          </React.Fragment>)}
        </React.Fragment>}
      </footer>
    </article>
  );
}

function Recebidos() {
  const { site } = useApp();
  const [sit, setSit] = useState("pendente");
  const [tipo, setTipo] = useState("");
  const doTipo = site.entradas.filter((e) => !tipo || e.tipo === tipo);
  const lista = doTipo.filter((e) => e.situacao === sit);
  return (
    <React.Fragment>
      <div className="st-filtros">
        {[["pendente", "Esperando você"], ["aceita", "Aceitos"], ["recusada", "Recusados"]].map(([k, n]) => <button key={k} className={"neo-fchip" + (sit === k ? " on" : "")} aria-pressed={sit === k} onClick={() => setSit(k)}>{n} ({doTipo.filter((e) => e.situacao === k).length})</button>)}
        <Sel aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ width: "auto", padding: "6px 10px" }}><option value="">Todos os tipos</option>{Object.entries(SITE_TIPOS).map(([k, [i, n]]) => <option key={k} value={k}>{i} {n}</option>)}</Sel>
      </div>
      <div className="st-obs st-dica">Aceitar ou recusar não avisa o cliente. Para responder, use o contato dele.</div>
      {lista.length ? <div className="st-lista">{lista.map((e) => <Entrada key={e.id} e={e} />)}</div>
        : <Card><Empty icon={ClipboardIc} text={sit === "pendente" ? "Nada esperando por você" : "Nada aqui"} hint="O que os clientes enviarem pelo site aparece nesta tela." /></Card>}
      {site.entradas.length >= 500 && <div className="st-obs">Mostrando os 500 mais recentes. Apague os antigos para ver o resto.</div>}
    </React.Fragment>
  );
}

function Pecas() {
  const { activeProjects, canDel, notify, projMap, setModal, site } = useApp();
  const fora = activeProjects.filter((p) => !site.pecas.some((x) => x.projeto_id === p.id));
  const apagar = async (x) => {
    if (!await askConfirm(`Apagar "${x.nome}" da área do site, com as fotos enviadas? O projeto não é apagado.`)) return;
    try { await site.apagarPeca(x); notify("Apagado da área do site"); } catch (e) { notify(naoDeu); }
  };
  return (
    <React.Fragment>
      <div className="st-nova"><L>Preparar uma peça para o site</L>
        <Combo value="" onChange={(v) => v && setModal({ type: "site", projectId: v })} placeholder="Escolha o projeto…" options={fora.map((p) => ({ value: p.id, label: p.name, sub: num(p.salePrice) > 0 ? fmt(p.salePrice) : "sem preço" }))} /></div>
      {site.pecas.length ? <div className="st-pecas">{site.pecas.map((x) => {
        const p = projMap[x.projeto_id];
        return (
          <div key={x.id} className="neo-hud st-peca" data-peca={x.id}>
            {x.fotos.frente ? <img src={fotoDoSite(x.fotos.frente)} alt="" loading="lazy" /> : <span className="st-semfoto">sem foto</span>}
            <div><b>{x.nome}</b><span>{fmt(x.preco)} · {x.em_estoque ? "tem em estoque" : "feito por encomenda"}</span><span className={"st-sit " + (x.publicado ? "s-aceita" : "s-pendente")}>{x.publicado ? "No site" : "Fora do site"}</span></div>
            {p ? <Btn small kind="ghost" onClick={() => setModal({ type: "site", projectId: p.id })}>Abrir</Btn>
              : canDel && <Btn small kind="danger" title="O projeto foi apagado" onClick={() => apagar(x)}><Trash2 size={13} />Apagar</Btn>}
          </div>
        );
      })}</div> : <Card><Empty icon={BoxSellIc} text="Nenhuma peça preparada ainda" hint="Escolha um projeto acima, preencha as informações e publique." /></Card>}
    </React.Fragment>
  );
}

const ABA = { v: "rec" }; /* lembra a aba enquanto o Gestor está aberto */
/* Frases do catálogo. O rascunho sobrevive a trocar de tela; só vai para o site ao salvar. */
const RASC = { v: {} };
const ITENS = TEXTOS.flatMap((g) => g.itens);
const problemaDoTexto = (id, v) => {
  if (!v) return "";
  if (id === "fim.instagram" && !/^@?[\w.]{1,30}$/.test(v)) return "Use só o nome da conta, como @printar_3d.";
  if (id === "fim.email" && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]{2,}$/.test(v)) return "Esse e-mail parece incompleto.";
  return "";
};
function Textos() {
  const { notify, site } = useApp();
  const [rasc, setRascS] = useState(RASC.v);
  const setRasc = (f) => setRascS((r) => (RASC.v = f(r)));
  const [abertos, setAbertos] = useState([TEXTOS[0].grupo]);
  const [busca, setBusca] = useState("");
  const [ocupado, setOcupado] = useState(false);
  if (!site.textos) return <Card><Empty icon={TagIc} text="Os textos do catálogo não abriram" hint="Confira a internet e tente de novo." action="Tentar de novo" onAction={site.carregar} /></Card>;

  const noSite = (id, original) => site.textos[id] || original;
  /* só o que ficou diferente do que está no site; vazio ou igual ao original volta ao original */
  const mudancas = {};
  ITENS.forEach(([id, , original]) => {
    if (rasc[id] === undefined) return;
    const novo = rasc[id].trim();
    if ((novo || original) !== noSite(id, original)) mudancas[id] = !novo || novo === original ? null : novo;
  });
  const quantas = Object.keys(mudancas).length;
  const ruim = ITENS.find(([id]) => mudancas[id] && problemaDoTexto(id, mudancas[id]));
  const q = semAcento(busca.trim());
  const grupos = TEXTOS.map((g) => ({ ...g, itens: q ? g.itens.filter(([id, onde, original]) => semAcento([onde, original, rasc[id] ?? noSite(id, original)].join(" ")).includes(q)) : g.itens })).filter((g) => g.itens.length);
  const salvar = async () => {
    setOcupado(true);
    try { await site.salvarTextos(mudancas); setRasc(() => ({})); notify("Textos salvos. O catálogo já mostra para quem abrir agora ✓"); } catch (e) { notify(naoDeu); }
    setOcupado(false);
  };
  return (
    <React.Fragment>
      <p className="st-obs st-dica">Mude a frase e salve. Campo vazio volta ao texto original. Nome, descrição e preço das peças ficam na aba Peças e no projeto.</p>
      <div className="st-busca"><In type="search" aria-label="Buscar frase" placeholder="Buscar uma frase do catálogo" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
      {!grupos.length && <Card><Empty icon={TagIc} text="Nenhuma frase com isso" /></Card>}
      <div className="st-lista">
        {grupos.map((g) => {
          const aberto = !!q || abertos.includes(g.grupo), n = g.itens.filter(([id]) => id in mudancas).length;
          return (
            <section key={g.grupo} className="neo-hud st-grupo">
              <button type="button" aria-expanded={aberto} onClick={() => setAbertos((a) => (a.includes(g.grupo) ? a.filter((x) => x !== g.grupo) : [...a, g.grupo]))}>
                <b>{g.grupo}</b><span>{n ? `${n} sem salvar` : `${g.itens.length} frases`}</span><i aria-hidden="true">{aberto ? "−" : "+"}</i>
              </button>
              {aberto && <div className="st-textos">{g.itens.map(([id, onde, original, max]) => {
                const v = rasc[id] ?? noSite(id, original), marcas = original.match(/\{\w+\}/g) || [], faltam = marcas.filter((m) => v.trim() && !v.includes(m)), erro = problemaDoTexto(id, v.trim());
                const nome = g.grupo === "Nomes das categorias" ? original : onde;
                const campo = { "aria-label": nome, "aria-invalid": !!erro, maxLength: max, value: v, placeholder: original, onChange: (e) => { const t = e.target.value; setRasc((r) => ({ ...r, [id]: t })); } };
                return (
                  <div key={id} className={"st-texto" + (id in mudancas ? " mudou" : "") + (max > 60 ? " longo" : "")} data-texto={id}>
                    <div className="st-onde"><span>{nome}</span>{v.trim() !== original && <button type="button" onClick={() => setRasc((r) => ({ ...r, [id]: original }))}>Voltar ao original</button>}</div>
                    {max > 60 ? <textarea rows={Math.min(4, Math.ceil(Math.max(v.length, original.length) / 70) || 1)} style={{ ...inputStyle, resize: "vertical" }} {...campo} /> : <In {...campo} />}
                    {erro && <div className="st-obs st-erro">{erro}</div>}
                    {marcas.length > 0 && <div className={"st-obs" + (faltam.length ? " st-erro" : "")}>{faltam.length ? `Você tirou ${faltam.join(" e ")}: essa informação não vai aparecer.` : `${marcas.join(" e ")} ${marcas.length > 1 ? "são trocados" : "é trocado"} pelo que o cliente escreveu.`}</div>}
                    {v.length > max - 10 && <div className="st-obs">{v.length} de {max} letras</div>}
                  </div>
                );
              })}</div>}
            </section>
          );
        })}
      </div>
      {quantas > 0 && <div className="st-salvar">
        <span>{ruim ? `Corrija: ${ruim[1]}` : quantas === 1 ? "1 frase sem salvar" : `${quantas} frases sem salvar`}</span>
        <Btn kind="ghost" disabled={ocupado} onClick={() => setRasc(() => ({}))}>Desfazer</Btn>
        <Btn disabled={ocupado || !!ruim} onClick={salvar}>{ocupado ? "Salvando…" : "Salvar no catálogo"}</Btn>
      </div>}
    </React.Fragment>
  );
}

/* faixa do topo: link, última atualização e visitas */
function PainelDoLink() {
  const { notify, site } = useApp();
  const { endereco, visitas, mexido } = site.painel;
  const curto = endereco.replace("https://", "");
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Cuiaba" });
  const copiar = async () => { try { await navigator.clipboard.writeText(endereco); notify("Link do catálogo copiado"); } catch (x) { notify("Não consegui copiar. O link é " + endereco); } };
  return (
    <section className="st-painel" aria-label="Link e visitas do catálogo">
      <div className="st-link">
        {endereco ? <div><a href={endereco + "/?loja"} target="_blank" rel="noreferrer" title="Abrir o catálogo. Aparelhos que abrem por aqui não entram na contagem.">{curto} ↗</a>
          <button type="button" onClick={copiar} title="Copiar o link" aria-label="Copiar o link do catálogo"><CopyIc size={15} /></button></div>
          : <b>Catálogo ainda fora do ar</b>}
        <small>{mexido ? "Atualizado em " + new Date(mexido).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ") : "Nenhuma peça publicada ainda"}</small>
      </div>
      <dl title="Visitas: cada aparelho conta uma vez por dia. Acessos: quantas vezes o catálogo foi aberto.">
        {somarVisitas(visitas, hoje).map((v) => <div key={v.nome}><dt>{v.nome}</dt><dd><b>{v.pessoas.toLocaleString("pt-BR")}</b> {v.pessoas === 1 ? "visita" : "visitas"}</dd><dd><small>{v.acessos.toLocaleString("pt-BR")} {v.acessos === 1 ? "acesso" : "acessos"}</small></dd></div>)}
      </dl>
    </section>
  );
}

export function Site() {
  const { site } = useApp();
  const [aba, setAbaS] = useState(ABA.v);
  const setAba = (v) => { ABA.v = v; setAbaS(v); };
  const noAr = site.pecas.filter((x) => x.publicado).length;
  return (
    <div className="neo-site">
      <div className="neo-pagehead"><span className="neo-code">SITE</span><h2>Site da PrintAR 3D</h2>{site.painel && <PainelDoLink />}</div>
      {!site.ligado ? <Card><Empty icon={TagIc} text="Entre na sua conta para usar esta tela" hint="O site conversa com o Gestor pela nuvem." /></Card>
        : site.estado === "erro" && !site.pecas.length && !site.entradas.length ? <Card><Empty icon={TagIc} text="Não consegui falar com o site agora" hint="Confira a internet." action="Tentar de novo" onAction={site.carregar} /></Card>
        : site.estado === "carregando" ? <Card><Empty icon={TagIc} text="Abrindo…" /></Card>
        : <React.Fragment>
          {(site.atrasado || site.estado === "erro") && <div className="st-aviso">⚠ {site.atrasado ? "Um preço ou estoque ainda não foi atualizado no site. O Gestor tenta de novo na próxima vez que salvar." : "Sem conexão com o site. O que aparece aqui pode estar desatualizado."}</div>}
          <div className="st-abas" role="tablist">
            {[["rec", "Recebidos", site.pendentes], ["pecas", "Peças", noAr], ["textos", "Textos"]].map(([k, n, q]) => <button key={k} role="tab" aria-selected={aba === k} className={aba === k ? "on" : ""} onClick={() => setAba(k)}>{n}{q !== undefined && <React.Fragment> <b>{q}</b></React.Fragment>}</button>)}
          </div>
          {aba === "rec" ? <Recebidos /> : aba === "textos" ? <Textos /> : <Pecas />}
        </React.Fragment>}
    </div>
  );
}

function QuadroFoto({ nome, valor, onTrocar, onTirar, obrigatoria }) {
  const url = useMemo(() => (!valor ? "" : typeof valor === "string" ? fotoDoSite(valor) : URL.createObjectURL(valor)), [valor]);
  useEffect(() => () => { if (url.startsWith("blob:")) URL.revokeObjectURL(url); }, [url]);
  return (
    <div className={"st-quadro" + (url ? " tem" : "")} data-quadro={nome}>
      <label title={`Escolher foto: ${nome}`}>{url ? <img src={url} alt={`Foto: ${nome}`} /> : <span>＋</span>}
        <input type="file" accept="image/*" aria-label={`Foto: ${nome}`} onChange={(e) => { const a = e.target.files[0]; e.target.value = ""; if (a) onTrocar(a); }} /></label>
      {url && <button type="button" aria-label={`Tirar a foto: ${nome}`} onClick={onTirar}>×</button>}
      <small>{nome}{obrigatoria ? " *" : ""}</small>
    </div>
  );
}

export function SiteModal({ projectId }) {
  const { filMap, data, notify, prodQty, projColors, projFilaments, projMap, setModal, site } = useApp();
  const p = projMap[projectId];
  const fils = p ? projFilaments(p).map((x) => filMap[x.filamentId]).filter(Boolean) : [];
  const cor = (nome, tom) => ({ id: slug(nome) || "cor", nome: String(nome).trim(), tom: /^#[0-9a-f]{3,8}$/i.test(tom || "") ? tom : "#9aa5a5" });
  const atual = p && site.pecas.find((x) => x.projeto_id === p.id);
  /* peça de várias cores não tem "3 opções": tem uma, a da foto */
  const daFoto = fils.length === 1 && fils[0].color ? cor(fils[0].color, fils[0].colorHex) : cor("Como na foto", fils[0] && fils[0].colorHex);
  const [f, setF] = useState(() => (atual ? { ...atual, plaquinha: atual.plaquinha || "", dimensoes: atual.dimensoes || "", material: atual.material || "" } : {
    nome: p ? p.name : "", plaquinha: "", categoria: p ? projNiches(p).map(categoriaDoNicho).find(Boolean) || "" : "", descricao: (p && p.catalogDesc) || "", dimensoes: "",
    material: materialDe(fils[0]), cores: p ? [daFoto, ...projColors(p).map((c) => cor(c.name, c.hex))].filter((c, i, l) => l.findIndex((y) => y.id === c.id) === i) : [], fotos: {}, epocas: [],
  }));
  const [certo, setCerto] = useState(!!(atual && atual.publicado));
  const [ocupado, setOcupado] = useState("");
  const [nova, setNova] = useState(null);
  if (!p) return <Modal title="Site" onClose={() => setModal(null)}><div className="st-obs">Este projeto não existe mais.</div></Modal>;

  const muda = (k) => (e) => { const v = e.target.value; setF((x) => ({ ...x, [k]: v })); };
  const opcoes = [daFoto, ...projColors(p).map((c) => cor(c.name, c.hex)), ...f.cores, ...data.filaments.filter((x) => x.color).map((x) => cor(x.color, x.colorHex))].filter((c, i, l) => l.findIndex((y) => y.id === c.id) === i);
  const alterna = (c) => setF((x) => ({ ...x, cores: x.cores.some((y) => y.id === c.id) ? x.cores.filter((y) => y.id !== c.id) : [...x.cores, c] }));
  const addCor = () => { const c = cor(nova.nome, nova.tom); setF((x) => (x.cores.some((y) => y.id === c.id) ? x : { ...x, cores: [...x.cores, c] })); setNova(null); };
  const poeFoto = async (q, origem) => { setOcupado("Preparando a foto…"); try { const b = await prepararFoto(origem); setF((x) => ({ ...x, fotos: { ...x.fotos, [q]: b } })); } catch (e) { notify("Não consegui abrir essa foto. Tente uma JPG ou PNG."); } setOcupado(""); };
  const tiraFoto = (q) => setF((x) => { const { [q]: fora, ...resto } = x.fotos; return { ...x, fotos: resto }; });
  const doProjeto = [p.image, ...(p.gallery || [])].filter((x) => typeof x === "string" && x.startsWith("data:image"));

  const falta = faltaNoSite(f, p.salePrice);
  const bom = [!f.dimensoes.trim() && "medidas", !["esquerda", "direita", "verso"].every((q) => f.fotos[q]) && "fotos dos lados e do verso"].filter(Boolean);
  const noAr = !!(atual && atual.publicado);
  const qtd = prodQty(p.id);
  const podeRascunho = f.nome.trim().length >= 2 && f.categoria && num(p.salePrice) > 0;
  const salvar = async (publicar) => {
    setOcupado(publicar ? "Publicando…" : "Salvando…");
    try { await site.salvarPeca(f, { projeto: p, emEstoque: qtd > 0, publicar }); setModal(null); notify(publicar ? (noAr ? "Site atualizado" : "Peça publicada no site") : "Rascunho salvo. Ainda não aparece no site"); }
    catch (e) { setOcupado(""); notify(naoDeu); }
  };
  const tirar = async () => { setOcupado("Tirando do site…"); try { await site.tirarDoSite(atual.id); setModal(null); notify("A peça saiu do site. As informações ficaram guardadas"); } catch (e) { setOcupado(""); notify(naoDeu); } };
  const area = { ...inputStyle, minHeight: 84, resize: "vertical" };
  return (
    <Modal title={`Site: ${p.name}`} code="SITE" onClose={() => !ocupado && setModal(null)} wide cls="st-modal">
      <div className={"st-estado " + (noAr ? "on" : "")}>{noAr ? "● Esta peça está no site" : atual ? "○ Rascunho: ainda não aparece no site" : "○ Ainda não está no site"}<span>{num(p.salePrice) > 0 ? fmt(p.salePrice) : "sem preço"} · {qtd > 0 ? "tem em estoque" : "feito por encomenda"}</span></div>
      <div className="st-obs">O preço e o “tem em estoque” vêm do Gestor e se atualizam sozinhos. Custo, quantidade e clientes nunca vão para o site.</div>

      <Row><div><L>Nome no site *</L><In aria-label="Nome no site" maxLength={120} value={f.nome} onChange={muda("nome")} /></div>
        <div><L>Nome curto (plaquinha)</L><In aria-label="Nome curto" maxLength={30} value={f.plaquinha} onChange={muda("plaquinha")} placeholder="vazio = usa o nome" /></div></Row>
      <Row><div><L>Categoria *</L><Sel aria-label="Categoria" value={f.categoria} onChange={muda("categoria")}><option value="">Escolha…</option>{SITE_CATEGORIAS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</Sel></div>
        <div><L>Material *</L><Sel aria-label="Material" value={f.material} onChange={muda("material")}><option value="">Escolha…</option><option>PLA</option><option>PETG</option></Sel></div></Row>
      <Row cols={1}><div><L>Descrição *</L><textarea aria-label="Descrição" maxLength={2000} style={area} value={f.descricao} onChange={muda("descricao")} placeholder="O que é, para que serve e o que vem junto" /></div></Row>
      <Row cols={1}><div><L>Medidas</L><In aria-label="Medidas" maxLength={80} value={f.dimensoes} onChange={muda("dimensoes")} placeholder="largura x profundidade x altura, ex: 17 x 12 x 8 cm" /></div></Row>

      <L>Fotos da peça</L>
      <div className="st-quadros">{SITE_QUADROS.map(([q, n]) => <QuadroFoto key={q} nome={n} valor={f.fotos[q]} obrigatoria={q === "frente"} onTrocar={(a) => poeFoto(q, a)} onTirar={() => tiraFoto(q)} />)}</div>
      {doProjeto.length > 0 && <div className="st-doproj"><span>Ou use as fotos que já estão no projeto:</span>{doProjeto.map((src, i) => (
        <div key={i}><img src={fotoUrl(src)} alt={`Foto ${i + 1} do projeto`} /><select aria-label={`Usar a foto ${i + 1} como`} value="" onChange={(e) => e.target.value && poeFoto(e.target.value, src)}><option value="">Usar como…</option>{SITE_QUADROS.map(([q, n]) => <option key={q} value={q}>{n}</option>)}</select></div>))}</div>}

      <L>Cores que o cliente pode escolher *</L>
      <div className="st-cores">{opcoes.map((c) => { const on = f.cores.some((y) => y.id === c.id); return <button type="button" key={c.id} aria-pressed={on} className={"fin-chip" + (on ? " on" : "")} onClick={() => alterna(c)}><ColorDot hex={c.tom} size={13} />{c.nome}{on ? " ✓" : ""}</button>; })}
        {!nova ? <Btn small kind="ghost" onClick={() => setNova({ nome: "", tom: "#C0392B" })}><Plus size={12} />outra cor</Btn>
          : <span className="st-novacor"><input type="color" aria-label="Tom da cor" value={nova.tom} onChange={(e) => setNova({ ...nova, tom: e.target.value })} /><In aria-label="Nome da cor" maxLength={30} value={nova.nome} onChange={(e) => setNova({ ...nova, nome: e.target.value })} placeholder="nome da cor" style={{ width: 150 }} /><Btn small disabled={!slug(nova.nome)} onClick={addCor}>Adicionar cor</Btn></span>}</div>

      <L>Mostrar também nas datas</L>
      <div className="st-cores">{SITE_EPOCAS.map(([id, n]) => { const on = f.epocas.includes(id); return <button type="button" key={id} aria-pressed={on} className={"fin-chip" + (on ? " on" : "")} onClick={() => setF((x) => ({ ...x, epocas: on ? x.epocas.filter((y) => y !== id) : [...x.epocas, id] }))}>{n}{on ? " ✓" : ""}</button>; })}</div>

      <label className="st-certo"><input type="checkbox" checked={certo} onChange={(e) => setCerto(e.target.checked)} /><span>Conferi: as fotos são da peça real, sem marca ou personagem de terceiros. Se a peça ou a logo é de um cliente, ele autorizou.</span></label>
      {falta.length > 0 ? <div className="st-aviso" data-falta>Para publicar, falta: <b>{falta.join(", ")}</b>.</div> : bom.length > 0 && <div className="st-obs">Já dá para publicar. Fica melhor com: {bom.join(" e ")}.</div>}
      <div className="st-pe">
        {ocupado && <span className="st-obs" role="status">⏳ {ocupado}</span>}
        {noAr ? <Btn kind="danger" disabled={!!ocupado} onClick={tirar}>Tirar do site</Btn> : <Btn kind="ghost" disabled={!!ocupado || !podeRascunho} title={podeRascunho ? "" : "Precisa de nome, categoria e preço no projeto"} onClick={() => salvar(false)}>Salvar rascunho</Btn>}
        <Btn disabled={!!ocupado || falta.length > 0 || !certo} onClick={() => salvar(true)}>{noAr ? "Salvar e atualizar o site" : "Publicar no site"}</Btn>
      </div>
    </Modal>
  );
}
