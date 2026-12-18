/* Teste da v5.29 (Supabase FALSO, nunca toca na nuvem real):
   1) PIX com o valor dentro do QR; 2) Arquivos de impressão no projeto (guardar, ler de novo, baixar, apagar).
   Uso: node tools/testes/teste_arquivos_pix.js app/dist/index.html <multicor.gcode> [pasta-dos-prints]
   (o G-code de teste sai de tools/testes/gcode_teste.py). Precisa de LIBS_DIR (react, react-dom). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const RN = process.env.LIBS_DIR || 'node_modules', HTML = fs.readFileSync(process.argv[2] || 'app/dist/index.html', 'utf8');
const GC = process.argv[3], OUT = process.argv[4] || null, CEL = !!process.env.CEL;
const FAKE = path.join(__dirname, 'supabase_falso.js'), SEED = path.join(__dirname, '..', 'v5_pendente', 'demo_seed.js');
let ok = 0, bad = 0; const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ ' + m); } };
/* confere um "copia e cola" do PIX: campos TLV, valor (54) e CRC16 */
const crc = (str) => { let c = 0xFFFF; for (let i = 0; i < str.length; i++) { c ^= str.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); };
const tlv = (s) => { const o = {}; let i = 0; while (i < s.length) { const id = s.slice(i, i + 2), n = +s.slice(i + 2, i + 4); o[id] = s.slice(i + 4, i + 4 + n); i += 4 + n; } return o; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: CEL ? { width: 400, height: 860 } : { width: 1366, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = [];
  await p.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true }); });
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url();
    if (u === 'http://app.local/' || u === 'http://app.local/index.html') return r.fulfill({ contentType: 'text/html', body: HTML });
    if (u.includes('react-dom')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/react-dom/umd/react-dom.production.min.js') });
    if (u.includes('/react/')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(RN + '/react/umd/react.production.min.js') });
    if (u.includes('supabase-js')) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(FAKE) });
    return r.abort(); });
  await p.goto('http://app.local/'); await p.waitForTimeout(1500);
  await p.evaluate(src => { (0, eval)(src); const d = window.__buildDemoData(); localStorage.clear(); localStorage.setItem('__fake_role', 'admin');
    localStorage.setItem('gestor3d-data-v1', JSON.stringify(d)); localStorage.setItem('__fake_store', JSON.stringify({ data: d, updated_at: new Date().toISOString() })); }, fs.readFileSync(SEED, 'utf8'));
  await p.reload(); await p.waitForTimeout(3500);
  const go = async (nome, m) => { if (CEL) { await p.locator('[data-mtab="mais"]').click(); await p.waitForTimeout(400); await p.locator(`[data-mtab="${m}"]`).last().click(); } else await p.locator('aside').getByText(nome, { exact: true }).first().click(); await p.waitForTimeout(1200); };
  const top = () => p.locator('[data-modal]').last();
  const copiaECola = async () => { await top().getByText('Copiar "copia e cola"').click(); await p.waitForTimeout(300); return p.evaluate(() => window.__clip); };

  console.log('1. PIX com valor');
  await go('Orçamentos', 'orc');
  await p.locator('.or-pix').first().click(); await p.waitForTimeout(800);
  const art = await top().locator('.pix-art').innerText();
  const tot = (art.match(/R\$\s*([\d.,]+)/) || [])[1];
  check(!!tot && /Escaneie o QR no app do seu banco\n/.test(art), 'arte mostra o valor ' + tot);
  let s = await copiaECola(); let t = tlv(s);
  const totNum = tot ? +tot.replace(/\./g, '').replace(',', '.') : 0;
  check(t['54'] === totNum.toFixed(2), 'copia e cola tem o valor (campo 54 = ' + t['54'] + ')');
  check(crc(s.slice(0, -4)) === s.slice(-4), 'CRC do PIX confere');
  check(t['53'] === '986' && t['58'] === 'BR' && /br\.gov\.bcb\.pix/.test(t['26'] || ''), 'campos do BR Code no lugar');
  await top().locator('[data-pix-op="metade"]').click(); await p.waitForTimeout(200);
  s = await copiaECola(); check(tlv(s)['54'] === (Math.round(totNum * 50) / 100).toFixed(2), 'sinal 50% = ' + tlv(s)['54']);
  await top().locator('[data-pix-op="outro"]').click(); await top().locator('.pix-outro').fill('37,5'); await p.waitForTimeout(200);
  s = await copiaECola(); check(tlv(s)['54'] === '37.50', 'outro valor 37,50');
  await top().locator('[data-pix-op="sem"]').click(); await p.waitForTimeout(200);
  s = await copiaECola(); check(!('54' in tlv(s)) && crc(s.slice(0, -4)) === s.slice(-4), 'sem valor: QR como antes');
  if (OUT) { await top().locator('[data-pix-op="total"]').click(); await p.waitForTimeout(300); await top().screenshot({ path: OUT + '/pix_total' + (CEL ? '_cel' : '') + '.png' }); }
  await top().locator('.neo-mx').click(); await p.waitForTimeout(400);

  console.log('2. Arquivos de impressão');
  await go('Projetos', 'proj');
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /editar/i.test(b.title || b.textContent || '')); b && b.click(); });
  await p.waitForTimeout(1200);
  const nome = await top().locator('input').first().inputValue();
  check(await top().locator('.arq-box').count() === 1, 'quadro Arquivos de impressão no projeto (' + nome + ')');
  check(await top().locator('.arq-pasta').count() === 1, 'botão Pasta do Drive');
  const gtxt = fs.readFileSync(GC, 'utf8');
  await top().locator('.arq-box input[type=file]').setInputFiles({ name: 'Peca_teste.gcode', mimeType: 'text/plain', buffer: Buffer.from(gtxt) });
  await p.waitForTimeout(1500);
  check(await top().locator('.arq-row').count() === 1, 'G-code guardado aparece na lista');
  const guard = await p.evaluate(() => Object.entries(window.__fakeFiles || {}).map(([k, v]) => [k, v.size]));
  check(guard.length === 1 && /^u-admin\/arquivos\//.test(guard[0][0]), 'foi para a pasta da loja: ' + (guard[0] || [])[0]);
  check(guard.length === 1 && guard[0][1] < gtxt.length / 2, `compactado: ${gtxt.length} → ${(guard[0] || [])[1]} bytes`);
  await top().locator('.arq-ler').click(); await p.waitForTimeout(1800);
  let mt = await top().innerText();
  check(/Ler G-code/.test(mt) && /53,1 g/.test(mt), 'Ler de novo abre o G-code já lido (53,1 g)');
  check(await top().locator('.gc-guardar').count() === 0, 'não oferece guardar de novo um arquivo que já está guardado');
  await top().getByRole('button', { name: 'Usar no projeto' }).click(); await p.waitForTimeout(1200);
  await top().locator('.neo-mx').click(); await p.waitForTimeout(500);
  check(/usado no cálculo/.test(await top().locator('.arq-box').innerText()), 'arquivo marcado "usado no cálculo"');
  const dl = p.waitForEvent('download'); await top().locator('.arq-row').getByText('Baixar').click();
  const d = await dl; const dp = await d.path();
  check(d.suggestedFilename() === 'Peca_teste.gcode' && fs.readFileSync(dp, 'utf8') === gtxt, 'baixar devolve o arquivo igualzinho ao original');
  /* G-code novo pelo botão Ler G-code do fatiador: oferece guardar */
  await top().locator('.gc-btn').first().click(); await p.waitForTimeout(600);
  await p.locator('input[type=file][accept^=".gcode"]').setInputFiles({ name: 'Outro.gcode', mimeType: 'text/plain', buffer: Buffer.from(gtxt) });
  await p.waitForTimeout(1500);
  check(await top().locator('.gc-guardar input').isChecked(), 'G-code novo: "Guardar nos arquivos do projeto" já vem marcado');
  await top().getByRole('button', { name: 'Usar no projeto' }).click(); await p.waitForTimeout(1500);
  await top().locator('.neo-mx').click(); await p.waitForTimeout(500);
  const rows = await top().locator('.arq-row').allInnerTexts();
  check(rows.length === 2 && /Outro\.gcode.*usado no cálculo/s.test(rows[1]) && !/usado no cálculo/.test(rows[0]), 'segundo G-code guardado e marcado como o usado');
  if (OUT) { await top().locator('.arq-box').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await top().screenshot({ path: OUT + '/arquivos' + (CEL ? '_cel' : '') + '.png' }); }
  /* link do Drive (askText usa a janela do próprio app) */
  await top().locator('.arq-link').click(); await p.waitForTimeout(400);
  await p.keyboard.type('https://drive.google.com/file/d/abc/view'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  await p.keyboard.press('Control+A'); await p.keyboard.type('Coruja grande'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  check(/Coruja grande/.test(await top().locator('.arq-box').innerText()), 'link do Drive entra na lista');
  /* apagar o primeiro */
  await top().locator('.arq-row').first().locator('.arq-del').click(); await p.waitForTimeout(400);
  await p.locator('.app-dlg button').last().click(); await p.waitForTimeout(600);
  check(await top().locator('.arq-row').count() === 2 && Object.keys(await p.evaluate(() => window.__fakeFiles)).length === 1, 'apagar tira da lista e da nuvem');
  await top().getByRole('button', { name: 'Salvar projeto' }).click(); await p.waitForTimeout(1000);
  const pj = await p.evaluate((n) => JSON.parse(localStorage.getItem('gestor3d-data-v1')).projects.find(x => x.name === n), nome);
  check(pj && (pj.files || []).length === 2 && pj.files.some(a => a.kind === 'link') && pj.files.some(a => a.gz && a.usedCalc), 'projeto salvo com os arquivos');
  check(!errs.length, 'nenhum erro na página ' + errs.join(' | '));
  console.log(`\n${ok} passaram, ${bad} falharam`); await b.close(); process.exit(bad ? 1 : 0);
})();
