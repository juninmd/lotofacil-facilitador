import React, { useMemo, useState } from 'react';
import LotteryPage from '../../components/LotteryPage';
import DrawBalls from './DrawBalls';
import { ballLabel, drawsOf, ofGame, type GameSpec } from '../spec';
import MyGamesPanel from '../../mygames/ui/MyGamesPanel';
import type { Checker } from '../../mygames/ui/TicketCard';
import { gamePrize } from '../../mygames/gameCheck';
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
  { key: 'mygames', label: 'Meus jogos', icon: '⭐' },
] as const;
type GameTab = (typeof TABS)[number]['key'];

// Página de qualquer loteria do motor genérico; o pai remonta com `key` ao trocar de jogo.
const GameApp: React.FC<{ spec: GameSpec }> = ({ spec }) => {
  const [tab, setTab] = useState<GameTab>('generator');
  const { games, latest, loading, error } = useGameData(spec);
  // Estável entre renderizações: o MyGamesPanel não recalcula a conferência à toa.
  const checker = useMemo<Checker>(() => ({ draws: drawsOf, prize: (nums, c) => gamePrize(spec, nums, c), label: ballLabel }), [spec]);
  return (
    <LotteryPage
      badge={`${spec.k} de ${spec.n} · Probabilidade exata`}
      title={`${spec.label} Facilitador`}
      latest={latest}
      balls={latest && <DrawBalls spec={spec} game={latest} size="sm" center />}
      tabs={TABS}
      tab={tab}
      onTab={setTab}
      idPrefix={`${spec.id}-tab`}
      tabsLabel={`Seções ${ofGame(spec)}`}
      loading={loading && `Carregando dados ${ofGame(spec)}…`}
      error={error}
    >
      {tab === 'generator' && <GameGenerator spec={spec} games={games} disabled={loading || games.length === 0} />}
      {tab === 'stats' && <GameStats spec={spec} games={games} />}
      {tab === 'odds' && <GameOdds spec={spec} />}
      {tab === 'search' && <GameSearch spec={spec} games={games} />}
      {tab === 'mygames' && <MyGamesPanel lottery={spec.id} volante={spec} history={games} checker={checker} />}
    </LotteryPage>
  );
};

export default GameApp;
