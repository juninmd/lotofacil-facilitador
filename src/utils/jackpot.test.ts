import { describe, expect, it } from 'vitest';
import type { LotofacilResult } from '../game';
import { countAccumulatedJackpot } from './jackpot';

const game = (numero: number, winners: number | undefined): LotofacilResult => ({
  numero,
  listaDezenas: [],
  dataApuracao: '',
  listaRateioPremio: winners === undefined ? [] : [{ numeroDeGanhadores: winners } as LotofacilResult['listaRateioPremio'][number]],
});

describe('countAccumulatedJackpot', () => {
  it('counts consecutive contests without a 15-hit winner, newest first', () => {
    const games = [game(10, 0), game(9, 0), game(8, 2)];
    expect(countAccumulatedJackpot(games)).toBe(2);
  });

  it('does not count across a gap left by a failed contest fetch', () => {
    // 9 failed to load: 10 and 8 are not consecutive, so the streak must stop at 10.
    const games = [game(10, 0), game(8, 0), game(7, 0)];
    expect(countAccumulatedJackpot(games)).toBe(1);
  });

  it('returns 0 for empty input or when the newest contest had a winner', () => {
    expect(countAccumulatedJackpot([])).toBe(0);
    expect(countAccumulatedJackpot([game(5, 1), game(4, 0)])).toBe(0);
  });

  it('stops at a contest without prize data instead of counting it', () => {
    expect(countAccumulatedJackpot([game(3, 0), game(2, undefined)])).toBe(1);
  });
});
