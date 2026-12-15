import { configuredSiteOrigin } from './_lib/publicProductPage.js';
import { catalogPreviews } from './_lib/curatedPagePreviews.js';
import { ideaLandingContent, ideaLandingIds, ideaLandingMeta } from '../shared/ideaLandingPages.js';
import { publicPageMeta } from '../shared/pageMeta.js';
import { catalogCollectionTitle } from '../shared/catalogMeta.js';

interface VercelRequest {
  method?: string;
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): VercelResponse;
  send(body: string): void;
}

const STATIC_PAGES: Array<{ path: string; meta: { title: string; description: string } }> = [
  { path: '/catalogo', meta: publicPageMeta.catalogo },
  { path: '/montar-kit', meta: publicPageMeta.montarKit },
  { path: '/datas-comemorativas', meta: publicPageMeta.datas },
  { path: '/sobre', meta: publicPageMeta.sobre },
  { path: '/contato', meta: publicPageMeta.contato },
  { path: '/orcamento', meta: { title: 'Solicitar orçamento', description: 'Revise sua seleção e envie seu briefing para receber uma proposta personalizada.' } },
];

/**
 * Z-023: versão completa do `llms.txt`, gerada do mesmo conteúdo que as
 * páginas publicam — curadorias, coleções e rotas fixas. Nenhum texto inventado
 * e nenhum preço: o que a rota não afirma, este arquivo também não afirma.
 */
export function llmsFullBody(origin: string, now = new Date()): string {
  const lines: string[] = [
    '# Promo Brindes — conteúdo completo',
    '',
    '> Brindes corporativos personalizados para campanhas, eventos, reconhecimento e relacionamento. Atendimento a empresas no Brasil.',
    '',
    'Preço, prazo e disponibilidade não são publicados: entram na proposta comercial, confirmados item a item.',
    '',
    '## Curadorias por ocasião',
  ];
  for (const id of ideaLandingIds) {
    const meta = ideaLandingMeta[id];
    const content = ideaLandingContent[id];
    lines.push(
      '',
      `### ${meta.title}`,
      `${meta.description}`,
      `${content.detail}`,
      ...content.checkpoints.map((checkpoint) => `- ${checkpoint.title}: ${checkpoint.text}`),
      `URL: ${origin}/ideias/${id}`,
      `Catálogo com este recorte: ${origin}${content.catalogUrl}`,
    );
  }
  lines.push('', '## Coleções editoriais');
  for (const [id, preview] of Object.entries(catalogPreviews(now))) {
    lines.push('', `### ${catalogCollectionTitle(preview.title)}`, preview.description, `URL: ${origin}/catalogos?colecao=${encodeURIComponent(id)}`);
  }
  lines.push('', '## Páginas');
  for (const page of STATIC_PAGES) {
    lines.push('', `### ${page.meta.title}`, page.meta.description, `URL: ${origin}${page.path}`);
  }
  lines.push('', '## Versão resumida', `URL: ${origin}/llms.txt`, '');
  return lines.join('\n');
}

export default function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method && !['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    response.status(405).send('Method Not Allowed');
    return;
  }
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  response.status(200).send(request.method === 'HEAD' ? '' : llmsFullBody(configuredSiteOrigin()));
}
