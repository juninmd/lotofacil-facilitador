import { describe, expect, it } from 'vitest';
import { parseTicket } from './parse';

const LOTOFACIL = { n: 25, minMarks: 15, maxMarks: 20 };

describe('parseTicket', () => {
  it('aceita separadores variados e ordena', () => {
    expect(parseTicket('25, 1;2 3-4 5 6 7 8 9 10 11 12 13 14', LOTOFACIL)).toEqual({ numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 25] });
  });

  it('recusa dezena fora do volante, repetida ou quantidade errada', () => {
    expect(parseTicket('1 2 3', LOTOFACIL)).toEqual({ error: 'Marque de 15 a 20 dezenas (você marcou 3).' });
    expect(parseTicket('26 1 2 3 4 5 6 7 8 9 10 11 12 13 14', LOTOFACIL)).toEqual({ error: 'A dezena 26 não existe neste volante (1 a 25).' });
    expect(parseTicket('1 1 2 3 4 5 6 7 8 9 10 11 12 13 14', LOTOFACIL)).toEqual({ error: 'A dezena 01 aparece duas vezes.' });
    expect(parseTicket('', LOTOFACIL)).toEqual({ error: 'Marque de 15 a 20 dezenas (você marcou 0).' });
  });

  it('na Lotomania o 00 do volante é a dezena 100', () => {
    const lotomania = { n: 100, minMarks: 2, maxMarks: 3 };
    expect(parseTicket('00 5', lotomania)).toEqual({ numbers: [5, 100] });
  });

  it('aposta de tamanho fixo explica a quantidade exata', () => {
    expect(parseTicket('1 2', { n: 80, minMarks: 10, maxMarks: 10 })).toEqual({ error: 'Marque exatamente 10 dezenas (você marcou 2).' });
  });
});
