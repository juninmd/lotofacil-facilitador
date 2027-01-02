import { fitRidge, type RidgeModel } from '../utils/popularityFeatures';
import type { GameResult, GameSpec } from './spec';

// Quanta gente marca cada dezena, lido do rateio. O valor TOTAL de uma faixa é uma fração fixa da
// arrecadação, então prêmio individual baixo = muita gente acertou = dezenas populares:
//   −log(prêmio da faixa) = −log(arrecadação por aposta) + popularidade do sorteio
// A 1ª parcela só muda com o preço da aposta: sai com a mediana dos concursos anteriores.

const LAMBDA = 5;
const WINDOW = 100;
const WARMUP = 30;
/** Abaixo deste quantil das previsões o modelo extrapola: jogos mais "raros" empatam. */
const FLOOR_QUANTILE = 0.05;

export interface ShareModel extends RidgeModel { k: number; floor: number }

/** Dezenas + pares consecutivos da aposta de q dezenas, na média das C(q,k) apostas simples que ela contém. */
export const shareDesign = (n: number, k: number, ticket: number[]): number[] => {
  const q = ticket.length, has = new Set(ticket);
  const x = new Array<number>(n + 1).fill(0);
  for (const t of ticket) x[t - 1] = k / q;
  x[n] = ticket.filter((t) => has.has(t + 1)).length * ((k * (k - 1)) / (q * (q - 1)));
  return x;
};

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Popularidade observada por concurso, do mais antigo ao mais novo; só olha para trás. */
export const observedPopularity = (s: GameSpec, history: GameResult[]): { game: GameResult; y: number }[] => {
  const rows = [...history].sort((a, b) => a.numero - b.numero).flatMap((game) => {
    const tier = game.listaRateioPremio?.find((r) => r.faixa === s.shareTier);
    return tier && tier.numeroDeGanhadores > 0 && tier.valorPremio > 0 ? [{ game, raw: -Math.log(tier.valorPremio) }] : [];
  });
  return rows.map(({ game, raw }, i) => ({ game, y: raw - median(rows.slice(Math.max(0, i - WINDOW), i).map((r) => r.raw)) })).slice(WARMUP);
};

const raw = (m: RidgeModel, x: number[]): number => m.coef.reduce((a, c, j) => a + c * (x[j] - m.mx[j]), 0);

export const fitFromObserved = (s: GameSpec, observed: { game: GameResult; y: number }[]): ShareModel | null => {
  if (observed.length < WINDOW) return null;
  const rows = observed.map(({ game, y }) => ({ x: shareDesign(s.n, s.k, game.listaDezenas), y }));
  const model = fitRidge(rows, LAMBDA);
  const fitted = rows.map((r) => raw(model, r.x)).sort((a, b) => a - b);
  return { ...model, k: s.k, floor: fitted[Math.floor(fitted.length * FLOOR_QUANTILE)] };
};

const cache = new WeakMap<GameResult[], ShareModel | null>();

/** Modelo da loteria, ou null se ela não tem faixa validada (`shareTier`) ou histórico suficiente. */
export const shareModelOf = (s: GameSpec, history: GameResult[]): ShareModel | null => {
  if (!s.shareTier) return null;
  if (!cache.has(history)) cache.set(history, fitFromObserved(s, observedPopularity(s, history)));
  return cache.get(history) ?? null;
};

/** log da disputa contra um sorteio médio: 0 = média, negativo = menos gente divide. */
export const shareScore = (m: ShareModel, ticket: number[]): number =>
  Math.max(m.floor, raw(m, shareDesign(m.coef.length - 1, m.k, ticket)));
