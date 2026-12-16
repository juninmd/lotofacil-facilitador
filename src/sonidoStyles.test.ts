import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// O app importa o CSS do Sonido componente a componente (sonidoStyles.ts).
// Sem este teste, um componente novo entraria sem estilo e só se veria na tela.
const SRC = dirname(fileURLToPath(import.meta.url));
const CSS_DIR = join(SRC, '..', 'node_modules', '@juninmd', 'sonido', 'dist', 'css');

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !name.includes('.test.') ? [path] : [];
  });

const usedComponents = (): Set<string> => {
  const names = new Set<string>();
  for (const file of sourceFiles(SRC)) {
    for (const [, list] of readFileSync(file, 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'@juninmd\/sonido'/g)) {
      for (const raw of list.split(',')) {
        const name = raw.trim().replace(/\s+as\s+\w+$/, '');
        if (name && !name.startsWith('type ')) names.add(name);
      }
    }
  }
  return names;
};

describe('sonidoStyles', () => {
  const imported = readFileSync(join(SRC, 'sonidoStyles.ts'), 'utf8');

  it('imports the CSS of every Sonido component the app renders', () => {
    // Subcomponentes (CardHeader, CardTitle…) não têm arquivo próprio: vêm no CSS do pai.
    const withOwnCss = [...usedComponents()].filter((name) => existsSync(join(CSS_DIR, `${name}.css`)));
    expect(withOwnCss.length).toBeGreaterThan(5);
    for (const name of withOwnCss) expect(imported, `${name}.css`).toContain(`@juninmd/sonido/css/${name}.css'`);
  });

  it('declares the cascade layer order before any Sonido CSS', () => {
    // Sem isto o preflight do Tailwind vence o Sonido e os botões perdem fundo, borda e padding.
    const first = imported.indexOf("import './layers.css'");
    expect(first).toBeGreaterThan(-1);
    expect(first).toBeLessThan(imported.indexOf("@juninmd/sonido/css/"));
    const order = readFileSync(join(SRC, 'layers.css'), 'utf8').match(/@layer ([^;]+);/)?.[1].split(',').map((s) => s.trim()) ?? [];
    expect(order.indexOf('base')).toBeLessThan(order.indexOf('sonido.components'));
    expect(order.indexOf('sonido.motion')).toBeLessThan(order.indexOf('utilities'));
  });

  it('keeps the shared base (tokens, themes, reset) and not the full bundle', () => {
    expect(imported).toContain("@juninmd/sonido/css/base.css'");
    for (const file of sourceFiles(SRC)) expect(readFileSync(file, 'utf8'), file).not.toContain("'@juninmd/sonido/styles.css'");
  });
});
