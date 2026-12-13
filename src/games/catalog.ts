import type { GameResult, GameSpec } from './spec';

const json = (m: { default: unknown }) => m.default as GameResult[];

// Preço da simples: R$ 6,00 (Caixa, desde jul/2025). Uma aposta de m dezenas custa C(m,6) simples.
export const MEGA: GameSpec = {
  id: 'megasena', label: 'Mega-Sena', n: 60, k: 6, price: 6, minMarks: 6, maxMarks: 20, minPrizeHits: 4,
  tiers: { 6: 'sena', 5: 'quina', 4: 'quadra' },
  load: () => import('../data/megasena-history.json').then(json),
};

/** Loterias do motor genérico, na ordem do seletor. */
export const GAMES: GameSpec[] = [MEGA];

export const findGame = (id: string): GameSpec | undefined => GAMES.find((g) => g.id === id);
