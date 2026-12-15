import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { fallbackPageShell, renderPageShell, type PublicPageMetadata } from './_lib/pageShell.js';
import { configuredSiteOrigin, loadAppShell } from './_lib/publicProductPage.js';
import { decryptPresentToken, type PresentTokenPayload } from '../shared/presentToken.js';
import { presentTokenSecret } from './_lib/presentTokenSecret.js';
import { SITE_NAME } from '../shared/siteName.js';

/**
 * Z-290: a pagina do presente que abre pelo QR impresso na caixa do kit.
 *
 * O HTML sai pronto do servidor com o nome da campanha, a mensagem e as pecas,
 * porque quem abre o QR vem de uma caixa, muitas vezes em rede ruim. Nada do
 * recebedor e guardado: o envelope do token e o unico dado da rota e ele nao
 * deixa rastro (nem contador, nem identificador). Sem segredo configurado ou
 * com envelope adulterado, o link responde 404 amigavel e `noindex`.
 *
 * A rota nao publica motivo, verba nem o restante da selecao de quem comprou:
 * o envelope so carrega o que a pagina mostra.
 */

interface PresentRequest extends ApiRequest {
  query?: Record<string, string | string[] | undefined>;
}

interface PresentResponse extends ApiResponse {
  status(code: number): PresentResponse;
  send(body: string): void;
}

const CACHE_CONTROL = 'public, s-maxage=300, stale-while-revalidate=600';

function queryText(request: PresentRequest, name: string): string {
  const raw = request.query?.[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' ? value.trim() : '';
}

function tokenOf(request: PresentRequest): string {
  return queryText(request, 'token');
}

function notFoundMetadata(): PublicPageMetadata {
  return {
    title: `Presente nao encontrado | ${SITE_NAME}`,
    description: 'Este QR nao abre mais um presente. Peca o link de novo para quem mandou o kit.',
    canonicalUrl: `${configuredSiteOrigin()}/404`,
    imageUrl: `${configuredSiteOrigin()}/images/hero-gen-z-v2.webp`,
    noIndex: true,
  };
}

function imageUrlFor(origin: string, image: string | undefined): string {
  if (!image) return `${origin}/images/hero-gen-z-v2.webp`;
  return /^https:\/\//.test(image) ? image : `${origin}${image}`;
}

function metadataFor(token: string, payload: PresentTokenPayload): PublicPageMetadata {
  const origin = configuredSiteOrigin();
  const total = payload.i.length;
  return {
    title: `${payload.c} | Presente da Promo Brindes`,
    description: payload.m
      ? `${payload.c}: ${payload.m}`
      : `Um kit com ${total} ${total === 1 ? 'peca' : 'pecas'} preparado pela Promo Brindes para ${payload.c}.`,
    canonicalUrl: `${origin}/presente/${token}`,
    // K03: o cartao mostra a primeira peca do kit; sem imagem no envelope, a capa do site.
    imageUrl: imageUrlFor(origin, payload.i[0]?.i),
    noIndex: true,
  };
}

export default async function handler(request: PresentRequest, response: PresentResponse) {
  if (request.method && !['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    response.status(405).send('Method Not Allowed');
    return;
  }
  const token = tokenOf(request);
  const payload = token ? await decryptPresentToken(token, { secret: presentTokenSecret() }) : null;
  if (queryText(request, 'format') === 'json') {
    // A pagina React le o mesmo envelope por aqui: a chave continua so no
    // servidor e o navegador recebe apenas o que a tela mostra.
    response.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (!payload) {
      response.status(404).json({ error: 'present_not_found' });
      return;
    }
    response.status(200).json({ present: payload });
    return;
  }
  const metadata = payload ? metadataFor(token, payload) : null;
  response.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  if (!metadata) {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.status(404).send(request.method === 'HEAD' ? '' : renderPageShell(await loadAppShell(), notFoundMetadata()));
    return;
  }
  try {
    const shell = await loadAppShell();
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    // K03: a CDN guarda o HTML por token por 5 minutos; o QR nao circula como o link.
    response.setHeader('Cache-Control', CACHE_CONTROL);
    response.status(200).send(request.method === 'HEAD' ? '' : renderPageShell(shell, metadata));
  } catch {
    // Sem shell, o aviso de erro precisa sair sem `loadAppShell` (a causa da falha).
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Retry-After', '60');
    response.status(503).send(request.method === 'HEAD' ? '' : fallbackPageShell({ ...metadata, noIndex: true }));
  }
}