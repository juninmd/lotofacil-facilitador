import { it, expect } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { analyze, vpeWalkForward } from '../utils/intl/lottery';
import { MEGA_ALGORITHMS } from './generators';
import { toDraws, type MegaResult } from './history';
import { evaluateMega, toMarkdown, type MegaBenchResult } from './benchmark';
import { MEGA } from './rules';

// Benchmark da MEGA-SENA (fora do CI). Rode:
//   npx vitest run --config vitest.backtest.config.ts src/mega
// Atualize antes: node scripts/fetch_history.mjs megasena
// Gera docs/benchmarks/megasena-latest.json e docs/benchmarks/megasena-<data>.md.

const TARGETS = Number(process.env.MEGA_TARGETS ?? 2000);
const SIZES = [6, 10, 15];

it('benchmark Mega-Sena de todos os geradores', () => {
  const history = (JSON.parse(readFileSync('src/data/megasena-history.json', 'utf8')) as MegaResult[]).sort((a, b) => b.numero - a.numero);
  const rows: MegaBenchResult[] = [];
  for (const a of MEGA_ALGORITHMS) for (const q of SIZES) rows.push(evaluateMega(history, a, TARGETS, q));
  const draws = toDraws(history);
  const forensics = analyze(draws, MEGA, 200);
  const vpe = vpeWalkForward(draws, MEGA, Math.max(100, draws.length - TARGETS));
  forensics.push({ id: 'VPE walk-forward: z log-verossimilhança', obs: vpe.z, p: NaN });
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync('docs/benchmarks', { recursive: true });
  writeFileSync('docs/benchmarks/megasena-latest.json', JSON.stringify({ date, lastContest: history[0].numero, rows, forensics }, null, 2));
  const md = toMarkdown(date, history[0].numero, rows, forensics);
  writeFileSync(`docs/benchmarks/megasena-${date}.md`, md);
  console.log(md);
  expect(rows).toHaveLength(MEGA_ALGORITHMS.length * SIZES.length);
}, 3_600_000);
