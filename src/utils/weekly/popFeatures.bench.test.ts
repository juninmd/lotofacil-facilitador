import { it, expect } from 'vitest';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import type { LotofacilResult } from '../../game';
import { loadHistory } from '../loadHistory.bench';
import { drawFeatures, fitRidge, predictRidge } from '../popularityFeatures';

// Rodada 6, pré-registrado: a popularidade ALÉM da dezena prevê o rateio fora da amostra?
//   npx vitest run --config vitest.backtest.config.ts src/utils/weekly/popFeatures
// Base: ridge (λ = 5) do log(ganhadores14/ganhadores11) nas 25 indicadoras (= fitPopularity).
// Estendido: + repetidas do anterior, pares consecutivos, linhas/colunas cheias.
// Critério: o ganho incremental (ŷ_ext − ŷ_base contra y − ŷ_base) com z ≥ 2 no total
// e z ≥ 1 em cada metade. Walk-forward desde o 2001, reajuste a cada 25 alvos.

const FROM = 2001;
const REFIT = 25;
const LAMBDA = 5;
const BUCKETS: [number, number][] = [[0, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 14]];

const logRatio = (g: LotofacilResult): number => {
  const w = (f: number) => g.listaRateioPremio?.find((r) => r.faixa === f)?.numeroDeGanhadores ?? 0;
  return w(2) > 0 && w(5) > 0 ? Math.log(w(2) / w(5)) : NaN;
};

const indicators = (d: number[]) => {
  const x = new Array(25).fill(0);
  for (const n of d) if (n >= 1 && n <= 25) x[n - 1] = 1;
  return x;
};

const corrZ = (a: number[], b: number[]) => {
  const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  a.forEach((v, i) => { sab += (v - ma) * (b[i] - mb); saa += (v - ma) ** 2; sbb += (b[i] - mb) ** 2; });
  const r = saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
  return { r, z: r * Math.sqrt(n) };
};

// Período independente 1001–2000 (não usado para escolher nada) e o longo ≥ 2001.
const PERIODS: [string, number, number][] = [['independente (1001–2000)', 1001, 2000], ['longo (≥ 2001)', FROM, Infinity]];

it.each(PERIODS)('popularidade além da dezena: %s', async (label, from, to) => {
  const all = await loadHistory(); // mais novo primeiro
  const rows = all.map((g, i) => {
    const base = indicators(g.listaDezenas);
    const f = drawFeatures(g.listaDezenas, all[i + 1]?.listaDezenas ?? []);
    return { numero: g.numero, y: logRatio(g), base, ext: [...base, ...f] };
  }).filter((r) => Number.isFinite(r.y)).reverse(); // mais antigo primeiro
  const start = rows.findIndex((r) => r.numero >= from);
  const end = rows.findIndex((r) => r.numero > to);
  const y: number[] = [], pb: number[] = [], pe: number[] = [], pairs: number[] = [];
  let mb = fitRidge([], LAMBDA), me = mb;
  for (let t = start; t < (end < 0 ? rows.length : end); t++) {
    if ((t - start) % REFIT === 0) {
      const past = rows.slice(0, t);
      mb = fitRidge(past.map((r) => ({ x: r.base, y: r.y })), LAMBDA);
      me = fitRidge(past.map((r) => ({ x: r.ext, y: r.y })), LAMBDA);
    }
    pairs.push(rows[t].ext[26]);
    y.push(rows[t].y); pb.push(predictRidge(mb, rows[t].base)); pe.push(predictRidge(me, rows[t].ext));
  }
  const inc = (lo: number, hi: number) => corrZ(
    pe.slice(lo, hi).map((v, i) => v - pb[lo + i]),
    y.slice(lo, hi).map((v, i) => v - pb[lo + i]),
  );
  const n = y.length, half = Math.floor(n / 2);
  const [tot, old, rec] = [inc(0, n), inc(0, half), inc(half, n)];
  const passes = tot.z >= 2 && old.z >= 1 && rec.z >= 1;
  const fmt = (v: number) => v.toFixed(3);
  const names = ['repetidas do anterior', 'pares consecutivos', 'linhas/colunas cheias'];
  const lines = [
    '', `## Popularidade além da dezena (rodada 6) — ${label}`, '',
    '| Métrica | Valor |', '|---|---:|',
    `| Alvos com rateio | ${n} |`,
    `| r base (25 dezenas) × real | ${fmt(corrZ(pb, y).r)} |`,
    `| r estendido × real | ${fmt(corrZ(pe, y).r)} |`,
    `| Ganho incremental r (z; antigo / recente) | ${fmt(tot.r)} (${tot.z.toFixed(2)}; ${old.z.toFixed(2)} / ${rec.z.toFixed(2)}) |`,
    ...names.map((s, j) => `| Coeficiente final: ${s} | ${fmt(me.coef[25 + j])} |`),
    `| Veredito (z ≥ 2 e metades ≥ 1) | ${passes ? 'passa' : 'não passa'} |`,
    '', '**Calibração por nº de pares consecutivos** (fora da amostra; resíduo = real − base)', '',
    '| Pares | Alvos | Resíduo real | Previsto pelo estendido |', '|---:|---:|---:|---:|',
    ...BUCKETS.map(([lo, hi]) => {
      const idx = pairs.map((p, i) => (p >= lo && p <= hi ? i : -1)).filter((i) => i >= 0);
      const avg = (f: (i: number) => number) => idx.reduce((a, i) => a + f(i), 0) / Math.max(1, idx.length);
      return `| ${lo === hi ? lo : `${lo}–${hi}`} | ${idx.length} | ${fmt(avg((i) => y[i] - pb[i]))} | ${fmt(avg((i) => pe[i] - pb[i]))} |`;
    }),
    '',
  ];
  const file = `docs/benchmarks/era-${new Date().toISOString().slice(0, 10)}.md`;
  (existsSync(file) ? appendFileSync : writeFileSync)(file, lines.join('\n'));
  expect(n).toBeGreaterThan(0);
}, 3_600_000);
