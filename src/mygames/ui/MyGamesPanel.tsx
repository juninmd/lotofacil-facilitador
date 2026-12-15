import React, { useMemo, useState } from 'react';
import { Button, TextField } from '@juninmd/sonido';
import type { LotofacilResult } from '../../game';
import { Callout, Card } from '../../components/ui';
import { formatBRL } from '../../format';
import { browserMyGames } from '../store';
import { parseTicket } from '../parse';
import TicketCard, { type Checker } from './TicketCard';

interface Props {
  lottery: string;
  volante: { n: number; minMarks: number; maxMarks: number };
  /** Histórico do mais novo ao mais antigo. */
  history: LotofacilResult[];
  checker: Checker;
}

// Aba "Meus jogos": a conferência é automática porque o jogo guarda o concurso que disputa.
const MyGamesPanel: React.FC<Props> = ({ lottery, volante, history, checker }) => {
  const store = useMemo(() => browserMyGames(lottery), [lottery]);
  const [tickets, setTickets] = useState(() => store?.list() ?? []);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const latest = history[0] ?? null;
  const byNumero = useMemo(() => new Map(history.map((g) => [g.numero, g])), [history]);

  const parsed = () => {
    const r = parseTicket(text, volante);
    if ('error' in r) setMsg({ ok: false, text: r.error });
    return 'numbers' in r ? r.numbers : null;
  };
  const check = () => {
    const nums = parsed();
    if (!nums || !latest) return;
    const hits = checker.draws(latest).map((d) => nums.filter((n) => d.includes(n)).length);
    const p = checker.prize(nums, latest);
    setMsg({ ok: true, text: `${hits.join(' e ')} acertos no concurso ${latest.numero}${p === null ? ' · confira o valor na Caixa' : p > 0 ? ` · prêmio de ${formatBRL(p)}` : ' · sem prêmio'}.` });
  };
  const save = () => {
    const nums = parsed();
    if (!nums || !store || !latest) return;
    store.add(nums, 'Jogo digitado', latest.numero + 1);
    setTickets(store.list());
    setMsg({ ok: true, text: `Salvo para o concurso ${latest.numero + 1}.` });
  };
  const remove = (id: string) => { store?.remove(id); setTickets(store?.list() ?? []); };

  return (
    <div className="grid gap-6">
      <Card eyebrow="Meus jogos" title={tickets.length ? `${tickets.length} jogo(s) salvo(s)` : 'Nenhum jogo salvo'}>
        {!store && <Callout tone="warn">Este navegador não deixa salvar dados; os jogos não ficam guardados.</Callout>}
        {!latest && tickets.length > 0 && <p role="status" className="mb-3 text-sm text-violet-300">Carregando os concursos para conferir…</p>}
        {tickets.length === 0
          ? <p className="text-sm text-white/60">Gere um palpite e toque em “☆ Salvar em Meus jogos”, ou digite abaixo o jogo que você fez na lotérica. Quando o concurso sair, o resultado aparece aqui.</p>
          : <ul className="grid gap-3">{tickets.map((t) => <TicketCard key={t.id} ticket={t} contest={byNumero.get(t.firstContest) ?? null} latest={latest?.numero ?? null} checker={checker} onRemove={() => remove(t.id)} />)}</ul>}
        <p className="mt-3 text-xs text-white/45">Os jogos ficam só neste navegador.</p>
      </Card>
      <Card eyebrow="Conferir" title="Conferir ou salvar um jogo">
        <form onSubmit={(e) => { e.preventDefault(); check(); }} className="grid gap-3">
          <TextField id={`${lottery}-ticket`} label={`Dezenas (${volante.minMarks === volante.maxMarks ? volante.minMarks : `${volante.minMarks} a ${volante.maxMarks}`})`} inputMode="numeric" placeholder="ex.: 01 02 05 07 …" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!latest}>Conferir no concurso {latest?.numero ?? '…'}</Button>
            {store && <Button type="button" variant="ghost" onClick={save} disabled={!latest}>☆ Salvar para o {latest ? latest.numero + 1 : '…'}</Button>}
          </div>
        </form>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${msg.ok ? 'text-emerald-200' : 'text-rose-300'}`}>{msg.text}</p>}
      </Card>
    </div>
  );
};

export default MyGamesPanel;
