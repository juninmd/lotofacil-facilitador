import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import source from './volante.js?raw';
import { caixaScript } from './script';

type Fill = (doc: unknown, total: number, dezenas: number[]) => Promise<string>;
const { marcarJogo, porNoCarrinho } = new Function(`${source}\nreturn { marcarJogo, porNoCarrinho };`)() as { marcarJogo: Fill; porNoCarrinho: Fill };

/** Volante de mentira com as regras do site: limite de marcação e classe `selected` atrasada pelo Angular. */
const fakeSite = (total: number, limit: number, { cart = true, more = true, clears = true, zero = false } = {}) => {
  const selected = new Set<number>(), shown = new Set<number>();
  const bets: number[][] = [];
  const state = { limit };
  const later = () => setTimeout(() => { shown.clear(); selected.forEach((n) => shown.add(n)); }, 30);
  const cell = (n: number) => ({
    classList: { contains: () => shown.has(n) },
    click: () => { if (!selected.delete(n) && selected.size < state.limit) selected.add(n); later(); },
  });
  const nodes = new Map<string, unknown>();
  for (let n = 1; n <= total; n++) nodes.set(`n${zero && n === 100 ? '00' : String(n).padStart(2, '0')}`, cell(n));
  if (more) nodes.set('aumentarnumero', { click: () => { state.limit++; } });
  if (cart) nodes.set('colocarnocarrinho', { click: () => { bets.push([...selected]); if (clears) { selected.clear(); later(); } } });
  return { doc: { getElementById: (id: string) => nodes.get(id) ?? null }, selected, shown, bets, state };
};
const run = async (p: Promise<string>) => { await vi.runAllTimersAsync(); return p; };
const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);

describe('script do volante da Caixa', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('marca exatamente as dezenas do jogo, apagando o que já estava marcado', async () => {
    const s = fakeSite(60, 6);
    [1, 2, 5].forEach((n) => { s.selected.add(n); s.shown.add(n); });
    expect(await run(marcarJogo(s.doc, 60, [5, 10, 27, 33, 37, 53]))).toBe('');
    expect(sorted(s.selected)).toEqual([5, 10, 27, 33, 37, 53]);
  });

  it('aposta maior que a simples aumenta a quantidade de números do site', async () => {
    const s = fakeSite(25, 15);
    const game = Array.from({ length: 18 }, (_, i) => i + 1);
    expect(await run(marcarJogo(s.doc, 25, game))).toBe('');
    expect(s.state.limit).toBe(18);
    expect(sorted(s.selected)).toEqual(game);
  });

  it('avisa quais dezenas o site recusou, em vez de fingir que preencheu', async () => {
    const s = fakeSite(60, 6, { more: false });
    expect(await run(marcarJogo(s.doc, 60, [1, 2, 3, 4, 5, 6, 7]))).toContain('07');
  });

  it('Lotomania: a dezena 100 é o 00 do volante', async () => {
    const s = fakeSite(100, 50, { zero: true });
    expect(await run(marcarJogo(s.doc, 100, [1, 100]))).toBe('');
    expect(sorted(s.selected)).toEqual([1, 100]);
  });

  it('não marca nada no volante de outra loteria', async () => {
    for (const total of [25, 80]) {
      const s = fakeSite(total, 6);
      expect(await run(marcarJogo(s.doc, 60, [1, 2, 3]))).toContain('Volante não encontrado');
      expect(s.selected.size).toBe(0);
    }
  });

  it('carrinho: envia uma vez e só segue quando o volante esvazia', async () => {
    const ok = fakeSite(60, 6), stuck = fakeSite(60, 6, { clears: false });
    for (const s of [ok, stuck]) await run(marcarJogo(s.doc, 60, [1, 2, 3, 4, 5, 6]));
    expect(await run(porNoCarrinho(ok.doc, 60, [1, 2, 3, 4, 5, 6]))).toBe('');
    expect(await run(porNoCarrinho(stuck.doc, 60, [1, 2, 3, 4, 5, 6]))).toContain('não confirmou');
    expect([ok.bets.length, stuck.bets.length]).toEqual([1, 1]);
  });

  it('carrinho: não envia se a pessoa mexeu no volante', async () => {
    const s = fakeSite(60, 6);
    await run(marcarJogo(s.doc, 60, [1, 2, 3, 4, 5, 6]));
    expect(await run(porNoCarrinho(s.doc, 60, [1, 2, 3, 4, 5, 7]))).toContain('diferente');
    expect(s.bets).toHaveLength(0);
  });

  it('o script copiado é JavaScript válido e leva todos os jogos em ordem', () => {
    const js = caixaScript('Mega-Sena', 60, [{ dezenas: [9, 1] }, { dezenas: [2, 3], aviso: 'trevos 2 e 5' }]);
    expect(() => new Function(js)).not.toThrow();
    expect(js).toContain('"jogos":[{"dezenas":[1,9]},{"dezenas":[2,3],"aviso":"trevos 2 e 5"}]');
  });
});
