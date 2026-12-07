/**
 * Fonte única do título (sem o sufixo da marca) e da descrição das rotas
 * públicas fixas.
 *
 * N-054 / E-128: o shell pré-renderizado (`api/site-page.ts`) e a página React
 * (`src/components/Seo.tsx`) leem daqui. Com os textos duplicados, cada lado
 * tinha o seu par e a mesma URL mudava de título e descrição depois da
 * hidratação, o que confunde quem navega com várias abas abertas.
 */
export interface PageMeta {
  title: string;
  description: string;
}

export const publicPageMeta = {
  catalogo: {
    title: 'Radar de brindes corporativos',
    description: 'Descubra produtos, kits e ideias com potencial para sua próxima campanha e monte um briefing visual.',
  },
  montarKit: {
    title: 'Monte seu kit',
    description: 'Combine produtos reais do catálogo, calcule quantidades por kit e envie a composição em um briefing.',
  },
  datas: {
    title: 'Datas comemorativas para campanhas',
    description: 'Planeje campanhas de brindes por data, público e objetivo. Explore ideias, salve ocasiões e comece seu briefing com antecedência.',
  },
  sobre: {
    title: 'Como trabalhamos',
    description: 'Conheça a jornada consultiva da Promo Brindes, da escolha dos produtos à proposta personalizada.',
  },
  contato: {
    title: 'Contato',
    description: 'Fale com a Promo Brindes sobre sua próxima ação de brindes corporativos.',
  },
  privacidade: {
    title: 'Aviso de privacidade',
    description: 'Entenda como a Promo Brindes trata os dados usados em solicitações e na Área do Cliente.',
  },
  // N-068: o mapa do site lê o par daqui, como as demais rotas públicas fixas.
  mapasite: {
    title: 'Mapa do site',
    description: 'Todas as seções publicadas: catálogo, coleções, datas comemorativas, ideias e contato.',
  },
} as const satisfies Record<string, PageMeta>;

/**
 * Política de indexação do catálogo com parâmetros (E-143).
 *
 * Busca (`q`, `sku`), perfil (`perfil`), categoria (`categoria`, `nome`),
 * momento/público/clima de campanha e os demais filtros são recortes da mesma
 * listagem: nenhum tem título, texto ou capa próprios, e o conteúdo muda com o
 * catálogo vivo. Todas as combinações consolidam no catálogo sem parâmetros,
 * que é o único canonical publicado e a única URL do catálogo no sitemap. Os
 * links internos para variantes continuam rastreáveis (`follow`), mas não
 * disputam a indexação com `/catalogo`.
 *
 * Quando uma variante ganhar página própria (título e texto editoriais), ela
 * deve entrar aqui com o canonical declarado, e os dois lados passam a usá-lo.
 */
export function catalogCanonicalPath(_params?: URLSearchParams | Record<string, unknown>): string {
  return '/catalogo';
}
