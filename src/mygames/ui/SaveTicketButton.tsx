import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import { browserMyGames } from '../store';

/** Guarda o palpite em "Meus jogos" para o próximo concurso. */
const SaveTicketButton: React.FC<{ lottery: string; numbers: number[]; label: string; nextContest: number | null }> = ({ lottery, numbers, label, nextContest }) => {
  // Chave por concurso + dezenas: um palpite novo não herda o "✓ Salvo" do anterior.
  const key = `${nextContest}:${numbers.join(',')}`;
  const [saved, setSaved] = useState<string | null>(null);
  const store = browserMyGames(lottery);
  if (!store || nextContest === null) return null;
  const save = () => { store.add(numbers, label, nextContest); setSaved(key); };
  return (
    <Button variant="ghost" size="sm" onClick={save} aria-live="polite">
      {saved === key ? `✓ Salvo para o concurso ${nextContest}` : '☆ Salvar em Meus jogos'}
    </Button>
  );
};

export default SaveTicketButton;
