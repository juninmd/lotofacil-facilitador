import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Callout, Card } from '../../components/ui';
import { formatBRL, formatInt } from '../../format';
import { SUPER_ALGORITHMS, findSuperAlgorithm, type SuperAlgorithmId } from '../generators';
import type { SuperResult } from '../history';
import { SIZES, oddsFor, ticketCost } from '../rules';

const SuperGenerator: React.FC<{ games: SuperResult[]; disabled: boolean }> = ({ games, disabled }) => {
  const [algo, setAlgo] = useState<SuperAlgorithmId>('vpe');
  const [marks, setMarks] = useState(7);
  const [pick, setPick] = useState<number[][] | null>(null);
  const odds = oddsFor(pick ? pick.flat().length : marks);
  return (
    <Card eyebrow="Gerador" title="Escolha o algoritmo">
      <fieldset className="mb-4">
        <legend className="sr-only">Algoritmo</legend>
        <div className="grid grid-cols-2 gap-2">
          {SUPER_ALGORITHMS.map((a) => (
            <Button key={a.id} type="button" aria-pressed={algo === a.id} onClick={() => setAlgo(a.id)} size="sm" variant={algo === a.id ? 'primary' : 'ghost'} appearance={algo === a.id ? 'solid' : 'outline'} className="lc-algo">
              <strong>{a.label}</strong>
              <span>{a.hint}</span>
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="border-t border-white/10 pt-4">
        <p id="supersete-qty" className="mb-2 text-sm font-medium text-white/80">Números na aposta</p>
        <div role="group" aria-labelledby="supersete-qty" className="flex flex-wrap gap-2">
          {SIZES.map((m) => (
            <Button key={m} type="button" aria-pressed={marks === m} onClick={() => setMarks(m)} aria-label={`${m} números, ${formatBRL(ticketCost(m))}`} size="sm" variant={marks === m ? 'primary' : 'ghost'} appearance={marks === m ? 'solid' : 'outline'} className="lc-chip min-w-[4.5rem]">
              <strong className="text-base font-bold">{m}</strong>
              <span>{formatBRL(ticketCost(m))}</span>
            </Button>
          ))}
        </div>
      </div>
      <Button type="button" onClick={() => setPick(findSuperAlgorithm(algo).run(games, marks))} disabled={disabled} size="lg" className="mt-5 w-full">✨ Gerar palpite</Button>
      {pick && (
        <div className="animate-rise mt-6 rounded-2xl border border-violet-400/25 bg-violet-500/[0.07] p-4" role="region" aria-label="Palpite gerado">
          <div className="grid grid-cols-7 gap-2">
            {pick.map((digits, c) => (
              <div key={c} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] uppercase text-white/50">Col. {c + 1}</span>
                {digits.map((d, i) => <LotteryBall key={d} number={d} pad={false} size="md" delay={(c + i) * 40} />)}
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-white/70">
            {formatBRL(odds.custo)} · 7 colunas: 1 em {formatInt(odds.umEmTop)} · algum prêmio: 1 em {formatInt(odds.umEmAlgo)}
          </p>
        </div>
      )}
      <div className="mt-4"><Callout>Cada coluna é um sorteio de 1 em 10. Nenhum gerador foi promovido pelo benchmark; números a mais vão para as colunas da esquerda (o custo é o mesmo em qualquer coluna).</Callout></div>
    </Card>
  );
};

export default SuperGenerator;
