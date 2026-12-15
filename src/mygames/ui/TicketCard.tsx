import React from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import type { LotofacilResult } from '../../game';
import { formatBRL } from '../../format';
import { statusOf } from '../check';
import type { Ticket } from '../store';

export interface Checker {
  /** Dezenas de cada sorteio do concurso (Dupla Sena: 2). */
  draws: (c: LotofacilResult) => number[][];
  /** Prêmio real, ou null quando o app não consegue calcular (a tela manda conferir na Caixa). */
  prize: (numbers: number[], c: LotofacilResult) => number | null;
  label: (n: number) => number;
}

const prizeText = (p: number | null): string =>
  p === null ? 'confira o valor na Caixa' : p > 0 ? `prêmio de ${formatBRL(p)}` : 'sem prêmio';

/** Um jogo salvo: aguardando o concurso ou conferido contra ele. */
const TicketCard: React.FC<{ ticket: Ticket; contestOf: (n: number) => LotofacilResult | null; latest: number | null; checker: Checker; onRemove: () => void }> = ({ ticket, contestOf, latest, checker, onRemove }) => {
  const status = statusOf(ticket.firstContest, latest, ticket.savedAt, (n) => contestOf(n)?.dataApuracao ?? null);
  const contest = contestOf(status.contest);
  const ready = status.kind === 'ready' && contest !== null;
  const draws = ready ? checker.draws(contest) : [];
  const hitSet = new Set(draws.flat());
  const hits = draws.map((d) => ticket.numbers.filter((n) => d.includes(n)).length);
  const summary = !ready
    ? (status.kind === 'ready' ? `Resultado do concurso ${status.contest} indisponível agora` : `Aguardando o concurso ${status.contest}`)
    : `${hits.length > 1 ? hits.map((h, i) => `${i + 1}º sorteio: ${h}`).join(' · ') : `${hits[0]} acertos`} · ${prizeText(checker.prize(ticket.numbers, contest))}`;
  return (
    <li className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-white">{ticket.label} <span className="font-normal text-white/50">· concurso {status.contest}</span></p>
        <Button variant="ghost" size="sm" onClick={onRemove} aria-label={`Remover ${ticket.label} do concurso ${ticket.firstContest}`}>Remover</Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {ticket.numbers.map((n) => <LotteryBall key={n} number={checker.label(n)} size="sm" tone={ready ? (hitSet.has(n) ? 'hit' : 'ghost') : 'brand'} />)}
      </div>
      <p className={`mt-2 text-sm ${ready ? 'text-emerald-200' : 'text-amber-200'}`}>{summary}</p>
    </li>
  );
};

export default TicketCard;
