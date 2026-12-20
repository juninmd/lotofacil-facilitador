import { describe, it, expect } from 'vitest';
import { mulberry32, sampleK } from './mc/rng';
import { drawFeatures, fitRidge, predictRidge } from './popularityFeatures';

const ALL = Array.from({ length: 25 }, (_, i) => i + 1);

describe('drawFeatures', () => {
  it('conta repetidas do anterior, pares consecutivos e linhas/colunas cheias do volante 5×5', () => {
    const draw = [1, 2, 3, 4, 5, 6, 11, 16, 21, 8, 13, 18, 23, 25, 24];
    const prev = [1, 2, 3, 7, 9, 10, 12, 14, 15, 17, 19, 20, 22, 23, 25];
    // repetidas: 1,2,3,23,25 = 5; pares: 1-2,2-3,3-4,4-5,5-6,23-24,24-25 = 7;
    // linha 1 (1..5), coluna 1 (1,6,11,16,21) e coluna 3 (3,8,13,18,23) cheias → 3
    expect(drawFeatures(draw, prev)).toEqual([5, 7, 3]);
  });

  it('sem concurso anterior não inventa repetidas', () => {
    expect(drawFeatures(ALL.slice(0, 15), [])[0]).toBe(0);
  });
});

describe('fitRidge', () => {
  it('recupera os coeficientes de um modelo linear com ruído pequeno', () => {
    const rnd = mulberry32(7);
    const rows = Array.from({ length: 400 }, () => {
      const x = [rnd(), rnd() * 3, rnd() - 0.5];
      return { x, y: 2 + 0.5 * x[0] - 0.3 * x[1] + 0 * x[2] + 0.01 * (rnd() - 0.5) };
    });
    const m = fitRidge(rows, 0.001);
    expect(m.coef[0]).toBeCloseTo(0.5, 1);
    expect(m.coef[1]).toBeCloseTo(-0.3, 1);
    expect(Math.abs(m.coef[2])).toBeLessThan(0.05);
    expect(predictRidge(m, [0.5, 1, 0])).toBeCloseTo(2 + 0.25 - 0.3, 1);
  });

  it('sem linhas devolve modelo nulo', () => {
    const m = fitRidge([], 5);
    expect(m.coef).toEqual([]);
    expect(predictRidge(m, [1, 2])).toBe(0);
  });

  it('é invariante à ordem das linhas', () => {
    const rnd = mulberry32(1);
    const rows = Array.from({ length: 50 }, () => {
      const d = sampleK(ALL, 15, rnd);
      return { x: [d[0], d[1]], y: d[2] };
    });
    const a = fitRidge(rows, 5), b = fitRidge([...rows].reverse(), 5);
    a.coef.forEach((c, i) => expect(c).toBeCloseTo(b.coef[i], 9));
  });
});
