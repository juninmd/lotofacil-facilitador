import { it, expect } from 'vitest';
import type { LotofacilResult } from '../../game';
import { loadHistory } from '../loadHistory.bench';
import { pairedZ } from '../bias/evaluate';
import { fitMapModel, mapScore } from '../displacementMap';
import { fitShareModel, logRatio, shareScore } from '../sharePopularity';
import { countHits } from './hitStats';
import { corrZ } from './corr';
import { vpeMapSharePick, vpePick, vpeShapeSharePick } from './contenders';
import { writeEraSection } from './section.bench';

// Rodada 7, pré-registrado (critérios em docs/LEARNINGS.md):
//   npx vitest run --config vitest.backtest.config.ts src/utils/weekly/mapShare
// 1) mapa de deslocamentos contra o modelo do app; 2) VPE-R3 contra VPE e VPE-R2;
// 3) o modelo treinado só na faixa de 14 prevê os ganhadores de 15?

const REFIT = 25;
const PERIODS: [string, number, number][] = [['independente (1001–2000)', 1001, 2000], ['longo (≥ 2001)', 2001, Infinity]];
const winners = (g: LotofacilResult, faixa: number) => g.listaRateioPremio.find((r) => r.faixa === faixa)?.numeroDeGanhadores ?? 0;
const mean = (v: number[]) => v.reduce((a, x) => a + x, 0) / v.length;

/** "total (antiga / recente)" de um z calculado por fatia; `v` do mais antigo ao mais novo. */
const halves = (n: number, z: (lo: number, hi: number) => number) =>
  [z(0, n), z(0, Math.floor(n / 2)), z(Math.floor(n / 2), n)].map((x) => x.toFixed(2));

it.each(PERIODS)('mapa de deslocamentos: %s', async (label, from, to) => {
  const asc = (await loadHistory()).reverse();
  const targets = asc.filter((g) => g.numero >= from && g.numero <= to);
  let app = fitShareModel([]), map = fitMapModel([]), c15 = 0;
  const y: number[] = [], pApp: number[] = [], pMap: number[] = [], res15: number[] = [], s15 = { app: [] as number[], map: [] as number[] }, w15: number[] = [], e15: number[] = [];
  const hits = { vpe: [] as number[], r2: [] as number[], r3: [] as number[] };
  const r3Scores: number[] = [];
  const share = { vpe: 0, r2: 0, r3: 0 }, shareApp = { vpe: 0, r2: 0, r3: 0 };
  targets.forEach((target, i) => {
    const past = asc.slice(0, asc.indexOf(target));
    const train = [...past].reverse(); // os geradores recebem o mais novo primeiro
    if (i % REFIT === 0) {
      [app, map] = [fitShareModel(past), fitMapModel(past)];
      c15 = past.reduce((a, g) => a + winners(g, 1), 0) / past.reduce((a, g) => a + winners(g, 5), 0);
    }
    const [a, m] = [shareScore(app, target.listaDezenas), mapScore(map, target.listaDezenas)];
    if (Number.isFinite(logRatio(target))) { y.push(logRatio(target)); pApp.push(a); pMap.push(m); }
    const expected = c15 * winners(target, 5); // sem popularidade, 15 e 11 crescem juntos com o volume
    if (expected > 0) {
      w15.push(winners(target, 1)); e15.push(expected); s15.app.push(a); s15.map.push(m);
      res15.push((winners(target, 1) - expected) / Math.sqrt(expected));
    }
    const picks = { vpe: vpePick(train), r2: vpeShapeSharePick(train), r3: vpeMapSharePick(train) };
    r3Scores.push(mapScore(map, picks.r3));
    for (const id of ['vpe', 'r2', 'r3'] as const) {
      hits[id].push(countHits(picks[id], target.listaDezenas));
      share[id] += mapScore(map, picks[id]);
      shareApp[id] += shareScore(app, picks[id]);
    }
  });
  const inc = (lo: number, hi: number) => corrZ(
    pMap.slice(lo, hi).map((v, k) => v - pApp[lo + k]), y.slice(lo, hi).map((v, k) => v - pApp[lo + k]));
  const z15 = (s: number[]) => halves(s.length, (lo, hi) => corrZ(s.slice(lo, hi), res15.slice(lo, hi)).z);
  // Ganhadores de 15 reais / esperados pelo volume, nos quintis da previsão.
  const quintile = (s: number[], q: number) => {
    const idx = s.map((_, k) => k).sort((a, b) => s[a] - s[b]).slice(Math.floor((q * s.length) / 5), Math.floor(((q + 1) * s.length) / 5));
    return (idx.reduce((a, k) => a + w15[k], 0) / idx.reduce((a, k) => a + e15[k], 0)).toFixed(2);
  };
  // Cauda: o VPE-R3 escolhe o extremo do modelo, então a previsão tem de valer também lá.
  const tail = (s: number[], share: number) => {
    const idx = s.map((_, k) => k).sort((a, b) => s[a] - s[b]).slice(0, Math.round(share * s.length));
    const vs = (v: number[]) => `${((Math.exp(mean(idx.map((k) => v[k])) - mean(v)) - 1) * 100).toFixed(0)}%`;
    return `${vs(s)} → ${vs(y)}`;
  };
  const below = mean(r3Scores.map((r) => pMap.filter((p) => p < r).length / pMap.length));
  const n = targets.length;
  const pct = (v: typeof share, id: 'r2' | 'r3') => `${((Math.exp((v[id] - v.vpe) / n) - 1) * 100).toFixed(1)}%`;
  const row = (id: 'r2' | 'r3') => {
    const z = halves(n, (lo, hi) => pairedZ(hits[id].slice(lo, hi), hits.vpe.slice(lo, hi)).z);
    return `| vpe-${id} | ${mean(hits[id]).toFixed(3)} | ${(mean(hits[id]) - mean(hits.vpe)).toFixed(3)} (${z[0]}; ${z[1]} / ${z[2]}) | ${pct(shareApp, id)} | ${pct(share, id)} |`;
  };
  const iz = halves(y.length, (lo, hi) => inc(lo, hi).z);
  const [za, zm] = [z15(s15.app), z15(s15.map)];
  writeEraSection(`mapa-${from}`, [
    `## Mapa de deslocamentos e prova na faixa de 15 (rodada 7) — ${label}`, '',
    '| Métrica | Modelo do app | Com o mapa |', '|---|---:|---:|',
    `| r previsto × ganhadores de 14 (${y.length} alvos) | ${corrZ(pApp, y).r.toFixed(3)} | ${corrZ(pMap, y).r.toFixed(3)} |`,
    `| Ganho incremental z (antigo / recente) | — | ${iz[0]} (${iz[1]} / ${iz[2]}) |`,
    `| Prevê ganhadores de 15, z (antigo / recente) | ${za[0]} (${za[1]} / ${za[2]}) | ${zm[0]} (${zm[1]} / ${zm[2]}) |`,
    ...[0, 1, 2, 3, 4].map((q) => `| Ganhadores de 15, real ÷ esperado, quintil ${q + 1}${q === 0 ? ' (menos disputado)' : ''} | ${quintile(s15.app, q)} | ${quintile(s15.map, q)} |`),
    ...[0.05, 0.1, 0.2].map((q) => `| Ganhadores de 14 vs média, ${q * 100}% menos disputados: previsto → real | ${tail(pApp, q)} | ${tail(pMap, q)} |`),
    `| Sorteios com previsão menor que a do jogo VPE-R3 | — | ${(below * 100).toFixed(1)}% |`,
    '', '| Gerador | Acertos/jogo | Δ vs VPE (z; antigo / recente) | Divisão vs VPE (modelo do app) | Divisão vs VPE (mapa) |', '|---|---:|---:|---:|---:|',
    `| vpe | ${mean(hits.vpe).toFixed(3)} | — | — | — |`, row('r2'), row('r3'),
  ]);
  expect(hits.r3.length).toBe(n);
}, 3_600_000);
