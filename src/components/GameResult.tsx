import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import LotteryBall from '../LotteryBall';
import { Callout, Card, Label, Meter, Stat, TierRow } from './ui';
import { useReveal } from './dom';
import ShareMeter from './ShareMeter';
import SaveTicketButton from '../mygames/ui/SaveTicketButton';
import CaixaScript from '../caixa/CaixaScript';
import { formatBRL } from '../format';
import type { BacktestResult, ProjectedStats } from '../utils/statistics';

interface Props { game: number[]; confidence: number; projected: ProjectedStats | null; backtest: BacktestResult | null; label: string; nextContest: number | null; fixed?: number[]; /** Parte de um lote: revelar a lista e copiar o script ficam com ela. */ inBatch?: boolean }

const copy = async (text: string, flag: (v: boolean) => void) => {
  try { await navigator.clipboard.writeText(text); flag(true); setTimeout(() => flag(false), 1800); } catch { /* sem permissão de clipboard */ }
};

const GameResult: React.FC<Props> = ({ game, confidence, projected, backtest, label, nextContest, fixed = [], inBatch = false }) => {
  const [copied, setCopied] = useState(false);
  const fixedSet = new Set(fixed);
  useReveal('palpite', inBatch ? null : game);
  return (
    <Card id="palpite" eyebrow={inBatch ? 'Análise do jogo' : 'Seu palpite'} title={label}>
      <div className="flex flex-wrap justify-center gap-2 py-2">
        {game.map((n, i) => <LotteryBall key={n} number={n} size="lg" delay={i * 45} tone={fixedSet.has(n) ? 'hot' : 'brand'} />)}
      </div>
      {fixedSet.size > 0 && <p className="mb-2 text-center text-xs text-fg-dim"><span className="font-semibold text-warn">Laranja</span>: fixa escolhida por você · <span className="font-semibold text-accent-fg">violeta</span>: sugestão do algoritmo.</p>}
      <div className="flex flex-wrap justify-center gap-2">
        <SaveTicketButton lottery="lotofacil" games={[game]} label={label} nextContest={nextContest} primary={!inBatch} />
        <Button variant="ghost" appearance="outline" onClick={() => copy(game.join(' '), setCopied)}>{copied ? '✓ Copiado' : 'Copiar dezenas'}</Button>
      </div>
      {!inBatch && <CaixaScript loteria="Lotofácil" total={25} jogos={[{ dezenas: game }]} />}
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {/* Workaround: StatTile ainda não aceita filhos (PR 214 do Sonido); o bloco imita o tile para caber a barra. */}
        <div className="lc-tile">
          <Label>Aderência ao histórico</Label>
          <p className="mt-1 mb-2 text-2xl font-bold tabular-nums text-fg">{confidence}%</p>
          <Meter value={confidence / 100} label="Aderência ao histórico" />
        </div>
        {projected && <Stat label="Acertos esperados" value={projected.averageHits.toFixed(2)} sub="média histórica do jogo" />}
        {projected && <Stat label="Prêmio médio" value={formatBRL(projected.estimatedPrize)} tone="warn" sub="por concurso (histórico)" />}
      </div>
      <ShareMeter ticket={game} />
      {backtest && (
        <div className="mt-3 border-t border-line pt-5">
          <h3 className="mb-3 text-sm font-bold text-fg">Backtest nos últimos {backtest.totalGames} concursos</h3>
          <TierRow items={([11, 12, 13, 14, 15] as const).map((k) => ({ value: backtest[k], label: `${k} pontos` }))} />
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Stat label="Custo" value={formatBRL(backtest.totalCost)} tone="loss" />
            <Stat label="Prêmios" value={formatBRL(backtest.totalPrize)} tone="gain" />
            <Stat label="Saldo" value={formatBRL(backtest.netProfit)} tone={backtest.netProfit >= 0 ? 'gain' : 'loss'} />
          </div>
          <div className="mt-3"><Callout tone="warn">Backtest descreve o passado. O sorteio é uniforme e independente: nenhum gerador altera a chance de acertar.</Callout></div>
        </div>
      )}
    </Card>
  );
};

export default GameResult;
