import { it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadHistory } from '../loadHistory.bench';
import { eraPredictive } from '../bias/eraBocpd';
import { runBenchmark } from './benchmark';
import { eraPicker, randomPick, vpePick } from './contenders';
import { pairedVerdict, pairedVsRefs } from './paired';

// Benchmark do ERA (rodada 5) nos três períodos do critério pré-registrado:
//   npx vitest run --config vitest.backtest.config.ts src/utils/weekly/era
// Escreve docs/benchmarks/era-<data>.md (o vitest esconde console.log quando passa).

const PERIODS = [
  { name: 'longo (≥ 2001)', upTo: Infinity, from: 2001 },
  { name: 'independente (1001–2000)', upTo: 2000, from: 1001 },
  { name: 'amostra nova (> 3738)', upTo: Infinity, from: 3739 },
];

it('ERA contra VPE e acaso nos três períodos', async () => {
  const all = await loadHistory();
  const lines = ['# ERA (mudança de era) — rodada 5', '', `Base até o concurso ${all[0].numero}.`, ''];
  lines.push('| Período | Gerador | Alvos | Acertos/jogo | z vs acaso | z antigo | z recente |', '|---|---|---:|---:|---:|---:|---:|');
  const paired: string[] = ['| Período | Δ vs VPE | z pareado | z antigo | z recente | Veredito |', '|---|---:|---:|---:|---:|---|'];
  for (const p of PERIODS) {
    const history = all.filter((g) => g.numero <= p.upTo);
    const targets = history.filter((g) => g.numero >= p.from).length;
    const rows = await runBenchmark(history, [
      { id: 'random', window: 100, targets, run: randomPick },
      { id: 'vpe', window: Infinity, targets, run: (t) => vpePick(t) },
      { id: 'era', window: Infinity, targets, run: eraPicker() },
    ]);
    for (const r of rows) lines.push(`| ${p.name} | ${r.id} | ${r.targets} | ${r.avgHits.toFixed(3)} | ${r.z.toFixed(2)} | ${r.zOld.toFixed(2)} | ${r.zNew.toFixed(2)} |`);
    for (const q of pairedVsRefs(rows, ['vpe']).filter((x) => x.id === 'era'))
      paired.push(`| ${p.name} | ${q.diff >= 0 ? '+' : ''}${q.diff.toFixed(3)} | ${q.z} | ${q.zOld} | ${q.zNew} | ${pairedVerdict(q)} |`);
  }
  // Onde o ERA acha que a era atual começou, visto em cada ponto do histórico.
  const asc = [...all].reverse();
  const { eraStart } = eraPredictive(asc.map((g) => g.listaDezenas));
  const at = [500, 1000, 1500, 2000, 2500, 3000, 3500, asc.length];
  const eras = at.map((t) => `| ${asc[t - 1].numero} | ${asc[Math.min(eraStart[t], asc.length - 1)].numero} |`);
  lines.push('', '## Pareado contra o VPE (mesmos alvos)', '', ...paired);
  lines.push('', '## Início mais provável da era atual', '', '| Visto no concurso | Era começa no concurso |', '|---:|---:|', ...eras, '');
  mkdirSync('docs/benchmarks', { recursive: true });
  writeFileSync(`docs/benchmarks/era-${new Date().toISOString().slice(0, 10)}.md`, lines.join('\n'));
  expect(paired.length).toBeGreaterThan(2);
}, 3_600_000);
