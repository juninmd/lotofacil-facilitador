export const TABS = [
  { id: 'generator', label: 'Gerador', icon: '✨' },
  { id: 'montecarlo', label: 'Monte Carlo', icon: '🎲' },
  { id: 'stats', label: 'Estatísticas', icon: '📊' },
  { id: 'odds', label: 'Chances', icon: '🧮' },
  { id: 'search', label: 'Concursos', icon: '🔎' },
  { id: 'mygames', label: 'Meus jogos', icon: '⭐' },
] as const;
export type TabId = (typeof TABS)[number]['id'];

/** As abas do Sonido já fazem isto; a função documenta e testa o contrato WAI-ARIA da navegação (setas circulam, Home/End vão às pontas). */
export function nextTabId(active: TabId, key: string): TabId | null {
  const i = TABS.findIndex((t) => t.id === active);
  if (i < 0) return null;
  const n = TABS.length;
  if (key === 'ArrowRight') return TABS[(i + 1) % n].id;
  if (key === 'ArrowLeft') return TABS[(i - 1 + n) % n].id;
  if (key === 'Home') return TABS[0].id;
  if (key === 'End') return TABS[n - 1].id;
  return null;
}
