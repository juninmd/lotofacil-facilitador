import { useEffect, useState } from 'react';
import { buildCrowdContext, type CrowdContext } from '../utils/mc/plan';
import type { LotofacilResult } from '../game';

// O histórico completo (com rateios) é pesado: carrega sob demanda, só quando a
// aba Monte Carlo é aberta, e ajusta o modelo de multidão no navegador (~100 ms).
// O resultado fica no módulo: o histórico embutido não muda durante a sessão, então
// voltar à aba não refaz o ajuste (antes, cada visita recalculava tudo).
let resolved: CrowdContext | null = null;
let pending: Promise<CrowdContext> | null = null;

export const loadCrowdContext = (): Promise<CrowdContext> => {
  pending ??= import('../data/lotofacil-history.json')
    .then((m) => (resolved = buildCrowdContext(m.default as unknown as LotofacilResult[])))
    .catch((e) => { pending = null; throw e; });
  return pending;
};

export const useCrowdContext = (enabled: boolean) => {
  const [ctx, setCtx] = useState<CrowdContext | null>(resolved);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled || ctx) return;
    let alive = true;
    loadCrowdContext()
      .then((c) => { if (alive) setCtx(c); })
      .catch((e) => { console.error(e); if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [enabled, ctx]);
  return { ctx, failed };
};
