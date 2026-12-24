import { MAX_TICKETS, type Ticket, type TicketInput } from './store';

// Backup em JSON dos jogos de uma loteria. Entrada não confiável: o arquivo pode
// ter sido editado à mão ou vir de outra loteria/versão, então tudo é validado.

export const BACKUP_FORMAT = 'lotofacil-facilitador/mygames';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 256 * 1024;
export const MAX_LABEL_LENGTH = 80;

export interface BackupVolante { n: number; minMarks: number; maxMarks: number }
export type BackupImport = { tickets: TicketInput[] } | { error: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Serializa os jogos da loteria com metadados do formato para reimportar depois. */
export const serializeBackup = (lottery: string, tickets: Ticket[], now: string): string =>
  JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    lottery,
    exportedAt: now,
    tickets: tickets.map(({ numbers, label, savedAt, firstContest }) => ({ numbers, label, savedAt, firstContest })),
  }, null, 2);

const validateTicket = (raw: unknown, index: number, form: BackupVolante, now: string): TicketInput | string => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return `Jogo ${index}: formato inválido.`;
  const t = raw as Record<string, unknown>;
  if (typeof t.label !== 'string' || !t.label.trim() || t.label.trim().length > MAX_LABEL_LENGTH) return `Jogo ${index}: rótulo inválido.`;
  if (!Number.isInteger(t.firstContest) || (t.firstContest as number) < 1 || (t.firstContest as number) > 99_999_999) return `Jogo ${index}: concurso inválido.`;
  if (!Array.isArray(t.numbers) || !t.numbers.every((n) => Number.isInteger(n))) return `Jogo ${index}: dezenas inválidas.`;
  const numbers = t.numbers as number[];
  if (numbers.length < form.minMarks || numbers.length > form.maxMarks) {
    const range = form.minMarks === form.maxMarks ? `exatamente ${form.minMarks}` : `de ${form.minMarks} a ${form.maxMarks}`;
    return `Jogo ${index}: marque ${range} dezenas.`;
  }
  if (new Set(numbers).size !== numbers.length) return `Jogo ${index}: dezena repetida.`;
  if (numbers.some((n) => n < 1 || n > form.n)) return `Jogo ${index}: dezena fora do volante (1 a ${form.n}).`;
  const savedAt = typeof t.savedAt === 'string' && ISO_DATE.test(t.savedAt) && Number.isFinite(Date.parse(t.savedAt)) ? t.savedAt : now;
  return {
    numbers: [...numbers].sort((a, b) => a - b),
    label: t.label.trim(),
    firstContest: t.firstContest as number,
    savedAt,
  };
};

/** Lê e valida um arquivo de backup. Rejeita o arquivo inteiro se qualquer jogo for inválido. */
export const parseBackup = (text: string, lottery: string, form: BackupVolante, now: string): BackupImport => {
  if (text.length > MAX_BACKUP_BYTES) return { error: 'Arquivo de backup muito grande (máximo 256 KB).' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: 'Arquivo de backup inválido: não é um JSON válido.' };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'Arquivo de backup inválido.' };
  const b = raw as Record<string, unknown>;
  if (b.format !== BACKUP_FORMAT || b.version !== BACKUP_VERSION) return { error: 'Este arquivo não é um backup do Meus jogos compatível.' };
  if (b.lottery !== lottery) return { error: 'Este backup é de outra loteria.' };
  if (!Array.isArray(b.tickets) || b.tickets.length === 0) return { error: 'O backup não contém jogos.' };
  if (b.tickets.length > MAX_TICKETS) return { error: `O backup tem mais de ${MAX_TICKETS} jogos.` };
  const tickets: TicketInput[] = [];
  for (const [i, item] of b.tickets.entries()) {
    const ticket = validateTicket(item, i + 1, form, now);
    if (typeof ticket === 'string') return { error: ticket };
    tickets.push(ticket);
  }
  return { tickets };
};
