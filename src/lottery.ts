export const LOTTERIES = [
  { id: 'lotofacil', label: 'Lotofácil' },
  { id: 'megasena', label: 'Mega-Sena' },
] as const;
export type LotteryId = (typeof LOTTERIES)[number]['id'];

/** O hash da URL guarda a loteria, para o link compartilhado abrir na certa. */
export const lotteryFromHash = (hash: string): LotteryId => (hash.replace('#', '') === 'megasena' ? 'megasena' : 'lotofacil');
