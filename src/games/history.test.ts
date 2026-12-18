import { describe, expect, it } from 'vitest';
import { MEGA } from './catalog';
import { accumulatedStreak, findContest, loadHistory, numberStats } from './history';
import type { GameResult } from './spec';

const g = (numero: number, dezenas: number[], winners = 0): GameResult => ({
  numero,
  listaDezenas: dezenas,
  dataApuracao: '',
  listaRateioPremio: [{ faixa: 1, numeroDeGanhadores: winners, valorPremio: 0, descricaoFaixa: '6 acertos' }],
});

describe('games/history', () => {
  it('sorts history newest first and retries after a transient load failure', async () => {
    let attempts = 0;
    const spec = {
      ...MEGA,
      id: 'history-retry-test',
      load: async () => {
        attempts++;
        if (attempts === 1) throw new Error('chunk failed');
        return [g(1, [1, 2, 3, 4, 5, 6]), g(3, [1, 2, 3, 4, 5, 6]), g(2, [1, 2, 3, 4, 5, 6])];
      },
    };
    await expect(loadHistory(spec)).rejects.toThrow('chunk failed');
    const loaded = await loadHistory(spec);
    expect(loaded.map((x) => x.numero)).toEqual([3, 2, 1]);
    expect(attempts).toBe(2);
  });

  it('finds a contest by number and returns null when absent', () => {
    const h = [g(3, [1, 2, 3, 4, 5, 6]), g(2, [1, 2, 3, 4, 5, 6])];
    expect(findContest(h, 2)?.numero).toBe(2);
    expect(findContest(h, 9)).toBeNull();
  });

  it('counts frequency and delay in a window and stopping at numbering gaps', () => {
    const h = [g(5, [1, 2, 3, 4, 5, 6], 0), g(4, [1, 2, 3, 4, 5, 6], 0), g(2, [7, 8, 9, 10, 11, 12], 1)];
    const stats = numberStats(h, 2, 12);
    expect(stats.rows[0]).toMatchObject({ number: 1, count: 2, delay: 0 });
    expect(stats.rows[6]).toMatchObject({ number: 7, count: 0, delay: 2 });
    expect(accumulatedStreak(h)).toBe(2);
  });
});
