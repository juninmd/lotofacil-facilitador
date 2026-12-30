import { describe, expect, it, vi } from 'vitest';
import type { LotofacilResult } from '../game';
import { generateTensorFlowGame } from './tensorflowStrategy';

const fakeDraw = (numero: number): LotofacilResult => ({
  numero,
  dataApuracao: '01/01/2026',
  listaDezenas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  listaRateioPremio: [],
});

describe('generateTensorFlowGame', () => {
  it('retorna dezenas únicas e ordenadas no fallback quando há menos de 20 concursos', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const history = Array.from({ length: 5 }, (_, i) => fakeDraw(i + 1));
      for (const q of [15, 18, 20]) {
        const game = await generateTensorFlowGame(history, q);
        expect(game).toHaveLength(q);
        expect(new Set(game).size).toBe(q);
        expect(game.every((n) => n >= 1 && n <= 25)).toBe(true);
        expect(game).toEqual([...game].sort((a, b) => a - b));
      }
    } finally {
      warn.mockRestore();
    }
  });
});
