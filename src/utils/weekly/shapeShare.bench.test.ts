import { it, expect } from 'vitest';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { loadHistory } from '../loadHistory.bench';
import { pairedZ } from '../bias/evaluate';
import { fitShareModel, shareScore, type ShareModel } from '../sharePopularity';
import { countHits } from './hitStats';
import { vpeAntiSharePick, vpePick, vpeShapeSharePick } from './contenders';

// Rodada 6, pré-registrado: VPE-R2 (rateio com dezenas + forma) contra VPE e VPE-R.
//   npx vitest run --config vitest.backtest.config.ts src/utils/weekly/shapeShare
// Critério: (a) acertos pareados contra o VPE com z > −2 nos dois períodos; (b) divisão
// prevista (modelo walk-forward, só o passado) menor que a do VPE e a do VPE-R nos dois.

const REFIT = 25;
const PERIODS: [string, number, number][] = [['independente (1001–2000)', 1001, 2000], ['longo (≥ 2001)', 2001, Infinity]];
const IDS = ['vpe', 'vpe-r', 'vpe-r2'] as const;

it.each(PERIODS)('VPE-R2: %s', async (label, from, to) => {
  const all = await loadHistory(); // mais novo primeiro
  const targets = all.filter((g) => g.numero >= from && g.numero <= to);
  const hits: Record<string, number[]> = { vpe: [], 'vpe-r': [], 'vpe-r2': [] };
  const share: Record<string, number> = { vpe: 0, 'vpe-r': 0, 'vpe-r2': 0 };
  let model: ShareModel = fitShareModel([]);
  [...targets].reverse().forEach((target, i) => {
    const train = all.slice(all.indexOf(target) + 1);
    if (i % REFIT === 0) model = fitShareModel(train);
    const picks = { vpe: vpePick(train), 'vpe-r': vpeAntiSharePick(train), 'vpe-r2': vpeShapeSharePick(train) };
    for (const id of IDS) {
      hits[id].push(countHits(picks[id], target.listaDezenas));
      share[id] += shareScore(model, picks[id]);
    }
  });
  const n = targets.length, half = Math.floor(n / 2);
  const mean = (v: number[]) => v.reduce((a, x) => a + x, 0) / v.length;
  const row = (id: string) => {
    const [tot, old, rec] = [pairedZ(hits[id], hits.vpe), pairedZ(hits[id].slice(0, half), hits.vpe.slice(0, half)), pairedZ(hits[id].slice(half), hits.vpe.slice(half))];
    const pct = (Math.exp((share[id] - share.vpe) / n) - 1) * 100;
    return `| ${id} | ${mean(hits[id]).toFixed(3)} | ${id === 'vpe' ? '—' : `${tot.diff >= 0 ? '+' : ''}${tot.diff.toFixed(3)} (${tot.z.toFixed(2)}; ${old.z.toFixed(2)} / ${rec.z.toFixed(2)})`} | ${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% |`;
  };
  const lines = [
    '', `## VPE-R2 (anti-rateio + forma) — ${label}`, '', `Alvos: ${n}.`, '',
    '| Gerador | Acertos/jogo | Δ vs VPE (z; antigo / recente) | Divisão 14/15 prevista vs VPE |', '|---|---:|---:|---:|',
    ...IDS.map(row), '',
  ];
  const file = `docs/benchmarks/era-${new Date().toISOString().slice(0, 10)}.md`;
  (existsSync(file) ? appendFileSync : writeFileSync)(file, lines.join('\n'));
  expect(hits.vpe.length).toBe(n);
}, 3_600_000);
