/* Teste do robô de preços (nuvem/functions/precos/lib.js), sem internet. Uso: node tools/testes/teste_precos_robo.mjs */
import { lojaDe, mlRef, linksDaLoja, precoML, novaLinha } from "../../nuvem/functions/precos/lib.js";
let ok=0,bad=0;const ck=(c,m)=>{if(c){ok++;console.log("  ✓ "+m)}else{bad++;console.log("  ✗ "+m)}};
ck(JSON.stringify(mlRef("https://produto.mercadolivre.com.br/MLB-3456789012-filamento-pla-1kg-_JM"))===JSON.stringify({tipo:"item",id:"MLB3456789012"}),"link de anúncio");
ck(JSON.stringify(mlRef("https://www.mercadolivre.com.br/filamento-pla/p/MLB19876543"))===JSON.stringify({tipo:"produto",id:"MLB19876543"}),"link de catálogo");
ck(JSON.stringify(mlRef("https://www.mercadolivre.com.br/filamento/p/MLB19876543#reco_item_pos=1&wid=MLB5550001112&sid=x"))===JSON.stringify({tipo:"item",id:"MLB5550001112"}),"catálogo com wid = anúncio");
ck(mlRef("https://mercadolivre.com/sec/2abcD")===null,"link curto precisa abrir");
ck(lojaDe("https://shopee.com.br/x")==="shopee"&&lojaDe("https://meli.la/abc")==="ml","loja pelo link");
const d={filaments:[{buyLinks:[{url:"https://produto.mercadolivre.com.br/MLB-1234567-x"},{url:"https://shopee.com.br/a"},{url:"https://kabum.com.br/a"}]}],materials:[{buyLinks:[{url:"https://produto.mercadolivre.com.br/MLB-1234567-x"}]}]};
ck(linksDaLoja(d).length===2,"junta links sem repetir e ignora lojas sem leitura");
const api={"/items/MLB1/sale_price?context=channel_marketplace":{amount:79.9},"/items/MLB1?attributes=title,status":{title:"PLA",status:"active"},"/products/MLB9":{name:"Fil",buy_box_winner:{price:81.5}},"/items/MLB2?attributes=price,title,status":{price:50,title:"X",status:"paused"}};
const get=async p=>{if(api[p])return api[p];throw new Error("404")};
ck((await precoML(get,{tipo:"item",id:"MLB1"})).price===79.9,"preço com promoção (sale_price)");
ck((await precoML(get,{tipo:"produto",id:"MLB9"})).price===81.5,"preço do catálogo (buy box)");
const p2=await precoML(get,{tipo:"item",id:"MLB2"});ck(p2.price===50&&p2.ativo===false,"anúncio pausado: preço do anúncio + marcado");
const a={price:85.9,checked_at:"2026-12-15T10:00:00Z",prev_price:null,prev_at:null,titulo:"PLA"};
const n=novaLinha(a,"s","u","ml",{id:"MLB1"},{ok:true,price:79.9,titulo:"PLA",ativo:true},"2026-12-18T10:00:00Z");
ck(n.price===79.9&&n.prev_price===85.9&&n.prev_at==="2026-12-15T10:00:00Z","guarda o preço anterior quando muda");
const n2=novaLinha(n,"s","u","ml",{id:"MLB1"},{ok:true,price:79.9,ativo:true},"2026-12-19T10:00:00Z");
ck(n2.prev_price===85.9&&n2.prev_at==="2026-12-15T10:00:00Z","mesmo preço: mantém a comparação com o anterior");
const n3=novaLinha(n2,"s","u","ml",{id:"MLB1"},{ok:false,erro:"x"},"2026-12-20T10:00:00Z");
ck(n3.price===79.9&&n3.ok===false,"falha na leitura: mantém o último preço e avisa");
console.log(`\n${ok} passaram, ${bad} falharam`);
/* v5.31 Shopee */
{
  const { shopeeRef, precoShopee, shopeeCorpo, shopeeCabecalho, lojaDe: lj } = await import("../../nuvem/functions/precos/lib.js");
  let ok2 = 0, bad2 = 0; const c2 = (c, m) => { if (c) { ok2++; console.log("  ✓ " + m); } else { bad2++; console.log("  ✗ " + m); } };
  const a = shopeeRef("https://shopee.com.br/Filamento-PLA-Preto-1kg-1.75mm-i.123456789.987654321?sp_atk=x");
  c2(a && a.shopId === "123456789" && a.itemId === "987654321", "link normal da Shopee (-i.LOJA.ITEM)");
  const b = shopeeRef("https://shopee.com.br/product/111222333/444555666");
  c2(b && b.shopId === "111222333" && b.itemId === "444555666", "link /product/LOJA/ITEM");
  c2(shopeeRef("https://s.shopee.com.br/abcXYZ") === null, "link curto precisa ser aberto antes");
  c2(lj("https://s.shopee.com.br/abcXYZ") === "shopee", "link curto é reconhecido como Shopee");
  c2(/productOfferV2\(shopId: 123456789, itemId: 987654321/.test(shopeeCorpo(a)), "consulta pede o produto certo");
  c2(shopeeCabecalho("18000", 1700000000, "abc") === "SHA256 Credential=18000, Timestamp=1700000000, Signature=abc", "cabeçalho assinado no formato da Shopee");
  const r1 = await precoShopee(async () => ({ data: { productOfferV2: { nodes: [{ productName: "PLA Preto", price: "89.90", priceMin: "84.90", priceMax: "99.90" }] } } }), a);
  c2(r1.price === 84.9 && r1.titulo === "PLA Preto", "usa o menor preço (variação mais barata)");
  let e1 = ""; try { await precoShopee(async () => ({ data: { productOfferV2: { nodes: [] } } }), a); } catch (e) { e1 = e.message; }
  c2(/não achou/.test(e1), "produto fora do programa vira aviso");
  console.log(`Shopee: ${ok2} passaram, ${bad2} falharam`); if (bad2) process.exitCode = 1;
}
