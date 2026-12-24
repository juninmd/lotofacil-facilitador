import { describe, expect, it } from 'vitest';
import { applyFixedNumbers, normalizeFixed } from './fixedNumbers';

const GAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

describe('normalizeFixed', () => {
  it('ordena, remove repetidas e aceita o volante inteiro', () => {
    expect(normalizeFixed([9, 2, 9, 25])).toEqual([2, 9, 25]);
    expect(normalizeFixed([])).toEqual([]);
  });

  it('recusa dezena fora do volante ou não inteira', () => {
    expect(() => normalizeFixed([0])).toThrow('entre 1 e 25');
    expect(() => normalizeFixed([26])).toThrow('entre 1 e 25');
    expect(() => normalizeFixed([3.5])).toThrow('inteiras');
    expect(() => normalizeFixed([Number.NaN])).toThrow('inteiras');
    expect(() => normalizeFixed([1, 2], 10)).not.toThrow();
  });
});

describe('applyFixedNumbers', () => {
  it('sem fixas devolve o palpite do gerador sem alterar a entrada', () => {
    const input = [...GAME];
    expect(applyFixedNumbers(input, [])).toEqual(GAME);
    expect(input).toEqual(GAME);
  });

  it('troca as últimas escolhas do gerador pelas fixas que faltavam', () => {
    const result = applyFixedNumbers(GAME, [25, 20, 2]);
    expect(result).toHaveLength(15);
    expect(result).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20, 25]);
  });

  it('fixas que já estavam no palpite não consomem espaço extra', () => {
    const result = applyFixedNumbers(GAME, [1, 2, 3]);
    expect(result).toEqual(GAME);
  });

  it('funciona em apostas de 16 a 20 dezenas e no Super Sete (pool próprio)', () => {
    const sixteen = [...GAME, 16];
    expect(applyFixedNumbers(sixteen, [16, 25])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 25]);
    expect(applyFixedNumbers([1, 2, 3, 4, 5, 6, 7], [9], 9)).toEqual([1, 2, 3, 4, 5, 6, 9]);
  });

  it('permite fixar o palpite inteiro', () => {
    expect(applyFixedNumbers(GAME, [17, 16, ...GAME.slice(0, 13)])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17]);
  });

  it('recusa palpite vazio, inválido, com repetição ou fixas demais', () => {
    expect(() => applyFixedNumbers([], [1])).toThrow('Palpite vazio');
    expect(() => applyFixedNumbers([1, 1, 2], [1])).toThrow('Palpite inválido');
    expect(() => applyFixedNumbers([1, 26], [1])).toThrow('Palpite inválido');
    expect(() => applyFixedNumbers([1, 2, 3], [1, 2, 3, 4])).toThrow('No máximo 3');
  });
});
