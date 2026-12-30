import React, { useMemo, useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../LotteryBall';
import { Callout, Card, Choice, Stat } from './ui';
import { formatBRL, formatInt } from '../format';
import { comb, probTopPrize, ticketCost } from '../utils/probability';
import {
  buildAbbreviatedWheel,
  guaranteeRange,
  MAX_POOL,
  MIN_POOL,
  verifyWheelGuarantee,
} from '../utils/abbreviatedWheel';
import type { LotofacilResult } from '../game';

const SUGGESTED_SIZE = 17;
const MAX_SHOWN = 30;

// Pool inicial: dezenas mais frequentes no histórico recente (ou 1..17 antes de carregar).
const suggestPool = (games: LotofacilResult[]): number[] => {
  if (games.length === 0) return Array.from({ length: SUGGESTED_SIZE }, (_, i) => i + 1);
  const counts = new Map<number, number>();
  for (const g of games) for (const n of g.listaDezenas) counts.set(n, (counts.get(n) ?? 0) + 1);
  return Array.from({ length: 25 }, (_, i) => i + 1)
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a - b)
    .slice(0, SUGGESTED_SIZE)
    .sort((a, b) => a - b);
};

const copyText = async (text: string, done: (v: boolean) => void) => {
  try { await navigator.clipboard.writeText(text); done(true); setTimeout(() => done(false), 1800); } catch { /* sem clipboard */ }
};

const WheelingPanel: React.FC<{ games: LotofacilResult[] }> = ({ games }) => {
  const suggested = useMemo(() => suggestPool(games), [games]);
  const [customPool, setCustomPool] = useState<number[] | null>(null);
  const [target, setTarget] = useState(14);
  const [copied, setCopied] = useState(false);
  const pool = useMemo(() => [...(customPool ?? suggested)].sort((a, b) => a - b), [customPool, suggested]);
  const range = guaranteeRange(pool.length);
  const guarantee = Math.max(range.min, Math.min(range.max, target));
  const wheel = useMemo(() => buildAbbreviatedWheel(pool, guarantee), [pool, guarantee]);
  const verified = useMemo(() => verifyWheelGuarantee(wheel, pool), [wheel, pool]);
  const fullGames = comb(pool.length, 15);
  const cost = wheel.length * ticketCost(15);
  const fullCost = fullGames * ticketCost(15);
  const reduction = fullGames > wheel.length ? Math.round((1 - wheel.length / fullGames) * 100) : 0;
  const shown = wheel.slice(0, MAX_SHOWN);

  const toggle = (n: number) => {
    setCustomPool(() => {
      if (pool.includes(n)) return pool.length > MIN_POOL ? pool.filter((x) => x !== n) : pool;
      return pool.length < MAX_POOL ? [...pool, n].sort((a, b) => a - b) : pool;
    });
  };

  return (
    <Card eyebrow="Fechamento" title="Desdobramento com garantia">
      <p className="mb-3 text-sm leading-relaxed text-fg-dim">
        Escolha um pool de {MIN_POOL} a {MAX_POOL} dezenas. Se as 15 sorteadas estiverem entre elas, o desdobramento
        garante pelo menos <strong className="text-fg">{verified} pontos</strong> em algum jogo — cobertura conferida por força bruta.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <p id="wheel-pool-label" className="mb-2 text-xs font-semibold text-fg-dim">Dezenas do pool · {pool.length} selecionadas</p>
          <div role="group" aria-labelledby="wheel-pool-label" className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
              const active = pool.includes(n);
              const locked = active ? pool.length <= MIN_POOL : pool.length >= MAX_POOL;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${active ? 'Remover' : 'Incluir'} dezena ${n}`}
                  disabled={locked}
                  onClick={() => toggle(n)}
                  className={`micro-lift rounded-lg border px-1 py-2 text-sm font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-2 disabled:cursor-not-allowed disabled:opacity-40 ${active ? 'border-brand bg-brand/25 text-fg' : 'border-line bg-well text-fg-dim hover:border-brand/60'}`}
                >
                  {String(n).padStart(2, '0')}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid content-start gap-3">
          <div>
            <p className="mb-2 text-xs font-semibold text-fg-dim">Garantia mínima se as 15 saírem do pool</p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: range.max - range.min + 1 }, (_, i) => range.min + i).map((g) => (
                <Choice key={g} pressed={guarantee === g} onPick={() => setTarget(g)} ariaLabel={`garantir ${g} pontos`} title={g} sub="pontos" />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" appearance="outline" size="sm" onClick={() => { setCustomPool(null); setTarget(14); }}>Usar sugestão do histórico</Button>
            <Button type="button" variant="ghost" appearance="outline" size="sm" onClick={() => copyText(wheel.map((t) => t.join(' ')).join('\n'), setCopied)}>{copied ? '✓ Copiado' : 'Copiar jogos'}</Button>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Jogos" value={formatInt(wheel.length)} tone="gain" sub={`de ${formatInt(fullGames)} do fechamento completo`} />
        <Stat label="Custo" value={formatBRL(cost)} sub={`completo: ${formatBRL(fullCost)}`} />
        <Stat label="Economia" value={reduction > 0 ? `${reduction}%` : '—'} tone={reduction > 0 ? 'gain' : 'default'} sub="sobre o fechamento completo" />
        <Stat label="Garantia comprovada" value={`${verified} pts`} tone="gain" sub="pior sorteio de 15 no pool" />
      </div>
      <div className="mt-3"><Callout tone="warn">
        Garantia condicional: vale se as 15 dezenas sorteadas estiverem no pool (1 em {formatInt(Math.round(1 / probTopPrize(pool.length)))}).
        Não aumenta o retorno esperado nem prevê o sorteio: apenas troca um bilhete grande por jogos de 15 mais baratos.
      </Callout></div>

      <ol className="mt-4 grid gap-2">
        {shown.map((ticket, i) => (
          <li key={ticket.join(',')} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-well px-3 py-2.5">
            <span className="w-6 text-xs font-bold text-fg-faint">{String(i + 1).padStart(2, '0')}</span>
            <div className="flex flex-1 flex-wrap gap-1">{ticket.map((n) => <LotteryBall key={n} number={n} size="sm" tone="brand" />)}</div>
          </li>
        ))}
      </ol>
      {wheel.length > MAX_SHOWN && <p className="mt-2 text-xs text-fg-dim">Mostrando {MAX_SHOWN} de {formatInt(wheel.length)} jogos. Use “Copiar jogos” para levar todos.</p>}
    </Card>
  );
};

export default WheelingPanel;
