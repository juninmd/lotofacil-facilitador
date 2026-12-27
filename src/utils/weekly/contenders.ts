import type { LotofacilResult } from '../../game';
import { ALGORITHMS } from '../../algorithms';
import { estimateBias, topByBias } from '../bias/biasModel';
import { eraPredictive, eraTop15, type EraState } from '../bias/eraBocpd';
import { fitPlackettLuce, plTop15 } from '../bias/plackettLuce';
import { fitMapModel, mapScore } from '../displacementMap';
import { sampleK } from '../mc/rng';
import { antiSharePick, fitPopularity } from '../popularity';
import { fitShareModel, leastSharedPick, shapeAwarePick } from '../sharePopularity';
import { generateMax15Game } from '../statistics';
import type { Contender } from './benchmark';

// Quem disputa o benchmark semanal. Regras (ver docs/LEARNINGS.md):
//  - todo gerador do app entra, com a MESMA janela que o app usa (100 concursos);
//  - o VPE do app lê o JSON completo (inclui o futuro no backtest), então aqui
//    ele é recalculado só com o treino, para não haver lookahead;
//  - candidatos novos entram em CANDIDATES e só viram padrão se o z for alto
//    nas duas metades (zOld e zNew) do backtest longo.

const APP_WINDOW = 100;
const SLOW: Record<string, number> = { neuralNet: 25, tensorflow: 25, bilstm: 6 };
const oldestFirst = (train: LotofacilResult[]) => [...train].reverse().map((g) => g.listaDezenas);

/** VPE treinado só com o passado do alvo. `lambda<1` = decaimento por recência. */
export const vpePick = (train: LotofacilResult[], lambda = 1): number[] =>
  topByBias(estimateBias(oldestFirst(train), lambda, false), 15);

/**
 * VPE estável (rodada 2): se o viés é físico e persistente, a dezena boa deve
 * ser boa nas DUAS metades do treino. Nota = menor frequência entre as metades
 * (penaliza quem só brilhou numa época). Empate → frequência total.
 */
export const stablePick = (train: LotofacilResult[]): number[] => {
  const half = Math.floor(train.length / 2);
  const freq = (games: LotofacilResult[]) => {
    const f = new Array(25).fill(0);
    for (const g of games) for (const n of g.listaDezenas) f[n - 1] += 1 / Math.max(1, games.length);
    return f;
  };
  const [a, b, all] = [freq(train.slice(0, half)), freq(train.slice(half)), freq(train)];
  const score = (n: number) => Math.min(a[n - 1], b[n - 1]);
  return Array.from({ length: 25 }, (_, i) => i + 1)
    .sort((x, y) => score(y) - score(x) || all[y - 1] - all[x - 1] || x - y)
    .slice(0, 15)
    .sort((x, y) => x - y);
};

/**
 * VPE pela ordem do sorteio (rodada 3): Plackett–Luce em vez de frequência.
 * Guarda os últimos pesos só como warm start (o ponto fixo não depende dele),
 * para o backtest de ~1.800 alvos não refazer a otimização do zero.
 */
export const plackettLucePicker = () => {
  let last: number[] | undefined;
  return (train: LotofacilResult[]): number[] => {
    last = fitPlackettLuce(train.map((g) => g.ordemSorteio ?? []), last);
    return plTop15(last);
  };
};

/**
 * Consenso VPE + Plackett–Luce (rodada 4): os dois estimam o mesmo peso físico
 * com ruídos diferentes (QUAIS saíram vs EM QUE ORDEM). Soma dos postos (Borda)
 * não tem hiperparâmetro; empate → maior peso PL, depois menor dezena.
 */
export const bordaPicker = () => {
  let wt: number[] | undefined;
  return (train: LotofacilResult[]): number[] => {
    const p = estimateBias(oldestFirst(train), 1, false).probs;
    wt = fitPlackettLuce(train.map((g) => g.ordemSorteio ?? []), wt);
    const rank = (v: number[]) => {
      const r = new Array(25).fill(0);
      Array.from({ length: 25 }, (_, i) => i).sort((a, b) => v[b] - v[a] || a - b).forEach((n, k) => (r[n] = k));
      return r;
    };
    const w = wt;
    const [rv, rp] = [rank(p), rank(w)];
    return Array.from({ length: 25 }, (_, i) => i + 1)
      .sort((a, b) => rv[a - 1] + rp[a - 1] - (rv[b - 1] + rp[b - 1]) || w[b - 1] - w[a - 1] || a - b)
      .slice(0, 15)
      .sort((a, b) => a - b);
  };
};

/**
 * ERA (rodada 5, algoritmo próprio): detecção Bayesiana de mudança de era.
 * Um passe online sobre o histórico dá a previsão de TODO prefixo; o cache só é
 * reaproveitado se o treino for prefixo do que já foi processado (mesmas pontas).
 */
export const eraPicker = () => {
  let seq: LotofacilResult[] = [];
  let state: EraState | undefined;
  return (train: LotofacilResult[]): number[] => {
    const L = train.length;
    const hit = L > 0 && L <= seq.length && seq[L - 1].numero === train[0].numero && seq[0].numero === train[L - 1].numero;
    if (!state || !hit) {
      seq = [...train].reverse();
      state = eraPredictive(seq.map((g) => g.listaDezenas));
    }
    return eraTop15(state.probs[L]);
  };
};

/** VPE-R (rodada 5): núcleo do VPE + fronteira com as dezenas que menos dividem o prêmio. */
export const vpeAntiSharePick = (train: LotofacilResult[]): number[] =>
  antiSharePick(estimateBias(oldestFirst(train), 1, false).probs, fitPopularity(train));

/** VPE-R2 (rodada 6): VPE-R com a forma do jogo (pares consecutivos) no critério de rateio. */
export const vpeShapeSharePick = (train: LotofacilResult[]): number[] =>
  shapeAwarePick(estimateBias(oldestFirst(train), 1, false).probs, fitShareModel(train));

/** VPE-R3 (rodada 7): VPE-R2 com o mapa de deslocamentos do volante no critério de rateio. */
export const vpeMapSharePick = (train: LotofacilResult[]): number[] =>
  leastSharedPick(estimateBias(oldestFirst(train), 1, false).probs, fitMapModel(train), mapScore);

export const randomPick = (): number[] => sampleK(Array.from({ length: 25 }, (_, i) => i + 1), 15, Math.random);

/** Geradores do app (rodada curta: últimos `targets` concursos). */
export const appContenders = (targets: number): Contender[] => [
  { id: 'random (base)', window: APP_WINDOW, targets, run: randomPick },
  { id: 'vpe (histórico todo)', window: Infinity, targets, run: (t) => vpePick(t) },
  // vpe e vpeR leem o JSON completo (lookahead): entram recalculados só com o passado.
  ...ALGORITHMS.filter((a) => a.id !== 'vpe' && a.id !== 'vpeR').map((a) => ({
    id: a.id,
    window: APP_WINDOW,
    targets: Math.min(targets, SLOW[a.id] ?? targets),
    run: (t: LotofacilResult[]) => a.run(t, 15),
  })),
];

/**
 * Estimadores baratos para o backtest longo (`targets` = todos os alvos desde o nº 2001).
 * `freshTargets` = concursos que saíram DEPOIS da escolha do VPE (rodada 1, base até 3738):
 * é a única amostra realmente fora da amostra para o VPE.
 */
/** Referências do teste pareado (backtest longo e amostra nova). */
export const LONG_REF = 'vpe';
export const FRESH_REF = 'vpe (só concursos novos, > 3738)';
export const ERA_ID = 'era (mudança de era, BOCPD)';

export const candidateContenders = (targets: number, freshTargets = 0): Contender[] => [
  { id: 'random (base)', window: APP_WINDOW, targets, run: randomPick },
  { id: LONG_REF, window: Infinity, targets, run: (t) => vpePick(t) },
  { id: 'vpe decay 0.9995', window: Infinity, targets, run: (t) => vpePick(t, 0.9995) },
  { id: 'vpe janela 500', window: 500, targets, run: (t) => vpePick(t) },
  // Rodada 2 (pré-registrados, uma variante cada):
  { id: 'max15 (janela 100)', window: APP_WINDOW, targets, run: (t) => generateMax15Game(t, 15) },
  { id: 'vpe estável (mín. das metades)', window: Infinity, targets, run: stablePick },
  // Rodada 3 (pré-registrados, uma variante cada):
  { id: 'vpe plackett-luce (ordem do sorteio)', window: Infinity, targets, run: plackettLucePicker() },
  // Rodada 4 (pré-registrado, uma variante):
  { id: 'consenso vpe + plackett-luce (Borda)', window: Infinity, targets, run: bordaPicker() },
  // Rodada 5 (pré-registrado, uma variante: H=1/2000, κ=50):
  { id: ERA_ID, window: Infinity, targets, run: eraPicker() },
  { id: 'vpe-r (anti-rateio)', window: Infinity, targets, run: vpeAntiSharePick },
  // Rodada 6 (pré-registrado, uma variante): rateio com dezenas + faixas de pares consecutivos.
  { id: 'vpe-r2 (anti-rateio + forma)', window: Infinity, targets, run: vpeShapeSharePick },
  // Rodada 7 (pré-registrado, uma variante): VPE-R2 com o mapa de deslocamentos do volante.
  { id: 'vpe-r3 (anti-rateio + mapa do volante)', window: Infinity, targets, run: vpeMapSharePick },
  ...(freshTargets > 0
    ? [
        { id: FRESH_REF, window: Infinity, targets: freshTargets, run: (t: LotofacilResult[]) => vpePick(t) },
        { id: 'random (só concursos novos)', window: APP_WINDOW, targets: freshTargets, run: randomPick },
        { id: 'plackett-luce (só concursos novos)', window: Infinity, targets: freshTargets, run: plackettLucePicker() },
        { id: 'era (só concursos novos)', window: Infinity, targets: freshTargets, run: eraPicker() },
      ]
    : []),
];
