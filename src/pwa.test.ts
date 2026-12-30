import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const PUBLIC = resolve(process.cwd(), 'public');

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

interface WebManifest {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  lang: string;
  theme_color: string;
  background_color: string;
  icons: ManifestIcon[];
}

describe('PWA', () => {
  it('manifest.webmanifest é válido, usa caminhos relativos e ícones existentes', () => {
    const raw = readFileSync(resolve(PUBLIC, 'manifest.webmanifest'), 'utf-8');
    const manifest = JSON.parse(raw) as WebManifest;

    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('pt-BR');
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);

    const sizes = manifest.icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);

    for (const icon of manifest.icons) {
      const file = icon.src.replace(/^\.\//, '');
      expect(existsSync(resolve(PUBLIC, file)), `ícone ausente: ${icon.src}`).toBe(true);
    }
  });

  it('sw.js existe e trata install, activate e fetch sem cachear requisições não-GET', () => {
    const sw = readFileSync(resolve(PUBLIC, 'sw.js'), 'utf-8');
    expect(sw).toContain("addEventListener('install'");
    expect(sw).toContain("addEventListener('activate'");
    expect(sw).toContain("addEventListener('fetch'");
    expect(sw).toContain("request.method !== 'GET'");
  });

  it('index.html aponta para o manifest e para o ícone de toque da Apple', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(html).toContain('rel="manifest"');
    expect(html).toContain('manifest.webmanifest');
    expect(html).toContain('rel="apple-touch-icon"');
  });
});
