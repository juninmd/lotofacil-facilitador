import { drawsOf, type GameResult, type GameSpec } from './spec';

const cache = new Map<string, Promise<GameResult[]>>();

/** Histórico completo versionado (mais novo primeiro), carregado uma vez por loteria. */
export const loadHistory = (s: GameSpec): Promise<GameResult[]> => {
  let p = cache.get(s.id);
  if (!p) {
    p = s.load()
      .then((h) => [...h].sort((a, b) => b.numero - a.numero))
      .catch((e) => { cache.delete(s.id); throw e; });
    cache.set(s.id, p);
  }
  return p;
};

/** Sorteios do mais antigo ao mais novo (2 por concurso na Dupla Sena), como espera o motor k-de-n. */
export const toDraws = (newestFirst: GameResult[]): number[][] =>
  [...newestFirst].reverse().flatMap(drawsOf);

export const findContest = (history: GameResult[], numero: number): GameResult | null =>
  history.find((g) => g.numero === numero) ?? null;

/** Contagem por dezena (1..n) na janela recente e atraso (concursos desde a última saída), em todos os sorteios. */
export const numberStats = (newestFirst: GameResult[], window: number, n: number) => {
  const count = new Array<number>(n + 1).fill(0);
  for (const g of newestFirst.slice(0, window)) for (const d of drawsOf(g)) for (const x of d) count[x]++;
  const delay = new Array<number>(n + 1).fill(newestFirst.length);
  for (let x = 1; x <= n; x++) {
    const i = newestFirst.findIndex((g) => drawsOf(g).some((d) => d.includes(x)));
    if (i >= 0) delay[x] = i;
  }
  const rows = Array.from({ length: n }, (_, i) => ({ number: i + 1, count: count[i + 1], delay: delay[i + 1] }));
  return {
    rows,
    hot: [...rows].sort((a, b) => b.count - a.count || a.number - b.number),
    late: [...rows].sort((a, b) => b.delay - a.delay || a.number - b.number),
  };
};

/** Concursos seguidos, a partir do mais recente, sem ganhador do prêmio principal (faixa 1). */
export const accumulatedStreak = (newestFirst: GameResult[]): number => {
  let streak = 0;
  for (let i = 0; i < newestFirst.length; i++) {
    const g = newestFirst[i];
    if (i > 0 && newestFirst[i - 1].numero - g.numero !== 1) break;
    const top = g.listaRateioPremio?.find((p) => p.faixa === 1);
    if (!top || top.numeroDeGanhadores > 0) break;
    streak++;
  }
  return streak;
};
