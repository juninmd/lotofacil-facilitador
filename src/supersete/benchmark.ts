import { mulberry32 } from '../utils/mc/rng';
import { passesGoldenBar, type BenchResult } from '../games/benchmark';
import type { SuperAlgorithm } from './generators';
import type { SuperResult } from './history';
import { COLUMNS, DIGITS, PRIZE_HITS, expectedHits, hitVariance, layoutFor, ticketCost } from './rules';

// Walk-forward sem lookahead, igual ao das outras loterias: cada alvo só vê o
// passado, RNG semeado por concurso, z contra a soma de Bernoullis das colunas.

export const columnHits = (pick: number[][], draw: number[]): number => pick.filter((digits, c) => digits.includes(draw[c])).length;

/** Prêmio real de uma aposta simples com `hits` colunas certas (faixa 1 = 7 colunas). */
export const superPrizeFor = (g: SuperResult, hits: number): number =>
  PRIZE_HITS.includes(hits) ? g.listaRateioPremio?.find((p) => p.faixa === COLUMNS + 1 - hits)?.valorPremio ?? 0 : 0;

const z = (hits: number[], layout: number[]): number => {
  if (!hits.length) return 0;
  const avg = hits.reduce((a, b) => a + b, 0) / hits.length;
  return +((avg - expectedHits(layout)) / Math.sqrt(hitVariance(layout) / hits.length)).toFixed(2);
};

export const evaluateSuper = (history: SuperResult[], algo: SuperAlgorithm, targets: number, marks = COLUMNS, seed = 2026, minTrain = 50): BenchResult => {
  const layout = layoutFor(marks), limit = Math.max(0, Math.min(targets, history.length - minTrain));
  const hits: number[] = [];
  let prize = 0;
  for (let i = 0; i < limit; i++) {
    const target = history[i];
    const h = columnHits(algo.run(history.slice(i + 1), marks, mulberry32(seed + target.numero)), target.listaDezenas);
    hits.push(h);
    if (marks === COLUMNS) prize += superPrizeFor(target, h);
  }
  const n = hits.length, half = Math.floor(n / 2);
  return {
    id: algo.id, quantity: marks, targets: n,
    avgHits: n ? +(hits.reduce((a, b) => a + b, 0) / n).toFixed(4) : 0,
    expected: +expectedHits(layout).toFixed(4),
    z: z(hits, layout), zNew: z(hits.slice(0, half), layout), zOld: z(hits.slice(half), layout),
    pPrize: n ? +(hits.filter((h) => PRIZE_HITS.includes(h)).length / n).toFixed(5) : 0,
    best: n ? Math.max(...hits) : 0,
    returnPerReal: marks === COLUMNS && n ? +(prize / (n * ticketCost(marks))).toFixed(4) : 0,
  };
};

/** χ² dos dígitos de cada coluna, com p-valor Monte Carlo contra colunas uniformes do mesmo tamanho. */
export const columnChi2 = (history: SuperResult[], sims = 200, seed = 1): { column: number; chi2: number; p: number }[] => {
  const n = history.length, e = n / DIGITS, rng = mulberry32(seed);
  const chi2 = (counts: number[]) => counts.reduce((a, c) => a + (c - e) ** 2 / e, 0);
  const nulls = Array.from({ length: sims }, () => {
    const counts = new Array<number>(DIGITS).fill(0);
    for (let i = 0; i < n; i++) counts[Math.floor(rng() * DIGITS)]++;
    return chi2(counts);
  });
  return Array.from({ length: COLUMNS }, (_, c) => {
    const counts = new Array<number>(DIGITS).fill(0);
    for (const g of history) counts[g.listaDezenas[c]]++;
    const obs = chi2(counts);
    return { column: c + 1, chi2: +obs.toFixed(2), p: +((1 + nulls.filter((v) => v >= obs).length) / (sims + 1)).toFixed(3) };
  });
};

export const superMarkdown = (date: string, lastContest: number, rows: BenchResult[], chi: { column: number; chi2: number; p: number }[], vpeZ: number[]): string => [
  `# Benchmark Super Sete — ${date}`,
  '',
  `Base: concurso ${lastContest}. Walk-forward sem lookahead; z contra a soma de Bernoullis (aposta de 7: média ${expectedHits(layoutFor(COLUMNS))} colunas).`,
  '',
  '| Gerador | Números | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.id} | ${r.quantity} | ${r.targets} | ${r.avgHits} | ${r.z} | ${r.zOld} | ${r.zNew} | ${(r.pPrize * 100).toFixed(2)}% | ${r.returnPerReal || '—'} | ${passesGoldenBar(r) ? 'sim' : 'não'} |`),
  '',
  '## Perícia por coluna (χ² com 9 g.l., p Monte Carlo; VPE walk-forward z)',
  '',
  '| Coluna | χ² | p | VPE z |',
  '|---|---|---|---|',
  ...chi.map((c, i) => `| ${c.column} | ${c.chi2} | ${c.p} | ${vpeZ[i].toFixed(2)} |`),
  '',
].join('\n');
