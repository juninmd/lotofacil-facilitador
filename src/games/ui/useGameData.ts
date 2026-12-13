import { useEffect, useState } from 'react';
import { loadHistory } from '../history';
import type { GameResult, GameSpec } from '../spec';

// Estas loterias usam só o histórico versionado (scripts/fetch_history.mjs):
// a API da Caixa bloqueia CORS no navegador e o bench precisa do histórico todo.
export const useGameData = (spec: GameSpec) => {
  const [games, setGames] = useState<GameResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    loadHistory(spec)
      .then((h) => { if (alive) setGames(h); })
      .catch((e) => { console.error(`Erro ao carregar a ${spec.label}:`, e); if (alive) setError(`Não foi possível carregar os dados da ${spec.label}.`); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [spec]);
  return { games, latest: games[0] ?? null, loading, error };
};
