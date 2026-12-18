/* Junta nuvem/functions/precos/lib.js + index.ts num arquivo só, para colar no editor do Supabase.
   Uso: node tools/juntar_robo.js   → nuvem/COLAR-NO-SUPABASE-precos.ts */
const fs = require("fs"), path = require("path");
const d = path.join(__dirname, "..", "nuvem", "functions", "precos");
const lib = fs.readFileSync(path.join(d, "lib.js"), "utf8").replace(/^export /gm, "");
const idx = fs.readFileSync(path.join(d, "index.ts"), "utf8").replace(/^import \{[^}]*\} from "\.\/lib\.js";\n/m, "");
const [cab, ...resto] = idx.split(/\n(?=const CORS)/);
fs.writeFileSync(path.join(d, "..", "..", "COLAR-NO-SUPABASE-precos.ts"), "// ARQUIVO GERADO por tools/juntar_robo.js — edite lib.js/index.ts e gere de novo.\n" + cab + "\n\n// ---- lib.js ----\n" + lib + "\n// ---- index.ts ----\n" + resto.join("\n"));
console.log("ok");
