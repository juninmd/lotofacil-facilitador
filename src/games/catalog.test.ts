import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../utils/mc/rng';
import { DIA_DE_SORTE, DUPLA, GAMES, LOTOMANIA, TIMEMANIA } from './catalog';
import { ALGORITHMS } from './generators';
import { evaluate, prizeFor } from './benchmark';
import { accumulatedStreak, numberStats, toDraws } from './history';
import { oddsFor, ticketCost } from './rules';
import { ballLabel, faixaOf, sizesOf, type GameResult, type GameSpec } from './spec';

// Chances oficiais divulgadas pela Caixa para a aposta mínima (prêmio principal, por sorteio).
describe('chances oficiais', () => {
  it('Dia de Sorte: 7 dezenas = 1 em C(31,7); 15 dezenas custam C(15,7) simples', () => {
    expect(oddsFor(DIA_DE_SORTE, 7).umEmTop).toBe(2_629_575);
    expect(ticketCost(DIA_DE_SORTE, 7)).toBe(2.5);
    expect(ticketCost(DIA_DE_SORTE, 15)).toBe(6435 * 2.5);
  });

  it('Timemania: aposta única de 10 dezenas, 7 acertos = 1 em 26.472.637', () => {
    expect(sizesOf(TIMEMANIA)).toEqual([10]);
    expect(ticketCost(TIMEMANIA, 10)).toBe(3.5);
    expect(oddsFor(TIMEMANIA, 10).umEmTop).toBe(26_472_637);
    expect(() => oddsFor(TIMEMANIA, 7)).toThrow(/exatamente 10/);
  });

  it('Lotomania: 50 dezenas, 20 acertos = 0 acertos = 1 em 11.372.635', () => {
    const o = oddsFor(LOTOMANIA, 50);
    expect(ticketCost(LOTOMANIA, 50)).toBe(3);
    // A Caixa trunca 1/p = 11.372.635,9; por simetria 0 acertos tem a mesma chance de 20.
    expect(Math.floor(1 / o.pTop)).toBe(11_372_635);
    expect(o.tiers.at(-1)!.hits).toBe(0);
    expect(o.tiers.at(-1)!.p).toBeCloseTo(o.pTop, 20);
    expect(faixaOf(LOTOMANIA, 0)).toBe(7);
    expect(faixaOf(LOTOMANIA, 14)).toBe(0);
  });

  it('Dupla Sena: 1 em 15.890.700 por sorteio; com 2 sorteios, ao menos um = 1 − (1 − p)²', () => {
    const p = 1 / 15_890_700;
    expect(oddsFor(DUPLA, 6).pTop).toBeCloseTo(2 * p - p * p, 20);
    expect([faixaOf(DUPLA, 6, 0), faixaOf(DUPLA, 3, 0), faixaOf(DUPLA, 6, 1), faixaOf(DUPLA, 3, 1)]).toEqual([1, 4, 5, 8]);
  });

  it('todo spec é coerente: faixas distintas e aposta mínima ≥ sorteadas', () => {
    for (const s of GAMES) {
      expect(new Set(s.tiers.map((t) => `${t.hits}+${t.bonus ?? ''}`)).size).toBe(s.tiers.length);
      expect(s.minMarks).toBeGreaterThanOrEqual(s.k);
      expect(oddsFor(s, s.minMarks).pGanharAlgo).toBeGreaterThan(0);
    }
  });
});

const game = (numero: number, a: number[], b?: number[]): GameResult => ({
  numero, listaDezenas: a, segundoSorteio: b, dataApuracao: '',
  listaRateioPremio: [
    { faixa: 1, numeroDeGanhadores: 0, valorPremio: 1e6, descricaoFaixa: '6 acertos' },
    { faixa: 4, numeroDeGanhadores: 9, valorPremio: 3, descricaoFaixa: '3 acertos' },
    { faixa: 8, numeroDeGanhadores: 9, valorPremio: 4, descricaoFaixa: '3 acertos' },
  ],
});

describe('dois sorteios (Dupla Sena)', () => {
  const H = Array.from({ length: 80 }, (_, i) => game(80 - i, [1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]));

  it('conta os dois sorteios no histórico e na frequência', () => {
    expect(toDraws(H.slice(0, 2))).toHaveLength(4);
    expect(numberStats(H, 10, 50).rows[11]).toMatchObject({ number: 12, count: 10, delay: 0 });
    expect(accumulatedStreak(H)).toBe(80);
  });

  it('paga cada sorteio na sua faixa e o benchmark avalia os dois', () => {
    expect(prizeFor(DUPLA, H[0], 3, 0)).toBe(3);
    expect(prizeFor(DUPLA, H[0], 3, 1)).toBe(4);
    const fixed = { ...ALGORITHMS[0], run: () => [1, 2, 3, 7, 8, 9] };
    const r = evaluate(DUPLA, H, fixed, 10);
    expect(r).toMatchObject({ targets: 10, avgHits: 3, pPrize: 1, returnPerReal: +(7 / 3).toFixed(4) });
  });
});

describe('rateio de eras antigas', () => {
  it('Lotomania antiga (sem faixa de 15, "0 acertos" na faixa 6): 15 acertos não leva o prêmio do 0', () => {
    const old: GameResult = {
      numero: 1, listaDezenas: [], dataApuracao: '',
      listaRateioPremio: [
        { faixa: 5, numeroDeGanhadores: 9, valorPremio: 40, descricaoFaixa: '16 acertos' },
        { faixa: 6, numeroDeGanhadores: 1, valorPremio: 100_000, descricaoFaixa: '0 acertos' },
      ],
    };
    expect(prizeFor(LOTOMANIA, old, 15)).toBe(0);
    expect(prizeFor(LOTOMANIA, old, 0)).toBe(100_000);
    expect(prizeFor(LOTOMANIA, old, 16)).toBe(40);
  });
});

describe('volantes grandes e pequenos', () => {
  const synth = (s: GameSpec, count: number): GameResult[] => {
    const rng = mulberry32(3);
    return Array.from({ length: count }, (_, i) => ({ numero: count - i, listaDezenas: ALGORITHMS.at(-1)!.run(s, [], s.k, rng), dataApuracao: '', listaRateioPremio: [] }));
  };

  it.each([LOTOMANIA, TIMEMANIA, DIA_DE_SORTE])('$id: todo gerador devolve a aposta mínima válida', (s) => {
    const h = synth(s, 120);
    for (const a of ALGORITHMS) {
      const pick = a.run(s, h, s.minMarks, mulberry32(9));
      expect(new Set(pick).size).toBe(s.minMarks);
      expect(pick.every((n) => n >= 1 && n <= s.n)).toBe(true);
    }
  });

  it('a dezena 100 da Lotomania aparece como 00', () => {
    expect(ballLabel(100)).toBe(0);
    expect(ballLabel(99)).toBe(99);
  });
});
