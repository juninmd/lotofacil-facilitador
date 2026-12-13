import React from 'react';
import { DataTable, type Column } from '@juninmd/sonido';
import { Callout, Card } from '../../components/ui';
import { formatBRL, formatInt, formatPct } from '../../format';
import { oddsTable, type Odds } from '../rules';
import type { GameSpec } from '../spec';

const columnsFor = (s: GameSpec): Column<Odds>[] => [
  { key: 'dezenas', label: 'Dezenas', render: (o) => <strong className="text-white">{o.dezenas}</strong> },
  { key: 'custo', label: 'Custo', render: (o) => <span className="text-white/75">{formatBRL(o.custo)}</span> },
  { key: 'pGanharAlgo', label: `Ganhar algo (${s.minPrizeHits}+)`, render: (o) => <span className="text-emerald-300">{formatPct(o.pGanharAlgo, 2)} <span className="text-white/40">· 1 em {formatInt(o.umEmAlgo)}</span></span> },
  { key: 'umEmTop', label: s.tiers[s.k].replace(/^./, (c) => c.toUpperCase()), render: (o) => <span className="text-amber-300">1 em {formatInt(o.umEmTop)}</span> },
];

const GameOdds: React.FC<{ spec: GameSpec }> = ({ spec }) => (
  <Card eyebrow="Probabilidade exata" title="Chance por tamanho de aposta">
    <DataTable label={`Chance da ${spec.label} por tamanho de aposta`} columns={columnsFor(spec)} rows={oddsTable(spec)} rowKey={(o) => String(o.dezenas)} />
    <div className="mt-4"><Callout tone="warn">O custo cresce como C(m,{spec.k}) e a chance da {spec.tiers[spec.k]} cresce na mesma proporção: marcar mais dezenas não melhora o preço por chance. Jogue como entretenimento, nunca como investimento.</Callout></div>
  </Card>
);

export default GameOdds;
