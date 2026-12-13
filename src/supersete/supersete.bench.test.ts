import { it, expect } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { vpeWalkForward } from '../utils/intl/lottery';
import { SUPER_ALGORITHMS } from './generators';
import { columnDraws, type SuperResult } from './history';
import { columnChi2, evaluateSuper, superMarkdown } from './benchmark';
import { COLUMNS, DIGITS } from './rules';

// Benchmark do Super Sete (fora do CI): npx vitest run --config vitest.backtest.config.ts src/supersete
// Atualize antes: node scripts/fetch_history.mjs supersete

it('benchmark Super Sete', () => {
  const history = (JSON.parse(readFileSync('src/data/supersete-history.json', 'utf8')) as SuperResult[]).sort((a, b) => b.numero - a.numero);
  const rows = SUPER_ALGORITHMS.flatMap((a) => [7, 14].map((m) => evaluateSuper(history, a, 2000, m)));
  const chi = columnChi2(history);
  const vpeZ = Array.from({ length: COLUMNS }, (_, c) => vpeWalkForward(columnDraws(history, c), { id: 'col', n: DIGITS, k: 1 }, Math.floor(history.length / 2)).z);
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync('docs/benchmarks', { recursive: true });
  writeFileSync('docs/benchmarks/supersete-latest.json', JSON.stringify({ date, lastContest: history[0].numero, rows, chi, vpeZ }, null, 2));
  writeFileSync(`docs/benchmarks/supersete-${date}.md`, superMarkdown(date, history[0].numero, rows, chi, vpeZ));
  expect(rows).toHaveLength(SUPER_ALGORITHMS.length * 2);
}, 3_600_000);
