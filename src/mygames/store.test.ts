import { beforeEach, describe, expect, it } from 'vitest';
import { createMyGames, MAX_TICKETS, type KeyValue } from './store';

const memory = (): KeyValue & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};
let seq = 0;
const deps = { now: () => '2026-12-15T10:00:00.000Z', newId: () => `id${++seq}` };

describe('createMyGames', () => {
  let kv: ReturnType<typeof memory>;
  beforeEach(() => { kv = memory(); seq = 0; });

  it('salva, ordena as dezenas e lista o mais recente primeiro', () => {
    const s = createMyGames('lotofacil', kv, deps);
    s.add([3, 1, 2], 'VPE', 3852);
    s.add([4, 5, 6], 'Manual', 3852);
    expect(s.list().map((t) => t.label)).toEqual(['Manual', 'VPE']);
    expect(s.list()[1]).toEqual({ id: 'id1', numbers: [1, 2, 3], label: 'VPE', savedAt: deps.now(), firstContest: 3852 });
  });

  it('não duplica o mesmo jogo para o mesmo concurso', () => {
    const s = createMyGames('lotofacil', kv, deps);
    s.add([1, 2, 3], 'a', 10);
    s.add([3, 2, 1], 'b', 10);
    expect(s.list()).toHaveLength(1);
  });

  it('remove por id e separa as listas por loteria', () => {
    const a = createMyGames('lotofacil', kv, deps), b = createMyGames('quina', kv, deps);
    const t = a.add([1, 2, 3], 'x', 1);
    b.add([7, 8, 9], 'y', 1);
    a.remove(t.id);
    expect(a.list()).toEqual([]);
    expect(b.list()).toHaveLength(1);
  });

  it(`guarda no máximo ${MAX_TICKETS} jogos (descarta os mais antigos)`, () => {
    const s = createMyGames('lotofacil', kv, deps);
    for (let i = 0; i < MAX_TICKETS + 5; i++) s.add([i + 1], `j${i}`, 1);
    expect(s.list()).toHaveLength(MAX_TICKETS);
    expect(s.list().at(-1)?.label).toBe('j5');
  });

  it('ignora conteúdo corrompido ou adulterado no armazenamento', () => {
    kv.setItem('lf_mygames_lotofacil', '{nope');
    expect(createMyGames('lotofacil', kv, deps).list()).toEqual([]);
    kv.setItem('lf_mygames_lotofacil', JSON.stringify([{ id: 'a', numbers: ['<img>'], label: 1, savedAt: '', firstContest: 1 }, { id: 'b', numbers: [1, 2], label: 'ok', savedAt: '', firstContest: 2 }, { id: 'c', numbers: [1, 1, 2], label: 'dup', savedAt: '', firstContest: 2 }]));
    expect(createMyGames('lotofacil', kv, deps).list().map((t) => t.id)).toEqual(['b']);
  });

  it('importa em lote preservando o instante salvo e ignorando duplicados', () => {
    const s = createMyGames('lotofacil', kv, deps);
    s.add([1, 2, 3], 'antigo', 10);
    const r = s.importTickets([
      { numbers: [4, 5, 6], label: 'importado', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 11 },
      { numbers: [6, 5, 4], label: 'repetido no lote', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 11 },
      { numbers: [3, 2, 1], label: 'ja salvo', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 10 },
    ]);
    expect(r).toEqual({ added: 1, skipped: 2 });
    expect(s.list()).toHaveLength(2);
    expect(s.list()[0]).toEqual({ id: 'id2', numbers: [4, 5, 6], label: 'importado', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 11 });
    expect(s.list()[1]?.label).toBe('antigo');
  });

  it(`importação também respeita o limite de ${MAX_TICKETS} jogos`, () => {
    const s = createMyGames('lotofacil', kv, deps);
    for (let i = 0; i < 40; i++) s.add([i + 1], `j${i}`, 1);
    const incoming = Array.from({ length: 20 }, (_, i) => ({ numbers: [i + 1], label: `i${i}`, savedAt: deps.now(), firstContest: 2 }));
    expect(s.importTickets(incoming)).toEqual({ added: 20, skipped: 0 });
    expect(s.list()).toHaveLength(MAX_TICKETS);
    expect(s.list().some((t) => t.label === 'i19')).toBe(true);
    expect(s.list().some((t) => t.label === 'j0')).toBe(false);
  });

  it('armazenamento indisponível não derruba o app', () => {
    const broken: KeyValue = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('quota'); } };
    const s = createMyGames('lotofacil', broken, deps);
    expect(s.list()).toEqual([]);
    expect(() => s.add([1], 'x', 1)).not.toThrow();
    expect(() => s.importTickets([{ numbers: [2], label: 'y', savedAt: deps.now(), firstContest: 1 }])).not.toThrow();
  });
});
