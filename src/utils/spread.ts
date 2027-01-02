import { comb } from './probability';
import type { Rng } from './mc/rng';

// Lote espalhado. O nº esperado de prêmios de N jogos é o mesmo para qualquer lote, mas jogos
// parecidos ganham juntos e perdem juntos. Minimizar a chance de dois jogos premiarem no MESMO
// sorteio (função exata só de quantas dezenas eles têm em comum) eleva a chance de sair com
// pelo menos um prêmio, sem gastar mais. Nada aqui prevê o sorteio.

export interface PrizeRule {
  /** Tamanho do volante (dezenas 1..n). */
  n: number;
  /** Dezenas sorteadas. */
  k: number;
  /** Nº de acertos que pagam alguma faixa. */
  paid: (hits: number) => boolean;
}

/** P(um jogo de q dezenas premiar). */
export const ticketPrizeChance = ({ n, k, paid }: PrizeRule, q: number): number => {
  let p = 0;
  for (let h = 0; h <= Math.min(k, q); h++) if (paid(h)) p += (comb(q, h) * comb(n - q, k - h)) / comb(n, k);
  return p;
};

/** P(dois jogos de q dezenas, com `shared` em comum, premiarem no mesmo sorteio). Exata. */
export const jointPrizeChance = ({ n, k, paid }: PrizeRule, q: number, shared: number): number => {
  const own = q - shared, rest = n - q - own;
  if (rest < 0) return 0; // sobreposição impossível neste volante
  let ways = 0;
  for (let c = 0; c <= Math.min(shared, k); c++) {
    for (let a = 0; a <= Math.min(own, k - c); a++) {
      if (!paid(c + a)) continue;
      for (let b = 0; b <= Math.min(own, k - c - a); b++) {
        if (paid(c + b) && k - c - a - b <= rest) ways += comb(shared, c) * comb(own, a) * comb(own, b) * comb(rest, k - c - a - b);
      }
    }
  }
  return ways / comb(n, k);
};

/** Quanto 1 de log-disputa vale, em fração da chance de prêmio de um jogo. */
export const SHARE_WEIGHT = 0.05;

export interface SpreadOptions {
  rule: PrizeRule;
  /** Jogo do algoritmo escolhido: entra como está. */
  first: number[];
  count: number;
  fixed?: number[];
  rng?: Rng;
  /** Custo próprio de cada jogo (disputa do prêmio), em fração da chance de prêmio de um jogo; menor é melhor. */
  cost?: (ticket: number[]) => number;
}

const MAX_PASSES = 30;
/** Quantos jogos além da média podem repetir uma dezena (senão as menos disputadas entrariam em quase todos). */
const EXTRA_USES = 1;

const shuffled = (items: number[], rng: Rng): number[] => {
  const p = [...items];
  for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return p;
};

/** Até `count` jogos distintos, o primeiro é `first`. Devolve menos só se as fixas não deixam jogos suficientes. */
export const spreadBatch = ({ rule, first, count, fixed = [], rng = Math.random, cost: own }: SpreadOptions): number[][] => {
  const q = first.length, { n } = rule;
  const free = Array.from({ length: n }, (_, i) => i + 1).filter((x) => !fixed.includes(x));
  const total = Math.min(count, comb(free.length, q - fixed.length));
  const maxUses = Math.ceil((total * q) / n) + EXTRA_USES;
  const single = ticketPrizeChance(rule, q);
  // Custo de um par por sobreposição; jogo repetido é proibido.
  const pair = Array.from({ length: q + 1 }, (_, o) => (o === q ? 1e6 : jointPrizeChance(rule, q, o) / single));
  const tickets = [new Set(first)];
  const usage = new Array<number>(n + 1).fill(0);
  const markUsed = (t: Set<number>) => t.forEach((x) => usage[x]++);
  markUsed(tickets[0]);
  const sharedWith = (t: Set<number>, other: Set<number>) => { let o = 0; t.forEach((x) => { if (other.has(x)) o++; }); return o; };
  const penalty = (t: Set<number>) => (own ? own([...t].sort((a, b) => a - b)) : 0);

  // Começa pelas dezenas menos usadas até aqui e melhora trocando uma dezena por vez.
  while (tickets.length < total) {
    const order = shuffled(free, rng).sort((a, b) => usage[a] - usage[b]);
    const t = new Set([...fixed, ...order.slice(0, q - fixed.length)]);
    tickets.push(t); markUsed(t);
  }
  /** Melhor troca de uma dezena do jogo i; devolve se melhorou. */
  const improve = (i: number): boolean => {
    const t = tickets[i], others = tickets.filter((_, j) => j !== i);
    const shared = others.map((o) => sharedWith(t, o));
    let best = shared.reduce((a, o) => a + pair[o], penalty(t)) - 1e-9, swap: [number, number] | null = null;
    for (const out of shuffled([...t].filter((x) => !fixed.includes(x)), rng)) {
      for (const inn of free) {
        if (t.has(inn) || usage[inn] >= maxUses) continue;
        let cost = 0;
        for (let j = 0; j < others.length; j++) cost += pair[shared[j] - (others[j].has(out) ? 1 : 0) + (others[j].has(inn) ? 1 : 0)];
        if (own && cost < best + 1) { const s = new Set(t); s.delete(out); s.add(inn); cost += penalty(s); }
        if (cost < best) { best = cost; swap = [out, inn]; }
      }
    }
    if (!swap) return false;
    t.delete(swap[0]); t.add(swap[1]);
    usage[swap[0]]--; usage[swap[1]]++;
    return true;
  };
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let moved = false;
    for (let i = 1; i < tickets.length; i++) moved = improve(i) || moved;
    if (!moved) break;
  }
  return tickets.map((t) => [...t].sort((a, b) => a - b)).filter((t, i, all) => all.findIndex((u) => u.join() === t.join()) === i);
};
