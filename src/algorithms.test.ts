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

  it('VPE-R: 15 dezenas usa o critério com forma, 18 dezenas o por dezena; ambos válidos', async () => {
    const vpeR = ALGORITHMS.find((a) => a.id === 'vpeR')!;
    for (const q of [15, 18]) {
      const t = await vpeR.run([], q);
      expect(t).toHaveLength(q);
      expect(new Set(t).size).toBe(q);
      expect(t.every((n) => n >= 1 && n <= 25)).toBe(true);
    }
  }, 30_000);
});
