import React, { useState } from 'react';
import GameSearchForm from '../../GameSearchForm';
import LotteryBall from '../../LotteryBall';
import { Card } from '../../components/ui';
import { formatBRL, formatInt } from '../../format';
import { findContest } from '../history';
import type { GameResult } from '../spec';

const GameSearch: React.FC<{ games: GameResult[] }> = ({ games }) => {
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
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      {result && (
        <div className="animate-rise mt-5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] p-4" role="region" aria-label="Resultado da busca">
          <p className="mb-3 text-sm font-semibold text-emerald-100">Concurso {result.numero} · {result.dataApuracao}</p>
          <div className="flex flex-wrap gap-2">{result.listaDezenas.map((n, i) => <LotteryBall key={n} number={n} tone="hit" delay={i * 30} />)}</div>
          <ul className="mt-3 grid gap-1 text-xs text-white/70">
            {result.listaRateioPremio.map((p) => <li key={p.faixa}>{p.descricaoFaixa}: {formatInt(p.numeroDeGanhadores)} ganhador(es) · {formatBRL(p.valorPremio)}</li>)}
          </ul>
        </div>
      )}
    </Card>
  );
};

export default GameSearch;
