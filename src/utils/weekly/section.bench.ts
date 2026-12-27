import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { upsertSection } from './section';

// Nome *.bench.ts: usa node:fs e fica fora do build do app.

/** Grava a seção em docs/benchmarks/era-<data>.md (popularidade, ERA e anti-rateio). */
export const writeEraSection = (id: string, lines: string[]): void => {
  const file = `docs/benchmarks/era-${new Date().toISOString().slice(0, 10)}.md`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, upsertSection(existsSync(file) ? readFileSync(file, 'utf8') : '', id, lines.join('\n')));
};
