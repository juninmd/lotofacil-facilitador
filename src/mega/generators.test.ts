import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../utils/mc/rng';
import { MEGA_ALGORITHMS, findMegaAlgorithm, sample } from './generators';
import { accumulatedStreak, findContest, numberStats, toDraws, type MegaResult } from './history';
import { evaluateMega, megaPrizeFor, passesGoldenBar, zScore } from './benchmark';
import { SIZES } from './rules';

// Histórico sintético uniforme: nenhum gerador pode ter vantagem real nele.
const synthetic = (count: number, seed = 7): MegaResult[] => {
  const rng = mulberry32(seed);
  const all = Array.from({ length: 60 }, (_, i) => i + 1);
  return Array.from({ length: count }, (_, i) => ({
    numero: count - i,
    listaDezenas: sample(all, 6, rng),
    dataApuracao: '',
    listaRateioPremio: [
      { faixa: 1, numeroDeGanhadores: i < 3 ? 0 : 1, valorPremio: 1e6, descricaoFaixa: '6 acertos' },
      { faixa: 3, numeroDeGanhadores: 100, valorPremio: 1000, descricaoFaixa: '4 acertos' },
    ],
  }));
};
const H = synthetic(400);

describe('geradores da Mega-Sena', () => {
  it.each(MEGA_ALGORITHMS.map((a) => a.id))('%s devolve q dezenas distintas, ordenadas, em 1..60', (id) => {
    for (const q of [SIZES[0], 10, SIZES.at(-1)!]) {
      const pick = findMegaAlgorithm(id).run(H, q, mulberry32(q));
      expect(pick).toHaveLength(q);
      expect(new Set(pick).size).toBe(q);
      expect(pick.every((n) => Number.isInteger(n) && n >= 1 && n <= 60)).toBe(true);
      expect(pick).toEqual([...pick].sort((a, b) => a - b));
    }
  });

  it('é reprodutível com o mesmo RNG', () => {
    for (const a of MEGA_ALGORITHMS) expect(a.run(H, 8, mulberry32(1))).toEqual(a.run(H, 8, mulberry32(1)));
  });

  it('quentes escolhe a dezena mais sorteada; atrasadas a que está há mais tempo sem sair', () => {
    const forced = H.map((g, i) => (i < 50 ? { ...g, listaDezenas: [...new Set([1, ...g.listaDezenas])].slice(0, 6).sort((a, b) => a - b) } : g));
    expect(findMegaAlgorithm('hot').run(forced, 6, mulberry32(1))).toContain(1);
    const { late } = numberStats(H, H.length);
    expect(findMegaAlgorithm('late').run(H, 6, mulberry32(1))).toContain(late[0].number);
  });

  it('menos disputado foge de datas: ≥ metade acima de 31', () => {
    for (let s = 0; s < 20; s++) expect(findMegaAlgorithm('contrarian').run(H, 6, mulberry32(s)).filter((n) => n > 31).length).toBeGreaterThanOrEqual(3);
  });

  it('id desconhecido cai no padrão (VPE)', () => {
    expect(findMegaAlgorithm('x' as never).id).toBe('vpe');
  });
});

describe('histórico e benchmark', () => {
  it('helpers de histórico', () => {
    expect(toDraws(H)[0]).toEqual(H.at(-1)!.listaDezenas);
    expect(findContest(H, 400)).toBe(H[0]);
    expect(findContest(H, 9999)).toBeNull();
    expect(accumulatedStreak(H)).toBe(3);
    expect(accumulatedStreak([])).toBe(0);
  });

  it('sem lookahead: um gerador que "vê" o alvo seria pego, um honesto fica perto de z=0', () => {
    const honest = evaluateMega(H, findMegaAlgorithm('random'), 300);
    expect(honest.targets).toBe(300);
    expect(Math.abs(honest.z)).toBeLessThan(3);
    // Se o gerador recebesse o próprio alvo, acertaria sempre: garante que train exclui history[i].
    const cheat = { ...findMegaAlgorithm('random'), run: (h: MegaResult[]) => h[0].listaDezenas };
    expect(evaluateMega(H, cheat, 100).avgHits).toBeLessThan(1);
  });

  it('prêmio e retorno usam o rateio real só na aposta simples', () => {
    expect(megaPrizeFor(H[0], 4)).toBe(1000);
    expect(megaPrizeFor(H[0], 5)).toBe(0); // faixa ausente
    expect(megaPrizeFor(H[0], 3)).toBe(0);
    expect(evaluateMega(H, findMegaAlgorithm('random'), 50, 10).returnPerReal).toBe(0);
    expect(evaluateMega(H.slice(0, 10), findMegaAlgorithm('random'), 50).targets).toBe(0);
  });

  it('barra de ouro exige z total e as duas metades', () => {
    expect(zScore([], 6)).toBe(0);
    expect(passesGoldenBar({ z: 2.5, zOld: 1.2, zNew: 1.1 })).toBe(true);
    expect(passesGoldenBar({ z: 3, zOld: 0.5, zNew: 3 })).toBe(false);
  });
});

describe('seletor de loteria', () => {
  it('lê a loteria do hash e cai na Lotofácil por padrão', async () => {
    const { lotteryFromHash } = await import('../lottery');
    expect(lotteryFromHash('#megasena')).toBe('megasena');
    expect(lotteryFromHash('')).toBe('lotofacil');
    expect(lotteryFromHash('#qualquer')).toBe('lotofacil');
  });
});
