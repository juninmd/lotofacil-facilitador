import React, { useMemo } from 'react';
import LotteryBall from '../../LotteryBall';
import { Callout, Card } from '../../components/ui';
import { formatPct } from '../../format';
import { accumulatedStreak, numberStats } from '../history';
import { ballLabel, drawCount, type GameResult, type GameSpec } from '../spec';

const WINDOW = 100;

// Volante de 10 colunas colorido pela frequência recente: leitura imediata de quentes e frios.
const GameStats: React.FC<{ spec: GameSpec; games: GameResult[] }> = ({ spec, games }) => {
  const { rows, hot, late } = useMemo(() => numberStats(games, WINDOW, spec.n), [games, spec.n]);
  const streak = useMemo(() => accumulatedStreak(games), [games]);
  const total = Math.min(WINDOW, games.length);
  const max = Math.max(1, ...rows.map((r) => r.count)), min = Math.min(...rows.map((r) => r.count));
  // Faixa do acaso: média ± 2 desvios da binomial(sorteios, k/n).
  const p = spec.k / spec.n, trials = total * drawCount(spec), sd = Math.sqrt(trials * p * (1 - p));
  const lo = Math.max(0, Math.round(trials * p - 2 * sd)), hi = Math.round(trials * p + 2 * sd);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card eyebrow="Volante" title={`Frequência nos últimos ${total} concursos`} className="lg:row-span-2">
        <div className="grid grid-cols-10 gap-1">
          {rows.map(({ number, count }) => {
            const t = max === min ? 0.5 : (count - min) / (max - min);
            return (
              <div key={number} title={`${String(ballLabel(number)).padStart(2, '0')}: ${count} em ${total} concursos`} className="flex aspect-square flex-col items-center justify-center rounded-lg border border-white/10 text-white" style={{ background: `linear-gradient(135deg, rgb(56 189 248 / ${0.55 - t * 0.4}), rgb(244 114 182 / ${0.15 + t * 0.6}))` }}>
                <span className="text-xs font-bold tabular-nums sm:text-sm">{String(ballLabel(number)).padStart(2, '0')}</span>
                <span className="text-[9px] text-white/70">{count}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4"><Callout>Cada dezena tem {formatPct(p, p * 100 % 1 ? 1 : 0)} de chance por sorteio ({spec.k} de {spec.n}). Em {total} concursos, variar entre ~{lo} e ~{hi} aparições é o esperado do acaso.</Callout></div>
      </Card>
      <Card eyebrow="Atrasos" title="Mais atrasadas">
        <div className="flex flex-wrap gap-2">{late.slice(0, spec.k).map((r) => <span key={r.number} className="flex items-center gap-1 text-xs text-white/70"><LotteryBall number={ballLabel(r.number)} tone="cold" size="sm" />{r.delay} jogos</span>)}</div>
      </Card>
      <Card eyebrow="Quentes" title="Mais sorteadas">
        <div className="flex flex-wrap gap-2">{hot.slice(0, spec.k).map((r) => <span key={r.number} className="flex items-center gap-1 text-xs text-white/70"><LotteryBall number={ballLabel(r.number)} tone="hot" size="sm" />{r.count}×</span>)}</div>
        {streak > 0 && <p className="mt-3 text-xs text-amber-200">Acumulada há {streak} concurso{streak > 1 ? 's' : ''}.</p>}
      </Card>
    </div>
  );
};

export default GameStats;
