import { fitPopularity } from '../utils/popularity';
import { fitShareModel, type ShareModel } from '../utils/sharePopularity';
import { loadBundled } from './history';

// β de popularidade ajustado uma vez no histórico embutido; usado pelo VPE-R e pelo medidor de disputa.
let model: Promise<number[]> | null = null;
export const loadPopularity = (): Promise<number[]> =>
  (model ??= loadBundled().then(fitPopularity).catch((e) => { model = null; throw e; }));

// Modelo com forma (rodada 6): usado pelo VPE-R em jogos de 15 dezenas.
let shareModel: Promise<ShareModel> | null = null;
export const loadShareModel = (): Promise<ShareModel> =>
  (shareModel ??= loadBundled().then(fitShareModel).catch((e) => { shareModel = null; throw e; }));
