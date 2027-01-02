import { describe, expect, it } from 'vitest';
import { generateBatch } from './batch';
import { SHARE_WEIGHT, jointPrizeChance, spreadBatch, ticketPrizeChance, type PrizeRule } from './spread';
import { LOTOFACIL_RULE, lotofacilBatchChance } from './lotofacilRule';
import { mulberry32 } from './mc/rng';

const MEGA_RULE: PrizeRule = { n: 60, k: 6, paid: (h) => h >= 4 };
const top = (q: number) => Array.from({ length: q }, (_, i) => i + 1);
const keys = (ts: number[][]) => new Set(ts.map((t) => t.join())).size;
const common = (a: number[], b: number[]) => a.filter((x) => b.includes(x)).length;

describe('chance exata de prêmio', () => {
  it('bate com a tabela oficial: Mega 1 em 2.298, Lotofácil 10,6% por jogo', () => {
    expect(1 / ticketPrizeChance(MEGA_RULE, 6)).toBeCloseTo(2298, 0);
    expect(ticketPrizeChance(LOTOFACIL_RULE, 15)).toBeCloseTo(0.1059, 4);
  });

  it('par de jogos: confere com a enumeração de todos os sorteios de um volante pequeno', () => {
    const rule: PrizeRule = { n: 8, k: 3, paid: (h) => h >= 2 };
    for (const shared of [0, 1, 2, 3, 4]) {
      const a = [1, 2, 3, 4], b = [...a.slice(0, shared), ...[5, 6, 7, 8].slice(0, 4 - shared)];
      let both = 0, total = 0;
      for (let x = 1; x <= 8; x++) for (let y = x + 1; y <= 8; y++) for (let z = y + 1; z <= 8; z++) {
        total++;
        if (rule.paid(common(a, [x, y, z])) && rule.paid(common(b, [x, y, z]))) both++;
      }
      expect(jointPrizeChance(rule, 4, shared)).toBeCloseTo(both / total, 12);
    }
    expect(jointPrizeChance(rule, 5, 1)).toBe(0); // 5 + 5 − 1 não cabe em 8
  });

  it('quanto mais dezenas em comum, mais os jogos ganham juntos', () => {
    const j = [6, 8, 10, 12, 14].map((o) => jointPrizeChance(LOTOFACIL_RULE, 15, o));
    expect([...j].sort((a, b) => a - b)).toEqual(j);
  });
});

describe('lote espalhado', () => {
  it('Lotofácil: 10 jogos passam de ~50% (concentrado) para mais de 75% de chance de algum prêmio', async () => {
    const base = { count: 10, quantity: 15, n: 25, run: top, rng: mulberry32(1) };
    const old = await generateBatch(base);
    const spread = await generateBatch({ ...base, spread: { rule: LOTOFACIL_RULE } });
    expect(spread[0]).toEqual(top(15));
    expect(keys(spread)).toBe(10);
    expect(lotofacilBatchChance(old)).toBeLessThan(0.55);
    expect(lotofacilBatchChance(spread)).toBeGreaterThan(0.75);
  });

  it('Mega: 10 jogos cobrem quase todo o volante sem repetir mais de 1 dezena entre si', () => {
    const t = spreadBatch({ rule: MEGA_RULE, first: [3, 8, 21, 34, 47, 59], count: 10, rng: mulberry32(2) });
    for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) expect(common(t[i], t[j])).toBeLessThanOrEqual(1);
  });

  it('nenhuma dezena domina o lote, mesmo que seja de longe a menos disputada', () => {
    const t = spreadBatch({ rule: MEGA_RULE, first: [3, 8, 21, 34, 47, 59], count: 10, rng: mulberry32(2), cost: (x) => (x.includes(40) ? -1 : 0) });
    expect(t.filter((x) => x.includes(40)).length).toBeLessThanOrEqual(2);
  });

  it('mantém as fixas, as apostas válidas e para quando as combinações acabam', () => {
    const t = spreadBatch({ rule: LOTOFACIL_RULE, first: top(15), count: 10, fixed: [1, 2, 3], rng: mulberry32(3) });
    expect(keys(t)).toBe(10);
    for (const x of t) { expect(x).toHaveLength(15); expect(x).toEqual([...new Set(x)].sort((a, b) => a - b)); expect(x.slice(0, 3)).toEqual([1, 2, 3]); expect(x.at(-1)).toBeLessThanOrEqual(25); }
    const few = spreadBatch({ rule: LOTOFACIL_RULE, first: top(15), count: 20, fixed: top(14), rng: mulberry32(3) });
    expect(keys(few)).toBe(11);
  });

  it('com a disputa no critério, divide menos o prêmio sem perder cobertura', () => {
    const share = (t: number[]) => t.filter((n) => n <= 5).length / 5; // dezenas 1–5 "populares"
    const run = (s?: typeof share) => spreadBatch({ rule: LOTOFACIL_RULE, first: top(15), count: 5, rng: mulberry32(4), cost: s && ((t) => SHARE_WEIGHT * s(t)) });
    const sum = (ts: number[][]) => ts.reduce((a, t) => a + share(t), 0);
    expect(sum(run(share))).toBeLessThanOrEqual(sum(run()));
    expect(lotofacilBatchChance(run(share))).toBeGreaterThan(lotofacilBatchChance(run()) - 0.02);
  });
});
