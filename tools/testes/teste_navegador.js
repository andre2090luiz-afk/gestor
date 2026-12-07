/* Testes automaticos do Gestor (versao de teste), rodando num navegador de verdade sem tela.
   O que confere:
   1. o app abre sem erro;
   2. importar um backup funciona e os numeros batem (pedidos, clientes);
   3. todas as abas abrem sem erro;
   4. a Caixa de aprovacoes: exemplos, aprovar, ajustar (com texto), recusar, historico e o numero no menu;
   5. a versao de teste so grava dados com o prefixo "teste-" e nunca fala com a nuvem real.

   Uso:
     node tools/build_teste.js /tmp/gestor-teste-build
     CHROME=/caminho/do/chrome PUPPETEER=/caminho/puppeteer-core node tools/testes/teste_navegador.js /tmp/gestor-teste-build backup.json
   Sem internet para React? Defina REACT_DIR com a pasta node_modules que tem react e react-dom (versao 18). */
const fs = require("fs");
const path = require("path");
const http = require("http");
const puppeteer = require(process.env.PUPPETEER || "puppeteer-core");

const dir = path.resolve(process.argv[2] || "");
const backupPath = process.argv[3] ? path.resolve(process.argv[3]) : null;
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
const REACT_DIR = process.env.REACT_DIR || "";
const REAL_REF = "hseocpmyyibpqgiwennk";

let ok = 0, fail = 0;
const check = (cond, msg) => { if (cond) { ok++; console.log("  ✓ " + msg); } else { fail++; console.log("  ✗ " + msg); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = path.join(dir, u.endsWith("/") ? u + "index.html" : u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  if (!fs.existsSync(path.join(dir, "index.html"))) { console.error("Pasta sem index.html: " + dir); process.exit(2); }
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 860 });
  const errors = [], cloudCalls = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    const u = r.url();
    if (u.includes(REAL_REF)) cloudCalls.push(u);
    if (REACT_DIR && u.includes("cdnjs") && u.includes("react-dom")) return r.respond({ contentType: "text/javascript", body: fs.readFileSync(path.join(REACT_DIR, "react-dom/umd/react-dom.production.min.js")) });
    if (REACT_DIR && u.includes("cdnjs") && u.includes("/react/")) return r.respond({ contentType: "text/javascript", body: fs.readFileSync(path.join(REACT_DIR, "react/umd/react.production.min.js")) });
    if (!u.startsWith(base) && !u.includes("cdnjs") && !u.includes("jsdelivr")) return r.abort();
    r.continue();
  });
  const clickText = (t, sel = "button") => page.evaluate((t, sel) => { const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().startsWith(t)); if (el) { el.click(); return true; } return false; }, t, sel);
  const tabBtn = (id) => page.evaluate((id) => { const el = document.querySelector(`[data-nav="${id}"]`); if (el) { el.click(); return true; } return false; }, id);

  console.log("1. Abrir o app");
  await page.goto(base + "index.html", { waitUntil: "networkidle2" }); await wait(1500);
  check(await page.evaluate(() => document.body.innerText.includes("VERSÃO DE TESTE")), "faixa VERSÃO DE TESTE aparece");
  check(errors.length === 0, "abre sem erro" + (errors.length ? ": " + errors[0] : ""));

  if (backupPath) {
    console.log("2. Importar backup");
    const bk = JSON.parse(fs.readFileSync(backupPath, "utf8"));
    await tabBtn("cfg"); await wait(800); await clickText("Backup e dados", "button,a,div,span,li"); await wait(600);
    let input = await page.$('input[type=file][accept*=json]');
    if (!input) { await clickText("Mais", "button,a,div,span"); await wait(500); await clickText("Configurações", "button,a,div,span"); await wait(800); input = await page.$('input[type=file][accept*=json]'); }
    check(!!input, "achou o botão Importar backup");
    if (input) {
      await input.uploadFile(backupPath); await wait(5000);
      const d = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem("teste-gestor3d-data-v1")); } catch (e) { return null; } });
      check(d && (d.orders || []).length === (bk.orders || []).length, `pedidos importados: ${d ? (d.orders || []).length : 0} de ${(bk.orders || []).length}`);
      check(d && (d.clients || []).length === (bk.clients || []).length, `clientes importados: ${d ? (d.clients || []).length : 0} de ${(bk.clients || []).length}`);
    }
  }

  console.log("3. Abrir todas as abas");
  const tabs = ["dash", "apv", "pen", "orc", "ped", "agenda", "cli", "proj", "stk", "prod", "inv", "fin", "rel", "acoes", "cfg"];
  for (const t of tabs) {
    const before = errors.length;
    const clicked = await tabBtn(t);
    await wait(500);
    check(errors.length === before, `aba "${t}" abre sem erro` + (clicked ? "" : " (botão não encontrado)") + (errors.length > before ? ": " + errors[errors.length - 1] : ""));
  }

  console.log("4. Caixa de aprovações");
  const goApv = async () => { if (!(await tabBtn("apv"))) await clickText("Aprovações", "button,a,div,span"); await wait(600); };
  await goApv();
  check(await page.evaluate(() => document.body.innerText.includes("Caixa de aprovações")), "página abre");
  await clickText("Ver exemplos"); await wait(700);
  const nCards = () => page.$$eval(".apv-card", (els) => els.length);
  check((await nCards()) === 4, "Ver exemplos cria 4 cartões");
  check(await page.$eval(".apv-card", (e) => e.classList.contains("urg")), "o urgente aparece primeiro, em laranja");
  const apvData = () => page.evaluate(() => { try { return JSON.parse(localStorage.getItem("teste-gestor3d-data-v1")).approvals || []; } catch (e) { return []; } });
  await clickText("Aprovar e enviar"); await wait(700);
  check((await nCards()) === 3, "Aprovar tira o cartão da lista");
  await page.evaluate(() => { const b = [...document.querySelectorAll(".apv-b.adj")][0]; b && b.click(); }); await wait(400);
  check(!!(await page.$(".apv-adj textarea")), "Ajustar abre o campo de texto");
  await page.type(".apv-adj textarea", "Trocar a hashtag por #presente");
  await clickText("Enviar ajuste"); await wait(700);
  await page.evaluate(() => { const b = [...document.querySelectorAll(".apv-b.no")][0]; b && b.click(); }); await wait(700);
  check((await nCards()) === 1, "depois de ajustar e recusar sobra 1 cartão");
  const a = await apvData();
  check(a.filter((x) => x.status === "aprovado").length === 1 && a.filter((x) => x.status === "ajuste").length === 1 && a.filter((x) => x.status === "recusado").length === 1, "decisões gravadas: 1 aprovado, 1 ajuste, 1 recusado");
  check(a.some((x) => x.status === "ajuste" && x.note === "Trocar a hashtag por #presente"), "o texto do ajuste foi gravado");
  const badge = await page.evaluate(() => { const b = document.querySelector('[data-nav="apv"]'); return b ? (b.textContent.match(/(\d+)/) || [])[1] || "" : ""; });
  check(badge === "1", "número no menu mostra 1 pendente (achou: " + (badge || "nada") + ")");
  await clickText("Histórico"); await wait(500);
  check((await nCards()) === 3, "Histórico mostra as 3 decisões");
  await clickText("Apagar os exemplos"); await wait(600);
  check((await apvData()).length === 0, "Apagar os exemplos limpa tudo");

  console.log("5. Segurança dos dados");
  const keys = await page.evaluate(() => Object.keys(localStorage));
  const bad = keys.filter((k) => !k.startsWith("teste-"));
  check(bad.length === 0, "só grava chaves com prefixo teste-" + (bad.length ? " (achou: " + bad.join(", ") + ")" : ""));
  check(cloudCalls.length === 0, "nunca chamou a nuvem real");
  check(errors.length === 0, "nenhum erro no total" + (errors.length ? ": " + errors.join(" | ").slice(0, 300) : ""));

  await browser.close(); server.close();
  console.log(`\nResultado: ${ok} passaram, ${fail} falharam`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
