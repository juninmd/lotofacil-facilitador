import { vpeProbs } from '../utils/intl/lottery';
import { MEGA } from './rules';
import { numberStats, toDraws, type MegaResult } from './history';

// Geradores da Mega-Sena. Todos recebem o histórico (mais novo primeiro) e um
// RNG injetado, para o benchmark ser reprodutível e os testes determinísticos.
// Nenhum muda a chance de acertar num sorteio uniforme; o benchmark mede isso.

export type Rng = () => number;
export type MegaAlgorithmId = 'vpe' | 'hot' | 'late' | 'balanced' | 'contrarian' | 'random';

export interface MegaAlgorithm {
  id: MegaAlgorithmId;
  label: string;
  hint: string;
  run: (history: MegaResult[], quantity: number, rng?: Rng) => number[];
}

const RECENT = 100;
const ALL = Array.from({ length: MEGA.n }, (_, i) => i + 1);
const asc = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

export const sample = (pool: number[], q: number, rng: Rng): number[] => {
  const p = [...pool];
  for (let i = 0; i < q; i++) { const j = i + Math.floor(rng() * (p.length - i)); [p[i], p[j]] = [p[j], p[i]]; }
  return asc(p.slice(0, q));
};

/** Top-q por score, desempate aleatório (evita sempre os menores números). */
const topBy = (score: (n: number) => number, q: number, rng: Rng): number[] =>
  asc(ALL.map((n) => ({ n, s: score(n), t: rng() })).sort((a, b) => b.s - a.s || a.t - b.t).slice(0, q).map((x) => x.n));

const vpe: MegaAlgorithm['run'] = (h, q, rng = Math.random) => {
  const { probs } = vpeProbs(toDraws(h), MEGA);
  return topBy((n) => probs[n - 1], q, rng);
};

const hot: MegaAlgorithm['run'] = (h, q, rng = Math.random) => {
  const { rows } = numberStats(h, RECENT);
  return topBy((n) => rows[n - 1].count, q, rng);
};

const late: MegaAlgorithm['run'] = (h, q, rng = Math.random) => {
  const { rows } = numberStats(h, h.length);
  return topBy((n) => rows[n - 1].delay, q, rng);
};

const oddCount = (xs: number[]) => xs.filter((n) => n % 2).length;
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Faixa central (10%–90%) da soma e da paridade dos sorteios reais, escalada para q dezenas. */
const balanced: MegaAlgorithm['run'] = (h, q, rng = Math.random) => {
  const sums = h.slice(0, 500).map((g) => sumOf(g.listaDezenas)).sort((a, b) => a - b);
  const scale = q / MEGA.k;
  const lo = (sums[Math.floor(sums.length * 0.1)] ?? 0) * scale, hi = (sums[Math.floor(sums.length * 0.9)] ?? Infinity) * scale;
  const half = q / 2, tol = Math.max(1, Math.round(q / 6));
  for (let tries = 0; tries < 2000; tries++) {
    const pick = sample(ALL, q, rng), s = sumOf(pick);
    if (s >= lo && s <= hi && Math.abs(oddCount(pick) - half) <= tol) return pick;
  }
  return sample(ALL, q, rng);
};

/**
 * Anti-multidão: muita gente joga datas (1–31) e sequências. Não muda a chance
 * de acertar, só reduz quantos dividem o prêmio SE acertar. Exige ≥ metade
 * acima de 31 e no máximo 1 par de consecutivos.
 */
const contrarian: MegaAlgorithm['run'] = (_h, q, rng = Math.random) => {
  for (let tries = 0; tries < 2000; tries++) {
    const pick = sample(ALL, q, rng);
    const high = pick.filter((n) => n > 31).length;
    const runs = pick.filter((n, i) => pick[i + 1] === n + 1).length;
    if (high >= Math.ceil(q / 2) && runs <= 1) return pick;
  }
  return sample(ALL, q, rng);
};

const random: MegaAlgorithm['run'] = (_h, q, rng = Math.random) => sample(ALL, q, rng);

export const MEGA_ALGORITHMS: MegaAlgorithm[] = [
  { id: 'vpe', label: 'VPE (viés persistente)', hint: 'Bayes empírico no histórico todo', run: vpe },
  { id: 'hot', label: 'Quentes', hint: `Mais sorteadas nos últimos ${RECENT}`, run: hot },
  { id: 'late', label: 'Atrasadas', hint: 'Há mais tempo sem sair', run: late },
  { id: 'balanced', label: 'Padrões reais', hint: 'Soma e pares/ímpares típicos', run: balanced },
  { id: 'contrarian', label: 'Menos disputado', hint: 'Foge de datas e sequências', run: contrarian },
  { id: 'random', label: 'Surpresinha', hint: 'Uniforme, a referência', run: random },
];

export const findMegaAlgorithm = (id: MegaAlgorithmId): MegaAlgorithm =>
  MEGA_ALGORITHMS.find((a) => a.id === id) ?? MEGA_ALGORITHMS[0];
