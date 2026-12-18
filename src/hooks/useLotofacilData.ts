import { useEffect, useMemo, useState } from 'react';
import { getGame, getMostFrequentNumbers, type LotofacilResult } from '../game';
import { fetchNewer, loadBundled, mergeNewestFirst } from '../lotofacil/history';
import { countAccumulatedJackpot } from '../utils/jackpot';
import { calculateDelays, getCycleMissingNumbers } from '../utils/statistics';

export const NUM_RECENT_GAMES = 100;

// Abre na hora com o histórico embutido; a API da Caixa só completa os concursos novos.
// Falha da API vira aviso: o app segue funcionando com o que já tem.
export const useLotofacilData = () => {
  const [history, setHistory] = useState<LotofacilResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      let base: LotofacilResult[];
      try {
        base = mergeNewestFirst(await loadBundled(), []);
      } catch (e) {
        console.error('Erro ao carregar o histórico embutido da Lotofácil:', e);
        if (alive) { setError('Não foi possível carregar os dados da Lotofácil.'); setLoading(false); }
        return;
      }
      if (!alive) return;
      setHistory(base);
      setLoading(false);
      const knownMax = base[0]?.numero ?? 0;
      try {
        const { games, failed } = await fetchNewer(knownMax, getGame);
        if (!alive) return;
        if (games.length) setHistory((h) => mergeNewestFirst(h, games));
        const top = Math.max(knownMax, ...games.map((g) => g.numero));
        if (failed) setNotice(`A Caixa não entregou todos os concursos novos agora. O histórico vai até o concurso ${top} e pode ter lacunas recentes.`);
      } catch (e) {
        console.error('Erro ao atualizar o histórico da Lotofácil:', e);
        if (alive) setNotice(`Não foi possível consultar a Caixa agora. O histórico vai até o concurso ${knownMax}.`);
      }
    })();
    return () => { alive = false; };
  }, []);

  const games = useMemo(() => history.slice(0, NUM_RECENT_GAMES), [history]);
  const derived = useMemo(() => {
    const frequency = getMostFrequentNumbers(games);
    const delays = [...calculateDelays(games).entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([number, count]) => ({ number, count }));
    // Concursos seguidos (mais recentes) sem ganhador de 15 acertos = jackpot acumulado.
    const accumulated = countAccumulatedJackpot(games);
    return { frequency, delays, missingInCycle: getCycleMissingNumbers(games), accumulated };
  }, [games]);

  return { history, games, latest: games[0] ?? null, loading, error, notice, ...derived };
};
