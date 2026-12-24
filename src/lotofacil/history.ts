import type { LotofacilResult } from '../game';

/**
 * Histórico versionado (scripts/fetch_history.mjs). É a fonte primária da aba:
 * a API da Caixa costuma recusar o navegador (CORS/anti-bot), então ela só
 * completa os concursos que saíram depois da última atualização do arquivo.
 */
export const loadBundled = (): Promise<LotofacilResult[]> =>
  import('../data/lotofacil-history.json').then((m) => m.default as unknown as LotofacilResult[]);

/** Teto de requisições quando o arquivo está muito velho; o job diário de dados o mantém em dia. */
export const MAX_CATCH_UP = 30;
const BATCH = 5;

type FetchGame = (numero?: number) => Promise<LotofacilResult | null>;

const safe = (fetchGame: FetchGame, n?: number) => fetchGame(n).catch(() => null);

/** Concursos acima de `knownMax` (sem ordem garantida); `failed` quando a API não entregou tudo. */
export const fetchNewer = async (knownMax: number, fetchGame: FetchGame): Promise<{ games: LotofacilResult[]; failed: boolean }> => {
  const latest = await safe(fetchGame);
  if (!latest) return { games: [], failed: true };
  if (latest.numero <= knownMax) return { games: [], failed: false };
  const from = Math.max(knownMax + 1, latest.numero - MAX_CATCH_UP + 1);
  const missing = Array.from({ length: latest.numero - from }, (_, i) => from + i);
  const games = [latest];
  // Concursos abaixo do teto ficam de fora: é falha parcial, e a tela avisa.
  let failed = from > knownMax + 1;
  for (let i = 0; i < missing.length; i += BATCH) {
    const got = await Promise.all(missing.slice(i, i + BATCH).map((n) => safe(fetchGame, n)));
    for (const r of got) if (r) games.push(r); else failed = true;
  }
  return { games, failed };
};

/** União sem repetição, do mais novo ao mais antigo; o concurso de `extra` substitui o de `base`. */
export const mergeNewestFirst = (base: LotofacilResult[], extra: LotofacilResult[]): LotofacilResult[] => {
  const byNumero = new Map<number, LotofacilResult>();
  for (const g of base) byNumero.set(g.numero, g);
  for (const g of extra) byNumero.set(g.numero, g);
  return [...byNumero.values()].sort((a, b) => b.numero - a.numero);
};

/** Concurso pedido na busca: primeiro no histórico já carregado; a API só entra para o que falta nele. */
export const lookUpContest = async (history: LotofacilResult[], numero: number, fetchGame: FetchGame): Promise<LotofacilResult | null> =>
  history.find((g) => g.numero === numero) ?? safe(fetchGame, numero);
