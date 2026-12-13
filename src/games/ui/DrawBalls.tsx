import React from 'react';
import LotteryBall, { type BallSize, type BallTone } from '../../LotteryBall';
import { ballLabel, drawsOf, type GameResult, type GameSpec } from '../spec';

/** Dezenas de um concurso: uma linha por sorteio (Dupla Sena tem 2), os trevos e o mês/time, se o jogo tiver. */
const DrawBalls: React.FC<{ spec: GameSpec; game: GameResult; tone?: BallTone; size?: BallSize; center?: boolean }> = ({ spec, game, tone, size, center }) => {
  const draws = drawsOf(game);
  const extra = spec.extra && game[spec.extra.field];
  return (
    <div className={`flex flex-col gap-2 ${center ? 'items-center' : ''}`}>
      {draws.map((d, i) => (
        <div key={i} className={`flex flex-wrap items-center gap-1.5 ${center ? 'justify-center' : ''}`}>
          {draws.length > 1 && <span className="mr-1 text-xs text-white/50">{i + 1}º sorteio</span>}
          {d.map((n, j) => <LotteryBall key={n} number={ballLabel(n)} tone={tone} size={size} delay={j * 30} />)}
        </div>
      ))}
      {game.trevos?.length ? (
        <div className={`flex items-center gap-1.5 ${center ? 'justify-center' : ''}`}>
          <span className="mr-1 text-xs text-white/50">Trevos</span>
          {game.trevos.map((n) => <LotteryBall key={n} number={n} tone="hot" size={size} />)}
        </div>
      ) : null}
      {extra && <p className="text-xs text-white/70">{spec.extra!.label}: <strong className="text-white">{extra}</strong></p>}
    </div>
  );
};

export default DrawBalls;
