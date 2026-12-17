import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../../LotteryBall';
import { Callout, Card, Choice } from '../../components/ui';
import { useReveal } from '../../components/dom';
import { formatBRL, formatInt } from '../../format';
import { SUPER_ALGORITHMS, findSuperAlgorithm, type SuperAlgorithmId } from '../generators';
import type { SuperResult } from '../history';
import { SIZES, oddsFor, ticketCost } from '../rules';

const SuperGenerator: React.FC<{ games: SuperResult[]; disabled: boolean }> = ({ games, disabled }) => {
  const [algo, setAlgo] = useState<SuperAlgorithmId>('vpe');
  const [marks, setMarks] = useState(7);
  const [pick, setPick] = useState<number[][] | null>(null);
  const odds = oddsFor(pick ? pick.flat().length : marks);
  useReveal('supersete-palpite', pick);
  return (
    <div className="grid gap-6">
      <Card eyebrow="Gerador" title="Escolha o algoritmo">
        <fieldset className="mb-4">
          <legend className="sr-only">Algoritmo</legend>
          <div className="grid grid-cols-2 gap-2">
            {SUPER_ALGORITHMS.map((a) => (
              <Choice key={a.id} kind="algo" pressed={algo === a.id} onPick={() => setAlgo(a.id)} title={a.label} sub={a.hint} />
            ))}
          </div>
        </fieldset>
        <div className="mt-2 border-t border-line pt-4">
          <p id="supersete-qty" className="mb-2 text-sm font-medium text-fg">Números na aposta</p>
          <div role="group" aria-labelledby="supersete-qty" className="flex flex-wrap gap-2">
            {SIZES.map((m) => (
              <Choice key={m} pressed={marks === m} onPick={() => setMarks(m)} ariaLabel={`${m} números, ${formatBRL(ticketCost(m))}`} title={m} sub={formatBRL(ticketCost(m))} />
            ))}
          </div>
        </div>
        <Button type="button" onClick={() => setPick(findSuperAlgorithm(algo).run(games, marks))} disabled={disabled} size="lg" className="mt-3 w-full">✨ Gerar palpite</Button>
        <Callout>Cada coluna é um sorteio de 1 em 10. Nenhum gerador foi promovido pelo benchmark; números a mais vão para as colunas da esquerda (o custo é o mesmo em qualquer coluna).</Callout>
      </Card>
      {pick && (
        <Card id="supersete-palpite" eyebrow="Seu palpite" title={`${pick.flat().length} números em 7 colunas`}>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {pick.map((digits, c) => (
              <div key={c} className="flex flex-col items-center gap-1.5">
                <span className="text-xs text-fg-dim">Col. {c + 1}</span>
                {digits.map((d, i) => <LotteryBall key={d} number={d} pad={false} size="md" delay={(c + i) * 40} />)}
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-fg-dim">
            {formatBRL(odds.custo)} · 7 colunas: 1 em {formatInt(odds.umEmTop)} · algum prêmio: 1 em {formatInt(odds.umEmAlgo)}
          </p>
        </Card>
      )}
    </div>
  );
};

export default SuperGenerator;
