/* Divide fonte/Gestor_PrintAR_3D.html (arquivo unico) em partes dentro de app/.
   Usado UMA vez na etapa 2. O resultado (app/src, app/pagina.html) passa a ser a fonte.
   Nao muda nenhum comportamento: so recorta o texto e liga as partes com import/export.
   Uso: node app/tools/dividir.js  (precisa de @babel/parser e @babel/traverse) */
const fs = require("fs");
const path = require("path");
const parser = require(process.env.BABEL_PARSER || "@babel/parser");
const traverse = (require(process.env.BABEL_TRAVERSE || "@babel/traverse").default);

const ROOT = path.join(__dirname, "..", "..");
const APP = path.join(ROOT, "app");
const SRC = path.join(APP, "src");
const html = fs.readFileSync(path.join(ROOT, "fonte", "Gestor_PrintAR_3D.html"), "utf8");
const lines = html.split("\n");
const fail = (m) => { console.error("ERRO: " + m); process.exit(1); };

/* ---------- 1. localizar blocos ---------- */
const OPEN = '<script type="text/babel" data-presets="react">';
const lineOf = (re, from = 0) => { for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i; fail("nao achei " + re); };
const babelL = lineOf(/^<script type="text\/babel" data-presets="react">\s*$/);
const endL = lines.length - 1 - [...lines].reverse().findIndex((l) => l.trim() === "</script>");
const styleL = lineOf(/^<style>\s*$/), styleEndL = lineOf(/^<\/style>\s*$/, styleL);
const code = lines.slice(babelL + 1, endL).join("\n");
const LINE0 = babelL + 2; // linha do arquivo (1-based) da primeira linha do codigo

/* ---------- 2. CSS: recorta nos titulos "=====" que estao fora de chaves ---------- */
const css = lines.slice(styleL + 1, styleEndL);
const cssParts = []; let cur = { name: "base", rows: [] }, depth = 0;
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/v\d+\.\d+:?/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
for (const row of css) {
  const m = row.match(/^\s*\/\* (?:=====|v\d\.\d+) ?([^=*]+?)(?: =====)? \*\/\s*$/);
  if (m && depth === 0 && cur.rows.length > 20) { cssParts.push(cur); cur = { name: slug(m[1]) || "parte", rows: [] }; }
  cur.rows.push(row);
  for (const ch of row.replace(/"[^"]*"|'[^']*'/g, "")) { if (ch === "{") depth++; else if (ch === "}") depth--; }
}
cssParts.push(cur);
if (depth !== 0) fail("CSS com chaves desbalanceadas");

/* ---------- 3. JS: analisar ---------- */
const ast = parser.parse(code, { sourceType: "script", plugins: ["jsx"], ranges: true });
let progScope, appPath;
traverse(ast, { Program(p) { progScope = p.scope; }, FunctionDeclaration(p) { if (p.node.id.name === "App" && p.parentPath.isProgram()) appPath = p; } });
const appScope = appPath.scope;
const appBody = appPath.node.body;

/* componentes que o App "estabiliza" = telas e janelas que vao para arquivos proprios */
const stableNames = []; const stableStmts = [];
for (const st of appBody.body) {
  if (st.type === "ExpressionStatement" && st.expression.type === "AssignmentExpression" && st.expression.right.type === "CallExpression" && st.expression.right.callee.name === "stableComponent") {
    stableNames.push(st.expression.left.name); stableStmts.push(st);
  }
}
const compDecl = {};
for (const st of appBody.body) if (st.type === "FunctionDeclaration" && stableNames.includes(st.id.name)) compDecl[st.id.name] = st;
const missing = stableNames.filter((n) => !compDecl[n]); if (missing.length) fail("componente sem declaracao: " + missing);

/* em qual arquivo vai cada tela */
const TELAS = {
  comando: ["Dash", "CommandCenter", "PrinterQueueBoard", "ProductionProgress"],
  pendencias: ["Pendencias"],
  orcamentos: ["Quotes", "QuoteModal", "PrintQuoteDoc", "PixModal"],
  pedidos: ["Orders", "OrderModal", "KitRow", "QuickRegModal", "FailModal", "PayModal", "QuickDoneModal", "QuickPrintModal", "PrintModal", "CalibrationModal"],
  agenda: ["Agenda"],
  clientes: ["Clients", "ClientModal", "ClientDetailModal"],
  projetos: ["Projects", "KitsTab", "KitModal", "ProjectViewModal", "ProjectModal", "CatalogModal", "PrintCatalogDoc"],
  "estoque-material": ["Stock", "FilamentModal", "MaterialModal", "MovementModal"],
  "estoque-produtos": ["Products", "SellModal", "ProdAdjustModal", "ProdHistoryModal", "PrintProdHistoryDoc"],
  impressoras: ["Printers", "MaintModal", "PrinterModal"],
  investimentos: ["Expenses", "ExpenseModal"],
  financeiro: ["Financeiro", "FixedCostModal", "CashflowModal"],
  relatorios: ["Reports", "GiftPanel", "ItemPanel", "ReportDoc"],
  acoes: ["Acoes"],
  configuracoes: ["Config", "ListEditor", "UsersAdminPanel", "StoragePanel"],
  documentos: ["PrintFrame", "DocHeader", "DocFooter"],
  comuns: ["SubTabs", "SectionHead"],
  entrada: ["Login", "ResetPasswordScreen", "PendingApprovalScreen"],
};
const fileOfComp = {};
for (const [f, ns] of Object.entries(TELAS)) for (const n of ns) { if (fileOfComp[n]) fail("repetido " + n); fileOfComp[n] = "telas/" + f; }
const notMapped = stableNames.filter((n) => !fileOfComp[n]); if (notMapped.length) fail("tela sem arquivo: " + notMapped);

/* partes do topo (antes do App), por linha do arquivo original */
const TOPO = [
  [0, "base/ordenacao-icones-nuvem"],
  [1414, "base/sincronizar"],
  [1478, "base/pix"],
  [1572, "base/cores-kits"],
  [1757, "ui/janelas-campos"],
  [1952, "ui/comando-pecas"],
  [2337, "ui/numeros"],
  [2487, "ui/editores"],
  [2637, "base/calculadora"],
  [2921, "ui/paginacao"],
  [2951, "base/acoes-historico"],
];
const fileLine = (pos) => code.slice(0, pos).split("\n").length + LINE0 - 1;
const topoFile = (stmt) => { const l = fileLine(stmt.start); let f = TOPO[0][1]; for (const [from, name] of TOPO) if (l >= from) f = name; return f; };

/* dono de cada nome do programa */
const owner = {};
const topStmts = ast.program.body;
for (const [name, b] of Object.entries(progScope.bindings)) {
  let p = b.path; while (p.parentPath && !p.parentPath.isProgram()) p = p.parentPath;
  owner[name] = p.node === appPath.node ? "App" : topoFile(p.node);
}
for (const n of stableNames) owner[n] = fileOfComp[n];

/* regioes (posicoes) de cada componente movido */
const regions = stableNames.map((n) => ({ name: n, start: compDecl[n].start, end: compDecl[n].end, file: fileOfComp[n] }));
const regionAt = (pos) => regions.find((r) => pos >= r.start && pos < r.end);
const inApp = (pos) => pos >= appPath.node.start && pos < appPath.node.end;

/* ---------- 4. o que cada parte usa ---------- */
const uses = {}; // arquivo -> Set(nomes do programa usados)
const ctxUse = {}; // componente -> Set(nomes do App usados)
const add = (m, k, v) => { (m[k] = m[k] || new Set()).add(v); };
const problems = [];
const fileAt = (pos) => { const r = regionAt(pos); if (r) return r.file; if (inApp(pos)) return "App"; const st = topStmts.find((s) => pos >= s.start && pos < s.end); if (st && st.start > appPath.node.start) return "main"; return topoFile(st); };
for (const [name, b] of Object.entries(progScope.bindings)) {
  for (const rp of b.referencePaths) { const f = fileAt(rp.node.start); if (owner[name] !== f) add(uses, f, name); }
  for (const cv of b.constantViolations) { const f = fileAt(cv.node.start); if (owner[name] !== f) problems.push(`"${name}" (do programa) e alterado em ${f}`); }
}
for (const [name, b] of Object.entries(appScope.bindings)) {
  if (stableNames.includes(name)) {
    for (const rp of b.referencePaths) { const f = fileAt(rp.node.start); if (f !== fileOfComp[name]) add(uses, f, name); }
    continue;
  }
  for (const rp of b.referencePaths) { const r = regionAt(rp.node.start); if (r) add(ctxUse, r.name, name); }
  for (const cv of b.constantViolations) { const r = regionAt(cv.node.start); if (r) problems.push(`"${name}" (do App) e alterado dentro de ${r.name}`); }
}
/* atribuicoes a nomes que nao existem (modo estrito quebraria) */
traverse(ast, { AssignmentExpression(p) { const l = p.node.left; if (l.type === "Identifier" && !p.scope.hasBinding(l.name)) problems.push("atribui a nome global " + l.name + " na linha " + fileLine(p.node.start)); } });
if (problems.length) { console.error(problems.join("\n")); fail("ajustes necessarios antes de dividir"); }

/* ---------- 5. escrever ---------- */
fs.rmSync(SRC, { recursive: true, force: true });
const write = (rel, txt) => { const f = path.join(SRC, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); };
const relImport = (from, to) => { let r = path.relative(path.dirname(from), to).split(path.sep).join("/"); if (!r.startsWith(".")) r = "./" + r; return r + ".jsx"; };
const importBlock = (file) => {
  const by = {};
  for (const n of [...(uses[file] || [])].sort()) { const o = owner[n]; if (!o) continue; (by[o] = by[o] || []).push(n); }
  return Object.keys(by).sort().map((o) => `import { ${by[o].join(", ")} } from "${relImport(file, o)}";`).join("\n");
};
const exportStmt = (txt, st) => /^(const|let|var|function|async function|class) /.test(txt) ? "export " + txt : txt;
const HEAD = (desc) => `/* ${desc}\n   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */\n`;

/* topo */
const topoGroups = {};
for (const st of topStmts) { if (st.start >= appPath.node.start) continue; (topoGroups[topoFile(st)] = topoGroups[topoFile(st)] || []).push(st); }
for (const [f, sts] of Object.entries(topoGroups)) {
  const parts = []; let prevEnd = sts[0].start;
  /* inclui comentarios entre as declaracoes (texto entre o fim de uma e o inicio da proxima) */
  const first = sts[0], last = sts[sts.length - 1];
  const leading = (first.leadingComments || []).length ? first.leadingComments[0].start : first.start;
  let txt = "";
  let pos = leading;
  for (const st of sts) { txt += code.slice(pos, st.start); txt += exportStmt(code.slice(st.start, st.end), st); pos = st.end; }
  const trailEnd = (last.trailingComments || []).length ? last.trailingComments[last.trailingComments.length - 1].end : last.end;
  txt += code.slice(pos, Math.max(pos, trailEnd));
  write(f + ".jsx", HEAD("Parte " + f) + importBlock(f) + "\n\n" + txt.trim() + "\n");
}

/* telas */
const dedent = (s) => s.split("\n").map((l) => l.startsWith("  ") ? l.slice(2) : l).join("\n");
const telaFiles = {};
for (const r of regions) (telaFiles[r.file] = telaFiles[r.file] || []).push(r);
for (const [f, rs] of Object.entries(telaFiles)) {
  rs.sort((a, b) => a.start - b.start);
  let body = "";
  for (const r of rs) {
    const decl = compDecl[r.name];
    const lead = (decl.leadingComments || []).filter((c) => c.start >= appBody.start);
    const s0 = lead.length ? lead[0].start : decl.start;
    const names = [...(ctxUse[r.name] || [])].sort();
    const bStart = decl.body.start + 1;
    let t = code.slice(s0, decl.start) + "export " + code.slice(decl.start, bStart);
    if (names.length) t += `\n    const { ${names.join(", ")} } = useApp();`;
    t += code.slice(bStart, decl.end);
    body += dedent("  " + t.replace(/^\s+/, "")) + "\n\n";
  }
  add(uses, f, "useApp"); owner.useApp = "contexto";
  write(f + ".jsx", HEAD("Tela " + f.replace("telas/", "")) + importBlock(f) + "\n\n" + body.trim() + "\n");
}

/* contexto */
write("contexto.jsx", HEAD("Contexto: o App entrega para as telas os dados e as funcoes que elas usam") +
  "export const AppCtx = React.createContext(null);\nexport const useApp = () => React.useContext(AppCtx);\n");

/* App */
const allCtx = [...new Set(Object.values(ctxUse).flatMap((s) => [...s]))].sort();
const removeRanges = [];
for (const r of regions) { const d = compDecl[r.name]; const lead = (d.leadingComments || []).filter((c) => c.start >= appBody.start); removeRanges.push([lead.length ? lead[0].start : d.start, d.end]); }
for (const st of stableStmts) removeRanges.push([st.start, st.end]);
removeRanges.sort((a, b) => a[0] - b[0]);
let appTxt = ""; let pos = appPath.node.start;
for (const [a, b] of removeRanges) { appTxt += code.slice(pos, a); pos = b; }
appTxt += code.slice(pos, appPath.node.end);
appTxt = appTxt.replace(/\n(\s*\n){2,}/g, "\n\n");
/* contexto montado logo antes das telas de entrada / tela principal; cada retorno final ganha o Provider */
const anchor = "  /* cada abertura de janela ganha uma chave propria";
if (!appTxt.includes(anchor)) fail("nao achei o ponto do contexto");
appTxt = appTxt.replace(anchor, `  /* etapa 2: tudo que as telas usam do App, entregue pelo contexto (ver contexto.jsx) */\n  const appCtx = { ${allCtx.join(", ")} };\n` + anchor);
const P = (s) => `<AppCtx.Provider value={appCtx}>${s}</AppCtx.Provider>`;
appTxt = appTxt.replace("if (sb && recoveryMode) return <ResetPasswordScreen />;", "if (sb && recoveryMode) return " + P("<ResetPasswordScreen />") + ";");
appTxt = appTxt.replace("if (sb && authChecked && !session && !offlineMode) return <Login />;", "if (sb && authChecked && !session && !offlineMode) return " + P("<Login />") + ";");
appTxt = appTxt.replace("profile.approved === false && !profile.is_admin) return <PendingApprovalScreen />;", "profile.approved === false && !profile.is_admin) return " + P("<PendingApprovalScreen />") + ";");
const lastRet = appTxt.lastIndexOf("\n  return (\n");
if (lastRet < 0) fail("nao achei o return principal");
const closeIdx = appTxt.lastIndexOf("\n  );\n}");
if (closeIdx < lastRet) fail("nao achei o fim do return principal");
appTxt = appTxt.slice(0, lastRet) + "\n  return (\n    <AppCtx.Provider value={appCtx}>" + appTxt.slice(lastRet + "\n  return (".length, closeIdx) + "\n    </AppCtx.Provider>\n  );\n}" + appTxt.slice(closeIdx + "\n  );\n}".length);
add(uses, "App", "AppCtx"); owner.AppCtx = "contexto";
write("App.jsx", HEAD("App: estado, regras e menu do Gestor (as telas ficam em telas/)") + importBlock("App") + "\n\nexport " + appTxt.trim() + "\n");

/* main */
const mainTail = code.slice(appPath.node.end).trim();
write("main.jsx", HEAD("Ponto de partida") + importBlock("main") + `\n\n${mainTail}\n`);

/* estilos */
cssParts.forEach((p, i) => write(`estilos/${String(i + 1).padStart(2, "0")}-${p.name}.css`, p.rows.join("\n") + "\n"));

/* pagina */
const page = [...lines.slice(0, styleL), "<!--ESTILOS-->", ...lines.slice(styleEndL + 1, babelL), '<script id="app"><!--APP--></script>', ...lines.slice(endL + 1)]
  .filter((l) => !/babel\.min\.js/.test(l)).join("\n");
fs.writeFileSync(path.join(APP, "pagina.html"), page);

console.log("ok:", Object.keys(topoGroups).length, "partes de base,", Object.keys(telaFiles).length, "telas,", cssParts.length, "estilos; contexto com", allCtx.length, "nomes");
