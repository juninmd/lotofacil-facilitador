import React, { useState } from 'react';
import { Button, TextField } from '@juninmd/sonido';

interface GameSearchFormProps {
  onSearch: (gameNumber: string) => void;
  searching: boolean;
}

const GameSearchForm: React.FC<GameSearchFormProps> = ({ onSearch, searching }) => {
  const [gameNumber, setGameNumber] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSearch(gameNumber); }} className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
      <TextField
        id="gameNumberInput"
        label="Número do concurso"
        type="number"
        inputMode="numeric"
        placeholder="Ex.: 2500"
        className="flex-1"
        value={gameNumber}
        onChange={(e) => setGameNumber(e.target.value)}
      />
      <Button type="submit" loading={searching} className="sm:min-w-32">
        {searching ? 'Buscando…' : 'Buscar'}
      </Button>
    </form>
  );
};

export default GameSearchForm;
