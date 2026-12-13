import { pairedZ } from '../bias/evaluate';
import type { ContenderResult } from './benchmark';

// Teste PAREADO contra o VPE (critério pré-registrado na rodada 3): bater o acaso
// não basta para trocar o padrão do app; o candidato precisa ganhar do VPE nos
// MESMOS alvos. A diferença por alvo tem variância bem menor que a de cada um.

export interface PairedRow {
  id: string;
  ref: string;
  targets: number;
  diff: number; // acertos/jogo a mais que a referência
  z: number;
  zOld: number;
  zNew: number;
}

const zOf = (a: number[], b: number[]) => (a.length > 1 ? pairedZ(a, b).z : 0);

/** Pareia cada linha com a referência que tem o mesmo nº de alvos (mesmos concursos). */
export const pairedVsRefs = (rows: ContenderResult[], refIds: string[]): PairedRow[] => {
  const refs = rows.filter((r) => refIds.includes(r.id) && r.hits);
  const out: PairedRow[] = [];
  for (const r of rows) {
    const ref = refs.find((x) => x.targets === r.targets);
    if (!ref || ref.id === r.id || refIds.includes(r.id) || !r.hits || !ref.hits) continue;
    const half = Math.floor(r.hits.length / 2);
    const { diff, z } = pairedZ(r.hits, ref.hits);
    out.push({
      id: r.id,
      ref: ref.id,
      targets: r.targets,
      diff: +diff.toFixed(4),
      z: +z.toFixed(2),
      zNew: +zOf(r.hits.slice(0, half), ref.hits.slice(0, half)).toFixed(2),
      zOld: +zOf(r.hits.slice(half), ref.hits.slice(half)).toFixed(2),
    });
  }
  return out.sort((a, b) => b.diff - a.diff);
};

/** Promove só com z ≥ 2 sobre a referência e sem perder em nenhuma metade. */
export const pairedVerdict = (p: PairedRow): string => {
  if (p.targets < 100) return 'pouco poder';
  if (p.z >= 2 && p.zOld >= 0 && p.zNew >= 0) return '✅ supera a referência';
  if (p.z > 0) return '🟡 à frente, sem prova';
  return '⚪ não supera';
};
