/**
 * Fonte única do título e da descrição das quatro landings `/ideias/*`.
 *
 * O shell pré-renderizado (`api/site-page.ts`) e a página React
 * (`src/lib/ideaLandings.ts` + `src/components/Seo.tsx`) leem daqui, para o HTML
 * entregue ao crawler não contradizer o que o app escreve depois da hidratação.
 */
export type IdeaLandingId = 'onboarding' | 'eventos' | 'clientes-vip' | 'sustentaveis';

export interface IdeaLandingMeta {
  title: string;
  description: string;
}

export const ideaLandingMeta: Record<IdeaLandingId | 'ideias', IdeaLandingMeta> = {
  ideias: {
    title: 'Ideias para começar a ação.',
    description: 'Curadorias por contexto de campanha: onboarding, eventos, relacionamento e menor impacto.',
  },
  onboarding: {
    title: 'Onboarding que começa antes do primeiro dia.',
    description: 'Referências para transformar boas-vindas em pertencimento, utilidade e memória de marca.',
  },
  eventos: {
    title: 'Eventos que continuam depois da credencial.',
    description: 'Uma curadoria para criar pontos de contato úteis, fotografáveis e lembrados fora do evento.',
  },
  'clientes-vip': {
    title: 'Presentes para relações que merecem ficar.',
    description: 'Referências para agradecer, aproximar e demonstrar atenção sem transformar o gesto em protocolo.',
  },
  sustentaveis: {
    title: 'Escolhas de menor impacto, sem selo automático.',
    description: 'Produtos e perguntas para aproximar utilidade, material e narrativa com mais critério.',
  },
};

/**
 * Z-022: o texto editorial das landings mora aqui, não em `src/`, porque o shell
 * servido no HTML (`api/site-page.ts`) precisa do mesmo conteúdo que a página
 * React. Duas cópias divergiriam e o robô leria um texto que a tela não mostra.
 */
export interface IdeaLandingCatalogQuery {
  search?: string;
  pageSize?: number;
  sort?: 'curated' | 'newest' | 'name';
}

export interface IdeaLandingContent {
  eyebrow: string;
  detail: string;
  catalogQuery: IdeaLandingCatalogQuery;
  catalogUrl: string;
  checkpoints: Array<{ title: string; text: string }>;
}

export const ideaLandingContent: Record<IdeaLandingId, IdeaLandingContent> = {
  onboarding: {
    eyebrow: 'People experience',
    detail: 'Comece pelo contexto de quem chega, pela rotina que a pessoa vai viver e pelo que merece acompanhar esse início.',
    catalogQuery: { search: 'onboarding', pageSize: 8, sort: 'curated' },
    catalogUrl: '/catalogo?momento=onboarding&publico=colaboradores',
    checkpoints: [{ title: 'Cultura antes do logo', text: 'Escolha algo que ajude a pessoa a se reconhecer na experiência.' }, { title: 'Uso real', text: 'Priorize rotina, mobilidade e momentos de trabalho que continuam depois da entrega.' }, { title: 'Curadoria ajustável', text: 'Quantidade, personalização e apresentação entram na proposta — não são promessa automática.' }],
  },
  eventos: {
    eyebrow: 'Live marketing',
    detail: 'O brinde não resolve sozinho a experiência: ele pode prolongar uma conversa, facilitar o dia ou virar um objeto de uso recorrente.',
    catalogQuery: { search: 'copo', pageSize: 8, sort: 'curated' },
    catalogUrl: '/catalogo?momento=evento&publico=publico-evento',
    checkpoints: [{ title: 'Contexto de uso', text: 'Pense na circulação, na duração e no que o público leva para fora do espaço.' }, { title: 'Escala honesta', text: 'Volume e data ajudam a orientar o briefing, mas prazo e disponibilidade são confirmados depois.' }, { title: 'Uma ideia reconhecível', text: 'Evite o item genérico: uma escolha com função cria mais chance de permanência.' }],
  },
  'clientes-vip': {
    eyebrow: 'Relacionamento',
    detail: 'Um presente corporativo funciona melhor quando enxerga o contexto de quem recebe — e não apenas quem entrega.',
    catalogQuery: { search: 'garrafa', pageSize: 8, sort: 'curated' },
    catalogUrl: '/catalogo?momento=relacionamento&publico=clientes',
    checkpoints: [{ title: 'Utilidade com intenção', text: 'Um objeto que acompanha a rotina dá continuidade à lembrança da marca.' }, { title: 'Acabamento importa', text: 'Material, embalagem e técnica dependem do produto escolhido e serão confirmados pela curadoria.' }, { title: 'Menos ruído', text: 'Uma seleção pequena e coerente ajuda a apresentar uma decisão internamente.' }],
  },
  sustentaveis: {
    eyebrow: 'Impacto com contexto',
    detail: 'Alegações ambientais precisam ser confirmadas por produto e fornecedor. Aqui, a curadoria abre possibilidades — não certifica o que não está documentado.',
    catalogQuery: { search: 'reciclado', pageSize: 8, sort: 'curated' },
    catalogUrl: '/catalogo?clima=sustentavel',
    checkpoints: [{ title: 'Pergunte pelo material', text: 'Evite inferir impacto apenas pela aparência, cor ou linguagem do produto.' }, { title: 'Pense na permanência', text: 'Um item útil e durável pode manter a marca em circulação por mais tempo.' }, { title: 'Valide no briefing', text: 'Certificações, composição, personalização e prazo entram como confirmação comercial.' }],
  },
};

/** Só as quatro landings: o índice é a chave `ideias` do mapa acima. */
export const ideaLandingIds: IdeaLandingId[] = (Object.keys(ideaLandingMeta) as Array<IdeaLandingId | 'ideias'>).filter((id): id is IdeaLandingId => id !== 'ideias');

/**
 * N-065 — o índice `/ideias` já era navegado (trilha da landing) mas não tinha
 * rota nem shell próprio. Título e descrição vivem aqui, junto das landings, para
 * o servidor e a página React escreverem o mesmo par.
 */
export const IDEA_INDEX_PATH = '/ideias';
