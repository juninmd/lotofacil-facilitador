import { fitPopularity } from '../utils/popularity';
import { fitMapModel } from '../utils/displacementMap';
import type { RidgeModel } from '../utils/popularityFeatures';
import { loadBundled } from './history';

// β de popularidade ajustado uma vez no histórico embutido; usado pelo VPE-R e pelo medidor de disputa com 16+ dezenas.
let model: Promise<number[]> | null = null;
export const loadPopularity = (): Promise<number[]> =>
  (model ??= loadBundled().then(fitPopularity).catch((e) => { model = null; throw e; }));

// Modelo com o mapa do volante (rodada 7): VPE-R e medidor de disputa em jogos de 15 dezenas.
let mapModel: Promise<RidgeModel> | null = null;
export const loadMapModel = (): Promise<RidgeModel> =>
  (mapModel ??= loadBundled().then(fitMapModel).catch((e) => { mapModel = null; throw e; }));
