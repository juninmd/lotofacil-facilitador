import React, { useMemo, useState } from 'react';
import { DataTable, Slider, type Column } from '@juninmd/sonido';
import { prizeOddsTable, type PrizeOdds } from '../utils/prizeOdds';
import { compareBudgetPlans } from '../utils/budgetSimulator';
import { formatBRL, formatInt, formatPct } from '../format';
import { Callout, Card } from './ui';

const oddsColumns: Column<PrizeOdds>[] = [
  { key: 'dezenas', label: 'Dezenas', render: (o) => <strong className="text-fg">{o.dezenas}</strong> },
  { key: 'custo', label: 'Custo', render: (o) => <span className="text-fg-dim">{formatBRL(o.custo)}</span> },
  {
    key: 'pGanharAlgo',
    label: 'Ganhar algo',
    render: (o) => (
      <span className="text-gain">
        {formatPct(o.pGanharAlgo)} <span className="text-fg-dim">· 1 em {formatInt(o.umEmQuantos)}</span>
      </span>
    ),
  },
  { key: 'umEm15', label: 'Cravar 15', render: (o) => <span className="text-warn">1 em {formatInt(o.umEm15)}</span> },
];

const OddsPanel: React.FC = () => {
  const [budget, setBudget] = useState(200);
  // A tabela não depende do orçamento: o slider não deve refazer as combinações a cada passo.
  const odds = useMemo(() => prizeOddsTable(), []);
  const plans = compareBudgetPlans(budget);
  return (
    <div className="grid gap-6">
      <Card eyebrow="Probabilidade exata" title="Chance por tamanho de aposta">
        <DataTable label="Chance por tamanho de aposta" columns={oddsColumns} rows={odds} rowKey={(o) => String(o.dezenas)} />
      </Card>
      <Card eyebrow="Orçamento" title="Quanto você quer gastar?">
        <Slider label="Orçamento no mês" min={10} max={2000} step={10} value={budget} onChange={setBudget} format={formatBRL} />
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <div key={p.dezenas} className="lc-tile">
              <p className="text-sm font-semibold text-fg">{p.apostasNoMes}× aposta de {p.dezenas} dezenas</p>
              <p className="mt-1 text-2xl font-black tabular-nums text-gain">{formatPct(p.pGanharAlgoNoMes)}</p>
              <p className="text-xs text-fg-dim">chance de ganhar algum prêmio no mês</p>
              <p className="mt-2 text-xs text-loss">Perda esperada: {formatBRL(p.perdaEsperadaMes)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4"><Callout tone="warn">O retorno esperado é ~-57% em qualquer tamanho de aposta. Jogue como entretenimento, nunca como investimento.</Callout></div>
      </Card>
    </div>
  );
};

export default OddsPanel;
