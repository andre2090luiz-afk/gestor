/* Testes automaticos do Gestor, rodando num navegador de verdade sem tela (Playwright).
   Rodam na VERSAO DE TESTE (gerada por tools/build_teste.js): dados separados (prefixo "teste-")
   e nuvem desligada. O Gestor oficial nunca e tocado.

   O que confere:
   1. o app abre sem erro e mostra a faixa VERSAO DE TESTE;
   2. dados ficticios de demonstracao (tools/v5_pendente/demo_seed.js) carregam e sobrevivem a um recarregar;
   3. todas as abas do menu abrem sem erro e mostram conteudo;
   4. o que aparece na tela bate com os dados (clientes, pedidos);
   5. (opcional) importar um backup de verdade pela tela de Configuracoes e conferir as contagens;
   6. seguranca: so grava chaves "teste-" e nunca chama a nuvem real.

   Uso:
     node tools/build_teste.js /tmp/gestor-teste-build
     node tools/testes/teste_navegador.js /tmp/gestor-teste-build [backup.json]
   Sem internet para os CDNs? Defina LIBS_DIR com uma pasta node_modules que tenha
   react@18, react-dom@18 e @supabase/supabase-js@2. */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");

const dir = path.resolve(process.argv[2] || "");
const backupPath = process.argv[3] ? path.resolve(process.argv[3]) : null;
const LIBS = process.env.LIBS_DIR || "";
const REAL_REF = "hseocpmyyibpqgiwennk";
const DATA_KEY = "teste-gestor3d-data-v1";
const SEED = path.join(__dirname, "..", "v5_pendente", "demo_seed.js");

let ok = 0, fail = 0;
const check = (cond, msg) => { if (cond) { ok++; console.log("  ✓ " + msg); } else { fail++; console.log("  ✗ " + msg); } };

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = path.join(dir, u.endsWith("/") ? u + "index.html" : u);
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

const MENU = ["Comando", "Pendências", "Orçamentos", "Pedidos", "Agenda", "Clientes", "Projetos", "Estoque de Material",
  "Estoque de Produtos", "Investimentos", "Financeiro", "Relatórios", "Ações", "Configurações"];

(async () => {
  if (!fs.existsSync(path.join(dir, "index.html"))) { console.error("Pasta sem index.html: " + dir); process.exit(2); }
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const errors = [], cloudCalls = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.route("**/*", (route) => {
    const u = route.request().url();
    if (u.includes(REAL_REF)) cloudCalls.push(u);
    const lib = (rel) => route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(LIBS, rel)) });
    if (LIBS && u.includes("react-dom")) return lib("react-dom/umd/react-dom.production.min.js");
    if (LIBS && u.includes("/react/")) return lib("react/umd/react.production.min.js");
    if (LIBS && u.includes("supabase-js")) return lib("@supabase/supabase-js/dist/umd/supabase.js");
    if (!u.startsWith(base) && !u.includes("cdnjs") && !u.includes("jsdelivr") && !u.includes("fonts.g")) return route.abort();
    return route.continue();
  });
  const wait = (ms) => page.waitForTimeout(ms);
  const menu = async (label) => { const el = page.locator("aside").getByText(label, { exact: true }).first(); if (!(await el.count())) return false; await el.click(); await wait(500); return true; };
  const stored = () => page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, DATA_KEY);
  const bodyText = () => page.evaluate(() => document.body.innerText);

  console.log("1. Abrir o app");
  await page.goto(base + "index.html", { waitUntil: "load" }); await wait(2500);
  check((await bodyText()).includes("VERSÃO DE TESTE"), "faixa VERSÃO DE TESTE aparece");
  check((await bodyText()).includes("Comando"), "menu aparece");
  check(errors.length === 0, "abre sem erro" + (errors.length ? ": " + errors[0] : ""));

  console.log("2. Dados fictícios de demonstração");
  const seedSrc = fs.readFileSync(SEED, "utf8");
  const demo = await page.evaluate(([src, k]) => { (0, eval)(src); const d = window.__buildDemoData(); localStorage.setItem(k, JSON.stringify(d)); return { orders: d.orders.length, clients: d.clients.length }; }, [seedSrc, DATA_KEY]);
  await page.reload({ waitUntil: "load" }); await wait(2500);
  const d1 = await stored();
  check(d1 && d1.orders.length === demo.orders, `pedidos continuam depois de recarregar: ${d1 ? d1.orders.length : 0} de ${demo.orders}`);
  check(d1 && d1.clients.length === demo.clients, `clientes continuam: ${d1 ? d1.clients.length : 0} de ${demo.clients}`);
  check(errors.length === 0, "abre com dados sem erro" + (errors.length ? ": " + errors[0] : ""));

  console.log("3. Abrir todas as abas");
  for (const label of MENU) {
    const before = errors.length;
    const clicked = await menu(label);
    const len = await page.evaluate(() => (document.querySelector("main") || document.body).innerText.length);
    check(clicked && errors.length === before && len > 200, `aba "${label}" abre` + (clicked ? "" : " (não achei no menu)") + (errors.length > before ? ": " + errors[errors.length - 1] : "") + (len > 200 ? "" : " (tela vazia)"));
  }

  console.log("4. A tela bate com os dados");
  await menu("Clientes");
  const someClient = d1.clients[0].name;
  check((await bodyText()).includes(someClient), `Clientes mostra "${someClient}"`);
  await menu("Pedidos");
  const last = [...d1.orders].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const lastProj = (d1.projects.find((p) => p.id === last.projectId) || {}).name;
  check(!!lastProj && (await bodyText()).includes(lastProj), `Pedidos mostra o pedido mais recente ("${lastProj}", ${last.date})`);
  await menu("Orçamentos");
  const lastQ = [...d1.quotes].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  check(!!lastQ && (await bodyText()).includes(lastQ.code), `Orçamentos mostra o mais recente (${lastQ ? lastQ.code : "-"})`);

  console.log("5. Janelas (botões de novo/cadastrar e editar) abrem e fecham sem erro");
  const BTN = /^(\+\s*)?(Nov[oa]\b|Calculadora|Impressão avulsa|Calibração|Registrar|Adicionar \S|Lançar|Vender)/i;
  for (const label of MENU) {
    await menu(label);
    const texts = await page.evaluate((src) => { const re = new RegExp(src, "i"); return [...new Set([...document.querySelectorAll("main button")].filter((b) => b.offsetParent && !b.closest("[data-modal]")).map((b) => b.innerText.trim()).filter((t) => t && t.length < 40 && re.test(t)))]; }, BTN.source);
    for (const t of texts) {
      const before = errors.length;
      await page.locator("main button", { hasText: t }).first().click().catch(() => {}); await wait(500);
      const opened = (await page.locator("[data-modal]").count()) > 0;
      await page.keyboard.press("Escape"); await wait(300);
      if (await page.locator("[data-modal]").count()) { await page.keyboard.press("Escape"); await wait(300); }
      check(errors.length === before && opened, `${label} → "${t}" abre` + (opened ? "" : " (não abriu janela)") + (errors.length > before ? ": " + errors[errors.length - 1] : ""));
    }
  }
  for (const [label, title] of [["Pedidos", "Editar"], ["Projetos", "Editar"], ["Clientes", "Editar"]]) {
    await menu(label);
    const b = page.locator(`main button[title="${title}"]`).first();
    if (!(await b.count())) continue;
    const before = errors.length;
    await b.click(); await wait(500);
    const opened = (await page.locator("[data-modal]").count()) > 0;
    await page.keyboard.press("Escape"); await wait(300);
    check(errors.length === before && opened, `${label} → editar o primeiro abre` + (errors.length > before ? ": " + errors[errors.length - 1] : ""));
  }

  console.log("5b. Filamento acabando: onde comprar (v5.10/5.11)");
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.settings.lowStockG = 200; d.filaments[0].stockG = 120; d.filaments[0].buyLinks = []; localStorage.setItem(k, JSON.stringify(d)); }, DATA_KEY);
  await page.reload({ waitUntil: "load" }); await wait(2500);
  await menu("Comando");
  const fil0 = (await stored()).filaments[0];
  /* passa os avisos com a flecha até achar o do filamento */
  let found = false;
  for (let i = 0; i < 12 && !found; i++) {
    if ((await page.locator(".asst-t2").innerText()).includes(String(fil0.name).trim())) { found = true; break; }
    const nx = page.locator('.asst-nav2 button[aria-label="Próximo aviso"]'); if (!(await nx.count())) break; await nx.click(); await wait(200);
  }
  check(found, `Assistente mostra "${String(fil0.name).trim()}" acabando (passando com a flecha)`);
  const chip = page.locator(".asst-go2", { hasText: "Onde comprar" });
  if (await chip.count()) {
    await chip.click(); await wait(500);
    check((await page.locator("[data-modal]").innerText().catch(() => "")).includes("Onde comprar"), "clicar abre a janela Onde comprar");
    check((await page.locator(".buy-gs:not(.buy-tt)").count()) === 1 && (await page.locator(".buy-tt").count()) === 1 && (await page.locator(".buy-src").count()) === 0, "pesquisa no Google Shopping + TikTok Shop (v5.31)");
    await page.locator(".buy-add").click(); await wait(300);
    await page.locator(".buy-form input").nth(0).fill("https://shopee.com.br/produto-teste-123");
    await page.locator(".buy-form input").nth(1).fill("89.9");
    await page.locator(".buy-form button", { hasText: "Salvar link" }).click(); await wait(500);
    const l1 = ((await stored()).filaments[0].buyLinks || []);
    check(l1.length === 1 && l1[0].price === 89.9 && !l1[0].bought, "salvar link novo grava loja, preço e data");
    check((await page.locator(".buy-link").count()) === 1 && (await page.locator(".buy-link").innerText()).includes("Shopee"), "link salvo aparece com o nome da loja");
    check((await page.locator(".buy-link .buy-logo").first().innerText()).trim() === "S", "link da Shopee tem a bolinha da Shopee");
    await page.locator(".buy-foot button", { hasText: "Repor estoque" }).click(); await wait(500);
    const repInputs = page.locator("[data-modal] input");
    const n = await repInputs.count();
    let linkInput = null;
    for (let i = 0; i < n; i++) { const ph = await repInputs.nth(i).getAttribute("placeholder"); if (ph && ph.includes("cole aqui o link")) linkInput = repInputs.nth(i); }
    check(!!linkInput, "Repor tem o campo Link da compra");
    if (linkInput) {
      await linkInput.fill("https://produto.mercadolivre.com.br/MLB-123");
      await page.locator("[data-modal] button", { hasText: "Repor estoque" }).last().click(); await wait(600);
      const l2 = ((await stored()).filaments[0].buyLinks || []);
      check(l2.length === 2 && l2.some((x) => x.bought && /mercadolivre/.test(x.url)), "repor com link guarda a compra no filamento");
    }
    await page.keyboard.press("Escape"); await wait(300);
  }
  check(errors.length === 0, "onde comprar sem erro" + (errors.length ? ": " + errors[errors.length - 1] : ""));

  console.log("5c. Material/embalagem acabando: onde comprar (v5.11)");
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.materials[0].stock = 1; d.materials[0].minStock = 10; d.materials[0].buyLinks = []; localStorage.setItem(k, JSON.stringify(d)); }, DATA_KEY);
  await page.reload({ waitUntil: "load" }); await wait(2500);
  await menu("Comando");
  const mat0 = (await stored()).materials[0];
  let mfound = false;
  for (let i = 0; i < 20 && !mfound; i++) {
    if ((await page.locator(".asst-t2").innerText()).includes(String(mat0.name).trim())) { mfound = true; break; }
    const nx = page.locator('.asst-nav2 button[aria-label="Próximo aviso"]'); if (!(await nx.count())) break; await nx.click(); await wait(200);
  }
  check(mfound, `Assistente mostra "${String(mat0.name).trim()}" acabando`);
  await menu("Estoque de Material");
  const cart = page.locator(".neo-mcard").filter({ hasText: String(mat0.name).trim() }).first().locator('button[title^="Onde comprar"]');
  check((await cart.count()) === 1, "card do material tem o botão 🛒");
  if (await cart.count()) {
    await cart.click(); await wait(500);
    check((await page.locator("[data-modal]").innerText().catch(() => "")).includes("Restam"), "🛒 abre a janela Onde comprar do material");
    await page.locator(".buy-add").click(); await wait(300);
    await page.locator(".buy-form input").nth(0).fill("https://produto.mercadolivre.com.br/MLB-999");
    await page.locator(".buy-form input").nth(1).fill("30");
    await page.locator(".buy-form input").nth(2).fill("50");
    await page.locator(".buy-form button", { hasText: "Salvar link" }).click(); await wait(500);
    const ml = ((await stored()).materials[0].buyLinks || []);
    check(ml.length === 1 && ml[0].qty === 50 && ml[0].price === 30, "link do material salvo com preço e unidades");
    check((await page.locator(".buy-link .buy-logo").first().innerText()).trim() === "ML", "link do Mercado Livre tem a bolinha ML");
    await page.keyboard.press("Escape"); await wait(300);
  }
  check(errors.length === 0, "onde comprar material sem erro" + (errors.length ? ": " + errors[errors.length - 1] : ""));

  console.log("5d. Relatórios novos (v5.13)");
  await menu("Relatórios");
  check((await page.locator(".rep-flow").count()) === 1, "Resumo mostra Para onde foi o dinheiro");
  await page.locator('.rep-tile[data-r="evolucao"]').click(); await wait(600);
  check((await page.locator(".rep-evolucao .ev-t tbody tr").count()) >= 1, "Evolução mostra a tabela mês a mês");
  await page.locator(".neo-rband button", { hasText: "Gerar PDF" }).click(); await wait(600);
  check((await page.locator(".print-sheet .rep-pdf-evolucao .ev-pdf-chart").count()) === 1 && (await page.locator(".print-sheet .ev-pdf-t tbody tr").count()) >= 2, "Evolução gera PDF com gráfico e tabela (v5.31)");
  await page.keyboard.press("Escape"); await wait(300);
  await page.locator('.rep-tile[data-r="canais"]').click(); await wait(600);
  check((await page.locator(".rep-canais").count()) === 1, "relatório Canais abre");
  await page.locator(".neo-rband button", { hasText: "Gerar PDF" }).click(); await wait(600);
  check((await page.locator(".print-sheet .rep-pdf-canais .ch-pdf-row").count()) >= 1 || (await page.locator(".print-sheet").innerText()).includes("Nenhuma venda"), "Canais gera PDF (v5.31)");
  await page.keyboard.press("Escape"); await wait(300);
  const tagRow = page.locator(".chr-ord").first();
  if (await tagRow.count()) {
    const n0 = await page.locator(".chr-ord").count();
    await tagRow.locator("button", { hasText: "Instagram" }).click(); await wait(500);
    check((await page.locator(".chr-ord").count()) === n0 - 1 && (await stored()).orders.some((o) => o.channel === "Instagram"), "marcar o canal de uma venda antiga grava no pedido");
  }
  await page.locator('.rep-tile[data-r="resumo"]').click(); await wait(300);
  check(errors.length === 0, "relatórios novos sem erro" + (errors.length ? ": " + errors[errors.length - 1] : ""));

  if (backupPath) {
    console.log("6. Importar backup de verdade");
    const bk = JSON.parse(fs.readFileSync(backupPath, "utf8"));
    await menu("Configurações");
    const input = page.locator("input[type=file][accept*=json]").first();
    check((await input.count()) > 0, "achou o botão Importar backup");
    if (await input.count()) {
      await input.setInputFiles(backupPath); await wait(6000);
      const d = await stored();
      check(d && (d.orders || []).length === (bk.orders || []).length, `pedidos importados: ${d ? (d.orders || []).length : 0} de ${(bk.orders || []).length}`);
      check(d && (d.clients || []).length === (bk.clients || []).length, `clientes importados: ${d ? (d.clients || []).length : 0} de ${(bk.clients || []).length}`);
      const before = errors.length;
      for (const label of MENU) await menu(label);
      check(errors.length === before, "todas as abas abrem com o backup" + (errors.length > before ? ": " + errors[errors.length - 1] : ""));
    }
  }

  console.log("7. Segurança dos dados");
  const keys = await page.evaluate(() => Object.keys(localStorage));
  const bad = keys.filter((k) => !k.startsWith("teste-"));
  check(bad.length === 0, "só grava chaves com prefixo teste-" + (bad.length ? " (achou: " + bad.join(", ") + ")" : ""));
  check(cloudCalls.length === 0, "nunca chamou a nuvem real");
  check(errors.length === 0, "nenhum erro no total" + (errors.length ? ": " + errors.join(" | ").slice(0, 300) : ""));

  await browser.close(); server.close();
  console.log(`\nResultado: ${ok} passaram, ${fail} falharam`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
