import type { CampaignBrief, CampaignAudience, CampaignMoment, CampaignMood, CampaignQuantity, CampaignScale, Category } from '../types';
import { normalizeSearchText } from './search';

export type { CampaignAudience, CampaignMoment, CampaignMood, CampaignQuantity, CampaignScale } from '../types';

export interface CampaignSelection {
  moment?: CampaignMoment;
  audience?: CampaignAudience;
  scale?: CampaignScale;
  quantity?: CampaignQuantity;
  mood?: CampaignMood;
}

export function campaignBriefFromSelection(selection: CampaignSelection): CampaignBrief | undefined {
  if (!campaignSelectionCount(selection)) return undefined;
  return { source: 'finder', ...selection };
}

interface CampaignOption<Value extends string> {
  value: Value;
  label: string;
  description: string;
}

export const CAMPAIGN_MOMENTS: CampaignOption<CampaignMoment>[] = [
  { value: 'onboarding', label: 'Onboarding', description: 'Boas-vindas com cultura desde o primeiro dia.' },
  { value: 'evento', label: 'Evento', description: 'Presença que continua depois do credenciamento.' },
  { value: 'relacionamento', label: 'Relacionamento', description: 'Um ponto de contato que vale ser lembrado.' },
  { value: 'reconhecimento', label: 'Reconhecimento', description: 'Presentes à altura de quem fez acontecer.' },
  { value: 'sazonal', label: 'Data especial', description: 'Campanhas sazonais sem cair no genérico.' },
];

export const CAMPAIGN_AUDIENCES: CampaignOption<CampaignAudience>[] = [
  { value: 'clientes', label: 'Clientes', description: 'Relacionamento e fidelização.' },
  { value: 'colaboradores', label: 'Colaboradores', description: 'Cultura, cuidado e pertencimento.' },
  { value: 'lideranca', label: 'Liderança', description: 'Acabamento e presença premium.' },
  { value: 'parceiros', label: 'Parceiros', description: 'Valor para relações estratégicas.' },
  { value: 'publico-evento', label: 'Público de evento', description: 'Utilidade com alcance e memória.' },
];

/** Z-102: a pergunta do feed é a 1ª do quiz; texto e opções vivem aqui para não divergirem. */
export const CAMPAIGN_FIRST_QUESTION = {
  title: 'Para quem é a sua campanha?',
  help: 'Escolha quem vai receber; o resto a gente ajusta junto.',
  options: CAMPAIGN_AUDIENCES,
} as const;

export const CAMPAIGN_SCALES: CampaignOption<CampaignScale>[] = [
  { value: 'ate-50', label: 'Até 50', description: 'Seleções menores e mais pessoais.' },
  { value: '51-200', label: '51–200', description: 'Times, encontros e ações direcionadas.' },
  { value: '201-500', label: '201–500', description: 'Campanhas de médio alcance.' },
  { value: '500-mais', label: '500+', description: 'Escala para grandes ativações.' },
];

/**
 * Z-087: quinta pergunta do localizador — faixa de peças da ação. A escala
 * continua sendo quantas pessoas recebem; a quantidade é quanto se produz.
 */
export const CAMPAIGN_QUANTITIES: CampaignOption<CampaignQuantity>[] = [
  { value: 'ate-50', label: 'Até 50', description: 'Uma lembrança para poucos, com capricho no detalhe.' },
  { value: '50-200', label: '50–200', description: 'O tamanho de um time ou de uma turma.' },
  { value: '200-1000', label: '200–1.000', description: 'Ações de médio alcance e eventos.' },
  { value: '1000-mais', label: 'Mais de 1.000', description: 'Grandes ativações e campanhas de escala.' },
];

export const CAMPAIGN_MOODS: CampaignOption<CampaignMood>[] = [
  { value: 'util', label: 'Útil', description: 'Fica por perto porque resolve.' },
  { value: 'premium', label: 'Premium', description: 'Mais presença em cada detalhe.' },
  { value: 'sustentavel', label: 'Sustentável', description: 'Materiais de menor impacto.' },
  { value: 'tech', label: 'Tech', description: 'Tecnologia que entra na rotina.' },
  { value: 'afetivo', label: 'Afetivo', description: 'Kits com sensação de cuidado.' },
  { value: 'divertido', label: 'Divertido', description: 'Cor, conversa e energia.' },
];

const values = {
  moment: new Set(CAMPAIGN_MOMENTS.map((option) => option.value)),
  audience: new Set(CAMPAIGN_AUDIENCES.map((option) => option.value)),
  scale: new Set(CAMPAIGN_SCALES.map((option) => option.value)),
  quantity: new Set(CAMPAIGN_QUANTITIES.map((option) => option.value)),
  mood: new Set(CAMPAIGN_MOODS.map((option) => option.value)),
};

function valid<Value extends string>(candidate: string | null, allowed: Set<Value>): Value | undefined {
  return candidate && allowed.has(candidate as Value) ? candidate as Value : undefined;
}

export function parseCampaignSelection(params: URLSearchParams): CampaignSelection {
  return {
    moment: valid(params.get('momento'), values.moment),
    audience: valid(params.get('publico'), values.audience),
    scale: valid(params.get('escala'), values.scale),
    quantity: valid(params.get('quantidade'), values.quantity),
    mood: valid(params.get('clima'), values.mood),
  };
}

/**
 * UX49: a ficha de produto recebe o caminho da lista de origem e reaproveita a
 * campanha escolhida ali para ordenar os relacionados. Valores fora das opções
 * publicadas viram `undefined`, então URL adulterada não muda a curadoria.
 */
export function parseCampaignSelectionFromPath(path: string | null | undefined): CampaignSelection | undefined {
  if (!path) return undefined;
  const queryIndex = path.indexOf('?');
  if (queryIndex < 0) return undefined;
  const selection = parseCampaignSelection(new URLSearchParams(path.slice(queryIndex + 1)));
  return campaignSelectionCount(selection) ? selection : undefined;
}

export function campaignSelectionCount(selection: CampaignSelection): number {
  return Object.values(selection).filter(Boolean).length;
}

export function buildCampaignCatalogUrl(selection: CampaignSelection): string {
  const params = new URLSearchParams();
  if (selection.moment) params.set('momento', selection.moment);
  if (selection.audience) params.set('publico', selection.audience);
  if (selection.scale) params.set('escala', selection.scale);
  if (selection.quantity) params.set('quantidade', selection.quantity);
  if (selection.mood) params.set('clima', selection.mood);
  const query = params.toString();
  return query ? `/catalogo?${query}` : '/catalogo';
}

function optionLabel<Value extends string>(options: CampaignOption<Value>[], value?: Value): string | undefined {
  return options.find((option) => option.value === value)?.label;
}

export function campaignLabels(selection: CampaignSelection): Array<{ key: keyof CampaignSelection; label: string }> {
  return [
    selection.moment && { key: 'moment' as const, label: `Momento: ${optionLabel(CAMPAIGN_MOMENTS, selection.moment)}` },
    selection.audience && { key: 'audience' as const, label: `Público: ${optionLabel(CAMPAIGN_AUDIENCES, selection.audience)}` },
    selection.scale && { key: 'scale' as const, label: `Escala: ${optionLabel(CAMPAIGN_SCALES, selection.scale)} pessoas` },
    selection.quantity && { key: 'quantity' as const, label: `Quantidade: ${optionLabel(CAMPAIGN_QUANTITIES, selection.quantity)} peças` },
    selection.mood && { key: 'mood' as const, label: `Clima: ${optionLabel(CAMPAIGN_MOODS, selection.mood)}` },
  ].filter((item): item is { key: keyof CampaignSelection; label: string } => Boolean(item));
}

export interface ResolvedCampaignFilters {
  /** Termo de curadoria do momento editorial, aplicado na consulta sem virar
   * `q` na URL: o catálogo continua se apresentando como curadoria (e não como
   * resultado de busca) e o recorte sai junto com o chip da campanha. */
  search?: string;
  profile?: 'featured' | 'new' | 'kits';
  materials: string[];
  colors: string[];
  personalizable?: boolean;
  maxMinQuantity?: number;
  categoryIds: string[];
}

export function resolveCampaignFilters(selection: CampaignSelection, categories: Category[]): ResolvedCampaignFilters {
  const categoryPattern = selection.mood === 'tech' ? /tecnologia|eletronico|eletrônico/i : null;
  const categoryIds = categoryPattern
    ? categories.filter((category) => categoryPattern.test(normalizeSearchText(category.name))).map((category) => category.id)
    : [];
  // Cada porta editorial só aplica sinais já publicados no contrato público.
  // A curadoria não infere estoque, preço ou uma técnica de personalização.
  // “Onboarding” e “colaboradores” descrevem contexto, não um formato de
  // produto. Só aplicamos kits quando a própria pessoa escolhe a direção
  // afetiva; os demais casos permanecem exploráveis e com filtros removíveis.
  //
  // O momento onboarding é o único que não tinha nenhum sinal estrutural para
  // aplicar: profile, materials, colors e categoryIds saíam todos vazios, e a
  // porta editorial abria o catálogo público inteiro. Medido no catálogo
  // canônico: `profile: 'kits'` daria 978 de 7931 produtos (ainda genérico) e
  // perderia 4 dos 25 itens de boas-vindas, que não são kits; as categorias
  // desses 25 somam ~1900 produtos. O único sinal que expressa a ocasião é o
  // termo, resolvido pelo grupo de sinônimos de onboarding em search.ts.
  const search = selection.moment === 'onboarding' ? 'onboarding' : undefined;
  const profile = selection.mood === 'afetivo'
    ? 'kits'
    : selection.moment === 'evento' || selection.moment === 'relacionamento' || selection.moment === 'reconhecimento'
      || selection.moment === 'sazonal' || selection.mood === 'premium' || selection.audience === 'clientes'
      || selection.audience === 'lideranca' || selection.audience === 'parceiros'
      ? 'featured'
      : undefined;
  const maxMinQuantity = selection.scale === 'ate-50'
    ? 50
    : selection.scale === '51-200'
      ? 200
      : selection.scale === '201-500'
        ? 500
        : undefined;

  return {
    search,
    profile,
    materials: selection.mood === 'sustentavel' ? ['reciclado'] : [],
    colors: selection.mood === 'divertido' ? ['colorido'] : [],
    ...(selection.audience === 'publico-evento' ? { personalizable: true } : {}),
    maxMinQuantity,
    categoryIds,
  };
}

export interface CampaignSignalExplanation {
  /** A resposta do briefing que gerou o sinal, ex.: "Clima: Sustentável". */
  source: string;
  /** O filtro efetivo aplicado, ex.: "Material reciclado". */
  target: string;
  /** Resposta do briefing que sustenta o sinal (N-174: remover o chip a desfaz). */
  selection?: keyof CampaignSelection;
  /** Valor da resposta, usado no rótulo do chip ("Clima: Sustentável → …"). */
  selectionValue?: string;
}

/**
 * Estado efetivo do catálogo no momento em que a explicação é renderizada.
 * Quando a pessoa escolhe uma coleção, categoria, busca ou SKU exato, esses
 * sinais substituem os do briefing e não devem aparecer como se tivessem vindo
 * dele (PF-40). Cor e material são a exceção: a consulta soma as escolhas do
 * painel às do briefing (união, OR), então escolher uma cor ou material não
 * desativa as opções derivadas da intenção e o sinal correspondente continua
 * visível. Só o SKU exato descarta cor e material por completo.
 */
export interface CampaignSignalContext {
  /** Coleção escolhida explicitamente (substitui o perfil derivado do briefing). */
  effectiveProfile?: 'featured' | 'new' | 'kits' | 'all';
  /** Categorias selecionadas explicitamente (substituem as do briefing). */
  selectedCategoryIds?: string[];
  /** Busca digitada (substitui o termo editorial do briefing). */
  query?: string;
  /** SKU exato (substitui categoria, cor e material do briefing). */
  exactSku?: string;
}

/**
 * Identifica qual resposta do briefing ativa a coleção "Em alta" (featured),
 * compartilhando a mesma regra de resolveCampaignFilters. Evita atribuir a
 * coleção a uma resposta que não a gerou (ex.: clima sem relação) e nunca
 * produzir "Momento: undefined".
 */
function featuredSource(selection: CampaignSelection): string {
  const momentLabel = optionLabel(CAMPAIGN_MOMENTS, selection.moment);
  const moodLabel = optionLabel(CAMPAIGN_MOODS, selection.mood);
  const audienceLabel = optionLabel(CAMPAIGN_AUDIENCES, selection.audience);
  // Ordem de precedência alinhada ao resolveCampaignFilters: momento,
  // clima premium, depois público.
  if (selection.moment === 'evento' || selection.moment === 'relacionamento' || selection.moment === 'reconhecimento' || selection.moment === 'sazonal') {
    return `Momento: ${momentLabel}`;
  }
  if (selection.mood === 'premium') return `Clima: ${moodLabel}`;
  if (selection.audience === 'clientes' || selection.audience === 'lideranca' || selection.audience === 'parceiros') {
    return `Público: ${audienceLabel}`;
  }
  return '';
}

/**
 * Liga cada resposta do briefing ao filtro efetivo que ela gerou, para a UI
 * mostrar a separação entre intenção e filtros (PF-40). Deriva do mesmo
 * resolveCampaignFilters para nunca divergir da regra aplicada na consulta.
 * Quando um contexto é informado, suprime os sinais que foram substituídos
 * por uma escolha explícita da pessoa no catálogo.
 */
export function campaignSignalExplanations(selection: CampaignSelection, categories: Category[], context: CampaignSignalContext = {}): CampaignSignalExplanation[] {
  const filters = resolveCampaignFilters(selection, categories);
  const result: CampaignSignalExplanation[] = [];
  const moodLabel = optionLabel(CAMPAIGN_MOODS, selection.mood);
  const audienceLabel = optionLabel(CAMPAIGN_AUDIENCES, selection.audience);
  const momentLabel = optionLabel(CAMPAIGN_MOMENTS, selection.moment);
  const scaleLabel = optionLabel(CAMPAIGN_SCALES, selection.scale);

  // SKU exato substitui categoria, cor e material derivados do briefing.
  const exactSkuOverrides = Boolean(context.exactSku);
  // Busca digitada vence o termo editorial do briefing.
  const queryOverrides = Boolean(context.query);
  // Coleção escolhida explicitamente substitui o perfil do briefing.
  const profileOverridden = Boolean(context.effectiveProfile && context.effectiveProfile !== filters.profile);
  // Categorias escolhidas explicitamente substituem as do briefing.
  const categoryOverridden = Boolean(context.selectedCategoryIds?.length);

  // Cor e material do briefing somam-se às escolhas do painel na consulta
  // (união). Por isso só o SKU exato, que descarta ambos, suprime o sinal.
  if (filters.materials.length && !exactSkuOverrides) {
    result.push({ source: `Clima: ${moodLabel}`, target: `Material ${filters.materials.join(', ')}`, selection: 'mood', selectionValue: moodLabel });
  }
  if (filters.colors.length && !exactSkuOverrides) {
    result.push({ source: `Clima: ${moodLabel}`, target: `Cor ${filters.colors.join(', ')}`, selection: 'mood', selectionValue: moodLabel });
  }
  if (filters.categoryIds.length && !exactSkuOverrides && !categoryOverridden) {
    const names = filters.categoryIds.map((id) => categories.find((category) => category.id === id)?.name).filter(Boolean);
    result.push({ source: `Clima: ${moodLabel}`, target: `Categoria ${names.join(', ') || 'Tecnologia'}`, selection: 'mood', selectionValue: moodLabel });
  }
  if (filters.personalizable) result.push({ source: `Público: ${audienceLabel}`, target: 'Personalizável', selection: 'audience', selectionValue: audienceLabel });
  if (filters.profile === 'kits' && !profileOverridden) result.push({ source: `Clima: ${moodLabel}`, target: 'Coleção Kits & combos', selection: 'mood', selectionValue: moodLabel });
  if (filters.profile === 'featured' && !profileOverridden) {
    const source = featuredSource(selection);
    if (source) result.push({ source, target: 'Coleção Em alta', selection: 'mood', selectionValue: moodLabel });
  }
  // O SKU exato descarta o termo editorial na consulta (buildCatalogParams),
  // então a curadoria de boas-vindas deixa de influenciar o resultado.
  if (filters.search && !queryOverrides && !exactSkuOverrides) result.push({ source: `Momento: ${momentLabel}`, target: 'Curadoria de boas-vindas', selection: 'moment', selectionValue: momentLabel });
  if (filters.maxMinQuantity) result.push({ source: `Escala: ${scaleLabel}`, target: `Mínimo até ${filters.maxMinQuantity} un.`, selection: 'scale', selectionValue: scaleLabel });
  return result;
}
