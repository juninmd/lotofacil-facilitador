import { describe, it, expect } from 'vitest';
import type { LotofacilResult } from '../game';
import { bestSwapMap, DISPLACEMENTS, displacementCounts, fitMapModel, mapDesign, mapScore, mapVsAverage } from './displacementMap';
import { mulberry32, sampleK } from './mc/rng';

const ALL = Array.from({ length: 25 }, (_, i) => i + 1);

describe('displacementCounts', () => {
  it('todo par cai em exatamente um dos 40 deslocamentos', () => {
    const all = displacementCounts(ALL);
    expect(DISPLACEMENTS).toBe(40);
    expect(all).toHaveLength(40);
    expect(all.every((c) => c > 0)).toBe(true); // nenhuma posição inalcançável
    expect(all.reduce((a, b) => a + b, 0)).toBe((25 * 24) / 2);
  });

  it('5 e 6 são consecutivos no número, mas não vizinhos no volante', () => {
    expect(displacementCounts([5, 6])).not.toEqual(displacementCounts([6, 7]));
    expect(displacementCounts([1, 2])).toEqual(displacementCounts([24, 25]));
  });

  it('não depende da ordem das dezenas e aceita jogo vazio', () => {
    expect(displacementCounts([7, 1, 13])).toEqual(displacementCounts([1, 7, 13]));
    expect(displacementCounts([]).every((c) => c === 0)).toBe(true);
  });
});

describe('fitMapModel', () => {
  // Mundo sintético: apostadores preenchem diagonais (Δlinha 1, Δcoluna 1), forma que o modelo de pares não vê.
  const diag = (t: number[]) => t.filter((n) => n % 5 !== 0 && t.includes(n + 6)).length;
  const rnd = mulberry32(3);
  const world: LotofacilResult[] = Array.from({ length: 600 }, (_, i) => {
    const d = sampleK(ALL, 15, rnd);
    return {
      numero: i, listaDezenas: d, dataApuracao: '',
      listaRateioPremio: [
        { faixa: 2, numeroDeGanhadores: Math.round(500 * Math.exp(0.2 * diag(d))), valorPremio: 1, descricaoFaixa: '' },
        { faixa: 5, numeroDeGanhadores: 100_000, valorPremio: 7, descricaoFaixa: '' },
      ],
    };
  });

  it('descobre sozinho que jogos com diagonais dividem mais o prêmio', () => {
    const m = fitMapModel(world);
    const diagonal = [1, 7, 13, 19, 25, 2, 8, 14, 20, 6, 12, 18, 24, 3, 9];
    const rows = ALL.slice(0, 15);
    expect(mapScore(m, diagonal) - mapScore(m, rows)).toBeCloseTo(0.2 * (diag(diagonal) - diag(rows)), 0);
  });

  it('sem rateio utilizável o score é 0', () => {
    expect(mapScore(fitMapModel([]), ALL.slice(0, 15))).toBe(0);
  });

  it('o medidor compara com o jogo médio: o score médio do volante é o zero', () => {
    const m = fitMapModel(world);
    const tickets = Array.from({ length: 4000 }, () => sampleK(ALL, 15, rnd));
    const avg = tickets.reduce((a, t) => a + mapScore(m, t), 0) / tickets.length;
    for (const t of tickets.slice(0, 200).filter((x) => Math.abs(mapScore(m, x) - avg) > 0.05)) {
      expect(Math.sign(mapVsAverage(m, t))).toBe(Math.sign(mapScore(m, t) - avg));
    }
  });

  it('não promete a vantagem cheia do modelo em jogo pouco disputado (ele exagera na cauda)', () => {
    const m = fitMapModel(world);
    const tickets = Array.from({ length: 4000 }, () => sampleK(ALL, 15, rnd));
    const scores = tickets.map((t) => mapScore(m, t));
    const low = Math.min(...scores);
    const raw = Math.exp(low - scores.reduce((a, b) => a + b, 0) / scores.length) - 1;
    const shown = mapVsAverage(m, tickets[scores.indexOf(low)]);
    expect(shown).toBeLessThan(0);
    expect(shown).toBeGreaterThan(raw);
  });

  it('a troca sugerida é a melhor das 150 e nunca piora a disputa', () => {
    const m = fitMapModel(world);
    const ticket = [1, 7, 13, 19, 25, 2, 8, 14, 20, 6, 12, 18, 24, 3, 9];
    const swap = bestSwapMap(m, ticket)!;
    const apply = (o: number, i: number) => ticket.map((n) => (n === o ? i : n));
    const all = ticket.flatMap((o) => ALL.filter((n) => !ticket.includes(n)).map((i) => mapScore(m, apply(o, i))));
    expect(mapScore(m, apply(swap.out, swap.in))).toBeCloseTo(Math.min(...all), 10);
    expect(mapVsAverage(m, apply(swap.out, swap.in))).toBeLessThan(mapVsAverage(m, ticket));
  });

  it('sem modelo ou fora de 15 dezenas não opina', () => {
    const m = fitMapModel(world);
    expect(mapDesign(ALL.slice(0, 15))).toHaveLength(m.coef.length);
    for (const [model, t] of [[fitMapModel([]), ALL.slice(0, 15)], [m, ALL.slice(0, 16)]] as const) {
      expect(bestSwapMap(model, t)).toBeNull();
      expect(mapVsAverage(model, t)).toBe(0);
    }
  });
});
