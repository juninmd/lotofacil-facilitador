import { lazy, Suspense, useState } from 'react';
import LotofacilApp from './LotofacilApp';
import LotterySwitch from './components/LotterySwitch';
import { lotteryFromHash, type LotteryId } from './lottery';
import { findGame } from './games/catalog';
import { Spinner } from './components/ui';

// Demais loterias em chunk próprio: quem só usa a Lotofácil não baixa os históricos delas.
const GameApp = lazy(() => import('./games/ui/GameApp'));
const SuperSeteApp = lazy(() => import('./supersete/ui/SuperSeteApp'));
const fallback = <p role="status" className="flex justify-center"><Spinner /></p>;

function App() {
  const [lottery, setLottery] = useState<LotteryId>(() => lotteryFromHash(window.location.hash));
  const game = findGame(lottery);
  const choose = (l: LotteryId) => { setLottery(l); window.history.replaceState(null, '', `#${l}`); };

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <LotterySwitch value={lottery} onChange={choose} />
      {game && <Suspense fallback={fallback}><GameApp key={game.id} spec={game} /></Suspense>}
      {lottery === 'supersete' && <Suspense fallback={fallback}><SuperSeteApp /></Suspense>}
      {lottery === 'lotofacil' && <LotofacilApp />}
      <footer className="mt-10 text-center text-xs text-white/40">
        <p className="mb-1 italic text-white/60">“Estatística existe pra dizer o possível, a matemática para fazer o impossível.”</p>
        Aposta é entretenimento, não investimento. O sorteio é uniforme e independente — jogue com responsabilidade. +18.
      </footer>
    </div>
  );
}

export default App;
