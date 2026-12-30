import React from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../LotteryBall';

interface Row { numbers: (number | string)[]; hot?: number[]; note?: string }

/** Lista compacta de vários palpites; com `onSelect`, cada linha abre a análise do jogo. */
const TicketRows: React.FC<{ rows: Row[]; selected?: number; onSelect?: (index: number) => void }> = ({ rows, selected, onSelect }) => (
  <ol className="grid gap-2">
    {rows.map((row, i) => (
      <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-line bg-well px-3 py-2">
        <span className="w-14 text-xs font-semibold text-fg-dim">Jogo {i + 1}</span>
        <div className="flex flex-1 flex-wrap gap-1.5">
          {row.numbers.map((n) => <LotteryBall key={n} number={n} size="sm" tone={row.hot?.includes(Number(n)) ? 'hot' : 'brand'} />)}
        </div>
        {row.note && <span className="text-xs text-fg">{row.note}</span>}
        {onSelect && <Button type="button" size="sm" variant="ghost" appearance="outline" aria-pressed={selected === i} aria-label={`Ver análise do jogo ${i + 1}`} onClick={() => onSelect(i)}>{selected === i ? '✓ Análise' : 'Análise'}</Button>}
      </li>
    ))}
  </ol>
);

export default TicketRows;
