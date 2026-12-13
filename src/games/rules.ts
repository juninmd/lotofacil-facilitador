import { comb } from '../utils/probability';
import { sizesOf, type GameSpec } from './spec';

// Probabilidade exata de qualquer loteria "k de n": aposta de m dezenas contém
// C(m,k) apostas simples e os acertos seguem a hipergeométrica.

const assertMarks = (s: GameSpec, marks: number): void => {
  if (!Number.isInteger(marks) || marks < s.minMarks || marks > s.maxMarks) {
    throw new RangeError(`Aposta da ${s.label} tem de ${s.minMarks} a ${s.maxMarks} dezenas (recebido: ${marks}).`);
  }
};

/** Hipergeométrica: P(exatamente `hits` das k sorteadas entre as `marks` marcadas). */
export const probExactHits = (s: GameSpec, marks: number, hits: number): number => {
  assertMarks(s, marks);
  if (hits < 0 || hits > s.k || hits > marks) return 0;
  return (comb(s.k, hits) * comb(s.n - s.k, marks - hits)) / comb(s.n, marks);
};

export const probAtLeast = (s: GameSpec, marks: number, threshold: number): number => {
  let p = 0;
  for (let h = Math.max(0, threshold); h <= s.k; h++) p += probExactHits(s, marks, h);
  return p;
};

/** Apostas simples contidas numa aposta de `marks` dezenas. */
export const combosContained = (s: GameSpec, marks: number): number => { assertMarks(s, marks); return comb(marks, s.k); };
export const ticketCost = (s: GameSpec, marks: number, base = s.price): number => combosContained(s, marks) * base;
/** Média de acertos de uma aposta de `marks` dezenas sob sorteio uniforme. */
export const expectedHits = (s: GameSpec, marks: number): number => (marks * s.k) / s.n;
/** Variância hipergeométrica dos acertos (usada no z do benchmark). */
export const hitVariance = (s: GameSpec, marks: number): number =>
  (marks * (s.k / s.n) * ((s.n - s.k) / s.n) * (s.n - marks)) / (s.n - 1);

export interface TierOdds { hits: number; name: string; p: number; umEm: number }

export interface Odds {
  dezenas: number;
  combinacoes: number;
  custo: number;
  /** Faixas premiadas, do prêmio principal para baixo. */
  tiers: TierOdds[];
  pTop: number;
  umEmTop: number;
  pGanharAlgo: number;
  umEmAlgo: number;
}

const oneIn = (p: number): number => (p > 0 ? Math.round(1 / p) : Infinity);

export const oddsFor = (s: GameSpec, dezenas: number, base = s.price): Odds => {
  const tiers = Array.from({ length: s.k - s.minPrizeHits + 1 }, (_, i) => s.k - i).map((hits) => {
    const p = probExactHits(s, dezenas, hits);
    return { hits, name: s.tiers[hits] ?? `${hits} acertos`, p, umEm: oneIn(p) };
  });
  const pAlgo = probAtLeast(s, dezenas, s.minPrizeHits);
  return {
    dezenas,
    combinacoes: combosContained(s, dezenas),
    custo: ticketCost(s, dezenas, base),
    tiers,
    pTop: tiers[0].p,
    umEmTop: tiers[0].umEm,
    pGanharAlgo: pAlgo,
    umEmAlgo: oneIn(pAlgo),
  };
};

export const oddsTable = (s: GameSpec, sizes: number[] = sizesOf(s), base = s.price): Odds[] => sizes.map((m) => oddsFor(s, m, base));
