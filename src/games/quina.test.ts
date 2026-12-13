import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../utils/mc/rng';
import { QUINA } from './catalog';
import { ALGORITHMS } from './generators';
import { prizeFor } from './benchmark';
import { combosContained, oddsFor, oddsTable, probExactHits, ticketCost } from './rules';
import { faixaOf, sizesOf, type GameResult } from './spec';

describe('regras da Quina (5 de 80)', () => {
  it('bate as chances oficiais da Caixa com 5 dezenas', () => {
    const o = oddsFor(QUINA, 5);
    expect(o.umEmTop).toBe(24_040_016); // C(80,5)
    expect(o.tiers.map((t) => t.name)).toEqual(['quina', 'quadra', 'terno', 'duque']);
    // Contagens exatas dentre C(80,5): quadra = 5·75, terno = 10·C(75,2), duque = 10·C(75,3).
    [375, 27_750, 675_250].forEach((c, i) => expect(o.tiers[i + 1].p).toBeCloseTo(c / 24_040_016, 15));
    expect(o.tiers[3].umEm).toBe(36); // a Caixa divulga duque 1 em 36
  });

  it('cobra C(m,5) simples de R$ 3 (15 dezenas = 3.003 simples)', () => {
    expect(ticketCost(QUINA, 5)).toBe(3);
    expect(ticketCost(QUINA, 6)).toBe(18);
    expect(combosContained(QUINA, 15)).toBe(3003);
    expect(ticketCost(QUINA, 15)).toBe(9009);
  });

  it('aceita só 5 a 15 dezenas e premia de 2 acertos para cima', () => {
    expect(sizesOf(QUINA)).toHaveLength(11);
    expect(() => probExactHits(QUINA, 4, 2)).toThrow(RangeError);
    expect(() => probExactHits(QUINA, 16, 2)).toThrow(RangeError);
    expect(oddsTable(QUINA).every((o) => o.tiers.length === 4)).toBe(true);
    expect([5, 4, 3, 2].map((h) => faixaOf(QUINA, h))).toEqual([1, 2, 3, 4]);
  });

  it('paga o rateio real pela faixa certa e nada abaixo do duque', () => {
    const g: GameResult = {
      numero: 1, listaDezenas: [1, 2, 3, 4, 5], dataApuracao: '',
      listaRateioPremio: [
        { faixa: 3, numeroDeGanhadores: 10, valorPremio: 150, descricaoFaixa: '3 acertos' },
        { faixa: 4, numeroDeGanhadores: 100, valorPremio: 5.5, descricaoFaixa: '2 acertos' },
      ],
    };
    expect(prizeFor(QUINA, g, 2)).toBe(5.5);
    expect(prizeFor(QUINA, g, 3)).toBe(150);
    expect(prizeFor(QUINA, g, 1)).toBe(0);
  });

  it.each(ALGORITHMS.map((a) => a))('$id gera dezenas distintas em 1..80', (a) => {
    const h: GameResult[] = Array.from({ length: 60 }, (_, i) => ({ numero: 60 - i, listaDezenas: [1 + i, 20 + i % 10, 41, 62, 80].sort((x, y) => x - y), dataApuracao: '', listaRateioPremio: [] }));
    for (const q of [5, 15]) {
      const pick = a.run(QUINA, h, q, mulberry32(q));
      expect(new Set(pick).size).toBe(q);
      expect(pick.every((n) => n >= 1 && n <= 80)).toBe(true);
    }
  });
});
