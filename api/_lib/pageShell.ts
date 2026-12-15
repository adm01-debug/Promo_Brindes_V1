import { SITE_NAME } from '../../shared/siteName.js';
import { ogTypeForPath, socialImageSize } from '../../shared/socialMeta.js';

const DEFAULT_TITLE = 'Promo Brindes | Brindes corporativos personalizados';
const DEFAULT_DESCRIPTION = 'Brindes corporativos personalizados para campanhas, eventos, reconhecimento e relacionamento.';

export interface ServerContentFact {
  label: string;
  value: string;
}

export interface ServerContentSection {
  heading: string;
  text: string;
}

/**
 * Z-021: conteúdo da rota entregue no HTML do servidor, dentro de `#root`. Com
 * JavaScript a aplicação substitui o bloco ao montar; sem JavaScript (robô que
 * não renderiza, `curl`, IA) ele é o texto que a página oferece.
 */
export interface ServerContent {
  heading: string;
  summary: string;
  facts?: ServerContentFact[];
  sections?: ServerContentSection[];
  /** Lista da rota (produtos da home e da curadoria), em `<ul>` no HTML. */
  items?: { name: string; text?: string; href?: string }[];
  links?: { label: string; href: string }[];
}

export interface PublicPageMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
  /** Imagem principal da rota, pré-carregada no HTML (E-116). Só https. */
  preloadImageUrl?: string;
  /** Z-021: substitui o `<noscript>` genérico pelo conteúdo real da rota. */
  serverContent?: ServerContent;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[character] || character);
}

function replaceTag(html: string, expression: RegExp, replacement: string): string {
  return expression.test(html) ? html.replace(expression, replacement) : html;
}

const CANONICAL_TAG = /[ \t]*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?\s*>\n?/i;
const OG_URL_TAG = /[ \t]*<meta\s+property="og:url"\s+content="[^"]*"\s*\/?\s*>\n?/i;

/** Troca o valor da tag; sem ela no shell, acrescenta no <head>; com `null`, remove. */
function upsertMeta(html: string, attribute: 'name' | 'property', key: string, escapedContent: string | null): string {
  const expression = new RegExp(`[ \\t]*<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*\\/?\\s*>\\n?`, 'i');
  if (escapedContent === null) return html.replace(expression, '');
  const tag = `<meta ${attribute}="${key}" content="${escapedContent}" />`;
  if (expression.test(html)) return html.replace(expression, (match) => `${match.match(/^[ \t]*/)?.[0] || ''}${tag}${match.endsWith('\n') ? '\n' : ''}`);
  return html.replace('</head>', () => `  ${tag}\n  </head>`);
}

/**
 * E-142: texto da rota para quem não executa JavaScript (rastreador sem
 * renderização). Fica em <noscript>: com JavaScript o navegador não o exibe e a
 * aplicação ocupa o #root como antes, sem trocar nada na tela.
 */
function withCrawlerContent(html: string, escapedTitle: string, escapedDescription: string): string {
  const heading = escapedTitle.endsWith(` | ${SITE_NAME}`) ? escapedTitle.slice(0, -` | ${SITE_NAME}`.length) : escapedTitle;
  const content = `<noscript><main><h1>${heading}</h1><p>${escapedDescription}</p><p><a href="/catalogo">Explorar o catálogo da ${SITE_NAME}</a></p><p>Ative o JavaScript para explorar o catálogo da ${SITE_NAME}.</p></main></noscript>`;
  const noscript = /<noscript>[\s\S]*?<\/noscript>/i;
  if (noscript.test(html)) return html.replace(noscript, () => content);
  return html.replace(/<div id="root"><\/div>/i, (root) => `${root}\n    ${content}`);
}

function renderServerContent(content: ServerContent): string {
  const parts = [`<h1>${escapeHtml(content.heading)}</h1>`];
  if (content.summary.trim()) parts.push(`<p>${escapeHtml(content.summary)}</p>`);
  if (content.facts?.length) {
    parts.push(`<dl>${content.facts.map((fact) => `<dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd>`).join('')}</dl>`);
  }
  for (const section of content.sections || []) parts.push(`<h2>${escapeHtml(section.heading)}</h2><p>${escapeHtml(section.text)}</p>`);
  const items = content.items || [];
  if (items.length) {
    parts.push(`<ul>${items.map((item) => {
      const label = item.href ? `<a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a>` : escapeHtml(item.name);
      return `<li>${label}${item.text?.trim() ? ` — ${escapeHtml(item.text)}` : ''}</li>`;
    }).join('')}</ul>`);
  }
  const links = content.links || [];
  if (links.length) parts.push(`<p>${links.map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`).join(' · ')}</p>`);
  return `<section id="server-content" aria-label="${escapeHtml(content.heading)}">${parts.join('')}</section>`;
}

/**
 * Z-021: o bloco entra dentro de `#root`, então o React o substitui na montagem
 * e o texto não aparece duas vezes. Shell sem `#root` recebe o bloco antes do
 * `</body>`. O `<noscript>` do shell sai: o bloco já cobre quem não executa JS.
 */
function withServerContent(html: string, content: ServerContent): string {
  if (/<section\s+id="server-content"/i.test(html)) return html;
  const block = renderServerContent(content); html = html.replace(/[ \t]*<noscript>[\s\S]*?<\/noscript>\n?/i, '');
  const emptyRoot = /<div\s+id="root"\s*>\s*<\/div>/i;
  if (emptyRoot.test(html)) return html.replace(emptyRoot, () => `<div id="root">${block}</div>`);
  return html.replace('</body>', () => `${block}\n</body>`);
}

function jsonForScript(value: Record<string, unknown>): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Mantém o app SPA como experiência de navegação, mas entrega a mesma identidade
 * documental já no HTML inicial. Valores vindos do catálogo são escapados antes
 * de entrarem em atributos ou no JSON-LD.
 */
export function renderPageShell(appShell: string, metadata: PublicPageMetadata): string {
  const title = escapeHtml(metadata.title || DEFAULT_TITLE);
  const description = escapeHtml(metadata.description || DEFAULT_DESCRIPTION);
  const canonicalUrl = escapeHtml(metadata.canonicalUrl);
  const imageUrl = escapeHtml(metadata.imageUrl);
  const robots = metadata.noIndex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large';

  let html = appShell;
  html = replaceTag(html, /<title>[^<]*<\/title>/i, `<title>${title}</title>`);
  html = replaceTag(html, /<meta\s+name="description"\s+content="[^"]*"\s*\/?\s*>/i, `<meta name="description" content="${description}" />`);
  html = replaceTag(html, /<meta\s+name="robots"\s+content="[^"]*"\s*\/?\s*>/i, `<meta name="robots" content="${robots}" />`);
  html = replaceTag(html, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?\s*>/i, `<meta property="og:title" content="${title}" />`);
  html = replaceTag(html, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?\s*>/i, `<meta property="og:description" content="${description}" />`);
  html = replaceTag(html, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?\s*>/i, `<meta property="og:url" content="${canonicalUrl}" />`);
  html = replaceTag(html, /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?\s*>/i, `<meta property="og:image" content="${imageUrl}" />`);
  html = replaceTag(html, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?\s*>/i, `<link rel="canonical" href="${canonicalUrl}" />`);
  // E-141: página não indexável não aponta canonical nem URL de compartilhamento para si mesma.
  if (metadata.noIndex) html = html.replace(CANONICAL_TAG, '').replace(OG_URL_TAG, '');
  // E-140: tipo, dimensões e texto alternativo da imagem, e os campos equivalentes do X/Twitter.
  const imageSize = socialImageSize(metadata.imageUrl);
  html = upsertMeta(html, 'property', 'og:type', ogTypeForPath(metadata.canonicalUrl));
  html = upsertMeta(html, 'property', 'og:image:width', imageSize ? String(imageSize.width) : null);
  html = upsertMeta(html, 'property', 'og:image:height', imageSize ? String(imageSize.height) : null);
  html = upsertMeta(html, 'property', 'og:image:alt', title);
  html = upsertMeta(html, 'name', 'twitter:title', title);
  html = upsertMeta(html, 'name', 'twitter:description', description);
  html = upsertMeta(html, 'name', 'twitter:image', imageUrl);
  html = upsertMeta(html, 'name', 'twitter:image:alt', title);
  html = metadata.serverContent ? withServerContent(html, metadata.serverContent) : withCrawlerContent(html, title, description);
  html = html.replace(/<script id="page-json-ld" type="application\/ld\+json">[\s\S]*?<\/script>/i, '');
  // E-111: o pré-carregamento da imagem da home vive estático no index.html; as
  // rotas servidas por este shell não são a home e não podem baixá-la.
  html = html.replace(/[ \t]*<link\s+rel="preload"\s+as="image"[^>]*>\n?/gi, '');
  // E-116: a ficha já conhece a foto principal antes de responder; o navegador
  // começa a baixá-la junto com o documento, sem esperar script e consulta.
  // no-referrer igual ao <img> da galeria, para o pré-carregamento ser reaproveitado.
  if (metadata.preloadImageUrl && /^https:\/\//i.test(metadata.preloadImageUrl)) {
    const preload = `<link rel="preload" as="image" href="${escapeHtml(metadata.preloadImageUrl)}" fetchpriority="high" referrerpolicy="no-referrer" />`;
    html = html.replace('</head>', `  ${preload}\n  </head>`);
  }
  if (metadata.jsonLd) {
    const script = `<script id="page-json-ld" type="application/ld+json">${jsonForScript(metadata.jsonLd)}</script>`;
    html = html.replace('</head>', `  ${script}\n  </head>`);
  }
  return html;
}

export function fallbackPageShell(metadata: PublicPageMetadata): string {
  const title = escapeHtml(metadata.title || DEFAULT_TITLE);
  const description = escapeHtml(metadata.description || DEFAULT_DESCRIPTION);
  const robots = metadata.noIndex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large';
  const body = metadata.serverContent
    ? renderServerContent(metadata.serverContent)
    : `<main><h1>${title}</h1><p>${description}</p></main>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${title}</title><meta name="description" content="${description}" /><meta name="robots" content="${robots}" />${metadata.noIndex ? '' : `<link rel="canonical" href="${escapeHtml(metadata.canonicalUrl)}" />`}</head><body>${body}</body></html>`;
}
