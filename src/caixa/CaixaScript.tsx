import React, { useState } from 'react';
import { Alert, Button } from '@juninmd/sonido';
import { CAIXA_URL, caixaScript, type CaixaGame } from './script';

/** Copia o script que preenche o volante no site da Caixa e mostra como usar. */
const CaixaScript: React.FC<{ loteria: string; total: number; jogos: CaixaGame[] }> = ({ loteria, total, jogos }) => {
  const script = caixaScript(loteria, total, jogos);
  // O aviso vale só para o script em que se clicou: jogos novos não herdam o "copiado".
  const [last, setLast] = useState<{ script: string; ok: boolean } | null>(null);
  const status = last?.script !== script ? 'idle' : last.ok ? 'copied' : 'failed';
  const copy = async () => {
    try { await navigator.clipboard.writeText(script); setLast({ script, ok: true }); } catch { setLast({ script, ok: false }); }
  };
  return (
    <div className="mt-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="ghost" appearance="outline" onClick={copy}>📋 Copiar script para o site da Caixa</Button>
      </div>
      <div role="status" className="mt-2">
        {status === 'copied' && <Alert tone="success">Script copiado com {jogos.length === 1 ? '1 jogo' : `${jogos.length} jogos`}. Agora cole no site da Caixa.</Alert>}
        {status === 'failed' && <Alert tone="danger">O navegador não deixou copiar. Abra “Ver o script” e copie à mão.</Alert>}
      </div>
      <details className="mt-2 text-sm text-fg-dim" open={status !== 'idle'}>
        <summary className="cursor-pointer rounded-lg py-2 font-semibold text-accent-fg focus-visible:outline-2 focus-visible:outline-brand-2">Como usar (no computador)</summary>
        <ol className="grid list-decimal gap-1 pl-5">
          <li>Entre no <a href={CAIXA_URL} target="_blank" rel="noopener noreferrer" className="text-accent-fg underline">Loterias Online</a> e abra a página de aposta: {loteria}.</li>
          <li>Aperte F12, abra a aba Console, cole e dê Enter. Se o Chrome bloquear, digite o que ele pedir e cole de novo.</li>
          <li>Um painel preenche o primeiro jogo. Confira e clique em “Pôr no carrinho e seguir” para ir ao próximo.</li>
          <li>O pagamento é sempre com você, no site da Caixa.</li>
        </ol>
        <details className="mt-2">
          <summary className="cursor-pointer rounded-lg py-2 focus-visible:outline-2 focus-visible:outline-brand-2">Ver o script</summary>
          <pre tabIndex={0} aria-label="Script" className="max-h-60 overflow-auto rounded-lg border border-line bg-well p-3 text-xs select-all">{script}</pre>
        </details>
      </details>
    </div>
  );
};

export default CaixaScript;
