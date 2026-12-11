import { comb } from '../utils/probability';
import type { Format } from '../utils/intl/lottery';

// Regras da Mega-Sena: 6 dezenas sorteadas de 60; aposta de 6 a 20 dezenas.
// Preço da simples: R$ 6,00 (Caixa, desde jul/2025). Uma aposta de m dezenas
// custa C(m,6) simples. Prêmios: sena (6), quina (5) e quadra (4).
export const MEGA: Format = { id: 'megasena', n: 60, k: 6 };
export const BASE_PRICE = 6;
export const MIN_MARKS = 6;
export const MAX_MARKS = 20;
export const SIZES = Array.from({ length: MAX_MARKS - MIN_MARKS + 1 }, (_, i) => MIN_MARKS + i);
export const MIN_PRIZE_HITS = 4;

const assertMarks = (marks: number): void => {
  if (!Number.isInteger(marks) || marks < MIN_MARKS || marks > MAX_MARKS) {
    throw new RangeError(`Aposta da Mega-Sena tem de ${MIN_MARKS} a ${MAX_MARKS} dezenas (recebido: ${marks}).`);
  }
};

/** Hipergeométrica: P(exatamente `hits` das 6 sorteadas entre as `marks` marcadas). */
export const probExactHits = (marks: number, hits: number): number => {
  assertMarks(marks);
  if (hits < 0 || hits > MEGA.k || hits > marks) return 0;
  return (comb(MEGA.k, hits) * comb(MEGA.n - MEGA.k, marks - hits)) / comb(MEGA.n, marks);
};

export const probAtLeast = (marks: number, threshold: number): number => {
  let p = 0;
  for (let h = Math.max(0, threshold); h <= MEGA.k; h++) p += probExactHits(marks, h);
  return p;
};

/** Apostas simples contidas numa aposta de `marks` dezenas. */
export const combosContained = (marks: number): number => { assertMarks(marks); return comb(marks, MEGA.k); };
export const ticketCost = (marks: number, base = BASE_PRICE): number => combosContained(marks) * base;
/** Média de acertos de uma aposta de `marks` dezenas sob sorteio uniforme. */
export const expectedHits = (marks: number): number => (marks * MEGA.k) / MEGA.n;
/** Variância hipergeométrica dos acertos (usada no z do benchmark). */
export const hitVariance = (marks: number): number => {
  const { n, k } = MEGA;
  return (marks * (k / n) * ((n - k) / n) * (n - marks)) / (n - 1);
};

export interface MegaOdds {
  dezenas: number;
  combinacoes: number;
  custo: number;
  pSena: number;
  pQuina: number;
  pQuadra: number;
  pGanharAlgo: number;
  umEmSena: number;
  umEmAlgo: number;
}

const oneIn = (p: number): number => (p > 0 ? Math.round(1 / p) : Infinity);

export const megaOdds = (dezenas: number, base = BASE_PRICE): MegaOdds => {
  const pSena = probExactHits(dezenas, 6);
  const pAlgo = probAtLeast(dezenas, MIN_PRIZE_HITS);
  return {
    dezenas,
    combinacoes: combosContained(dezenas),
    custo: ticketCost(dezenas, base),
    pSena,
    pQuina: probExactHits(dezenas, 5),
    pQuadra: probExactHits(dezenas, 4),
    pGanharAlgo: pAlgo,
    umEmSena: oneIn(pSena),
    umEmAlgo: oneIn(pAlgo),
  };
};

export const megaOddsTable = (sizes: number[] = SIZES, base = BASE_PRICE): MegaOdds[] => sizes.map((m) => megaOdds(m, base));
