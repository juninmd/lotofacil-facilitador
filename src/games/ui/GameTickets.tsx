import React from 'react';
import LotteryBall from '../../LotteryBall';
import { Card } from '../../components/ui';
import { useReveal } from '../../components/dom';
import TicketRows from '../../components/TicketRows';
import CaixaScript from '../../caixa/CaixaScript';
import SaveTicketButton from '../../mygames/ui/SaveTicketButton';
import { formatBRL, formatInt } from '../../format';
import { batchPrizeChance } from '../batchChance';
import { oddsFor } from '../rules';
import { ballLabel, type GameSpec } from '../spec';

export interface Pick { numbers: number[]; bonus: number[] | null; extra: string | null }

/** O que o script não marca no volante (trevos, mês, time). */
const manualNote = (spec: GameSpec, { bonus, extra }: Pick): string | undefined => {
  if (bonus) return `${spec.bonus!.label} ${bonus.join(', ')}`;
  if (spec.extra) return `${spec.extra.label.toLowerCase()}${extra ? `: ${extra}` : ''}`;
  return undefined;
};

/** Palpite (ou lote de palpites) de qualquer loteria do motor genérico. */
const GameTickets: React.FC<{ spec: GameSpec; picks: Pick[]; label: string; nextContest: number | null }> = ({ spec, picks, label, nextContest }) => {
  const id = `${spec.id}-palpite`;
  useReveal(id, picks);
  const [{ numbers, bonus, extra }] = picks;
  const odds = oddsFor(spec, numbers.length, spec.price, bonus?.length);
  const many = picks.length > 1;
  const batchChance = many ? batchPrizeChance(spec, picks.map((p) => p.numbers)) : null;
  const chances = `${odds.tiers[0].name}: 1 em ${formatInt(odds.umEmTop)} · algum prêmio: 1 em ${formatInt(odds.umEmAlgo)}`;
  return (
    <Card id={id} eyebrow={many ? `Seus ${picks.length} jogos` : 'Seu palpite'} title={label}>
      {many ? (
        <TicketRows rows={picks.map((p) => ({ numbers: p.numbers.map(ballLabel), note: p.bonus || p.extra ? manualNote(spec, p) : undefined }))} />
      ) : (
        <>
          <div className="flex flex-wrap justify-center gap-2 py-2">{numbers.map((n, i) => <LotteryBall key={n} number={ballLabel(n)} size="lg" delay={i * 45} />)}</div>
          {bonus && <div className="mt-3 flex flex-wrap items-center justify-center gap-2"><span className="text-xs text-fg-dim">Trevos</span>{bonus.map((n) => <LotteryBall key={n} number={n} tone="hot" size="md" />)}</div>}
          {extra && <p className="mt-3 text-center text-sm text-fg">{spec.extra!.label}: <strong className="text-fg">{extra}</strong></p>}
        </>
      )}
      <p className="text-center text-sm text-fg-dim">
        {many ? `${formatBRL(odds.custo * picks.length)} no total · em cada jogo, ${chances}` : `${formatBRL(odds.custo)} · ${chances}`}
      </p>
      {batchChance !== null && <p className="text-center text-sm text-fg">Chance de algum prêmio no lote: <strong>1 em {formatInt(Math.round(1 / batchChance))}</strong></p>}
      {spec.extra && !extra && <p className="text-center text-xs text-fg-dim">Escolha também o {spec.extra.label.toLowerCase()} no volante (1 em {spec.extra.count}).</p>}
      <div className="flex justify-center"><SaveTicketButton lottery={spec.id} games={picks.map((p) => p.numbers)} label={label} nextContest={nextContest} primary /></div>
      <CaixaScript loteria={spec.label} total={spec.n} jogos={picks.map((p) => ({ dezenas: p.numbers, aviso: manualNote(spec, p) }))} />
    </Card>
  );
};

export default GameTickets;
