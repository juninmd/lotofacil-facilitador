import type { LotofacilResult } from '../game';
import { COLUMNS, DIGITS } from './rules';

// No Super Sete, listaDezenas guarda o dígito de cada coluna NA ORDEM das colunas
// (scripts/fetch_history.mjs não ordena este jogo).
export type SuperResult = LotofacilResult;

let cache: Promise<SuperResult[]> | null = null;

/** Histórico versionado (mais novo primeiro), em chunk sob demanda. */
export const loadSuperHistory = (): Promise<SuperResult[]> =>
  (cache ??= import('../data/supersete-history.json').then((m) =>
    [...(m.default as unknown as SuperResult[])].sort((a, b) => b.numero - a.numero))
    .catch((e) => { cache = null; throw e; }));

/** Frequência e atraso de cada dígito, por coluna: stats[coluna][dígito]. */
export const columnStats = (newestFirst: SuperResult[], window: number) =>
  Array.from({ length: COLUMNS }, (_, c) => Array.from({ length: DIGITS }, (_, d) => {
    const count = newestFirst.slice(0, window).filter((g) => g.listaDezenas[c] === d).length;
    const i = newestFirst.findIndex((g) => g.listaDezenas[c] === d);
    return { digit: d, count, delay: i < 0 ? newestFirst.length : i };
  }));

/** Sorteios de uma coluna no formato k-de-n (k=1, n=10, dígito d vira d+1), do mais antigo ao mais novo. */
export const columnDraws = (newestFirst: SuperResult[], column: number): number[][] =>
  [...newestFirst].reverse().map((g) => [g.listaDezenas[column] + 1]);
