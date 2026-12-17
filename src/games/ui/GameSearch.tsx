import React, { useState } from 'react';
import { Alert } from '@juninmd/sonido';
import GameSearchForm from '../../GameSearchForm';
import DrawBalls from './DrawBalls';
import { Card } from '../../components/ui';
import { formatBRL, formatInt } from '../../format';
import { findContest } from '../history';
import type { GameResult, GameSpec } from '../spec';

const GameSearch: React.FC<{ spec: GameSpec; games: GameResult[] }> = ({ spec, games }) => {
  const [result, setResult] = useState<GameResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const search = (input: string) => {
    setError(null); setResult(null);
    if (!/^\d+$/.test(input)) { setError('Número de concurso inválido. Digite apenas números.'); return; }
    const r = findContest(games, parseInt(input, 10));
    if (r) setResult(r); else setError(`Concurso ${input} não está no histórico (último: ${games[0]?.numero ?? '—'}).`);
  };
  return (
    <Card eyebrow="Consulta" title="Buscar concurso">
      <GameSearchForm onSearch={search} searching={false} />
      {error && <Alert tone="danger">{error}</Alert>}
      {result && (
        <div className="animate-rise mt-2 border-t border-line pt-5" role="region" aria-label="Resultado da busca">
          <p className="mb-3 text-sm font-semibold text-fg">Concurso {result.numero} <span className="font-normal text-fg-dim">· {result.dataApuracao}</span></p>
          <DrawBalls spec={spec} game={result} tone="hit" />
          <ul className="mt-4 grid gap-1.5 text-sm text-fg-dim">
            {result.listaRateioPremio.map((p) => <li key={p.faixa}>{p.descricaoFaixa}: {formatInt(p.numeroDeGanhadores)} ganhador(es) · {formatBRL(p.valorPremio)}</li>)}
          </ul>
        </div>
      )}
    </Card>
  );
};

export default GameSearch;
