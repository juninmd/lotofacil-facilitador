import type { LotofacilResult } from '../game';
import { fitRidge, predictRidge, type RidgeModel } from './popularityFeatures';
import { averageDesign, design, logRatio } from './sharePopularity';

// Mapa de deslocamentos (rodada 7). Conta os pares do jogo pela distância (Δlinha, Δcoluna)
// entre as duas dezenas no volante 5×5: vizinho horizontal, vertical, diagonais e espaçamentos
// viram 40 contagens, sem escolher à mão qual "desenho" o apostador faz.

const SIDE = 5;
const LAMBDA = 5;
const SPAN = 2 * SIDE - 1; // Δcoluna vai de −4 a 4
export const DISPLACEMENTS = SIDE * SPAN - SIDE; // sem Δlinha = 0 com Δcoluna ≤ 0

/** Nº de pares por deslocamento; soma = C(n, 2) para um jogo de n dezenas. */
export const displacementCounts = (ticket: number[]): number[] => {
  const t = [...ticket].sort((a, b) => a - b);
  const out = new Array(DISPLACEMENTS).fill(0);
  for (let i = 0; i < t.length; i++) {
    for (let j = i + 1; j < t.length; j++) {
      const dr = Math.floor((t[j] - 1) / SIDE) - Math.floor((t[i] - 1) / SIDE);
      const dc = ((t[j] - 1) % SIDE) - ((t[i] - 1) % SIDE);
      out[dr * SPAN + dc - 1]++;
    }
  }
  return out;
};

export const mapDesign = (ticket: number[]): number[] => [...design(ticket), ...displacementCounts(ticket)];

/** Mesmo alvo e λ do modelo do app (`fitShareModel`), com as 40 contagens a mais. Só com o passado. */
export const fitMapModel = (games: LotofacilResult[]): RidgeModel =>
  fitRidge(
    games.filter((g) => g.listaDezenas.length === 15)
      .map((g) => ({ x: mapDesign(g.listaDezenas), y: logRatio(g) }))
      .filter((r) => Number.isFinite(r.y)),
    LAMBDA,
  );

export const mapScore = (m: RidgeModel, ticket: number[]): number =>
  m.coef.length === 0 ? 0 : predictRidge(m, mapDesign(ticket));

/** Jogo médio do volante: um par qualquer aparece em (15·14)/(25·24) dos jogos uniformes de 15. */
const AVERAGE = [
  ...averageDesign(),
  ...displacementCounts(Array.from({ length: SIDE * SIDE }, (_, i) => i + 1)).map((c) => (c * 15 * 14) / (25 * 24)),
];

// Fora da amostra o modelo exagera os jogos pouco disputados (5% menores: previsto −37%, real −24%;
// razão dos logs 0,59 a 0,76 nos dois períodos da rodada 7). É monótono: não muda qual jogo é escolhido.
const LOW_TAIL = 0.65;

/** Quanto o prêmio 14/15 de um jogo de 15 dezenas seria dividido, contra um jogo médio. */
export const mapVsAverage = (m: RidgeModel, ticket: number[]): number => {
  if (ticket.length !== 15 || m.coef.length === 0) return 0;
  const delta = mapDesign(ticket).reduce((a, v, j) => a + m.coef[j] * (v - AVERAGE[j]), 0);
  return Math.exp(delta < 0 ? LOW_TAIL * delta : delta) - 1;
};

/** Troca de uma dezena que mais reduz a divisão do prêmio, ou null se nenhuma reduz. */
export const bestSwapMap = (m: RidgeModel, ticket: number[]): { out: number; in: number } | null => {
  if (ticket.length !== 15 || m.coef.length === 0) return null;
  const missing = Array.from({ length: SIDE * SIDE }, (_, i) => i + 1).filter((n) => !ticket.includes(n));
  let best: { out: number; in: number } | null = null;
  let bestScore = mapScore(m, ticket) - 1e-12;
  for (const out of ticket) {
    for (const inn of missing) {
      const s = mapScore(m, ticket.map((n) => (n === out ? inn : n)));
      if (s < bestScore) { best = { out, in: inn }; bestScore = s; }
    }
  }
  return best;
};
