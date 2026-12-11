import React from 'react';
import { DataTable, type Column } from '@juninmd/sonido';
import { Callout, Card } from '../../components/ui';
import { formatBRL, formatInt, formatPct } from '../../format';
import { megaOddsTable, type MegaOdds as Odds } from '../rules';

const columns: Column<Odds>[] = [
  { key: 'dezenas', label: 'Dezenas', render: (o) => <strong className="text-white">{o.dezenas}</strong> },
  { key: 'custo', label: 'Custo', render: (o) => <span className="text-white/75">{formatBRL(o.custo)}</span> },
  { key: 'pGanharAlgo', label: 'Ganhar algo (4+)', render: (o) => <span className="text-emerald-300">{formatPct(o.pGanharAlgo, 2)} <span className="text-white/40">· 1 em {formatInt(o.umEmAlgo)}</span></span> },
  { key: 'umEmSena', label: 'Sena', render: (o) => <span className="text-amber-300">1 em {formatInt(o.umEmSena)}</span> },
];

const MegaOdds: React.FC = () => (
  <Card eyebrow="Probabilidade exata" title="Chance por tamanho de aposta">
    <DataTable label="Chance da Mega-Sena por tamanho de aposta" columns={columns} rows={megaOddsTable()} rowKey={(o) => String(o.dezenas)} />
    <div className="mt-4"><Callout tone="warn">O custo cresce como C(m,6) e a chance da sena cresce na mesma proporção: marcar mais dezenas não melhora o preço por chance. Jogue como entretenimento, nunca como investimento.</Callout></div>
  </Card>
);

export default MegaOdds;
