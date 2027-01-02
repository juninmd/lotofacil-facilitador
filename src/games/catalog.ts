import type { GameResult, GameSpec } from './spec';

const json = (m: { default: unknown }) => m.default as GameResult[];

// Preço da simples: R$ 6,00 (Caixa, desde jul/2025). Uma aposta de m dezenas custa C(m,6) simples.
export const MEGA: GameSpec = {
  id: 'megasena', label: 'Mega-Sena', n: 60, k: 6, price: 6, minMarks: 6, maxMarks: 20,
  tiers: [{ hits: 6, name: 'sena' }, { hits: 5, name: 'quina' }, { hits: 4, name: 'quadra' }],
  shareTier: 3, // rodada 8: a quadra prevê quantos dividem a sena fora da amostra
  load: () => import('../data/megasena-history.json').then(json),
};

// 5 de 80, aposta de 5 a 15 dezenas; simples a R$ 3,00 (tabela de jul/2025). Paga de 2 a 5 acertos.
export const QUINA: GameSpec = {
  id: 'quina', label: 'Quina', n: 80, k: 5, price: 3, minMarks: 5, maxMarks: 15,
  tiers: [{ hits: 5, name: 'quina' }, { hits: 4, name: 'quadra' }, { hits: 3, name: 'terno' }, { hits: 2, name: 'duque' }],
  load: () => import('../data/quina-history.json').then(json),
};

const byHits = (...hits: number[]) => hits.map((h) => ({ hits: h, name: `${h} acertos` }));

// Preços: tabela de jul/2025 (Caixa). Faixas na ordem do rateio da Caixa.
// 6 de 50, dois sorteios por concurso; a aposta (6 a 15 dezenas) concorre nos dois.
export const DUPLA: GameSpec = {
  id: 'duplasena', label: 'Dupla Sena', n: 50, k: 6, price: 3, minMarks: 6, maxMarks: 15, draws: 2,
  tiers: [{ hits: 6, name: 'sena' }, { hits: 5, name: 'quina' }, { hits: 4, name: 'quadra' }, { hits: 3, name: 'terno' }],
  load: () => import('../data/duplasena-history.json').then(json),
};

// 7 de 31 + mês da sorte (prêmio fixo à parte); aposta de 7 a 15 dezenas.
export const DIA_DE_SORTE: GameSpec = {
  id: 'diadesorte', label: 'Dia de Sorte', male: true, n: 31, k: 7, price: 2.5, minMarks: 7, maxMarks: 15,
  tiers: byHits(7, 6, 5, 4),
  extra: {
    label: 'Mês da sorte', field: 'mesSorte', count: 12,
    options: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
  },
  load: () => import('../data/diadesorte-history.json').then(json),
};

// 7 de 80; a aposta é sempre de 10 dezenas + time do coração (80 clubes, prêmio fixo à parte).
export const TIMEMANIA: GameSpec = {
  id: 'timemania', label: 'Timemania', n: 80, k: 7, price: 3.5, minMarks: 10, maxMarks: 10, baseMarks: 10,
  tiers: byHits(7, 6, 5, 4, 3),
  extra: { label: 'Time do coração', field: 'timeCoracao', count: 80 },
  load: () => import('../data/timemania-history.json').then(json),
};

// 20 de 100 (00 a 99, aqui 1..100); a aposta é sempre de 50 dezenas e 0 acertos também paga.
export const LOTOMANIA: GameSpec = {
  id: 'lotomania', label: 'Lotomania', n: 100, k: 20, price: 3, minMarks: 50, maxMarks: 50, baseMarks: 50,
  tiers: byHits(20, 19, 18, 17, 16, 15, 0),
  load: () => import('../data/lotomania-history.json').then(json),
};

// 6 de 50 + 2 trevos de 6, sorteados à parte. Aposta: 6 a 12 dezenas e 2 a 6 trevos,
// custo C(m,6)·C(t,2)·R$ 6. As 10 faixas combinam acertos de dezenas e de trevos.
const plus = (hits: number, bonus: number[], trevos: string) => ({ hits, bonus, name: `${hits} + ${trevos}` });
export const MAIS_MILIONARIA: GameSpec = {
  id: 'maismilionaria', label: '+Milionária', n: 50, k: 6, price: 6, minMarks: 6, maxMarks: 12,
  bonus: { label: 'trevos', n: 6, k: 2, minMarks: 2, maxMarks: 6 },
  tiers: [
    plus(6, [2], '2 trevos'), plus(6, [0, 1], '1 ou 0 trevo'), plus(5, [2], '2 trevos'), plus(5, [0, 1], '1 ou 0 trevo'),
    plus(4, [2], '2 trevos'), plus(4, [0, 1], '1 ou 0 trevo'), plus(3, [2], '2 trevos'), plus(3, [1], '1 trevo'),
    plus(2, [2], '2 trevos'), plus(2, [1], '1 trevo'),
  ],
  load: () => import('../data/maismilionaria-history.json').then(json),
};

/** Loterias do motor genérico, na ordem do seletor. */
export const GAMES: GameSpec[] = [MEGA, QUINA, DUPLA, DIA_DE_SORTE, TIMEMANIA, LOTOMANIA, MAIS_MILIONARIA];

export const findGame = (id: string): GameSpec | undefined => GAMES.find((g) => g.id === id);
