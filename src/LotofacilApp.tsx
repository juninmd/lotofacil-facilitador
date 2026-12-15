import { useState } from 'react';
import Header from './components/Header';
import Tabs, { panelDomId, tabDomId, type TabId } from './components/Tabs';
import GeneratorPanel from './components/GeneratorPanel';
import MonteCarloPanel from './components/MonteCarloPanel';
import StatsPanel from './components/StatsPanel';
import OddsPanel from './components/OddsPanel';
import SearchPanel from './components/SearchPanel';
import { Spinner } from './components/ui';
import { useLotofacilData } from './hooks/useLotofacilData';
import MyGamesPanel from './mygames/ui/MyGamesPanel';
import type { Checker } from './mygames/ui/TicketCard';
import { lotofacilPrize } from './mygames/check';

const VOLANTE = { n: 25, minMarks: 15, maxMarks: 20 };
const CHECKER: Checker = { draws: (c) => [c.listaDezenas], prize: lotofacilPrize, label: (n) => n };

function LotofacilApp() {
  const [tab, setTab] = useState<TabId>('generator');
  const data = useLotofacilData();

  return (
    <>
      <Header latest={data.latest} />
      <Tabs active={tab} onChange={setTab} />
      {data.loading && <p role="status" className="mb-4 flex items-center justify-center gap-2 text-sm text-violet-300"><Spinner /> Carregando o histórico da Lotofácil…</p>}
      {data.notice && <p role="status" className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-center text-sm text-amber-100">{data.notice}</p>}
      {data.error && <p role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-center text-sm text-rose-200">{data.error}</p>}
      <main id={panelDomId(tab)} role="tabpanel" aria-labelledby={tabDomId(tab)} tabIndex={0}>
        {tab === 'generator' && <GeneratorPanel games={data.games} disabled={data.loading || data.games.length === 0} />}
        {tab === 'montecarlo' && <MonteCarloPanel accumulated={data.accumulated} />}
        {tab === 'stats' && <StatsPanel latest={data.latest} frequency={data.frequency} delays={data.delays} missingInCycle={data.missingInCycle} total={data.games.length} />}
        {tab === 'odds' && <OddsPanel />}
        {tab === 'search' && <SearchPanel />}
        {tab === 'mygames' && <MyGamesPanel lottery="lotofacil" volante={VOLANTE} history={data.history} checker={CHECKER} />}
      </main>
    </>
  );
}

export default LotofacilApp;
