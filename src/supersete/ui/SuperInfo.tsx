import React, { useMemo } from 'react';
import { DataTable, type Column } from '@juninmd/sonido';
import { Callout, Card } from '../../components/ui';
import { cssVar } from '../../components/dom';
import { formatBRL, formatInt, formatPct } from '../../format';
import { columnStats, type SuperResult } from '../history';
import { SIZES, layoutFor, oddsFor, type SuperOdds } from '../rules';

const WINDOW = 100;

/** Frequência de cada dígito por coluna nos últimos concursos: o volante do Super Sete. */
export const SuperStats: React.FC<{ games: SuperResult[] }> = ({ games }) => {
  const stats = useMemo(() => columnStats(games, WINDOW), [games]);
  const total = Math.min(WINDOW, games.length);
  const sd = Math.sqrt(total * 0.1 * 0.9), lo = Math.max(0, Math.round(total * 0.1 - 2 * sd)), hi = Math.round(total * 0.1 + 2 * sd);
  return (
    <Card eyebrow="Volante" title={`Frequência por coluna nos últimos ${total} concursos`}>
      <div className="grid grid-cols-7 gap-1">
        {stats.map((col, c) => (
          <div key={c} className="flex flex-col gap-1">
            <span className="text-center text-xs text-fg-dim">Col. {c + 1}</span>
            {col.map(({ digit, count, delay }) => (
              <div key={digit} title={`Coluna ${c + 1}, dígito ${digit}: ${count} vezes; ${delay} concursos sem sair`} style={cssVar('--heat', Math.min(1, count / (2 * Math.max(1, total * 0.1))))} className="lc-heat flex items-center justify-between rounded-md border border-line px-1.5 py-1 text-xs text-fg">
                <strong className="tabular-nums">{digit}</strong><span className="hidden tabular-nums text-fg/80 sm:inline">{count}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-4"><Callout>Cada dígito tem 10% de chance em cada coluna. Em {total} concursos, variar entre ~{lo} e ~{hi} aparições é o esperado do acaso.</Callout></div>
    </Card>
  );
};

const columns: Column<SuperOdds>[] = [
  { key: 'numeros', label: 'Números', render: (o) => <strong className="text-fg">{o.numeros}</strong> },
  { key: 'combinacoes', label: 'Por coluna', render: (o) => <span className="text-fg-dim">{layoutFor(o.numeros).join('·')}</span> },
  { key: 'custo', label: 'Custo', render: (o) => <span className="text-fg-dim">{formatBRL(o.custo)}</span> },
  { key: 'pGanharAlgo', label: 'Ganhar algo', render: (o) => <span className="text-gain">{formatPct(o.pGanharAlgo, 2)} <span className="text-fg-dim">· 1 em {formatInt(o.umEmAlgo)}</span></span> },
  { key: 'umEmTop', label: '7 colunas', render: (o) => <span className="text-warn">1 em {formatInt(o.umEmTop)}</span> },
];

export const SuperOddsCard: React.FC = () => (
  <Card eyebrow="Probabilidade exata" title="Chance por tamanho de aposta">
    <DataTable label="Chance do Super Sete por tamanho de aposta" columns={columns} rows={SIZES.map((m) => oddsFor(m))} rowKey={(o) => String(o.numeros)} />
    <ul className="mt-3 grid gap-1 text-xs text-fg-dim">
      <li>Paga 3, 4, 5, 6 ou 7 colunas certas. Cada combinação de um dígito por coluna é uma aposta simples.</li>
      <li>De 8 a 14 números: 1 ou 2 por coluna; de 15 a 21: 2 ou 3 por coluna.</li>
    </ul>
    <div className="mt-4"><Callout tone="warn">Dobrar os números de uma coluna dobra o custo e a chance daquela coluna: o preço por chance não melhora. Jogue como entretenimento, nunca como investimento.</Callout></div>
  </Card>
);
