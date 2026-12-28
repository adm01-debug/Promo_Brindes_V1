/**
 * N-058 — fonte única do vocabulário de navegação.
 *
 * Cabeçalho, menu de celular, rodapé, trilha e rótulos de seção das páginas
 * leem daqui. Antes, o mesmo destino tinha nomes diferentes entre menu, rodapé
 * e título da página, e o visitante descobria que dois nomes levavam ao mesmo
 * lugar só depois de clicar.
 */
import { isRoutePublished } from './featureFlags';

export interface NavSection {
  /** Caminho canônico da seção, também usado como chave. */
  to: string;
  /** Rótulo curto do menu — é o nome pelo qual o visitante reconhece o destino. */
  label: string;
  /** Uma linha explicando o que há na seção; aparece em rodapé e índice. */
  description: string;
  /** Perfil do catálogo pré-selecionado, quando o item é uma visão do catálogo. */
  catalogQuery?: boolean;
  /**
   * N-065: rótulo compacto para cabeçalhos estreitos. O nome acessível continua
   * sendo `label`; este texto só reduz a largura ocupada abaixo de 1360px.
   */
  shortLabel?: string;
  /** Aparece no menu principal. */
  inMenu: boolean;
  /** Aparece no rodapé. */
  inFooter: boolean;
}

export const navSections: NavSection[] = [
  { to: '/catalogo', label: 'Produtos', description: 'Todos os brindes, filtráveis por categoria, orçamento e prazo.', inMenu: true, inFooter: true },
  { to: '/catalogos', label: 'Catálogos', description: 'Coleções prontas por campanha para começar mais rápido.', inMenu: true, inFooter: true },
  { to: '/datas-comemorativas', label: 'Datas comemorativas', shortLabel: 'Datas', description: 'O que presentear em cada data do calendário.', inMenu: true, inFooter: true },
  { to: '/montar-kit', label: 'Montar kit', shortLabel: 'Kit', description: 'Combine itens em um kit com preço por volume.', inMenu: true, inFooter: true },
  // N-065: as landings de ideias existiam sem índice e só apareciam no rodapé.
  { to: '/ideias', label: 'Ideias', description: 'Curadorias por contexto de campanha para começar sem folha em branco.', inMenu: true, inFooter: true },
  // Z-270: a tela pede conta nova de IA; fica no rodape ate a flag VITE_IDEAS_AI ligar.
  { to: '/ideia', label: 'Me dá uma ideia', description: 'Descreva a campanha em uma frase e receba três caminhos prontos para a reunião.', inMenu: false, inFooter: true },
  { to: '/tendencias', label: 'Tendências', description: 'Cartões de tendência com fonte e prazo, para começar pelo momento da campanha.', inMenu: false, inFooter: true },
  // Z-111: o baralho fica no rodapé, como o quiz — é descoberta, não menu principal.
  { to: '/escolher', label: 'Modo escolha', description: 'Uma carta por vez: guarde, descarte ou abra a ficha e monte a seleção sem abrir dez abas.', inMenu: false, inFooter: true },
  { to: '/catalogo?perfil=novos', label: 'Novidades', description: 'Produto novo ou incluído no catálogo nos últimos 30 dias.', catalogQuery: true, inMenu: true, inFooter: true },
  // Institucionais ficam só no rodapé (bloco "Promo Brindes") para não competir com os caminhos de conversão.
  { to: '/sobre', label: 'Como funciona', shortLabel: 'Como funciona', description: 'O caminho da ideia ao briefing.', inMenu: false, inFooter: true },
  { to: '/contato', label: 'Contato', description: 'Briefing urgente, dúvida de personalização ou prazo.', inMenu: false, inFooter: true },
];

/** Itens que aparecem no menu principal, na ordem. */
export const navItems = navSections.filter((section) => section.inMenu && isRoutePublished(section.to));

/**
 * Z-104: a navegação por tarefa, não por estrutura do site.
 *
 * O visitante não pensa "catálogo" ou "montar kit": ele quer encontrar,
 * montar, apresentar ou falar com alguém. Cada destino entra na tarefa que o
 * explica; as rotas continuam as mesmas, muda só o agrupamento do menu de
 * celular e do rodapé.
 */
export type NavTask = 'encontrar' | 'montar' | 'apresentar' | 'falar';

export const NAV_TASKS: ReadonlyArray<{ id: NavTask; label: string; description: string }> = [
  { id: 'encontrar', label: 'Encontrar', description: 'Ver o que existe, por categoria, data ou novidade.' },
  { id: 'montar', label: 'Montar', description: 'Combinar itens em kit ou escolher uma coleção pronta.' },
  { id: 'apresentar', label: 'Apresentar', description: 'Levar a ideia pronta para a reunião com o time.' },
  { id: 'falar', label: 'Falar com a gente', description: 'Pedir orçamento, tirar dúvida ou retomar um briefing.' },
];

/**
 * Tarefa dona de cada destino. Fica ao lado de `navSections` para que um
 * destino novo sem tarefa apareça no teste, e não sumido do menu.
 */
export const navTaskByPath: Readonly<Record<string, NavTask>> = {
  '/catalogo': 'encontrar',
  '/catalogo?perfil=novos': 'encontrar',
  '/escolher': 'encontrar',
  '/catalogos': 'montar',
  '/montar-kit': 'montar',
  '/datas-comemorativas': 'apresentar',
  '/ideias': 'apresentar',
  '/ideia': 'apresentar',
  '/tendencias': 'apresentar',
  '/sobre': 'falar',
  '/contato': 'falar',
  '/orcamento': 'falar',
  '/minha-conta': 'falar',
  '/privacidade': 'falar',
};

/** Destinos publicados de uma tarefa, na ordem em que `navSections` os declara. */
export function navSectionsForTask(task: NavTask): NavSection[] {
  return navSections.filter((section) => navTaskByPath[section.to] === task && isRoutePublished(section.to));
}

/** Rótulo da seção dona de um caminho, para trilha e título de página. */
export function navLabelFor(pathname: string): string | null {
  const section = navSections.find((item) => item.to === pathname || (!item.catalogQuery && pathname.startsWith(`${item.to}/`)));
  return section?.label ?? null;
}

/** N-105: este arquivo é também o glossário de rótulos (equivalente a N-058). */

/** N-059: "Minha seleção" é o painel lateral; esta é a página de briefing. */
export const QUOTE_PAGE_LABEL = 'Briefing do orçamento';

/** Rótulo da área do cliente, usado no menu e no rodapé. */
export const CUSTOMER_AREA_LABEL = 'Meus orçamentos';

/**
 * N-131 — seção dona de um caminho, para marcar a página atual fora do menu principal.
 * A ficha de produto conta como Produtos e as rotas filhas contam como a
 * seção; `null` quando o caminho não pertence a nenhuma seção do vocabulário.
 */
export function navSectionForPath(pathname: string): string | null {
  if (pathname === '/catalogo' || pathname.startsWith('/produto/')) return '/catalogo';
  const section = navSections.find((item) => !item.catalogQuery && (pathname === item.to || pathname.startsWith(`${item.to}/`)));
  return section?.to ?? null;
}

/** N-131: marca em `aria-current="page"` o link de navegação que representa o caminho atual. */
export function isCurrentNavPath(pathname: string, to: string): boolean {
  if (navSectionForPath(pathname) === to) return true;
  if (to === '/orcamento') return pathname.startsWith('/orcamento');
  if (to === '/minha-conta') return pathname.startsWith('/minha-conta');
  return pathname === to;
}
