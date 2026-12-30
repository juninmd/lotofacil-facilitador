import React, { Suspense } from 'react';
import { Alert, Badge, Tabs } from '@juninmd/sonido';
import { Spinner } from './ui';

export interface PageTab<T extends string> { key: T; label: string; icon: string }

interface Props<T extends string> {
  /** Linha curta sobre a loteria (formato da aposta). */
  badge: string;
  title: string;
  lead?: string;
  latest: { numero: number; dataApuracao: string } | null;
  /** Dezenas do último concurso, já desenhadas pela loteria. */
  balls?: React.ReactNode;
  tabs: readonly PageTab<T>[];
  tab: T;
  onTab: (t: T) => void;
  /** Prefixo dos ids: a aba é `${idPrefix}-${key}` e o painel `${idPrefix}-panel-${key}` (contrato do Tabs do Sonido). */
  idPrefix: string;
  tabsLabel: string;
  loading?: string | false;
  error?: string | null;
  notice?: string | null;
  children: React.ReactNode;
}

/**
 * Casca comum das 9 loterias: cabeçalho, último concurso, abas e o painel.
 * Antes eram três cópias (Lotofácil, motor genérico e Super Sete) que já tinham divergido.
 */
function LotteryPage<T extends string>({ badge, title, lead, latest, balls, tabs, tab, onTab, idPrefix, tabsLabel, loading, error, notice, children }: Props<T>) {
  return (
    <>
      <header className="animate-rise mb-8 text-center">
        <Badge tone="violet" dot>{badge}</Badge>
        <h1 className="text-gradient mt-4 text-4xl font-black tracking-tight text-balance sm:text-6xl">{title}</h1>
        {lead && <p className="mx-auto mt-3 max-w-2xl text-sm text-pretty text-fg-dim sm:text-base">{lead}</p>}
        {latest && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center gap-3">
            <p className="flex items-center justify-center gap-2 text-xs text-fg-dim">
              Último concurso <Badge appearance="count" tone="accent">{latest.numero}</Badge> · {latest.dataApuracao}
            </p>
            {balls}
          </div>
        )}
      </header>
      <Tabs
        items={tabs.map((t) => ({ key: t.key, label: t.label, icon: <span aria-hidden className="lc-tab-icon">{t.icon}</span> }))}
        value={tab}
        onChange={onTab}
        label={tabsLabel}
        variant="pill"
        idPrefix={idPrefix}
        hasPanels
        className="lc-tabs mx-auto mb-6 max-w-3xl"
      />
      <div className="mb-4 grid gap-3 empty:hidden">
        {loading && <Alert icon={<Spinner />}>{loading}</Alert>}
        {notice && <Alert tone="warning">{notice}</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}
      </div>
      <main key={tab} id={`${idPrefix}-panel-${tab}`} role="tabpanel" aria-labelledby={`${idPrefix}-${tab}`} tabIndex={0} className="animate-tab rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-2">
        {/* Abas pesadas (Monte Carlo etc.) chegam em chunk próprio na primeira visita. */}
        <Suspense fallback={<p role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-fg-dim"><Spinner /> Carregando…</p>}>{children}</Suspense>
      </main>
    </>
  );
}

export default LotteryPage;
