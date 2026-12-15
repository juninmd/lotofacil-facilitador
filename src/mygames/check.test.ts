import { describe, expect, it } from 'vitest';
import type { LotofacilResult } from '../game';
import { countHits, lotofacilPrize, statusOf } from './check';

const RATEIO = [
  { faixa: 1, numeroDeGanhadores: 1, valorPremio: 1_500_000, descricaoFaixa: '15 acertos' },
  { faixa: 2, numeroDeGanhadores: 200, valorPremio: 1_900, descricaoFaixa: '14 acertos' },
  { faixa: 3, numeroDeGanhadores: 7_000, valorPremio: 35, descricaoFaixa: '13 acertos' },
  { faixa: 4, numeroDeGanhadores: 90_000, valorPremio: 14, descricaoFaixa: '12 acertos' },
  { faixa: 5, numeroDeGanhadores: 500_000, valorPremio: 7, descricaoFaixa: '11 acertos' },
];
const DRAW = Array.from({ length: 15 }, (_, i) => i + 1);
const contest: LotofacilResult = { numero: 3852, listaDezenas: DRAW, dataApuracao: '', listaRateioPremio: RATEIO };

describe('countHits', () => {
  it('conta as dezenas do jogo que saíram', () => {
    expect(countHits([1, 2, 20, 21], DRAW)).toBe(2);
    expect(countHits([], DRAW)).toBe(0);
  });
});

describe('lotofacilPrize', () => {
  it('aposta simples recebe a faixa dos seus acertos', () => {
    expect(lotofacilPrize(DRAW, contest)).toBe(1_500_000);
    expect(lotofacilPrize([...DRAW.slice(0, 13), 20, 21], contest)).toBe(35);
    expect(lotofacilPrize([...DRAW.slice(0, 10), 20, 21, 22, 23, 24], contest)).toBe(0);
  });

  // 16 dezenas com 15 acertos = 1 jogo de 15 pontos + 15 jogos de 14 pontos.
  it('aposta múltipla soma todas as apostas simples contidas', () => {
    expect(lotofacilPrize([...DRAW, 20], contest)).toBe(1_500_000 + 15 * 1_900);
  });

  // Faixa sem ganhador vem com valor 0 no rateio; quem acertou leva o acumulado, que o rateio não traz.
  it('acertou uma faixa que saiu sem ganhador: valor fica com a Caixa (null)', () => {
    const semGanhador = RATEIO.map((p) => (p.faixa === 1 ? { ...p, numeroDeGanhadores: 0, valorPremio: 0 } : p));
    expect(lotofacilPrize(DRAW, { ...contest, listaRateioPremio: semGanhador })).toBeNull();
    expect(lotofacilPrize([...DRAW.slice(0, 14), 20], { ...contest, listaRateioPremio: semGanhador })).toBe(1_900);
  });

  it('concurso sem rateio (ainda não apurado) devolve null', () => {
    expect(lotofacilPrize(DRAW, { ...contest, listaRateioPremio: [] })).toBeNull();
  });
});

describe('statusOf', () => {
  // O jogo vale para o concurso em que foi salvo; depois dele, confere contra esse concurso.
  it('jogo salvo para um concurso futuro fica aguardando', () => {
    expect(statusOf(3853, 3852)).toEqual({ kind: 'waiting', contest: 3853 });
    expect(statusOf(3852, 3852)).toEqual({ kind: 'ready', contest: 3852 });
    expect(statusOf(3850, 3852)).toEqual({ kind: 'ready', contest: 3850 });
    expect(statusOf(3850, null)).toEqual({ kind: 'waiting', contest: 3850 });
  });

  // Base desatualizada: salvo dia 15, mas o 3852 já tinha saído dia 14; o jogo vale para o 3853.
  it('pula concursos sorteados antes do dia em que o jogo foi salvo', () => {
    const dates: Record<number, string> = { 3852: '14/12/2026', 3853: '15/12/2026' };
    const drawnOn = (n: number) => dates[n] ?? null;
    expect(statusOf(3852, 3853, '2026-12-15T13:00:00.000Z', drawnOn)).toEqual({ kind: 'ready', contest: 3853 });
    expect(statusOf(3852, 3852, '2026-12-15T13:00:00.000Z', drawnOn)).toEqual({ kind: 'waiting', contest: 3853 });
    expect(statusOf(3853, 3853, '2026-12-15T13:00:00.000Z', drawnOn)).toEqual({ kind: 'ready', contest: 3853 });
    expect(statusOf(3852, 3853, 'data ruim', drawnOn)).toEqual({ kind: 'ready', contest: 3852 });
  });
});
