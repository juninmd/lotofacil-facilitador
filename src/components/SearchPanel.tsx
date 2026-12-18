import React, { useRef, useState } from 'react';
import { Alert } from '@juninmd/sonido';
import GameSearchForm from '../GameSearchForm';
import LotteryBall from '../LotteryBall';
import { getGame, type LotofacilResult } from '../game';
import { Card } from './ui';

const SearchPanel: React.FC = () => {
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
      const r = await getGame(parseInt(input, 10));
      if (id !== requestId.current) return;
      if (r) setResult(r); else setError(`Não foi possível obter o concurso ${input}.`);
    } catch {
      if (id === requestId.current) setError(`Erro ao buscar o concurso ${input}.`);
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
        </div>
      )}
    </Card>
  );
};

export default SearchPanel;
