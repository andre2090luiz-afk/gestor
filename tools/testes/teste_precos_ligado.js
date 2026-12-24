const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
/* Teste dos preços automáticos (v5.30-5.32) — só vale com PRECOS_AUTO = true em app/src/base/precos.js (desligado desde a v5.38). */
/* Teste dos preços automáticos do "Onde comprar" (v5.30) com Supabase e robô FALSOS.
   Uso: node tools/testes/teste_precos.js app/dist/index.html [pasta-dos-prints]   (CEL=1 = celular)
   Precisa de LIBS_DIR (node_modules com react, react-dom). */
const RN = process.env.LIBS_DIR || 'node_modules', HTML = fs.readFileSync(process.argv[2] || 'app/dist/index.html', 'utf8');
const OUT = process.argv[3] || null, CEL = !!process.env.CEL;
const FAKE = path.join(__dirname, 'supabase_falso.js'), SEED = path.join(__dirname, '..', 'v5_pendente', 'demo_seed.js');
let ok = 0, bad = 0; const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ ' + m); } };
const ML = 'https://www.mercadolivre.com.br/filamento-pla-preto-1kg/p/MLB12345678';
const SH = 'https://shopee.com.br/filamento-pla-preto-i.123.456';
const ontem = new Date(Date.now() - 86400000).toISOString(), hoje = new Date().toISOString();
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(CEL ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }
    : { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.route('**/*', r => { const u = r.request().url();
    if (u.startsWith('http://app.local/')) return r.fulfill({ contentType: 'text/html', body: HTML });
    if (u.includes('react-dom')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/react-dom/umd/react-dom.production.min.js') });
    if (u.includes('/react/')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/react/umd/react.production.min.js') });
    if (u.includes('supabase-js')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(FAKE) });
    return r.abort(); });
  await p.goto('http://app.local/'); await p.waitForTimeout(1500);
  const seed = fs.readFileSync(SEED, 'utf8');
  /* 1 filamento acabando, com um link do Mercado Livre (caro na lista) e um da Shopee */
  await p.evaluate(([src, ML, SH]) => { (0, eval)(src); const d = window.__buildDemoData();
    d.filaments.forEach((f, i) => { f.stockG = i === 0 ? 100 : 900; });
    d.materials = (d.materials || []).map((m) => ({ ...m, stock: Math.max(+m.stock || 0, (+m.minStock || 0) + 5) }));
    d.filaments[0].buyLinks = [{ url: ML, price: 120, grams: 1000, date: '2026-12-01' }, { url: SH, price: 95, grams: 1000, date: '2026-12-01' }];
    localStorage.clear(); localStorage.setItem('__fake_role', 'admin');
    localStorage.setItem('gestor3d-data-v1', JSON.stringify(d)); localStorage.setItem('__fake_store', JSON.stringify({ data: d, updated_at: new Date().toISOString() })); }, [seed, ML, SH]);
  const abrir = async () => {
    /* o Assistente mostra um aviso por vez: passa com › até achar o do filamento acabando */
    for (let i = 0; i < 15; i++) {
      const achou = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Onde comprar/.test(x.textContent) && x.offsetParent); if (b) { window.__avisoTxt = b.closest('section, div').parentElement.innerText; b.click(); return true; } return false; });
      if (achou) break;
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '›' && x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(150);
    }
    await p.waitForTimeout(700); return p.locator('.buy-h').first().count();
  };
  /* A) robô não instalado: janela igual à de antes */
  await p.reload(); await p.waitForTimeout(3500);
  check(await abrir(), 'abre o Onde comprar pelo aviso do Assistente');
  check(await p.locator('.buy-auto').count() === 0, 'sem robô: nenhuma faixa nova, tudo como antes');
  check(/preço visto em/.test(await p.locator('.buy-m').last().innerText()), 'sem robô: continua "preço visto em"');
  /* B) robô instalado mas Mercado Livre não ligado */
  await p.evaluate(() => localStorage.setItem('__fake_precos', JSON.stringify({ st: { ml: false, client_id: '123' }, rows: [] })));
  await p.reload(); await p.waitForTimeout(3500); await abrir();
  check(await p.getByText('Ligar o Mercado Livre').count() === 1, 'administrador vê "Ligar o Mercado Livre"');
  if (OUT) await p.screenshot({ path: OUT + '/precos_1_ligar' + (CEL ? '_cel' : '') + '.png' });
  /* C) volta do login do Mercado Livre (?code=...&state=gestor-precos-ml) */
  await p.evaluate(([ML, ontem, hoje]) => localStorage.setItem('__fake_precos', JSON.stringify({ st: { ml: false, client_id: '123' },
    rows: [{ url: ML, loja: 'ml', titulo: 'Filamento PLA Preto 1kg', price: 89.9, prev_price: 99.9, prev_at: ontem, checked_at: hoje, ok: true }],
    depois: [{ url: ML, loja: 'ml', titulo: 'Filamento PLA Preto 1kg', price: 84.5, prev_price: 89.9, prev_at: hoje, checked_at: hoje, ok: true }] })), [ML, ontem, hoje]);
  await p.goto('http://app.local/?code=TG-abc&state=gestor-precos-ml'); await p.waitForTimeout(3500);
  const inv = await p.evaluate(() => window.__fakeInvoke || []);
  check(inv.some((x) => x.body.acao === 'ligar_ml' && x.body.code === 'TG-abc' && x.body.redirect_uri === 'http://app.local/'), 'na volta do login manda o código ao robô');
  check(await p.evaluate(() => location.search === ''), 'limpa o código do endereço');
  /* D) ligado: faixa, preço lido, ▼, Shopee manual, ordem pelo preço automático */
  await abrir();
  const asst = await p.evaluate(() => window.__avisoTxt || '');
  check(/Baixou R\$\s?10,00 no Mercado Livre/.test(asst), 'Assistente avisa que o preço baixou');
  const dlg = p.locator('.buy-m').last(); const t = await dlg.innerText();
  check(/Preço automático ligado/.test(t) && /última conferência: hoje/.test(t), 'faixa "Preço automático ligado" com a última conferência');
  check(/✓ atualizado hoje/.test(t), 'link do Mercado Livre mostra "atualizado hoje"');
  check(/▼ R\$\s?10,00 desde/.test(t), 'mostra ▼ quanto baixou desde a última vez');
  check(/✋ preço manual/.test(t), 'Shopee fica como "preço manual"');
  check(/89,90/.test(t) && !/120,00/.test(t), 'usa o preço lido (89,90) no lugar do salvo (120,00)');
  const ordem = await dlg.locator('.buy-price').allInnerTexts();
  check(ordem.length >= 2 && /89,90/.test(ordem[0]), 'Mercado Livre sobe para o 1º lugar (mais barato agora)');
  if (OUT) await p.screenshot({ path: OUT + '/precos_2_ligado' + (CEL ? '_cel' : '') + '.png' });
  await p.getByText('Conferir agora').click(); await p.waitForTimeout(1200);
  check(/84,50/.test(await dlg.innerText()), '"Conferir agora" busca de novo e mostra o preço novo');
  /* E) v5.31: Shopee ligada também (chave nos Secrets) */
  await p.evaluate(([ML, SH, ontem, hoje]) => localStorage.setItem('__fake_precos', JSON.stringify({ st: { ml: true, shopee: true, client_id: '123' },
    rows: [{ url: ML, loja: 'ml', titulo: 'PLA Preto', price: 89.9, prev_price: 99.9, prev_at: ontem, checked_at: hoje, ok: true },
           { url: SH, loja: 'shopee', titulo: 'PLA Preto Shopee', price: 79.9, prev_price: 95, prev_at: ontem, checked_at: hoje, ok: true }] })), [ML, SH, ontem, hoje]);
  await p.reload(); await p.waitForTimeout(3500); await abrir();
  const t2 = await dlg.innerText();
  check(/Os links do Mercado Livre e da Shopee são conferidos/.test(t2), 'faixa fala das duas lojas');
  check(!/preço manual/.test(t2) && (t2.match(/✓ atualizado/g) || []).length === 2, 'Shopee também mostra "atualizado"');
  const ordem2 = await dlg.locator('.buy-price').allInnerTexts();
  check(/79,90/.test(ordem2[0]), 'Shopee sobe para o 1º lugar quando fica mais barata');
  check(/Baixou R\$\s?15,10 na Shopee/.test(await p.evaluate(() => window.__avisoTxt || '')), 'Assistente avisa que baixou na Shopee');
  if (OUT) await p.screenshot({ path: OUT + '/precos_3_shopee' + (CEL ? '_cel' : '') + '.png' });
  /* F) só a Shopee ligada (Mercado Livre ainda em aprovação): botão para ligar o ML continua */
  await p.evaluate(([ML, SH, hoje]) => localStorage.setItem('__fake_precos', JSON.stringify({ st: { ml: false, shopee: true, client_id: '123' },
    rows: [{ url: SH, loja: 'shopee', titulo: 'PLA Preto Shopee', price: 79.9, prev_price: null, prev_at: null, checked_at: hoje, ok: true }] })), [ML, SH, hoje]);
  await p.reload(); await p.waitForTimeout(3500); await abrir();
  const t3 = await dlg.innerText();
  check(/Os links da Shopee são conferidos/.test(t3) && /Ligar o Mercado Livre/.test(t3), 'só Shopee: faixa ligada + botão para ligar o Mercado Livre');
  check(/✋ preço manual/.test(t3) && /120,00/.test(t3), 'Mercado Livre sem ligar fica no preço manual');
  check(await dlg.getByText('Pesquisar no TikTok Shop').count() === 1, 'botão "Pesquisar no TikTok Shop" ao lado do Google Shopping');
  await p.evaluate(() => { window.open = (u) => { window.__aberto = u; return null; }; });
  await dlg.getByText('Pesquisar no TikTok Shop').click();
  check(/^https:\/\/www\.tiktok\.com\/search\?q=.*PLA/i.test(await p.evaluate(() => window.__aberto || '')), 'abre a busca do TikTok com o nome do filamento');
  check(errs.length === 0, 'nenhum erro' + (errs.length ? ': ' + errs[0] : ''));
  await b.close();
  console.log(`\nResultado: ${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
