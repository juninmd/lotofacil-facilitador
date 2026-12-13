import { mulberry32 } from '../utils/mc/rng';
import { expectedHits, hitVariance, ticketCost } from './rules';
import { baseOf, drawsOf, faixaOf, type GameResult, type GameSpec } from './spec';
import { sample, type GameAlgorithm } from './generators';

// Backtest walk-forward SEM lookahead, no mesmo espírito do semanal da
// Lotofácil: cada alvo só vê concursos anteriores, RNG semeado por concurso.
// Vantagem real exige z alto nas DUAS metades (antiga e recente).

export interface BenchResult {
  id: string;
  quantity: number;
  targets: number; // concursos avaliados (a Dupla Sena tem 2 sorteios em cada)
  avgHits: number;
  expected: number;
  z: number;
  zOld: number;
  zNew: number;
  pPrize: number; // fração de sorteios com acertos que pagam alguma faixa
  best: number;
  returnPerReal: number; // rateio REAL, só para aposta simples (sem o prêmio do mês/time)
}

const countHits = (pick: number[], draw: number[]): number => pick.filter((n) => draw.includes(n)).length;

const leadingHits = (descricao = ''): number | null => {
  const m = /^(\d+) acertos?$/i.exec(descricao.trim());
  return m ? Number(m[1]) : null;
};

/**
 * Prêmio real pago a uma aposta simples com `hits` acertos (e `bonusHits` trevos) no sorteio `draw`.
 * A numeração das faixas mudou com o tempo (a Lotomania antiga não pagava 15 acertos e o "0
 * acertos" era a faixa 6), então, quando o rateio descreve as faixas por acertos, vale a descrição.
 */
export const prizeFor = (s: GameSpec, g: GameResult, hits: number, draw = 0, bonusHits = 0): number => {
  if (!faixaOf(s, hits, draw, bonusHits)) return 0;
  const rateio = g.listaRateioPremio ?? [];
  const described = rateio.filter((p) => leadingHits(p.descricaoFaixa) !== null);
  if (!s.bonus && described.length) return described.filter((p) => leadingHits(p.descricaoFaixa) === hits)[draw]?.valorPremio ?? 0;
  return rateio.find((p) => p.faixa === faixaOf(s, hits, draw, bonusHits))?.valorPremio ?? 0;
};

/** Trevos da aposta no backtest: uniformes (nenhum gerador olha para eles), semeados por concurso. */
const bonusPick = (s: GameSpec, numero: number, seed: number): number[] =>
  s.bonus ? sample(Array.from({ length: s.bonus.n }, (_, i) => i + 1), s.bonus.minMarks, mulberry32(seed + numero + 7919)) : [];

export const zScore = (s: GameSpec, hits: number[], quantity: number): number => {
  if (!hits.length) return 0;
  const avg = hits.reduce((a, b) => a + b, 0) / hits.length;
  return +((avg - expectedHits(s, quantity)) / Math.sqrt(hitVariance(s, quantity) / hits.length)).toFixed(2);
};

/** `history`: mais novo primeiro. Avalia os `targets` concursos mais recentes, com ≥ `minTrain` de passado. */
export const evaluate = (s: GameSpec, history: GameResult[], algo: GameAlgorithm, targets: number, quantity = s.minMarks, seed = 2026, minTrain = 50): BenchResult => {
  const limit = Math.max(0, Math.min(targets, history.length - minTrain));
  const hits: number[] = [];
  let prize = 0, paid = 0;
  for (let i = 0; i < limit; i++) {
    const target = history[i];
    const pick = algo.run(s, history.slice(i + 1), quantity, mulberry32(seed + target.numero));
    const bh = countHits(bonusPick(s, target.numero, seed), target.trevos ?? []);
    drawsOf(target).forEach((draw, d) => {
      const h = countHits(pick, draw);
      hits.push(h);
      if (faixaOf(s, h, d, bh)) paid++;
      if (quantity === baseOf(s)) prize += prizeFor(s, target, h, d, bh);
    });
  }
  const n = hits.length, half = Math.floor(n / 2);
  return {
    id: algo.id,
    quantity,
    targets: limit,
    avgHits: n ? +(hits.reduce((a, b) => a + b, 0) / n).toFixed(4) : 0,
    expected: +expectedHits(s, quantity).toFixed(4),
    z: zScore(s, hits, quantity),
    zNew: zScore(s, hits.slice(0, half), quantity),
    zOld: zScore(s, hits.slice(half), quantity),
    pPrize: n ? +(paid / n).toFixed(5) : 0,
    best: n ? Math.max(...hits) : 0,
    returnPerReal: quantity === baseOf(s) && limit ? +(prize / (limit * ticketCost(s, quantity))).toFixed(4) : 0,
  };
};

/** Critério de promoção do AGENTS.md: z ≥ 2 no total e z ≥ 1 em cada metade. */
export const passesGoldenBar = (r: Pick<BenchResult, 'z' | 'zOld' | 'zNew'>): boolean => r.z >= 2 && r.zOld >= 1 && r.zNew >= 1;

export const toMarkdown = (s: GameSpec, date: string, lastContest: number, rows: BenchResult[], forensics: { id: string; obs: number; p: number }[]): string => [
  `# Benchmark ${s.label} — ${date}`,
  '',
  `Base: concurso ${lastContest}. Walk-forward sem lookahead; z contra a hipergeométrica (média ${expectedHits(s, s.minMarks)} acertos por sorteio na aposta de ${s.minMarks}).`,
  '',
  `| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |`,
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.id} | ${r.quantity} | ${r.targets} | ${r.avgHits} | ${r.z} | ${r.zOld} | ${r.zNew} | ${(r.pPrize * 100).toFixed(2)}% | ${r.returnPerReal || '—'} | ${passesGoldenBar(r) ? 'sim' : 'não'} |`),
  '',
  '## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)',
  '',
  '| Estatística | Observado | p |',
  '|---|---|---|',
  ...forensics.map((f) => `| ${f.id.replace(/\|/g, '\\|')} | ${f.obs.toFixed(3)} | ${Number.isFinite(f.p) ? f.p.toFixed(3) : '—'} |`),
  '',
].join('\n');
