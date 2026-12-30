import { lazy, useState } from 'react';
import LotteryPage from './components/LotteryPage';
import { TABS, type TabId } from './components/Tabs';
import GeneratorPanel from './components/GeneratorPanel';
import LotteryBall from './LotteryBall';
import { useLotofacilData } from './hooks/useLotofacilData';
import type { Checker } from './mygames/ui/TicketCard';
import { lotofacilPrize } from './mygames/check';

// Abas secundárias só baixam quando o usuário abre cada uma.
const MonteCarloPanel = lazy(() => import('./components/MonteCarloPanel'));
const StatsPanel = lazy(() => import('./components/StatsPanel'));
const OddsPanel = lazy(() => import('./components/OddsPanel'));
const SearchPanel = lazy(() => import('./components/SearchPanel'));
const MyGamesPanel = lazy(() => import('./mygames/ui/MyGamesPanel'));
const VOLANTE = { n: 25, minMarks: 15, maxMarks: 20 };
const CHECKER: Checker = { draws: (c) => [c.listaDezenas], prize: lotofacilPrize, label: (n) => n };
const PAGE_TABS = TABS.map((t) => ({ key: t.id, label: t.label, icon: t.icon }));

function LotofacilApp() {
  const [tab, setTab] = useState<TabId>('generator');
  const data = useLotofacilData();

  return (
    <LotteryPage
      badge="Monte Carlo · Probabilidade exata"
      title="Lotofácil Facilitador"
      lead="Portfólios otimizados por simulação, jogos menos disputados e matemática transparente, sem prometer o que nenhum método consegue entregar."
      latest={data.latest}
      balls={data.latest && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {data.latest.listaDezenas.map((n, i) => <LotteryBall key={n} number={n} size="sm" delay={i * 30} />)}
        </div>
      )}
      tabs={PAGE_TABS}
      tab={tab}
      onTab={setTab}
      idPrefix="tab"
      tabsLabel="Seções"
      loading={data.loading && 'Carregando o histórico da Lotofácil…'}
      notice={data.notice}
      error={data.error}
    >
      {tab === 'generator' && <GeneratorPanel games={data.games} disabled={data.loading || data.games.length === 0} />}
      {tab === 'montecarlo' && <MonteCarloPanel accumulated={data.accumulated} />}
      {tab === 'stats' && <StatsPanel latest={data.latest} frequency={data.frequency} delays={data.delays} missingInCycle={data.missingInCycle} total={data.games.length} />}
      {tab === 'odds' && <OddsPanel />}
      {tab === 'search' && <SearchPanel history={data.history} />}
      {tab === 'mygames' && <MyGamesPanel lottery="lotofacil" volante={VOLANTE} history={data.history} checker={CHECKER} />}
    </LotteryPage>
  );
}

export default LotofacilApp;
