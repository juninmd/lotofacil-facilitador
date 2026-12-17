import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Callout, Card, Choice } from '../../components/ui';
import { useReveal } from '../../components/dom';
import { formatBRL, formatInt } from '../../format';
import { ALGORITHMS, findAlgorithm, sample, type AlgorithmId } from '../generators';
import { oddsFor, ticketCost } from '../rules';
import { ballLabel, sizesOf, type GameResult, type GameSpec } from '../spec';
import BonusPicker from './BonusPicker';
import SaveTicketButton from '../../mygames/ui/SaveTicketButton';

const GameGenerator: React.FC<{ spec: GameSpec; games: GameResult[]; disabled: boolean }> = ({ spec, games, disabled }) => {
  const [algo, setAlgo] = useState<AlgorithmId>('vpe');
  const [quantity, setQuantity] = useState(spec.minMarks);
  const [extra, setExtra] = useState<string | null>(null);
  const [bonusMarks, setBonusMarks] = useState(spec.bonus?.minMarks ?? 0);
  const [bonus, setBonus] = useState<number[] | null>(null);
  const [pick, setPick] = useState<number[] | null>(null);
  const [pickLabel, setPickLabel] = useState('');
  useReveal(`${spec.id}-palpite`, pick);
  const odds = oddsFor(spec, pick?.length ?? quantity, spec.price, bonus?.length ?? bonusMarks);
  const generate = () => {
    const numbers = findAlgorithm(algo).run(spec, games, quantity);
    setPick(numbers);
    setPickLabel(`${findAlgorithm(algo).label} · ${numbers.length} dezenas`);
    // Mês/time não tem viés a explorar: a sugestão é sorteio uniforme.
    const options = spec.extra?.options;
    setExtra(options ? options[Math.floor(Math.random() * options.length)] : null);
    // Trevos idem: sorteio uniforme, nenhum gerador tem informação sobre eles.
    setBonus(spec.bonus ? sample(Array.from({ length: spec.bonus.n }, (_, i) => i + 1), bonusMarks, Math.random) : null);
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
        <Button type="button" onClick={generate} disabled={disabled} size="lg" className="mt-3 w-full">✨ Gerar palpite</Button>
        <Callout>Nenhum gerador foi promovido pelo benchmark (z ≥ 2 e z ≥ 1 nas duas metades, confirmado em concursos novos). “Menos disputado” não aumenta a chance, só reduz com quantos você divide o prêmio se acertar.</Callout>
      </Card>
      {pick && (
        <Card id={`${spec.id}-palpite`} eyebrow="Seu palpite" title={pickLabel}>
          <div className="flex flex-wrap justify-center gap-2 py-2">{pick.map((n, i) => <LotteryBall key={n} number={ballLabel(n)} size="lg" delay={i * 45} />)}</div>
          {bonus && <div className="mt-3 flex flex-wrap items-center justify-center gap-2"><span className="text-xs text-fg-dim">Trevos</span>{bonus.map((n) => <LotteryBall key={n} number={n} tone="hot" size="md" />)}</div>}
          {extra && <p className="mt-3 text-center text-sm text-fg">{spec.extra!.label}: <strong className="text-fg">{extra}</strong></p>}
          <p className="text-center text-sm text-fg-dim">
            {formatBRL(odds.custo)} · {odds.tiers[0].name}: 1 em {formatInt(odds.umEmTop)} · algum prêmio: 1 em {formatInt(odds.umEmAlgo)}
          </p>
          {spec.extra && !extra && <p className="text-center text-xs text-fg-dim">Escolha também o {spec.extra.label.toLowerCase()} no volante (1 em {spec.extra.count}).</p>}
          <div className="flex justify-center"><SaveTicketButton lottery={spec.id} numbers={pick} label={pickLabel} nextContest={games[0] ? games[0].numero + 1 : null} primary /></div>
        </Card>
      )}
    </div>
  );
};

export default GameGenerator;
