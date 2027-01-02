import React, { useState } from 'react';
import { Alert, Button } from '@juninmd/sonido';
import { ALGORITHMS, DEFAULT_ALGORITHM, GROUPS, findAlgorithm, type Algorithm, type AlgorithmId } from '../algorithms';
import type { LotofacilResult } from '../game';
import { ticketCost } from '../utils/probability';
import { formatBRL } from '../format';
import { generateBatch } from '../utils/batch';
import { mapScore } from '../utils/displacementMap';
import { SHARE_WEIGHT } from '../utils/spread';
import { LOTOFACIL_RULE } from '../utils/lotofacilRule';
import { loadMapModel } from '../lotofacil/popularityModel';
import { Card, Choice } from './ui';
import BatchPicker from './BatchPicker';
import BatchResult from './BatchResult';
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
  const [count, setCount] = useState(1);
  const [spread, setSpread] = useState(true);
  const [fixed, setFixed] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ algo: AlgorithmId; batch: number[][]; requested: number; fixed: number[] } | null>(null);
  const maxFixed = Math.max(0, quantity - 1);

  const chooseQuantity = (q: number) => {
    setQuantity(q);
    setFixed((cur) => (cur.length > q - 1 ? cur.slice(0, q - 1) : cur));
  };
  const toggleFixed = (n: number) => {
    setFixed((cur) => {
      if (cur.includes(n)) return cur.filter((x) => x !== n);
      if (cur.length >= maxFixed) return cur;
      return [...cur, n].sort((a, b) => a - b);
    });
  };

  const generate = async () => {
    setBusy(true); setError(null);
    try {
      const pickedFixed = fixed.slice(0, maxFixed);
      const run = async (q: number) => {
        // Os geradores pesados são síncronos: respira entre um jogo e outro para a tela não travar.
        await new Promise((ok) => setTimeout(ok));
        return findAlgorithm(algo).run(games, q);
      };
      // O modelo de disputa só existe para apostas de 15 dezenas.
      const map = spread && count > 1 && quantity === 15 ? await loadMapModel() : null;
      const batch = await generateBatch({
        count, quantity, n: 25, fixed: pickedFixed, run,
        spread: spread ? { rule: LOTOFACIL_RULE, cost: map ? (t) => SHARE_WEIGHT * mapScore(map, t) : undefined } : undefined,
      });
      setResult({ algo, batch, requested: count, fixed: pickedFixed });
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
              <Choice key={q} pressed={quantity === q} onPick={() => chooseQuantity(q)} ariaLabel={`${q} dezenas, ${formatBRL(ticketCost(q))}`} title={q} sub={formatBRL(ticketCost(q))} />
            ))}
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p id="fixed-label" className="text-sm font-medium text-fg">Dezenas fixas <span className="text-xs font-normal text-fg-dim">(opcional · até {maxFixed})</span></p>
              <Button type="button" variant="ghost" appearance="outline" size="sm" onClick={() => setFixed([])} disabled={fixed.length === 0}>Limpar fixas</Button>
            </div>
            <div role="group" aria-labelledby="fixed-label" className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
                const active = fixed.includes(n);
                const locked = !active && fixed.length >= maxFixed;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${active ? 'Remover' : 'Fixar'} dezena ${n}`}
                    disabled={locked}
                    onClick={() => toggleFixed(n)}
                    className={`micro-lift rounded-lg border px-1 py-1.5 text-sm font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-2 disabled:cursor-not-allowed disabled:opacity-40 ${active ? 'border-warn bg-warn/20 text-fg' : 'border-line bg-well text-fg-dim hover:border-brand/60'}`}
                  >
                    {String(n).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-fg-dim">As fixas entram no palpite; o algoritmo completa o restante.</p>
          </div>
        </div>
        <BatchPicker id="lotofacil" value={count} unitCost={ticketCost(quantity)} onChange={setCount} spread={spread} onSpread={setSpread} />
        <Button type="button" onClick={generate} loading={busy} disabled={disabled} size="lg" className="mt-3 w-full">
          {busy ? 'Gerando…' : count > 1 ? `✨ Gerar ${count} jogos` : '✨ Gerar palpite'}
        </Button>
        {error && <Alert tone="danger">{error}</Alert>}
      </Card>
      {result && <BatchResult key={result.batch.join('|')} batch={result.batch} requested={result.requested} games={games} fixed={result.fixed} label={`${findAlgorithm(result.algo).label} · ${result.batch[0].length} dezenas${result.fixed.length ? ` · ${result.fixed.length} fixa${result.fixed.length > 1 ? 's' : ''}` : ''}`} />}
      <WheelingPanel games={games} />
      <SimulationPanel games={games} disabled={disabled} />
    </div>
  );
};

export default GeneratorPanel;
