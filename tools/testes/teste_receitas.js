/* Teste da aba Receitas de impressão (v5.24), na VERSÃO DE TESTE (nunca mexe nos dados reais).
   Uso: node tools/build_teste.js /tmp/gestor-teste-build app/dist/index.html
        node tools/testes/teste_receitas.js /tmp/gestor-teste-build [arquivo.3mf salvo no Anycubic Slicer Next]
   Com CEL=1 roda na tela de celular. Prints vão para a pasta temporária (receitas_*.png). */
const fs=require("fs"),path=require("path"),http=require("http");
const {chromium}=require("playwright");
const dir=path.resolve(process.argv[2]||"/tmp/gestor-teste-build"),LIBS=process.env.LIBS_DIR||"";
const SEED=path.join(__dirname,"..","v5_pendente","demo_seed.js");
const abrir=async function(vp){
 const server=http.createServer((req,res)=>{const u=decodeURIComponent(req.url.split("?")[0]);const f=path.join(dir,u.endsWith("/")?u+"index.html":u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{"Content-Type":f.endsWith(".html")?"text/html":f.endsWith(".js")?"text/javascript":f.endsWith(".svg")?"image/svg+xml":f.endsWith(".webp")?"image/webp":"application/octet-stream"});fs.createReadStream(f).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch();const ctx=await browser.newContext({viewport:vp||{width:1440,height:900},deviceScaleFactor:2,serviceWorkers:"block"});
 const page=await ctx.newPage();page.on("pageerror",e=>console.log("ERR",e.message));
 await page.route("**/*",route=>{const u=route.request().url();const lib=rel=>route.fulfill({contentType:"text/javascript",body:fs.readFileSync(path.join(LIBS,rel))});
  if(LIBS&&u.includes("react-dom"))return lib("react-dom/umd/react-dom.production.min.js");if(LIBS&&u.includes("/react/"))return lib("react/umd/react.production.min.js");if(LIBS&&u.includes("supabase-js"))return lib("@supabase/supabase-js/dist/umd/supabase.js");
  if(!u.startsWith(base)&&!u.includes("cdnjs")&&!u.includes("jsdelivr")&&!u.includes("fonts.g"))return route.abort();return route.continue();});
 await page.goto(base+"index.html");await page.waitForTimeout(2500);
 await page.evaluate(([src,k])=>{(0,eval)(src);localStorage.setItem(k,JSON.stringify(window.__buildDemoData()));},[fs.readFileSync(SEED,"utf8"),"teste-gestor3d-data-v1"]);
 await page.reload();await page.waitForTimeout(4500);
 const menu=async l=>{await page.locator("aside").getByText(l,{exact:true}).first().click();await page.waitForTimeout(800);};
 return {page,browser,server,menu};
};

(async()=>{const vp=process.env.CEL?{width:400,height:860}:{width:1440,height:900};
const {page,browser,server,menu}=await abrir(vp);
const errs=[];page.on("pageerror",e=>errs.push(e.message));
let ok=0,fail=0;const ck=(c,m)=>{if(c){ok++;console.log("  ✓ "+m)}else{fail++;console.log("  ✗ "+m)}};
const shot=async n=>{await page.mouse.move(5,890);await page.waitForTimeout(500);await page.screenshot({path:path.join(require("os").tmpdir(),"receitas_"+n+".png")});};
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("teste-gestor3d-data-v1")));
if(!process.env.CEL){await menu("Receitas de impressão");}
else{await page.locator('[data-mtab="mais"]').click();await page.waitForTimeout(400);await page.locator('[data-mtab="rec"]').last().click();await page.waitForTimeout(800);}
await page.waitForTimeout(800);
let d=await stored();
ck(d.recipes&&d.recipes.length===6,"6 receitas prontas: "+(d.recipes||[]).length);
ck(d.settings.recipesSeeded===true,"marcou que já colocou as prontas");
await shot(process.env.CEL?"cel1":"1");
await page.locator('[data-rc="rc-suporte"]').click();await page.waitForTimeout(1300);
const t=await page.evaluate(()=>document.querySelector("[data-modal]").innerText);
ck(t.includes("Distância Z superior")&&t.includes("0,16 mm")&&t.includes("0,24 mm"),"janela mostra Distância Z 0,16 → 0,24");
ck(/aba suporte/i.test(t),"agrupa por aba do fatiador");
await page.locator("[data-modal] .rc-row").nth(0).click();await page.locator("[data-modal] .rc-row").nth(1).click();
ck((await page.locator("[data-modal] .rc-row.done").count())===2,"marcar itens");
await shot(process.env.CEL?"cel2":"2");
await page.locator("[data-modal] .rc-seg button",{hasText:"Kobra 4 Combo"}).click();await page.waitForTimeout(300);
ck((await page.locator("[data-modal] .rc-warn").count())===1,"Kobra 4 Combo sem valores avisa");
await page.getByRole("button",{name:"Usei hoje ✓"}).click();await page.waitForTimeout(600);
d=await stored();ck(d.recipes.find(r=>r.id==="rc-suporte").uses===1,"Usei hoje conta 1");
await page.locator("[data-modal] .neo-mx").click();await page.waitForTimeout(500);
if(process.env.CEL){ck(errs.length===0,"sem erros "+errs.join("|"));await browser.close();server.close();console.log(ok,"ok",fail,"falhas");return;}
// nova do zero
await page.getByRole("button",{name:/Nova receita/}).first().click();await page.waitForTimeout(1300);
await page.locator("[data-modal] input").first().fill("Teste carimbo");
await page.locator(".rc-q").fill("alisamento");await page.waitForTimeout(300);
const n=await page.locator(".rc-dit").count();ck(n>0,"busca acha ajustes de alisamento: "+n);
await page.locator(".rc-q").fill("dist");await page.waitForTimeout(300);
await shot("3");
await page.locator(".rc-dit").first().click();await page.waitForTimeout(300);
ck((await page.locator("[data-modal] .rc-row.ed").count())===1,"ajuste entrou na lista");
await page.locator("[data-modal] .rc-row.ed input").first().fill("0,3");
await page.getByRole("button",{name:"Salvar receita"}).click();await page.waitForTimeout(1200);
d=await stored();const nr=d.recipes.find(r=>r.name==="Teste carimbo");
ck(nr&&nr.items.length===1&&nr.items[0].v==="0.3","salvou com o valor 0.3: "+JSON.stringify(nr&&nr.items));
await page.locator("[data-modal] .neo-mx").click();await page.waitForTimeout(500);
// 3mf
await page.getByRole("button",{name:/Nova receita/}).first().click();await page.waitForTimeout(1200);
await page.locator(".rc-way",{hasText:"Ler de um arquivo"}).click();await page.waitForTimeout(300);
const F3=process.argv[3];if(!F3){console.log("  (sem .3mf: pulei a leitura de arquivo)");console.log(ok,"ok",fail,"falhas");await browser.close();server.close();return;}
await page.locator('input[type=file][accept=".3mf"]').setInputFiles(F3);
await page.waitForTimeout(12000);
const t2=await page.evaluate(()=>document.querySelector("[data-modal]").innerText);
ck(/Encontrei \d+ ajuste/.test(t2),"leu o .3mf: "+(t2.match(/Encontrei[^\n]*/)||[""])[0]);
ck(t2.includes("Kobra X")&&t2.includes("0,16 mm High Quality"),"reconheceu impressora e perfil");
await shot("4");
await page.getByRole("button",{name:/Continuar com/}).click();await page.waitForTimeout(500);
await page.locator("[data-modal] input").first().fill("Mini barril logo");
await shot("5");
await page.getByRole("button",{name:"Salvar receita"}).click();await page.waitForTimeout(1200);
d=await stored();const mr=d.recipes.find(r=>r.name==="Mini barril logo");
ck(mr&&mr.items.length>=4,"salvou receita do .3mf com "+(mr&&mr.items.length)+" ajustes: "+(mr&&mr.items.map(x=>x.k+"="+x.v).join(", ")));
ck(d.settings.slicerLearned&&d.settings.slicerLearned["Kobra X"]&&Object.keys(d.settings.slicerLearned["Kobra X"].vals).length>300,"aprendeu valores de fábrica da Kobra X");
await shot("6");
await page.locator("[data-modal] .neo-mx").click();await page.waitForTimeout(500);
await page.reload();await page.waitForTimeout(4000);await menu("Receitas de impressão");
ck((await page.locator(".rc[data-rc]").count())===8,"depois de recarregar: 8 receitas");
await page.locator(".neo-fchip",{hasText:"Favoritas"}).click();await page.waitForTimeout(300);
ck((await page.locator(".rc[data-rc]").count())===3,"filtro favoritas: 3");
ck(errs.length===0,"sem erros "+errs.join("|"));
console.log(ok,"ok",fail,"falhas");
await browser.close();server.close();})();
