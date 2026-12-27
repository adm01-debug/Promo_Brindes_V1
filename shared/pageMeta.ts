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
    title: 'Produtos',
    description: 'Descubra produtos, kits e ideias com potencial para sua próxima campanha e monte um briefing visual.',
  },
  ideia: {
    title: 'Me dá uma ideia',
    description: 'Descreva a campanha em uma frase e receba três caminhos de brinde corporativo com ficha, prazo e próximos passos para a reunião.',
  },
  montarKit: {
    title: 'Montar kit',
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
  // Z-089/Z-090: /quiz é uma pergunta por tela e termina no resultado imprimível.
  quiz: {
    title: 'Quiz de campanha',
    description: 'Seis perguntas de um toque e um resultado com nome, clima e três mecânicas para a campanha.',
  },
  // Z-283: a página /tendencias é rota pública fixa, com o par vindo daqui.
  tendencias: {
    title: 'Tendências para campanhas',
    description: 'Cartões de tendência com fonte e prazo de validade: o momento do calendário antes do produto.',
  },
  // Z-290: /presente/:token ? a p?gina aberta pelo QR do kit; o par fixo vale
  // para leitores e buscadores, porque o conte?do do presente vem do token.
  presente: {
    title: 'Um presente da Promo Brindes',
    description: 'Um kit de brindes montado para você — abra para ver as peças, quem enviou e como pedir o seu.',
  },
  // Z-111: /escolher é o baralho de cartas, uma decisão por gesto.
  escolher: {
    title: 'Modo escolha',
    description: 'Uma carta por vez: guarde, descarte ou abra a ficha do produto e monte a seleção sem abrir dez abas.',
  },
  // Z-051: o feed de tela cheia; o par abaixo é o mesmo que FeedPage grava.
  feed: {
    title: 'Feed de brindes',
    description: 'Um brinde por tela: descubra produtos, ideias e tendências e salve o que combina com a sua campanha.',
  },
  // Z-128: /duelo compara duas referências já escolhidas; estado efêmero.
  duelo: {
    title: 'Duelo de brindes',
    description: 'Dois brindes lado a lado: qual resolve a sua campanha, com o critério que decidiu e empate quando não há vencedor.',
  },
  // N-068: o mapa do site lê o par daqui, como as demais rotas públicas fixas.
  mapasite: {
    title: 'Mapa do site',
    description: 'Todas as seções publicadas: catálogo, coleções, datas comemorativas, ideias e contato.',
  },
} as const satisfies Record<string, PageMeta>;
