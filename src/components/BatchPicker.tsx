import React from 'react';
import { Choice } from './ui';
import { formatBRL } from '../format';
import { BATCH_SIZES } from '../utils/batch';

interface Props {
  id: string;
  value: number;
  unitCost: number;
  onChange: (count: number) => void;
  /** Jogos espalhados ou todos nas melhores dezenas do gerador; sem `onSpread` a escolha não aparece. */
  spread?: boolean;
  onSpread?: (spread: boolean) => void;
}

/** Quantos jogos gerar de uma vez, com o custo total de cada opção, e como montar o lote. */
const BatchPicker: React.FC<Props> = ({ id, value, unitCost, onChange, spread, onSpread }) => (
  <div className="mt-4 border-t border-line pt-4">
    <p id={`${id}-batch`} className="mb-2 text-sm font-medium text-fg">Quantidade de jogos</p>
    <div role="group" aria-labelledby={`${id}-batch`} className="flex flex-wrap gap-2">
      {BATCH_SIZES.map((c) => {
        const cost = formatBRL(c * unitCost);
        return <Choice key={c} pressed={value === c} onPick={() => onChange(c)} ariaLabel={`${c} ${c === 1 ? 'jogo' : 'jogos'}, ${cost} no total`} title={c} sub={cost} />;
      })}
    </div>
    {value > 1 && onSpread && (
      <>
        <p id={`${id}-spread`} className="mb-2 mt-4 text-sm font-medium text-fg">Como montar os jogos</p>
        <div role="group" aria-labelledby={`${id}-spread`} className="grid grid-cols-2 gap-2">
          <Choice pressed={!!spread} onPick={() => onSpread(true)} title="Espalhar" sub="Mais chance de sair algum prêmio" />
          <Choice pressed={!spread} onPick={() => onSpread(false)} title="Concentrar" sub="Todos nas preferidas do algoritmo" />
        </div>
      </>
    )}
  </div>
);

export default BatchPicker;
