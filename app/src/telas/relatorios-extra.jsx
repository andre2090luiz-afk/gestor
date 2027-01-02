/* Relatórios novos (v5.13): para onde foi o dinheiro, previsão do mês, evolução mês a mês e
   canal de venda. O lucro usa o mesmo cálculo do Resumo e do Financeiro (realProfit). */
import { fmt, fmtDate, fmtN, num, todayISO } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { TrendChart } from "../ui/comando-pecas.jsx";
import { HoloDonut, Reveal } from "../ui/numeros.jsx";

/* ---------- canal de venda ---------- */
export const DEFAULT_CHANNELS = ["Instagram", "WhatsApp", "Indicação", "Feira / evento", "Mercado Livre", "Shopee", "TikTok Shop", "Loja / balcão", "Outro"];
export const channelsOf = (data) => (data.settings.channels && data.settings.channels.length ? data.settings.channels : DEFAULT_CHANNELS);
const CH_COLORS = ["#3FD1CE", "#25D366", "#F5A04A", "#B48CFF", "#FFE600", "#EE4D2D", "#7FE7FF", "#8FB7B6", "#5C7A7B"];
export const channelColor = (data, ch) => { const i = channelsOf(data).indexOf(ch); return i < 0 ? "#5C7A7B" : CH_COLORS[i % CH_COLORS.length]; };

/* escolha do canal em chips (pedido e orçamento) */
export function ChannelPick({ value, onChange, small }) {
  const { data } = useApp();
  return (
    <div className={"ch-pick" + (small ? " sm" : "")}>
      {[...channelsOf(data), ...(value && !channelsOf(data).includes(value) ? [value] : [])].map((c) => (
        <button type="button" key={c} className={value === c ? "on" : ""} style={value === c ? { borderColor: channelColor(data, c), color: channelColor(data, c) } : undefined}
          onClick={() => onChange(value === c ? "" : c)}>{c}</button>
      ))}
    </div>
  );
}

/* canal de um pedido: o do pedido, senão o do orçamento que o gerou */
export const orderChannel = (o, quotes) => {
  if (o.channel) return o.channel;
  if (o.quoteCode) { const q = (quotes || []).find((x) => x.code === o.quoteCode); if (q && q.channel) return q.channel; }
  return "";
};

/* ---------- para onde foi o dinheiro (degraus) ---------- */
export function MoneyFlow({ rp, exp }) {
  const cats = {};
  (exp || []).forEach((e) => { const c = e.category || e.cat || "Outro"; if (["Filamento", "Material", "Embalagem", "Equipamento"].includes(c)) return; cats[c] = (cats[c] || 0) + num(e.value); });
  const topCats = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, v]) => `${c} ${fmt(v)}`).join(" · ");
  const steps = [
    { k: "cpv", label: "Custo das peças vendidas", hint: "filamento, material, embalagem e energia de cada peça", v: rp.cpv },
    { k: "op", label: "Gastos do dia a dia", hint: topCats || "o que não vira estoque nem é equipamento", v: rp.op },
    { k: "fixed", label: "Custos fixos", hint: `contas do mês (aluguel, internet, MEI...)${rp.months && rp.months < 0.99 ? `, proporcional a ${fmtN(rp.months * 100, 0)}% do mês` : ""}`, v: rp.fixed },
    { k: "desg", label: "Desgaste das impressoras", hint: "valor das máquinas dividido em 36 meses", v: rp.desg },
    { k: "card", label: "Taxas do cartão", hint: "Mercado Pago nas vendas no cartão", v: rp.card },
  ].filter((s) => s.v > 0.004);
  const totalOut = steps.reduce((s, x) => s + x.v, 0);
  const base = Math.max(rp.rev, totalOut, 1);
  let left = rp.rev;
  const biggest = steps.slice().sort((a, b) => b.v - a.v)[0];
  const profit = rp.profit;
  return (
    <Reveal className="neo-hud mf rep-flow">
      <div className="neo-ttl"><span className="neo-code">DINHEIRO</span><b>Para onde foi o dinheiro</b><small>das vendas até o lucro</small></div>
      {rp.rev <= 0 && totalOut <= 0 ? <div className="neo-empty">Sem vendas nem gastos no período.</div> : (
        <div className="mf-rows">
          <div className="mf-row in"><div className="mf-l"><b>Vendas concluídas</b><small>o que entrou no período</small></div><div className="mf-tr"><i style={{ left: 0, width: (rp.rev / base) * 100 + "%" }} /></div><span className="mf-v">{fmt(rp.rev)}</span></div>
          {steps.map((s) => {
            const startPct = (Math.max(0, left - s.v) / base) * 100, widthPct = (Math.min(s.v, Math.max(left, 0)) / base) * 100, overPct = (Math.max(0, s.v - Math.max(left, 0)) / base) * 100;
            left -= s.v;
            return (
              <div key={s.k} className={"mf-row out" + (biggest && biggest.k === s.k ? " big" : "")}>
                <div className="mf-l"><b>− {s.label}</b><small>{s.hint}</small></div>
                <div className="mf-tr">{widthPct > 0 && <i style={{ left: startPct + "%", width: widthPct + "%" }} />}{overPct > 0 && <i className="neg" style={{ left: 0, width: overPct + "%" }} />}</div>
                <span className="mf-v">−{fmt(s.v)}</span>
              </div>
            );
          })}
          <div className={"mf-row res" + (profit < 0 ? " neg" : "")}><div className="mf-l"><b>= Lucro real</b><small>{rp.rev > 0 ? `${fmtN((profit / rp.rev) * 100, 0)}% das vendas` : "sem vendas no período"}</small></div><div className="mf-tr"><i style={{ left: 0, width: (Math.abs(profit) / base) * 100 + "%" }} /></div><span className="mf-v">{fmt(profit)}</span></div>
        </div>
      )}
      {biggest && rp.rev > 0 && (
        <div className="mf-say">💡 O que mais pesou foi <b>{biggest.label.toLowerCase()}</b>: {fmt(biggest.v)}, ou {fmtN((biggest.v / rp.rev) * 100, 0)}% do que entrou.{profit < 0 ? <> Faltaram <b>{fmt(-profit)}</b> de lucro para empatar: vendendo mais ou gastando menos.</> : null}</div>
      )}
    </Reveal>
  );
}

/* ---------- previsão do mês ---------- */
export function Forecast({ month, rev }) {
  const { data, isDone, isSale, monthDays, quoteTotal } = useApp();
  const today = todayISO(), mk = today.slice(0, 7);
  if (month !== mk) return null;
  const dim = monthDays(mk), day = Math.max(1, +today.slice(8, 10));
  const end = `${mk}-${String(dim).padStart(2, "0")}`;
  const prod = data.orders.filter((o) => !isDone(o) && isSale(o) && ["Aprovado", "Em produção"].includes(o.status) && num(o.price) > 0 && (!o.dueDate || o.dueDate <= end));
  const prodV = prod.reduce((s, o) => s + num(o.price), 0);
  const qs = data.quotes || [];
  /* taxa de aprovação: aprovados ÷ (aprovados + recusados + vencidos sem resposta) */
  const ok = qs.filter((q) => q.status === "Aprovado").length, no = qs.filter((q) => q.status === "Recusado" || (q.status === "Pendente" && q.validUntil && q.validUntil < today)).length;
  const rate = ok + no >= 3 ? ok / (ok + no) : 0.5;
  const open = qs.filter((q) => q.status === "Pendente" && (!q.validUntil || q.validUntil >= today));
  const openV = open.reduce((s, q) => s + quoteTotal(q), 0);
  const pace = (rev / day) * dim;
  const guess = rev + prodV + openV * rate;
  const goal = num(data.settings.monthlyGoal);
  const parts = [[rev, "#3FD1CE"], [prodV, "#7FE7FF"], [openV * rate, "#F5A04A"]];
  const top = Math.max(guess, goal, pace, 1);
  return (
    <Reveal className="neo-hud fc rep-forecast">
      <div className="neo-ttl"><span className="neo-code">PREVISÃO</span><b>Como o mês deve fechar</b><small>dia {day} de {dim}</small></div>
      <div className="fc-big">≈ {fmt(guess)}<small>de faturamento previsto{goal > 0 ? ` · meta ${fmt(goal)} (${fmtN((guess / goal) * 100, 0)}%)` : ""}</small></div>
      <div className="fc-bar">
        {(() => { let x = 0; return parts.map(([v, c], i) => { const el = <i key={i} style={{ left: (x / top) * 100 + "%", width: (v / top) * 100 + "%", background: c }} />; x += v; return el; }); })()}
        {goal > 0 && <em style={{ left: Math.min(100, (goal / top) * 100) + "%" }} title={`meta ${fmt(goal)}`} />}
      </div>
      <div className="fc-leg">
        <span><i style={{ background: "#3FD1CE" }} />Já vendido <b>{fmt(rev)}</b></span>
        <span><i style={{ background: "#7FE7FF" }} />Em produção <b>{fmt(prodV)}</b> <small>({prod.length} pedido{prod.length === 1 ? "" : "s"})</small></span>
        <span><i style={{ background: "#F5A04A" }} />Orçamentos abertos <b>{fmt(openV)}</b> <small>× {fmtN(rate * 100, 0)}% que costumam virar venda</small></span>
      </div>
      <div className="fc-say">No ritmo das vendas concluídas até hoje, o mês fecharia em <b>{fmt(pace)}</b>. A previsão acima soma o que já está vendido, os pedidos em produção e a parte dos orçamentos que costuma ser aprovada.</div>
    </Reveal>
  );
}

/* ---------- evolução mês a mês ---------- */
/* v5.31: cálculo separado para a tela e o PDF usarem os mesmos números */
export function evolutionData({ clampRange, data, isDone, isSale, monthDays, realProfit }) {
  const [a] = clampRange("0001-01-01", todayISO());
  const months = [];
  const d = new Date(a.slice(0, 7) + "-15T12:00:00"), endK = todayISO().slice(0, 7);
  for (let g = 0; g < 60; g++) { const k = d.toISOString().slice(0, 7); months.push(k); if (k >= endK) break; d.setMonth(d.getMonth() + 1); }
  const rows = months.map((k) => {
    const last = `${k}-${String(monthDays(k)).padStart(2, "0")}`;
    const rp = realProfit(k + "-01", last);
    const sales = data.orders.filter((o) => isDone(o) && isSale(o) && o.date && o.date.slice(0, 7) === k);
    const lb = new Date(k + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(". de ", "/").replace(" de ", "/").replace(".", "");
    return { k, lb, rev: rp.rev, out: rp.rev - rp.profit, profit: rp.profit, n: sales.length, ticket: sales.length ? rp.rev / sales.length : 0, margin: rp.rev > 0 ? (rp.profit / rp.rev) * 100 : null, partial: k === endK };
  });
  const full = rows.filter((r) => !r.partial && (r.rev > 0 || r.out > 0));
  const best = full.slice().sort((x, y) => y.profit - x.profit)[0], worst = full.slice().sort((x, y) => x.profit - y.profit)[0];
  const tot = rows.reduce((s, r) => ({ rev: s.rev + r.rev, out: s.out + r.out, profit: s.profit + r.profit, n: s.n + r.n }), { rev: 0, out: 0, profit: 0, n: 0 });
  const avg = full.length ? full.reduce((s, r) => s + r.rev, 0) / full.length : 0;
  return { rows, full, best, worst, tot, avg };
}

export function EvolutionPanel() {
  const ctx = useApp();
  const { rows, full, best, worst, tot } = evolutionData(ctx);
  const chart = rows.map((r) => ({ mes: r.lb, Faturamento: +r.rev.toFixed(2), Gastos: +r.out.toFixed(2), Lucro: +r.profit.toFixed(2) }));
  return (
    <div className="ev rep-evolucao">
      <Reveal className="neo-hud neo-chartcard">
        <div className="neo-ttl"><span className="neo-code">EVOLUÇÃO</span><b>Faturamento × gastos × lucro</b><small>todos os meses desde o começo</small></div>
        <div className="neo-chartbox" style={{ height: 240 }}>
          <TrendChart data={chart} height="fill" series={[
            { key: "Faturamento", label: "Faturamento", color: "var(--c-fat)", width: 2.5, area: 0.42 },
            { key: "Gastos", label: "Gastos", color: "var(--c-gas)", width: 2, area: 0.12 },
            { key: "Lucro", label: "Lucro", color: "var(--c-luc)", width: 2, dots: true },
          ]} tip={(x) => <div className="neo-ctip"><div className="m">{String(x.mes).toUpperCase()}</div><div className="a">Faturou {fmt(x.Faturamento)} · gastou {fmt(x.Gastos)}</div><div className={"b" + (x.Lucro < 0 ? " neg" : "")}>Lucro {fmt(x.Lucro)}</div></div>} />
        </div>
        <div className="neo-leg"><span><i style={{ background: "var(--c-fat)" }} />Faturamento</span><span><i style={{ background: "var(--c-gas)" }} />Gastos</span><span><i style={{ background: "var(--c-luc)", borderRadius: "50%" }} />Lucro</span></div>
      </Reveal>
      {(best || worst) && (
        <div className="ev-cards">
          {best && <div className="neo-hud ev-c good"><small>🏆 MELHOR MÊS</small><b>{best.lb}</b><span>lucro {fmt(best.profit)} · vendeu {fmt(best.rev)}</span></div>}
          {worst && worst !== best && <div className="neo-hud ev-c bad"><small>⚠ MÊS MAIS FRACO</small><b>{worst.lb}</b><span>lucro {fmt(worst.profit)} · vendeu {fmt(worst.rev)}</span></div>}
          <div className="neo-hud ev-c"><small>📈 MÉDIA POR MÊS</small><b>{fmt(full.length ? full.reduce((s, r) => s + r.rev, 0) / full.length : 0)}</b><span>de faturamento nos meses fechados</span></div>
        </div>
      )}
      <Reveal className="neo-hud">
        <div className="ev-tw"><table className="ev-t">
          <thead><tr><th>Mês</th><th>Faturamento</th><th>Gastos</th><th>Lucro</th><th>Margem</th><th>Vendas</th><th>Ticket médio</th></tr></thead>
          <tbody>
            {rows.slice().reverse().map((r) => (
              <tr key={r.k} className={(best && r.k === best.k ? "best " : "") + (worst && r.k === worst.k && worst !== best ? "worst" : "")}>
                <td>{r.lb}{r.partial ? <small> (até hoje)</small> : null}</td><td>{fmt(r.rev)}</td><td>{fmt(r.out)}</td>
                <td className={r.profit < 0 ? "neg" : "pos"}>{fmt(r.profit)}</td><td>{r.margin == null ? "—" : fmtN(r.margin, 0) + "%"}</td><td>{fmtN(r.n)}</td><td>{r.n ? fmt(r.ticket) : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td>Total</td><td>{fmt(tot.rev)}</td><td>{fmt(tot.out)}</td><td className={tot.profit < 0 ? "neg" : "pos"}>{fmt(tot.profit)}</td><td>{tot.rev > 0 ? fmtN((tot.profit / tot.rev) * 100, 0) + "%" : "—"}</td><td>{fmtN(tot.n)}</td><td>{tot.n ? fmt(tot.rev / tot.n) : "—"}</td></tr></tfoot>
        </table></div>
        <div className="ev-note">Gastos = tudo que sai das vendas até o lucro (custo das peças, gastos do dia a dia, custos fixos, desgaste e taxas). O mesmo cálculo do Resumo.</div>
      </Reveal>
    </div>
  );
}

/* ---------- canais de venda ---------- */
/* v5.31: cálculo separado para a tela e o PDF usarem os mesmos números */
export function channelsData({ data, isDone, isSale }, from, to) {
  const inR = (d) => d && d >= from && d <= to;
  const sales = data.orders.filter((o) => isDone(o) && isSale(o) && inR(o.date));
  const m = {};
  sales.forEach((o) => { const c = orderChannel(o, data.quotes) || "Sem canal"; if (!m[c]) m[c] = { name: c, n: 0, rev: 0, gross: 0 }; m[c].n += 1; m[c].rev += num(o.price); m[c].gross += num(o.price) - num(o.cost); });
  const rows = Object.values(m).sort((a, b) => (a.name === "Sem canal") - (b.name === "Sem canal") || b.rev - a.rev);
  const total = rows.reduce((s, r) => s + r.rev, 0);
  const named = rows.filter((r) => r.name !== "Sem canal");
  const bestCh = named.slice().sort((a, b) => b.gross - a.gross)[0];
  const untagged = sales.filter((o) => !orderChannel(o, data.quotes)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { sales, rows, total, named, bestCh, untagged };
}

export function ChannelsPanel({ from, to }) {
  const ctx = useApp();
  const { cliMap, data, projName, saveItem } = ctx;
  const { rows, total, named, bestCh, untagged } = channelsData(ctx, from, to);
  return (
    <div className="chr rep-canais">
      <div className="chr-g">
        <Reveal className="neo-hud">
          <span className="neo-code">VENDAS POR CANAL</span>
          {rows.length === 0 ? <div className="neo-empty">Sem vendas concluídas no período.</div> : (
            <div className="chr-rows">
              {rows.map((r) => (
                <div key={r.name} className={"chr-row" + (r.name === "Sem canal" ? " none" : "")}>
                  <i style={{ background: r.name === "Sem canal" ? "#3A5051" : channelColor(data, r.name) }} />
                  <div className="chr-n"><b>{r.name}</b><small>{fmtN(r.n)} venda{r.n === 1 ? "" : "s"} · ticket {fmt(r.rev / r.n)} · lucro bruto {fmt(r.gross)}{r.rev > 0 ? ` (${fmtN((r.gross / r.rev) * 100, 0)}%)` : ""}</small>
                    <div className="chr-tr"><span style={{ width: (total ? (r.rev / total) * 100 : 0) + "%", background: r.name === "Sem canal" ? "#3A5051" : channelColor(data, r.name) }} /></div></div>
                  <span className="chr-v">{fmt(r.rev)}<small>{total ? fmtN((r.rev / total) * 100, 0) : 0}%</small></span>
                </div>
              ))}
            </div>
          )}
          {bestCh && <div className="mf-say">💡 O canal que mais deixa lucro é <b>{bestCh.name}</b>: {fmt(bestCh.gross)} de lucro bruto em {fmtN(bestCh.n)} venda{bestCh.n === 1 ? "" : "s"}.</div>}
        </Reveal>
        <Reveal className="neo-hud" delay={60}>
          <span className="neo-code">DIVISÃO</span>
          {named.length === 0 ? <div className="neo-empty">Marque o canal nos pedidos (abaixo ou ao criar um pedido) para ver a divisão.</div>
            : <HoloDonut gid="ch" totalLabel="VENDAS" unit={(v) => fmt(v)} items={named.map((r) => ({ name: r.name, value: +r.rev.toFixed(2), color: channelColor(data, r.name) }))} />}
        </Reveal>
      </div>
      {untagged.length > 0 && (
        <Reveal className="neo-hud chr-tag">
          <span className="neo-code">MARCAR O CANAL DAS VENDAS ANTIGAS</span>
          <div className="chr-tag-d">{untagged.length} venda{untagged.length === 1 ? "" : "s"} do período sem canal. Clique no canal de cada uma; ela sai da lista e entra no gráfico.</div>
          {untagged.slice(0, 25).map((o) => (
            <div key={o.id} className="chr-ord">
              <div className="chr-on"><b>{projName(o)} × {fmtN(o.qty)}</b><small>{fmtDate(o.date)} · {cliMap[o.clientId] ? cliMap[o.clientId].name : "sem cliente"} · {fmt(num(o.price))}</small></div>
              <ChannelPick small value="" onChange={(c) => c && saveItem("orders", { ...o, channel: c })} />
            </div>
          ))}
          {untagged.length > 25 && <div className="chr-tag-d">… e mais {untagged.length - 25}. Elas aparecem aqui conforme você for marcando.</div>}
        </Reveal>
      )}
    </div>
  );
}

/* =========================== PDF (v5.31) =========================== */
/* Evolução e Canais no mesmo padrão dos outros relatórios em PDF: folha branca, quadrinhos de números,
   um gráfico simples que sai bem na impressão e a tabela completa. */
const DOC_INK = "#22302F", DOC_MUTED = "#5C6E70", DOC_LINE = "#D3DEDE";
const DOC_FAT = "#14A6A4", DOC_GAS = "#F47A20", DOC_LUC = "#0A6E6D", DOC_NEG = "#C43A3A";
const docKpi = (lab, val, color, sub) => (
  <div style={{ border: "1px solid " + DOC_LINE, borderRadius: 10, padding: "10px 12px" }}>
    <div style={{ font: "600 10px Inter,sans-serif", color: DOC_MUTED, textTransform: "uppercase", letterSpacing: ".05em" }}>{lab}</div>
    <div style={{ font: "700 17px 'Space Grotesk',sans-serif", color: color || DOC_INK, marginTop: 3 }}>{val}</div>
    {sub ? <div style={{ font: "400 10.5px Inter,sans-serif", color: DOC_MUTED, marginTop: 2 }}>{sub}</div> : null}
  </div>
);
const docH = (t) => <div style={{ font: "700 13px 'Space Grotesk',sans-serif", color: DOC_INK, margin: "18px 0 8px" }}>{t}</div>;
const docNum = { textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontSize: 11.5, whiteSpace: "nowrap" };
const docEmpty = (t) => <div style={{ padding: "22px 4px", font: "400 13px Inter,sans-serif", color: DOC_MUTED, textAlign: "center" }}>{t}</div>;
const shortMoney = (v) => { const a = Math.abs(v); return (v < 0 ? "−" : "") + "R$ " + (a >= 1000 ? fmtN(a / 1000, a >= 10000 ? 0 : 1) + " mil" : fmtN(a, 0)); };

/* gráfico de barras (faturamento e gastos) com a linha do lucro, para papel */
function EvolutionPrintChart({ rows }) {
  const W = 700, H = 210, L = 64, R = 8, T = 12, B = 30;
  const hi = Math.max(1, ...rows.map((r) => Math.max(r.rev, r.out, r.profit)));
  const lo = Math.min(0, ...rows.map((r) => r.profit));
  const step = (() => { const raw = (hi - lo) / 4; const p = Math.pow(10, Math.floor(Math.log10(raw || 1))); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) || raw; })();
  const top = Math.ceil(hi / step) * step, bot = Math.floor(lo / step) * step;
  const y = (v) => T + ((top - v) / (top - bot || 1)) * (H - T - B);
  const slot = (W - L - R) / rows.length, bw = Math.min(22, slot * 0.32);
  const cx = (i) => L + slot * i + slot / 2;
  const ticks = []; for (let v = bot; v <= top + 0.001; v += step) ticks.push(v);
  const every = Math.ceil(rows.length / 14);
  return (
    <svg className="ev-pdf-chart" viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#9FB2B2" : "#E6EDED"} strokeWidth={v === 0 ? 1.2 : 1} /><text x={L - 6} y={y(v) + 3.5} textAnchor="end" style={{ font: "500 9.5px Inter,sans-serif", fill: DOC_MUTED }}>{shortMoney(v)}</text></g>)}
      {rows.map((r, i) => (
        <g key={r.k}>
          <rect x={cx(i) - bw - 1} y={y(Math.max(0, r.rev))} width={bw} height={Math.max(0, y(0) - y(Math.max(0, r.rev)))} rx="2" fill={DOC_FAT} opacity={r.partial ? 0.5 : 1} />
          <rect x={cx(i) + 1} y={y(Math.max(0, r.out))} width={bw} height={Math.max(0, y(0) - y(Math.max(0, r.out)))} rx="2" fill={DOC_GAS} opacity={r.partial ? 0.5 : 1} />
          {i % every === 0 || i === rows.length - 1 ? <text x={cx(i)} y={H - 12} textAnchor="middle" style={{ font: "600 10px Inter,sans-serif", fill: DOC_INK }}>{r.lb}{r.partial ? "*" : ""}</text> : null}
        </g>
      ))}
      {rows.length > 1 && <polyline points={rows.map((r, i) => `${cx(i)},${y(r.profit)}`).join(" ")} fill="none" stroke={DOC_LUC} strokeWidth="2" strokeLinejoin="round" />}
      {rows.map((r, i) => <circle key={r.k} cx={cx(i)} cy={y(r.profit)} r="3.6" fill={r.profit < 0 ? DOC_NEG : DOC_LUC} stroke="#fff" strokeWidth="1.2" />)}
    </svg>
  );
}

export function EvolutionDocBody() {
  const ctx = useApp();
  const { rows, full, best, worst, tot, avg } = evolutionData(ctx);
  const chartRows = rows.slice(-24);
  const leg = (c, t, round) => <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i style={{ width: 10, height: 10, borderRadius: round ? "50%" : 2, background: c, display: "inline-block" }} />{t}</span>;
  if (tot.rev <= 0 && tot.out <= 0) return docEmpty("Ainda não há vendas nem gastos para mostrar a evolução.");
  return (
    <div className="rep-pdf-evolucao">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 6 }}>
        {docKpi("Faturamento total", fmt(tot.rev), DOC_LUC, `${fmtN(rows.length)} ${rows.length === 1 ? "mês" : "meses"}`)}
        {docKpi("Lucro total", fmt(tot.profit), tot.profit >= 0 ? DOC_LUC : DOC_NEG, tot.rev > 0 ? `margem de ${fmtN((tot.profit / tot.rev) * 100, 0)}%` : "")}
        {docKpi("Média por mês", fmt(avg), DOC_INK, "faturamento nos meses fechados")}
        {best ? docKpi("Melhor mês", best.lb, DOC_LUC, `lucro ${fmt(best.profit)}`) : docKpi("Vendas", fmtN(tot.n), DOC_INK)}
      </div>
      {docH("Faturamento × gastos × lucro")}
      <div style={{ border: "1px solid " + DOC_LINE, borderRadius: 10, padding: "10px 10px 4px" }}>
        <EvolutionPrintChart rows={chartRows} />
        <div style={{ display: "flex", gap: 16, justifyContent: "center", font: "500 11px Inter,sans-serif", color: DOC_INK, padding: "2px 0 6px", flexWrap: "wrap" }}>
          {leg(DOC_FAT, "Faturamento")}{leg(DOC_GAS, "Gastos")}{leg(DOC_LUC, "Lucro", true)}
          {rows.some((r) => r.partial) ? <span style={{ color: DOC_MUTED }}>* mês atual, até hoje</span> : null}
          {rows.length > chartRows.length ? <span style={{ color: DOC_MUTED }}>gráfico com os últimos 24 meses</span> : null}
        </div>
      </div>
      {docH("Mês a mês")}
      <table className="ev-pdf-t" style={{ width: "100%", fontSize: 12 }}><thead><tr><th>Mês</th><th style={{ textAlign: "right" }}>Faturam.</th><th style={{ textAlign: "right" }}>Gastos</th><th style={{ textAlign: "right" }}>Lucro</th><th style={{ textAlign: "right" }}>Marg.</th><th style={{ textAlign: "center" }}>Vendas</th><th style={{ textAlign: "right" }}>Ticket</th></tr></thead>
        <tbody>
          {rows.slice().reverse().map((r) => {
            const isBest = best && r.k === best.k, isWorst = worst && worst !== best && r.k === worst.k;
            return (
              <tr key={r.k} style={isBest ? { background: "#E6F5F3" } : isWorst ? { background: "#FBECEC" } : undefined}>
                <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{r.lb}{r.partial ? <span style={{ fontWeight: 400, color: DOC_MUTED }}>*</span> : null}{isBest ? <span style={{ color: DOC_LUC }}> ★</span> : isWorst ? <span style={{ color: DOC_NEG }}> ▼</span> : null}</td>
                <td style={docNum}>{fmt(r.rev)}</td><td style={docNum}>{fmt(r.out)}</td>
                <td style={{ ...docNum, fontWeight: 600, color: r.profit < 0 ? DOC_NEG : DOC_LUC }}>{fmt(r.profit)}</td>
                <td style={docNum}>{r.margin == null ? "—" : fmtN(r.margin, 0) + "%"}</td>
                <td style={{ textAlign: "center" }}>{fmtN(r.n)}</td>
                <td style={docNum}>{r.n ? fmt(r.ticket) : "—"}</td>
              </tr>
            );
          })}
          <tr style={{ borderTop: "2px solid " + DOC_LINE }}>
            <td style={{ fontWeight: 700 }}>Total</td><td style={{ ...docNum, fontWeight: 700 }}>{fmt(tot.rev)}</td><td style={{ ...docNum, fontWeight: 700 }}>{fmt(tot.out)}</td>
            <td style={{ ...docNum, fontWeight: 700, color: tot.profit < 0 ? DOC_NEG : DOC_LUC }}>{fmt(tot.profit)}</td>
            <td style={docNum}>{tot.rev > 0 ? fmtN((tot.profit / tot.rev) * 100, 0) + "%" : "—"}</td><td style={{ textAlign: "center", fontWeight: 700 }}>{fmtN(tot.n)}</td><td style={docNum}>{tot.n ? fmt(tot.rev / tot.n) : "—"}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ marginTop: 10, font: "400 11px Inter,sans-serif", color: DOC_MUTED }}>{best ? <span style={{ color: DOC_LUC }}>★ melhor mês · </span> : null}{worst && worst !== best ? <span style={{ color: DOC_NEG }}>▼ mês mais fraco · </span> : null}{rows.some((r) => r.partial) ? "* mês atual, até hoje · " : ""}Gastos = tudo que sai das vendas até o lucro (custo das peças, gastos do dia a dia, custos fixos, desgaste das impressoras e taxas do cartão). É o mesmo cálculo do Resumo e do Financeiro.</div>
    </div>
  );
}

export function ChannelsDocBody({ from, to }) {
  const ctx = useApp();
  const { data } = ctx;
  const { sales, rows, total, named, bestCh, untagged } = channelsData(ctx, from, to);
  if (rows.length === 0) return docEmpty("Nenhuma venda concluída neste período.");
  const namedRev = named.reduce((s, r) => s + r.rev, 0);
  const colorOf = (r) => (r.name === "Sem canal" ? "#A9B8B8" : channelColor(data, r.name));
  return (
    <div className="rep-pdf-canais">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 6 }}>
        {docKpi("Vendas concluídas", fmtN(sales.length), DOC_INK)}
        {docKpi("Faturamento", fmt(total), DOC_LUC)}
        {docKpi("Canais usados", fmtN(named.length), DOC_INK, total > 0 ? `${fmtN((namedRev / total) * 100, 0)}% das vendas com canal` : "")}
        {bestCh ? docKpi("Canal que mais lucra", bestCh.name, DOC_LUC, `lucro bruto ${fmt(bestCh.gross)}`) : docKpi("Sem canal", fmtN(untagged.length), DOC_GAS, "vendas sem canal marcado")}
      </div>
      {docH("Divisão das vendas")}
      <div style={{ border: "1px solid " + DOC_LINE, borderRadius: 10, padding: "12px 14px", display: "grid", gap: 9 }}>
        {rows.map((r) => (
          <div key={r.name} className="ch-pdf-row" style={{ display: "grid", gridTemplateColumns: "130px 1fr 120px", alignItems: "center", gap: 10, font: "500 12px Inter,sans-serif", color: DOC_INK }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, color: r.name === "Sem canal" ? DOC_MUTED : DOC_INK }}><i style={{ width: 10, height: 10, borderRadius: 3, background: colorOf(r), display: "inline-block", flex: "none" }} />{r.name}</span>
            <span style={{ height: 12, background: "#EEF3F3", borderRadius: 99, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: (total ? Math.max(1.5, (r.rev / total) * 100) : 0) + "%", background: colorOf(r), borderRadius: 99 }} /></span>
            <span style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontSize: 11.5 }}>{fmt(r.rev)} <b style={{ color: DOC_MUTED, fontWeight: 600 }}>{total ? fmtN((r.rev / total) * 100, 0) : 0}%</b></span>
          </div>
        ))}
      </div>
      {docH("Detalhe por canal")}
      <table className="ch-pdf-t" style={{ width: "100%" }}><thead><tr><th>Canal</th><th style={{ textAlign: "center" }}>Vendas</th><th style={{ textAlign: "right" }}>Faturam.</th><th style={{ textAlign: "right" }}>% total</th><th style={{ textAlign: "right" }}>Ticket</th><th style={{ textAlign: "right" }}>Lucro bruto</th><th style={{ textAlign: "right" }}>Marg.</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td style={{ fontWeight: 600, color: r.name === "Sem canal" ? DOC_MUTED : DOC_INK }}>{r.name}</td>
              <td style={{ textAlign: "center" }}>{fmtN(r.n)}</td><td style={docNum}>{fmt(r.rev)}</td>
              <td style={docNum}>{total ? fmtN((r.rev / total) * 100, 0) + "%" : "—"}</td><td style={docNum}>{fmt(r.rev / r.n)}</td>
              <td style={{ ...docNum, color: r.gross < 0 ? DOC_NEG : DOC_LUC, fontWeight: 600 }}>{fmt(r.gross)}</td>
              <td style={docNum}>{r.rev > 0 ? fmtN((r.gross / r.rev) * 100, 0) + "%" : "—"}</td>
            </tr>
          ))}
          <tr style={{ borderTop: "2px solid " + DOC_LINE }}>
            <td style={{ fontWeight: 700 }}>Total</td><td style={{ textAlign: "center", fontWeight: 700 }}>{fmtN(sales.length)}</td><td style={{ ...docNum, fontWeight: 700 }}>{fmt(total)}</td><td style={docNum}>100%</td>
            <td style={docNum}>{sales.length ? fmt(total / sales.length) : "—"}</td><td style={{ ...docNum, fontWeight: 700 }}>{fmt(rows.reduce((s, r) => s + r.gross, 0))}</td>
            <td style={docNum}>{total > 0 ? fmtN((rows.reduce((s, r) => s + r.gross, 0) / total) * 100, 0) + "%" : "—"}</td>
          </tr>
        </tbody>
      </table>
      {bestCh && <div style={{ marginTop: 12, font: "400 12px Inter,sans-serif", color: DOC_INK }}>💡 O canal que mais deixa lucro é <b>{bestCh.name}</b>: {fmt(bestCh.gross)} de lucro bruto em {fmtN(bestCh.n)} venda{bestCh.n === 1 ? "" : "s"}.</div>}
      {untagged.length > 0 && <div style={{ marginTop: 8, font: "400 11.5px Inter,sans-serif", color: "#B35A00" }}>{fmtN(untagged.length)} venda{untagged.length === 1 ? "" : "s"} do período {untagged.length === 1 ? "está" : "estão"} sem canal marcado. Dá para marcar na tela Relatórios → Canais.</div>}
      <div style={{ marginTop: 8, font: "400 11px Inter,sans-serif", color: DOC_MUTED }}>Lucro bruto = preço de venda menos o custo da peça (sem custos fixos e outros gastos).</div>
    </div>
  );
}
