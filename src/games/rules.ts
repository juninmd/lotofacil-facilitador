import { comb } from '../utils/probability';
import { baseOf, drawCount, sizesOf, type GameSpec } from './spec';

// Probabilidade exata de qualquer loteria "k de n": aposta de m dezenas contém
// C(m, base) apostas simples e os acertos de cada sorteio seguem a hipergeométrica.

const assertMarks = (s: GameSpec, marks: number): void => {
  if (!Number.isInteger(marks) || marks < s.minMarks || marks > s.maxMarks) {
    const range = s.minMarks === s.maxMarks ? `exatamente ${s.minMarks}` : `de ${s.minMarks} a ${s.maxMarks}`;
    throw new RangeError(`Aposta da ${s.label} tem ${range} dezenas (recebido: ${marks}).`);
  }
};

/** Hipergeométrica: P(exatamente `hits` das k sorteadas entre as `marks` marcadas), num sorteio. */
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
export const combosContained = (s: GameSpec, marks: number): number => { assertMarks(s, marks); return comb(marks, baseOf(s)); };
export const ticketCost = (s: GameSpec, marks: number, base = s.price): number => combosContained(s, marks) * base;
/** Média de acertos de uma aposta de `marks` dezenas num sorteio uniforme. */
export const expectedHits = (s: GameSpec, marks: number): number => (marks * s.k) / s.n;
/** Variância hipergeométrica dos acertos (usada no z do benchmark). */
export const hitVariance = (s: GameSpec, marks: number): number =>
  (marks * (s.k / s.n) * ((s.n - s.k) / s.n) * (s.n - marks)) / (s.n - 1);

export interface TierOdds { hits: number; name: string; p: number; umEm: number }

export interface Odds {
  dezenas: number;
  combinacoes: number;
  custo: number;
  /** Faixas premiadas, do prêmio principal para baixo (em ao menos um dos sorteios do concurso). */
  tiers: TierOdds[];
  pTop: number;
  umEmTop: number;
  pGanharAlgo: number;
  umEmAlgo: number;
}

const oneIn = (p: number): number => (p > 0 ? Math.round(1 / p) : Infinity);

export const oddsFor = (s: GameSpec, dezenas: number, base = s.price): Odds => {
  // Sorteios do mesmo concurso são independentes: P(ao menos um) = 1 − (1 − p)^d.
  const anyDraw = (p: number) => 1 - (1 - p) ** drawCount(s);
  const tiers = s.tiers.map(({ hits, name }) => {
    const p = anyDraw(probExactHits(s, dezenas, hits));
    return { hits, name, p, umEm: oneIn(p) };
  });
  const pAlgo = anyDraw(s.tiers.reduce((a, t) => a + probExactHits(s, dezenas, t.hits), 0));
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
