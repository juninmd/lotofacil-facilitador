import type { LotofacilResult } from '../game';

// Popularidade das dezenas entre os APOSTADORES (não entre as bolas).
//
// As faixas 14 e 15 são de rateio: o prêmio é dividido entre os ganhadores. Para o
// mesmo sorteio, a razão ganhadores14 / ganhadores11 mede quanta gente apostou PERTO
// daquela combinação (a faixa 11 normaliza o volume de apostas do concurso). Uma
// regressão ridge do log dessa razão nas 25 dezenas sorteadas dá β_n: quanto a dezena n
// atrai (+) ou espanta (−) apostadores. Jogo com Σβ menor divide menos o prêmio.
// Isto não muda a chance de acertar; muda QUANTO se recebe quando acerta.

const N = 25;
const RIDGE = 5;

const winners = (g: LotofacilResult, faixa: number): number =>
  g.listaRateioPremio?.find((r) => r.faixa === faixa)?.numeroDeGanhadores ?? 0;

/** Resolve A·x = b (Gauss com pivô parcial). A é pequena (25×25) e bem condicionada pelo ridge. */
export const solve = (A: number[][], b: number[]): number[] => {
  const M = A.map((row, i) => [...row, b[i]]);
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = M[k][i] / M[i][i];
      for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
};

/**
 * `games`: concursos que o modelo pode ver (qualquer ordem; só o passado do alvo).
 * Concursos sem rateio ou sem ganhador de 14 são ignorados. Sem dados → β = 0.
 * β em log: Σβ = +0,1 ≈ 10% mais ganhadores dividindo as faixas 14 e 15.
 */
export const fitPopularity = (games: LotofacilResult[]): number[] => {
  const rows = games
    .filter((g) => winners(g, 2) > 0 && winners(g, 5) > 0 && g.listaDezenas.length === 15)
    .map((g) => ({ d: g.listaDezenas, y: Math.log(winners(g, 2) / winners(g, 5)) }));
  if (rows.length < 2) return new Array(N).fill(0);
  const my = rows.reduce((a, r) => a + r.y, 0) / rows.length;
  const A = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i === j ? RIDGE : 0)));
  const b = new Array(N).fill(0);
  for (const { d, y } of rows) {
    const x = new Array(N).fill(-0.6); // centrado: cada dezena sai em 60% dos sorteios
    for (const n of d) if (n >= 1 && n <= N) x[n - 1] += 1;
    for (let i = 0; i < N; i++) {
      b[i] += x[i] * (y - my);
      for (let j = 0; j < N; j++) A[i][j] += x[i] * x[j];
    }
  }
  return solve(A, b);
};

/** Σβ do jogo: log do multiplicador de ganhadores que dividiriam o prêmio. */
export const ticketPopularity = (beta: number[], ticket: number[]): number =>
  ticket.reduce((a, n) => a + (beta[n - 1] ?? 0), 0);

/**
 * Anti-rateio (pré-registrado para k = 15): as k − 5 dezenas de maior p̂ ficam; as
 * outras 5 saem das próximas 10 do ranking, escolhendo as MENOS populares.
 * Na fronteira do ranking a diferença de p̂ é ruído; a de popularidade não é.
 */
export const antiSharePick = (probs: ArrayLike<number>, beta: number[], k = 15): number[] => {
  const keep = Math.max(0, k - 5);
  const rank = Array.from({ length: N }, (_, i) => i + 1).sort((a, b) => probs[b - 1] - probs[a - 1] || a - b);
  const fill = rank.slice(keep, keep + 10).sort((a, b) => beta[a - 1] - beta[b - 1] || a - b);
  return [...rank.slice(0, keep), ...fill.slice(0, k - keep)].sort((a, b) => a - b);
};

/**
 * Quanto a mais (+) ou a menos (−) de ganhadores dividiria 14/15 pontos, contra um jogo
 * médio. Uma aposta de k dezenas contém C(k,15) jogos; a média de Σβ entre eles é
 * (15/k)·Σβ, e o jogo médio do volante tem 0,6·Σβ de todas as dezenas.
 */
export const shareVsAverage = (beta: number[], ticket: number[]): number => {
  if (ticket.length === 0) return 0;
  const all = beta.reduce((a, b) => a + b, 0);
  return Math.exp((15 / ticket.length) * ticketPopularity(beta, ticket) - (15 / N) * all) - 1;
};

/** Troca de uma dezena que mais reduz a divisão do prêmio, ou null se nenhuma reduz. */
export const bestSwap = (beta: number[], ticket: number[]): { out: number; in: number } | null => {
  const has = new Set(ticket);
  const b = (n: number) => beta[n - 1] ?? 0;
  const out = [...has].sort((x, y) => b(y) - b(x) || x - y)[0];
  const inn = Array.from({ length: N }, (_, i) => i + 1).filter((n) => !has.has(n)).sort((x, y) => b(x) - b(y) || x - y)[0];
  return out !== undefined && inn !== undefined && b(inn) < b(out) ? { out, in: inn } : null;
};
