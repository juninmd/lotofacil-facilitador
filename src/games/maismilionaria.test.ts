import { describe, expect, it } from 'vitest';
import { MAIS_MILIONARIA as MM } from './catalog';
import { ALGORITHMS } from './generators';
import { evaluate, prizeFor } from './benchmark';
import { oddsFor, probBonusHits, ticketCost } from './rules';
import { faixaOf, type GameResult } from './spec';

describe('+Milionária (6 de 50 + 2 trevos de 6)', () => {
  it('bate a chance oficial do prêmio principal: 1 em C(50,6)·C(6,2) = 238.360.500', () => {
    expect(oddsFor(MM, 6, MM.price, 2).umEmTop).toBe(238_360_500);
  });

  it('custo = C(m,6)·C(t,2)·R$ 6 (máximo: 12 dezenas e 6 trevos = R$ 83.160)', () => {
    expect(ticketCost(MM, 6)).toBe(6);
    expect(ticketCost(MM, 6, MM.price, 3)).toBe(18);
    expect(ticketCost(MM, 12, MM.price, 6)).toBe(83_160);
    expect(() => ticketCost(MM, 6, MM.price, 1)).toThrow(RangeError);
    expect(() => ticketCost(MM, 6, MM.price, 7)).toThrow(RangeError);
  });

  it('mais trevos aumenta a chance das faixas com trevo e zera a de 1 ou 0 trevo com 6 marcados', () => {
    const two = oddsFor(MM, 6, MM.price, 2), six = oddsFor(MM, 6, MM.price, 6);
    expect(six.pTop).toBeGreaterThan(two.pTop);
    expect(six.tiers[1].p).toBe(0); // com 6 trevos marcados sempre acerta os 2: faixa "6 + 1 ou 0" é impossível
    expect(probBonusHits(MM.bonus!, 2, 2)).toBeCloseTo(1 / 15, 15);
  });

  it('as faixas seguem o rateio da Caixa: dezenas × trevos', () => {
    expect(faixaOf(MM, 6, 0, 2)).toBe(1);
    expect(faixaOf(MM, 6, 0, 0)).toBe(2);
    expect(faixaOf(MM, 3, 0, 1)).toBe(8);
    expect(faixaOf(MM, 3, 0, 0)).toBe(0); // 3 acertos sem trevo não paga
    expect(faixaOf(MM, 2, 0, 1)).toBe(10);
    expect(faixaOf(MM, 1, 0, 2)).toBe(0);
  });

  it('o benchmark sorteia trevos da aposta e paga pelo rateio real', () => {
    const g = (numero: number): GameResult => ({
      numero, listaDezenas: [1, 2, 3, 4, 5, 6], trevos: [1, 2], dataApuracao: '',
      listaRateioPremio: Array.from({ length: 10 }, (_, i) => ({ faixa: i + 1, numeroDeGanhadores: 1, valorPremio: 100 * (10 - i), descricaoFaixa: '' })),
    });
    const H = Array.from({ length: 300 }, (_, i) => g(300 - i));
    expect(prizeFor(MM, H[0], 2, 0, 1)).toBe(100);
    const fixed = { ...ALGORITHMS[0], run: () => [1, 2, 3, 40, 41, 42] };
    const r = evaluate(MM, H, fixed, 240);
    // 3 acertos: paga com 1 ou 2 trevos (P = 1 − C(4,2)/C(6,2) = 0,6) e nada sem trevo.
    expect(r.pPrize).toBeGreaterThan(0.45);
    expect(r.pPrize).toBeLessThan(0.75);
  });
});
