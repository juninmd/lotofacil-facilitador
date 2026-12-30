import React, { useState } from 'react';
import { Alert, Badge, Button, Slider, Switch } from '@juninmd/sonido';
import LotteryBall from '../LotteryBall';
import { useCrowdContext } from '../hooks/useCrowdContext';
import { buildPlan, type McPlan } from '../utils/mc/plan';
import { formatBRL, formatPct } from '../format';
import { Callout, Card, Meter, Stat, TierRow } from './ui';
import BiasCard from './BiasCard';

const MonteCarloPanel: React.FC<{ accumulated: number }> = ({ accumulated }) => {
  const { ctx, failed } = useCrowdContext(true);
  const [games, setGames] = useState(10);
  const [avoidCrowd, setAvoidCrowd] = useState(true);
  const [useBias, setUseBias] = useState(true);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<McPlan | null>(null);

  const run = () => {
    if (!ctx) return;
    setBusy(true);
    // setTimeout deixa o spinner pintar antes do cálculo (síncrono) começar.
    setTimeout(() => { setPlan(buildPlan({ games, avoidCrowd, accumulated, useBias }, ctx)); setBusy(false); }, 60);
  };

  const gain = plan ? plan.optimized.pAtLeast[11] - plan.baseline.pAtLeast[11] : 0;
  const crowdAvg = plan ? plan.crowdIndexes.reduce((a, b) => a + b, 0) / plan.crowdIndexes.length : 1;

  return (
    <div className="grid gap-6">
      <Card eyebrow="Otimizador" title="Portfólio Monte Carlo">
        <p className="mb-2 text-sm leading-relaxed text-fg-dim">
          Simula milhares de sorteios para montar jogos <strong className="text-fg">espalhados</strong> (pouca sobreposição),
          o que eleva a chance de pegar <em>pelo menos um</em> prêmio. Opcionalmente evita formatos que muita gente aposta, para
          dividir 14/15 acertos com menos gente.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Slider label="Número de jogos" min={2} max={40} value={games} onChange={setGames} format={(n) => `${n} · ${formatBRL(n * 3.5)}`} className="content-center" />
          <div className="grid content-center gap-3">
            <Switch checked={avoidCrowd} onChange={setAvoidCrowd} label="Evitar jogos populares" description="Poisson nos rateios reais" />
            <Switch checked={useBias} onChange={setUseBias} label="Usar viés persistente (VPE)" description={ctx ? `Bayes empírico sobre ${Math.round(ctx.bias.nEff).toLocaleString('pt-BR')} concursos` : 'Bayes empírico sobre o histórico'} />
          </div>
        </div>
        <Button type="button" onClick={run} loading={busy || (!ctx && !failed)} disabled={!ctx} size="lg" className="mt-3 w-full">
          {busy ? 'Simulando 126 mil sorteios…' : !ctx && !failed ? 'Carregando histórico…' : '🎲 Otimizar portfólio'}
        </Button>
        {failed && <Alert tone="danger">Falha ao carregar o histórico local.</Alert>}
      </Card>

      {plan && (
        <>
          <Card eyebrow="Resultado" title="Chance de ao menos 1 prêmio (11+ acertos)">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 flex justify-between text-sm"><span className="text-fg-dim">Portfólio otimizado</span><strong className="text-gain">{formatPct(plan.optimized.pAtLeast[11])}</strong></p>
                <Meter value={plan.optimized.pAtLeast[11]} label="Otimizado" tone="gain" />
              </div>
              <div>
                <p className="mb-1 flex justify-between text-sm"><span className="text-fg-dim">Jogos aleatórios</span><strong className="text-fg">{formatPct(plan.baseline.pAtLeast[11])}</strong></p>
                <Meter value={plan.baseline.pAtLeast[11]} label="Aleatório" tone="neutral" />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Ganho medido" value={`+${(gain * 100).toFixed(1).replace('.', ',')} pp`} tone="gain" sub={`IC95% ±${(plan.optimized.seAny11 * 200).toFixed(2)} pp`} />
              <Stat label="Custo" value={formatBRL(plan.cost)} sub={`${plan.tickets.length} jogos de 15`} />
              <Stat label="Divisão do prêmio" value={crowdAvg < 1 ? `−${Math.round((1 - crowdAvg) * 100)}%` : '≈ igual'} tone={crowdAvg < 1 ? 'gain' : 'default'} sub="co-ganhadores previstos" />
              <Stat label="Retorno esperado" value={`R$ ${plan.rea.perBet.toFixed(2).replace('.', ',')}`} tone={plan.rea.edgePct > 0 ? 'gain' : 'default'} sub={`por aposta de R$ 3,50 · ${plan.rea.edgePct >= 0 ? '+' : ''}${plan.rea.edgePct.toFixed(1).replace('.', ',')}% vs típico`} />
            </div>
            <div className="mt-3"><Callout tone={accumulated > 0 ? 'info' : 'warn'}>
              {accumulated > 0
                ? `O último concurso acumulou (${accumulated}×): o jackpot está maior, então o retorno esperado hoje é mais alto (${plan.rea.roiPct.toFixed(0)}% em vez de cerca de −60%). Ainda negativo.`
                : `Sem acúmulo: retorno esperado ≈ ${plan.rea.roiPct.toFixed(0)}%. Quando o jackpot acumula, ele sobe — mas nunca chega a positivo.`}
            </Callout></div>
            <div className="mt-4"><TierRow items={[11, 12, 13, 14, 15].map((k) => ({ value: formatPct(plan.optimized.pAtLeast[k], k >= 14 ? 3 : 1), label: `≥ ${k}` }))} /></div>
          </Card>
          <BiasCard bias={ctx!.bias} plan={plan} />
          {plan.multiBet16 && (
            <Card eyebrow="Mesmo custo" title="Espalhar 16 jogos × 1 aposta de 16 dezenas">
              <div className="grid gap-3 sm:grid-cols-2">
                <Stat label="16 jogos otimizados" value={formatPct(plan.optimized.pAtLeast[11])} tone="gain" sub={`≥14: ${formatPct(plan.optimized.pAtLeast[14], 3)}`} />
                <Stat label="Aposta múltipla de 16" value={formatPct(plan.multiBet16.pAtLeast[11])} tone="warn" sub={`≥14: ${formatPct(plan.multiBet16.pAtLeast[14], 3)}`} />
              </div>
              <div className="mt-3"><Callout>Mesmo retorno esperado. Espalhar aumenta a chance de ganhar em todas as faixas; na aposta múltipla os prêmios vêm agrupados: eventos mais raros, porém vários prêmios de uma vez.</Callout></div>
            </Card>
          )}
          <Card eyebrow="Jogos" title={`${plan.tickets.length} apostas otimizadas`}>
            <ol className="grid gap-2.5">
              {plan.tickets.map((t, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-well px-3 py-2.5">
                  <span className="w-6 text-xs font-bold text-fg-faint">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex flex-1 flex-wrap gap-1">{t.map((n) => <LotteryBall key={n} number={n} size="sm" tone={n <= 13 ? 'brand' : 'cold'} />)}</div>
                  <span className="flex items-center gap-1 text-xs text-fg-dim">
                    multidão <Badge appearance="count" tone={plan.crowdIndexes[i] < 1 ? 'success' : 'neutral'}>{plan.crowdIndexes[i].toFixed(2)}</Badge>×
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-4"><Callout tone="warn">
              Honestidade matemática: o retorno esperado por real apostado continua negativo (≈ −57% a −65%). O otimizador
              aumenta a <strong>frequência</strong> de prêmios pequenos e a fatia dos grandes — não prevê o sorteio.
            </Callout></div>
          </Card>
        </>
      )}
    </div>
  );
};

export default MonteCarloPanel;
