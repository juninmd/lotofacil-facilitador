import React from 'react';
import { DataTable, type Column } from '@juninmd/sonido';
import { Callout, Card } from '../../components/ui';
import { formatBRL, formatInt, formatPct } from '../../format';
import { oddsTable, type Odds } from '../rules';
import { baseOf, drawCount, ofGame, sizesOf, type GameSpec } from '../spec';

const columnsFor = (s: GameSpec): Column<Odds>[] => [
  { key: 'dezenas', label: 'Dezenas', render: (o) => <strong className="text-white">{o.dezenas}</strong> },
  { key: 'custo', label: 'Custo', render: (o) => <span className="text-white/75">{formatBRL(o.custo)}</span> },
  { key: 'pGanharAlgo', label: 'Ganhar algo', render: (o) => <span className="text-emerald-300">{formatPct(o.pGanharAlgo, 2)} <span className="text-white/40">· 1 em {formatInt(o.umEmAlgo)}</span></span> },
  { key: 'umEmTop', label: s.tiers[0].name.replace(/^./, (c) => c.toUpperCase()), render: (o) => <span className="text-amber-300">1 em {formatInt(o.umEmTop)}</span> },
];

const GameOdds: React.FC<{ spec: GameSpec }> = ({ spec }) => (
  <Card eyebrow="Probabilidade exata" title="Chance por tamanho de aposta">
    <DataTable label={`Chance ${ofGame(spec)} por tamanho de aposta`} columns={columnsFor(spec)} rows={oddsTable(spec)} rowKey={(o) => String(o.dezenas)} />
    <ul className="mt-3 grid gap-1 text-xs text-white/60">
      <li>Faixas: {spec.tiers.map((t) => (/^\d/.test(t.name) ? t.name : `${t.name} (${t.hits} acertos)`)).join(', ')}.</li>
      {drawCount(spec) > 1 && <li>São {drawCount(spec)} sorteios por concurso e a aposta vale nos dois: as chances acima são de acertar em ao menos um.</li>}
      {spec.bonus && <li>Tabela com {spec.bonus.minMarks} {spec.bonus.label}; marcar mais {spec.bonus.label} aumenta o custo e a chance das faixas que pedem {spec.bonus.label}.</li>}
      {spec.extra && <li>{spec.extra.label}: prêmio à parte, 1 em {spec.extra.count}.</li>}
    </ul>
    <div className="mt-4"><Callout tone="warn">{sizesOf(spec).length > 1 ? `O custo cresce como C(m,${baseOf(spec)}) e a chance do prêmio principal cresce na mesma proporção: marcar mais dezenas não melhora o preço por chance. ` : `Aposta única de ${spec.minMarks} dezenas. `}Jogue como entretenimento, nunca como investimento.</Callout></div>
  </Card>
);

export default GameOdds;
