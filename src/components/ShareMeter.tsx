import React, { useEffect, useState } from 'react';
import { loadPopularity } from '../lotofacil/popularityModel';
import { bestSwap, shareVsAverage } from '../utils/popularity';
import { Label } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');
const pct = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x * 100))}%`;

/** Quanto o prêmio de 14/15 pontos seria dividido, contra um jogo médio (modelo de popularidade, PR #105). */
const ShareMeter: React.FC<{ ticket: number[] }> = ({ ticket }) => {
  const [beta, setBeta] = useState<number[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadPopularity().then((b) => { if (alive) setBeta(b); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  if (!beta || ticket.length < 15) return null;
  const share = shareVsAverage(beta, ticket);
  const swap = bestSwap(beta, ticket);
  const after = swap ? shareVsAverage(beta, ticket.filter((n) => n !== swap.out).concat(swap.in)) : null;
  // Escala visual: ±20% cobre quase todos os jogos; o ponteiro satura nas pontas.
  const left = Math.min(98, Math.max(2, 50 + share * 250));
  return (
    <div className="lc-tile" role="group" aria-label="Disputa do prêmio">
      <Label>Disputa do prêmio se ganhar</Label>
      <div className="relative mt-3 h-2.5 rounded-full bg-gradient-to-r from-gain via-warn to-loss" aria-hidden>
        <span className="absolute -top-1 h-4.5 w-1.5 -translate-x-1/2 rounded-full bg-fg shadow ring-2 ring-ink" style={{ left: `${left}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-fg-faint" aria-hidden><span>menos gente</span><span>mais gente</span></div>
      <p className="mt-3 text-sm text-fg-dim">
        <strong className="text-fg">{pct(share)}</strong> de ganhadores dividindo 14 e 15 pontos, contra um jogo médio.
      </p>
      {swap && after !== null && (
        <p className="mt-1 text-xs text-fg-dim">Trocar a {pad(swap.out)} pela {pad(swap.in)} leva a {pct(after)}.</p>
      )}
      <p className="mt-1 text-xs text-fg-faint">Não muda a chance de acertar, só quanto do prêmio fica com você.</p>
    </div>
  );
};

export default ShareMeter;
