import React, { useEffect, useState } from 'react';
import { loadMapModel, loadPopularity } from '../lotofacil/popularityModel';
import { bestSwap, shareVsAverage } from '../utils/popularity';
import { bestSwapMap, mapVsAverage } from '../utils/displacementMap';
import type { RidgeModel } from '../utils/popularityFeatures';
import { consecutivePairs } from '../utils/sharePopularity';
import { Label } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');
const pct = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x * 100))}%`;

const pairsHint = (pairs: number): string =>
  pairs <= 6 ? 'Jogo espalhado: tende a dividir bem mais que o médio.'
    : pairs <= 8 ? 'Faixa intermediária (referência: 8 pares).'
      : 'Muitos pares consecutivos: tende a dividir menos que o médio.';

/** Quanto o prêmio de 14/15 pontos seria dividido, contra um jogo médio (dezenas + desenho no volante com 15). */
const ShareMeter: React.FC<{ ticket: number[] }> = ({ ticket }) => {
  const is15 = ticket.length === 15;
  const [mapModel, setMapModel] = useState<RidgeModel | null>(null);
  const [beta, setBeta] = useState<number[] | null>(null);
  useEffect(() => {
    let alive = true;
    if (is15) {
      loadMapModel().then((m) => { if (alive) setMapModel(m); }).catch(() => undefined);
    } else if (ticket.length > 15) {
      loadPopularity().then((b) => { if (alive) setBeta(b); }).catch(() => undefined);
    }
    return () => { alive = false; };
  }, [is15, ticket.length]);
  if (is15 ? !mapModel : ticket.length <= 15 || !beta) return null;
  const share = is15 ? mapVsAverage(mapModel!, ticket) : shareVsAverage(beta!, ticket);
  const swap = is15 ? bestSwapMap(mapModel!, ticket) : bestSwap(beta!, ticket);
  const afterTicket = swap ? ticket.filter((n) => n !== swap.out).concat(swap.in) : null;
  const after = afterTicket ? (is15 ? mapVsAverage(mapModel!, afterTicket) : shareVsAverage(beta!, afterTicket)) : null;
  const pairs = is15 ? consecutivePairs(ticket) : 0;
  // Escala em log: 90% dos jogos ficam entre −21% e +66%; só os extremos saturam nas pontas.
  const left = Math.min(98, Math.max(2, 50 + Math.log1p(share) * 95));
  return (
    <div className="lc-tile mt-3" role="group" aria-label="Disputa do prêmio">
      <Label>Disputa do prêmio se ganhar</Label>
      <div className="relative mt-3 h-2.5 rounded-full bg-gradient-to-r from-gain via-warn to-loss" aria-hidden>
        <span className="absolute -top-1 h-4.5 w-1.5 -translate-x-1/2 rounded-full bg-fg shadow ring-2 ring-ink" style={{ left: `${left}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-fg-faint" aria-hidden><span>menos gente</span><span>mais gente</span></div>
      <p className="mt-3 text-sm text-fg-dim">
        <strong className="text-fg">{pct(share)}</strong> de ganhadores dividindo 14 e 15 pontos, contra um jogo médio.
      </p>
      {is15 && (
        <p className="mt-1 text-xs text-fg-dim">
          Seu jogo tem <strong className="text-fg">{pairs} {pairs === 1 ? 'par consecutivo' : 'pares consecutivos'}</strong>. {pairsHint(pairs)}
        </p>
      )}
      {swap && after !== null && (
        <p className="mt-1 text-xs text-fg-dim">Trocar a {pad(swap.out)} pela {pad(swap.in)} leva a {pct(after)}.</p>
      )}
      <p className="mt-1 text-xs text-fg-faint">Não muda a chance de acertar, só quanto do prêmio fica com você.</p>
    </div>
  );
};

export default ShareMeter;
