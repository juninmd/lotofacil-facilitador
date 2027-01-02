import { makeDraws, mulberry32, popcount, toMask } from './mc/rng';
import type { PrizeRule } from './spread';

/** Lotofácil: 15 de 25, paga de 11 acertos para cima. */
export const LOTOFACIL_RULE: PrizeRule = { n: 25, k: 15, paid: (hits) => hits >= 11 };

const SIMULATED = 100_000; // erro-padrão ≤ 0,16 ponto percentual

/** P(ao menos um jogo do lote premiar), por simulação com semente fixa (mesmo lote, mesmo número). */
export const lotofacilBatchChance = (tickets: number[][]): number => {
  const masks = tickets.map(toMask);
  let paid = 0;
  for (const d of makeDraws(SIMULATED, mulberry32(2026))) if (masks.some((m) => LOTOFACIL_RULE.paid(popcount(m & d)))) paid++;
  return paid / SIMULATED;
};
