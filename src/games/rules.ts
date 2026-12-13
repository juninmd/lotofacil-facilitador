import { comb } from '../utils/probability';
import { baseOf, drawCount, ofGame, sizesOf, type Bonus, type GameSpec } from './spec';

// Probabilidade exata de qualquer loteria "k de n": aposta de m dezenas contém
// C(m, base) apostas simples e os acertos de cada sorteio seguem a hipergeométrica.

const assertMarks = (s: GameSpec, marks: number): void => {
  if (!Number.isInteger(marks) || marks < s.minMarks || marks > s.maxMarks) {
    const range = s.minMarks === s.maxMarks ? `exatamente ${s.minMarks}` : `de ${s.minMarks} a ${s.maxMarks}`;
    throw new RangeError(`Aposta ${ofGame(s)} tem ${range} dezenas (recebido: ${marks}).`);
  }
};

const hyper = (n: number, k: number, marks: number, hits: number): number =>
  hits < 0 || hits > k || hits > marks ? 0 : (comb(k, hits) * comb(n - k, marks - hits)) / comb(n, marks);

/** Hipergeométrica: P(exatamente `hits` das k sorteadas entre as `marks` marcadas), num sorteio. */
export const probExactHits = (s: GameSpec, marks: number, hits: number): number => {
  assertMarks(s, marks);
  return hyper(s.n, s.k, marks, hits);
};

const assertBonus = (b: Bonus, marks: number): void => {
  if (!Number.isInteger(marks) || marks < b.minMarks || marks > b.maxMarks) {
    throw new RangeError(`Aposta tem de ${b.minMarks} a ${b.maxMarks} ${b.label} (recebido: ${marks}).`);
  }
};

/** P(acertar `hits` trevos marcando `marks`), independente das dezenas. */
export const probBonusHits = (b: Bonus, marks: number, hits: number): number => { assertBonus(b, marks); return hyper(b.n, b.k, marks, hits); };

export const probAtLeast = (s: GameSpec, marks: number, threshold: number): number => {
  let p = 0;
  for (let h = Math.max(0, threshold); h <= s.k; h++) p += probExactHits(s, marks, h);
  return p;
};

/** Apostas simples contidas numa aposta de `marks` dezenas (e `bonusMarks` trevos, se o jogo tiver). */
export const combosContained = (s: GameSpec, marks: number, bonusMarks = s.bonus?.minMarks ?? 0): number => {
  assertMarks(s, marks);
  if (s.bonus) assertBonus(s.bonus, bonusMarks);
  return comb(marks, baseOf(s)) * (s.bonus ? comb(bonusMarks, s.bonus.k) : 1);
};
export const ticketCost = (s: GameSpec, marks: number, base = s.price, bonusMarks = s.bonus?.minMarks ?? 0): number =>
  combosContained(s, marks, bonusMarks) * base;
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

export const oddsFor = (s: GameSpec, dezenas: number, base = s.price, bonusMarks = s.bonus?.minMarks ?? 0): Odds => {
  // Sorteios do mesmo concurso são independentes: P(ao menos um) = 1 − (1 − p)^d,
  // via expm1/log1p para não perder precisão quando p ~ 1e-9.
  const anyDraw = (p: number) => -Math.expm1(drawCount(s) * Math.log1p(-p));
  // Trevos são sorteados à parte: a faixa multiplica P(dezenas) por P(trevos aceitos).
  const pBonus = (accepted?: number[]) =>
    s.bonus && accepted ? accepted.reduce((a, b) => a + probBonusHits(s.bonus!, bonusMarks, b), 0) : 1;
  const perDraw = s.tiers.map((t) => probExactHits(s, dezenas, t.hits) * pBonus(t.bonus));
  const tiers = s.tiers.map(({ hits, name }, i) => {
    const p = anyDraw(perDraw[i]);
    return { hits, name, p, umEm: oneIn(p) };
  });
  const pAlgo = anyDraw(perDraw.reduce((a, p) => a + p, 0));
  return {
    dezenas,
    combinacoes: combosContained(s, dezenas, bonusMarks),
    custo: ticketCost(s, dezenas, base, bonusMarks),
    tiers,
    pTop: tiers[0].p,
    umEmTop: tiers[0].umEm,
    pGanharAlgo: pAlgo,
    umEmAlgo: oneIn(pAlgo),
  };
};

export const oddsTable = (s: GameSpec, sizes: number[] = sizesOf(s), base = s.price): Odds[] => sizes.map((m) => oddsFor(s, m, base));
