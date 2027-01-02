import React, { useMemo, useState } from 'react';
import type { LotofacilResult } from '../game';
import CaixaScript from '../caixa/CaixaScript';
import SaveTicketButton from '../mygames/ui/SaveTicketButton';
import { formatBRL } from '../format';
import { ticketCost } from '../utils/probability';
import { lotofacilBatchChance } from '../utils/lotofacilRule';
import { backtestGame, calculateConfidence, calculateProjectedStats } from '../utils/statistics';
import { Callout, Card } from './ui';
import { useReveal } from './dom';
import GameResult from './GameResult';
import TicketRows from './TicketRows';

/** Resultado do gerador da Lotofácil: a lista do lote (se houver) e a análise do jogo escolhido. */
const BatchResult: React.FC<{ batch: number[][]; requested: number; games: LotofacilResult[]; fixed: number[]; label: string }> = ({ batch, requested, games, fixed, label }) => {
  const [selected, setSelected] = useState(0);
  const many = batch.length > 1;
  const game = batch[selected];
  const analysis = useMemo(() => ({
    confidence: calculateConfidence(game, games),
    projected: calculateProjectedStats(game, games),
    backtest: backtestGame(game, games, game.length),
  }), [game, games]);
  const chance = useMemo(() => (many ? lotofacilBatchChance(batch) : 0), [batch, many]);
  const nextContest = games[0] ? games[0].numero + 1 : null;
  useReveal('lotofacil-lote', many ? batch : null);
  return (
    <>
      {many && (
        <Card id="lotofacil-lote" eyebrow={`Seus ${batch.length} jogos`} title={label}>
          <TicketRows rows={batch.map((numbers) => ({ numbers, hot: fixed }))} selected={selected} onSelect={setSelected} />
          <p className="text-center text-sm text-fg-dim">{formatBRL(batch.length * ticketCost(game.length))} no total · chance de sair ao menos um prêmio: <strong className="text-fg">≈ {Math.round(chance * 100)}%</strong></p>
          <div className="flex justify-center"><SaveTicketButton lottery="lotofacil" games={batch} label={label} nextContest={nextContest} primary /></div>
          <CaixaScript loteria="Lotofácil" total={25} jogos={batch.map((dezenas) => ({ dezenas }))} />
        </Card>
      )}
      {batch.length < requested && <Callout tone="warn">Com essas dezenas fixas só saíram {batch.length} jogos diferentes. Tire uma fixa para gerar mais.</Callout>}
      <GameResult game={game} {...analysis} fixed={fixed} inBatch={many} label={many ? `Jogo ${selected + 1} de ${batch.length}` : label} nextContest={nextContest} />
    </>
  );
};

export default BatchResult;
