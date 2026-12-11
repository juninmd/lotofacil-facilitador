import { mulberry32 } from '../utils/mc/rng';
import { BASE_PRICE, MEGA, expectedHits, hitVariance, ticketCost } from './rules';
import type { MegaResult } from './history';
import type { MegaAlgorithm } from './generators';

// Backtest walk-forward SEM lookahead, no mesmo espírito do semanal da
// Lotofácil: cada alvo só vê concursos anteriores, RNG semeado por concurso.
// Vantagem real exige z alto nas DUAS metades (antiga e recente).

export interface MegaBenchResult {
  id: string;
  quantity: number;
  targets: number;
  avgHits: number;
  expected: number;
  z: number;
  zOld: number;
  zNew: number;
  pQuadraPlus: number; // fração de alvos com ≥4 acertos (premiado, aposta de 6)
  best: number;
  returnPerReal: number; // rateio REAL, só para aposta simples (6 dezenas)
}

const countHits = (pick: number[], draw: number[]): number => pick.filter((n) => draw.includes(n)).length;

/** Prêmio real pago a uma aposta simples com `hits` acertos (faixa 1 = sena, 2 = quina, 3 = quadra). */
export const megaPrizeFor = (g: MegaResult, hits: number): number =>
  hits < 4 ? 0 : g.listaRateioPremio?.find((p) => p.faixa === MEGA.k + 1 - hits)?.valorPremio ?? 0;

export const zScore = (hits: number[], quantity: number): number => {
  if (!hits.length) return 0;
  const avg = hits.reduce((a, b) => a + b, 0) / hits.length;
  return +((avg - expectedHits(quantity)) / Math.sqrt(hitVariance(quantity) / hits.length)).toFixed(2);
};

/** `history`: mais novo primeiro. Avalia os `targets` concursos mais recentes, com ≥ `minTrain` de passado. */
export const evaluateMega = (history: MegaResult[], algo: MegaAlgorithm, targets: number, quantity = MEGA.k, seed = 2026, minTrain = 50): MegaBenchResult => {
  const limit = Math.max(0, Math.min(targets, history.length - minTrain));
  const hits: number[] = [];
  let prize = 0;
  for (let i = 0; i < limit; i++) {
    const target = history[i];
    const pick = algo.run(history.slice(i + 1), quantity, mulberry32(seed + target.numero));
    const h = countHits(pick, target.listaDezenas);
    hits.push(h);
    if (quantity === MEGA.k) prize += megaPrizeFor(target, h);
  }
  const n = hits.length, half = Math.floor(n / 2);
  return {
    id: algo.id,
    quantity,
    targets: n,
    avgHits: n ? +(hits.reduce((a, b) => a + b, 0) / n).toFixed(4) : 0,
    expected: +expectedHits(quantity).toFixed(4),
    z: zScore(hits, quantity),
    zNew: zScore(hits.slice(0, half), quantity),
    zOld: zScore(hits.slice(half), quantity),
    pQuadraPlus: n ? +(hits.filter((h) => h >= 4).length / n).toFixed(5) : 0,
    best: n ? Math.max(...hits) : 0,
    returnPerReal: quantity === MEGA.k && n ? +(prize / (n * ticketCost(quantity, BASE_PRICE))).toFixed(4) : 0,
  };
};

/** Critério de promoção do AGENTS.md: z ≥ 2 no total e z ≥ 1 em cada metade. */
export const passesGoldenBar = (r: Pick<MegaBenchResult, 'z' | 'zOld' | 'zNew'>): boolean => r.z >= 2 && r.zOld >= 1 && r.zNew >= 1;

export const toMarkdown = (date: string, lastContest: number, rows: MegaBenchResult[], forensics: { id: string; obs: number; p: number }[]): string => [
  `# Benchmark Mega-Sena — ${date}`,
  '',
  `Base: concurso ${lastContest}. Walk-forward sem lookahead; z contra a hipergeométrica (média ${expectedHits(MEGA.k)} acertos por aposta de 6).`,
  '',
  '| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | ≥4 acertos | Retorno/R$ | Passa? |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.id} | ${r.quantity} | ${r.targets} | ${r.avgHits} | ${r.z} | ${r.zOld} | ${r.zNew} | ${(r.pQuadraPlus * 100).toFixed(2)}% | ${r.returnPerReal || '—'} | ${passesGoldenBar(r) ? 'sim' : 'não'} |`),
  '',
  '## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)',
  '',
  '| Estatística | Observado | p |',
  '|---|---|---|',
  ...forensics.map((f) => `| ${f.id.replace(/\|/g, '\\|')} | ${f.obs.toFixed(3)} | ${Number.isFinite(f.p) ? f.p.toFixed(3) : '—'} |`),
  '',
].join('\n');
