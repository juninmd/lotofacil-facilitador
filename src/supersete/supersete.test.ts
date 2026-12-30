import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../utils/mc/rng';
import { SUPER_ALGORITHMS, findSuperAlgorithm, superBatch } from './generators';
import { columnDraws, columnStats, type SuperResult } from './history';
import { columnChi2, columnHits, evaluateSuper, superPrizeFor } from './benchmark';
import { SIZES, combos, hitDistribution, layoutFor, oddsFor, ticketCost } from './rules';

const synthetic = (count: number, seed = 5): SuperResult[] => {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => ({
    numero: count - i, dataApuracao: '',
    listaDezenas: Array.from({ length: 7 }, () => Math.floor(rng() * 10)),
    listaRateioPremio: [{ faixa: 5, numeroDeGanhadores: 10, valorPremio: 6, descricaoFaixa: '3 acertos' }],
  }));
};

describe('vários jogos do Super Sete', () => {
  it('20 jogos distintos, com o desenho por coluna de cada tamanho, até no gerador determinístico', () => {
    const h = synthetic(150);
    for (const algo of SUPER_ALGORITHMS) for (const marks of [7, 14, 21]) {
      const out = superBatch(algo, h, marks, 20, mulberry32(3));
      expect(new Set(out.map((t) => JSON.stringify(t))).size).toBe(20);
      for (const t of out) expect(t.map((c) => new Set(c).size)).toEqual(layoutFor(marks));
    }
  });
});

describe('regras do Super Sete', () => {
  it('aposta simples: 7 colunas = 1 em 10 milhões; algum prêmio (3+) = 1 em 39', () => {
    const o = oddsFor(7);
    expect(o.umEmTop).toBe(10_000_000);
    expect(o.umEmAlgo).toBe(39);
    expect(o.custo).toBe(3);
  });

  it('espalha os números: 1–2 por coluna até 14, 2–3 de 15 a 21; custo = produto × R$ 3', () => {
    expect(layoutFor(8)).toEqual([2, 1, 1, 1, 1, 1, 1]);
    expect(layoutFor(14)).toEqual([2, 2, 2, 2, 2, 2, 2]);
    expect(layoutFor(15)).toEqual([3, 2, 2, 2, 2, 2, 2]);
    expect(ticketCost(14)).toBe(128 * 3);
    expect(ticketCost(21)).toBe(2187 * 3);
    for (const m of SIZES) expect(layoutFor(m).reduce((a, b) => a + b, 0)).toBe(m);
    for (const bad of [6, 22, 7.5]) expect(() => layoutFor(bad)).toThrow(RangeError);
  });

  it('distribuição de colunas certas soma 1 e mais números = mais chance', () => {
    for (const m of SIZES) expect(hitDistribution(layoutFor(m)).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(oddsFor(21).pTop).toBeCloseTo(combos(layoutFor(21)) / 1e7, 15);
    expect(oddsFor(10).pGanharAlgo).toBeGreaterThan(oddsFor(9).pGanharAlgo);
  });
});

describe('geradores e benchmark do Super Sete', () => {
  const H = synthetic(300);

  it.each(SUPER_ALGORITHMS.map((a) => a.id))('%s marca o layout certo, dígitos 0–9 distintos por coluna', (id) => {
    for (const m of [7, 12, 21]) {
      const pick = findSuperAlgorithm(id).run(H, m, mulberry32(m));
      expect(pick.map((c) => c.length)).toEqual(layoutFor(m));
      for (const c of pick) { expect(new Set(c).size).toBe(c.length); expect(c.every((d) => d >= 0 && d <= 9)).toBe(true); }
    }
  });

  it('quentes pega o dígito mais frequente de cada coluna', () => {
    const forced = H.map((g, i) => (i < 60 ? { ...g, listaDezenas: [4, ...g.listaDezenas.slice(1)] } : g));
    expect(findSuperAlgorithm('hot').run(forced, 7, mulberry32(1))[0]).toEqual([4]);
    expect(columnStats(forced, 100)[0][4].delay).toBe(0);
    expect(columnDraws(H.slice(0, 2), 3)).toEqual([[H[1].listaDezenas[3] + 1], [H[0].listaDezenas[3] + 1]]);
  });

  it('sem lookahead e com prêmio pela faixa (3 colunas = faixa 5)', () => {
    expect(columnHits([[1], [2], [3], [4], [5], [6], [7]], [1, 2, 3, 0, 0, 0, 0])).toBe(3);
    expect(superPrizeFor(H[0], 3)).toBe(6);
    expect(superPrizeFor(H[0], 2)).toBe(0);
    const cheat = { ...SUPER_ALGORITHMS[0], run: (h: SuperResult[]) => h[0].listaDezenas.map((d) => [d]) };
    expect(evaluateSuper(H, cheat, 100).avgHits).toBeLessThan(2);
    expect(Math.abs(evaluateSuper(H, findSuperAlgorithm('random'), 250).z)).toBeLessThan(3);
    expect(evaluateSuper(H.slice(0, 10), findSuperAlgorithm('random'), 50).targets).toBe(0);
  });

  it('χ² por coluna devolve p entre 0 e 1 para as 7 colunas', () => {
    const chi = columnChi2(H, 50);
    expect(chi).toHaveLength(7);
    expect(chi.every((c) => c.p > 0 && c.p <= 1)).toBe(true);
  });
});
