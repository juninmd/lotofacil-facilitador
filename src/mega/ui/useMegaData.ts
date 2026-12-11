import { useEffect, useState } from 'react';
import { loadMegaHistory, type MegaResult } from '../history';

// Mega-Sena usa só o histórico versionado (scripts/fetch_history.mjs megasena):
// a API da Caixa bloqueia CORS no navegador e o bench precisa do histórico todo.
export const useMegaData = () => {
  const [games, setGames] = useState<MegaResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    loadMegaHistory()
      .then((h) => { if (alive) setGames(h); })
      .catch((e) => { console.error('Erro ao carregar a Mega-Sena:', e); if (alive) setError('Não foi possível carregar os dados da Mega-Sena.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { games, latest: games[0] ?? null, loading, error };
};
