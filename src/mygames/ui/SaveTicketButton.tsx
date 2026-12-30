import React, { useState } from 'react';
import { Button } from '@juninmd/sonido';
import { browserMyGames } from '../store';

/** Guarda um ou mais palpites em "Meus jogos" para o próximo concurso. */
/** `primary` quando salvar é a ação principal do bloco (palpite recém-gerado). */
const SaveTicketButton: React.FC<{ lottery: string; games: number[][]; label: string; nextContest: number | null; primary?: boolean }> = ({ lottery, games, label, nextContest, primary = false }) => {
  // Chave por concurso + dezenas: um palpite novo não herda o "✓ Salvo" do anterior.
  const key = `${nextContest}:${games.map((g) => g.join(',')).join('|')}`;
  const [saved, setSaved] = useState<string | null>(null);
  const store = browserMyGames(lottery);
  if (!store || nextContest === null) return null;
  const many = games.length > 1;
  // De trás para frente: a loja põe o mais novo no topo, e a lista fica na ordem da tela.
  const save = () => { [...games].reverse().forEach((g) => store.add(g, label, nextContest)); setSaved(key); };
  return (
    <Button variant={primary ? 'primary' : 'ghost'} appearance={primary ? 'solid' : 'outline'} onClick={save} aria-live="polite">
      {saved === key ? `✓ ${many ? `${games.length} jogos salvos` : 'Salvo'} para o concurso ${nextContest}` : many ? `☆ Salvar os ${games.length} em Meus jogos` : '☆ Salvar em Meus jogos'}
    </Button>
  );
};

export default SaveTicketButton;
