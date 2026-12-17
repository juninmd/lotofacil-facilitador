import type React from 'react';
import { useEffect } from 'react';

/** Variável CSS por célula (intensidade do dado); a cor em si fica no CSS, nos tokens. */
export const cssVar = (name: string, value: number): React.CSSProperties => ({ [name]: value.toFixed(3) }) as React.CSSProperties;

/** Leva à vista o resultado que acabou de aparecer abaixo do formulário (no celular ele nasce fora da tela). */
export const useReveal = (id: string, key: unknown) => {
  useEffect(() => {
    if (key == null) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [id, key]);
};
