import { it, expect } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { analyze, vpeWalkForward } from '../utils/intl/lottery';
import { GAMES } from './catalog';
import { ALGORITHMS } from './generators';
import { toDraws } from './history';
import { evaluate, toMarkdown, type BenchResult } from './benchmark';
import type { GameResult } from './spec';

// Benchmark das loterias do motor genérico (fora do CI). Uma loteria só:
//   npx vitest run --config vitest.backtest.config.ts src/games -t megasena
// Atualize antes: node scripts/fetch_history.mjs <loteria>
// Gera docs/benchmarks/<loteria>-latest.json e docs/benchmarks/<loteria>-<data>.md.

const TARGETS = Number(process.env.BENCH_TARGETS ?? 2000);

it.each(GAMES)('benchmark $id de todos os geradores', (s) => {
  const history = (JSON.parse(readFileSync(`src/data/${s.id}-history.json`, 'utf8')) as GameResult[]).sort((a, b) => b.numero - a.numero);
  const sizes = [...new Set([s.minMarks, 10, 15])].filter((q) => q >= s.minMarks && q <= s.maxMarks);
  const rows: BenchResult[] = [];
  for (const a of ALGORITHMS) for (const q of sizes) rows.push(evaluate(s, history, a, TARGETS, q));
  const draws = toDraws(history);
  const forensics = analyze(draws, s, 200);
  const vpe = vpeWalkForward(draws, s, Math.max(100, draws.length - TARGETS));
  forensics.push({ id: 'VPE walk-forward: z log-verossimilhança', obs: vpe.z, p: NaN });
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync('docs/benchmarks', { recursive: true });
  writeFileSync(`docs/benchmarks/${s.id}-latest.json`, JSON.stringify({ date, lastContest: history[0].numero, rows, forensics }, null, 2));
  const md = toMarkdown(s, date, history[0].numero, rows, forensics);
  writeFileSync(`docs/benchmarks/${s.id}-${date}.md`, md);
  console.log(md);
  expect(rows).toHaveLength(ALGORITHMS.length * sizes.length);
}, 3_600_000);
