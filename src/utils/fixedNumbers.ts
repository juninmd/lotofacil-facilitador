// Dezenas fixas: o usuário escolhe números que sempre entram no palpite e o
// gerador completa o restante com as suas primeiras escolhas, sem repetir.

/** Normaliza as fixas (inteiras, dentro do volante, sem repetição, em ordem). */
export const normalizeFixed = (fixed: number[], poolSize = 25): number[] => {
  const unique = [...new Set(fixed)].sort((a, b) => a - b);
  if (unique.some((n) => !Number.isInteger(n) || n < 1 || n > poolSize)) {
    throw new Error(`Dezenas fixas devem ser inteiras entre 1 e ${poolSize}.`);
  }
  return unique;
};

/**
 * Mantém as fixas no palpite e completa com o que o gerador escolheu, preservando
 * o tamanho da aposta. Devolve uma lista nova, ordenada; não altera as entradas.
 */
export const applyFixedNumbers = (game: number[], fixed: number[], poolSize = 25): number[] => {
  if (game.length === 0) throw new Error('Palpite vazio.');
  const validGame = game.every((n) => Number.isInteger(n) && n >= 1 && n <= poolSize);
  if (!validGame || new Set(game).size !== game.length) throw new Error('Palpite inválido.');
  const picked = normalizeFixed(fixed, poolSize);
  if (picked.length > game.length) {
    throw new Error(`No máximo ${game.length} dezenas fixas para este palpite.`);
  }
  const pickSet = new Set(picked);
  const rest = game.filter((n) => !pickSet.has(n));
  return [...picked, ...rest].slice(0, game.length).sort((a, b) => a - b);
};
