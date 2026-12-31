const { chromium } = require('playwright');
const fs = require('fs');
/* Teste das permissões (v5.12) com um Supabase FALSO (nunca toca na nuvem real).
   Uso: node tools/testes/teste_permissoes.js app/dist/index.html [pasta-dos-prints]
   Precisa de LIBS_DIR (node_modules com react, react-dom). */
const path = require('path');
const RN = process.env.LIBS_DIR || 'node_modules', HTML = fs.readFileSync(process.argv[2] || 'app/dist/index.html', 'utf8');
const OUT = process.argv[3] || null;
const FAKE = path.join(__dirname, 'supabase_falso.js'), SEED = path.join(__dirname, '..', 'v5_pendente', 'demo_seed.js');
let ok = 0, bad = 0; const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); /* 3D sem placa de vídeo */
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.route('**/*', r => { const u = r.request().url();
    if (u === 'http://app.local/' || u === 'http://app.local/index.html') return r.fulfill({ contentType: 'text/html', body: HTML });
    if (u.includes('react-dom')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/react-dom/umd/react-dom.production.min.js') });
    if (u.includes('/react/')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/react/umd/react.production.min.js') });
    if (u.includes('three.min') && fs.existsSync(RN + '/three/build/three.min.js')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/three/build/three.min.js') });
    if (u.includes('supabase-js')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(FAKE) });
    return r.abort(); });
  await p.goto('http://app.local/'); await p.waitForTimeout(1500);
  const seed = fs.readFileSync(SEED, 'utf8');
  await p.evaluate(src => { (0, eval)(src); const d = window.__buildDemoData(); d.settings.ownerName = 'André'; localStorage.clear(); localStorage.setItem('__fake_role', 'admin'); localStorage.setItem('gestor3d-anim', 'off');
    localStorage.setItem('gestor3d-data-v1', JSON.stringify(d)); localStorage.setItem('__fake_store', JSON.stringify({ data: d, updated_at: new Date().toISOString() })); }, seed);
  await p.reload(); await p.waitForTimeout(3500);
  const hide = () => p.evaluate(() => { document.querySelectorAll('*').forEach(e => { if (e.children.length === 0 && /Backup automático/.test(e.textContent)) { let x = e; while (x && x !== document.body && getComputedStyle(x).position !== 'fixed') x = x.parentElement; if (x && x !== document.body) x.style.display = 'none'; } }); });
  await p.locator('aside').getByText('Configurações', { exact: true }).click(); await p.waitForTimeout(1200);
  const row = p.locator('.cfg-user[data-email="rafaella@exemplo.com"]');
  await row.scrollIntoViewIfNeeded();
  await row.getByText('Permissões').click(); await p.waitForTimeout(400);
  await row.getByText('Produção e vendas (sem dinheiro)').click(); await p.waitForTimeout(300);
  await hide();
  const box = await p.locator('#cfg-s-usuarios').boundingBox();
  await p.evaluate((y) => window.scrollBy(0, y - 20), box.y); await p.waitForTimeout(400);
  const box2 = await p.locator('#cfg-s-usuarios').boundingBox();
  if (OUT) await p.screenshot({ path: OUT + '/perm_1_editor.png', clip: { x: box2.x - 8, y: Math.max(0, box2.y - 8), width: box2.width + 16, height: Math.min(860 - Math.max(0, box2.y - 8), box2.height + 16) } });
  await row.getByText('Salvar permissões').click(); await p.waitForTimeout(500);
  const perms = await p.evaluate(() => JSON.parse(localStorage.getItem('gestor3d-data-v1')).settings.perms);
  const rp = perms && perms['rafaella@exemplo.com'];
  check(rp && rp.money === false && rp.del === false && !rp.tabs.includes('fin'), 'administrador salva as permissões da Rafaella');
  /* copia para a "nuvem" e entra como Rafaella */
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('gestor3d-data-v1')); localStorage.setItem('__fake_store', JSON.stringify({ data: d, updated_at: new Date().toISOString() })); localStorage.setItem('__fake_role', 'rafa'); });
  await p.reload(); await p.waitForTimeout(3500); await hide();
  const menu = await p.locator('aside nav').innerText();
  check(!/Financeiro|Investimentos|Relatórios|Configurações|Backup/.test(menu) && /Pedidos/.test(menu), 'menu da Rafaella sem as áreas de dinheiro e configurações');
  check(/Abrir o Muse/.test(menu), 'botão Abrir o Muse aparece também para a Rafaella');
  if (OUT) await p.screenshot({ path: OUT + '/perm_2_rafaella.png', clip: { x: 0, y: 0, width: 1366, height: 860 } });
  const hasCfg = await p.locator('aside').getByText('Configurações', { exact: true }).count();
  const dashTxt = await p.evaluate(() => document.body.innerText);
  check(!/A RECEBER|FATURADO NO MÊS/.test(dashTxt) && !/Números do negócio/.test(dashTxt), 'Comando dela sem faturamento e lucro');
  if (await p.locator('.esc').count()) {
    const set = await p.locator('.esc-nav [data-setor]').evaluateAll((l) => l.map((x) => x.dataset.setor));
    check(set.length === 7 && !set.some((x) => ['cli', 'ven', 'cxa'].includes(x)), 'escritório 3D dela sem os setores de dinheiro');
    let tudo = '';
    for (const x of set) { await p.locator(`.esc-nav [data-setor="${x}"]`).click(); await p.waitForTimeout(200); tudo += await p.locator('.esc').innerText(); }
    check(!/R\$/.test(tudo.replace(/custo.*$/gim, '')), 'nenhum valor em reais nos setores dela' + ((tudo.match(/.*R\$.*/) || [''])[0]));
    await p.locator('.esc-nav [data-setor="geral"]').click();
  }
  check(!/Bom dia, André|Boa tarde, André|Boa noite, André/.test(dashTxt), 'não cumprimenta ela com o nome do André');
  check(errs.length === 0, 'nenhum erro' + (errs.length ? ': ' + errs[0] : ''));
  await b.close();
  console.log(`\nResultado: ${ok} passaram, ${bad} falharam`); process.exit(bad ? 1 : 0);
})();
