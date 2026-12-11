/* Gera a VERSAO DE TESTE do Gestor numa pasta separada (padrao: ../gestor-teste-build).
   O Gestor oficial (index.html na raiz) NAO e alterado.
   Para a versao de teste nunca tocar nos dados reais:
   - todas as chaves do navegador ganham o prefixo "teste-" (dados locais separados);
   - a nuvem (Supabase) fica DESLIGADA, a menos que TESTE_SB_URL e TESTE_SB_ANON apontem para um projeto de teste;
   - o app aparece com o nome "Gestor TESTE" e uma faixa amarela no topo.
   Uso: node tools/build_teste.js [pasta-de-saida] [index.html de origem, padrao: o oficial] */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "..", "gestor-teste-build"));
const SB_URL = process.env.TESTE_SB_URL || "";
const SB_ANON = process.env.TESTE_SB_ANON || "";
const REAL_REF = "hseocpmyyibpqgiwennk";

function must(cond, msg) { if (!cond) { console.error("ERRO: " + msg); process.exit(1); } }

const fonteHtml = path.resolve(process.argv[3] || path.join(root, "index.html"));
let html = fs.readFileSync(fonteHtml, "utf8");
const nKeys = (html.match(/"gestor3d/g) || []).length;
must(nKeys > 0, "nao achei as chaves gestor3d no index.html");
html = html.split('"gestor3d').join('"teste-gestor3d');
html = html.split('"printar3d-cart"').join('"teste-printar3d-cart"');
/* aceita "var SB_URL = ..." e também o formato compacto (v5.23) ",SB_URL=..." */
html = html.replace(/((?:const|var|let)\s+|,)SB_URL\s*=\s*"[^"]*"/, (m, k) => k + "SB_URL=" + JSON.stringify(SB_URL));
html = html.replace(/((?:const|var|let)\s+|,)SB_ANON\s*=\s*"[^"]*"/, (m, k) => k + "SB_ANON=" + JSON.stringify(SB_ANON));
must(!html.includes(REAL_REF), "a versao de teste ainda aponta para a nuvem REAL");
must(!/"gestor3d/.test(html), "sobrou chave sem o prefixo teste-");
html = html.replace(/<title>Gestor PrintAR 3D[^<]*<\/title>/, "<title>TESTE · Gestor PrintAR 3D</title>");
const banner = '<div id="faixa-teste" style="position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#FFD400;color:#111;font:600 12px/1.6 system-ui,sans-serif;text-align:center;pointer-events:none">VERSÃO DE TESTE · os dados daqui não são os do Gestor oficial</div>';
const i = html.lastIndexOf("</body>");
must(i > 0, "nao achei </body>");
html = html.slice(0, i) + banner + html.slice(i);

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), html);

let sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
sw = sw.replace(/const CACHE = "([^"]*)"/, (m, v) => 'const CACHE = "teste-' + v + '"');
fs.writeFileSync(path.join(out, "sw.js"), sw);

const man = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
man.name = "Gestor TESTE (PrintAR 3D)";
man.short_name = "Gestor TESTE";
fs.writeFileSync(path.join(out, "manifest.webmanifest"), JSON.stringify(man, null, 2) + "\n");

fs.cpSync(path.join(root, "icons"), path.join(out, "icons"), { recursive: true });
if (fs.existsSync(path.join(root, "ilustracoes"))) fs.cpSync(path.join(root, "ilustracoes"), path.join(out, "ilustracoes"), { recursive: true });
fs.writeFileSync(path.join(out, "README.md"),
  "# Gestor PrintAR 3D · VERSÃO DE TESTE\n\nEsta é a cópia de teste do Gestor. Não use para o dia a dia.\n" +
  "Os dados daqui ficam separados do Gestor oficial (https://andre2090luiz-afk.github.io/gestor/).\n\n" +
  "Gerada automaticamente por tools/build_teste.js (repositório gestor).\n");
console.log("Versao de teste gerada em " + out + " (" + nKeys + " chaves renomeadas, nuvem " + (SB_URL ? "de TESTE ligada" : "desligada") + ")");
