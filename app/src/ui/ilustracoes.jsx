/* v5.15 — Biblioteca de ilustrações dos materiais e embalagens (modelo A2).
   As imagens ficam em ilustracoes/materiais/*.webp (fundo transparente, 192 px).
   No cadastro do material ficam só dois campos opcionais (não muda saldo, custo nem histórico):
   - m.illus    = chave de uma ilustração da biblioteca ("argola-azul"...) ou "none" (ícone padrão);
   - m.illusImg = imagem personalizada (data URL WebP pequena), tem prioridade.
   Sem nada salvo, o Gestor sugere pelo nome (ex.: "Argola de Chaveiro Rosa" -> argola rosa). */

export const ILUS_DIR = "ilustracoes/materiais/";

export const ILUS = [
  { key: "ima-redondo", label: "Ímã redondo 10 mm" },
  { key: "tecla-click", label: "Tecla Click" },
  { key: "argola-prata", label: "Argola prata", ring: "#C9CED3" },
  { key: "argola-dourada", label: "Argola dourada", ring: "#D9A43A" },
  { key: "argola-rosa", label: "Argola rosa", ring: "#E36D9A" },
  { key: "argola-azul", label: "Argola azul", ring: "#2F6FD6" },
  { key: "argola-vermelha", label: "Argola vermelha", ring: "#D83434" },
  { key: "argola-verde", label: "Argola verde", ring: "#25A245" },
  { key: "argola-preta", label: "Argola preta", ring: "#2A2D31" },
  { key: "sacola-papel", label: "Sacola de papel" },
  { key: "caixa-25x15x10", label: "Caixa de papelão" },
  { key: "corrente-colorida", label: "Corrente colorida" },
  { key: "tag-nfc-redonda", label: "Etiqueta TAG NFC" },
  { key: "mini-vela-eletronica", label: "Mini vela eletrônica" },
];
export const ILUS_MAP = Object.fromEntries(ILUS.map((x) => [x.key, x]));
export const ilusSrc = (key) => (ILUS_MAP[key] ? ILUS_DIR + key + ".webp" : null);

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* sugestão pelo nome do material */
export const guessIllus = (m) => {
  const t = norm((m && m.name) + " " + ((m && m.category) || ""));
  if (/argola|chaveir/.test(t) && !/corrente/.test(t)) {
    if (/dourad|ouro|gold/.test(t)) return "argola-dourada";
    if (/rosa|pink/.test(t)) return "argola-rosa";
    if (/azul|blue/.test(t)) return "argola-azul";
    if (/vermelh|red/.test(t)) return "argola-vermelha";
    if (/verde|green/.test(t)) return "argola-verde";
    if (/pret|black|negr/.test(t)) return "argola-preta";
    return "argola-prata";
  }
  if (/\bima\b|ima |imas|ima$|magnet/.test(t)) return "ima-redondo";
  if (/tecla|switch|click/.test(t)) return "tecla-click";
  if (/sacola/.test(t)) return "sacola-papel";
  if (/caixa|papelao/.test(t)) return "caixa-25x15x10";
  if (/corrente|bolinha/.test(t)) return "corrente-colorida";
  if (/nfc|tag/.test(t)) return "tag-nfc-redonda";
  if (/vela/.test(t)) return "mini-vela-eletronica";
  return null;
};

/* imagem final do material: personalizada > escolhida > sugerida pelo nome > nenhuma (ícone) */
export const matIllus = (m) => {
  if (!m) return null;
  if (m.illusImg) return m.illusImg;
  if (m.illus === "none") return null;
  if (m.illus && ILUS_MAP[m.illus]) return ilusSrc(m.illus);
  const g = guessIllus(m);
  return g ? ilusSrc(g) : null;
};

/* reduz uma foto enviada para 192x192 WebP (fundo transparente), para não pesar no banco */
export const fileToIllus = (file) => new Promise((ok, fail) => {
  const rd = new FileReader();
  rd.onerror = fail;
  rd.onload = () => {
    const img = new Image();
    img.onerror = fail;
    img.onload = () => {
      const S = 192, pad = 8, c = document.createElement("canvas");
      c.width = S; c.height = S;
      const k = Math.min((S - 2 * pad) / img.width, (S - 2 * pad) / img.height);
      const w = img.width * k, h = img.height * k;
      c.getContext("2d").drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
      let url = c.toDataURL("image/webp", 0.82);
      if (!/^data:image\/webp/.test(url)) url = c.toDataURL("image/png");
      ok(url);
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
});
