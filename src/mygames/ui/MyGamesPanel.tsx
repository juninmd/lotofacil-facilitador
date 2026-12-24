import React, { useMemo, useRef, useState } from 'react';
import { Alert, Button, EmptyState, TextField } from '@juninmd/sonido';
import type { LotofacilResult } from '../../game';
import { Callout, Card } from '../../components/ui';
import { formatBRL } from '../../format';
import { browserMyGames } from '../store';
import { parseTicket } from '../parse';
import { MAX_BACKUP_BYTES, parseBackup, serializeBackup } from '../backup';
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
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const latest = history[0] ?? null;
  const byNumero = useMemo(() => new Map(history.map((g) => [g.numero, g])), [history]);

  const exportBackup = () => {
    if (!tickets.length) return;
    const blob = new Blob([serializeBackup(lottery, tickets, new Date().toISOString())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meus-jogos-${lottery}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupMsg({ ok: true, text: `${tickets.length} jogo(s) exportado(s) em meus-jogos-${lottery}.json.` });
  };

  const importBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !store) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setBackupMsg({ ok: false, text: 'Arquivo de backup muito grande (máximo 256 KB).' });
      return;
    }
    try {
      const parsedBackup = parseBackup(await file.text(), lottery, volante, new Date().toISOString());
      if ('error' in parsedBackup) {
        setBackupMsg({ ok: false, text: parsedBackup.error });
        return;
      }
      const { added, skipped } = store.importTickets(parsedBackup.tickets);
      setTickets(store.list());
      setBackupMsg({ ok: true, text: `${added} jogo(s) importado(s)${skipped ? ` · ${skipped} já existia(m)` : ''}.` });
    } catch {
      setBackupMsg({ ok: false, text: 'Não foi possível ler o arquivo de backup.' });
    }
  };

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
        {store && (
          <div className="mb-3">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost" appearance="outline" onClick={exportBackup} disabled={tickets.length === 0}>⬇ Exportar backup</Button>
              <Button type="button" variant="ghost" appearance="outline" onClick={() => fileRef.current?.click()} disabled={!store}>⬆ Importar backup</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={importBackup} aria-label="Arquivo de backup do Meus jogos" tabIndex={-1} />
            </div>
            <p className="mt-1.5 text-xs text-fg-dim">Leve seus jogos para outro navegador ou guarde uma cópia em arquivo JSON.</p>
            {backupMsg && <div className="mt-2"><Alert tone={backupMsg.ok ? 'success' : 'danger'}>{backupMsg.text}</Alert></div>}
          </div>
        )}
        {!latest && tickets.length > 0 && <Alert>Carregando os concursos para conferir…</Alert>}
        {tickets.length === 0
          ? <EmptyState icon={<span aria-hidden>⭐</span>} title="Seus jogos aparecem aqui" description="Gere um palpite e toque em “☆ Salvar em Meus jogos”, ou digite abaixo o jogo que você fez na lotérica. Quando o concurso sair, o resultado aparece aqui." />
          : <ul className="grid gap-3">{tickets.map((t) => <TicketCard key={t.id} ticket={t} contestOf={(n) => byNumero.get(n) ?? null} latest={latest?.numero ?? null} checker={checker} onRemove={() => remove(t.id)} />)}</ul>}
        <p className="text-xs text-fg-dim">Os jogos ficam só neste navegador.</p>
      </Card>
      <Card eyebrow="Conferir" title="Conferir ou salvar um jogo">
        <form onSubmit={(e) => { e.preventDefault(); check(); }} className="grid gap-3">
          <TextField id={`${lottery}-ticket`} label={`Dezenas (${volante.minMarks === volante.maxMarks ? volante.minMarks : `${volante.minMarks} a ${volante.maxMarks}`})`} inputMode="numeric" placeholder="ex.: 01 02 05 07 …" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!latest}>Conferir no concurso {latest?.numero ?? '…'}</Button>
            {store && <Button type="button" variant="ghost" appearance="outline" onClick={save} disabled={!latest}>☆ Salvar para o {latest ? latest.numero + 1 : '…'}</Button>}
          </div>
        </form>
        {msg && <Alert tone={msg.ok ? 'success' : 'danger'}>{msg.text}</Alert>}
      </Card>
    </div>
  );
};

export default MyGamesPanel;
