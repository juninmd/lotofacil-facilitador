import React, { useEffect, useState } from 'react';
import LotteryPage from '../../components/LotteryPage';
import LotteryBall from '../../LotteryBall';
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
    <LotteryPage
      badge="7 colunas de 0 a 9 · Probabilidade exata"
      title="Super Sete Facilitador"
      latest={latest ?? null}
      balls={latest && <div className="flex flex-wrap justify-center gap-1.5">{latest.listaDezenas.map((d, c) => <LotteryBall key={c} number={d} pad={false} size="sm" delay={c * 30} />)}</div>}
      tabs={TABS}
      tab={tab}
      onTab={setTab}
      idPrefix="supersete-tab"
      tabsLabel="Seções do Super Sete"
      loading={loading && 'Carregando dados do Super Sete…'}
      error={error}
    >
      {tab === 'generator' && <SuperGenerator games={games} disabled={loading || games.length === 0} />}
      {tab === 'stats' && <SuperStats games={games} />}
      {tab === 'odds' && <SuperOddsCard />}
    </LotteryPage>
  );
};

export default SuperSeteApp;
