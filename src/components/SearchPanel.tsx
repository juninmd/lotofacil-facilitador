import React, { useRef, useState } from 'react';
import { Alert } from '@juninmd/sonido';
import GameSearchForm from '../GameSearchForm';
import LotteryBall from '../LotteryBall';
import { getGame, type LotofacilResult } from '../game';
import { lookUpContest } from '../lotofacil/history';
import { formatBRL, formatInt } from '../format';
import { Card } from './ui';

const SearchPanel: React.FC<{ history: LotofacilResult[] }> = ({ history }) => {
  const [result, setResult] = useState<LotofacilResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const requestId = useRef(0);

  const search = async (input: string) => {
    const id = ++requestId.current;
    setError(null); setResult(null);
    if (!/^\d+$/.test(input)) { setSearching(false); setError('Número de concurso inválido. Digite apenas números.'); return; }
    setSearching(true);
    try {
      const r = await lookUpContest(history, parseInt(input, 10), getGame);
      if (id !== requestId.current) return;
      if (r) setResult(r); else setError(`Concurso ${input} não está no histórico (último: ${history[0]?.numero ?? '—'}) e a Caixa não o entregou.`);
    } finally {
      if (id === requestId.current) setSearching(false);
    }
  };

  return (
    <Card eyebrow="Consulta" title="Buscar concurso">
      <GameSearchForm onSearch={search} searching={searching} />
      {error && <Alert tone="danger">{error}</Alert>}
      {result && (
        <div className="animate-rise mt-2 border-t border-line pt-5" role="region" aria-label="Resultado da busca">
          <p className="mb-3 text-sm font-semibold text-fg">Concurso {result.numero} <span className="font-normal text-fg-dim">· {result.dataApuracao}</span></p>
          <div className="flex flex-wrap gap-2">{result.listaDezenas.map((n, i) => <LotteryBall key={n} number={n} tone="hit" delay={i * 30} />)}</div>
          <ul className="mt-4 grid gap-1.5 text-sm text-fg-dim">
            {result.listaRateioPremio.map((p) => <li key={p.faixa}>{p.descricaoFaixa}: {formatInt(p.numeroDeGanhadores)} ganhador(es) · {formatBRL(p.valorPremio)}</li>)}
          </ul>
        </div>
      )}
    </Card>
  );
};

export default SearchPanel;
