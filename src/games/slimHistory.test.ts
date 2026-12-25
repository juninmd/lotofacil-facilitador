import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { slimHistory } from '../../slimHistory';

const DATA = new URL('../data/', import.meta.url);

describe('histórico publicado', () => {
  it.each(readdirSync(DATA).filter((f) => f.endsWith('-history.json')))('%s perde só a ordem do sorteio', (file) => {
    const json = readFileSync(new URL(file, DATA), 'utf8');
    const original = JSON.parse(json) as Record<string, unknown>[];
    const slim = JSON.parse(slimHistory(json)) as Record<string, unknown>[];
    expect(slim).toHaveLength(original.length);
    expect(slim).toEqual(original.map((draw) => Object.fromEntries(Object.entries(draw).filter(([key]) => key !== 'ordemSorteio'))));
  });
});
