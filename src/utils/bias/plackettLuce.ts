// Plackett–Luce (rodada 3). Hipótese física: cada bola tem um "peso" w_n e, a cada
// extração, sai com probabilidade w_n / Σ w das que restam no globo. A frequência
// (VPE) usa só QUAIS 15 saíram; a ordem do sorteio (`ordemSorteio`) também carrega
// informação sobre w_n (bola "pesada" tende a sair cedo). Estimador de máxima
// verossimilhança pelo algoritmo MM de Hunter (2004): sem hiperparâmetros.

const N = 25;
const uniform = (): number[] => new Array(N).fill(1);

/**
 * `orders`: cada item é a ordem de extração (15 dezenas de 1..25). Itens com outro
 * tamanho são ignorados. `init` permite warm start (o ponto fixo é o mesmo).
 * Devolve pesos normalizados para média 1 (índice 0 = dezena 1).
 */
export const fitPlackettLuce = (orders: number[][], init?: number[], tol = 1e-10, maxIter = 2000): number[] => {
  const valid = orders.filter((o) => o.length === 15);
  if (!valid.length) return uniform();
  const wins = new Float64Array(N);
  for (const o of valid) for (const n of o) wins[n - 1] += 1;
  if (wins.some((v) => v === 0)) return uniform(); // MLE degenera (peso 0); amostra pequena demais
  let w = Float64Array.from(init ?? uniform());
  const prefix = new Float64Array(15);
  for (let it = 0; it < maxIter; it++) {
    const denom = new Float64Array(N);
    let undrawn = 0; // Σ (1/D_1+…+1/D_15) que toda bola não sorteada acumula
    for (const o of valid) {
      let d = 0;
      for (let n = 0; n < N; n++) d += w[n];
      let p = 0;
      for (let j = 0; j < 15; j++) {
        p += 1 / d;
        prefix[j] = p;
        d -= w[o[j] - 1];
      }
      undrawn += p;
      // bola extraída na posição j esteve no globo só até a extração j
      for (let j = 0; j < 15; j++) denom[o[j] - 1] += prefix[j] - p;
    }
    const next = new Float64Array(N);
    let sum = 0;
    for (let n = 0; n < N; n++) sum += next[n] = wins[n] / (denom[n] + undrawn);
    let delta = 0;
    for (let n = 0; n < N; n++) {
      next[n] *= N / sum;
      delta = Math.max(delta, Math.abs(Math.log(next[n] / w[n])));
    }
    // separação perfeita (bola que sempre sai) leva o MLE ao infinito: para no último ponto finito
    if (!(delta < Infinity) || next.some((v) => !(v > 0))) break;
    w = next;
    if (delta < tol) break;
  }
  return Array.from(w);
};

/** As 15 dezenas de maior peso (empate → menor dezena), em ordem crescente. */
export const plTop15 = (w: number[]): number[] =>
  Array.from({ length: N }, (_, i) => i + 1)
    .sort((a, b) => w[b - 1] - w[a - 1] || a - b)
    .slice(0, 15)
    .sort((a, b) => a - b);
