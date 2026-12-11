import type { LotofacilResult } from '../game';

// O formato normalizado por scripts/fetch_history.mjs é o mesmo das duas
// loterias; só muda o tamanho do sorteio (6 dezenas aqui).
export type MegaResult = LotofacilResult;

let cache: Promise<MegaResult[]> | null = null;

/** Histórico completo versionado (mais novo primeiro), em chunk sob demanda. */
export const loadMegaHistory = (): Promise<MegaResult[]> =>
  (cache ??= import('../data/megasena-history.json').then((m) =>
    [...(m.default as unknown as MegaResult[])].sort((a, b) => b.numero - a.numero)));

/** Dezenas do mais antigo ao mais novo, como espera o motor genérico k-de-n. */
export const toDraws = (newestFirst: MegaResult[]): number[][] =>
  [...newestFirst].reverse().map((g) => g.listaDezenas);

export const findContest = (history: MegaResult[], numero: number): MegaResult | null =>
  history.find((g) => g.numero === numero) ?? null;

/** Contagem por dezena (1..60) e atraso (concursos desde a última saída). */
export const numberStats = (newestFirst: MegaResult[], window: number) => {
  const recent = newestFirst.slice(0, window);
  const count = new Array<number>(61).fill(0);
  for (const g of recent) for (const n of g.listaDezenas) count[n]++;
  const delay = new Array<number>(61).fill(newestFirst.length);
  for (let n = 1; n <= 60; n++) {
    const i = newestFirst.findIndex((g) => g.listaDezenas.includes(n));
    if (i >= 0) delay[n] = i;
  }
  const rows = Array.from({ length: 60 }, (_, i) => ({ number: i + 1, count: count[i + 1], delay: delay[i + 1] }));
  return {
    rows,
    hot: [...rows].sort((a, b) => b.count - a.count || a.number - b.number),
    late: [...rows].sort((a, b) => b.delay - a.delay || a.number - b.number),
  };
};

/** Concursos seguidos, a partir do mais recente, sem ganhador da sena. */
export const accumulatedStreak = (newestFirst: MegaResult[]): number => {
  let streak = 0;
  for (let i = 0; i < newestFirst.length; i++) {
    const g = newestFirst[i];
    if (i > 0 && newestFirst[i - 1].numero - g.numero !== 1) break;
    const sena = g.listaRateioPremio?.find((p) => p.faixa === 1);
    if (!sena || sena.numeroDeGanhadores > 0) break;
    streak++;
  }
  return streak;
};
