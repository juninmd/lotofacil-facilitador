// "Meus jogos": apostas guardadas no navegador, uma lista por loteria.
// O armazenamento é injetado (localStorage no app, memória nos testes) e tratado
// como entrada não confiável: o usuário ou uma extensão pode adulterá-lo.

export interface Ticket {
  id: string;
  numbers: number[];
  label: string;
  savedAt: string;
  /** Concurso que a aposta disputa (o próximo depois do último conhecido ao salvar). */
  firstContest: number;
}
export type TicketInput = Omit<Ticket, 'id'>;

export type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;
export interface Deps { now: () => string; newId: () => string }

export const MAX_TICKETS = 50;
const keyOf = (lottery: string) => `lf_mygames_${lottery}`;

const isTicket = (t: unknown): t is Ticket => {
  const x = t as Ticket;
  return !!x && typeof x.id === 'string' && typeof x.label === 'string' && typeof x.savedAt === 'string'
    && Number.isInteger(x.firstContest) && Array.isArray(x.numbers) && x.numbers.length > 0
    && x.numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 100) && new Set(x.numbers).size === x.numbers.length;
};

export const createMyGames = (lottery: string, kv: KeyValue, deps: Deps) => {
  const read = (): Ticket[] => {
    try {
      const parsed: unknown = JSON.parse(kv.getItem(keyOf(lottery)) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter(isTicket) : [];
    } catch {
      return [];
    }
  };
  const write = (list: Ticket[]): void => {
    try { kv.setItem(keyOf(lottery), JSON.stringify(list)); } catch { /* sem armazenamento: a lista vale só nesta visita */ }
  };
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((n, i) => n === b[i]);

  return {
    list: read,
    add: (numbers: number[], label: string, firstContest: number): Ticket => {
      const sorted = [...numbers].sort((a, b) => a - b);
      const list = read();
      const dup = list.find((t) => t.firstContest === firstContest && same(t.numbers, sorted));
      if (dup) return dup;
      const ticket: Ticket = { id: deps.newId(), numbers: sorted, label, savedAt: deps.now(), firstContest };
      write([ticket, ...list].slice(0, MAX_TICKETS));
      return ticket;
    },
    remove: (id: string): void => write(read().filter((t) => t.id !== id)),
    importTickets: (items: TicketInput[]): { added: number; skipped: number } => {
      const existing = read();
      const fresh: Ticket[] = [];
      const seen = new Set(existing.map((t) => `${t.firstContest}:${t.numbers.join(',')}`));
      let skipped = 0;
      for (const item of items) {
        const numbers = [...item.numbers].sort((a, b) => a - b);
        const key = `${item.firstContest}:${numbers.join(',')}`;
        if (seen.has(key)) { skipped++; continue; }
        seen.add(key);
        fresh.push({ id: deps.newId(), numbers, label: item.label, savedAt: item.savedAt, firstContest: item.firstContest });
      }
      if (fresh.length) write([...fresh, ...existing].slice(0, MAX_TICKETS));
      return { added: Math.min(fresh.length, MAX_TICKETS), skipped };
    },
  };
};

export type MyGames = ReturnType<typeof createMyGames>;

/** Instância do navegador; null quando não há localStorage (modo privado restrito, SSR). */
export const browserMyGames = (lottery: string): MyGames | null => {
  if (typeof localStorage === 'undefined') return null;
  return createMyGames(lottery, localStorage, {
    now: () => new Date().toISOString(),
    newId: () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`),
  });
};
