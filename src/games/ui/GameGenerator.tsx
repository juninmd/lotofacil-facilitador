import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Callout, Card } from '../../components/ui';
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
  const odds = oddsFor(spec, pick?.length ?? quantity, spec.price, bonus?.length ?? bonusMarks);
  const generate = () => {
    setPick(findAlgorithm(algo).run(spec, games, quantity));
    // Mês/time não tem viés a explorar: a sugestão é sorteio uniforme.
    const options = spec.extra?.options;
    setExtra(options ? options[Math.floor(Math.random() * options.length)] : null);
    // Trevos idem: sorteio uniforme, nenhum gerador tem informação sobre eles.
    setBonus(spec.bonus ? sample(Array.from({ length: spec.bonus.n }, (_, i) => i + 1), bonusMarks, Math.random) : null);
  };
  return (
    <Card eyebrow="Gerador" title="Escolha o algoritmo">
      <fieldset className="mb-4">
        <legend className="sr-only">Algoritmo</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ALGORITHMS.map((a) => (
            <Button key={a.id} type="button" aria-pressed={algo === a.id} onClick={() => setAlgo(a.id)} size="sm" variant={algo === a.id ? 'primary' : 'ghost'} appearance={algo === a.id ? 'solid' : 'outline'} className="lc-algo">
              <strong>{a.label}</strong>
              <span>{a.hint}</span>
            </Button>
          ))}
        </div>
      </fieldset>
      {sizesOf(spec).length > 1 && <div className="border-t border-white/10 pt-4">
        <p id={`${spec.id}-qty`} className="mb-2 text-sm font-medium text-white/80">Dezenas na aposta</p>
        <div role="group" aria-labelledby={`${spec.id}-qty`} className="flex flex-wrap gap-2">
          {sizesOf(spec).map((q) => (
            <Button key={q} type="button" aria-pressed={quantity === q} onClick={() => setQuantity(q)} aria-label={`${q} dezenas, ${formatBRL(ticketCost(spec, q, spec.price, bonusMarks))}`} size="sm" variant={quantity === q ? 'primary' : 'ghost'} appearance={quantity === q ? 'solid' : 'outline'} className="lc-chip min-w-[4.5rem]">
              <strong className="text-base font-bold">{q}</strong>
              <span>{formatBRL(ticketCost(spec, q, spec.price, bonusMarks))}</span>
            </Button>
          ))}
        </div>
      </div>}
      {spec.bonus && <BonusPicker spec={spec} bonus={spec.bonus} value={bonusMarks} quantity={quantity} onChange={setBonusMarks} />}
      <Button type="button" onClick={generate} disabled={disabled} size="lg" className="mt-5 w-full">✨ Gerar palpite</Button>
      {pick && (
        <div className="animate-rise mt-6 rounded-2xl border border-violet-400/25 bg-violet-500/[0.07] p-4" role="region" aria-label="Palpite gerado">
          <div className="flex flex-wrap justify-center gap-2">{pick.map((n, i) => <LotteryBall key={n} number={ballLabel(n)} size="lg" delay={i * 45} />)}</div>
          {bonus && <div className="mt-3 flex flex-wrap items-center justify-center gap-2"><span className="text-xs text-white/60">Trevos</span>{bonus.map((n) => <LotteryBall key={n} number={n} tone="hot" size="md" />)}</div>}
          {extra && <p className="mt-3 text-center text-sm text-white/80">{spec.extra!.label}: <strong className="text-white">{extra}</strong></p>}
          <p className="mt-4 text-center text-sm text-white/70">
            {formatBRL(odds.custo)} · {odds.tiers[0].name}: 1 em {formatInt(odds.umEmTop)} · algum prêmio: 1 em {formatInt(odds.umEmAlgo)}
          </p>
          <div className="mt-3 flex justify-center"><SaveTicketButton lottery={spec.id} numbers={pick} label={`${findAlgorithm(algo).label} · ${pick.length} dezenas`} nextContest={games[0] ? games[0].numero + 1 : null} /></div>
          {spec.extra && !extra && <p className="mt-2 text-center text-xs text-white/60">Escolha também o {spec.extra.label.toLowerCase()} no volante (1 em {spec.extra.count}).</p>}
        </div>
      )}
      <div className="mt-4"><Callout>Nenhum gerador foi promovido pelo benchmark (z ≥ 2 e z ≥ 1 nas duas metades, confirmado em concursos novos). “Menos disputado” não aumenta a chance, só reduz com quantos você divide o prêmio se acertar.</Callout></div>
    </Card>
  );
};

export default GameGenerator;
