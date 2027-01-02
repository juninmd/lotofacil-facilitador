import { it, expect } from 'vitest';
import { loadHistory } from '../loadHistory.bench';
import { estimateBias, topByBias } from '../bias/biasModel';
import { pairedZ } from '../bias/evaluate';
import { LOTOFACIL_RULE } from '../lotofacilRule';
import { SHARE_WEIGHT } from '../spread';
import { generateBatch } from '../batch';
import { fitMapModel, mapScore } from '../displacementMap';
import { mulberry32 } from '../mc/rng';
import { countHits } from './hitStats';
import { writeEraSection } from './section.bench';

// Rodada 8: lote concentrado (o que o app fazia) contra lote espalhado, mesmos 1º jogo e custo, em concursos reais.
//   npx vitest run --config vitest.backtest.config.ts src/utils/weekly/batchSpread

const FROM = 2001, REFIT = 25;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

it.each([5, 10, 20])('lote espalhado × concentrado: %i jogos', async (count) => {
  const asc = (await loadHistory()).reverse();
  const targets = asc.filter((g) => g.numero >= FROM);
  const any = { old: [] as number[], cover: [] as number[], spread: [] as number[] }, prizes = { old: [] as number[], cover: [] as number[], spread: [] as number[] };
  let map = fitMapModel([]);
  for (const [i, target] of targets.entries()) {
    const past = asc.slice(0, asc.indexOf(target));
    if (i % REFIT === 0) map = fitMapModel(past);
    const bias = estimateBias(past.map((g) => g.listaDezenas), 1, false);
    const base = { count, quantity: 15, n: 25, run: (q: number) => topByBias(bias, q) };
    const old = await generateBatch({ ...base, rng: mulberry32(target.numero) });
    const cover = await generateBatch({ ...base, rng: mulberry32(target.numero), spread: { rule: LOTOFACIL_RULE } });
    const spread = await generateBatch({ ...base, rng: mulberry32(target.numero), spread: { rule: LOTOFACIL_RULE, cost: (t) => SHARE_WEIGHT * mapScore(map, t) } });
    for (const [id, batch] of [['old', old], ['cover', cover], ['spread', spread]] as const) {
      const paid = batch.filter((t) => countHits(t, target.listaDezenas) >= 11).length;
      any[id].push(paid > 0 ? 1 : 0); prizes[id].push(paid);
    }
  }
  const half = Math.floor(targets.length / 2);
  const pct = (v: number[]) => `${(mean(v) * 100).toFixed(1)}%`;
  const z3 = (v: typeof any, id: 'cover' | 'spread') => [[0, targets.length], [0, half], [half, targets.length]]
    .map(([a, b]) => pairedZ(v[id].slice(a, b), v.old.slice(a, b)).z.toFixed(1)).join(' / ');
  const row = (id: 'cover' | 'spread', label: string) => `| ${label} | ${pct(any[id])} | ${z3(any, id)} | ${mean(prizes[id]).toFixed(3)} | ${z3(prizes, id)} |`;
  writeEraSection(`lote-${count}`, [
    `## Lote de ${count} jogos (rodada 8): ${targets.length} concursos reais (≥ ${FROM})`, '',
    '| Montagem | Algum prêmio | z pareado vs concentrado (total / antiga / recente) | Prêmios por concurso | z pareado |', '|---|---:|---:|---:|---:|',
    `| concentrado (o app até a rodada 7) | ${pct(any.old)} | — | ${mean(prizes.old).toFixed(3)} | — |`,
    row('cover', 'só cobertura'), row('spread', '**cobertura + disputa (app)**'),
  ]);
  expect(any.spread).toHaveLength(targets.length);
}, 3_600_000);
