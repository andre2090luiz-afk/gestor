const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
/* v5.38: confere que o preço automático está DESLIGADO e o Onde comprar ficou como antes. */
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
  /* v5.38: preço automático DESLIGADO. Mesmo com o robô instalado e o ML ligado, a janela fica como antes. */
  await p.evaluate(([ML, ontem, hoje]) => localStorage.setItem('__fake_precos', JSON.stringify({ st: { ml: true, shopee: true, client_id: '123' },
    rows: [{ url: ML, loja: 'ml', price: 89.9, prev_price: 99.9, prev_at: ontem, checked_at: hoje, ok: false, erro: 'At least one policy returned UNAUTHORIZED.' }] })), [ML, ontem, hoje]);
  await p.reload(); await p.waitForTimeout(3500);
  check(await abrir(), 'abre o Onde comprar pelo aviso do Assistente');
  const dlg = p.locator('.buy-m').last(); const t = await dlg.innerText();
  check(await p.locator('.buy-auto').count() === 0, 'sem a faixa de preço automático');
  check(!/UNAUTHORIZED|atualizado|preço manual/.test(t), 'sem avisos de erro nem "atualizado"');
  check(/preço visto em/.test(t) && /120,00/.test(t) && /95,00/.test(t), 'mostra os preços salvos à mão (120,00 e 95,00)');
  const ordem = await dlg.locator('.buy-price').allInnerTexts();
  check(/95,00/.test(ordem[0]), 'mais barato pelo preço salvo fica em cima');
  check(!(await p.evaluate(() => (window.__fakeInvoke || []).length)), 'o Gestor nem chama o robô');
  check(await dlg.getByText('Pesquisar no TikTok Shop').count() === 1 && await dlg.getByText('Pesquisar no Google Shopping').count() === 1, 'botões de pesquisa continuam');
  check(errs.length === 0, 'nenhum erro' + (errs.length ? ': ' + errs[0] : ''));
  await b.close();
  console.log(`\nResultado: ${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
