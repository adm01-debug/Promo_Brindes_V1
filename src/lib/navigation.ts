/**
 * N-058 — fonte única do vocabulário de navegação.
 *
 * Cabeçalho, menu de celular, rodapé, trilha e rótulos de seção das páginas
 * leem daqui. Antes, o mesmo destino tinha nomes diferentes entre menu, rodapé
 * e título da página, e o visitante descobria que dois nomes levavam ao mesmo
 * lugar só depois de clicar.
 */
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
  { to: '/catalogo', label: 'Radar de produtos', shortLabel: 'Radar', description: 'Todos os brindes, filtráveis por categoria, orçamento e prazo.', inMenu: true, inFooter: true },
  { to: '/catalogos', label: 'Catálogos', description: 'Coleções prontas por campanha para começar mais rápido.', inMenu: true, inFooter: true },
  { to: '/datas-comemorativas', label: 'Datas comemorativas', shortLabel: 'Datas', description: 'O que presentear em cada data do calendário.', inMenu: true, inFooter: true },
  { to: '/montar-kit', label: 'Monte seu kit', shortLabel: 'Kit', description: 'Combine itens em um kit com preço por volume.', inMenu: true, inFooter: true },
  // N-065: as landings de ideias existiam sem índice e só apareciam no rodapé.
  { to: '/ideias', label: 'Ideias', description: 'Curadorias por contexto de campanha para começar sem folha em branco.', inMenu: true, inFooter: true },
  { to: '/catalogo?perfil=novos', label: 'Tendências', description: 'Lançamentos e itens que estão em alta.', catalogQuery: true, inMenu: true, inFooter: true },
  // Institucionais ficam só no rodapé (bloco "Promo Brindes") para não competir com os caminhos de conversão.
  { to: '/sobre', label: 'Como funciona', shortLabel: 'Como funciona', description: 'O caminho da ideia ao briefing.', inMenu: false, inFooter: true },
  { to: '/contato', label: 'Fale com a gente', description: 'Briefing urgente, dúvida de personalização ou prazo.', inMenu: false, inFooter: true },
];

/** Itens que aparecem no menu principal, na ordem. */
export const navItems = navSections.filter((section) => section.inMenu);

/** Rótulo da seção dona de um caminho, para trilha e título de página. */
export function navLabelFor(pathname: string): string | null {
  const section = navSections.find((item) => item.to === pathname || (!item.catalogQuery && pathname.startsWith(`${item.to}/`)));
  return section?.label ?? null;
}

/** N-059: "Minha seleção" é o painel lateral; esta é a página de briefing. */
export const QUOTE_PAGE_LABEL = 'Briefing do orçamento';

/** Rótulo da área do cliente, usado no menu e no rodapé. */
export const CUSTOMER_AREA_LABEL = 'Meus orçamentos';
