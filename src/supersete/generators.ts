import { vpeProbs } from '../utils/intl/lottery';
import { columnDraws, columnStats, type SuperResult } from './history';
import { COLUMNS, DIGITS, layoutFor } from './rules';

// Geradores do Super Sete: cada coluna é um sorteio independente de 1 em 10.
// Devolvem, por coluna, os dígitos marcados (ordenados). RNG injetado para o
// benchmark ser reprodutível. Nenhum muda a chance num sorteio uniforme.

export type Rng = () => number;
export type SuperAlgorithmId = 'vpe' | 'hot' | 'late' | 'random';
export interface SuperAlgorithm { id: SuperAlgorithmId; label: string; hint: string; run: (h: SuperResult[], marks: number, rng?: Rng) => number[][] }

const RECENT = 100;
const DIGIT_LIST = Array.from({ length: DIGITS }, (_, d) => d);

/** Top-c dígitos por coluna segundo `score`, desempate aleatório. */
const byScore = (score: (column: number, digit: number) => number, marks: number, rng: Rng): number[][] =>
  layoutFor(marks).map((c, col) => DIGIT_LIST.map((d) => ({ d, s: score(col, d), t: rng() }))
    .sort((a, b) => b.s - a.s || a.t - b.t).slice(0, c).map((x) => x.d).sort((a, b) => a - b));

const vpe: SuperAlgorithm['run'] = (h, marks, rng = Math.random) => {
  const probs = Array.from({ length: COLUMNS }, (_, col) => vpeProbs(columnDraws(h, col), { id: 'col', n: DIGITS, k: 1 }).probs);
  return byScore((col, d) => probs[col][d], marks, rng);
};

const hot: SuperAlgorithm['run'] = (h, marks, rng = Math.random) => {
  const s = columnStats(h, RECENT);
  return byScore((col, d) => s[col][d].count, marks, rng);
};

const late: SuperAlgorithm['run'] = (h, marks, rng = Math.random) => {
  const s = columnStats(h, h.length);
  return byScore((col, d) => s[col][d].delay, marks, rng);
};

const random: SuperAlgorithm['run'] = (_h, marks, rng = Math.random) => byScore(() => 0, marks, rng);

export const SUPER_ALGORITHMS: SuperAlgorithm[] = [
  { id: 'vpe', label: 'VPE (viés persistente)', hint: 'Bayes empírico por coluna', run: vpe },
  { id: 'hot', label: 'Quentes', hint: `Mais sorteados nos últimos ${RECENT}`, run: hot },
  { id: 'late', label: 'Atrasados', hint: 'Há mais tempo sem sair', run: late },
  { id: 'random', label: 'Surpresinha', hint: 'Uniforme, a referência', run: random },
];

export const findSuperAlgorithm = (id: SuperAlgorithmId): SuperAlgorithm =>
  SUPER_ALGORITHMS.find((a) => a.id === id) ?? SUPER_ALGORITHMS[0];

/**
 * Vários jogos distintos. Geradores determinísticos repetiriam a aposta: as
 * variações sorteiam, em cada coluna, entre os 3 dígitos mais bem colocados
 * (todos os 10 quando a aposta já usa 2 ou mais por coluna).
 */
export const superBatch = (algo: SuperAlgorithm, h: SuperResult[], marks: number, count: number, rng: Rng = Math.random): number[][][] => {
  const first = algo.run(h, marks, rng);
  const pool = marks < 2 * COLUMNS ? algo.run(h, 3 * COLUMNS, rng) : Array.from({ length: COLUMNS }, () => DIGIT_LIST);
  const out = new Map([[JSON.stringify(first), first]]);
  while (out.size < count) {
    const ticket = layoutFor(marks).map((c, col) => pool[col].map((d) => ({ d, t: rng() })).sort((a, b) => a.t - b.t).slice(0, c).map((x) => x.d).sort((a, b) => a - b));
    out.set(JSON.stringify(ticket), ticket);
  }
  return [...out.values()];
};
