import { jointPrizeChance, ticketPrizeChance, type PrizeRule } from '../utils/spread';
import type { GameSpec } from './spec';

/** Regra de prêmio pelas dezenas. Com trevos, conta a faixa como paga se algum nº de trevos a paga. */
export const prizeRuleOf = (s: GameSpec): PrizeRule => ({ n: s.n, k: s.k, paid: (h) => s.tiers.some((t) => t.hits === h) });

/**
 * P(ao menos um prêmio) do lote: soma das chances menos a dos pares (Bonferroni). Só vale quando a
 * soma é pequena, e então o erro é desprezível; senão (ou com trevos ou 2 sorteios) devolve null.
 */
export const batchPrizeChance = (s: GameSpec, tickets: number[][]): number | null => {
  if (s.bonus || (s.draws ?? 1) > 1 || tickets.length === 0) return null;
  const rule = prizeRuleOf(s), q = tickets[0].length;
  const sum = tickets.length * ticketPrizeChance(rule, q);
  if (sum > 0.05) return null;
  const pair = Array.from({ length: q + 1 }, (_, o) => jointPrizeChance(rule, q, o));
  const sets = tickets.map((t) => new Set(t));
  let joint = 0;
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) joint += pair[tickets[i].filter((x) => sets[j].has(x)).length];
  return sum - joint;
};
