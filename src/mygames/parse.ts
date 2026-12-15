const pad = (n: number) => String(n).padStart(2, '0');

/** Dezenas digitadas pelo usuário (jogo feito na lotérica), validadas contra o volante. */
export const parseTicket = (
  text: string,
  { n, minMarks, maxMarks }: { n: number; minMarks: number; maxMarks: number },
): { numbers: number[] } | { error: string } => {
  // Na Lotomania o volante vai de 00 a 99 e o "00" é a dezena 100.
  const raw = (text.match(/\d+/g) ?? []).map((s) => (n === 100 && Number(s) === 0 ? 100 : Number(s)));
  const seen = new Set<number>();
  for (const x of raw) {
    if (x < 1 || x > n) return { error: `A dezena ${x} não existe neste volante (1 a ${n}).` };
    if (seen.has(x)) return { error: `A dezena ${pad(x % 100)} aparece duas vezes.` };
    seen.add(x);
  }
  if (raw.length < minMarks || raw.length > maxMarks) {
    const range = minMarks === maxMarks ? `exatamente ${minMarks}` : `de ${minMarks} a ${maxMarks}`;
    return { error: `Marque ${range} dezenas (você marcou ${raw.length}).` };
  }
  return { numbers: [...seen].sort((a, b) => a - b) };
};
