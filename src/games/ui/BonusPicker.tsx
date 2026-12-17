import React from 'react';
import { Choice } from '../../components/ui';
import { formatBRL } from '../../format';
import { ticketCost } from '../rules';
import type { Bonus, GameSpec } from '../spec';

/** Quantos trevos marcar (+Milionária): cada trevo a mais multiplica o custo por C(t,2). */
const BonusPicker: React.FC<{ spec: GameSpec; bonus: Bonus; value: number; quantity: number; onChange: (t: number) => void }> = ({ spec, bonus, value, quantity, onChange }) => {
  const sizes = Array.from({ length: bonus.maxMarks - bonus.minMarks + 1 }, (_, i) => bonus.minMarks + i);
  const id = `${spec.id}-bonus`;
  return (
    <div className="mt-4 border-t border-line pt-4">
      <p id={id} className="mb-2 text-sm font-medium text-fg">{bonus.label.replace(/^./, (c) => c.toUpperCase())} na aposta</p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {sizes.map((t) => {
          const cost = formatBRL(ticketCost(spec, quantity, spec.price, t));
          return (
            <Choice key={t} pressed={value === t} onPick={() => onChange(t)} ariaLabel={`${t} ${bonus.label}, ${cost}`} title={t} sub={cost} />
          );
        })}
      </div>
    </div>
  );
};

export default BonusPicker;
