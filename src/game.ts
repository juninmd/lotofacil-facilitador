export interface LotofacilPremio {
  faixa: number;
  numeroDeGanhadores: number;
  valorPremio: number;
  descricaoFaixa: string;
}

export interface LotofacilResult {
  numero: number;
  listaDezenas: number[];
  dataApuracao: string;
  listaRateioPremio: LotofacilPremio[];
  /** Dezenas na ordem em que foram sorteadas (quando disponível na fonte). */
  ordemSorteio?: number[];
}

const gameCache = new Map<number, Promise<LotofacilResult | null>>();

// Persistent cache: sorteios concluídos são imutáveis, então guardamos em
// localStorage para tornar recargas quase instantâneas (evita rebuscar a API).
const LS_PREFIX = 'lf_game_';

// localStorage é entrada não confiável (usuário/extensão/versão antiga): só aceita
// um concurso completo e coerente com a chave pedida.
const normalizeGame = (data: unknown, expected?: number): LotofacilResult | null => {
  if (!data || typeof data !== 'object') return null;
  const raw = data as Record<string, unknown>;
  const numero = Number(raw.numero);
  if (!Number.isInteger(numero) || numero < 1 || (expected !== undefined && numero !== expected)) return null;
  if (!Array.isArray(raw.listaDezenas)) return null;
  const listaDezenas = raw.listaDezenas.map((n) => Number(n));
  if (!listaDezenas.length || listaDezenas.some((n) => !Number.isFinite(n))) return null;
  const rateio = Array.isArray(raw.listaRateioPremio) ? raw.listaRateioPremio : [];
  const listaRateioPremio = rateio
    .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
    .map((p) => ({
      faixa: Number(p.faixa),
      numeroDeGanhadores: Number(p.numeroDeGanhadores ?? 0),
      valorPremio: Number(p.valorPremio ?? 0),
      descricaoFaixa: typeof p.descricaoFaixa === 'string' ? p.descricaoFaixa : '',
    }));
  return {
    ...(raw as unknown as LotofacilResult),
    numero,
    listaDezenas,
    dataApuracao: typeof raw.dataApuracao === 'string' ? raw.dataApuracao : '',
    listaRateioPremio,
  };
};

const readGameFromStorage = (n: number): LotofacilResult | null => {
  const key = LS_PREFIX + n;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const game = normalizeGame(JSON.parse(raw), n);
    if (!game) localStorage.removeItem?.(key);
    return game;
  } catch {
    return null;
  }
};
const writeGameToStorage = (game: LotofacilResult): void => {
  try {
    localStorage.setItem(LS_PREFIX + game.numero, JSON.stringify(game));
  } catch {
    /* localStorage indisponível ou cheio — segue sem cache persistente */
  }
};

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const getGame = async (gameNumber?: number): Promise<LotofacilResult | null> => {
  // Concurso 0 (ou negativo/fracionário) não existe: sem esta guarda o `0`
  // caía no ramo "último concurso" e a busca mostrava outro sorteio.
  if (gameNumber !== undefined && (!Number.isInteger(gameNumber) || gameNumber < 1)) {
    return null;
  }
  // If a specific game number is requested and it's in the cache, return the cached promise
  if (gameNumber && gameCache.has(gameNumber)) {
    return gameCache.get(gameNumber)!;
  }

  // Tier persistente: se já temos este concurso salvo, evita a requisição.
  if (gameNumber) {
    const stored = readGameFromStorage(gameNumber);
    if (stored) {
      const storedPromise = Promise.resolve(stored);
      gameCache.set(gameNumber, storedPromise);
      return storedPromise;
    }
  }

  const fetchPromise = (async () => {
    try {
      const url = gameNumber
        ? `https://servicebus2.caixa.gov.br/portaldeloterias/api/lotofacil/${gameNumber}`
        : 'https://servicebus2.caixa.gov.br/portaldeloterias/api/lotofacil/';

      const response = await fetch(url);

      if (!response.ok) {
        console.error(`Erro na requisição: ${response.status} ${response.statusText}`);
        return null;
      }

      const data: unknown = await response.json();
      const result = normalizeGame(data, gameNumber);

      if (result) {
        // If we fetched the latest game (gameNumber undefined), cache it now that we know the number
        if (!gameNumber) gameCache.set(result.numero, Promise.resolve(result));

        // Persiste o concurso (imutável) para acelerar recargas futuras.
        writeGameToStorage(result);

        return result;
      } else {
        console.warn('Resposta da API não contém listaDezenas ou não é um array:', data);
        return null;
      }
    } catch (error) {
      console.error('Erro ao buscar dados do jogo:', error);
      return null;
    }
  })();

  // Cache the promise if a specific game number was requested
  if (gameNumber) {
    gameCache.set(gameNumber, fetchPromise);
  }

  // Wait for the result
  const result = await fetchPromise;

  // If the result is null (error), remove from cache so it can be retried
  if (result === null && gameNumber) {
    gameCache.delete(gameNumber);
  }

  return result;
};

export const getLatestGames = async (count: number, providedLatestGame?: LotofacilResult | null): Promise<LotofacilResult[]> => {
  const games: LotofacilResult[] = [];
  const latestGame = providedLatestGame || await getGame(); // Get the very latest game if not provided

  if (!latestGame) {
    console.error('Não foi possível obter o último sorteio.');
    return [];
  }

  games.push(latestGame);

  // Batched fetching
  const BATCH_SIZE = 5;
  const DELAY_MS = 200;

  const gameNumbersToFetch: number[] = [];
  for (let i = 1; i < count; i++) {
    const previousGameNumber = latestGame.numero - i;
    if (previousGameNumber > 0) {
      gameNumbersToFetch.push(previousGameNumber);
    }
  }

  for (let i = 0; i < gameNumbersToFetch.length; i += BATCH_SIZE) {
    const batch = gameNumbersToFetch.slice(i, i + BATCH_SIZE);
    const promises = batch.map(num => getGame(num));

    const results = await Promise.all(promises);
    results.forEach(game => {
      if (game) {
        games.push(game);
      }
    });

    if (i + BATCH_SIZE < gameNumbersToFetch.length) {
      await delay(DELAY_MS);
    }
  }

  return games.sort((a, b) => b.numero - a.numero); // Sort by game number descending
};

export const getMostFrequentNumbers = (games: LotofacilResult[]): { number: number; count: number }[] => {
  const frequencyMap = new Map<number, number>();

  games.forEach(game => {
    game.listaDezenas.forEach(number => {
      frequencyMap.set(number, (frequencyMap.get(number) || 0) + 1);
    });
  });

  const sortedNumbers = Array.from(frequencyMap.entries())
    .map(([number, count]) => ({ number, count }))
    .sort((a, b) => b.count - a.count || a.number - b.number); // Sort by count descending, then by number ascending

  return sortedNumbers;
};
