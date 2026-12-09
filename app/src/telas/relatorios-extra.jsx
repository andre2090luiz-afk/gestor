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
      {channelsOf(data).map((c) => (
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
        <div className="mf-say">💡 O que mais pesou foi <b>{biggest.label.toLowerCase()}</b>: {fmt(biggest.v)}, ou {fmtN((biggest.v / rp.rev) * 100, 0)}% do que entrou.{profit < 0 ? <> Para empatar, faltaram <b>{fmt(-profit)}</b> em vendas com a mesma margem das peças, ou gastos menores.</> : null}</div>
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
export function EvolutionPanel() {
  const { clampRange, data, isDone, isSale, monthDays, realProfit } = useApp();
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
export function ChannelsPanel({ from, to }) {
  const { cliMap, data, isDone, isSale, projName, saveItem } = useApp();
  const inR = (d) => d && d >= from && d <= to;
  const sales = data.orders.filter((o) => isDone(o) && isSale(o) && inR(o.date));
  const m = {};
  sales.forEach((o) => { const c = orderChannel(o, data.quotes) || "Sem canal"; if (!m[c]) m[c] = { name: c, n: 0, rev: 0, gross: 0 }; m[c].n += 1; m[c].rev += num(o.price); m[c].gross += num(o.price) - num(o.cost); });
  const rows = Object.values(m).sort((a, b) => (a.name === "Sem canal") - (b.name === "Sem canal") || b.rev - a.rev);
  const total = rows.reduce((s, r) => s + r.rev, 0);
  const named = rows.filter((r) => r.name !== "Sem canal");
  const bestCh = named.slice().sort((a, b) => b.gross - a.gross)[0];
  const untagged = sales.filter((o) => !orderChannel(o, data.quotes)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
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
