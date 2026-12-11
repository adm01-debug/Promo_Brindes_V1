import { configuredSiteOrigin } from './_lib/publicProductPage.js';

interface VercelRequest {
  method?: string;
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): VercelResponse;
  send(body: string): void;
}

/**
 * Z-024: o mesmo endereço que o sitemap publica, em vez de um host fixo no
 * arquivo estático. Sem isso um robots de produção apontava para o endereço de
 * outro deployment e o buscador descobria o sitemap errado.
 */
export function robotsBody(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    '# Rotas HTML tambem respondem 200 em /api/* (duplicam as URLs publicas reescritas).',
    'Disallow: /api/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    // Z-023: resumo para agentes de IA que respeitam a convenção llms.txt.
    `# ${origin}/llms.txt`,
    `# ${origin}/llms-full.txt`,
    '',
  ].join('\n');
}

export default function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method && !['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    response.status(405).send('Method Not Allowed');
    return;
  }
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  response.status(200).send(request.method === 'HEAD' ? '' : robotsBody(configuredSiteOrigin()));
}
