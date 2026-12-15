import type { LotofacilResult } from '../game';
import { comb } from '../utils/probability';

export const countHits = (ticket: number[], draw: number[]): number => ticket.filter((n) => draw.includes(n)).length;

/** Faixa de rateio da Lotofácil por acertos: 15 → 1 ... 11 → 5. */
const FAIXA: Record<number, number> = { 15: 1, 14: 2, 13: 3, 12: 4, 11: 5 };

/**
 * Prêmio exato de uma aposta de k dezenas: ela contém C(k,15) jogos simples, e
 * C(h,j)·C(k−h,15−j) deles fazem j pontos quando h dezenas da aposta saíram.
 * null quando o concurso ainda não tem rateio publicado, ou quando a aposta acertou uma
 * faixa que saiu sem ganhador (o rateio traz 0; o valor real é o acumulado).
 */
export const lotofacilPrize = (ticket: number[], contest: LotofacilResult): number | null => {
  const rateio = contest.listaRateioPremio ?? [];
  if (!rateio.length) return null;
  const h = countHits(ticket, contest.listaDezenas), k = ticket.length;
  let total = 0;
  for (let j = 11; j <= 15; j++) {
    const count = comb(h, j) * comb(k - h, 15 - j);
    const valor = rateio.find((p) => p.faixa === FAIXA[j])?.valorPremio ?? 0;
    if (count > 0 && valor === 0) return null;
    total += count * valor;
  }
  return total;
};

export type Status = { kind: 'waiting' | 'ready'; contest: number };

/** "dd/mm/aaaa" da Caixa → "aaaa-mm-dd", comparável com a data ISO de `savedAt`. */
const isoDay = (br: string | null): string | null => {
  const m = br ? /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br) : null;
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};

/**
 * O jogo disputa `firstContest`. Como a base pode estar um dia atrasada ao salvar, um
 * concurso sorteado antes do dia em que o jogo foi salvo não vale: passa ao seguinte.
 * Sorteios são à noite (≈ 23h UTC), então o dia UTC de `savedAt` basta como corte.
 */
export const statusOf = (firstContest: number, latest: number | null, savedAt = '', drawnOn: (n: number) => string | null = () => null): Status => {
  const saved = /^\d{4}-\d{2}-\d{2}/.test(savedAt) ? savedAt.slice(0, 10) : null;
  let n = firstContest;
  while (saved && latest !== null && n <= latest) {
    const day = isoDay(drawnOn(n));
    if (!day || day >= saved) break;
    n++;
  }
  return latest !== null && latest >= n ? { kind: 'ready', contest: n } : { kind: 'waiting', contest: n };
};
