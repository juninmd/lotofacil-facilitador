// Vários benches escrevem no mesmo relatório. Cada um é dono de uma seção marcada, então
// rodar de novo ou em outra ordem não apaga nem duplica o que os outros escreveram.

const open = (id: string) => `<!-- bench:${id} -->`;
const close = (id: string) => `<!-- /bench:${id} -->`;

/** Troca a seção `id` em `doc`, ou acrescenta no fim se ela ainda não existe. */
export const upsertSection = (doc: string, id: string, body: string): string => {
  const block = `${open(id)}\n${body.trim()}\n${close(id)}`;
  const from = doc.indexOf(open(id));
  const to = doc.indexOf(close(id), from);
  if (from >= 0 && to >= 0) return doc.slice(0, from) + block + doc.slice(to + close(id).length);
  return `${doc.trimEnd()}${doc.trim() ? '\n\n' : ''}${block}\n`;
};
