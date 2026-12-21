/* v5.33 — Acabamento do filamento (o "visual" do fio: brilho, fosco, seda...) e aviso de "acabando" por filamento.
   - f.finish guarda o acabamento escolhido na janela do filamento. Se estiver vazio, o Gestor descobre pelo nome
     (ex.: "PLA PRETO FOSCO" = fosco, "PLA SEDA ROSA" = seda). Sem nenhuma pista = brilho (PLA/PETG normal).
   - f.minG guarda o "avisar quando ficar abaixo de" de cada filamento. Vazio = usa o alerta geral (settings.lowStockG).
   - O acabamento vale para qualquer material (PLA, PETG, ABS...). */

const n = (v) => Number(v) || 0;

/* k = chave salva, l = nome, e = ícone, d = como fica, bom = para que é bom, cuid = cuidado,
   abr = gasta o bico de latão, look = como o carretel é desenhado, c = cores da etiqueta [fundo, texto, borda] */
export const FINISHES = [
  { k: "brilho", l: "Brilho (normal)", tag: "BRILHO", e: "✨", look: "gloss", c: ["#0E2A2E", "#7FF3EE", "#2AA9A4"],
    d: "O filamento comum: leve brilho.", bom: "uso geral, peças do dia a dia. É o mais barato e fácil de imprimir.", cuid: "" },
  { k: "fosco", l: "Fosco / Matte", tag: "FOSCO", e: "◼", look: "matte", c: ["#1D2326", "#C9D2D6", "#56636A"],
    d: "Sem reflexo; disfarça as linhas das camadas e dá aspecto \"premium\".", bom: "placas, letreiros, peças de vitrine e fotos de produto.", cuid: "um pouco menos resistente que o normal." },
  { k: "seda", l: "Seda / Silk (1 cor)", tag: "SEDA", e: "🎀", look: "silk", c: ["#2A1730", "#F3B6FF", "#9A4FB0"],
    d: "Bem brilhante, parece cetim; as camadas quase não aparecem.", bom: "vasos, enfeites, presentes e bonecos.", cuid: "imprimir mais devagar e um pouco mais quente; peça fica menos resistente." },
  { k: "seda2", l: "Seda 2-3 cores", tag: "SEDA 2-3 CORES", e: "🌗", look: "silk", c: ["#2A1730", "#F3B6FF", "#9A4FB0"],
    d: "O fio tem 2 ou 3 cores lado a lado: a peça muda de cor conforme o ângulo.", bom: "peças decorativas, vasos e enfeites.", cuid: "as cores só aparecem bem em peças redondas/curvas." },
  { k: "metalico", l: "Metálico", tag: "METÁLICO", e: "🥇", look: "metal", c: ["#2B2410", "#FFD56B", "#A98A2C"],
    d: "Imita ouro, cobre, prata ou bronze.", bom: "troféus, enfeites, logotipos.", cuid: "se for \"metal de verdade\" (com pó de metal), gasta o bico." },
  { k: "marmore", l: "Mármore", tag: "MÁRMORE", e: "🪨", look: "matte", c: ["#24272A", "#E4E8EA", "#7A8288"],
    d: "Fundo claro com pontinhos escuros: parece pedra.", bom: "vasos, bustos, estátuas e decoração.", cuid: "" },
  { k: "madeira", l: "Madeira", tag: "MADEIRA", e: "🌲", look: "matte", c: ["#2A1D10", "#E8B880", "#9A6A35"],
    d: "Tem pó de madeira; dá para lixar e envernizar.", bom: "decoração, porta-retratos, peças rústicas.", cuid: "gasta o bico e pode entupir; melhor com bico 0,6.", abr: true },
  { k: "glitter", l: "Glitter / Galaxy", tag: "GLITTER", e: "✦", look: "gloss", c: ["#1F1A33", "#D4C6FF", "#6F5FB8"],
    d: "Brilhinhos dentro do fio (galáxia, purpurina, starlight).", bom: "chaveiros, enfeites, brinquedos.", cuid: "gasta o bico de latão.", abr: true },
  { k: "translucido", l: "Translúcido / Cristal", tag: "TRANSLÚCIDO", e: "💎", look: "transl", c: ["#102633", "#9EDCFF", "#3C86B0"],
    d: "Deixa passar luz.", bom: "luminárias, letreiros com LED, potes.", cuid: "o preenchimento interno aparece por dentro." },
  { k: "escuro", l: "Brilha no escuro", tag: "BRILHA NO ESCURO", e: "🌙", look: "matte", c: ["#16290F", "#C8FF9E", "#5FA53A"],
    d: "Acende no escuro depois de pegar luz.", bom: "Halloween, interruptores, enfeites infantis.", cuid: "é o que MAIS gasta o bico de latão.", abr: true },
  { k: "arcoiris", l: "Arco-íris / Gradiente", tag: "ARCO-ÍRIS", e: "🌈", look: "gloss", c: ["#2A1A1A", "#FFC9A8", "#C0724A"],
    d: "A cor vai mudando ao longo do carretel.", bom: "vasos, brinquedos, peças altas.", cuid: "não dá para escolher onde cada cor cai." },
  { k: "mudacor", l: "Muda de cor (calor / sol)", tag: "MUDA DE COR", e: "🦎", look: "gloss", c: ["#1E2A12", "#DFF59B", "#86A33A"],
    d: "Troca de cor com o calor da mão ou com o sol (UV).", bom: "canecas decorativas, brinquedos, curiosidades.", cuid: "" },
  { k: "carbono", l: "Fibra de carbono", tag: "CARBONO", e: "⬛", look: "matte", c: ["#1A1C1E", "#B8C0C6", "#4D555B"],
    d: "Fosco e áspero; muito rígido e leve.", bom: "suportes, ferramentas, drones, peças que não podem dobrar.", cuid: "precisa de bico de aço (gasta o de latão rapidinho).", abr: true },
];
export const FINISH_MAP = Object.fromEntries(FINISHES.map((x) => [x.k, x]));

/* materiais (campo "Tipo") e para que servem — só para o guia */
export const MATERIAIS_GUIA = [
  ["PLA", "Fácil e rígido. Não aguenta sol forte nem carro quente."],
  ["PLA+ / PLA Pro", "PLA mais resistente a quedas e pancadas."],
  ["PLA alta velocidade", "Feito para imprimir rápido (Kobra X em modo rápido)."],
  ["PETG", "Mais forte, aguenta água e um pouco de calor. 230–250 °C. Também tem fosco, translúcido e com carbono."],
  ["TPU", "Borrachudo, flexível. Imprimir bem devagar."],
  ["ABS / ASA", "Aguentam calor; o ASA aguenta sol. Precisam de impressora fechada."],
  ["Nylon / PC", "Peças técnicas muito resistentes. Difíceis: pegam umidade e precisam de mais calor."],
];
/* tipos novos que aparecem no campo Tipo além dos que já estão salvos nas Configurações */
export const EXTRA_FTYPES = ["PLA+", "PLA alta velocidade", "Nylon", "PC"];

/* descobre pelo nome/tipo/cor (sem campo salvo) */
export const detectFinish = (f) => {
  const t = ` ${(f && f.name) || ""} ${(f && f.type) || ""} ${(f && f.color) || ""} `.toLowerCase();
  if (/\bcf\b|carbono|carbon/.test(t)) return "carbono";
  if (/no escuro|glow|fosforesc|luminesc/.test(t)) return "escuro";
  if (/termo|muda de cor|camale|\buv\b|color ?chang/.test(t)) return "mudacor";
  if (/arco.?[ií]ris|rainbow|gradiente|gradient|multicor|multicolor/.test(t)) return "arcoiris";
  if (/(seda|silk)/.test(t) && /dual|duas|bicolor|tricolor|tri.?color|2 cores|3 cores|tr[eê]s cores/.test(t)) return "seda2";
  if (/seda|silk|cetim|per[oó]la/.test(t)) return "seda";
  if (/glitter|galaxy|gal[aá]xia|sparkle|purpurin|starlight/.test(t)) return "glitter";
  if (/m[aá]rmore|marble|granito/.test(t)) return "marmore";
  if (/madeira|\bwood/.test(t)) return "madeira";
  if (/transl|transp|cristal|clear|glass/.test(t)) return "translucido";
  if (/fosc|matte|\bmate\b/.test(t)) return "fosco";
  if (/metal|dourad|ouro|\bgold|cobre|copper|bronze|prata|silver|cromad/.test(t)) return "metalico";
  return "brilho";
};
export const finishOf = (f) => (f && f.finish && FINISH_MAP[f.finish] ? f.finish : detectFinish(f));
export const finishInfo = (f) => FINISH_MAP[finishOf(f)];

/* aviso de "acabando": limite próprio do filamento ou o geral */
export const filMinG = (f, settings) => (n(f && f.minG) > 0 ? n(f.minG) : n(settings && settings.lowStockG));
export const isFilLow = (f, settings) => n(f && f.stockG) < filMinG(f, settings);

/* texto curto para as listas de escolha de filamento (Projeto, Calculadora, Avulsa...): " · fosco" e " ⚠ acabando" */
export const finTxt = (f) => " · " + finishInfo(f).tag.toLowerCase();
export const lowTxt = (f, settings) => (isFilLow(f, settings) ? " ⚠ acabando" : "");
