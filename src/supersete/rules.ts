// Super Sete: 7 colunas, cada uma sorteia um dígito de 0 a 9. Aposta de 7 a 21
// números: de 8 a 14, 1 ou 2 por coluna; de 15 a 21, 2 ou 3 por coluna. Cada
// combinação (um dígito por coluna) é uma aposta simples, então o custo é o
// produto das marcações por coluna × preço. Paga de 3 a 7 colunas certas.

export const COLUMNS = 7;
export const DIGITS = 10;
/** Preço da simples (tabela de jul/2025). */
export const PRICE = 3;
export const MIN_MARKS = 7;
export const MAX_MARKS = 21;
export const PRIZE_HITS = [7, 6, 5, 4, 3];
export const SIZES = Array.from({ length: MAX_MARKS - MIN_MARKS + 1 }, (_, i) => MIN_MARKS + i);

/** Marcações por coluna para `marks` números, o mais espalhado possível (colunas da esquerda primeiro). */
export const layoutFor = (marks: number): number[] => {
  if (!Number.isInteger(marks) || marks < MIN_MARKS || marks > MAX_MARKS) {
    throw new RangeError(`Aposta do Super Sete tem de ${MIN_MARKS} a ${MAX_MARKS} números (recebido: ${marks}).`);
  }
  const base = marks <= 14 ? 1 : 2, extra = marks - base * COLUMNS;
  return Array.from({ length: COLUMNS }, (_, i) => base + (i < extra ? 1 : 0));
};

export const combos = (layout: number[]): number => layout.reduce((a, c) => a * c, 1);
export const ticketCost = (marks: number, price = PRICE): number => combos(layoutFor(marks)) * price;

/** Distribuição de colunas certas (Poisson-binomial: coluna i acerta com p = c_i/10). */
export const hitDistribution = (layout: number[]): number[] => {
  let dist = [1];
  for (const c of layout) {
    const p = c / DIGITS, next = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((v, h) => { next[h] += v * (1 - p); next[h + 1] += v * p; });
    dist = next;
  }
  return dist;
};

export const expectedHits = (layout: number[]): number => layout.reduce((a, c) => a + c / DIGITS, 0);
export const hitVariance = (layout: number[]): number => layout.reduce((a, c) => a + (c / DIGITS) * (1 - c / DIGITS), 0);

export interface SuperOdds { numeros: number; combinacoes: number; custo: number; pTop: number; umEmTop: number; pGanharAlgo: number; umEmAlgo: number }

const oneIn = (p: number): number => (p > 0 ? Math.round(1 / p) : Infinity);

/** Com várias combinações, acertar h colunas garante uma combinação com h acertos: P(algo) = P(h ≥ 3). */
export const oddsFor = (marks: number, price = PRICE): SuperOdds => {
  const layout = layoutFor(marks), dist = hitDistribution(layout);
  const pAlgo = PRIZE_HITS.reduce((a, h) => a + dist[h], 0);
  return { numeros: marks, combinacoes: combos(layout), custo: ticketCost(marks, price), pTop: dist[7], umEmTop: oneIn(dist[7]), pGanharAlgo: pAlgo, umEmAlgo: oneIn(pAlgo) };
};
