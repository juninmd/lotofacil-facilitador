import type { Format } from '../utils/intl/lottery';
import type { LotofacilResult } from '../game';

// Uma loteria "k de n" da Caixa (Mega-Sena, Quina...). Tudo que muda de um jogo
// para outro mora aqui; regras, geradores, benchmark e UI só leem o spec.
// O formato normalizado por scripts/fetch_history.mjs é o da Lotofácil, mais
// os campos de jogos com segundo sorteio, mês ou time.
export type GameResult = LotofacilResult & {
  /** Dupla Sena: dezenas do 2º sorteio do mesmo concurso. */
  segundoSorteio?: number[];
  mesSorte?: string;
  timeCoracao?: string;
  /** +Milionária: os 2 trevos (1..6) sorteados à parte. */
  trevos?: number[];
};

/**
 * Faixa paga por `hits` acertos; a ordem no array é a ordem das faixas da Caixa.
 * `bonus`: acertos de trevo aceitos pela faixa (só em jogos com `bonus`).
 */
export interface Tier { hits: number; name: string; bonus?: number[] }

/** Segundo volante sorteado junto (trevos da +Milionária): k de n, aposta de minMarks a maxMarks. */
export interface Bonus { label: string; n: number; k: number; minMarks: number; maxMarks: number }

/** Escolha à parte do volante (mês da sorte, time do coração), com prêmio fixo próprio. */
export interface Extra { label: string; field: 'mesSorte' | 'timeCoracao'; count: number; options?: string[] }

export interface GameSpec extends Format {
  label: string;
  /** Gênero do nome, para "da Quina" / "do Dia de Sorte" (padrão: feminino). */
  male?: boolean;
  /** Preço da aposta simples, em R$. */
  price: number;
  minMarks: number;
  maxMarks: number;
  /** Dezenas de uma aposta simples (padrão k; Timemania 10, Lotomania 50). */
  baseMarks?: number;
  /** Sorteios por concurso (Dupla Sena: 2); cada um paga as mesmas faixas. */
  draws?: number;
  tiers: Tier[];
  extra?: Extra;
  bonus?: Bonus;
  /** Faixa (numeração da Caixa) cujo rateio revela as dezenas mais apostadas; só em loterias já validadas. */
  shareTier?: number;
  /** Histórico versionado, em chunk sob demanda (ordem da fonte). */
  load: () => Promise<GameResult[]>;
}

export const sizesOf = (s: GameSpec): number[] =>
  Array.from({ length: s.maxMarks - s.minMarks + 1 }, (_, i) => s.minMarks + i);

/** "da Mega-Sena", "do Dia de Sorte". */
export const ofGame = (s: GameSpec): string => `${s.male ? 'do' : 'da'} ${s.label}`;

export const baseOf = (s: GameSpec): number => s.baseMarks ?? s.k;
export const drawCount = (s: GameSpec): number => s.draws ?? 1;

/** Sorteios de um concurso (1 ou 2), cada um com k dezenas. */
export const drawsOf = (g: GameResult): number[][] =>
  g.segundoSorteio?.length ? [g.listaDezenas, g.segundoSorteio] : [g.listaDezenas];

/** Faixa de rateio da Caixa que paga `hits` acertos (e `bonusHits` trevos) no sorteio `draw` (0 = não paga). */
export const faixaOf = (s: GameSpec, hits: number, draw = 0, bonusHits = 0): number => {
  const i = s.tiers.findIndex((t) => t.hits === hits && (!t.bonus || t.bonus.includes(bonusHits)));
  return i < 0 ? 0 : draw * s.tiers.length + i + 1;
};

/** Rótulo da bola: na Lotomania a dezena 100 é o "00" do volante. */
export const ballLabel = (n: number): number => n % 100;
