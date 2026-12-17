/* Teste da leitura de G-code no Projeto (v5.25), na VERSÃO DE TESTE (nunca mexe nos dados reais).
   Uso: node tools/build_teste.js /tmp/gestor-teste-build app/dist/index.html
        node tools/testes/teste_gcode.js /tmp/gestor-teste-build <multicor.gcode> <parte_m82.gcode> [pasta-prints]
   multicor.gcode: 2 entradas (preto 46 g de peça, branco 6 g + 1,1 g de descarte), 3h12m40s.
   parte_m82.gcode: modo absoluto (M82/G92), entrada 1 = 10 g, entrada 3 = 4 g, 1h30, "Kobra 4". */
const fs=require("fs"),path=require("path"),http=require("http");
const {chromium}=require("playwright");
const dir=path.resolve(process.argv[2]||"/tmp/gestor-teste-build"),LIBS=process.env.LIBS_DIR||"";
const G1=process.argv[3],G2=process.argv[4],OUT=process.argv[5]||require("os").tmpdir();
const SEED=path.join(__dirname,"..","v5_pendente","demo_seed.js");
(async()=>{
 const server=http.createServer((req,res)=>{const u=decodeURIComponent(req.url.split("?")[0]);const f=path.join(dir,u.endsWith("/")?u+"index.html":u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{"Content-Type":f.endsWith(".html")?"text/html":f.endsWith(".js")?"text/javascript":f.endsWith(".svg")?"image/svg+xml":f.endsWith(".webp")?"image/webp":"application/octet-stream"});fs.createReadStream(f).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch();const cel=!!process.env.CEL;
 const ctx=await browser.newContext({viewport:cel?{width:400,height:860}:{width:1440,height:1000},deviceScaleFactor:2,serviceWorkers:"block"});
 const page=await ctx.newPage();const errs=[];page.on("pageerror",e=>errs.push(e.message));
 await page.route("**/*",route=>{const u=route.request().url();const lib=rel=>route.fulfill({contentType:"text/javascript",body:fs.readFileSync(path.join(LIBS,rel))});
  if(LIBS&&u.includes("react-dom"))return lib("react-dom/umd/react-dom.production.min.js");if(LIBS&&(u.includes("/react/")||u.includes("react@")))return lib("react/umd/react.production.min.js");if(LIBS&&u.includes("supabase-js"))return lib("@supabase/supabase-js/dist/umd/supabase.js");
  if(!u.startsWith(base)&&!u.includes("cdnjs")&&!u.includes("jsdelivr")&&!u.includes("fonts.g"))return route.abort();return route.continue();});
 await page.goto(base+"index.html");await page.waitForTimeout(2500);
 await page.evaluate(([src,k])=>{(0,eval)(src);localStorage.setItem(k,JSON.stringify(window.__buildDemoData()));},[fs.readFileSync(SEED,"utf8"),"teste-gestor3d-data-v1"]);
 await page.reload();await page.waitForTimeout(4500);
 let ok=0,fail=0;const ck=(c,m)=>{if(c){ok++;console.log("  ✓ "+m)}else{fail++;console.log("  ✗ "+m)}};
 const shot=async n=>{await page.waitForTimeout(400);await page.screenshot({path:path.join(OUT,"gcode_"+(cel?"cel_":"")+n+".png")});};
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("teste-gestor3d-data-v1")));
 const top=()=>page.evaluate(()=>[...document.querySelectorAll("[data-modal]")].pop().innerText);
 const abrirEditar=async()=>{
  if(cel){await page.locator('[data-mtab="mais"]').click();await page.waitForTimeout(400);await page.locator('[data-mtab="proj"]').last().click();}
  else await page.locator("aside").getByText("Projetos",{exact:true}).first().click();
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(b=>/editar/i.test(b.title||b.textContent||""));b&&b.click();});
  await page.waitForTimeout(1200);
 };
 await abrirEditar();
 const nome=await page.locator("[data-modal] input").first().inputValue();
 ck(await page.locator(".gc-btn").count()===1,"botão Ler G-code no projeto ("+nome+")");
 await page.locator(".gc-btn").click();await page.waitForTimeout(800);
 await shot("1_vazia");
 await page.locator('input[type=file][accept^=".gcode"]').setInputFiles(G1);await page.waitForTimeout(2000);
 let t=await top();
 ck(/53,1 g/.test(t),"filamento da mesa 53,1 g");
 ck(/PLA Preto/.test(await page.locator(".gc-r").nth(0).locator("select").evaluate(s=>s.selectedOptions[0].text)),"entrada 1 (preta) ligada ao PLA Preto");
 ck(/PLA Branco/.test(await page.locator(".gc-r").nth(1).locator("select").evaluate(s=>s.selectedOptions[0].text)),"entrada 2 (branca) ligada ao PLA Branco");
 ck(/fatiador mostrava entrada 1 = 0 g/.test(t),"avisa que a tabela do fatiador errou");
 await page.locator(".gc-pecas input").fill("2");await page.waitForTimeout(300);
 t=await top();ck(/26,55 g/.test(t)||/26,6 g/.test(t),"2 peças: total por peça 26,55 g");
 await page.locator(".gc-chk input").uncheck();await page.waitForTimeout(200);
 t=await top();ck(/26 g/.test(t),"sem descarte: 26 g por peça");
 await page.locator(".gc-chk input").check();
 await shot("2_lida");
 await page.getByRole("button",{name:"Usar no projeto"}).click();await page.waitForTimeout(1200);
 t=await top();ck(/Calculadora/.test(t),"abriu a calculadora preenchida");
 await shot("3_calculadora");
 await page.locator("[data-modal]").last().locator(".neo-mx").click();await page.waitForTimeout(500);
 await page.getByRole("button",{name:"Salvar projeto"}).click();await page.waitForTimeout(1200);
 let d=await stored();let p=d.projects.find(x=>x.name===nome);
 ck(p&&p.filamentId==="f1"&&Math.abs(+p.grams-23)<0.01,"projeto salvo: PLA Preto 23 g/pç ("+(p&&p.grams)+")");
 ck(p&&p.moreFils&&p.moreFils.length===1&&p.moreFils[0].filamentId==="f2"&&Math.abs(+p.moreFils[0].grams-3.55)<0.01,"PLA Branco 3,55 g/pç");
 ck(p&&Math.abs(p.hours-(3+12/60+40/3600)/2)<0.001,"tempo por peça 1h36 ("+(p&&p.hours)+")");
 // em partes
 await abrirEditar();
 await page.getByText("Em partes (cada parte na sua impressora)").click();await page.waitForTimeout(500);
 await page.getByRole("button",{name:/Adicionar parte/}).click();await page.waitForTimeout(400);
 ck(await page.locator(".gc-btn-sm").count()===2,"botão de G-code em cada parte (2)");
 await page.locator(".gc-btn-sm").nth(1).click();await page.waitForTimeout(800);
 await page.locator('input[type=file][accept^=".gcode"]').setInputFiles(G2);await page.waitForTimeout(1500);
 t=await top();
 ck(/Ler G-code — Parte 2/.test(t),"janela com o nome da parte");
 ck(/14 g/.test(t),"modo absoluto (M82/G92): 14 g na mesa");
 ck(await page.locator(".gc-pr select").evaluate(s=>s.selectedOptions[0].text)==="Kobra 4","reconheceu a impressora Kobra 4");
 await shot("4_parte");
 await page.getByRole("button",{name:"Usar nesta parte"}).click();await page.waitForTimeout(800);
 await shot("5_partes");
 await page.getByRole("button",{name:"Salvar projeto"}).click();await page.waitForTimeout(1200);
 d=await stored();p=d.projects.find(x=>x.name===nome);
 const pt=p&&p.parts&&p.parts[1];
 ck(pt&&pt.fils.length===2&&pt.fils[0].filamentId==="f3"&&Math.abs(+pt.fils[0].grams-10)<0.01&&pt.fils[1].filamentId==="f6"&&Math.abs(+pt.fils[1].grams-4)<0.01,"parte 2: Laranja 10 g + Verde 4 g ("+JSON.stringify(pt&&pt.fils)+")");
 ck(pt&&pt.printerId==="pr2"&&Math.abs(pt.hours-1.5)<0.001,"parte 2: Kobra 4, 1h30");
 ck(p&&p.printMode==="partes","projeto continua em partes");
 // calculadora solta (botão Calculadora da tela Projetos)
 await page.locator("[data-modal] .neo-mx").first().click().catch(()=>{});await page.waitForTimeout(500);
 if(!cel){
  await page.getByRole("button",{name:"Calculadora"}).first().click();await page.waitForTimeout(900);
  ck(await page.locator(".gc-calc .gc-btn").count()===1,"calculadora solta tem o botão Ler G-code");
  await page.locator(".gc-calc .gc-btn").click();await page.waitForTimeout(800);
  await page.locator('input[type=file][accept^=".gcode"]').setInputFiles(G1);await page.waitForTimeout(1500);
  await page.locator(".gc-pecas input").fill("2");await page.waitForTimeout(200);
  await page.getByRole("button",{name:"Usar na calculadora"}).click();await page.waitForTimeout(800);
  const v=await page.evaluate(()=>{const m=[...document.querySelectorAll("[data-modal]")].pop();return [...m.querySelectorAll("input")].map(i=>i.value);});
  ck(v[0]==="2","calculadora: 2 peças ("+v[0]+")");
  ck(v.includes("3")&&v.includes("13"),"calculadora: tempo 3h13 da mesa");
  ck(v.includes("46")&&v.includes("7.1"),"calculadora: 46 g + 7,1 g da mesa ("+v.join(",")+")");
  await shot("6_calculadora_solta");
 }
 // impressão avulsa (v5.27): peça única e em partes
 if(!cel){
  await page.keyboard.press("Escape").catch(()=>{});await page.evaluate(()=>{[...document.querySelectorAll("[data-modal] .neo-mx")].reverse().forEach(b=>b.click());});await page.waitForTimeout(500);
  await page.locator("aside").getByText("Pedidos",{exact:true}).first().click();await page.waitForTimeout(1000);
  await page.getByRole("button",{name:"Impressão avulsa"}).first().click();await page.waitForTimeout(900);
  ck(await page.locator(".gc-calc .gc-btn").count()===1,"impressão avulsa tem o botão Ler G-code (peça única)");
  await shot("7_avulsa_botao");
  await page.locator(".gc-calc .gc-btn").click();await page.waitForTimeout(800);
  await page.locator('input[type=file][accept^=".gcode"]').setInputFiles(G1);await page.waitForTimeout(1500);
  await page.locator(".gc-pecas input").fill("2");await page.waitForTimeout(200);
  await shot("8_avulsa_janela");
  await page.getByRole("button",{name:"Usar na impressão avulsa"}).click();await page.waitForTimeout(800);
  let v=await page.evaluate(()=>{const m=[...document.querySelectorAll("[data-modal]")].pop();return {v:[...m.querySelectorAll("input")].map(i=>i.value),t:m.innerText};});
  ck(v.v.includes("23")&&v.v.includes("3.55"),"avulsa: 23 g + 3,55 g por peça ("+v.v.join(",")+")");
  ck(/(26,55|26,6|27)\s*g por peça/i.test(v.t),"avulsa: total ~26,55 g por peça");
  ck(v.v.includes("1")&&v.v.includes("36"),"avulsa: tempo 1h36 por peça");
  await shot("9_avulsa_preenchida");
  await page.getByText("Em partes (cada parte na sua impressora)").click();await page.waitForTimeout(500);
  ck(await page.locator(".gc-btn-sm").count()===1,"avulsa em partes: botão na parte");
  await page.locator(".gc-btn-sm").first().click();await page.waitForTimeout(800);
  await page.locator('input[type=file][accept^=".gcode"]').setInputFiles(G2);await page.waitForTimeout(1500);
  await page.getByRole("button",{name:"Usar nesta parte"}).click();await page.waitForTimeout(800);
  v=await page.evaluate(()=>{const m=[...document.querySelectorAll("[data-modal]")].pop();return {v:[...m.querySelectorAll("input")].map(i=>i.value),t:m.innerText};});
  ck(v.v.includes("10")&&v.v.includes("4")&&v.v.includes("30"),"avulsa parte: 10 g + 4 g, 1h30 ("+v.v.join(",")+")");
  ck(/Kobra 4/.test(v.t),"avulsa parte: impressora Kobra 4");
  await shot("10_avulsa_partes");
 }
 ck(errs.length===0,"sem erros na página "+errs.join(" | "));
 console.log(ok+" passaram, "+fail+" falharam");await browser.close();server.close();process.exit(fail?1:0);
})();
