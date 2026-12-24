import { describe, expect, it } from 'vitest';
import { comb } from './probability';
import {
  buildAbbreviatedWheel,
  guaranteeRange,
  verifyWheelGuarantee,
} from './abbreviatedWheel';

const pool = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('desdobramento abreviado com garantia condicional', () => {
  it('calcula a faixa de garantia de um pool', () => {
    expect(guaranteeRange(16)).toEqual({ min: 14, max: 15 });
    expect(guaranteeRange(17)).toEqual({ min: 13, max: 15 });
    expect(guaranteeRange(18)).toEqual({ min: 12, max: 15 });
    expect(() => guaranteeRange(15)).toThrow();
    expect(() => guaranteeRange(19)).toThrow();
  });

  it('rejeita pool inválido e garantia fora da faixa', () => {
    expect(() => buildAbbreviatedWheel([1, 2, 3], 14)).toThrow(/entre 16 e 18/);
    expect(() => buildAbbreviatedWheel([...pool(16), 1], 14)).toThrow(/repetir/);
    expect(() => buildAbbreviatedWheel([0, ...pool(16).slice(1)], 14)).toThrow(/entre 1 e 25/);
    expect(() => buildAbbreviatedWheel(pool(16), 13)).toThrow(/entre 14 e 15/);
    expect(() => buildAbbreviatedWheel(pool(16), 15.5)).toThrow(/entre 14 e 15/);
  });

  it('devolve jogos válidos, ordenados e determinísticos', () => {
    const custom = [...pool(15), 17, 18];
    const a = buildAbbreviatedWheel([...custom].reverse(), 14);
    const b = buildAbbreviatedWheel(custom, 14);
    expect(a).toEqual(b);
    expect(a.every((t) => t.length === 15 && new Set(t).size === 15)).toBe(true);
    expect(a.every((t) => t.every((n) => custom.includes(n)))).toBe(true);
    expect(a.every((t) => t.every((n, i) => i === 0 || n > t[i - 1]))).toBe(true);
    expect(new Set(a.map((t) => t.join(','))).size).toBe(a.length);
  });

  it('com a garantia mínima basta um jogo', () => {
    expect(buildAbbreviatedWheel(pool(16), 14)).toEqual([pool(16).slice(0, 15)]);
    expect(buildAbbreviatedWheel(pool(17), 13).length).toBe(1);
    expect(buildAbbreviatedWheel(pool(18), 12).length).toBe(1);
  });

  it('garantia 15 equivale ao fechamento completo', () => {
    expect(buildAbbreviatedWheel(pool(16), 15)).toHaveLength(comb(16, 15));
    expect(buildAbbreviatedWheel(pool(17), 15)).toHaveLength(comb(17, 15));
  });

  it('16 dezenas: 14 pontos com 1 jogo e 15 pontos com 16', () => {
    const one = buildAbbreviatedWheel(pool(16), 14);
    expect(one).toHaveLength(1);
    expect(verifyWheelGuarantee(one, pool(16))).toBe(14);
  });

  it('17 dezenas: garante 14 pontos com bem menos jogos que o fechamento', () => {
    const wheel = buildAbbreviatedWheel(pool(17), 14);
    expect(wheel.length).toBeLessThan(comb(17, 15));
    expect(verifyWheelGuarantee(wheel, pool(17))).toBeGreaterThanOrEqual(14);
  });

  it('18 dezenas: garante 13 e 14 pontos abreviando o fechamento de 816 jogos', () => {
    const g13 = buildAbbreviatedWheel(pool(18), 13);
    expect(g13.length).toBeLessThan(20);
    expect(verifyWheelGuarantee(g13, pool(18))).toBeGreaterThanOrEqual(13);

    const g14 = buildAbbreviatedWheel(pool(18), 14);
    expect(g14.length).toBeGreaterThan(g13.length);
    expect(g14.length).toBeLessThan(100);
    expect(verifyWheelGuarantee(g14, pool(18))).toBeGreaterThanOrEqual(14);
  });
});
