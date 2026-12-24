import { describe, expect, it } from 'vitest';
import { BACKUP_FORMAT, BACKUP_VERSION, MAX_BACKUP_BYTES, parseBackup, serializeBackup } from './backup';
import type { Ticket } from './store';

const LOTOFACIL = { n: 25, minMarks: 15, maxMarks: 20 };
const NOW = '2026-12-24T18:00:00.000Z';
const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const TICKETS: Ticket[] = [
  { id: 'a', numbers: NUMBERS, label: 'VPE · 15 dezenas', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 3863 },
];

const backupWith = (tickets: unknown[], extra: Record<string, unknown> = {}) => JSON.stringify({
  format: BACKUP_FORMAT, version: BACKUP_VERSION, lottery: 'lotofacil', exportedAt: NOW, tickets, ...extra,
});

describe('serializeBackup', () => {
  it('gera JSON legível e reimportável sem o id interno', () => {
    const text = serializeBackup('lotofacil', TICKETS, NOW);
    const parsed = JSON.parse(text);
    expect(parsed).toMatchObject({ format: BACKUP_FORMAT, version: BACKUP_VERSION, lottery: 'lotofacil', exportedAt: NOW });
    expect(parsed.tickets).toEqual([{ numbers: NUMBERS, label: 'VPE · 15 dezenas', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 3863 }]);
    expect(text).not.toContain('"id"');
  });

  it('ida e volta preserva os jogos', () => {
    const text = serializeBackup('lotofacil', TICKETS, NOW);
    expect(parseBackup(text, 'lotofacil', LOTOFACIL, NOW)).toEqual({
      tickets: [{ numbers: NUMBERS, label: 'VPE · 15 dezenas', savedAt: '2026-12-20T10:00:00.000Z', firstContest: 3863 }],
    });
  });
});

describe('parseBackup', () => {
  it('valida e normaliza dezenas (ordena e faz trim do rótulo)', () => {
    const text = backupWith([{ numbers: [...NUMBERS].reverse(), label: '  meu jogo  ', firstContest: 10, savedAt: NOW }]);
    const r = parseBackup(text, 'lotofacil', LOTOFACIL, NOW);
    expect(r).toEqual({ tickets: [{ numbers: NUMBERS, label: 'meu jogo', firstContest: 10, savedAt: NOW }] });
  });

  it('aceita apostas de 16 a 20 dezenas, mas recusa fora do volante', () => {
    const sixteen = [...NUMBERS, 16];
    expect(parseBackup(backupWith([{ numbers: sixteen, label: 'x', firstContest: 1 }]), 'lotofacil', LOTOFACIL, NOW)).toHaveProperty('tickets');
    expect(parseBackup(backupWith([{ numbers: [...NUMBERS, 26], label: 'x', firstContest: 1 }]), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Jogo 1: dezena fora do volante (1 a 25).' });
    expect(parseBackup(backupWith([{ numbers: NUMBERS.slice(0, 14), label: 'x', firstContest: 1 }]), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Jogo 1: marque de 15 a 20 dezenas.' });
  });

  it('rejeita JSON inválido, formato/versão errados, loteria diferente e backup vazio', () => {
    expect(parseBackup('{nope', 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Arquivo de backup inválido: não é um JSON válido.' });
    expect(parseBackup('[]', 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Arquivo de backup inválido.' });
    expect(parseBackup(backupWith([], { format: 'outro' }), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Este arquivo não é um backup do Meus jogos compatível.' });
    expect(parseBackup(backupWith([], { version: 2 }), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Este arquivo não é um backup do Meus jogos compatível.' });
    expect(parseBackup(backupWith([{ numbers: NUMBERS, label: 'x', firstContest: 1 }], { lottery: 'quina' }), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Este backup é de outra loteria.' });
    expect(parseBackup(backupWith([]), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'O backup não contém jogos.' });
  });

  it('recusa jogo individual inválido e aponta o índice', () => {
    const bad = (t: Record<string, unknown>) => parseBackup(backupWith([{ numbers: NUMBERS, label: 'ok', firstContest: 1 }, t]), 'lotofacil', LOTOFACIL, NOW);
    expect(bad({ numbers: [1, 1, ...NUMBERS.slice(1)], label: 'x', firstContest: 1 })).toEqual({ error: 'Jogo 2: dezena repetida.' });
    expect(bad({ numbers: NUMBERS, label: '   ', firstContest: 1 })).toEqual({ error: 'Jogo 2: rótulo inválido.' });
    expect(bad({ numbers: NUMBERS, label: 'x', firstContest: 0 })).toEqual({ error: 'Jogo 2: concurso inválido.' });
    expect(bad({ numbers: NUMBERS, label: 'x', firstContest: 1.5 })).toEqual({ error: 'Jogo 2: concurso inválido.' });
    expect(bad({ numbers: [1, 2, '3'], label: 'x', firstContest: 1 })).toEqual({ error: 'Jogo 2: dezenas inválidas.' });
    expect(bad('texto')).toEqual({ error: 'Jogo 2: formato inválido.' });
  });

  it('descarta savedAt inválido e usa o instante da importação', () => {
    const r = parseBackup(backupWith([{ numbers: NUMBERS, label: 'x', firstContest: 1, savedAt: 'ontem' }]), 'lotofacil', LOTOFACIL, NOW);
    expect(r).toEqual({ tickets: [{ numbers: NUMBERS, label: 'x', firstContest: 1, savedAt: NOW }] });
  });

  it('limita quantidade e tamanho do arquivo', () => {
    const many = Array.from({ length: 51 }, (_, i) => ({ numbers: NUMBERS, label: `j${i}`, firstContest: i + 1 }));
    expect(parseBackup(backupWith(many), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'O backup tem mais de 50 jogos.' });
    expect(parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1), 'lotofacil', LOTOFACIL, NOW)).toEqual({ error: 'Arquivo de backup muito grande (máximo 256 KB).' });
  });
});
