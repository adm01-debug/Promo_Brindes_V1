// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-183: sem manifesto nem ícone de toque, "adicionar à tela inicial" gera um
// atalho sem nome e sem ícone; e uma única cor de tema clara briga com o tema
// escuro do aparelho.
const html = readFileSync('index.html', 'utf8');
const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  theme_color: string;
  background_color: string;
  icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
};
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: Array<{ source: string; destination: string }> };

describe('manifesto de aplicativo (N-183)', () => {
  it('o documento referencia o manifesto e o ícone de toque', () => {
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toMatch(/<link rel="apple-touch-icon" sizes="180x180" href="\/icons\/apple-touch-icon\.png" \/>/);
  });

  it('declara a cor de tema por esquema de cor, não uma só clara', () => {
    expect(html).toMatch(/name="theme-color" content="#f5f2ea" media="\(prefers-color-scheme: light\)"/);
    expect(html).toMatch(/name="theme-color" content="#151816" media="\(prefers-color-scheme: dark\)"/);
    expect(html).toMatch(/<meta name="color-scheme" content="light dark" \/>/);
  });

  it('tem nome, início, modo de exibição e cores', () => {
    expect(manifest.name).toContain('Promo Brindes');
    expect(manifest.short_name).toBe('Promo Brindes');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/);
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('traz os ícones exigidos para instalar e um maskable, todos publicados', () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png');
      expect(existsSync(`public${icon.src}`)).toBe(true);
    }
    expect(existsSync('public/icons/apple-touch-icon.png')).toBe(true);
  });

  it('o arquivo do manifesto e a pasta de ícones não caem na página de não encontrada', () => {
    const catchAll = vercel.rewrites.find((rewrite) => rewrite.destination === '/api/not-found');
    expect(catchAll?.source).toContain('manifest\\.webmanifest$');
    expect(catchAll?.source).toContain('icons/');
  });
});
