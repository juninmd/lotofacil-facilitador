import { it, expect } from 'vitest';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { loadHistory } from '../loadHistory.bench';
import { estimateBias, topByBias } from '../bias/biasModel';
import { pairedZ } from '../bias/evaluate';
import { fitPopularity, ticketPopularity } from '../popularity';
import { countHits } from './hitStats';
import { vpeAntiSharePick } from './contenders';

// Benchmark do anti-rateio (rodada 5), walk-forward a partir do concurso 2001:
//   npx vitest run --config vitest.backtest.config.ts src/utils/weekly/antiShare
// Acrescenta a seção ao docs/benchmarks/era-<data>.md (cria se não existir).

const FROM = 2001;
const REFIT = 25; // reajusta β a cada 25 alvos: muda pouco e o ajuste custa 2 M ops

const ratio = (g: { listaRateioPremio: { faixa: number; numeroDeGanhadores: number }[] }) => {
  const w = (f: number) => g.listaRateioPremio.find((r) => r.faixa === f)?.numeroDeGanhadores ?? 0;
  return w(2) > 0 && w(5) > 0 ? Math.log(w(2) / w(5)) : NaN;
};

it('anti-rateio: acertos pareados e popularidade fora da amostra', async () => {
  const all = await loadHistory();
  const targets = all.filter((g) => g.numero >= FROM);
  const hitsV: number[] = [], hitsR: number[] = [], predDraw: number[] = [], realDraw: number[] = [];
  let dPop = 0, beta: number[] = [];
  targets.forEach((target, i) => {
    const train = all.slice(all.indexOf(target) + 1);
    if (i % REFIT === 0) beta = fitPopularity(train);
    const vpe = topByBias(estimateBias([...train].reverse().map((g) => g.listaDezenas), 1, false));
    const r = vpeAntiSharePick(train);
    hitsV.push(countHits(vpe, target.listaDezenas));
    hitsR.push(countHits(r, target.listaDezenas));
    dPop += ticketPopularity(beta, r) - ticketPopularity(beta, vpe);
    const y = ratio(target);
    if (Number.isFinite(y)) { predDraw.push(ticketPopularity(beta, target.listaDezenas)); realDraw.push(y); }
  });
  // Calibração walk-forward: inclinação de y em Σβ previsto (só com o passado).
  const mean = (v: number[]) => v.reduce((a, x) => a + x, 0) / v.length;
  const [mp, mr] = [mean(predDraw), mean(realDraw)];
  let sxy = 0, sxx = 0, syy = 0;
  predDraw.forEach((p, k) => { sxy += (p - mp) * (realDraw[k] - mr); sxx += (p - mp) ** 2; syy += (realDraw[k] - mr) ** 2; });
  const r = sxy / Math.sqrt(sxx * syy), slope = sxy / sxx;
  const half = Math.floor(hitsV.length / 2);
  const pz = (a: number[], b: number[]) => pairedZ(a, b);
  // Alvos vêm do mais novo ao mais antigo: a 1ª metade do array é a recente.
  const [tot, rec, old] = [pz(hitsR, hitsV), pz(hitsR.slice(0, half), hitsV.slice(0, half)), pz(hitsR.slice(half), hitsV.slice(half))];
  const dAvg = dPop / targets.length;
  const lines = [
    '', '## Anti-rateio (VPE-R) — walk-forward desde o 2001', '',
    `| Métrica | Valor |`, '|---|---:|',
    `| Alvos | ${targets.length} |`,
    `| Acertos/jogo VPE → VPE-R | ${mean(hitsV).toFixed(3)} → ${mean(hitsR).toFixed(3)} |`,
    `| Δ acertos (z pareado; antigo / recente) | ${tot.diff.toFixed(3)} (${tot.z.toFixed(2)}; ${old.z.toFixed(2)} / ${rec.z.toFixed(2)}) |`,
    `| Popularidade prevista × ganhadores reais (r; z) | ${r.toFixed(3)}; ${(r * Math.sqrt(realDraw.length)).toFixed(2)} |`,
    `| Calibração (inclinação) | ${slope.toFixed(2)} |`,
    `| Σβ médio VPE-R − VPE | ${dAvg.toFixed(3)} |`,
    `| Ganhadores dividindo 14/15 (calibrado) | ${((Math.exp(slope * dAvg) - 1) * 100).toFixed(1)}% |`,
    '',
  ];
  const file = `docs/benchmarks/era-${new Date().toISOString().slice(0, 10)}.md`;
  (existsSync(file) ? appendFileSync : writeFileSync)(file, lines.join('\n'));
  expect(hitsV.length).toBe(targets.length);
}, 3_600_000);
