import { describe, expect, it, vi } from 'vitest';
import { generateBatch } from './batch';

const seeded = (s = 1) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const top = (q: number) => Array.from({ length: q }, (_, i) => i + 1);
const distinct = (ts: number[][]) => new Set(ts.map((t) => t.join(','))).size;
const base = { quantity: 6, n: 60, run: top, rng: seeded() };

describe('vários palpites de um gerador', () => {
  it('um jogo é exatamente o do gerador', async () => {
    expect(await generateBatch({ ...base, count: 1 })).toEqual([top(6)]);
  });

  it('gerador determinístico não repete o mesmo jogo: varia dentro das suas melhores dezenas', async () => {
    const out = await generateBatch({ ...base, count: 20 });
    expect(out[0]).toEqual(top(6));
    expect(distinct(out)).toBe(20);
    for (const t of out) {
      expect(new Set(t).size).toBe(6);
      expect([...t].sort((a, b) => a - b)).toEqual(t);
      expect(Math.max(...t)).toBeLessThanOrEqual(11);
    }
  });

  it('gerador aleatório é chamado de novo a cada jogo', async () => {
    let i = 0;
    const run = vi.fn(() => top(6).map((x) => x + i * 6).map((x, _k, a) => { if (x === a[5]) i++; return x; }));
    const out = await generateBatch({ ...base, run, count: 5 });
    expect(distinct(out)).toBe(5);
    expect(run).toHaveBeenCalledTimes(5);
  });

  it('dezenas fixas entram em todos os jogos', async () => {
    const out = await generateBatch({ ...base, quantity: 15, n: 25, fixed: [24, 25], count: 10 });
    expect(distinct(out)).toBe(10);
    for (const t of out) { expect(t).toHaveLength(15); expect(t).toEqual(expect.arrayContaining([24, 25])); }
  });

  it('com 14 fixas só existem 11 jogos: devolve os 11, sem repetir nem travar', async () => {
    const out = await generateBatch({ ...base, quantity: 15, n: 25, fixed: top(14), count: 20 });
    expect(out).toHaveLength(11);
    expect(distinct(out)).toBe(11);
  });

  it('gerador que falha com grupo maior ainda rende variações válidas', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const run = (q: number) => { if (q > 6) throw new Error('tamanho'); return top(q); };
    const out = await generateBatch({ ...base, run, count: 4 });
    expect(distinct(out)).toBe(4);
    expect(out.flat().every((x) => x >= 1 && x <= 60)).toBe(true);
  });

  it('volante cheio (20 de 25, 50 de 100) também gera jogos distintos', async () => {
    expect(distinct(await generateBatch({ ...base, quantity: 20, n: 25, count: 20 }))).toBe(20);
    expect(distinct(await generateBatch({ ...base, quantity: 50, n: 100, count: 20 }))).toBe(20);
  });
});
