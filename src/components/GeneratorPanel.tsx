import React, { useState } from 'react';
import { Alert, Button } from '@juninmd/sonido';
import { ALGORITHMS, DEFAULT_ALGORITHM, GROUPS, findAlgorithm, type Algorithm, type AlgorithmId } from '../algorithms';
import type { LotofacilResult } from '../game';
import { backtestGame, calculateConfidence, calculateProjectedStats, type BacktestResult, type ProjectedStats } from '../utils/statistics';
import { ticketCost } from '../utils/probability';
import { formatBRL } from '../format';
import { Card, Choice } from './ui';
import GameResult from './GameResult';
import SimulationPanel from './SimulationPanel';
import WheelingPanel from './WheelingPanel';

const SIZES = [15, 16, 17, 18, 19, 20];
const RECOMMENDED = ALGORITHMS.filter((a) => a.recommended);
const OTHERS = ALGORITHMS.filter((a) => !a.recommended);

const AlgoGroup: React.FC<{ legend: string; list: Algorithm[]; algo: AlgorithmId; onPick: (id: AlgorithmId) => void }> = ({ legend, list, algo, onPick }) => (
  <fieldset className="mb-4 last:mb-0">
    <legend className="mb-2 text-xs font-semibold text-fg-dim">{legend}</legend>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {list.map((a) => (
        <Choice key={a.id} kind="algo" pressed={algo === a.id} onPick={() => onPick(a.id)} title={a.label} sub={a.hint} />
      ))}
    </div>
  </fieldset>
);

const GeneratorPanel: React.FC<{ games: LotofacilResult[]; disabled: boolean }> = ({ games, disabled }) => {
  const [algo, setAlgo] = useState<AlgorithmId>(DEFAULT_ALGORITHM);
  const [quantity, setQuantity] = useState(15);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ algo: AlgorithmId; game: number[]; confidence: number; projected: ProjectedStats; backtest: BacktestResult } | null>(null);

  const generate = async () => {
    setBusy(true); setError(null);
    try {
      const game = await findAlgorithm(algo).run(games, quantity);
      setResult({
        algo,
        game,
        confidence: calculateConfidence(game, games),
        projected: calculateProjectedStats(game, games),
        backtest: backtestGame(game, games, quantity),
      });
    } catch (e) {
      console.error(e);
      setError('Erro ao gerar jogo.');
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6">
      <Card eyebrow="Gerador" title="Escolha o algoritmo">
        <AlgoGroup legend="Recomendados · passaram fora da amostra" list={RECOMMENDED} algo={algo} onPick={setAlgo} />
        <details className="mt-3">
          <summary className="cursor-pointer rounded-lg py-3 text-sm font-semibold text-accent-fg focus-visible:outline-2 focus-visible:outline-brand-2">Explorar outros {OTHERS.length} algoritmos</summary>
          {GROUPS.map((g) => <AlgoGroup key={g} legend={g} list={OTHERS.filter((a) => a.group === g)} algo={algo} onPick={setAlgo} />)}
        </details>
        <div className="mt-2 border-t border-line pt-4">
          <p id="qty" className="mb-2 text-sm font-medium text-fg">Dezenas na aposta</p>
          <div role="group" aria-labelledby="qty" className="flex flex-wrap gap-2">
            {SIZES.map((q) => (
              <Choice key={q} pressed={quantity === q} onPick={() => setQuantity(q)} ariaLabel={`${q} dezenas, ${formatBRL(ticketCost(q))}`} title={q} sub={formatBRL(ticketCost(q))} />
            ))}
          </div>
        </div>
        <Button type="button" onClick={generate} loading={busy} disabled={disabled} size="lg" className="mt-3 w-full">
          {busy ? 'Gerando…' : '✨ Gerar palpite'}
        </Button>
        {error && <Alert tone="danger">{error}</Alert>}
      </Card>
      {result && <GameResult {...result} label={`${findAlgorithm(result.algo).label} · ${result.game.length} dezenas`} nextContest={games[0] ? games[0].numero + 1 : null} />}
      <WheelingPanel games={games} />
      <SimulationPanel games={games} disabled={disabled} />
    </div>
  );
};

export default GeneratorPanel;
