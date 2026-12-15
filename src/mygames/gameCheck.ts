import { prizeFor } from '../games/benchmark';
import { baseOf, drawsOf, faixaOf, type GameResult, type GameSpec } from '../games/spec';
import { countHits } from './check';

export const hitsPerDraw = (ticket: number[], contest: GameResult): number[] =>
  drawsOf(contest).map((d) => countHits(ticket, d));

/**
 * Prêmio real de uma aposta simples, somando os sorteios do concurso. Aposta
 * múltipla e trevos (+Milionária) dependem de regras que o rateio não traz:
 * nesses casos devolve null e a tela manda conferir na Caixa. Também null quando a
 * faixa acertada saiu sem ganhador (o rateio traz 0). Mês/time à parte.
 */
export const gamePrize = (spec: GameSpec, ticket: number[], contest: GameResult): number | null => {
  if (spec.bonus || ticket.length !== baseOf(spec) || !contest.listaRateioPremio?.length) return null;
  let total = 0;
  for (const [d, h] of hitsPerDraw(ticket, contest).entries()) {
    const value = prizeFor(spec, contest, h, d);
    if (faixaOf(spec, h, d) > 0 && value === 0) return null;
    total += value;
  }
  return total;
};
