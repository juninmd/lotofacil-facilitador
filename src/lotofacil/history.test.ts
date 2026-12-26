import { describe, expect, it, vi } from 'vitest';
import type { LotofacilResult } from '../game';
import { fetchNewer, lookUpContest, mergeNewestFirst, MAX_CATCH_UP } from './history';

const g = (numero: number): LotofacilResult => ({ numero, listaDezenas: [1], dataApuracao: '', listaRateioPremio: [] });
const nums = (h: LotofacilResult[]) => h.map((x) => x.numero);

describe('mergeNewestFirst', () => {
  it('une, ordena do mais novo e remove concursos repetidos (o novo vence)', () => {
    const fresh = { ...g(2), dataApuracao: 'novo' };
    const out = mergeNewestFirst([g(1), g(2)], [g(3), fresh]);
    expect(nums(out)).toEqual([3, 2, 1]);
    expect(out[1].dataApuracao).toBe('novo');
  });

  it('lista vazia fica vazia', () => {
    expect(mergeNewestFirst([], [])).toEqual([]);
  });
});

describe('fetchNewer', () => {
  it('sem concurso novo não pede mais nada', async () => {
    const fetchGame = vi.fn(async (n?: number) => (n === undefined ? g(10) : null));
    expect(await fetchNewer(10, fetchGame)).toEqual({ games: [], failed: false });
    expect(fetchGame).toHaveBeenCalledTimes(1);
  });

  it('busca só os concursos que faltam entre o embutido e o último', async () => {
    const fetchGame = vi.fn(async (n?: number) => g(n ?? 13));
    const r = await fetchNewer(10, fetchGame);
    expect(nums(r.games).sort((a, b) => a - b)).toEqual([11, 12, 13]);
    expect(r.failed).toBe(false);
  });

  it('API fora do ar vira falha, não exceção', async () => {
    expect(await fetchNewer(10, async () => null)).toEqual({ games: [], failed: true });
    expect(await fetchNewer(10, async () => { throw new Error('CORS'); })).toEqual({ games: [], failed: true });
  });

  it('um concurso intermediário que falha mantém os outros e marca falha', async () => {
    const r = await fetchNewer(10, async (n?: number) => (n === 11 ? null : g(n ?? 12)));
    expect(nums(r.games)).toEqual([12]);
    expect(r.failed).toBe(true);
  });

  it(`limita a recuperação a ${MAX_CATCH_UP} concursos quando o embutido está muito velho`, async () => {
    const fetchGame = vi.fn(async (n?: number) => g(n ?? 1000));
    const r = await fetchNewer(10, fetchGame);
    expect(r.games).toHaveLength(MAX_CATCH_UP);
    expect(Math.min(...nums(r.games))).toBe(1000 - MAX_CATCH_UP + 1);
    expect(r.failed).toBe(true); // ficou um buraco: a tela precisa avisar
  });
});

describe('lookUpContest', () => {
  const history = [g(3), g(2), g(1)];

  it('concurso do histórico sai sem pedir nada à Caixa', async () => {
    const fetchGame = vi.fn(async () => null);
    expect(await lookUpContest(history, 2, fetchGame)).toBe(history[1]);
    expect(fetchGame).not.toHaveBeenCalled();
  });

  it('concurso que falta no histórico é pedido à Caixa', async () => {
    const fetchGame = vi.fn(async (n?: number) => g(n!));
    expect((await lookUpContest(history, 4, fetchGame))?.numero).toBe(4);
    expect(fetchGame).toHaveBeenCalledWith(4);
  });

  it('Caixa fora do ar vira "não encontrado", não erro', async () => {
    expect(await lookUpContest(history, 4, async () => { throw new Error('sem rede'); })).toBeNull();
  });
});
