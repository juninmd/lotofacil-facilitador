import React from 'react';
import {
  Button,
  Card as SonidoCard,
  CardHeader,
  CardTitle,
  ProgressBar,
  Spinner as SonidoSpinner,
  StatTile,
} from '@juninmd/sonido';
import { cssVar } from './dom';

/**
 * Card do app sobre o `Card` do Sonido. `eyebrow` é a seção (texto normal, sem
 * caixa-alta espaçada) e `title` o que o usuário faz ali.
 */
export const Card: React.FC<{ title?: string; eyebrow?: string; children: React.ReactNode; className?: string; aside?: React.ReactNode; id?: string }> = ({ title, eyebrow, children, className = '', aside, id }) => (
  <SonidoCard id={id} as="section" surface="glass" padding="md" className={`animate-rise ${className}`}>
    {(title || eyebrow) && (
      <CardHeader className="mb-2 flex-wrap">
        <div className="min-w-0">
          {eyebrow && <p className="mb-0.5 text-xs font-semibold text-accent-fg">{eyebrow}</p>}
          {title && <CardTitle>{title}</CardTitle>}
        </div>
        {aside}
      </CardHeader>
    )}
    {children}
  </SonidoCard>
);

/** `StatTile` do Sonido: valor pode ser texto formatado (R$, %, etc.). */
export const Stat: React.FC<{ label: string; value: React.ReactNode; tone?: 'default' | 'gain' | 'loss' | 'warn'; sub?: string }> = ({ label, value, tone = 'default', sub }) => {
  const sonidoTone = {
    default: 'neutral',
    gain: 'success',
    loss: 'danger',
    warn: 'warning',
  } as const;
  return <StatTile label={label} value={value} hint={sub} tone={sonidoTone[tone]} className="lc-stat" />;
};

/** Barra de progresso acessível (0..1) — `ProgressBar` do Sonido; `tone` troca só a cor da barra. */
export const Meter: React.FC<{ value: number; label: string; tone?: 'accent' | 'gain' | 'neutral' }> = ({ value, label, tone = 'accent' }) => (
  <ProgressBar value={value} label={label} size="sm" tone="accent" className={`lc-meter lc-meter--${tone}`} />
);

export const Spinner: React.FC<{ size?: number }> = ({ size = 16 }) => <SonidoSpinner size={size} />;

/** Nota fixa (explicação, aviso de honestidade). Mensagens que mudam usam o `Alert` do Sonido. */
export const Callout: React.FC<{ tone?: 'info' | 'warn'; children: React.ReactNode }> = ({ tone = 'info', children }) => (
  <p className={`lc-note ${tone === 'warn' ? 'lc-note--warn' : ''}`}>{children}</p>
);

/** Rótulo pequeno de um bloco (no lugar do caixa-alta espaçado de antes). */
export const Label: React.FC<{ children: React.ReactNode; className?: string; id?: string }> = ({ children, className = '', id }) => (
  <p id={id} className={`text-xs font-medium text-fg-dim ${className}`}>{children}</p>
);

/** Faixas de acerto lado a lado (11 a 15 pontos, ≥ 11…): número grande, rótulo embaixo. */
export const TierRow: React.FC<{ items: { value: React.ReactNode; label: string }[] }> = ({ items }) => (
  <dl className="grid grid-cols-5 gap-2 text-center">
    {items.map((it) => (
      <div key={it.label} className="flex flex-col-reverse rounded-xl border border-line bg-well px-1 py-2.5">
        <dt className="text-xs text-fg-dim">{it.label}</dt>
        <dd className="text-base font-bold tabular-nums text-fg sm:text-lg">{it.value}</dd>
      </div>
    ))}
  </dl>
);

/** Célula do volante colorida pela frequência: `heat` 0 = fria, 1 = quente. */
export const HeatCell: React.FC<{ heat: number; number: string; sub: React.ReactNode; title: string; compact?: boolean }> = ({ heat, number, sub, title, compact = false }) => (
  <div title={title} style={cssVar('--heat', heat)} className={`lc-heat flex aspect-square flex-col items-center justify-center border border-line text-fg ${compact ? 'rounded-lg' : 'rounded-xl'}`}>
    <span className={`font-bold tabular-nums ${compact ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'}`}>{number}</span>
    <span className={`text-xs leading-tight text-fg/80 ${compact ? 'hidden sm:block' : ''}`}>{sub}</span>
  </div>
);


/**
 * Opção de escolha única em duas linhas (algoritmo, dezenas, trevos): o Button do
 * Sonido com `aria-pressed`. `kind="algo"` alinha à esquerda; `"chip"` centraliza o número.
 */
export const Choice: React.FC<{ pressed: boolean; onPick: () => void; title: React.ReactNode; sub: React.ReactNode; kind?: 'algo' | 'chip'; ariaLabel?: string }> = ({ pressed, onPick, title, sub, kind = 'chip', ariaLabel }) => (
  <Button type="button" aria-pressed={pressed} aria-label={ariaLabel} onClick={onPick} size="sm" variant={pressed ? 'primary' : 'ghost'} appearance={pressed ? 'solid' : 'outline'} className={kind === 'algo' ? 'lc-algo' : 'lc-chip min-w-[4.5rem]'}>
    <strong className={kind === 'chip' ? 'text-base font-bold' : undefined}>{title}</strong>
    <span>{sub}</span>
  </Button>
);
