import { describe, expect, it } from 'vitest';
import { ALGORITHMS, DEFAULT_ALGORITHM, GROUPS } from './algorithms';

// Só VPE e VPE-R passaram fora da amostra (docs/LEARNINGS.md); o resto fica em "explorar".
describe('registro de algoritmos', () => {
  it('recomenda exatamente os que têm evidência, e o padrão é um deles', () => {
    expect(ALGORITHMS.filter((a) => a.recommended).map((a) => a.id)).toEqual(['vpe', 'vpeR']);
    expect(DEFAULT_ALGORITHM).toBe('vpe');
  });

  it('todo algoritmo tem grupo conhecido e id único', () => {
    expect(new Set(ALGORITHMS.map((a) => a.id)).size).toBe(ALGORITHMS.length);
    for (const a of ALGORITHMS) expect(GROUPS).toContain(a.group);
  });
});
