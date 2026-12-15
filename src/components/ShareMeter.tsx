import React, { useEffect, useState } from 'react';
import { loadPopularity } from '../lotofacil/popularityModel';
import { bestSwap, shareVsAverage } from '../utils/popularity';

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
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5" role="group" aria-label="Disputa do prêmio">
      <p className="text-[11px] font-medium uppercase tracking-wider text-white/50">Disputa do prêmio se ganhar</p>
      <div className="relative mt-2 h-2.5 rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-400" aria-hidden>
        <span className="absolute -top-1 h-4.5 w-1 rounded bg-white shadow" style={{ left: `${left}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-white/45" aria-hidden><span>menos gente</span><span>mais gente</span></div>
      <p className="mt-2 text-sm text-white/85">
        <strong className="text-white">{pct(share)}</strong> de ganhadores dividindo 14 e 15 pontos, contra um jogo médio.
      </p>
      {swap && after !== null && (
        <p className="mt-1 text-xs text-white/60">Trocar a {pad(swap.out)} pela {pad(swap.in)} leva a {pct(after)}.</p>
      )}
      <p className="mt-1 text-xs text-white/45">Não muda a chance de acertar, só quanto do prêmio fica com você.</p>
    </div>
  );
};

export default ShareMeter;
