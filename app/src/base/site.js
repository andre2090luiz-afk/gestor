/* v5.44 — Ligação com o site da PrintAR 3D.
   As peças do site ficam na tabela site_pecas (e não nos dados do Gestor). O que o cliente manda chega em site_entradas.
   Nunca vai para o site: custo, quantidade em estoque, pedidos, clientes ou financeiro. */
import { num, sb, useEffect, useRef, useState } from "./ordenacao-icones-nuvem.jsx";

export const SITE_VITRINE = "site-vitrine";
export const SITE_RECEBIDAS = "site-recebidas";
/* mesmos ids do site (src/dados/catalogo.ts) */
export const SITE_CATEGORIAS = [["religioso", "Religioso"], ["chaveiros", "Chaveiros"], ["geek", "Geek"], ["decoracao", "Decoração"], ["empresas", "Empresas"], ["natal", "Natal"], ["futebol", "Futebol"], ["utilidades", "Utilidades"], ["personalizado", "Personalizado"], ["infantil", "Infantil"]];
export const SITE_EPOCAS = [["aulas", "Volta às aulas"], ["maes", "Dia das Mães"], ["natal", "Natal"]];
export const SITE_QUADROS = [["frente", "Frente"], ["esquerda", "Lado esquerdo"], ["direita", "Lado direito"], ["verso", "Verso"], ["medidas", "Com medidas"], ["cenario", "No cenário"]];
export const SITE_TIPOS = { pedido: ["🛒", "Pedido"], ideia: ["💡", "Ideia"], avaliacao: ["⭐", "Avaliação"], novidades: ["📣", "Cadastro"], sorteio: ["🎁", "Sorteio"] };

export const semAcento = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const slug = (s) => semAcento(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const categoriaDoNicho = (nicho) => {
  const n = semAcento(nicho);
  const c = SITE_CATEGORIAS.find(([id, nome]) => n && (n === semAcento(nome) || n.startsWith(id.replace(/s$/, "")) || (id === "futebol" && n.includes("futebol"))));
  return c ? c[0] : "";
};
export const materialDe = (f) => { const t = f ? [f.type, f.material, f.name].join(" ") : ""; return /petg/i.test(t) ? "PETG" : /pla/i.test(t) ? "PLA" : ""; };
export const fotoDoSite = (path) => (path && sb ? sb.storage.from(SITE_VITRINE).getPublicUrl(path).data.publicUrl : "");

/* o que falta para a peça poder aparecer no site */
export const faltaNoSite = (f, preco) => [
  !(String(f.nome || "").trim().length >= 2) && "nome", !f.categoria && "categoria", !(String(f.descricao || "").trim().length >= 10) && "descrição",
  !f.material && "material", !(num(preco) > 0) && "preço de venda no projeto", !(f.cores || []).length && "pelo menos uma cor", !(f.fotos && f.fotos.frente) && "foto de frente",
].filter(Boolean);

/* foto pronta para o site: até 1600 px, sem os dados escondidos da câmera (local, aparelho) */
export async function prepararFoto(origem) {
  const url = typeof origem === "string" ? origem : URL.createObjectURL(origem);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("imagem")); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const sai = (tipo) => new Promise((ok) => c.toBlob(ok, tipo, 0.86));
    let b = await sai("image/webp");
    if (!b || b.type !== "image/webp") b = await sai("image/jpeg");
    if (!b) throw new Error("imagem");
    return b;
  } finally { if (typeof origem !== "string") URL.revokeObjectURL(url); }
}

const erroDe = (r) => { if (r.error) throw r.error; return r.data; };
/* sem permissão o Supabase não dá erro, só não muda nada: aqui isso vira erro */
const mudou = (r) => { const d = erroDe(r); if (!d || !d.length) throw new Error("sem permissão"); return d[0]; };

/* Mantém preço, tem/não tem e ordem dos mais vendidos iguais aos do Gestor. Peça sem preço, inativa ou apagada sai do ar.
   `dados` são sempre os que acabaram de ser gravados na nuvem (ou lidos dela), nunca os de um aparelho desatualizado. */
export function ajustesDoSite(pecas, dados) {
  const proj = new Map((dados.projects || []).map((p) => [p.id, p]));
  const qtd = new Map((dados.products || []).map((x) => [x.projectId, num(x.qty)]));
  const vendidos = new Map();
  (dados.orders || []).forEach((o) => { if (!["estoque", "brinde", "avulso"].includes(o.dest)) vendidos.set(o.projectId, (vendidos.get(o.projectId) || 0) + (num(o.qty) || 1)); });
  const noAr = pecas.filter((x) => x.publicado);
  const ordem = noAr.filter((x) => vendidos.get(x.projeto_id)).sort((a, b) => vendidos.get(b.projeto_id) - vendidos.get(a.projeto_id) || (a.id < b.id ? -1 : 1)).map((x) => x.id);
  return noAr.map((x) => {
    const p = proj.get(x.projeto_id);
    if (!p || p.active === false || !(num(p.salePrice) > 0)) return { id: x.id, nome: x.nome, mudar: { publicado: false }, saiu: true };
    const novo = { preco: +num(p.salePrice).toFixed(2), em_estoque: (qtd.get(p.id) || 0) > 0, ordem_vendidos: ordem.includes(x.id) ? ordem.indexOf(x.id) + 1 : null };
    const mudar = Object.fromEntries(Object.entries(novo).filter(([k, v]) => (k === "preco" ? num(x.preco) !== v : x[k] !== v)));
    return Object.keys(mudar).length ? { id: x.id, nome: x.nome, mudar } : null;
  }).filter(Boolean);
}

/* visitas somadas: hoje, 7 e 30 dias. hoje = AAAA-MM-DD */
export function somarVisitas(linhas, hoje) {
  const desde = (n) => { const d = new Date(hoje + "T12:00:00"); d.setDate(d.getDate() - (n - 1)); return d.toISOString().slice(0, 10); };
  return [["Hoje", 1], ["7 dias", 7], ["30 dias", 30]].map(([nome, n]) => {
    const l = linhas.filter((x) => x.dia >= desde(n) && x.dia <= hoje);
    return { nome, pessoas: l.reduce((s, x) => s + x.pessoas, 0), acessos: l.reduce((s, x) => s + x.acessos, 0) };
  });
}

export function useSite({ ligado, podeVer, notify }) {
  const [pecas, setPecas] = useState([]);
  const [entradas, setEntradas] = useState([]);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [textos, setTextos] = useState(null); /* {id: texto}; null = a tabela dos textos não respondeu */
  const [painel, setPainel] = useState(null); /* {endereco, visitas, mexido}; null = ainda não respondeu */
  const [estado, setEstado] = useState("carregando"); /* carregando | ok | erro */
  const [atrasado, setAtrasado] = useState(false); /* preço ou estoque não chegou ao site */
  const igual = (set) => (v) => set((a) => (JSON.stringify(a) === JSON.stringify(v) ? a : v));
  const ver = ligado && podeVer;

  const carregar = async () => {
    if (!ver) return;
    try {
      const [p, e, a, t, end, vis] = await Promise.all([
        sb.from("site_pecas").select("*").order("nome", { ascending: true }),
        sb.from("site_entradas").select("*").order("criada_em", { ascending: false }).limit(500),
        sb.from("site_avaliacoes").select("*").order("aprovada_em", { ascending: false }),
        sb.from("site_textos").select("*"),
        sb.from("site_endereco").select("*"),
        sb.from("site_visitas").select("*").order("dia", { ascending: false }).limit(31),
      ]);
      if (!t.error) igual(setTextos)(Object.fromEntries((t.data || []).map((x) => [x.id, x.texto]))); /* falhou: fica o que já estava na tela */
      /* última mudança que o cliente vê: peça ou frase */
      const mexido = [...(p.data || []).filter((x) => x.publicado_em), ...(t.data || [])].map((x) => x.atualizado_em).filter(Boolean).sort((x, y) => Date.parse(y) - Date.parse(x))[0] || null;
      if (!end.error && !vis.error) igual(setPainel)({ endereco: ((end.data || [])[0] || {}).endereco || "", visitas: (vis.data || []).map(({ dia, pessoas, acessos }) => ({ dia: String(dia).slice(0, 10), pessoas, acessos })), mexido });
      igual(setPecas)(erroDe(p) || []); igual(setEntradas)(erroDe(e) || []); igual(setAvaliacoes)(erroDe(a) || []);
      setEstado("ok");
    } catch (x) { setEstado("erro"); }
  };
  useEffect(() => {
    if (!ver) { setPecas([]); setEntradas([]); setAvaliacoes([]); setTextos(null); setPainel(null); setEstado("carregando"); return; }
    carregar();
    const vai = () => { if (document.visibilityState === "visible") carregar(); };
    const t = setInterval(vai, 60000);
    document.addEventListener("visibilitychange", vai);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vai); };
  }, [ver]);

  const fila = useRef(Promise.resolve());
  const sincronizar = (dados) => {
    if (!ligado || !dados) return;
    fila.current = fila.current.then(async () => {
      try {
        const atuais = erroDe(await sb.from("site_pecas").select("id, projeto_id, nome, preco, em_estoque, ordem_vendidos, publicado").eq("publicado", true)) || [];
        const lista = ajustesDoSite(atuais, dados);
        for (const a of lista) mudou(await sb.from("site_pecas").update({ ...a.mudar, atualizado_em: new Date().toISOString() }).eq("id", a.id).select("id"));
        setAtrasado(false);
        const sairam = lista.filter((a) => a.saiu);
        if (sairam.length) notify(`Saiu do site (sem preço, inativo ou apagado): ${sairam.map((a) => a.nome).join(", ")}`);
        if (lista.length) await carregar();
      } catch (e) { setAtrasado(true); }
    });
    return fila.current;
  };

  /* f: campos do formulário; f.fotos[quadro] = caminho já guardado ou Blob novo */
  const salvarPeca = async (f, { projeto, emEstoque, publicar }) => {
    const antes = pecas.find((x) => x.projeto_id === projeto.id);
    let id = antes && antes.id;
    if (!id) { const b = slug(f.nome).slice(0, 70) || "peca"; id = b; for (let i = 2; pecas.some((x) => x.id === id); i++) id = `${b}-${i}`; }
    const bucket = sb.storage.from(SITE_VITRINE); const enviadas = []; const fotos = {};
    try {
      for (const [q] of SITE_QUADROS) {
        const v = f.fotos[q]; if (!v) continue;
        if (typeof v === "string") { fotos[q] = v; continue; }
        const caminho = `${id}/${q}-${Date.now().toString(36)}.${v.type === "image/webp" ? "webp" : "jpg"}`;
        erroDe(await bucket.upload(caminho, v, { contentType: v.type, cacheControl: "31536000" }));
        enviadas.push(caminho); fotos[q] = caminho;
      }
      const agora = new Date().toISOString();
      const linha = {
        nome: f.nome.trim(), plaquinha: (f.plaquinha || "").trim() || null, categoria: f.categoria, descricao: (f.descricao || "").trim(), dimensoes: (f.dimensoes || "").trim() || null,
        material: f.material || null, cores: f.cores, epocas: f.epocas, fotos, preco: +num(projeto.salePrice).toFixed(2), em_estoque: emEstoque, publicado: publicar, atualizado_em: agora,
        ...(publicar && !(antes && antes.publicado_em) ? { publicado_em: agora } : {}),
      };
      mudou(antes ? await sb.from("site_pecas").update(linha).eq("id", id).select("id") : await sb.from("site_pecas").insert({ id, projeto_id: projeto.id, ...linha }).select("id"));
    } catch (e) { if (enviadas.length) await bucket.remove(enviadas).catch(() => {}); throw e; }
    const velhas = Object.values((antes && antes.fotos) || {}).filter((c) => !Object.values(fotos).includes(c));
    if (velhas.length) await bucket.remove(velhas).catch(() => {});
    await carregar();
  };
  const tirarDoSite = async (id) => { mudou(await sb.from("site_pecas").update({ publicado: false, atualizado_em: new Date().toISOString() }).eq("id", id).select("id")); await carregar(); };
  const apagarPeca = async (x) => {
    mudou(await sb.from("site_pecas").delete().eq("id", x.id).select("id"));
    const fs = Object.values(x.fotos || {}); if (fs.length) await sb.storage.from(SITE_VITRINE).remove(fs).catch(() => {});
    await carregar();
  };

  /* avaliação aceita usa o mesmo id da entrada: aceitar duas vezes não repete no site */
  const tirarAvaliacao = async (id) => erroDe(await sb.from("site_avaliacoes").delete().eq("id", id).select("id"));
  const decidir = async (e, situacao) => {
    if (e.tipo === "avaliacao") {
      if (situacao === "aceita") erroDe(await sb.from("site_avaliacoes").upsert({ id: e.id, nome: e.nome, nota: e.dados.nota, comentario: e.dados.comentario }).select("id"));
      else await tirarAvaliacao(e.id);
    }
    mudou(await sb.from("site_entradas").update({ situacao, vista_em: new Date().toISOString() }).eq("id", e.id).select("id"));
    await carregar();
  };
  const apagarEntrada = async (e) => {
    if (e.tipo === "avaliacao") await tirarAvaliacao(e.id);
    if (e.dados && e.dados.foto) erroDe(await sb.storage.from(SITE_RECEBIDAS).remove([e.dados.foto]));
    mudou(await sb.from("site_entradas").delete().eq("id", e.id).select("id"));
    await carregar();
  };
  /* mudancas: {id: texto novo}; null volta ao texto original do site. Devolve só depois de tudo gravado. */
  const salvarTextos = async (mudancas) => {
    try {
      for (const [id, texto] of Object.entries(mudancas)) {
        if (texto === null) erroDe(await sb.from("site_textos").delete().eq("id", id).select("id"));
        else mudou(await sb.from("site_textos").upsert({ id, texto, atualizado_em: new Date().toISOString() }).select("id"));
      }
    } finally { await carregar(); }
  };
  const fotoRecebida = async (nome) => erroDe(await sb.storage.from(SITE_RECEBIDAS).createSignedUrl(nome, 600)).signedUrl;

  return { ligado, estado, atrasado, pecas, entradas, avaliacoes, textos, painel, salvarTextos, pendentes: entradas.filter((e) => e.situacao === "pendente").length, carregar, sincronizar, salvarPeca, tirarDoSite, apagarPeca, decidir, apagarEntrada, fotoRecebida };
}
