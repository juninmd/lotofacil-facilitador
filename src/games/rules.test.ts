import { describe, expect, it } from 'vitest';
import { MEGA } from './catalog';
import { combosContained, expectedHits, hitVariance, oddsFor, oddsTable, probAtLeast, probExactHits, ticketCost } from './rules';
import { faixaOf, sizesOf } from './spec';

const SIZES = sizesOf(MEGA);

describe('regras da Mega-Sena', () => {
  it('bate as chances oficiais da Caixa (sena com 6 e com 20 dezenas)', () => {
    expect(oddsFor(MEGA, 6).umEmTop).toBe(50_063_860);
    expect(oddsFor(MEGA, 20).umEmTop).toBe(1_292);
    // Contagens exatas: quina = 6·54, quadra = 15·C(54,2) jogos dentre C(60,6).
    expect(oddsFor(MEGA, 6).tiers[1].p).toBeCloseTo(324 / 50_063_860, 15);
    expect(oddsFor(MEGA, 6).tiers[2].p).toBeCloseTo(21_465 / 50_063_860, 15);
  });

  it('cobra C(m,6) apostas simples de R$ 6 (20 dezenas = R$ 232.560)', () => {
    expect(ticketCost(MEGA, 6)).toBe(6);
    expect(ticketCost(MEGA, 7)).toBe(42);
    expect(ticketCost(MEGA, 15)).toBe(30_030);
    expect(ticketCost(MEGA, 20)).toBe(232_560);
  });

  it('distribuição de acertos soma 1 e tem a média/variância hipergeométricas', () => {
    for (const m of SIZES) {
      let total = 0, mean = 0, sq = 0;
      for (let h = 0; h <= 6; h++) { const p = probExactHits(MEGA, m, h); total += p; mean += h * p; sq += h * h * p; }
      expect(total).toBeCloseTo(1, 12);
      expect(mean).toBeCloseTo(expectedHits(MEGA, m), 12);
      expect(sq - mean * mean).toBeCloseTo(hitVariance(MEGA, m), 12);
    }
  });

  it('mais dezenas = mais chance e mais custo (monótono)', () => {
    const t = oddsTable(MEGA);
    for (let i = 1; i < t.length; i++) {
      expect(t[i].pGanharAlgo).toBeGreaterThan(t[i - 1].pGanharAlgo);
      expect(t[i].custo).toBeGreaterThan(t[i - 1].custo);
    }
    expect(probAtLeast(MEGA, 6, 7)).toBe(0);
    expect(probExactHits(MEGA, 6, -1)).toBe(0);
  });

  it('nomeia as faixas e mapeia acertos na faixa de rateio da Caixa', () => {
    expect(oddsFor(MEGA, 6).tiers.map((t) => [t.hits, t.name])).toEqual([[6, 'sena'], [5, 'quina'], [4, 'quadra']]);
    expect([6, 5, 4].map((h) => faixaOf(MEGA, h))).toEqual([1, 2, 3]);
  });

  it('recusa aposta fora de 6..20 dezenas', () => {
    for (const bad of [5, 21, 6.5, Number.NaN]) {
      expect(() => probExactHits(MEGA, bad, 6)).toThrow(RangeError);
      expect(() => combosContained(MEGA, bad)).toThrow(RangeError);
    }
  });
});
