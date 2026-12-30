import source from './volante.js?raw';

export const CAIXA_URL = 'https://www.loteriasonline.caixa.gov.br/silce-web/';

/** `aviso`: o que o volante pede além das dezenas (trevos, mês da sorte) e fica para marcar à mão. */
export interface CaixaGame { dezenas: number[]; aviso?: string }

/** Script autocontido para colar no console do site da Caixa: preenche um jogo por vez. */
export const caixaScript = (loteria: string, total: number, jogos: CaixaGame[]): string => {
  const ordered = jogos.map((j) => ({ ...j, dezenas: [...j.dezenas].sort((a, b) => a - b) }));
  return `(() => {\n${source}\niniciar(${JSON.stringify({ loteria, total, jogos: ordered })});\n})();`;
};
