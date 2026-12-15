import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import { browserMyGames } from '../store';

/** Guarda o palpite em "Meus jogos" para o próximo concurso. */
const SaveTicketButton: React.FC<{ lottery: string; numbers: number[]; label: string; nextContest: number | null }> = ({ lottery, numbers, label, nextContest }) => {
  const [saved, setSaved] = useState<number | null>(null);
  const store = browserMyGames(lottery);
  if (!store || nextContest === null) return null;
  const save = () => { store.add(numbers, label, nextContest); setSaved(nextContest); };
  return (
    <Button variant="ghost" size="sm" onClick={save} aria-live="polite">
      {saved === nextContest ? `✓ Salvo para o concurso ${nextContest}` : '☆ Salvar em Meus jogos'}
    </Button>
  );
};

export default SaveTicketButton;
