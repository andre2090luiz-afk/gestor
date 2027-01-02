/* Teste do escritório 3D da tela Comando (v5.39), na VERSÃO DE TESTE, com os dados de demonstração.
   Uso: LIBS_DIR=<node_modules com react, react-dom, @supabase/supabase-js e three@0.128> \
        node tools/testes/teste_escritorio.js /tmp/gestor-teste-build [pasta-dos-prints]
   Roda ao mesmo tempo: computador, celular e aparelho sem 3D. */
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const dir = path.resolve(process.argv[2] || ""), OUT = process.argv[3] || null, L = process.env.LIBS_DIR || "node_modules";
const SEED = fs.readFileSync(path.join(__dirname, "..", "v5_pendente", "demo_seed.js"), "utf8"), KEY = "teste-gestor3d-data-v1";
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
const srv = http.createServer((q, s) => { const f = path.join(dir, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.end(fs.readFileSync(f)); });

(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const abrir = async ({ quieto, ...ctxOp }, sem3d) => { /* quieto = animação desligada em Configurações */
    const c = await br.newContext({ serviceWorkers: "block", ...ctxOp }), p = await c.newPage(); p.erros = [];
    p.on("pageerror", (e) => p.erros.push(e.message)); p.on("dialog", (d) => d.accept());
    await p.route("**/*", (r) => {
      const u = r.request().url(), lib = (x) => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(L, x)) });
      if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return r.continue();
      if (u.includes("react-dom")) return lib("react-dom/umd/react-dom.production.min.js");
      if (u.includes("/react/")) return lib("react/umd/react.production.min.js");
      if (u.includes("supabase-js")) return lib("@supabase/supabase-js/dist/umd/supabase.js");
      if (u.includes("three.min") && !sem3d) return lib("three/build/three.min.js");
      return r.abort();
    });
    await p.goto(base + "index.html"); await p.waitForTimeout(800);
    await p.evaluate(([s, k, q]) => { (0, eval)(s); localStorage.setItem(k, JSON.stringify(window.__buildDemoData())); if (q) localStorage.setItem("teste-gestor3d-anim", "off"); }, [SEED, KEY, !!quieto]);
    await p.reload(); await p.waitForFunction(sem3d ? () => document.querySelector(".neo-cc") : () => document.querySelector(".esc") && document.querySelector(".esc").__cena, null, { timeout: 30000 });
    await p.waitForTimeout(4200); /* abertura animada */
    p.dados = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    p.setor = async (s) => { await p.locator(`.esc-nav [data-setor="${s}"]`).click(); await p.waitForTimeout(900); };
    p.foto = (n) => OUT && p.screenshot({ path: path.join(OUT, n + ".png") });
    /* clica no ponto da sala onde está o objeto */
    p.noObjeto = async (s, item) => { const q = await p.evaluate(([a, b]) => { const e = document.querySelector(".esc"), o = e.__cena.onde(a, b), r = e.getBoundingClientRect(); return o && { x: o[0] + r.left, y: o[1] + r.top }; }, [s, item]); await p.mouse.click(q.x, q.y); await p.waitForTimeout(900); };
    return p;
  };

  const setores = async () => {
    const p = await abrir({ viewport: { width: 1440, height: 860 }, quieto: true }), t = (m) => "computador: " + m;
    const painel = () => p.locator(".esc-corpo").innerText();
    check(await p.locator(".esc-nav [data-setor]").count() === 11, t("11 setores na barra"));
    await p.foto("pc_geral");
    for (const s of ["imp", "fil", "tar", "cli", "ven", "cxa", "site", "pro", "exp", "mat"]) { await p.setor(s); check((await painel()).length > 20 && !p.erros.length, t("setor " + s + " abre" + (p.erros[0] ? ": " + p.erros[0] : ""))); await p.foto("pc_" + s); }
    const nao = await p.evaluate(() => { const e = document.querySelector(".esc-dir"); return [...e.querySelectorAll(".esc-corpo *")].some((x) => x.getBoundingClientRect().right > e.getBoundingClientRect().right + 1 && !x.closest("svg")); });
    check(!nao, t("nada vaza para fora do painel"));
    check(!p.erros.length, t("nenhum erro nos setores"));
  };
  const pc = async () => {
    const p = await abrir({ viewport: { width: 1280, height: 760 }, quieto: true }), t = (m) => "computador: " + m;
    const d = await p.dados();
    await p.noObjeto("imp", d.printers[0].id);
    check(await p.locator(`[data-esc-imp="${d.printers[0].id}"]`).count() === 1, t("clicar na impressora na sala abre os dados dela"));
    await p.setor("geral"); await p.noObjeto("fil", d.filaments[0].id);
    check(await p.locator(`[data-esc-fil]`).count() === 1, t("clicar numa caixa abre um filamento"));
    const ruim = await p.evaluate(() => document.querySelector(".esc").__cena.confere());
    check(!ruim.length, t("impressoras da estante completas em todos os formatos de peça" + (ruim.length ? ": " + ruim.join(", ") : "")));
    /* lista de espera: a mesma fila no monitor e no painel, sem o que já está imprimindo, na ordem da entrega */
    const feito = ["Concluído", "Entregue", "Cancelado"], dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), pj = d.projects.find((x) => !(x.parts || []).length && +x.hours > 0), i1 = d.printers[0].id;
    const novo = (id, qty, due, extra) => ({ id, ts: "2026-01-01T10:00", date: "2026-01-01", qty, price: "10", cost: "1", dest: "venda", status: "Em produção", dueDate: due, clientId: d.clients[0].id, printerId: i1, projectId: pj.id, ...extra });
    d.orders = d.orders.filter((o) => feito.includes(o.status)).concat([novo("z2", 1, dia(9)), novo("z1", 2, dia(-3)), novo("z4", 1, ""), novo("z3", 5, dia(20), { printing: [{ partId: "", printerId: i1, qty: 2, at: new Date().toISOString() }] }), novo("z5", 1, dia(2), { printerId: d.printers[1].id, printing: [{ partId: "", printerId: d.printers[1].id, qty: 1, at: new Date().toISOString() }] })]);
    await p.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(d)]); await p.reload(); await p.waitForFunction(() => document.querySelector(".esc") && document.querySelector(".esc").__cena); await p.waitForTimeout(2500);
    await p.noObjeto("exp"); const lin = p.locator("[data-esc-espera]"), ids = await lin.evaluateAll((l) => l.map((x) => x.dataset.escEspera)), txt = await lin.allInnerTexts();
    check(ids.join() === "z1,z2,z3,z4", t("clicar no monitor abre a lista de espera na ordem da entrega" + (ids.join() === "z1,z2,z3,z4" ? "" : ": " + ids.join())));
    check(/atrasado/.test(txt[0]) && /× 3/.test(txt[2]) && /sem data/.test(txt[3]), t("lista mostra atrasado, só o que falta imprimir e pedido sem data")); await p.foto("pc_espera");
    await lin.first().click(); await p.waitForTimeout(600); check(await p.locator(".neo-ov, .neo-dlg").count() > 0, t("clicar num pedido da lista abre o registro")); await p.reload(); await p.waitForFunction(() => document.querySelector(".esc") && document.querySelector(".esc").__cena); await p.waitForTimeout(2500);
    /* totem do Site (v5.46): na cópia de teste os dados são de exemplo */
    await p.noObjeto("site"); const vis = () => p.locator("[data-site-visitas]").innerText(), tot = await p.evaluate(() => { const h = window.__siteExemplo.historico, s = (n) => h.slice(0, n).reduce((a, x) => a + x.pessoas, 0).toLocaleString("pt-BR"); return [["Hoje", s(1)], ["7 dias", s(7)], ["30 dias", s(30)], ["3 meses", s(90)], ["Tudo", s(999)]]; }), erradas = [];
    check(await p.locator(".esc-per").count() === 1 && await p.locator("[data-esc-site]").count() === 4, t("clicar no totem abre o Site com o que falta responder"));
    for (const [n, v] of tot) { await p.getByRole("button", { name: n, exact: true }).click(); if (!(await vis()).includes("\n" + v + "\n")) erradas.push(n + " " + v); }
    check(!erradas.length, t("visitas somadas certo em todos os períodos" + (erradas.length ? ": " + erradas.join(", ") : ""))); await p.foto("pc_site");
    const tm0 = () => p.evaluate(() => document.querySelector(".esc").__cena.info().totem); let tm = await tm0(); for (let i = 0; i < 20 && !tm.foto; i++) { await p.waitForTimeout(300); tm = await tm0(); } check(tm.ve && tm.fotos > 1 && !!tm.foto, t("a vitrine do totem mostra a foto de uma peça" + (tm.foto ? "" : ": " + JSON.stringify(tm))));
    await p.locator("[data-esc-site]").first().click(); await p.waitForTimeout(500); check(await p.locator(".neo-site").count() === 1, t("clicar num pedido abre a área Site")); await p.reload(); await p.waitForFunction(() => document.querySelector(".esc") && document.querySelector(".esc").__cena); await p.waitForTimeout(2500);
    /* tarefa */
    await p.setor("tar"); const antes = (d.tasks || []).length;
    const cx = p.locator(".esc-corpo .tk-in").first();
    await cx.fill("Tarefa criada na sala 3D"); await cx.press("Enter"); await p.waitForTimeout(700);
    let dd = await p.dados(); check((dd.tasks || []).length === antes + 1, t("tarefa nova fica salva"));
    /* impressão */
    await p.setor("imp"); const b1 = p.getByRole("button", { name: "Comecei a imprimir" });
    if (await b1.count()) { await b1.first().click(); await p.waitForTimeout(900); check(await p.locator(".esc-corpo").getByText("Imprimindo agora").count() > 0, t("Comecei a imprimir muda a impressora")); await p.foto("pc_imprimindo"); }
    const b2 = p.getByRole("button", { name: /Registrar impressão/ }); if (await b2.count()) { await b2.first().click(); await p.waitForTimeout(700); check(await p.locator(".neo-ov, .neo-dlg").count() > 0, t("Registrar impressão abre a janela por cima da sala")); await p.foto("pc_janela"); await p.keyboard.press("Escape"); await p.waitForTimeout(500); }
    if (await p.locator(".neo-ov").count()) await p.locator(".neo-ov button[aria-label=Fechar], .neo-ov .x").first().click().catch(() => {});
    await p.waitForTimeout(400);
    /* parada = não gasta processador */
    await p.setor("geral");
    /* mouse: rodinha aproxima, botão direito gira, sem setas na tela */
    const inf = () => p.evaluate(() => document.querySelector(".esc").__cena.info()), v0 = await inf(); await p.mouse.move(560, 420); await p.mouse.wheel(0, -300); await p.waitForTimeout(500); const v1 = await inf();
    await p.mouse.down({ button: "right" }); await p.mouse.move(640, 400, { steps: 4 }); await p.mouse.up({ button: "right" }); await p.waitForTimeout(400); const v2 = await inf();
    await p.mouse.down(); await p.mouse.move(500, 360, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(400); const v3 = await inf();
    check(v1.vista.u < v0.vista.u * 0.8, t("rodinha do mouse aproxima")); check(Math.abs(v2.vista.az - v1.vista.az) > 10, t("botão direito gira a sala")); check(Math.hypot(v3.vista.x - v2.vista.x, v3.vista.z - v2.vista.z) > 0.3 && v3.sel.id === "geral", t("arrastar move a sala"));
    check(await p.locator(".esc-lado, .esc-nav > button").count() === 0, t("sem setas na tela"));
    await p.setor("geral"); await p.waitForTimeout(1500);
    const q = async () => (await p.evaluate(() => document.querySelector(".esc").__cena.info().quadros)); const q1 = await q(); await p.waitForTimeout(1500); const q2 = await q();
    console.log("  · quadros desenhados em 1,5 s com a sala parada: " + (q2 - q1));
    /* dia e noite, clássico e volta */
    await p.locator(".esc-dir footer button").first().click(); await p.waitForTimeout(900); check(await p.locator(".esc.claro").count() === 1, t("botão Dia clareia a sala")); await p.foto("pc_dia");
    await p.getByRole("button", { name: "Comando clássico" }).click(); await p.waitForTimeout(700);
    check(await p.locator(".esc").count() === 0 && await p.locator(".neo-cc").count() === 1 && await p.locator(".neo-kpis").count() === 1, t("Comando clássico continua disponível")); await p.foto("pc_classico");
    await p.reload(); await p.waitForTimeout(4500); check(await p.locator(".esc").count() === 0, t("a escolha do clássico fica guardada"));
    await p.getByRole("button", { name: "Abrir o escritório 3D" }).click(); await p.waitForTimeout(1800); check(await p.locator(".esc").count() === 1, t("volta para a sala 3D"));
    await p.locator("aside").getByText("Pedidos", { exact: true }).first().click(); await p.waitForTimeout(700); check(await p.locator(".esc").count() === 0 && (await p.evaluate(() => document.body.innerText)).length > 300, t("outras telas do menu abrem normalmente"));
    check(!p.erros.length, t("nenhum erro" + (p.erros[0] ? ": " + p.erros[0] : "")));
  };
  const cel = async () => {
    const p = await abrir({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce", deviceScaleFactor: 1 }), t = (m) => "celular: " + m;
    /* o Windows do André pede "reduzir movimento": a sala segue só a opção do Gestor, então aqui tudo tem de se mexer */
    const b0 = await p.evaluate(() => document.querySelector(".esc").__cena.info().bicos); let b1 = b0; for (let i = 0; i < 8 && Math.abs(b1[0] - b0[0]) < 0.02; i++) { await p.waitForTimeout(400); b1 = await p.evaluate(() => document.querySelector(".esc").__cena.info().bicos); }
    check(Math.abs(b1[0] - b0[0]) >= 0.02, t("impressora se mexe mesmo com o Windows em reduzir movimento"));
    await p.waitForSelector(".esc-balao", { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(600); check((await p.locator(".esc-balao").innerText().catch(() => "")).length > 25, t("o Fil abre o balão com um recado"));
    await p.foto("cel_geral");
    const fil = () => p.evaluate(() => document.querySelector(".esc").__cena.info()), f0 = await fil();
    /* adianta 40 s do passeio dele (sem placa de vídeo o relógio da sala anda devagar) */
    await p.evaluate(() => { const c = document.querySelector(".esc").__cena; for (let i = 0; i < 1000; i++) c.fil.anda(0.04); }); const f1 = await fil();
    check(Math.hypot(f1.fil.x - f0.fil.x, f1.fil.z - f0.fil.z) >= 0.3, t("o Fil anda pela sala"));
    const f1a = f1.totem.foto; let f2 = f1; for (let i = 0; i < 40 && f2.totem.foto === f1a; i++) { await p.waitForTimeout(500); f2 = await fil(); } check(f2.totem.foto !== f1a, t("a vitrine do totem troca de peça sozinha"));
    await p.setor("imp"); check(await p.locator(".esc-dir.v").count() === 1, t("tocar no setor sobe o painel")); await p.foto("cel_imp");
    await p.locator(".esc-x").click(); await p.waitForTimeout(500); check(await p.locator(".esc-dir.v").count() === 0, t("X fecha o painel"));
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t("a tela não anda para o lado"));
    const mb = await p.evaluate(() => { const a = document.querySelector(".esc").getBoundingClientRect().bottom, b = document.querySelector(".neo-mnav").getBoundingClientRect().top; return a - b; });
    check(mb >= 0 && mb < 10, t("sala encosta no menu de baixo (" + mb.toFixed(1) + " px)"));
    /* sem ninguém mexendo ele dorme e a sala para de gastar processador; ao mexer, acorda */
    await p.evaluate(() => document.querySelector(".esc").__cena.fil.dorme()); let a, b = await fil(), n = 0; do { a = b; await p.waitForTimeout(1500); b = await fil(); } while (b.quadros !== a.quadros && ++n < 16);
    check(b.quadros === a.quadros && b.fil.modo === "dorme", t("com o Fil dormindo a sala não redesenha")); await p.foto("cel_dorme");
    await p.evaluate(() => window.dispatchEvent(new Event("pointermove"))); await p.waitForTimeout(1500); check((await fil()).fil.modo !== "dorme", t("o Fil acorda quando mexem na tela"));
    check(!p.erros.length, t("nenhum erro" + (p.erros[0] ? ": " + p.erros[0] : "")));
  };
  const sem = async () => { const p = await abrir({ viewport: { width: 1366, height: 860 } }, true); check(await p.locator(".neo-cc").count() === 1 && await p.locator(".esc").count() === 0 && !p.erros.length, "sem 3D no aparelho: abre o Comando clássico sozinho"); };
  /* animação desligada nas telas grandes: sem placa de vídeo a câmera animada levaria minutos; o celular testa com movimento */
  for (const r of await Promise.allSettled([setores(), pc(), cel(), sem()])) if (r.status === "rejected") check(false, String(r.reason).slice(0, 400));
  await br.close(); srv.close();
  console.log(`\nResultado: ${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
