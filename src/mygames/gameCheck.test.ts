import { describe, expect, it } from 'vitest';
import { DUPLA, MAIS_MILIONARIA, QUINA } from '../games/catalog';
import type { GameResult } from '../games/spec';
import { gamePrize, hitsPerDraw } from './gameCheck';

const quina: GameResult = {
  numero: 7184, listaDezenas: [3, 27, 36, 42, 79], dataApuracao: '',
  listaRateioPremio: [
    { faixa: 1, numeroDeGanhadores: 0, valorPremio: 0, descricaoFaixa: '5 acertos' },
    { faixa: 2, numeroDeGanhadores: 72, valorPremio: 6212.5, descricaoFaixa: '4 acertos' },
    { faixa: 3, numeroDeGanhadores: 3963, valorPremio: 107.49, descricaoFaixa: '3 acertos' },
    { faixa: 4, numeroDeGanhadores: 95723, valorPremio: 4.45, descricaoFaixa: '2 acertos' },
  ],
};
const dupla: GameResult = {
  numero: 1, listaDezenas: [1, 2, 3, 4, 5, 6], segundoSorteio: [1, 2, 3, 10, 11, 12], dataApuracao: '',
  listaRateioPremio: [
    { faixa: 1, numeroDeGanhadores: 0, valorPremio: 0, descricaoFaixa: '6 acertos' },
    { faixa: 2, numeroDeGanhadores: 1, valorPremio: 2969.55, descricaoFaixa: '5 acertos' },
    { faixa: 3, numeroDeGanhadores: 1, valorPremio: 111.06, descricaoFaixa: '4 acertos' },
    { faixa: 4, numeroDeGanhadores: 1, valorPremio: 3.19, descricaoFaixa: '3 acertos' },
    { faixa: 5, numeroDeGanhadores: 0, valorPremio: 0, descricaoFaixa: '6 acertos' },
    { faixa: 6, numeroDeGanhadores: 1, valorPremio: 6038.09, descricaoFaixa: '5 acertos' },
    { faixa: 7, numeroDeGanhadores: 1, valorPremio: 116.23, descricaoFaixa: '4 acertos' },
    { faixa: 8, numeroDeGanhadores: 1, valorPremio: 3.21, descricaoFaixa: '3 acertos' },
  ],
};

describe('hitsPerDraw', () => {
  it('conta por sorteio (Dupla Sena tem dois)', () => {
    expect(hitsPerDraw([1, 2, 3, 4, 20, 30], dupla)).toEqual([4, 3]);
    expect(hitsPerDraw([3, 27, 1, 2, 4], quina)).toEqual([2]);
  });
});

describe('gamePrize', () => {
  it('aposta simples recebe o valor da faixa dos acertos', () => {
    expect(gamePrize(QUINA, [3, 27, 36, 1, 2], quina)).toBe(107.49);
    expect(gamePrize(QUINA, [1, 2, 4, 5, 6], quina)).toBe(0);
    // Quina acumulada: o rateio traz 0 para 5 acertos; o valor real só a Caixa sabe.
    expect(gamePrize(QUINA, [3, 27, 36, 42, 79], quina)).toBeNull();
  });

  it('soma os dois sorteios da Dupla Sena', () => {
    expect(gamePrize(DUPLA, [1, 2, 3, 4, 20, 30], dupla)).toBeCloseTo(111.06 + 3.21, 2);
  });

  it('aposta múltipla, trevos ou concurso sem rateio: valor fica com a Caixa (null)', () => {
    expect(gamePrize(QUINA, [3, 27, 36, 1, 2, 4], quina)).toBeNull();
    expect(gamePrize(MAIS_MILIONARIA, [1, 2, 3, 4, 5, 6], quina)).toBeNull();
    expect(gamePrize(QUINA, [3, 27, 36, 1, 2], { ...quina, listaRateioPremio: [] })).toBeNull();
  });
});
