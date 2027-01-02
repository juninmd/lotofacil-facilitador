import { vpeProbs } from '../utils/intl/lottery';
import { shareModelOf, shareScore } from './sharePopularity';
import { numberStats, toDraws } from './history';
import type { GameResult, GameSpec } from './spec';

// Geradores de qualquer loteria "k de n". Todos recebem o spec, o histórico
// (mais novo primeiro) e um RNG injetado, para o benchmark ser reprodutível e
// os testes determinísticos. Nenhum muda a chance num sorteio uniforme; o
// benchmark mede isso.

export type Rng = () => number;
export type AlgorithmId = 'vpe' | 'hot' | 'late' | 'balanced' | 'contrarian' | 'random';

export interface GameAlgorithm {
  id: AlgorithmId;
  label: string;
  hint: string;
  run: (s: GameSpec, history: GameResult[], quantity: number, rng?: Rng) => number[];
}

const RECENT = 100;
/** Datas (1–31): muita gente joga aniversários, então elas dividem mais o prêmio. */
const DATE_CUT = 31;
const CANDIDATES = 300;
const allOf = (s: GameSpec): number[] => Array.from({ length: s.n }, (_, i) => i + 1);
const asc = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

export const sample = (pool: number[], q: number, rng: Rng): number[] => {
  const p = [...pool];
  for (let i = 0; i < q; i++) { const j = i + Math.floor(rng() * (p.length - i)); [p[i], p[j]] = [p[j], p[i]]; }
  return asc(p.slice(0, q));
};

/** Top-q por score, desempate aleatório (evita sempre os menores números). */
const topBy = (s: GameSpec, score: (n: number) => number, q: number, rng: Rng): number[] =>
  asc(allOf(s).map((n) => ({ n, s: score(n), t: rng() })).sort((a, b) => b.s - a.s || a.t - b.t).slice(0, q).map((x) => x.n));

const vpe: GameAlgorithm['run'] = (s, h, q, rng = Math.random) => {
  const { probs } = vpeProbs(toDraws(h), s);
  return topBy(s, (n) => probs[n - 1], q, rng);
};

const hot: GameAlgorithm['run'] = (s, h, q, rng = Math.random) => {
  const { rows } = numberStats(h, RECENT, s.n);
  return topBy(s, (n) => rows[n - 1].count, q, rng);
};

const late: GameAlgorithm['run'] = (s, h, q, rng = Math.random) => {
  const { rows } = numberStats(h, h.length, s.n);
  return topBy(s, (n) => rows[n - 1].delay, q, rng);
};

const oddCount = (xs: number[]) => xs.filter((n) => n % 2).length;
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Faixa central (10%–90%) da soma e da paridade dos sorteios reais, escalada para q dezenas. */
const balanced: GameAlgorithm['run'] = (s, h, q, rng = Math.random) => {
  const sums = h.slice(0, 500).map((g) => sumOf(g.listaDezenas)).sort((a, b) => a - b);
  const scale = q / s.k;
  const lo = (sums[Math.floor(sums.length * 0.1)] ?? 0) * scale, hi = (sums[Math.floor(sums.length * 0.9)] ?? Infinity) * scale;
  const half = q / 2, tol = Math.max(1, Math.round(q / 6));
  for (let tries = 0; tries < 2000; tries++) {
    const pick = sample(allOf(s), q, rng), sum = sumOf(pick);
    if (sum >= lo && sum <= hi && Math.abs(oddCount(pick) - half) <= tol) return pick;
  }
  return sample(allOf(s), q, rng);
};

/**
 * Anti-multidão: muita gente joga datas (1–31) e sequências. Não muda a chance
 * de acertar, só reduz quantos dividem o prêmio SE acertar. Exige ≥ metade
 * acima de 31 (quando o volante tem) e não mais pares de consecutivos que a
 * média do acaso, q(q−1)/n, com mínimo de 1.
 */
const contrarian: GameAlgorithm['run'] = (s, h, q, rng = Math.random) => {
  // Com popularidade medida no rateio, vale o dado; sorteia entre candidatos para cada pessoa sair com um jogo diferente.
  const model = shareModelOf(s, h);
  if (model) {
    const pool = Array.from({ length: CANDIDATES }, () => sample(allOf(s), q, rng));
    return pool.reduce((a, b) => (shareScore(model, b) < shareScore(model, a) ? b : a));
  }
  const needHigh = Math.min(Math.ceil(q / 2), Math.max(0, s.n - DATE_CUT));
  const maxRuns = Math.max(1, Math.floor((q * (q - 1)) / s.n));
  for (let tries = 0; tries < 2000; tries++) {
    const pick = sample(allOf(s), q, rng);
    const high = pick.filter((n) => n > DATE_CUT).length;
    const runs = pick.filter((n, i) => pick[i + 1] === n + 1).length;
    if (high >= needHigh && runs <= maxRuns) return pick;
  }
  return sample(allOf(s), q, rng);
};

const random: GameAlgorithm['run'] = (s, _h, q, rng = Math.random) => sample(allOf(s), q, rng);

export const ALGORITHMS: GameAlgorithm[] = [
  { id: 'vpe', label: 'VPE (viés persistente)', hint: 'Bayes empírico no histórico todo', run: vpe },
  { id: 'hot', label: 'Quentes', hint: `Mais sorteadas nos últimos ${RECENT}`, run: hot },
  { id: 'late', label: 'Atrasadas', hint: 'Há mais tempo sem sair', run: late },
  { id: 'balanced', label: 'Padrões reais', hint: 'Soma e pares/ímpares típicos', run: balanced },
  { id: 'contrarian', label: 'Menos disputado', hint: 'Foge do que mais gente marca', run: contrarian },
  { id: 'random', label: 'Surpresinha', hint: 'Uniforme, a referência', run: random },
];

export const findAlgorithm = (id: AlgorithmId): GameAlgorithm =>
  ALGORITHMS.find((a) => a.id === id) ?? ALGORITHMS[0];
