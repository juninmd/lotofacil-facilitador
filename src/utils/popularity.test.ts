import { describe, it, expect } from 'vitest';
import type { LotofacilResult } from '../game';
import { mulberry32, sampleK } from './mc/rng';
import { antiSharePick, bestSwap, fitPopularity, shareVsAverage, ticketPopularity } from './popularity';

const ALL = Array.from({ length: 25 }, (_, i) => i + 1);
// Concurso sintético: quanto mais dezenas "populares" saem, mais ganhadores de 14.
const game = (numero: number, dezenas: number[], w14: number, w11 = 100_000): LotofacilResult => ({
  numero,
  listaDezenas: dezenas,
  dataApuracao: '',
  listaRateioPremio: [
    { faixa: 1, numeroDeGanhadores: 0, valorPremio: 0, descricaoFaixa: '' },
    { faixa: 2, numeroDeGanhadores: w14, valorPremio: 1500, descricaoFaixa: '' },
    { faixa: 5, numeroDeGanhadores: w11, valorPremio: 7, descricaoFaixa: '' },
  ],
});

describe('fitPopularity', () => {
  it('recupera as dezenas que atraem apostadores (mais ganhadores de 14)', () => {
    const rnd = mulberry32(3);
    const popular = new Set([1, 2, 3, 4, 5]);
    const games = Array.from({ length: 600 }, (_, i) => {
      const d = sampleK(ALL, 15, rnd).sort((a, b) => a - b);
      const k = d.filter((n) => popular.has(n)).length;
      return game(i, d, Math.round(500 * Math.exp(0.15 * k + 0.05 * (rnd() - 0.5))));
    });
    const beta = fitPopularity(games);
    const top = ALL.slice().sort((a, b) => beta[b - 1] - beta[a - 1]).slice(0, 5).sort((a, b) => a - b);
    expect(top).toEqual([1, 2, 3, 4, 5]);
    expect(ticketPopularity(beta, [1, 2, 3])).toBeGreaterThan(ticketPopularity(beta, [20, 21, 22]));
  });

  it('sem rateio utilizável devolve β = 0 (não inventa popularidade)', () => {
    expect(fitPopularity([])).toEqual(new Array(25).fill(0));
    const noWinners = [game(1, ALL.slice(0, 15), 0), game(2, ALL.slice(10), 0)];
    expect(fitPopularity(noWinners)).toEqual(new Array(25).fill(0));
  });
});

describe('antiSharePick', () => {
  const probs = ALL.map((n) => 1 - n / 100); // ranking 1 > 2 > ... > 25

  it('mantém o núcleo de p̂ e troca a fronteira pelas menos populares', () => {
    const beta = ALL.map((n) => (n >= 16 && n <= 20 ? -1 : 0)); // 16..20 impopulares
    const pick = antiSharePick(probs, beta);
    expect(pick).toEqual([...ALL.slice(0, 10), 16, 17, 18, 19, 20]);
  });

  it('sem informação de popularidade devolve o top-15 de p̂', () => {
    expect(antiSharePick(probs, new Array(25).fill(0))).toEqual(ALL.slice(0, 15));
  });

  it('nunca sai da zona de fronteira (ranks 11..20), mesmo com dezena muito impopular fora dela', () => {
    const beta = ALL.map((n) => (n === 25 ? -9 : 0));
    const pick = antiSharePick(probs, beta);
    expect(pick).not.toContain(25);
    expect(new Set(pick).size).toBe(15);
  });

  it('aposta maior (k dezenas) mantém k − 5 do núcleo e tem k dezenas distintas', () => {
    const beta = ALL.map((n) => (n === 25 ? -1 : 0));
    const pick = antiSharePick(probs, beta, 20);
    expect(pick).toHaveLength(20);
    expect(pick).toContain(25);
    expect(pick.slice(0, 15)).toEqual(ALL.slice(0, 15));
  });
});

describe('shareVsAverage / bestSwap', () => {
  const beta = ALL.map((n) => (n <= 5 ? 0.04 : n >= 21 ? -0.04 : 0));

  it('sem modelo (β = 0) o jogo divide como a média e não há troca', () => {
    const zero = new Array(25).fill(0);
    expect(shareVsAverage(zero, ALL.slice(0, 15))).toBe(0);
    expect(bestSwap(zero, ALL.slice(0, 15))).toBeNull();
  });

  it('o volante inteiro é a própria média (qualquer tamanho de aposta)', () => {
    expect(shareVsAverage(beta, ALL)).toBeCloseTo(0, 12);
  });

  it('dezenas populares dividem mais que a média; impopulares, menos', () => {
    expect(shareVsAverage(beta, ALL.slice(0, 15))).toBeGreaterThan(0);
    expect(shareVsAverage(beta, ALL.slice(10))).toBeLessThan(0);
  });

  it('a troca sugerida tira a dezena mais popular e reduz a divisão', () => {
    const t = ALL.slice(0, 15);
    const swap = bestSwap(beta, t);
    expect(swap).toEqual({ out: 1, in: 21 });
    const after = t.filter((n) => n !== swap!.out).concat(swap!.in);
    expect(shareVsAverage(beta, after)).toBeLessThan(shareVsAverage(beta, t));
  });

  it('jogo já sem dezena trocável vantajosa não sugere troca', () => {
    expect(bestSwap(beta, ALL.slice(10))).toBeNull();
  });
});
