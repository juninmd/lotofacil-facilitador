import type { Format } from '../utils/intl/lottery';
import type { LotofacilResult } from '../game';

// Uma loteria "k de n" da Caixa (Mega-Sena, Quina...). Tudo que muda de um jogo
// para outro mora aqui; regras, geradores, benchmark e UI só leem o spec.
// O formato normalizado por scripts/fetch_history.mjs é o mesmo da Lotofácil.
export type GameResult = LotofacilResult;

export interface GameSpec extends Format {
  label: string;
  /** Preço da aposta simples (k dezenas), em R$. */
  price: number;
  minMarks: number;
  maxMarks: number;
  /** Menor número de acertos que ainda paga prêmio. */
  minPrizeHits: number;
  /** Nome de cada faixa por acertos (ex.: 6 → 'sena'); a faixa da Caixa é k + 1 − acertos. */
  tiers: Record<number, string>;
  /** Histórico versionado, em chunk sob demanda (ordem da fonte). */
  load: () => Promise<GameResult[]>;
}

export const sizesOf = (s: GameSpec): number[] =>
  Array.from({ length: s.maxMarks - s.minMarks + 1 }, (_, i) => s.minMarks + i);

/** Faixa de rateio da Caixa que paga `hits` acertos (1 = prêmio principal). */
export const faixaOf = (s: GameSpec, hits: number): number => s.k + 1 - hits;
