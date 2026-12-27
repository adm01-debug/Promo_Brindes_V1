import { fallbackPageShell, renderPageShell, type PublicPageMetadata, type ServerContent } from './_lib/pageShell.js';
import { configuredSiteOrigin, fetchCatalogPreview, loadAppShell } from './_lib/publicProductPage.js';
import { catalogPreviews, occasionPreviews } from './_lib/curatedPagePreviews.js';
import { currentCampaignYear, normalizeCampaignYear } from '../shared/campaignYears.js';
import { resolveCatalogEditorialId } from '../shared/catalogEditorial.js';
import { routePublished } from '../shared/flagRoutes.js';
import { ideaLandingContent, ideaLandingIds, ideaLandingMeta, IDEA_INDEX_PATH } from '../shared/ideaLandingPages.js';
import { CATALOGS_INDEX_DESCRIPTION, CATALOGS_INDEX_TITLE, catalogCollectionTitle } from '../shared/catalogMeta.js';
import { approvalSocialImage, campaignCardImage, catalogSocialImage, kitBoxSocialImage, magazineSocialImage, occasionSocialImage } from '../shared/socialImages.js';
import { sharedSelectionDescription, sharedSelectionHeadline, sharedSelectionPreview } from '../shared/sharedSelectionPreview.js';
import { SITE_NAME } from '../shared/siteName.js';
import { publicPageMeta, type PageMeta } from '../shared/pageMeta.js';
import { catalogBaseline, catalogIndexDecision } from '../shared/catalogIndexing.js';
import { breadcrumbJsonLd, catalogCollectionBreadcrumbs, ideaIndexBreadcrumbs, ideaLandingBreadcrumbs, itemListJsonLd, jsonLdGraph, type BreadcrumbItem } from '../shared/structuredData.js';
import { SITE_MAP_PATH, siteMapFixedLinks } from '../shared/siteMap.js';
import { pageParam, yearParam, type SitePageQuery } from './_lib/schemas/pages.js';
import { CAMPAIGN_TOKEN_MAX_LENGTH, campaignTokenText, verifyCampaignToken } from '../shared/campaignToken.js';
import { campaignShareSecret } from './_lib/campaignShareSecret.js';
import { decodeApprovalToken } from '../shared/approvalToken.js';

interface VercelRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): VercelResponse;
  send(body: string): void;
}

const heroImage = () => `${configuredSiteOrigin()}/images/hero-gen-z-v2.webp`;

interface StaticPage {
  path: string;
  title: string;
  description: string;
  noIndex?: boolean;
  /** Caminho absoluto na raiz do site (ex.: /images/og/colecao-...png). */
  image?: string;
  /** Trilha publicada como dado estruturado (E-133). */
  breadcrumbs?: BreadcrumbItem[];
  /**
   * Z-022: texto que o HTML do servidor entrega. `preview` diz de onde vêm os
   * itens da lista; sem ele a rota só publica o texto editorial.
   */
  serverCopy?: ServerContent;
  preview?: { search?: string; featured?: boolean; limit: number };
  /**
   * Z-092: valor de `Cache-Control` proprio da rota. Sem ele vale o cache curto
   * das paginas indexaveis; `noIndex` ainda devolve `no-store`.
   */
  cacheControl?: string;
}

// E-128: título e descrição vêm da mesma fonte que a página React grava.
function publicPage(path: string, meta: PageMeta): StaticPage {
  return { path, title: `${meta.title} | ${SITE_NAME}`, description: meta.description };
}

const HOME_TITLE = 'Promo Brindes | Brindes corporativos personalizados';
const HOME_DESCRIPTION = 'Brindes corporativos personalizados para campanhas, eventos, reconhecimento e relacionamento.';

const pages: Record<string, StaticPage> = {
  // Z-022: a home passa a ser servida pelo shell, com os itens do feed no HTML.
  home: {
    path: '/',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    serverCopy: {
      heading: 'Brindes corporativos personalizados',
      summary: HOME_DESCRIPTION,
      links: [{ label: 'Explorar o catálogo', href: '/catalogo' }, { label: 'Solicitar orçamento', href: '/orcamento' }],
    },
    preview: { featured: true, limit: 10 },
  },
  // N-177: canonical e indexação do catálogo vêm da lista branca, nos dois lados.
  catalogo: { ...publicPage(catalogBaseline(), publicPageMeta.catalogo), noIndex: false },
  catalogos: { path: '/catalogos', title: `${CATALOGS_INDEX_TITLE} | ${SITE_NAME}`, description: CATALOGS_INDEX_DESCRIPTION },
  montarKit: publicPage('/montar-kit', publicPageMeta.montarKit),
  datas: publicPage('/datas-comemorativas', publicPageMeta.datas),
  tendencias: publicPage('/tendencias', publicPageMeta.tendencias),
  quiz: publicPage('/quiz', publicPageMeta.quiz),
  escolher: publicPage('/escolher', publicPageMeta.escolher),
  // Z-128: o duelo vive do par marcado no catálogo, então o link é efêmero:
  // serve o mesmo título e texto do React, sem entrar em buscador.
  duelo: { ...publicPage('/duelo', publicPageMeta.duelo), noIndex: true },
  // Z-051: o feed de tela cheia é descoberta pessoal; mesmo par, noindex.
  feed: { ...publicPage('/feed', publicPageMeta.feed), noIndex: true },
  sobre: publicPage('/sobre', publicPageMeta.sobre),
  contato: publicPage('/contato', publicPageMeta.contato),
  privacidade: publicPage('/privacidade', publicPageMeta.privacidade),
  mapaSite: {
    path: SITE_MAP_PATH,
    title: `${publicPageMeta.mapasite.title} | ${SITE_NAME}`,
    description: publicPageMeta.mapasite.description,
    // N-068: as migalhas listam as mesmas seções fixas que a página mostra.
    breadcrumbs: [{ name: siteMapFixedLinks[0]?.label ?? 'Página inicial', path: '/' }, { name: publicPageMeta.mapasite.title, path: SITE_MAP_PATH }],
  },
  orcamento: { path: '/orcamento', title: 'Solicitar orçamento | Promo Brindes', description: 'Revise sua seleção e envie seu briefing para receber uma proposta personalizada.', noIndex: true },
  // N-014: confirmação do briefing. O recibo vive no armazenamento da sessão do
  // visitante, então o shell só entrega o documento e os metadados da rota.
  orcamentoEnviado: { path: '/orcamento/enviado', title: 'Briefing enviado | Promo Brindes', description: 'Confirmação do envio do seu briefing para a Promo Brindes.', noIndex: true },
  // Z-206: a pagina de aprovacao vive no token da selecao compartilhada; o
  // link e pessoal e temporario, entao o buscador recebe noindex.
  aprovar: { path: '/aprovar', title: 'Aprovação de campanha | Promo Brindes', description: 'Confira e aprove a campanha montada para o seu time.', noIndex: true },
  compartilhada: { path: '/selecoes/compartilhada', title: 'Seleção compartilhada | Promo Brindes', description: 'Referências compartilhadas para começar uma conversa sobre a próxima campanha.', noIndex: true },
  // Z-189: o shell do leitor publico da revista; o conteudo chega pelo SPA e o
  // buscador recebe noindex porque o link e pessoal e temporario.
  // Z-191: o preview do link e a capa da revista; o titulo real (com o nome da
  // campanha) chega depois, quando o SPA abre a edicao.
  revista: { path: '/revista', title: 'Revista | Promo Brindes', description: 'Revista de brindes montada a partir de uma seleção compartilhada.', noIndex: true, image: magazineSocialImage },
  entrar: { path: '/entrar', title: 'Acessar meus orçamentos | Promo Brindes', description: 'Acesse sua Área do Cliente para acompanhar seus briefings.', noIndex: true },
  confirmar: { path: '/auth/confirm', title: 'Confirmar acesso | Promo Brindes', description: 'Conclua seu acesso à Área do Cliente.', noIndex: true },
  senha: { path: '/definir-senha', title: 'Definir senha | Promo Brindes', description: 'Defina sua senha para acessar seus orçamentos.', noIndex: true },
  conta: { path: '/minha-conta', title: 'Meus orçamentos | Promo Brindes', description: 'Consulte suas solicitações de orçamento.', noIndex: true },
  detalheOrcamento: { path: '/minha-conta/orcamentos', title: 'Detalhe do orçamento | Promo Brindes', description: 'Consulte o detalhe da sua solicitação.', noIndex: true },
  backoffice: { path: '/admin/orcamentos', title: 'Back-office comercial | Promo Brindes', description: 'Fila de orçamentos do time comercial.', noIndex: true },
  contatos: { path: '/admin/contatos', title: 'Contatos do site | Promo Brindes', description: 'Fila de pedidos de contato do site.', noIndex: true },
  // Z-240: o mesmo par que StudioPage grava; a tela é pessoal e fica fora do buscador.
  estudio: { path: '/estudio', title: 'Estúdio da marca | Promo Brindes', description: 'Envie o logo da sua empresa, veja a paleta que sai dele e aplique nas campanhas de brindes.', noIndex: true },
  marcarArea: { path: '/admin/marcar-area', title: 'Marcar área do logo | Promo Brindes', description: 'Ferramenta interna de marcação da área de gravação.', noIndex: true },
};

// Derivado de shared/ideaLandingPages.ts: o shell pre-renderizado precisa servir
// exatamente o titulo e a descricao que src/components/Seo.tsx grava depois da
// hidratacao, senao a mesma URL entrega dois pares de metadados ao buscador.
// O retorno anotado como [string, StaticPage] e necessario: sem ele o literal
// fica dentro do callback sem tipo de contexto e o TypeScript para de recusar
// campo desconhecido (um `noindex` mal grafado compilaria e a pagina ficaria
// indexavel em silencio).
const ideas: Record<string, StaticPage> = Object.fromEntries(ideaLandingIds.map((id): [string, StaticPage] => {
  const content = ideaLandingContent[id];
  return [id, {
    path: `/ideias/${id}`,
    title: `${ideaLandingMeta[id].title} | ${SITE_NAME}`,
    description: ideaLandingMeta[id].description,
    breadcrumbs: ideaLandingBreadcrumbs(id, ideaLandingMeta[id].title),
    // Z-022: título, texto e checkpoints da curadoria no HTML do servidor.
    serverCopy: {
      heading: ideaLandingMeta[id].title,
      summary: ideaLandingMeta[id].description,
      sections: [
        { heading: content.eyebrow, text: content.detail },
        ...content.checkpoints.map((checkpoint) => ({ heading: checkpoint.title, text: checkpoint.text })),
      ],
      links: [{ label: 'Ver a curadoria no catálogo', href: content.catalogUrl }],
    },
    preview: { search: content.catalogQuery.search, limit: content.catalogQuery.pageSize ?? 8 },
  }];
}));

// N-065: o índice da seção. Entra no mesmo mapa das landings porque as duas rotas
// são `/ideias` e `/ideias/:topic`; sem ele, `/ideias` respondia 404 com `noindex`
// enquanto a trilha da landing já apontava para cá.
const ideaIndexPage: StaticPage = {
  path: IDEA_INDEX_PATH,
  title: `${ideaLandingMeta.ideias.title} | ${SITE_NAME}`,
  description: ideaLandingMeta.ideias.description,
  breadcrumbs: ideaIndexBreadcrumbs(),
};

// Z-270: a tela me da uma ideia tambem tem shell no servidor. Quem chega do
// quiz ou do baralho precisa de titulo e resumo antes da hidratacao, e a conta
// de IA so entra depois do clique.
const ideaAiPage: StaticPage = {
  path: '/ideia',
  title: publicPageMeta.ideia.title + ' | ' + SITE_NAME,
  description: publicPageMeta.ideia.description,
  breadcrumbs: [
    { name: ideaLandingMeta.ideias.title, path: IDEA_INDEX_PATH },
    { name: publicPageMeta.ideia.title, path: '/ideia' },
  ],
};

function queryValue(request: VercelRequest, key: Exclude<keyof SitePageQuery, 'page'>): string {
  // E-013: o contrato dos parâmetros vive em `api/_lib/schemas/pages.ts`; valor
  // fora dele vira `''` e cai no 404 do shell, sem chegar em mapa nenhum.
  return pageParam(request.query, key);
}

/**
 * E-013: só chaves próprias do mapa viram página. Sem isto, `page=constructor`
 * ou `topic=__proto__` encontravam membros herdados de Object e respondiam 200
 * com canonical quebrado em vez de 404.
 */
function own<Value>(record: Record<string, Value>, key: string): Value | undefined {
  return key && Object.hasOwn(record, key) ? record[key] : undefined;
}

/** `/escolher` só existe no app com `VITE_SWIPE` ligada; desligada, o convite leva ao montador de kit. */
function campaignStartHref(): string {
  return routePublished('/escolher', process.env) ? '/escolher' : '/montar-kit';
}

/** Z-093: a pagina do resultado. O conteudo do cartao vem do token, nao do banco. */
async function campaignPage(request: VercelRequest): Promise<StaticPage | null> {
  // O token e base64url + assinatura, com ponto no meio: nao cabe no schema de
  // slug (e nao precisa, aqui ele so vai para a verificacao HMAC).
  const raw = request.query?.token;
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  const token = typeof candidate === 'string' && candidate.length <= CAMPAIGN_TOKEN_MAX_LENGTH
    ? candidate.trim()
    : '';
  if (!token) return null;
  const payload = await verifyCampaignToken(token, { secret: campaignShareSecret() });
  // Assinatura invalida ou link vencido: 404 amigavel, com `noindex`.
  if (!payload) return null;
  const labels = (payload.r ?? []).map((label) => campaignTokenText(label, 40)).filter(Boolean);
  const style = campaignTokenText(payload.s);
  return {
    path: `/campanha/${token}`,
    title: `${payload.n} | Promo Brindes`,
    description: `Campanha "${payload.n}"${labels.length ? ` para ${labels.join(', ').toLowerCase()}` : ''}. Veja a 
seleção e mande para o time.`,
    // A12: resultado de uma pessoa aberto por outra — o link circula, o indice nao ve.
    noIndex: true,
    // Z-243: o cartao usa a cor da marca quando o link traz uma.
    image: campaignCardImage(token),
    // Z-092: um dia por token na CDN, sem `stale-while-revalidate` — link de
    // uma pessoa aberto por outra nao deve aparecer para quem nao tem o token.
    cacheControl: 'public, max-age=0, s-maxage=86400',
    serverCopy: {
      heading: payload.n,
      summary: style || 'Uma campanha montada no Modo escolha da Promo Brindes.',
      facts: labels.map((label) => {
        const [name, ...rest] = label.split(': ');
        return rest.length && name ? { label: name, value: rest.join(': ') } : { label: 'Contexto', value: label };
      }),
      links: [
        // Z-218: quem recebe o link decide na pagina de aprovacao da propria selecao.
        ...(payload.p ? [{ label: 'Aprovar esta seleção', href: `/aprovar/${payload.p}?c=${encodeURIComponent(token)}` }] : []),
        { label: 'Ver as peças escolhidas', href: payload.k?.length
          ? `/catalogo?busca=${encodeURIComponent(payload.k.join(' '))}`
          : '/catalogo' },
        { label: 'Montar a minha', href: campaignStartHref() },
      ],
    },
  };
}

/**
 * Z-206: o shell da pagina de aprovacao. O token da selecao e o mesmo da
 * selecao compartilhada (sem DDL); a capa assinada (`?c=`) so acrescenta o que
 * a pessoa escreveu. Sem capa valida, o kit do token legado ainda vira titulo.
 */
function approvalPage(request: VercelRequest): StaticPage | null {
  const staticPage = own(pages, 'aprovar');
  if (!staticPage) return null;
  const selection = sharedSelectionPreview(queryValue(request, 's'));
  const cover = decodeApprovalToken(queryValue(request, 'c'));
  const name = cover?.n || (selection?.kitName ? `Kit ${selection.kitName}` : '');
  const idea = cover ? campaignTokenText(cover.s, 140) : '';
  const author = campaignTokenText(cover?.a, 24);
  if (!name) return staticPage;
  return {
    ...staticPage,
    title: `${name} | Aprovação | ${SITE_NAME}`,
    description: idea || (selection?.kitMessage ? `${selection.kitMessage} — campanha montada na ${SITE_NAME} para você aprovar.` : `Confira e aprove a campanha "${name}" montada na ${SITE_NAME}.`),
    // Z-212: capa propria da aprovacao — o card nao leva nome de pessoa.
    image: approvalSocialImage,
    serverCopy: {
      heading: name,
      summary: idea || (selection?.kitMessage ?? 'Uma campanha montada na Promo Brindes para você aprovar.'),
      facts: [
        ...(author ? [{ label: 'Montado por', value: author }] : []),
        ...(cover?.v ? [{ label: 'Versão', value: String(cover.v) }] : []),
        ...(selection?.itemCount ? [{ label: 'Itens', value: String(selection.itemCount) }] : []),
        ...(cover?.d ? [{ label: 'Prazo pretendido', value: new Date(`${cover.d}T12:00:00`).toLocaleDateString('pt-BR') }] : []),
      ],
      links: [{ label: 'Montar a minha campanha', href: campaignStartHref() }],
    },
  };
}
async function pageFrom(request: VercelRequest): Promise<StaticPage | null> {
  // E-013: `page` também vem do contrato; chave fora dele nem chega ao mapa.
  const page = pageParam(request.query, 'page');
  if (!page) return null;
  // Z-206: /aprovar/:token?c=capa. O token abre os itens (selecao compartilhada)
  // e a capa assinada (`?c=`) entrega nome, ideia e autor. Sem capa, a pagina
  // continua abrindo: os itens sao o conteudo, a capa e o resumo.
  if (page === 'aprovar') return approvalPage(request);
  if (page === 'campanha') return campaignPage(request);
  if (page === 'ideia') return own(ideas, queryValue(request, 'topic')) || null;
  if (page === 'ideias') return ideaIndexPage;
  if (page === 'ideiaIa') return ideaAiPage;
  if (page === 'catalogos') {
    const collectionId = resolveCatalogEditorialId(queryValue(request, 'colecao'));
    const collection = collectionId ? catalogPreviews()[collectionId] : undefined;
    if (collectionId && collection) return {
      path: `/catalogos?colecao=${encodeURIComponent(collectionId)}`,
      // E-128/E-129: mesma composição do Seo (`titulo | Promo Brindes`); sem
      // duplicar o sufixo, o title do shell trazia a marca duas vezes.
      title: `${catalogCollectionTitle(collection.title)} | ${SITE_NAME}`,
      description: collection.description,
      image: catalogSocialImage(collectionId),
      breadcrumbs: catalogCollectionBreadcrumbs(collectionId, collection.title),
    };
  }
  if (page === 'catalogo' && request.query) {
    // N-177: a página React decide canonical pelo `location.search`; o shell
    // precisa da mesma decisão, inclusive `noindex` para recorte fora da lista.
    const search = new URLSearchParams();
    for (const name of Object.keys(request.query)) {
      if (name === 'page') continue;
      const raw = request.query[name];
      for (const value of Array.isArray(raw) ? raw : [raw]) if (typeof value === 'string') search.append(name, value);
    }
    const decision = catalogIndexDecision(search.toString());
    const staticPage = own(pages, 'catalogo');
    if (staticPage) return { ...staticPage, path: decision.canonicalPath, noIndex: decision.noIndex };
  }
  if (page === 'compartilhada') {
    // Z-176: o link legado carrega o kit no proprio token, entao o preview pode
    // anunciar a caixa com o nome escolhido sem consultar o banco. Sem kit, o
    // titulo padrao continua valendo.
    const preview = sharedSelectionPreview(queryValue(request, 's'));
    const staticPage = own(pages, 'compartilhada');
    if (staticPage && preview) return {
      ...staticPage,
      title: `${sharedSelectionHeadline(preview.kitName)} | ${SITE_NAME}`,
      description: sharedSelectionDescription(preview.kitMessage),
      ...(preview.kitName ? { image: kitBoxSocialImage } : {}),
    };
  }
  if (page === 'datas') {
    const occasionId = queryValue(request, 'data');
    const occasion = own(occasionPreviews, occasionId);
    if (occasion) {
      const year = normalizeCampaignYear(yearParam(request.query));
      return {
        // E-138: qualquer ano pedido consolida no ano corrente, o único publicado no sitemap.
        path: `/datas-comemorativas?ano=${currentCampaignYear()}&data=${encodeURIComponent(occasionId)}`,
        title: `${occasion.title} ${year} | ${SITE_NAME}`,
        description: occasion.description,
        image: occasionSocialImage(occasionId),
      };
    }
  }
  return own(pages, page as keyof typeof pages) || null;
}

/**
 * Z-022: a lista da rota vai no HTML e no `ItemList`. Falha do catálogo devolve
 * o texto editorial sem lista — a página continua 200, nunca cai por causa dela.
 */
async function serverContent(page: StaticPage): Promise<ServerContent | undefined> {
  const copy = page.serverCopy;
  if (!copy) return undefined;
  if (!page.preview) return copy;
  const products = await fetchCatalogPreview(page.preview);
  if (!products.length) return copy;
  const origin = configuredSiteOrigin();
  return {
    ...copy,
    items: products.map((product) => ({
      name: product.name,
      text: product.short_description ?? undefined,
      href: `${origin}${product.slug ? `/produto/${encodeURIComponent(product.slug)}` : '/catalogo'}`,
    })),
  };
}

function metadata(page: StaticPage, content?: ServerContent): PublicPageMetadata {
  const origin = configuredSiteOrigin();
  const nodes: Array<Record<string, unknown>> = [];
  if (page.breadcrumbs) nodes.push(breadcrumbJsonLd(origin, page.breadcrumbs));
  if (content?.items?.length) {
    nodes.push(itemListJsonLd(origin, page.title, content.items.slice(0, 10).map((item) => ({
      name: item.name,
      path: item.href?.startsWith(origin) ? item.href.slice(origin.length) : '/catalogo',
    }))));
  }
  return {
    title: page.title,
    description: page.description,
    canonicalUrl: `${origin}${page.path}`,
    imageUrl: page.image ? `${origin}${page.image}` : heroImage(),
    noIndex: page.noIndex,
    jsonLd: nodes.length ? jsonLdGraph(...nodes) : undefined,
    serverContent: content,
  };
}

function notFoundMetadata(): PublicPageMetadata {
  return {
    title: 'Página não encontrada | Promo Brindes',
    description: 'Este endereço não existe. Continue explorando o catálogo da Promo Brindes.',
    canonicalUrl: `${configuredSiteOrigin()}/404`,
    imageUrl: heroImage(),
    noIndex: true,
  };
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method && !['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    response.status(405).send('Method Not Allowed');
    return;
  }

  const resolved = await pageFrom(request);
  // Rota atrás de flag desligada não existe no app: o servidor também responde 404.
  const page = resolved && routePublished(resolved.path, process.env) ? resolved : null;
  const resolvedMetadata = page ? metadata(page, await serverContent(page)) : notFoundMetadata();
  const status = page ? 200 : 404;
  try {
    const shell = await loadAppShell();
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    // Z-092: a capa da campanha e imutavel por token (nome, rotulos e pecas vem
    // do token assinado), entao pode ficar um dia na CDN; o `noindex` do HTML
    // continua valendo e o navegador nao guarda.
    // A pagina indexavel usa o cache curto padrao; a rota que declara cache
    // proprio (campanha) manda, mesmo com `noindex` no HTML.
    const cacheControl = !page ? null : page.cacheControl ?? (page.noIndex ? null : 'public, s-maxage=300, stale-while-revalidate=3600');
    response.setHeader('Cache-Control', cacheControl ?? 'no-store');
    if (!page || page.noIndex) response.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    response.status(status).send(request.method === 'HEAD' ? '' : renderPageShell(shell, resolvedMetadata));
  } catch {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Retry-After', '60');
    response.status(503).send(request.method === 'HEAD' ? '' : fallbackPageShell({ ...resolvedMetadata, noIndex: true }));
  }
}
