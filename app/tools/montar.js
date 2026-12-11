/* Monta o Gestor a partir das partes (app/src) e gera um index.html unico, igual ao formato de sempre.
   Uso: node app/tools/montar.js [saida.html]   (padrao: app/dist/index.html) */
const fs = require("fs");
const path = require("path");
const esbuild = require(process.env.ESBUILD || "esbuild");

const APP = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(APP, "dist", "index.html"));
const t0 = Date.now();

const res = esbuild.buildSync({
  entryPoints: [path.join(APP, "src", "main.jsx")],
  bundle: true, write: false, format: "iife", charset: "utf8",
  loader: { ".jsx": "jsx" }, jsx: "transform", jsxFactory: "React.createElement", jsxFragment: "React.Fragment",
  target: "es2020", legalComments: "none", logLevel: "warning",
  /* v5.23: tira espaços e simplifica o código (o navegador baixa e lê mais rápido). Os nomes NÃO são trocados,
     para as mensagens de erro continuarem legíveis e o build_teste.js achar SB_URL/SB_ANON. */
  minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false,
});
let js = res.outputFiles[0].text;
if (js.includes("</script")) js = js.replace(/<\/script/g, "<\\/script");

const cssDir = path.join(APP, "src", "estilos");
const css = fs.readdirSync(cssDir).filter((f) => f.endsWith(".css")).sort().map((f) => fs.readFileSync(path.join(cssDir, f), "utf8")).join("");

let page = fs.readFileSync(path.join(APP, "pagina.html"), "utf8");
page = page.replace("<!--ESTILOS-->", () => "<style>\n" + css + "</style>");
page = page.replace("<!--APP-->", () => "\n" + js + "\n");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, page);
console.log("ok", (Date.now() - t0) + "ms ->", path.relative(process.cwd(), out), Math.round(page.length / 1024) + "KB");
