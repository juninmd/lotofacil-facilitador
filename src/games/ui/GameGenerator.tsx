import React, { useState } from 'react';
import { Alert, Button } from '@juninmd/sonido';
import { Callout, Card, Choice } from '../../components/ui';
import { formatBRL } from '../../format';
import { ALGORITHMS, findAlgorithm, sample, type AlgorithmId } from '../generators';
import { ticketCost } from '../rules';
import { sizesOf, type GameResult, type GameSpec } from '../spec';
import BonusPicker from './BonusPicker';
import BatchPicker from '../../components/BatchPicker';
import { generateBatch } from '../../utils/batch';
import { SHARE_WEIGHT } from '../../utils/spread';
import { prizeRuleOf } from '../batchChance';
import { shareModelOf, shareScore } from '../sharePopularity';
import GameTickets, { type Pick } from './GameTickets';

const GameGenerator: React.FC<{ spec: GameSpec; games: GameResult[]; disabled: boolean }> = ({ spec, games, disabled }) => {
  const [algo, setAlgo] = useState<AlgorithmId>(spec.shareTier ? 'contrarian' : 'vpe');
  const [quantity, setQuantity] = useState(spec.minMarks);
  const [bonusMarks, setBonusMarks] = useState(spec.bonus?.minMarks ?? 0);
  const [count, setCount] = useState(1);
  const [spread, setSpread] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ picks: Pick[]; label: string } | null>(null);
  const generate = async () => {
    setBusy(true); setError(null);
    try {
      const model = shareModelOf(spec, games);
      const batch = await generateBatch({
        count, quantity, n: spec.n, run: (q) => findAlgorithm(algo).run(spec, games, q),
        spread: spread ? { rule: prizeRuleOf(spec), cost: model ? (t) => SHARE_WEIGHT * shareScore(model, t) : undefined } : undefined,
      });
      // Mês/time e trevos não têm viés a explorar: a sugestão é sorteio uniforme, um por jogo.
      const options = spec.extra?.options;
      const trevos = Array.from({ length: spec.bonus?.n ?? 0 }, (_, i) => i + 1);
      setResult({
        label: `${findAlgorithm(algo).label} · ${quantity} dezenas`,
        picks: batch.map((numbers) => ({
          numbers,
          extra: options ? options[Math.floor(Math.random() * options.length)] : null,
          bonus: spec.bonus ? sample(trevos, bonusMarks, Math.random) : null,
        })),
      });
    } catch (e) {
      console.error(e);
      setError('Erro ao gerar jogo.');
    } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-6">
      <Card eyebrow="Gerador" title="Escolha o algoritmo">
        <fieldset className="mb-4">
          <legend className="sr-only">Algoritmo</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ALGORITHMS.map((a) => (
              <Choice key={a.id} kind="algo" pressed={algo === a.id} onPick={() => setAlgo(a.id)} title={a.label} sub={a.hint} />
            ))}
          </div>
        </fieldset>
        {sizesOf(spec).length > 1 && <div className="mt-2 border-t border-line pt-4">
          <p id={`${spec.id}-qty`} className="mb-2 text-sm font-medium text-fg">Dezenas na aposta</p>
          <div role="group" aria-labelledby={`${spec.id}-qty`} className="flex flex-wrap gap-2">
            {sizesOf(spec).map((q) => (
              <Choice key={q} pressed={quantity === q} onPick={() => setQuantity(q)} ariaLabel={`${q} dezenas, ${formatBRL(ticketCost(spec, q, spec.price, bonusMarks))}`} title={q} sub={formatBRL(ticketCost(spec, q, spec.price, bonusMarks))} />
            ))}
          </div>
        </div>}
        {spec.bonus && <BonusPicker spec={spec} bonus={spec.bonus} value={bonusMarks} quantity={quantity} onChange={setBonusMarks} />}
        <BatchPicker id={spec.id} value={count} unitCost={ticketCost(spec, quantity, spec.price, bonusMarks)} onChange={setCount} spread={spread} onSpread={setSpread} />
        <Button type="button" onClick={generate} loading={busy} disabled={disabled} size="lg" className="mt-3 w-full">{busy ? 'Gerando…' : count > 1 ? `✨ Gerar ${count} jogos` : '✨ Gerar palpite'}</Button>
        {error && <Alert tone="danger">{error}</Alert>}
        <Callout>Nenhum gerador foi promovido pelo benchmark (z ≥ 2 e z ≥ 1 nas duas metades, confirmado em concursos novos). “Menos disputado” não aumenta a chance, só reduz com quantos você divide o prêmio se acertar.{spec.shareTier && ' Nesta loteria ele aprende nos rateios: as senas com dezenas pouco marcadas saíram para cerca de 40% menos ganhadores que o normal.'}</Callout>
      </Card>
      {result && <GameTickets spec={spec} {...result} nextContest={games[0] ? games[0].numero + 1 : null} />}
    </div>
  );
};

export default GameGenerator;
