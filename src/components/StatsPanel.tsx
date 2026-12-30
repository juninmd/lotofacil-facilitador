import React from 'react';
import { Alert } from '@juninmd/sonido';
import LotteryBall from '../LotteryBall';
import { Callout, Card, HeatCell } from './ui';
import type { LotofacilResult } from '../game';

interface Props {
  latest: LotofacilResult | null;
  frequency: { number: number; count: number }[];
  delays: { number: number; count: number }[];
  missingInCycle: number[];
  total: number;
}

// Volante 5x5 colorido pela frequência: leitura imediata de quentes e frios.
const HeatGrid: React.FC<{ frequency: Props['frequency']; total: number }> = ({ frequency, total }) => {
  const byNum = new Map(frequency.map((f) => [f.number, f.count]));
  const max = Math.max(1, ...frequency.map((f) => f.count));
  const min = Math.min(...frequency.map((f) => f.count));
  return (
    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
      {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
        const c = byNum.get(n) ?? 0;
        const t = max === min ? 0.5 : (c - min) / (max - min);
        return <HeatCell key={n} heat={t} number={String(n).padStart(2, '0')} sub={`${((c / Math.max(1, total)) * 100).toFixed(0)}%`} title={`${n}: ${c} de ${total}`} />;
      })}
    </div>
  );
};

const Ranking: React.FC<{ items: { number: number; count: number }[]; unit: string; tone: 'hot' | 'cold'; bar: string; wide?: boolean }> = ({ items, unit, tone, bar, wide = false }) => {
  const max = Math.max(1, items[0]?.count ?? 1);
  return (
    <ul className={`grid gap-2 ${wide ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
      {items.map((it) => (
        <li key={it.number} className="relative flex items-center justify-between overflow-hidden rounded-xl border border-line bg-well p-1.5 pr-3">
          <div aria-hidden className={`animate-bar absolute inset-y-0 left-0 ${bar}`} style={{ width: `${(it.count / max) * 100}%` }} />
          <LotteryBall number={it.number} size="sm" tone={tone} />
          <span className="relative text-sm tabular-nums text-fg-dim"><strong className="text-fg">{it.count}</strong> {unit}</span>
        </li>
      ))}
    </ul>
  );
};

const StatsPanel: React.FC<Props> = ({ latest, frequency, delays, missingInCycle, total }) => {
  // Depois que o ciclo fecha no último concurso o conjunto volta a ficar vazio,
  // então `missingInCycle` traz as 25 dezenas; com histórico carregado isso é fechamento de ciclo.
  const cycleClosed = latest !== null && missingInCycle.length === 25;
  return (
  <div className="grid gap-6 lg:grid-cols-2">
    <Card eyebrow="Volante" title={`Frequência nos últimos ${total} concursos`} className="lg:row-span-2">
      <HeatGrid frequency={frequency} total={total} />
      <div className="mt-3" aria-hidden>
        <div className="lc-heat-legend h-1.5 rounded-full" />
        <div className="mt-1.5 flex justify-between text-xs text-fg-faint"><span>menos frequente</span><span>mais frequente</span></div>
      </div>
      <div className="mt-4"><Callout>Cada dezena tem 60% de chance por concurso. Variações de poucos pontos percentuais são o esperado do acaso.</Callout></div>
    </Card>
    <Card eyebrow="Ciclo" title="Dezenas que faltam no ciclo">
      {cycleClosed ? (
        <Alert tone="success">Ciclo fechado no último concurso: todas as dezenas saíram. Um novo ciclo começa.</Alert>
      ) : missingInCycle.length ? (
        <div className="flex flex-wrap gap-2">{missingInCycle.map((n) => <LotteryBall key={n} number={n} tone="hot" size="sm" />)}</div>
      ) : null}
      {latest && <p className="mt-3 text-xs text-fg-faint">Base: concurso {latest.numero} e anteriores.</p>}
    </Card>
    <Card eyebrow="Atrasos" title="Mais atrasadas"><Ranking items={delays.slice(0, 6)} unit="jogos" tone="cold" bar="bg-heat-cold/20" /></Card>
    <Card eyebrow="Quentes" title="Mais sorteadas" className="lg:col-span-2"><Ranking items={frequency.slice(0, 6)} unit="vezes" tone="hot" bar="bg-warn/20" wide /></Card>
  </div>
  );
};

export default StatsPanel;
