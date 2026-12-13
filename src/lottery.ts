import { GAMES } from './games/catalog';

export const LOTTERIES = [
  { id: 'lotofacil', label: 'Lotofácil' },
  ...GAMES.map((g) => ({ id: g.id, label: g.label })),
  { id: 'supersete', label: 'Super Sete' },
];
export type LotteryId = string;

/** O hash da URL guarda a loteria, para o link compartilhado abrir na certa. */
export const lotteryFromHash = (hash: string): LotteryId => {
  const id = hash.replace('#', '');
  return LOTTERIES.some((l) => l.id === id) ? id : 'lotofacil';
};
