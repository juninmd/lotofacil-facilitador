import { lazy, Suspense, useEffect, useState } from 'react';
import LotofacilApp from './LotofacilApp';
import LotterySwitch from './components/LotterySwitch';
import { lotteryFromHash, type LotteryId } from './lottery';
import { findGame } from './games/catalog';
import { Spinner } from './components/ui';

// Demais loterias em chunk próprio: quem só usa a Lotofácil não baixa os históricos delas.
const GameApp = lazy(() => import('./games/ui/GameApp'));
const SuperSeteApp = lazy(() => import('./supersete/ui/SuperSeteApp'));
const fallback = <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-fg-dim"><Spinner /> Carregando a loteria…</p>;

function App() {
  const [lottery, setLottery] = useState<LotteryId>(() => lotteryFromHash(window.location.hash));
  const game = findGame(lottery);
  useEffect(() => {
    const sync = () => setLottery(lotteryFromHash(window.location.hash));
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync); };
  }, []);
  const choose = (l: LotteryId) => {
    if (l === lottery) return;
    window.history.pushState(null, '', `#${l}`);
    setLottery(l);
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <LotterySwitch value={lottery} onChange={choose} />
      {game && <Suspense fallback={fallback}><GameApp key={game.id} spec={game} /></Suspense>}
      {lottery === 'supersete' && <Suspense fallback={fallback}><SuperSeteApp /></Suspense>}
      {lottery === 'lotofacil' && <LotofacilApp />}
      <footer className="mt-12 border-t border-line pt-6 text-center text-xs text-fg-faint">
        <p className="mb-1.5 text-sm italic text-fg-dim">“Estatística existe pra dizer o possível, a matemática para fazer o impossível.”</p>
        <p>Aposta é entretenimento, não investimento. O sorteio é uniforme e independente: jogue com responsabilidade. +18.</p>
      </footer>
    </div>
  );
}

export default App;
