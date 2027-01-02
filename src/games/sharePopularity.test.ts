import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../utils/mc/rng';
import { batchPrizeChance } from './batchChance';
import { MAIS_MILIONARIA, MEGA, QUINA } from './catalog';
import { findAlgorithm, sample } from './generators';
import { observedPopularity, shareDesign, shareModelOf, shareScore } from './sharePopularity';
import type { GameResult } from './spec';

// Mundo sintético: quem tem a dezena 7 no sorteio divide a quadra com o dobro de gente.
const rng = mulberry32(5);
const all = Array.from({ length: 60 }, (_, i) => i + 1);
const world: GameResult[] = Array.from({ length: 1500 }, (_, i) => {
  const draw = sample(all, 6, rng), winners = draw.includes(7) ? 2000 : 1000;
  return { numero: 1500 - i, listaDezenas: draw, dataApuracao: '', listaRateioPremio: [{ faixa: 3, numeroDeGanhadores: winners, valorPremio: 1e6 / winners, descricaoFaixa: '4 acertos' }] };
});

describe('popularidade pelo rateio', () => {
  it('descobre a dezena popular e o gerador a evita', () => {
    const m = shareModelOf(MEGA, world)!;
    expect(m.coef.indexOf(Math.max(...m.coef))).toBe(6);
    expect(m.coef[6]).toBeCloseTo(Math.log(2), 1);
    expect(shareScore(m, [7, 20, 30, 40, 50, 60])).toBeGreaterThan(shareScore(m, [8, 20, 30, 40, 50, 60]));
    for (let s = 0; s < 10; s++) expect(findAlgorithm('contrarian').run(MEGA, world, 6, mulberry32(s))).not.toContain(7);
  });

  it('a referência de preço só usa concursos anteriores', () => {
    const before = observedPopularity(MEGA, world);
    const changed = world.map((g) => (g.numero === 1500 ? { ...g, listaRateioPremio: [{ ...g.listaRateioPremio[0], valorPremio: 1 }] } : g));
    expect(observedPopularity(MEGA, changed).slice(0, -1).map((r) => r.y)).toEqual(before.slice(0, -1).map((r) => r.y));
  });

  it('aposta maior vale a média das apostas simples que contém', () => {
    const big = [1, 2, 3, 10, 20, 30, 40], subs = big.map((x) => big.filter((y) => y !== x));
    const avg = shareDesign(60, 6, big).map((_, j) => subs.reduce((a, t) => a + shareDesign(60, 6, t)[j], 0) / subs.length);
    shareDesign(60, 6, big).forEach((v, j) => expect(v).toBeCloseTo(avg[j], 10));
  });

  it('sem faixa validada, sem rateio ou com pouco histórico não há modelo', () => {
    expect(shareModelOf(QUINA, world)).toBeNull();
    expect(shareModelOf(MEGA, world.slice(0, 50))).toBeNull();
    expect(shareModelOf(MEGA, world.map((g) => ({ ...g, listaRateioPremio: [] })))).toBeNull();
  });
});

describe('chance do lote', () => {
  it('jogos sem dezenas em comum quase somam as chances; parecidos somam menos; fora do alcance devolve null', () => {
    const disjoint = [[1, 2, 3, 4, 5, 6], [11, 12, 13, 14, 15, 16]], alike = [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 7]];
    expect(1 / batchPrizeChance(MEGA, disjoint)!).toBeCloseTo(1149, 0);
    expect(batchPrizeChance(MEGA, alike)!).toBeLessThan(batchPrizeChance(MEGA, disjoint)! * 0.9);
    expect(batchPrizeChance(QUINA, Array.from({ length: 20 }, () => [1, 2, 3, 4, 5]))).toBeNull();
    expect(batchPrizeChance(MAIS_MILIONARIA, disjoint)).toBeNull();
    expect(batchPrizeChance(MEGA, [])).toBeNull();
  });
});
