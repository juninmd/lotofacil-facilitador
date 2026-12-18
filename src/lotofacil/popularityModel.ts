import { fitPopularity } from '../utils/popularity';
import { loadBundled } from './history';

// β de popularidade ajustado uma vez no histórico embutido; usado pelo VPE-R e pelo medidor de disputa.
let model: Promise<number[]> | null = null;
export const loadPopularity = (): Promise<number[]> =>
  (model ??= loadBundled().then(fitPopularity).catch((e) => { model = null; throw e; }));
