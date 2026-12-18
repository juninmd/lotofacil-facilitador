import { describe, expect, it } from 'vitest';
import { GAMES } from './games/catalog';
import { LOTTERIES, lotteryFromHash } from './lottery';

describe('lotteryFromHash', () => {
  it('abre a loteria certa pelo hash', () => {
    expect(lotteryFromHash('#quina')).toBe('quina');
    expect(lotteryFromHash('#supersete')).toBe('supersete');
    expect(lotteryFromHash('#lotofacil')).toBe('lotofacil');
  });

  it('cai na Lotofácil para hash vazio, desconhecido ou inválido', () => {
    expect(lotteryFromHash('')).toBe('lotofacil');
    expect(lotteryFromHash('#nao-e-loteria')).toBe('lotofacil');
    expect(lotteryFromHash('#QUINA')).toBe('lotofacil');
  });

  it('expõe cada loteria do motor genérico e não repete ids', () => {
    for (const g of GAMES) expect(LOTTERIES.some((l) => l.id === g.id)).toBe(true);
    expect(new Set(LOTTERIES.map((l) => l.id)).size).toBe(LOTTERIES.length);
  });
});
