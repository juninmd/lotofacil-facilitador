import type { LotofacilResult } from '../game';

/**
 * Concursos seguidos, do mais recente para trás, sem ganhador de 15 acertos.
 * Para na primeira lacuna de numeração: um concurso que falhou ao carregar
 * não pode ser contado como parte da mesma sequência.
 */
export const countAccumulatedJackpot = (games: LotofacilResult[]): number => {
  let count = 0;
  let expected: number | undefined;
  for (const g of games) {
    if (expected !== undefined && g.numero !== expected) break;
    if (g.listaRateioPremio?.[0]?.numeroDeGanhadores !== 0) break;
    count++;
    expected = g.numero - 1;
  }
  return count;
};
