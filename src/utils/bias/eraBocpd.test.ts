import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../mc/rng';
import { ERA_DEFAULTS, eraPredictive, eraTop15 } from './eraBocpd';

// Sorteio de 15/25 sem reposição com pesos (modelo físico de bola viciada).
const draw = (w: number[], rnd: () => number): number[] => {
  const left = w.map((_, i) => i + 1);
  const out: number[] = [];
  while (out.length < 15) {
    const tot = left.reduce((a, n) => a + w[n - 1], 0);
    let r = rnd() * tot, k = 0;
    while (k < left.length - 1 && (r -= w[left[k] - 1]) > 0) k++;
    out.push(left.splice(k, 1)[0]);
  }
  return out;
};
const series = (w: number[], len: number, seed: number) => {
  const rnd = mulberry32(seed);
  return Array.from({ length: len }, () => draw(w, rnd));
};
const top5 = (p: ArrayLike<number>) =>
  Array.from(p, (v, i) => [v, i + 1]).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]).sort((a, b) => a - b);

describe('eraPredictive', () => {
  it('sem histórico prevê 60% para todas as dezenas', () => {
    const { probs, eraStart } = eraPredictive([]);
    expect(probs).toHaveLength(1);
    for (const p of probs[0]) expect(p).toBeCloseTo(0.6, 10);
    expect(eraStart).toEqual([0]);
  });

  it('acha a quebra e esquece a era antiga (onde o histórico todo erra)', () => {
    // Era 1: dezenas 1..5 pesadas; era 2: dezenas 21..25 pesadas.
    const w1 = Array.from({ length: 25 }, (_, i) => (i < 5 ? 1.6 : 1));
    const w2 = Array.from({ length: 25 }, (_, i) => (i >= 20 ? 1.6 : 1));
    const draws = [...series(w1, 1500, 1), ...series(w2, 700, 2)];
    const { probs, eraStart } = eraPredictive(draws);
    const last = probs[draws.length];
    expect(top5(last)).toEqual([21, 22, 23, 24, 25]);
    expect(Math.abs(eraStart[draws.length] - 1500)).toBeLessThan(150);
    // Frequência do histórico todo ainda prefere a era antiga (1..5 saíram mais vezes).
    const freq = new Array(25).fill(0);
    for (const d of draws) for (const n of d) freq[n - 1]++;
    expect(top5(freq)).not.toEqual([21, 22, 23, 24, 25]);
  });

  it('sorteio justo e estável: previsão fica perto de 60% e a era não é cortada à toa', () => {
    const draws = series(new Array(25).fill(1), 2000, 5);
    const { probs, eraStart } = eraPredictive(draws);
    for (const p of probs[draws.length]) expect(Math.abs(p - 0.6)).toBeLessThan(0.03);
    expect(eraStart[draws.length]).toBeLessThan(500);
  });

  it('sem lookahead: a previsão para o prefixo t não depende do futuro', () => {
    const draws = series(new Array(25).fill(1), 300, 9);
    const full = eraPredictive(draws).probs;
    const prefix = eraPredictive(draws.slice(0, 120)).probs;
    expect(Array.from(full[120])).toEqual(Array.from(prefix[120]));
  });

  it('ignora dezenas fora de 1..25 sem quebrar', () => {
    const { probs } = eraPredictive([[0, 26, ...Array.from({ length: 15 }, (_, i) => i + 1)]], ERA_DEFAULTS);
    for (const p of probs[1]) expect(Number.isFinite(p)).toBe(true);
  });
});

describe('eraTop15', () => {
  it('devolve as 15 maiores, ordenadas, com empate pela menor dezena', () => {
    expect(eraTop15(new Array(25).fill(0.6))).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    const p = Array.from({ length: 25 }, (_, i) => i);
    expect(eraTop15(p)).toEqual(Array.from({ length: 15 }, (_, i) => i + 11));
  });
});
