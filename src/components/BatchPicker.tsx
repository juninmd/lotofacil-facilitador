import React from 'react';
import { Choice } from './ui';
import { formatBRL } from '../format';
import { BATCH_SIZES } from '../utils/batch';

/** Quantos jogos gerar de uma vez, com o custo total de cada opção. */
const BatchPicker: React.FC<{ id: string; value: number; unitCost: number; onChange: (count: number) => void }> = ({ id, value, unitCost, onChange }) => (
  <div className="mt-4 border-t border-line pt-4">
    <p id={`${id}-batch`} className="mb-2 text-sm font-medium text-fg">Quantidade de jogos</p>
    <div role="group" aria-labelledby={`${id}-batch`} className="flex flex-wrap gap-2">
      {BATCH_SIZES.map((c) => {
        const cost = formatBRL(c * unitCost);
        return <Choice key={c} pressed={value === c} onPick={() => onChange(c)} ariaLabel={`${c} ${c === 1 ? 'jogo' : 'jogos'}, ${cost} no total`} title={c} sub={cost} />;
      })}
    </div>
  </div>
);

export default BatchPicker;
