import { describe, it, expect } from 'vitest';
import { upsertSection } from './section';

describe('upsertSection', () => {
  it('uma seção escrita depois não apaga a que já estava lá, em qualquer ordem', () => {
    const doc = upsertSection(upsertSection('', 'forma', 'B'), 'era', 'A');
    expect(doc).toContain('\nB\n');
    expect(doc).toContain('\nA\n');
  });

  it('rodar o mesmo bench duas vezes troca a seção em vez de duplicar', () => {
    const once = upsertSection(upsertSection('', 'era', 'velho'), 'forma', 'B');
    const twice = upsertSection(once, 'era', 'novo');
    expect(twice).not.toContain('velho');
    expect(twice).toBe(once.replace('velho', 'novo'));
  });

  it('preserva texto sem marcador e um id que é prefixo de outro', () => {
    const doc = upsertSection('cabeçalho', 'forma-longo', 'L');
    expect(upsertSection(doc, 'forma', 'F')).toMatch(/^cabeçalho[\s\S]*L[\s\S]*F/);
  });
});
