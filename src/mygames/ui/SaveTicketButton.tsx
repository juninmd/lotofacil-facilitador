import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import { browserMyGames } from '../store';

/** Guarda o palpite em "Meus jogos" para o próximo concurso. */
/** `primary` quando salvar é a ação principal do bloco (palpite recém-gerado). */
const SaveTicketButton: React.FC<{ lottery: string; numbers: number[]; label: string; nextContest: number | null; primary?: boolean }> = ({ lottery, numbers, label, nextContest, primary = false }) => {
  // Chave por concurso + dezenas: um palpite novo não herda o "✓ Salvo" do anterior.
  const key = `${nextContest}:${numbers.join(',')}`;
  const [saved, setSaved] = useState<string | null>(null);
  const store = browserMyGames(lottery);
  if (!store || nextContest === null) return null;
  const save = () => { store.add(numbers, label, nextContest); setSaved(key); };
  return (
    <Button variant={primary ? 'primary' : 'ghost'} appearance={primary ? 'solid' : 'outline'} onClick={save} aria-live="polite">
      {saved === key ? `✓ Salvo para o concurso ${nextContest}` : '☆ Salvar em Meus jogos'}
    </Button>
  );
};

export default SaveTicketButton;
