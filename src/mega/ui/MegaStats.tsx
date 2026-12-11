import React, { useMemo } from 'react';
import LotteryBall from '../../LotteryBall';
import { Callout, Card } from '../../components/ui';
import { accumulatedStreak, numberStats, type MegaResult } from '../history';

const WINDOW = 100;

// Volante 6x10 colorido pela frequência recente: leitura imediata de quentes e frios.
const MegaStats: React.FC<{ games: MegaResult[] }> = ({ games }) => {
  const { rows, hot, late } = useMemo(() => numberStats(games, WINDOW), [games]);
  const streak = useMemo(() => accumulatedStreak(games), [games]);
  const total = Math.min(WINDOW, games.length);
  const max = Math.max(1, ...rows.map((r) => r.count)), min = Math.min(...rows.map((r) => r.count));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card eyebrow="Volante" title={`Frequência nos últimos ${total} concursos`} className="lg:row-span-2">
        <div className="grid grid-cols-10 gap-1">
          {rows.map(({ number, count }) => {
            const t = max === min ? 0.5 : (count - min) / (max - min);
            return (
              <div key={number} title={`${number}: ${count} de ${total}`} className="flex aspect-square flex-col items-center justify-center rounded-lg border border-white/10 text-white" style={{ background: `linear-gradient(135deg, rgb(56 189 248 / ${0.55 - t * 0.4}), rgb(244 114 182 / ${0.15 + t * 0.6}))` }}>
                <span className="text-xs font-bold tabular-nums sm:text-sm">{String(number).padStart(2, '0')}</span>
                <span className="text-[9px] text-white/70">{count}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4"><Callout>Cada dezena tem 10% de chance por concurso (6 de 60). Em {total} concursos, variar entre ~4 e ~16 aparições é o esperado do acaso.</Callout></div>
      </Card>
      <Card eyebrow="Atrasos" title="Mais atrasadas">
        <div className="flex flex-wrap gap-2">{late.slice(0, 6).map((r) => <span key={r.number} className="flex items-center gap-1 text-xs text-white/70"><LotteryBall number={r.number} tone="cold" size="sm" />{r.delay} jogos</span>)}</div>
      </Card>
      <Card eyebrow="Quentes" title="Mais sorteadas">
        <div className="flex flex-wrap gap-2">{hot.slice(0, 6).map((r) => <span key={r.number} className="flex items-center gap-1 text-xs text-white/70"><LotteryBall number={r.number} tone="hot" size="sm" />{r.count}×</span>)}</div>
        {streak > 0 && <p className="mt-3 text-xs text-amber-200">Acumulada há {streak} concurso{streak > 1 ? 's' : ''}.</p>}
      </Card>
    </div>
  );
};

export default MegaStats;
