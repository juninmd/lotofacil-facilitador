import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Callout, Card } from '../../components/ui';
import { formatBRL, formatInt } from '../../format';
import { MEGA_ALGORITHMS, findMegaAlgorithm, type MegaAlgorithmId } from '../generators';
import { megaOdds, SIZES, ticketCost } from '../rules';
import type { MegaResult } from '../history';

const MegaGenerator: React.FC<{ games: MegaResult[]; disabled: boolean }> = ({ games, disabled }) => {
  const [algo, setAlgo] = useState<MegaAlgorithmId>('vpe');
  const [quantity, setQuantity] = useState(6);
  const [pick, setPick] = useState<number[] | null>(null);
  const odds = megaOdds(pick?.length ?? quantity);
  return (
    <Card eyebrow="Gerador" title="Escolha o algoritmo">
      <fieldset className="mb-4">
        <legend className="sr-only">Algoritmo</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MEGA_ALGORITHMS.map((a) => (
            <Button key={a.id} type="button" aria-pressed={algo === a.id} onClick={() => setAlgo(a.id)} size="sm" variant={algo === a.id ? 'primary' : 'ghost'} appearance={algo === a.id ? 'solid' : 'outline'} className="lc-algo">
              <strong>{a.label}</strong>
              <span>{a.hint}</span>
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="border-t border-white/10 pt-4">
        <p id="mega-qty" className="mb-2 text-sm font-medium text-white/80">Dezenas na aposta</p>
        <div role="group" aria-labelledby="mega-qty" className="flex flex-wrap gap-2">
          {SIZES.map((q) => (
            <Button key={q} type="button" aria-pressed={quantity === q} onClick={() => setQuantity(q)} aria-label={`${q} dezenas, ${formatBRL(ticketCost(q))}`} size="sm" variant={quantity === q ? 'primary' : 'ghost'} appearance={quantity === q ? 'solid' : 'outline'} className="lc-chip min-w-[4.5rem]">
              <strong className="text-base font-bold">{q}</strong>
              <span>{formatBRL(ticketCost(q))}</span>
            </Button>
          ))}
        </div>
      </div>
      <Button type="button" onClick={() => setPick(findMegaAlgorithm(algo).run(games, quantity))} disabled={disabled} size="lg" className="mt-5 w-full">✨ Gerar palpite</Button>
      {pick && (
        <div className="animate-rise mt-6 rounded-2xl border border-violet-400/25 bg-violet-500/[0.07] p-4" role="region" aria-label="Palpite gerado">
          <div className="flex flex-wrap justify-center gap-2">{pick.map((n, i) => <LotteryBall key={n} number={n} size="lg" delay={i * 45} />)}</div>
          <p className="mt-4 text-center text-sm text-white/70">
            {formatBRL(odds.custo)} · sena: 1 em {formatInt(odds.umEmSena)} · algum prêmio: 1 em {formatInt(odds.umEmAlgo)}
          </p>
        </div>
      )}
      <div className="mt-4"><Callout>Nenhum gerador passou no benchmark (z ≥ 2 e z ≥ 1 nas duas metades). “Menos disputado” não aumenta a chance, só reduz com quantos você divide o prêmio se acertar.</Callout></div>
    </Card>
  );
};

export default MegaGenerator;
