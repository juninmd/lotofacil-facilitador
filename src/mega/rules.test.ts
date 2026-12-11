import { describe, expect, it } from 'vitest';
import { SIZES, combosContained, expectedHits, hitVariance, megaOdds, megaOddsTable, probAtLeast, probExactHits, ticketCost } from './rules';

describe('regras da Mega-Sena', () => {
  it('bate as chances oficiais da Caixa (sena com 6 e com 20 dezenas)', () => {
    expect(megaOdds(6).umEmSena).toBe(50_063_860);
    expect(megaOdds(20).umEmSena).toBe(1_292);
    // Contagens exatas: quina = 6·54, quadra = 15·C(54,2) jogos dentre C(60,6).
    expect(megaOdds(6).pQuina).toBeCloseTo(324 / 50_063_860, 15);
    expect(megaOdds(6).pQuadra).toBeCloseTo(21_465 / 50_063_860, 15);
  });

  it('cobra C(m,6) apostas simples de R$ 6 (20 dezenas = R$ 232.560)', () => {
    expect(ticketCost(6)).toBe(6);
    expect(ticketCost(7)).toBe(42);
    expect(ticketCost(15)).toBe(30_030);
    expect(ticketCost(20)).toBe(232_560);
  });

  it('distribuição de acertos soma 1 e tem a média/variância hipergeométricas', () => {
    for (const m of SIZES) {
      let total = 0, mean = 0, sq = 0;
      for (let h = 0; h <= 6; h++) { const p = probExactHits(m, h); total += p; mean += h * p; sq += h * h * p; }
      expect(total).toBeCloseTo(1, 12);
      expect(mean).toBeCloseTo(expectedHits(m), 12);
      expect(sq - mean * mean).toBeCloseTo(hitVariance(m), 12);
    }
  });

  it('mais dezenas = mais chance e mais custo (monótono)', () => {
    const t = megaOddsTable();
    for (let i = 1; i < t.length; i++) {
      expect(t[i].pGanharAlgo).toBeGreaterThan(t[i - 1].pGanharAlgo);
      expect(t[i].custo).toBeGreaterThan(t[i - 1].custo);
    }
    expect(probAtLeast(6, 7)).toBe(0);
    expect(probExactHits(6, -1)).toBe(0);
  });

  it('recusa aposta fora de 6..20 dezenas', () => {
    for (const bad of [5, 21, 6.5, Number.NaN]) {
      expect(() => probExactHits(bad, 6)).toThrow(RangeError);
      expect(() => combosContained(bad)).toThrow(RangeError);
    }
  });
});
