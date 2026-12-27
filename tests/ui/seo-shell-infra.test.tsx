import { BUSINESS_CLOSE_HOUR, BUSINESS_OPEN_HOUR } from '../../shared/businessHours';
import { COMMERCIAL_OPENING_HOURS } from '../../src/lib/contactChannels';
import { cleanup, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import siteHandler from '../../api/site-page.js';
import notFoundHandler from '../../api/not-found.js';
import { fallbackPageShell, renderPageShell } from '../../api/_lib/pageShell.js';
import { Seo } from '../../src/components/Seo';

const ORIGIN = 'https://promo-brindes-v1.vercel.app';
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const meta = (root: ParentNode, key: string) =>
  root.querySelector<HTMLMetaElement>(`meta[property="${key}"], meta[name="${key}"]`)?.content ?? null;

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); },
    status(code: number) { result.statusCode = code; return response; },
    send(body: string) { result.body = body; },
  };
  return { result, response };
}

async function sitePage(query: Record<string, string>) {
  const { result, response } = responseDouble();
  await siteHandler({ method: 'GET', query }, response);
  return result;
}

// O index.html é o app shell real (o build só troca os assets); o fixture de
// teste não tem as tags novas, então aqui o shell é o próprio documento base.
const indexShell = read('index.html').replace('<script type="module" src="/src/main.tsx"></script>', '<script type="module" src="/assets/app.js"></script>');

beforeEach(() => {
  vi.stubEnv('SITE_TEST_APP_SHELL', '1');
  vi.stubEnv('VITE_PUBLIC_URL', ORIGIN);
});
afterEach(() => {
  cleanup();
  document.head.innerHTML = '';
  vi.unstubAllEnvs();
});

describe('E-135: barra final redireciona em vez de cair no 404', () => {
  it('vercel.json declara trailingSlash: false', () => {
    expect((JSON.parse(read('vercel.json')) as { trailingSlash?: boolean }).trailingSlash).toBe(false);
  });
});

describe('E-137: robots bloqueia o caminho das funções', () => {
  // Regra mais longa vence (como no Google); empate favorece Allow.
  function allowed(robots: string, path: string): boolean {
    const rules = robots.split('\n').map((line) => line.trim()).flatMap((line) => {
      const match = /^(Allow|Disallow):\s*(\S*)$/i.exec(line);
      return match?.[1] && match[2] !== undefined ? [{ allow: match[1].toLowerCase() === 'allow', path: match[2] }] : [];
    }).filter((rule) => rule.path && path.startsWith(rule.path));
    rules.sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
    return rules[0]?.allow ?? true;
  }

  it('exige Disallow: /api/ e mantém as rotas públicas liberadas', () => {
    const robots = read('public/robots.txt');
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
    expect(allowed(robots, '/api/site-page?page=catalogo')).toBe(false);
    for (const path of ['/catalogo', '/', '/produto/squeeze', '/ideias/eventos', '/sitemap.xml']) {
      expect(allowed(robots, path), path).toBe(true);
    }
  });
});

describe('E-139: dado da organização no documento servido', () => {
  it('o shell servido mantém o JSON-LD da organização com logotipo, perfis e contato', async () => {
    const html = renderPageShell(indexShell, { title: 'Contato | Promo Brindes', description: 'x', canonicalUrl: `${ORIGIN}/contato`, imageUrl: `${ORIGIN}/images/hero-gen-z-v2.webp` });
    const organization = JSON.parse(parse(html).getElementById('organization-json-ld')?.textContent || '{}') as Record<string, unknown>;
    expect(organization['@type']).toBe('Organization');
    expect(organization.logo).toBe(`${ORIGIN}/brand/promo-brindes-logo-v2-800.webp`);
    expect(organization.sameAs).toEqual(expect.arrayContaining(['https://instagram.com/promobrindesBR']));
    expect((organization.contactPoint as Record<string, unknown>)['@type']).toBe('ContactPoint');
  });

  it('o JSON-LD da organização diz o horário comercial do atendimento', async () => {
    const html = renderPageShell(indexShell, { title: 'Contato | Promo Brindes', description: 'x', canonicalUrl: `${ORIGIN}/contato`, imageUrl: `${ORIGIN}/images/hero-gen-z-v2.webp` });
    const organization = JSON.parse(parse(html).getElementById('organization-json-ld')?.textContent || '{}') as Record<string, unknown>;
    const hours = organization.openingHoursSpecification as Record<string, unknown>;
    expect(hours['@type']).toBe('OpeningHoursSpecification');
    expect(hours.dayOfWeek).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
    const [abre, fecha] = [BUSINESS_OPEN_HOUR, BUSINESS_CLOSE_HOUR].map((hora) => `${String(hora).padStart(2, '0')}:00`);
    expect([hours.opens, hours.closes]).toEqual([abre, fecha]);
    // O mesmo horário em todo texto fixo que robô lê: um não pode contradizer o outro.
    expect(indexShell).toContain(`Mo-Fr ${abre}-${fecha}`);
    expect(indexShell).not.toContain('09:00');
    expect(readFileSync('public/llms.txt', 'utf8')).toContain(`segunda a sexta, ${abre}–${fecha}`);
    expect(COMMERCIAL_OPENING_HOURS).toBe(`Mo-Fr ${abre}-${fecha}`);
    expect(organization.telephone).toBe('+55 11 4637-5517');
  });

  it('a agenda de datas deriva a URL da configuração', () => {
    const source = read('src/pages/CommemorativeDatesPage.tsx');
    expect(source).not.toContain('https://promo-brindes-v1.vercel.app');
    expect(source).toContain('`${publicSiteOrigin()}/datas-comemorativas');
    expect(read('src/pages/HomePage.tsx')).not.toContain("'@type': 'Organization'");
  });
});

describe('E-140: metadados de compartilhamento completos e iguais nos dois lados', () => {
  it('documento base declara dimensões, texto alternativo e campos do X/Twitter', () => {
    const head = parse(read('index.html')).head;
    expect(meta(head, 'og:image:width')).toBe('1672');
    expect(meta(head, 'og:image:height')).toBe('941');
    expect(meta(head, 'og:image:alt')).toBeTruthy();
    for (const key of ['twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt']) expect(meta(head, key), key).toBeTruthy();
  });

  it('ficha de produto: tipo product, sem dimensões inventadas, com alt e X/Twitter', () => {
    const image = 'https://cdn.example.test/squeeze.webp';
    const head = parse(renderPageShell(indexShell, { title: 'Squeeze | Promo Brindes', description: 'Squeeze térmico.', canonicalUrl: `${ORIGIN}/produto/squeeze`, imageUrl: image })).head;
    expect(meta(head, 'og:type')).toBe('product');
    expect(meta(head, 'og:image:width')).toBeNull();
    expect(meta(head, 'og:image:height')).toBeNull();
    expect(meta(head, 'og:image:alt')).toBe('Squeeze | Promo Brindes');
    expect(meta(head, 'twitter:title')).toBe('Squeeze | Promo Brindes');
    expect(meta(head, 'twitter:description')).toBe('Squeeze térmico.');
    expect(meta(head, 'twitter:image')).toBe(image);

    render(<Seo title="Squeeze" description="Squeeze térmico." path="/produto/squeeze" image={image} />);
    for (const key of ['og:type', 'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt']) {
      expect(meta(document.head, key), key).toBe(meta(head, key));
    }
  });

  it.each([
    ['catalogo', { page: 'catalogo' }, '/catalogo', undefined, ['1672', '941']],
    ['coleção', { page: 'catalogos', colecao: 'onboarding-com-cultura' }, '/catalogos?colecao=onboarding-com-cultura', '/images/og/colecao-onboarding-com-cultura.png', ['1200', '630']],
  ] as const)('%s: shell e hidratação declaram as mesmas dimensões', async (_label, query, path, image, [width, height]) => {
    const head = parse((await sitePage(query)).body).head;
    expect(meta(head, 'og:type')).toBe('website');
    expect(meta(head, 'og:image:width')).toBe(width);
    expect(meta(head, 'og:image:height')).toBe(height);
    render(<Seo path={path} image={image} />);
    expect(meta(document.head, 'og:image:width')).toBe(width);
    expect(meta(document.head, 'og:image:height')).toBe(height);
  });
});

describe('E-141: página não indexável sem canonical nem og:url', () => {
  it('404 servido não publica canonical nem URL de compartilhamento', async () => {
    const { result, response } = responseDouble();
    await notFoundHandler({ method: 'GET' }, response);
    expect(result.statusCode).toBe(404);
    const head = parse(result.body).head;
    expect(meta(head, 'robots')).toBe('noindex,nofollow');
    expect(head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(meta(head, 'og:url')).toBeNull();
  });

  it('shell de reserva e hidratação também não publicam', () => {
    const fallback = parse(fallbackPageShell({ title: 'x', description: 'y', canonicalUrl: `${ORIGIN}/404`, imageUrl: '', noIndex: true })).head;
    expect(fallback.querySelector('link[rel="canonical"]')).toBeNull();

    const { rerender } = render(<Seo title="Catálogo" path="/catalogo" />);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${ORIGIN}/catalogo`);
    rerender(<Seo title="Página não encontrada" path="/404" noIndex />);
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(meta(document.head, 'og:url')).toBeNull();
  });
});

/** Z-021: shell com conteúdo de servidor não usa `<noscript>`. */
function readableBody(document: Document): Element {
  return document.getElementById('server-content') ?? parse(document.querySelector('noscript')?.innerHTML || '');
}

describe('E-142: corpo do shell com texto para rastreador sem JavaScript', () => {
  it.each([
    [{ page: 'catalogo' }, 'Produtos'],
    [{ page: 'sobre' }, 'Como trabalhamos'],
    [{ page: 'ideia', topic: 'eventos' }, 'Eventos que continuam depois da credencial.'],
  ])('%o', async (query) => {
    const document = parse((await sitePage(query)).body);
    const title = document.querySelector('title')?.textContent || '';
    // Z-021/Z-022: rota com conteúdo de servidor entrega o texto dentro do
    // #root; as demais ainda usam <noscript>. Nos dois casos o rastreador lê o
    // mesmo título, a mesma descrição e uma saída para o catálogo.
    const body = readableBody(document);
    expect(body.querySelector('h1')?.textContent).toBe(title.replace(/ \| Promo Brindes$/, ''));
    expect(body.querySelector('p')?.textContent).toBe(meta(document.head, 'description'));
    expect(body.querySelector('a[href^="/catalogo"]')).not.toBeNull();
  });

  it('documento base (/) também traz título, descrição e link', () => {
    const document = parse(read('index.html'));
    const fallback = parse(document.querySelector('noscript')?.innerHTML || '');
    expect(fallback.querySelector('h1')?.textContent).toBeTruthy();
    expect(fallback.querySelector('a[href="/catalogo"]')).not.toBeNull();
    expect(document.getElementById('root')?.innerHTML).toBe('');
  });
});
