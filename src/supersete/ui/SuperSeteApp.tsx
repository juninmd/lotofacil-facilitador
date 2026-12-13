import React, { useEffect, useState } from 'react';
import { Badge, Tabs } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Spinner } from '../../components/ui';
import { loadSuperHistory, type SuperResult } from '../history';
import SuperGenerator from './SuperGenerator';
import { SuperOddsCard, SuperStats } from './SuperInfo';

const TABS = [
  { key: 'generator', label: 'Gerador', icon: '✨' },
  { key: 'stats', label: 'Estatísticas', icon: '📊' },
  { key: 'odds', label: 'Chances', icon: '🧮' },
] as const;
type SuperTab = (typeof TABS)[number]['key'];

// Super Sete não é "k de n" (7 colunas de 0 a 9): tem módulo próprio, com a mesma cara das outras loterias.
const SuperSeteApp: React.FC = () => {
  const [tab, setTab] = useState<SuperTab>('generator');
  const [games, setGames] = useState<SuperResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    loadSuperHistory()
      .then((h) => { if (alive) setGames(h); })
      .catch((e) => { console.error('Erro ao carregar o Super Sete:', e); if (alive) setError('Não foi possível carregar os dados do Super Sete.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  const latest = games[0];
  return (
    <>
      <header className="animate-rise mb-8 text-center">
        <Badge tone="violet" dot className="uppercase tracking-[0.16em]">7 colunas de 0 a 9 · Probabilidade exata</Badge>
        <h1 className="text-gradient mt-4 text-4xl font-black tracking-tight sm:text-6xl">Super Sete Facilitador</h1>
        {latest && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center gap-3">
            <p className="flex items-center justify-center gap-2 text-xs text-white/50">Concurso <Badge appearance="count" tone="accent">{latest.numero}</Badge> · {latest.dataApuracao}</p>
            <div className="flex flex-wrap justify-center gap-1.5">{latest.listaDezenas.map((d, c) => <LotteryBall key={c} number={d} pad={false} size="sm" delay={c * 30} />)}</div>
          </div>
        )}
      </header>
      <Tabs items={TABS.map((t) => ({ key: t.key, label: t.label, icon: t.icon }))} value={tab} onChange={setTab} label="Seções do Super Sete" variant="pill" idPrefix="supersete-tab" hasPanels className="lc-tabs mx-auto mb-6 max-w-3xl" />
      {loading && <p role="status" className="mb-4 flex items-center justify-center gap-2 text-sm text-violet-300"><Spinner /> Carregando dados do Super Sete…</p>}
      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-center text-sm text-rose-200">{error}</p>}
      <main id={`supersete-tab-panel-${tab}`} role="tabpanel" aria-labelledby={`supersete-tab-${tab}`} tabIndex={0}>
        {tab === 'generator' && <SuperGenerator games={games} disabled={loading || games.length === 0} />}
        {tab === 'stats' && <SuperStats games={games} />}
        {tab === 'odds' && <SuperOddsCard />}
      </main>
    </>
  );
};

export default SuperSeteApp;
