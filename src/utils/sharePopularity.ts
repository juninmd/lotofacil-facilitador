import type { LotofacilResult } from '../game';
import { drawFeatures, fitRidge, predictRidge, type RidgeModel } from './popularityFeatures';

// Popularidade com FORMA (rodada 6). Além das 25 dezenas, o nº de pares consecutivos
// do jogo muda muito quanta gente divide o 14/15: jogos "espalhados" (≤ 6 pares) dividem
// ~90% mais, e o efeito satura em 10 pares (11+ não ajuda mais; o linear extrapolava).
// Por isso a forma entra como faixas (dummies), não como reta. Referência: 8 pares.

const N = 25;
const LAMBDA = 5;

const pairsOf = (ticket: number[]) => drawFeatures(ticket, [])[1];

// Faixas de pares: ≤6, 7, 9, ≥10 (8 é a referência, a mais comum).
const design = (ticket: number[]): number[] => {
  const x = new Array(N).fill(0);
  for (const n of ticket) if (n >= 1 && n <= N) x[n - 1] = 1;
  const p = pairsOf(ticket);
  return [...x, p <= 6 ? 1 : 0, p === 7 ? 1 : 0, p === 9 ? 1 : 0, p >= 10 ? 1 : 0];
};

const logRatio = (g: LotofacilResult): number => {
  const w = (f: number) => g.listaRateioPremio?.find((r) => r.faixa === f)?.numeroDeGanhadores ?? 0;
  return w(2) > 0 && w(5) > 0 ? Math.log(w(2) / w(5)) : NaN;
};

export type ShareModel = RidgeModel;

/** Ajusta só com `games` (o passado do alvo). Sem rateio utilizável → modelo nulo. */
export const fitShareModel = (games: LotofacilResult[]): ShareModel =>
  fitRidge(
    games.filter((g) => g.listaDezenas.length === 15)
      .map((g) => ({ x: design(g.listaDezenas), y: logRatio(g) }))
      .filter((r) => Number.isFinite(r.y)),
    LAMBDA,
  );

/** log do nº relativo de ganhadores que dividiriam 14/15 com este jogo de 15 dezenas. */
export const shareScore = (m: ShareModel, ticket: number[]): number =>
  m.coef.length === 0 ? 0 : predictRidge(m, design(ticket));

const combos = (items: number[], k: number): number[][] =>
  k === 0 ? [[]] : items.length < k ? [] :
    [...combos(items.slice(1), k - 1).map((c) => [items[0], ...c]), ...combos(items.slice(1), k)];

/**
 * VPE-R2 (pré-registrado, k = 15): as 10 dezenas de maior p̂ ficam; entre as C(10,5) = 252
 * escolhas das 5 seguintes do ranking, a que MENOS divide o prêmio (dezenas + forma).
 * Empate → maior Σp̂. É o VPE-R da rodada 5 com a forma do jogo no critério.
 */
export const shapeAwarePick = (probs: ArrayLike<number>, m: ShareModel): number[] => {
  const rank = Array.from({ length: N }, (_, i) => i + 1).sort((a, b) => probs[b - 1] - probs[a - 1] || a - b);
  const keep = rank.slice(0, 10);
  const sumP = (t: number[]) => t.reduce((a, n) => a + probs[n - 1], 0);
  let best: number[] = [], bestScore = Infinity;
  for (const c of combos(rank.slice(10, 20), 5)) {
    const t = [...keep, ...c];
    const s = shareScore(m, t);
    if (s < bestScore - 1e-12 || (Math.abs(s - bestScore) <= 1e-12 && sumP(t) > sumP(best))) { best = t; bestScore = s; }
  }
  return best.sort((a, b) => a - b);
};

/** Pares consecutivos (n e n+1) do jogo: a forma mais acionável para a disputa do prêmio. */
export const consecutivePairs = (ticket: number[]): number => pairsOf(ticket);

const choose = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};

const shapeDummies = (pairs: number): number[] =>
  [pairs <= 6 ? 1 : 0, pairs === 7 ? 1 : 0, pairs === 9 ? 1 : 0, pairs >= 10 ? 1 : 0];

/**
 * Vetor esperado de um jogo de 15 dezenas sorteado uniformemente entre C(25,15).
 * Sequências com k padrões em r blocos de 1s: C(k-1, r-1) · C(n-k+1, r); pares = k - r.
 */
const averageDesign = (): number[] => {
  const n = N, k = 15, total = choose(n, k);
  const shape = [0, 0, 0, 0];
  for (let runs = 1; runs <= n - k + 1; runs++) {
    const count = choose(k - 1, runs - 1) * choose(n - k + 1, runs);
    const d = shapeDummies(k - runs);
    for (let j = 0; j < 4; j++) shape[j] += (count / total) * d[j];
  }
  return [...new Array(N).fill(k / N), ...shape];
};

const AVERAGE_DESIGN = averageDesign();

/** Quanto o prêmio de um jogo de 15 dezenas seria dividido vs um jogo médio (dezenas + forma). */
export const shareVsAverageShape = (m: ShareModel, ticket: number[]): number => {
  if (ticket.length !== 15 || m.coef.length === 0) return 0;
  const x = design(ticket);
  const delta = x.reduce((a, v, j) => a + m.coef[j] * (v - AVERAGE_DESIGN[j]), 0);
  return Math.exp(delta) - 1;
};

/** Troca de uma dezena que mais reduz a divisão considerando dezenas + forma, ou null se não melhora. */
export const bestSwapShape = (m: ShareModel, ticket: number[]): { out: number; in: number } | null => {
  if (ticket.length !== 15 || m.coef.length === 0) return null;
  const has = new Set(ticket);
  const missing = Array.from({ length: N }, (_, i) => i + 1).filter((n) => !has.has(n));
  const base = shareScore(m, ticket);
  let best: { out: number; in: number; score: number } | null = null;
  for (const out of ticket) {
    for (const inn of missing) {
      const s = shareScore(m, ticket.map((n) => (n === out ? inn : n)));
      if (s < base - 1e-12 && (!best || s < best.score - 1e-12)) best = { out, in: inn, score: s };
    }
  }
  return best ? { out: best.out, in: best.in } : null;
};
