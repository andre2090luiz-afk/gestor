/* v5.28: baixa e estorno de estoque sem "inventar" material.
   O estoque nunca fica negativo (para no zero). Quando a producao pede mais do que tem,
   a diferenca fica anotada em <campo>Falta. Se depois a producao for desfeita, o estorno
   primeiro paga essa falta e so devolve ao estoque o que de fato tinha saido.
   A falta so vale enquanto o estoque ficou parado no zero: qualquer reposicao (estoque > 0) zera a anotacao. */
const n = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const r2 = (v) => +(+v).toFixed(2);
/* item: filamento (campo "stockG") ou material (campo "stock"); usado = quanto sai (negativo = estorno, volta) */
export function mexeEstoque(item, campo, usado) {
  const fk = campo + "Falta";
  const atual = n(item[campo]);
  let falta = atual > 0 ? 0 : n(item[fk]);
  let novo;
  if (usado >= 0) {
    if (usado > atual) { falta = falta + (usado - atual); novo = 0; }
    else novo = atual - usado;
  } else {
    const volta = -usado;
    const paga = Math.min(volta, falta);
    falta -= paga; novo = atual + (volta - paga);
  }
  const out = { ...item, [campo]: r2(novo) };
  if (falta > 0.0049) out[fk] = r2(falta); else delete out[fk];
  return out;
}
/* entrada manual (compra/reposicao): soma normal e esquece a falta antiga */
export function entradaEstoque(item, campo, qtd) {
  const out = { ...item, [campo]: r2(Math.max(0, n(item[campo]) + n(qtd))) };
  delete out[campo + "Falta"];
  return out;
}
