import { solve } from './popularity';

// Popularidade ALÉM da dezena (rodada 6). O modelo por dezena só enxerga efeitos
// lineares nas 25 indicadoras; formas como moldura, soma ou pares/ímpares são
// combinações lineares delas e já estão lá. Estas três não são:
//   1. repetidas do concurso anterior (o apostador persegue o último resultado?)
//   2. pares consecutivos (n e n+1 juntos: sequências no volante)
//   3. linhas e colunas cheias no volante 5×5 (desenhos no cartão)

const SIDE = 5;

/** [repetidas do anterior, pares consecutivos, linhas+colunas cheias]. */
export const drawFeatures = (draw: number[], prev: number[]): number[] => {
  const has = new Set(draw);
  const before = new Set(prev);
  const repeats = draw.filter((n) => before.has(n)).length;
  const pairs = draw.filter((n) => has.has(n + 1)).length;
  let lines = 0;
  for (let i = 0; i < SIDE; i++) {
    const row = Array.from({ length: SIDE }, (_, j) => i * SIDE + j + 1);
    const col = Array.from({ length: SIDE }, (_, j) => j * SIDE + i + 1);
    if (row.every((n) => has.has(n))) lines++;
    if (col.every((n) => has.has(n))) lines++;
  }
  return [repeats, pairs, lines];
};

export interface RidgeModel { coef: number[]; mx: number[]; my: number }

/** Ridge com intercepto livre (centraliza x e y no treino). Sem linhas → modelo nulo. */
export const fitRidge = (rows: { x: number[]; y: number }[], lambda: number): RidgeModel => {
  if (rows.length === 0) return { coef: [], mx: [], my: 0 };
  const p = rows[0].x.length;
  const mx = Array.from({ length: p }, (_, j) => rows.reduce((a, r) => a + r.x[j], 0) / rows.length);
  const my = rows.reduce((a, r) => a + r.y, 0) / rows.length;
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? lambda : 0)));
  const b = new Array(p).fill(0);
  for (const { x, y } of rows) {
    const c = x.map((v, j) => v - mx[j]);
    for (let i = 0; i < p; i++) {
      b[i] += c[i] * (y - my);
      for (let j = 0; j < p; j++) A[i][j] += c[i] * c[j];
    }
  }
  return { coef: solve(A, b), mx, my };
};

export const predictRidge = (m: RidgeModel, x: number[]): number =>
  m.my + m.coef.reduce((a, c, j) => a + c * (x[j] - m.mx[j]), 0);
