import type { GameResult, GameSpec } from './spec';

const json = (m: { default: unknown }) => m.default as GameResult[];

// Preço da simples: R$ 6,00 (Caixa, desde jul/2025). Uma aposta de m dezenas custa C(m,6) simples.
export const MEGA: GameSpec = {
  id: 'megasena', label: 'Mega-Sena', n: 60, k: 6, price: 6, minMarks: 6, maxMarks: 20, minPrizeHits: 4,
  tiers: { 6: 'sena', 5: 'quina', 4: 'quadra' },
  load: () => import('../data/megasena-history.json').then(json),
};

// 5 de 80, aposta de 5 a 15 dezenas; simples a R$ 3,00 (tabela de jul/2025). Paga de 2 a 5 acertos.
export const QUINA: GameSpec = {
  id: 'quina', label: 'Quina', n: 80, k: 5, price: 3, minMarks: 5, maxMarks: 15, minPrizeHits: 2,
  tiers: { 5: 'quina', 4: 'quadra', 3: 'terno', 2: 'duque' },
  load: () => import('../data/quina-history.json').then(json),
};

/** Loterias do motor genérico, na ordem do seletor. */
export const GAMES: GameSpec[] = [MEGA, QUINA];

export const findGame = (id: string): GameSpec | undefined => GAMES.find((g) => g.id === id);
