import React, { useState } from 'react';
import { Badge, Tabs } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Spinner } from '../../components/ui';
import type { GameSpec } from '../spec';
import { useGameData } from './useGameData';
import GameGenerator from './GameGenerator';
import GameStats from './GameStats';
import GameOdds from './GameOdds';
import GameSearch from './GameSearch';

const TABS = [
  { key: 'generator', label: 'Gerador', icon: '✨' },
  { key: 'stats', label: 'Estatísticas', icon: '📊' },
  { key: 'odds', label: 'Chances', icon: '🧮' },
  { key: 'search', label: 'Concursos', icon: '🔎' },
] as const;
type GameTab = (typeof TABS)[number]['key'];

// Página de qualquer loteria do motor genérico; o pai remonta com `key` ao trocar de jogo.
const GameApp: React.FC<{ spec: GameSpec }> = ({ spec }) => {
  const [tab, setTab] = useState<GameTab>('generator');
  const { games, latest, loading, error } = useGameData(spec);
  return (
    <>
      <header className="animate-rise mb-8 text-center">
        <Badge tone="violet" dot className="uppercase tracking-[0.16em]">{spec.k} de {spec.n} · Probabilidade exata</Badge>
        <h1 className="text-gradient mt-4 text-4xl font-black tracking-tight sm:text-6xl">{spec.label} Facilitador</h1>
        {latest && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center gap-3">
            <p className="flex items-center justify-center gap-2 text-xs text-white/50">Concurso <Badge appearance="count" tone="accent">{latest.numero}</Badge> · {latest.dataApuracao}</p>
            <div className="flex flex-wrap justify-center gap-1.5">{latest.listaDezenas.map((n, i) => <LotteryBall key={n} number={n} size="sm" delay={i * 30} />)}</div>
          </div>
        )}
      </header>
      <Tabs items={TABS.map((t) => ({ key: t.key, label: t.label, icon: t.icon }))} value={tab} onChange={setTab} label={`Seções da ${spec.label}`} variant="pill" idPrefix={`${spec.id}-tab`} hasPanels className="lc-tabs mx-auto mb-6 max-w-3xl" />
      {loading && <p role="status" className="mb-4 flex items-center justify-center gap-2 text-sm text-violet-300"><Spinner /> Carregando dados da {spec.label}…</p>}
      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-center text-sm text-rose-200">{error}</p>}
      <main id={`${spec.id}-tab-panel-${tab}`} role="tabpanel" aria-labelledby={`${spec.id}-tab-${tab}`} tabIndex={0}>
        {tab === 'generator' && <GameGenerator spec={spec} games={games} disabled={loading || games.length === 0} />}
        {tab === 'stats' && <GameStats spec={spec} games={games} />}
        {tab === 'odds' && <GameOdds spec={spec} />}
        {tab === 'search' && <GameSearch games={games} />}
      </main>
    </>
  );
};

export default GameApp;
