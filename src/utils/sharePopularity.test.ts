import { describe, it, expect } from 'vitest';
import type { LotofacilResult } from '../game';
import { mulberry32, sampleK } from './mc/rng';
import { drawFeatures } from './popularityFeatures';
import { bestSwapShape, consecutivePairs, fitShareModel, shapeAwarePick, shareScore, shareVsAverageShape, type ShareModel } from './sharePopularity';

const ALL = Array.from({ length: 25 }, (_, i) => i + 1);
const pairs = (t: number[]) => drawFeatures(t, [])[1];
const game = (numero: number, dezenas: number[], w14: number): LotofacilResult => ({
  numero, listaDezenas: dezenas, dataApuracao: '',
  listaRateioPremio: [
    { faixa: 2, numeroDeGanhadores: w14, valorPremio: 1500, descricaoFaixa: '' },
    { faixa: 5, numeroDeGanhadores: 100_000, valorPremio: 7, descricaoFaixa: '' },
  ],
});

// Mundo sintético: apostadores evitam sequências → poucos pares = muitos ganhadores.
const world = (seed: number) => {
  const rnd = mulberry32(seed);
  return Array.from({ length: 800 }, (_, i) => {
    const d = sampleK(ALL, 15, rnd).sort((a, b) => a - b);
    return game(i, d, Math.round(500 * Math.exp(-0.2 * Math.min(pairs(d), 10) + 0.05 * (rnd() - 0.5))));
  });
};

describe('fitShareModel', () => {
  it('aprende que jogos com mais pares consecutivos dividem menos o prêmio', () => {
    const m = fitShareModel(world(5));
    const spread = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 2, 6]; // poucos pares
    const clumped = ALL.slice(0, 15); // 14 pares
    expect(shareScore(m, clumped)).toBeLessThan(shareScore(m, spread));
  });

  it('sem rateio utilizável o score é 0 (não inventa popularidade)', () => {
    const m = fitShareModel([game(1, ALL.slice(0, 15), 0)]);
    expect(shareScore(m, ALL.slice(0, 15))).toBe(0);
  });
});

describe('shapeAwarePick', () => {
  const probs = ALL.map((n) => 0.7 - n * 0.004); // ranking 1 > 2 > ... > 25

  it('mantém as 10 de maior p̂ e devolve 15 dezenas distintas e ordenadas', () => {
    const t = shapeAwarePick(probs, fitShareModel(world(9)));
    expect(t).toHaveLength(15);
    expect(new Set(t).size).toBe(15);
    expect(t).toEqual([...t].sort((a, b) => a - b));
    for (let n = 1; n <= 10; n++) expect(t).toContain(n);
    expect(t.every((n) => n <= 20)).toBe(true);
  });

  it('sem modelo (score empatado) desempata por p̂ e vira o top-15', () => {
    expect(shapeAwarePick(probs, fitShareModel([]))).toEqual(ALL.slice(0, 15));
  });

  it('prefere a forma que divide menos', () => {
    const m = fitShareModel(world(11));
    const t = shapeAwarePick(probs, m);
    expect(shareScore(m, t)).toBeLessThanOrEqual(shareScore(m, ALL.slice(0, 15)));
  });
});

describe('medidor de disputa com forma', () => {
  const spread = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 2, 6];
  const clumped = ALL.slice(0, 15);
  const sevenPairs = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22];
  // Só a dummy de 7 pares penaliza (+5 em log): isola a forma das dezenas.
  const sevenPairModel: ShareModel = {
    coef: [...new Array(25).fill(0), 0, 5, 0, 0],
    mx: new Array(29).fill(0),
    my: 0,
  };

  it('conta pares consecutivos no jogo', () => {
    expect(consecutivePairs(clumped)).toBe(14);
    expect(consecutivePairs(spread)).toBe(4);
    expect(consecutivePairs(sevenPairs)).toBe(7);
    expect(consecutivePairs([])).toBe(0);
  });

  it('jogo com mais pares divide menos quando apostadores evitam sequências', () => {
    const m = fitShareModel(world(13));
    expect(shareVsAverageShape(m, clumped)).toBeLessThan(shareVsAverageShape(m, spread));
    expect(shareVsAverageShape(fitShareModel([]), spread)).toBe(0);
    expect(shareVsAverageShape(m, ALL.slice(0, 16))).toBe(0);
  });

  it('compara contra o jogo médio uniforme do volante', () => {
    expect(shareVsAverageShape(sevenPairModel, sevenPairs)).toBeGreaterThan(0);
    expect(shareVsAverageShape(sevenPairModel, clumped)).toBeLessThan(0);
  });

  it('sugere a troca que reduz a disputa considerando a forma', () => {
    const m = fitShareModel(world(17));
    const swap = bestSwapShape(m, sevenPairs);
    expect(swap).not.toBeNull();
    const after = sevenPairs.map((n) => (n === swap!.out ? swap!.in : n));
    expect(shareScore(m, after)).toBeLessThan(shareScore(m, sevenPairs));
    expect(shareVsAverageShape(m, after)).toBeLessThan(shareVsAverageShape(m, sevenPairs));
    const shapeSwap = bestSwapShape(sevenPairModel, sevenPairs)!;
    expect(shapeSwap).not.toBeNull();
    expect(shareScore(sevenPairModel, sevenPairs.map((n) => (n === shapeSwap.out ? shapeSwap.in : n)))).toBe(0);
  });

  it('sem modelo ou fora de 15 dezenas não sugere troca', () => {
    const m = fitShareModel(world(19));
    expect(bestSwapShape(fitShareModel([]), clumped)).toBeNull();
    expect(bestSwapShape(m, ALL.slice(0, 16))).toBeNull();
  });
});
