import type { Plugin } from 'vite';

/** A ordem em que as bolas saíram só serve às análises de `src/utils/` que rodam nos testes; o app nunca lê. */
export const slimHistory = (json: string): string =>
  JSON.stringify(JSON.parse(json), (key, value) => (key === 'ordemSorteio' ? undefined : value));

/** Tira do site publicado o que o app não usa. Os arquivos em `src/data/` e os benchmarks não mudam. */
export const slimHistoryPlugin = (): Plugin => ({
  name: 'slim-history',
  apply: 'build',
  enforce: 'pre',
  transform: {
    filter: { id: /\/src\/data\/[a-z]+-history\.json$/ },
    handler: (code) => ({ code: slimHistory(code), map: null }),
  },
});
