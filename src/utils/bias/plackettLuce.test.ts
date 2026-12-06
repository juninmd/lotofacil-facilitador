import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../mc/rng';
import { fitPlackettLuce, plTop15 } from './plackettLuce';

// Sorteio sequencial ponderado (sem reposição): o modelo físico que o PL assume.
const drawOrder = (w: number[], rnd: () => number): number[] => {
  const left = w.map((_, i) => i + 1);
  const out: number[] = [];
  while (out.length < 15) {
    const tot = left.reduce((a, n) => a + w[n - 1], 0);
    let r = rnd() * tot, k = 0;
    while (k < left.length - 1 && (r -= w[left[k] - 1]) > 0) k++;
    out.push(left.splice(k, 1)[0]);
  }
  return out;
};

describe('fitPlackettLuce', () => {
  it('recupera as dezenas de peso alto num sorteio viciado', () => {
    const w = Array.from({ length: 25 }, (_, i) => (i < 5 ? 2 : 1));
    const rnd = mulberry32(7);
    const orders = Array.from({ length: 800 }, () => drawOrder(w, rnd));
    const fit = fitPlackettLuce(orders);
    const top5 = fit.map((v, i) => [v, i + 1]).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]);
    expect(top5.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });

  it('pesos ficam perto de 1 quando o sorteio é justo', () => {
    const rnd = mulberry32(3);
    const fit = fitPlackettLuce(Array.from({ length: 2000 }, () => drawOrder(new Array(25).fill(1), rnd)));
    for (const v of fit) expect(Math.abs(v - 1)).toBeLessThan(0.15);
  });

  it('sem dados devolve pesos uniformes e ignora ordens inválidas', () => {
    expect(fitPlackettLuce([])).toEqual(new Array(25).fill(1));
    expect(fitPlackettLuce([[1, 2, 3]])).toEqual(new Array(25).fill(1));
  });

  it('warm start converge para o mesmo ponto', () => {
    const rnd = mulberry32(11);
    const orders = Array.from({ length: 300 }, () => drawOrder(new Array(25).fill(1), rnd));
    const cold = fitPlackettLuce(orders);
    const warm = fitPlackettLuce(orders, new Array(25).fill(1).map((_, i) => 1 + i / 50));
    cold.forEach((v, i) => expect(warm[i]).toBeCloseTo(v, 6));
  });
});

describe('plTop15', () => {
  it('devolve 15 dezenas distintas, ordenadas, das de maior peso', () => {
    const w = Array.from({ length: 25 }, (_, i) => 25 - i);
    expect(plTop15(w)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
  });
});
