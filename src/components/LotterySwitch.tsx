import React from 'react';
import { Button } from '@juninmd/sonido';
import { LOTTERIES, type LotteryId } from '../lottery';

const LotterySwitch: React.FC<{ value: LotteryId; onChange: (l: LotteryId) => void }> = ({ value, onChange }) => (
  <div role="group" aria-label="Loteria" className="mb-6 flex flex-wrap justify-center gap-2">
    {LOTTERIES.map((l) => (
      <Button key={l.id} type="button" aria-pressed={value === l.id} onClick={() => onChange(l.id)} size="sm" variant={value === l.id ? 'primary' : 'ghost'} appearance={value === l.id ? 'solid' : 'outline'}>
        {l.label}
      </Button>
    ))}
  </div>
);

export default LotterySwitch;
