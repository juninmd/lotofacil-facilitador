import { it, expect } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { corrZ } from '../utils/weekly/corr';
import { mulberry32 } from '../utils/mc/rng';
import { SHARE_WEIGHT, spreadBatch } from '../utils/spread';
import { MEGA } from './catalog';
import { findAlgorithm, sample } from './generators';
import { prizeRuleOf } from './batchChance';
import { fitFromObserved, observedPopularity, shareScore, type ShareModel } from './sharePopularity';
import type { GameResult } from './spec';

// Rodada 8: o rateio da quadra prevê quantos dividem a sena? Walk-forward, só com o passado.
//   npx vitest run --config vitest.backtest.config.ts src/games/share

const START = 400, REFIT = 25;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

it('mega-sena: popularidade pela quadra, prova na quina e na sena', () => {
  const s = MEGA;
  const history = (JSON.parse(readFileSync(`src/data/${s.id}-history.json`, 'utf8')) as GameResult[]).sort((a, b) => b.numero - a.numero);
  const obs = observedPopularity(s, history);
  const rows: { p: number; y: number; vol: number; w: Record<number, number> }[] = [];
  let model: ShareModel | null = null;
  const picks: number[] = [], spread: number[] = [], random: number[] = [];
  for (let i = START; i < obs.length; i++) {
    if ((i - START) % REFIT === 0) model = fitFromObserved(s, obs.slice(0, i));
    const { game, y } = obs[i];
    const tier = (f: number) => game.listaRateioPremio.find((r) => r.faixa === f);
    const t4 = tier(3)!;
    // Apostas ∝ total pago na quadra ÷ preço; exp(y)/ganhadores dá o volume sem a popularidade.
    rows.push({ p: shareScore(model!, game.listaDezenas), y, vol: t4.numeroDeGanhadores / Math.exp(y), w: { 1: tier(1)?.numeroDeGanhadores ?? 0, 2: tier(2)?.numeroDeGanhadores ?? 0 } });
  }
  for (let i = 0; i < 100; i++) {
    const rng = mulberry32(i);
    const first = findAlgorithm('contrarian').run(s, history, 6, rng);
    picks.push(shareScore(model!, first));
    random.push(shareScore(model!, sample(Array.from({ length: 60 }, (_, j) => j + 1), 6, rng)));
    spread.push(...spreadBatch({ rule: prizeRuleOf(s), first, count: 10, rng, cost: (t) => SHARE_WEIGHT * shareScore(model!, t) }).map((t) => shareScore(model!, t)));
  }
  const half = Math.floor(rows.length / 2);
  const slices = [rows, rows.slice(0, half), rows.slice(half)];
  const cell = (f: (r: typeof rows) => string) => slices.map(f).join(' | ');
  const r4 = (r: typeof rows) => { const c = corrZ(r.map((x) => x.p), r.map((x) => x.y)); return `${c.r.toFixed(3)} (z ${c.z.toFixed(1)})`; };
  const resid = (f: number) => (r: typeof rows) => {
    const c = r.reduce((a, x) => a + x.w[f], 0) / r.reduce((a, x) => a + x.vol, 0);
    return corrZ(r.map((x) => x.p), r.map((x) => (x.w[f] - c * x.vol) / Math.sqrt(c * x.vol))).z.toFixed(1);
  };
  const ratio = (f: number, lo: number, hi: number) => (r: typeof rows) => {
    const c = r.reduce((a, x) => a + x.w[f], 0) / r.reduce((a, x) => a + x.vol, 0);
    const part = [...r].sort((a, b) => a.p - b.p).slice(Math.floor(lo * r.length), Math.floor(hi * r.length));
    return (part.reduce((a, x) => a + x.w[f], 0) / (c * part.reduce((a, x) => a + x.vol, 0))).toFixed(2);
  };
  const final = fitFromObserved(s, obs)!;
  const order = final.coef.slice(0, s.n).map((c, i) => ({ n: i + 1, c })).sort((a, b) => a.c - b.c);
  const list = (v: typeof order) => v.map((x) => `${x.n} (${x.c >= 0 ? '+' : '−'}${Math.abs((Math.exp(x.c) - 1) * 100).toFixed(0)}%)`).join(', ');
  const pct = (v: number[]) => `${((mean(v.map(Math.exp)) / mean(random.map(Math.exp)) - 1) * 100).toFixed(0)}%`;
  const date = new Date().toISOString().slice(0, 10);
  const md = [
    `# Disputa do prêmio na ${s.label} — ${date}`, '',
    `Base: concurso ${history[0].numero}; ${rows.length} alvos walk-forward (reajuste a cada ${REFIT}). O modelo vê só o rateio da quadra de concursos passados.`, '',
    '| Medida fora da amostra | Total | Metade antiga | Metade recente |', '|---|---:|---:|---:|',
    `| r previsto × popularidade na quadra | ${cell(r4)} |`,
    `| Prevê ganhadores da quina, z | ${cell(resid(2))} |`,
    `| **Prevê ganhadores da sena, z** | ${cell(resid(1))} |`,
    ...[0, 1, 2, 3, 4].map((q) => `| Ganhadores da sena, real ÷ esperado, quintil ${q + 1}${q === 0 ? ' (menos disputado)' : ''} | ${cell(ratio(1, q / 5, (q + 1) / 5))} |`),
    `| Idem, 10% menos disputados | ${cell(ratio(1, 0, 0.1))} |`,
    '', `Menos marcadas: ${list(order.slice(0, 15))}.`, '', `Mais marcadas: ${list([...order].reverse().slice(0, 15))}.`, '',
    `Par consecutivo no jogo: ${((Math.exp(final.coef[s.n]) - 1) * 100).toFixed(0)}% de disputa.`, '',
    `Disputa prevista contra surpresinha: gerador "menos disputado" ${pct(picks)}; lote espalhado de 10 jogos ${pct(spread)}.`, '',
  ].join('\n');
  mkdirSync('docs/benchmarks', { recursive: true });
  writeFileSync(`docs/benchmarks/${s.id}-disputa-${date}.md`, md);
  console.log(md);
  expect(rows.length).toBeGreaterThan(2000);
}, 3_600_000);
