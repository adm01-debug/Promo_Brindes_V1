// E-171: as chaves de armazenamento estavam repetidas em onze arquivos e a
// rotina de limpeza de dados pessoais so cobria tres delas — uma chave nova
// entrava no navegador e nunca saia. Aqui ficam todas as chaves e a lista das
// que contem dado pessoal, consumida por `clearPersonalQuoteStorage`.
type StorageKind = 'local' | 'session';

export interface StorageKey {
  name: string;
  storage: StorageKind;
  /** Contém dado do titular (nome, e-mail, telefone, rascunho de texto). */
  personal: boolean;
}

export const STORAGE_KEYS = {
  quoteSelection: { name: 'promo-brindes:quote-selection:v1', storage: 'local', personal: false },
  quoteDraft: { name: 'promo-brindes:quote-draft:v1', storage: 'local', personal: true },
  kitDraft: { name: 'promo-brindes:kit-draft:v1', storage: 'session', personal: false },
  // Z-051: posição do item no feed, para voltar ao mesmo ponto na mesma aba.
  feedPosition: { name: 'promo-brindes:feed-position:v1', storage: 'session', personal: false },
  // Z-074: afinidade aprendida na visita (categoria, material, cor); so na aba.
  feedAffinity: { name: 'promo-brindes:feed-affinity:v1', storage: 'session', personal: false },
  // Z-075: quais itens j? contaram visualiza??o nesta sess?o, para n?o medir duas vezes.
  feedViewed: { name: 'promo-brindes:feed-viewed:v1', storage: 'session', personal: true },
  // Z-080: escolha da versao classica no celular, com prazo de 7 dias.
  feedClassic: { name: 'promo-brindes:feed-classic:v1', storage: 'local', personal: false },
  // Z-111: onde a pessoa parou no baralho e o que ja decidiu nesta aba.
  swipeCampaign: {
    name: 'promo-brindes:swipe-campaign:v1',
    storage: 'session',
    personal: false,
  },
  swipeProgress: { name: 'promo-brindes:swipe-progress:v1', storage: 'session', personal: false },
  quoteAttempt: { name: 'promo-brindes:quote-attempt', storage: 'session', personal: true },
  contactAttempt: { name: 'promo-brindes:contact-attempt', storage: 'session', personal: true },
  quoteRepeat: { name: 'promo-brindes:quote-repeat:v1', storage: 'session', personal: true },
  contactDraft: { name: 'promo-brindes:contact-draft:v1', storage: 'session', personal: true },
  lastList: { name: 'promo-brindes:last-list:v1', storage: 'session', personal: false },
  catalogComparison: { name: 'promo-brindes:catalog-comparison:v1', storage: 'session', personal: false },
  recentSearches: { name: 'promo-brindes:recent-searches:v1', storage: 'local', personal: false },
  searchDraft: { name: 'promo-brindes:search-draft:v1', storage: 'session', personal: false },
  occasionFavorites: { name: 'promo-brindes:occasion-favorites:v1', storage: 'local', personal: false },
  occasionFavoritesOwner: { name: 'promo-brindes:occasion-favorites:local-owner', storage: 'local', personal: false },
  // N-200/L20: a recusa vale para todas as visitas seguintes deste navegador.
  analyticsOptOut: { name: 'promo-brindes:analytics-opt-out:v1', storage: 'local', personal: false },
  // N-199: identificador local só para sortear a faixa do experimento.
  experimentVisitor: { name: 'promo-brindes:experiment-visitor:v1', storage: 'local', personal: false },
  // Z-189: páginas que a pessoa marcou ao ler a revista compartilhada; a chave
  // do token vive dentro do JSON, então não há dado do titular aqui.
  magazineFavorites: { name: 'promo-brindes:magazine-favorites:v1', storage: 'local', personal: false },
  magazineLastPage: { name: 'promo-brindes:magazine-last-page:v1', storage: 'session', personal: false },
  // Z-193: modelo que a pessoa escolheu na previa da selecao; so uma etiqueta curta.
  magazineModel: { name: 'promo-brindes:magazine-model:v1', storage: 'local', personal: false },
  // Z-089: respostas do quiz de campanha e o nome que a pessoa deu a ela;
  // o nome e texto do titular, entao a chave entra na limpeza.
  quizAnswers: { name: 'promo-brindes:quiz-answers:v1', storage: 'local', personal: true },
  // Z-283: ids dos cartoes de tendencia que a pessoa salvou; so etiquetas curtas.
  trendIdeas: { name: 'promo-brindes:trend-ideas:v1', storage: 'local', personal: false },
  // Z-224/H08: hash do último briefing enviado e o instante, só na aba; nenhum dado pessoal.
  lastSentBriefing: { name: 'promo-brindes:last-sent-briefing:v1', storage: 'session', personal: false },
  // Z-224: origem (`?o=`) e caminho do link que abriu a sessão, para a nota "veio de:".
  shareLandingOrigin: { name: 'promo-brindes:share-landing-origin:v1', storage: 'session', personal: false },
} as const satisfies Record<string, StorageKey>;

/** Prefixos com sufixo variável (por conta ou por produto). */
export const STORAGE_KEY_PREFIXES = {
  occasionFavoritesCache: 'promo-brindes:occasion-favorites:account:',
  occasionFavoritesPromotion: 'promo-brindes:occasion-favorites:account-promoted:',
} as const;

/** Tudo que precisa sair do navegador quando o titular troca. */
export const PERSONAL_STORAGE_KEYS: readonly StorageKey[] = Object.values(STORAGE_KEYS).filter((key) => key.personal);
