// ERA — Estimador por Regime Adaptativo (algoritmo próprio, rodada 5).
//
// Problema que resolve (docs/LEARNINGS.md, rodada 4): o VPE só tem vantagem a partir
// do concurso ~2001. Se o viés físico muda quando muda o globo ou o jogo de bolas,
// contar o histórico todo mistura eras; janelas fixas (100, 500, decaimento) já
// falharam porque cortam no lugar errado. Aqui o corte não é escolhido: é inferido.
//
// Detecção Bayesiana online de ponto de mudança (Adams & MacKay, 2007,
// arXiv:0710.3742). Estado = "há quantos concursos começou a era atual" (r).
// Dentro de uma era, cada dezena sai com prob. própria p_n ~ Beta(0,6κ; 0,4κ).
// A previsão é a MÉDIA sobre todas as eras possíveis, ponderada pela posterior de r:
// se nunca houve quebra, vira o VPE encolhido; se houve, esquece o que veio antes.
//
// Hiperparâmetros PRÉ-REGISTRADOS antes de medir (uma variante só):
//   H = 1/2000  (era média esperada ≈ 2.000 concursos, a escala da quebra vista)
//   κ = 50      (prior forte em 60%: uma era curta não gera viés do nada)
// Aproximação: trata as 25 dezenas como Bernoulli independentes (ignora que somam
// 15). O erro é o mesmo para toda era, então quase não afeta a posterior de r.

const N = 25;
const P0 = 0.6;

export interface EraOptions {
  hazard: number;
  kappa: number;
  /** Eras com posterior abaixo disto são descartadas (custo linear, não quadrático). */
  prune: number;
}

export const ERA_DEFAULTS: EraOptions = { hazard: 1 / 2000, kappa: 50, prune: 1e-12 };

export interface EraState {
  /** probs[t][n]: P(dezena n+1 sai no sorteio t | sorteios 0..t−1). Tamanho = draws + 1. */
  probs: Float64Array[];
  /** Início mais provável da era atual (índice do sorteio) após ver t sorteios. */
  eraStart: number[];
}

const logSumExp = (xs: number[]): number => {
  const m = Math.max(...xs);
  return m === -Infinity ? m : m + Math.log(xs.reduce((a, x) => a + Math.exp(x - m), 0));
};

/**
 * `draws`: dezenas de cada concurso, do mais ANTIGO ao mais NOVO. Um passe só,
 * O(T · eras vivas · 25): devolve a previsão para cada prefixo do histórico, então
 * o backtest walk-forward inteiro sai de uma chamada sem lookahead.
 */
export const eraPredictive = (draws: number[][], opts: EraOptions = ERA_DEFAULTS): EraState => {
  const { hazard, kappa, prune } = opts;
  const a0 = P0 * kappa;
  // cum[t][n] = vezes que n saiu nos sorteios 0..t−1 (prefixo): contagem da era em O(1).
  const cum: Float64Array[] = [new Float64Array(N)];
  // Eras vivas: início s (índice do 1º sorteio da era) e log-posterior.
  let starts: number[] = [0];
  let logR: number[] = [0];
  const probs: Float64Array[] = [];
  const eraStart: number[] = [];
  const pred = (s: number, t: number, n: number) => (a0 + cum[t][n] - cum[s][n]) / (kappa + t - s);

  for (let t = 0; ; t++) {
    const mix = new Float64Array(N);
    let best = 0;
    for (let i = 0; i < starts.length; i++) {
      const w = Math.exp(logR[i]);
      if (logR[i] > logR[best]) best = i;
      for (let n = 0; n < N; n++) mix[n] += w * pred(starts[i], t, n);
    }
    probs.push(mix);
    eraStart.push(starts[best]);
    if (t === draws.length) break;

    const x = new Uint8Array(N);
    for (const d of draws[t]) if (d >= 1 && d <= N) x[d - 1] = 1;
    const ll = starts.map((s, i) => {
      let l = logR[i];
      for (let n = 0; n < N; n++) {
        const p = pred(s, t, n);
        l += Math.log(x[n] ? p : 1 - p);
      }
      return l;
    });
    const next = new Float64Array(N);
    for (let n = 0; n < N; n++) next[n] = cum[t][n] + x[n];
    cum.push(next);
    // Crescimento (a era continua) e mudança (nova era começa no sorteio t+1).
    const grow = ll.map((l) => l + Math.log1p(-hazard));
    const change = logSumExp(ll) + Math.log(hazard);
    const all = [...grow, change];
    const z = logSumExp(all);
    const keep = all.map((l) => l - z);
    const s2 = [...starts, t + 1];
    starts = [];
    logR = [];
    keep.forEach((l, i) => {
      if (l >= Math.log(prune) || i === keep.length - 1) {
        starts.push(s2[i]);
        logR.push(l);
      }
    });
  }
  return { probs, eraStart };
};

/** As 15 dezenas de maior probabilidade prevista (empate → menor dezena). */
export const eraTop15 = (p: ArrayLike<number>): number[] =>
  Array.from({ length: N }, (_, i) => i + 1)
    .sort((a, b) => p[b - 1] - p[a - 1] || a - b)
    .slice(0, 15)
    .sort((a, b) => a - b);
