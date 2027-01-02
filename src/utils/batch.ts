import { applyFixedNumbers } from './fixedNumbers';
import { spreadBatch, type PrizeRule } from './spread';

// Vários palpites de um mesmo gerador, sem repetir jogo. VPE, quentes e afins são
// determinísticos: rodar de novo devolve a mesma aposta. Nesse caso os jogos
// seguintes saem das dezenas mais bem colocadas do próprio gerador, escolhidos
// para se sobrepor o mínimo possível (jogos espalhados cobrem mais sorteios).

export const BATCH_SIZES = [1, 2, 3, 5, 10, 15, 20];
/** Dezenas além da aposta que entram no grupo de onde saem as variações. */
const POOL_EXTRA = 5;
const CANDIDATES = 200;

export interface BatchOptions {
  count: number;
  /** Dezenas por jogo. */
  quantity: number;
  /** Tamanho do volante (dezenas 1..n). */
  n: number;
  fixed?: number[];
  run: (quantity: number) => number[] | Promise<number[]>;
  rng?: () => number;
  /** Espalha o lote: o 1º jogo é o do gerador e os outros cobrem os sorteios que ele não premia. */
  spread?: { rule: PrizeRule; cost?: (ticket: number[]) => number };
}

const keyOf = (ticket: number[]) => ticket.join(',');
const allOf = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

const draw = (pool: number[], q: number, rng: () => number): number[] => {
  const p = [...pool];
  for (let i = 0; i < q; i++) { const j = i + Math.floor(rng() * (p.length - i)); [p[i], p[j]] = [p[j], p[i]]; }
  return p.slice(0, q);
};

/** O grupo do gerador; se ele não aceita apostas maiores, vale o volante inteiro. */
const rankedPool = async ({ quantity, n, run }: BatchOptions): Promise<number[]> => {
  const size = quantity + POOL_EXTRA;
  if (size >= n) return allOf(n);
  try {
    const pool = [...new Set(await run(size))];
    if (pool.length === size && pool.every((x) => Number.isInteger(x) && x >= 1 && x <= n)) return pool;
  } catch (e) {
    console.warn('Gerador não aceita grupo maior; variações usam o volante inteiro.', e);
  }
  return allOf(n);
};

/** Pior sobreposição do candidato com um jogo já escolhido. */
const overlap = (ticket: number[], others: Set<number>[]) =>
  Math.max(0, ...others.map((o) => ticket.filter((x) => o.has(x)).length));

/** Até `count` jogos distintos; devolve menos só quando as fixas não deixam combinações suficientes. */
export const generateBatch = async (options: BatchOptions): Promise<number[][]> => {
  const { count, quantity, n, fixed = [], run, rng = Math.random, spread } = options;
  if (spread && count > 1) {
    return spreadBatch({ ...spread, first: applyFixedNumbers(await run(quantity), fixed, n), count, fixed, rng });
  }
  const tickets: number[][] = [];
  const seen = new Set<string>();
  const push = (ticket: number[]): boolean => {
    if (seen.has(keyOf(ticket))) return false;
    seen.add(keyOf(ticket));
    tickets.push(ticket);
    return true;
  };
  // A primeira repetição mostra que rodar de novo não traz jogo novo.
  while (tickets.length < count && push(applyFixedNumbers(await run(quantity), fixed, n)));
  if (tickets.length >= count) return tickets;

  const free = (pool: number[]) => pool.filter((x) => !fixed.includes(x));
  const need = quantity - fixed.length;
  const vary = (pool: number[]): boolean => {
    if (pool.length < need) return false;
    const others = tickets.map((t) => new Set(t));
    let best: number[] | null = null, bestOverlap = Infinity;
    for (let i = 0; i < CANDIDATES; i++) {
      const ticket = [...fixed, ...draw(pool, need, rng)].sort((a, b) => a - b);
      if (seen.has(keyOf(ticket))) continue;
      const shared = overlap(ticket, others);
      if (shared < bestOverlap) { best = ticket; bestOverlap = shared; }
    }
    return best !== null && push(best);
  };
  const pool = free(await rankedPool(options));
  while (tickets.length < count && (vary(pool) || vary(free(allOf(n)))));
  return tickets;
};
