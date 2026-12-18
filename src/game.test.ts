import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGame } from './game';

describe('getGame', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('never turns an invalid contest number into the latest draw', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });

    for (const invalid of [0, -3, 2.5]) {
      expect(await getGame(invalid)).toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches the requested contest by number', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ numero: 42, listaDezenas: ['01', '02'], dataApuracao: 'x', listaRateioPremio: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });

    const game = await getGame(42);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/lotofacil\/42$/));
    expect(game?.listaDezenas).toEqual([1, 2]);
  });

  it('ignores a malformed cached contest, clears it and refetches', async () => {
    const removeItem = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ numero: 43, listaDezenas: ['01', '02'], dataApuracao: 'x', listaRateioPremio: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('localStorage', {
      getItem: () => JSON.stringify({ numero: 43, listaDezenas: 'not-an-array' }),
      setItem: () => undefined,
      removeItem,
    });

    const game = await getGame(43);
    expect(game?.numero).toBe(43);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(removeItem).toHaveBeenCalledWith('lf_game_43');
  });

  it('rejects an API response for a different contest number than requested', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ numero: 99, listaDezenas: ['01', '02'], dataApuracao: 'x', listaRateioPremio: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });

    expect(await getGame(44)).toBeNull();
  });
});
