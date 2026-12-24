// Desdobramento abreviado (fechamento) da Lotofácil com garantia condicional:
// se as 15 dezenas sorteadas estiverem entre as N do pool, algum jogo do
// desdobramento faz pelo menos G pontos. A cobertura é montada por um greedy
// determinístico e conferida por força bruta — nada de promessa sem prova.

import { combinations, fullWheel, guaranteedHits } from './wheeling';
import { DRAWN } from './probability';

export const MIN_POOL = 16;
export const MAX_POOL = 18;

export interface GuaranteeRange {
  min: number; // pior caso de um único jogo de 15 com as 15 sorteadas dentro do pool
  max: number; // 15 exige o fechamento completo
}

const popcount = (x: number): number => {
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
};

const assertValidPool = (pool: number[]): number[] => {
  if (pool.length < MIN_POOL || pool.length > MAX_POOL) {
    throw new Error(`O pool precisa ter entre ${MIN_POOL} e ${MAX_POOL} dezenas.`);
  }
  const unique = new Set(pool);
  if (unique.size !== pool.length) throw new Error('O pool não pode repetir dezenas.');
  if (pool.some((n) => !Number.isInteger(n) || n < 1 || n > 25)) {
    throw new Error('As dezenas do pool precisam estar entre 1 e 25.');
  }
  return [...pool].sort((a, b) => a - b);
};

// Faixa de garantias possíveis com 15 dezenas sorteadas dentro de um pool N.
// Um jogo de 15 e um sorteio de 15 num pool N se cruzam em pelo menos 30 - N.
export const guaranteeRange = (poolSize: number): GuaranteeRange => {
  if (poolSize < MIN_POOL || poolSize > MAX_POOL) {
    throw new Error(`O pool precisa ter entre ${MIN_POOL} e ${MAX_POOL} dezenas.`);
  }
  return { min: 2 * DRAWN - poolSize, max: DRAWN };
};

const maskOf = (ticket: number[], indexOf: Map<number, number>): number => {
  let mask = 0;
  for (const n of ticket) mask |= 1 << indexOf.get(n)!;
  return mask;
};

// Remove jogos redundantes sem baixar a garantia (preserva a ordem original).
const prune = (selected: number[], drawMasks: number[], candMasks: number[], guarantee: number): number[] => {
  const kept = [...selected];
  for (let i = kept.length - 1; i >= 0; i--) {
    let redundant = true;
    const test = kept.filter((_, j) => j !== i);
    for (const d of drawMasks) {
      if (!test.some((c) => popcount(candMasks[c] & d) >= guarantee)) { redundant = false; break; }
    }
    if (redundant) kept.splice(i, 1);
  }
  return kept;
};

/**
 * Gera um desdobramento abreviado determinístico do pool para a garantia pedida.
 * A menor garantia (30 - N) cabe em 1 jogo; a garantia 15 exige o fechamento completo.
 */
export const buildAbbreviatedWheel = (pool: number[], guarantee: number): number[][] => {
  const sorted = assertValidPool(pool);
  const range = guaranteeRange(sorted.length);
  if (!Number.isInteger(guarantee) || guarantee < range.min || guarantee > range.max) {
    throw new Error(`A garantia precisa estar entre ${range.min} e ${range.max}.`);
  }
  if (guarantee === range.max) return fullWheel(sorted);

  const all = combinations(sorted, DRAWN);
  if (guarantee === range.min) return [all[0]];

  const indexOf = new Map(sorted.map((n, i) => [n, i]));
  const candMasks = all.map((t) => maskOf(t, indexOf));
  // Sorteios de 15 dentro do pool têm a mesma lista de combinações dos jogos.
  const drawMasks = candMasks;
  const covered = new Uint8Array(drawMasks.length);
  let remaining = drawMasks.length;
  const selected: number[] = [];

  while (remaining > 0) {
    let best = -1;
    let bestCover = 0;
    for (let c = 0; c < candMasks.length; c++) {
      const cm = candMasks[c];
      let cover = 0;
      for (let r = 0; r < drawMasks.length; r++) {
        if (!covered[r] && popcount(cm & drawMasks[r]) >= guarantee) cover++;
      }
      if (cover > bestCover) { bestCover = cover; best = c; }
    }
    if (best < 0) throw new Error('Não foi possível cobrir a garantia pedida.');
    selected.push(best);
    const bm = candMasks[best];
    for (let r = 0; r < drawMasks.length; r++) {
      if (!covered[r] && popcount(bm & drawMasks[r]) >= guarantee) { covered[r] = 1; remaining--; }
    }
  }

  return prune(selected, drawMasks, candMasks, guarantee).map((i) => all[i]);
};

/** Confere por força bruta quantos pontos o desdobramento garante em algum jogo (pior sorteio de 15 dentro do pool). */
export const verifyWheelGuarantee = (tickets: number[][], pool: number[]): number =>
  guaranteedHits(tickets, assertValidPool(pool), DRAWN);
