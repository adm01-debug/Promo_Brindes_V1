import { useEffect, useMemo, useRef, useState } from 'react';

import { useSearchParams } from 'react-router-dom';
import { type CatalogFilterDimension, trackFunnelEvent } from './analytics';
import { fetchProductsByIds, sanitizeSearch } from './catalog';
import {
  campaignBriefFromSelection,
  campaignLabels,
  campaignSelectionCount,
  campaignSignalExplanations,
  parseCampaignSelection,
  resolveCampaignFilters,
  type CampaignSelection,
} from './campaignPresets';
import { normalizeCampaignBrief } from './campaignBrief';
import { filterLabel, PROFILE_OPTIONS } from './catalogFilters';
import {
  categoryQueryIds,
  colorFilterIds,
  materialFilterIds,
  parseCatalogPage,
  parseCategoryIds,
  parseFilterIds,
  serializeFilterIds,
  type ProfileParam,
} from './catalogFilters';
import { loadCatalogComparison, loadComparisonIds, saveCatalogComparison } from './catalogComparison';
import { STORAGE_KEYS } from './storageKeys';
import { rankCatalogProducts } from './catalogRanking';
import { getIdeaLanding } from './ideaLandings';
import type { CatalogQuery } from './catalog';
import { useAllCategories, useCatalog } from './hooks';
import { useCatalogInfinite } from './catalogInfinite';
import { isSkuQuery, normalizeSku, suggestSearchCorrection } from './search';
import { useQuoteCart } from '../context/quoteCart';
import type { CatalogProduct } from '../types';
import { scrollToTop } from './scrollBehavior';
import { restoreFocus } from './overlayDismiss';
import { useDialogLayer } from './dialogLayer';
import { readSearchDraft, scheduleSearchDraft, writeSearchDraft } from './searchDraft';
import { useOverlayHistory } from './useOverlayHistory';

/** N-164: um filtro ativo com rótulo, origem e a remoção que o undo dele. */
export interface ActiveFilter {
  key: string;
  label: string;
  origin: string;
  remove: () => void;
}

function validProfile(value: string | null): ProfileParam {
  return value === 'destaques' || value === 'novos' || value === 'kits' ? value : 'todos';
}

function validSort(value: string | null): 'curadoria' | 'recentes' | 'nome' {
  return value === 'recentes' || value === 'nome' ? value : 'curadoria';
}

/** N-161: refinar substitui a entrada, mudar de lugar (busca) empilha — ver abaixo. */

/** N-016: política única de histórico do catálogo. Mudar de lugar (busca, categoria,
 * página, perfil) empilha uma entrada, para voltar desfazer a decisão; refinar
 * (ordem, cor, material, embalagem) substitui, para não encher o histórico de ajustes. */
export type CatalogHistoryPolicy = 'push' | 'replace';

const PLACE_PARAMS = new Set(['q', 'sku', 'categorias', 'categoria', 'nome', 'pagina', 'perfil']);

/** N-056: retorno explícito das páginas que entregam o visitante ao catálogo.
 * O parâmetro é validado contra os tipos conhecidos, nunca vira link da URL:
 * rótulo e destino saem daqui, então `origem` não abre redirecionamento. */
export const catalogOrigin = (value?: string | null): { label: string; to: string } | null => {
  const [key, slug] = (value || '').split(':');
  const landing = getIdeaLanding(slug);
  if (key === 'ideia') return landing ? { label: `Voltar à ideia: ${landing.title}`, to: `/ideias/${landing.id}` } : { label: 'Voltar às ideias', to: '/ideias' };
  if (key === 'colecao') return slug ? { label: 'Voltar à coleção', to: `/catalogos?colecao=${encodeURIComponent(slug)}` } : null;
  if (key === 'kit') return { label: 'Voltar ao kit', to: '/montar-kit' };
  if (key === 'home') return { label: 'Voltar ao início', to: '/' };
  return null;
};

/** Origem como valor de `origem` na URL do catálogo (N-056). */
export const catalogOriginParam = (key: string, slug?: string): string => (slug ? `${key}:${slug}` : key);

export function catalogHistoryPolicy(values: Record<string, string | null>): CatalogHistoryPolicy {
  return Object.keys(values).some((key) => PLACE_PARAMS.has(key)) ? 'push' : 'replace';
}

/** Estado e efeitos do radar, separado da apresentação para tornar contratos
 * de URL, campanha, comparação e busca verificáveis sem acoplar à marcação. */
/** N-172: texto anunciado do total de resultados, com a contagem de filtros. */
export function catalogResultsSummary(input: { loading: boolean; error: unknown; total: number; activeFilterCount: number }): string {
  if (input.loading) return 'Buscando produtos…';
  if (input.error) return 'Não foi possível concluir a busca.';
  const total = `${input.total.toLocaleString('pt-BR')} ${input.total === 1 ? 'produto encontrado' : 'produtos encontrados'}`;
  const filters = input.activeFilterCount;
  return filters > 0 ? `${total} com ${filters} ${filters === 1 ? 'filtro ativo' : 'filtros ativos'}` : total;
}

export function useCatalogPageState(options: { catalogoContinuo?: boolean } = {}) {
  // Z-061: no modo continuo quem manda na lista e o cursor, nao a pagina da URL.
  const catalogoContinuo = options.catalogoContinuo === true;
  const cart = useQuoteCart();
  const [params, setParams] = useSearchParams();
  const paramsKey = params.toString();
  const rawQuery = params.get('q') || '';
  const query = sanitizeSearch(rawQuery);
  const rawExactSku = params.get('sku') || '';
  // N-056: origem vinda da ideia, da coleção, do kit ou da home.
  const origin = catalogOrigin(params.get('origem'));
  const exactSku = normalizeSku(rawExactSku);
  const skuQueryActive = Boolean(exactSku);
  const legacyCategoryId = params.get('categoria') || '';
  const categoryNameParam = params.get('nome') || '';
  const selectedCategoryIds = parseCategoryIds(params.get('categorias') || legacyCategoryId);
  const selectedColors = parseFilterIds(params.get('cores'), colorFilterIds);
  const selectedMaterials = parseFilterIds(params.get('materiais'), materialFilterIds);
  const personalizable = params.get('personalizavel') === '1';
  const giftPackaging = params.get('embalagem') === '1';
  const profile = validProfile(params.get('perfil'));
  const profileWasExplicitlySet = params.has('perfil');
  const sort = validSort(params.get('ordem'));
  const page = parseCatalogPage(params.get('pagina'));
  const campaignSelection = parseCampaignSelection(params);
  const campaignCount = campaignSelectionCount(campaignSelection);
  const campaignKey = `${campaignSelection.moment || ''}|${campaignSelection.audience || ''}|${campaignSelection.scale || ''}|${campaignSelection.mood || ''}`;
  // CA 030: a data especial tambem carrega publico e intencao da campanha.
  const occasionCampaign = useMemo(() => {
    const parsed = normalizeCampaignBrief({
      source: 'commemorative_date',
      occasion: { id: params.get('ocasiao'), name: params.get('ocasiao_nome'), date: params.get('ocasiao_data') },
      moment: params.get('momento'),
      audience: params.get('publico'),
    });
    if (!parsed) return undefined;
    if (!parsed.occasion) return normalizeCampaignBrief({ source: 'finder', moment: parsed.moment, audience: parsed.audience });
    return parsed;
  }, [params]);
  // N-176: sem termo na URL, o campo volta com o rascunho da sessão. Lido uma vez,
  // antes do efeito que zera o campo quando a URL não tem busca.
  const persistedDraftRef = useRef(readSearchDraft());
  const [searchInput, setSearchInput] = useState(() => query || persistedDraftRef.current);
  const [retryKey, setRetryKey] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  // N-166: a comparação chega por `?comparar=`, o que a torna compartilhável.
  const [comparison, setComparison] = useState<CatalogProduct[]>(() => loadComparisonIds(new URLSearchParams(window.location.search)));
  const [comparisonExpanded, setComparisonExpanded] = useState(() => typeof window === 'undefined' || window.innerWidth > 760);
  const [comparisonNotice, setComparisonNotice] = useState('');
  // E-099: cada tentativa no limite troca o nó do aviso; texto igual não é reanunciado.
  const [comparisonNoticeAttempt, setComparisonNoticeAttempt] = useState(0);
  const comparisonControlRefs = useRef(new Map<string, HTMLButtonElement>());
  // Uma revalidação anterior pode terminar depois de uma inclusão mais recente.
  // Sem este contador, a resposta menor (ex.: 1 item) removia silenciosamente
  // os itens 2 e 3 que a pessoa acabou de colocar na comparação.
  const comparisonRefreshEpochRef = useRef(0);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDialogRef = useRef<HTMLDivElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const trackedCatalogViewsRef = useRef(new Set<string>());
  const categories = useAllCategories(retryKey);
  const campaignFilters = useMemo(
    () => resolveCampaignFilters(campaignSelection, categories.data),
    // A chave estabiliza o objeto lido da URL e evita recalcular por identidade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [campaignKey, categories.data],
  );
  const campaignNeedsCategories = campaignSelection.mood === 'tech' && selectedCategoryIds.length === 0;
  const campaignCategoryMissing = campaignNeedsCategories && !categories.loading && !categories.error && campaignFilters.categoryIds.length === 0;
  const catalogEnabled = !campaignNeedsCategories || (!categories.loading && !categories.error && !campaignCategoryMissing);
  const effectiveCategoryIds = selectedCategoryIds.length ? selectedCategoryIds : campaignFilters.categoryIds;
  const catalogCategoryIds = useMemo(() => categoryQueryIds(categories.data, effectiveCategoryIds), [categories.data, effectiveCategoryIds]);
  const effectiveColors = [...new Set([...selectedColors, ...campaignFilters.colors])];
  const effectiveMaterials = [...new Set([...selectedMaterials, ...campaignFilters.materials])];
  const effectivePersonalizable = personalizable || Boolean(campaignFilters.personalizable);
  const effectiveProfile = profileWasExplicitlySet
    ? profile === 'destaques' ? 'featured' : profile === 'novos' ? 'new' : profile === 'kits' ? 'kits' : 'all'
    : campaignFilters.profile || (profile === 'destaques' ? 'featured' : profile === 'novos' ? 'new' : profile === 'kits' ? 'kits' : 'all');
  const campaignSignals = useMemo(
    () => campaignSignalExplanations(campaignSelection, categories.data, {
      effectiveProfile,
      selectedCategoryIds,
      query,
      exactSku: skuQueryActive ? exactSku : undefined,
    }),
    // A chave estabiliza a seleção lida da URL; os demais termos refletem as
    // escolhas efetivas que podem substituir os sinais do briefing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [campaignKey, categories.data, effectiveProfile, selectedCategoryIds, query, exactSku, skuQueryActive],
  );
  const campaignSignalChips = useMemo(
    // N-174: cada sinal que o briefing aplicou vira chip removível — tirar o chip
    // desfaz só a resposta que o gerou, sem abandonar a curadoria inteira.
    () => campaignSignals.filter((signal) => signal.selection).map((signal, index) => ({
      key: `sinal-${index}-${signal.selection}`,
      label: `${signal.source} → ${signal.target}`,
      origin: 'Briefing' as const,
      remove: () => { if (signal.selection) removeCampaignFilter(signal.selection); },
    })),
    // `removeCampaignFilter` depende de `updateParams` (recriada a cada render) e
    // a lista acompanha apenas os sinais calculados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [campaignSignals],
  );
  const filterPanelProfile: ProfileParam = effectiveProfile === 'featured' ? 'destaques' : effectiveProfile === 'new' ? 'novos' : effectiveProfile === 'kits' ? 'kits' : 'todos';
  const catalogQuery: CatalogQuery = {
    // A busca digitada vence o termo da campanha: quem escreve na barra está
    // redefinindo o recorte, não acumulando sobre ele. Quando a busca textual
    // não encontrou correspondência e a pessoa optou pelo SKU exato, o
    // `exactSku` assume — um código de produto não deve ser reinterpretado como
    // termo de busca textual.
    page, pageSize: 24, search: skuQueryActive ? undefined : (query || campaignFilters.search), exactSku: skuQueryActive ? exactSku : undefined,
    categoryIds: catalogCategoryIds, colors: effectiveColors, materials: effectiveMaterials,
    personalizable: effectivePersonalizable, giftPackaging, maxMinQuantity: campaignFilters.maxMinQuantity, profile: effectiveProfile,
    sort: sort === 'recentes' ? 'newest' : sort === 'nome' ? 'name' : 'curated',
  };
  // No modo continuo a pagina da URL deixa de valer: uma unica fonte (o cursor)
  // monta a lista, entao o useCatalog fica desligado para nao pedir duas vezes.
  const catalog = useCatalog(catalogQuery, retryKey, catalogEnabled && !catalogoContinuo);
  // Z-061: 12 por recorte e a proxima pagina a quatro itens do fim.
  const catalogInfinite = useCatalogInfinite(catalogQuery, {
    pageSize: 12,
    prefetchDistance: 4,
    enabled: catalogoContinuo && catalogEnabled,
    refreshKey: retryKey,
  });
  const catalogError = campaignNeedsCategories
    ? categories.error || (campaignCategoryMissing ? 'Não foi possível localizar a categoria de tecnologia neste momento.' : (catalogoContinuo ? catalogInfinite.error : catalog.error))
    : (catalogoContinuo ? catalogInfinite.error : catalog.error);
  const catalogLoading = !catalogError && ((campaignNeedsCategories && categories.loading) || (catalogoContinuo ? catalogInfinite.loading : catalog.loading));
  // "Nome" e "Mais recentes" são escolhas explícitas da pessoa. A API já
  // ordena esse recorte (inclusive entre páginas); reordená-lo aqui por flags
  // editoriais quebraria o contrato visual e faria a página 1 parecer correta
  // enquanto a ordem global permanecesse inconsistente. Curadoria é aplicada
  // apenas quando essa é a ordem selecionada.
  // `campaignSelection` e recriado a cada render, mas deriva so de `params`:
  // usar a URL como dependencia mantem a identidade da lista estavel entre
  // renders do mesmo recorte (o catalogo continuo do celular depende dela) e
  // evita refazer o ranking sem necessidade.
  const catalogSourceProducts = catalogoContinuo ? catalogInfinite.products : catalog.data.products;
  const rankedCatalogProducts = useMemo(() => sort === 'curadoria'
    ? rankCatalogProducts(catalogSourceProducts, { query, campaign: campaignSelection })
    : catalogSourceProducts,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [catalogSourceProducts, paramsKey, query, sort]);
  const rankedCatalog = useMemo(() => ({
    ...catalog,
    data: {
      ...catalog.data,
      products: rankedCatalogProducts,
      // No modo continuo o total e o da consulta inteira, nao o do recorte.
      total: catalogoContinuo ? catalogInfinite.total : catalog.data.total,
      pageSize: catalogoContinuo ? 12 : catalog.data.pageSize,
    },
    loading: catalogLoading,
    error: catalogError,
    stale: catalogoContinuo ? catalogInfinite.stale : catalog.stale,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [catalog, catalogError, catalogInfinite.loading, catalogInfinite.products.length, catalogInfinite.stale, catalogInfinite.total, catalogoContinuo, rankedCatalogProducts]);
  const categoryNameById = useMemo(() => new Map(categories.data.map((item) => [item.id, item.name])), [categories.data]);
  const selectedCategoryId = selectedCategoryIds[0];
  const selectedCategoryName = selectedCategoryIds.length === 1 && selectedCategoryId ? categoryNameById.get(selectedCategoryId) || categoryNameParam : '';
  const totalPages = Math.max(1, Math.ceil(catalog.data.total / catalog.data.pageSize));
  // Z-060: identidade do recorte (tudo menos a pagina). A lista continua do
  // celular reinicia quando o recorte muda e continua ao avancar de pagina.
  const catalogQueryKey = useMemo(() => {
    const next = new URLSearchParams(params);
    next.delete('pagina');
    return next.toString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);
  const selectedCampaignLabels = campaignLabels(campaignSelection);
  const profileLabel = PROFILE_OPTIONS.find((item) => item.value === profile)?.label || 'Perfil';
  const occasionLabel = occasionCampaign?.occasion?.name || '';
  // N-164: os chips são a fonte única da contagem — antes, o contador somava a
  // campanha e o painel mostrava um chip por sinal, então número e lista divergiam.
  const activeFilters: ActiveFilter[] = useMemo(() => [
    occasionLabel && { key: 'ocasiao', label: occasionLabel, origin: 'Data comemorativa', remove: clearOccasion },
    query && { key: 'q', label: `Busca: ${query}`, origin: 'Busca', remove: () => { setSearchInput(''); writeSearchDraft(''); updateParams({ q: null }); } },
    ...selectedCampaignLabels.map((item) => ({ key: `campanha-${item.key}`, label: item.label, origin: 'Briefing', remove: () => removeCampaignFilter(item.key) })),
    ...campaignSignalChips,
    ...selectedCategoryIds.map((id) => ({ key: `categoria-${id}`, label: categoryNameById.get(id) || 'Categoria', origin: 'Categoria', remove: () => toggleCategory(id) })),
    profileWasExplicitlySet && profile !== 'todos' && { key: 'perfil', label: profileLabel, origin: 'Perfil', remove: () => updateParams({ perfil: null }) },
    ...selectedColors.map((id) => ({ key: `cor-${id}`, label: `Cor: ${filterLabel('color', id)}`, origin: 'Cor', remove: () => toggleParamValue('cores', selectedColors, id) })),
    ...selectedMaterials.map((id) => ({ key: `material-${id}`, label: `Material: ${filterLabel('material', id)}`, origin: 'Material', remove: () => toggleParamValue('materiais', selectedMaterials, id) })),
    effectivePersonalizable && { key: 'personalizavel', label: 'Personalizável', origin: 'Personalização', remove: () => updateParams({ personalizavel: null }) },
    giftPackaging && { key: 'embalagem', label: 'Com embalagem', origin: 'Embalagem', remove: () => updateParams({ embalagem: null }) },
  ].filter((item): item is ActiveFilter => Boolean(item)),
  // A lista é derivada da URL a cada render; as dependências cobrem só o que a compõe.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [occasionLabel, query, campaignSelection, campaignSignalChips, selectedCategoryIds, categoryNameById, profileWasExplicitlySet, profile, selectedColors, selectedMaterials, effectivePersonalizable, giftPackaging]);
  const activeFilterCount = activeFilters.length;
  // N-178: só o total de filtros (`catalog_result_viewed.active_filters`) não diz
  // qual dimensão o visitante usou. A comparação é feita sobre a URL, então o
  // mesmo evento cobre chip, painel, link compartilhado e o botão voltar.
  const occasionId = params.get('ocasiao') || '';
  const filterSnapshot = useMemo<Record<CatalogFilterDimension, string>>(() => ({
    categoria: selectedCategoryIds.join(','),
    cor: selectedColors.join(','),
    material: selectedMaterials.join(','),
    campanha: campaignCount ? campaignKey : '',
    destaque: profileWasExplicitlySet ? profile : '',
    personalizavel: personalizable ? '1' : '',
    embalagem: giftPackaging ? '1' : '',
    ocasiao: occasionId,
    ordem: sort,
  }), [campaignCount, campaignKey, giftPackaging, occasionId, personalizable, profile, profileWasExplicitlySet, selectedCategoryIds, selectedColors, selectedMaterials, sort]);
  const previousFilterSnapshotRef = useRef(filterSnapshot);
  useEffect(() => {
    const previous = previousFilterSnapshotRef.current;
    previousFilterSnapshotRef.current = filterSnapshot;
    const dimensions = Object.keys(filterSnapshot) as CatalogFilterDimension[];
    const changed = dimensions.filter((dimension) => previous[dimension] !== filterSnapshot[dimension]);
    if (!changed.length) return;
    // Limpeza de vários filtros de uma vez (botão "limpar") vira um evento único:
    // emitir um por dimensão inflaria a contagem de limpezas. Ordenação não é
    // filtro — sai no evento da própria dimensão, mas não conta como filtro ativo.
    const removed = changed.filter((dimension) => dimension !== 'ordem' && previous[dimension]);
    const activeAfter = dimensions.some((dimension) => dimension !== 'ordem' && filterSnapshot[dimension]);
    if (!activeAfter && removed.length > 1) {
      trackFunnelEvent('filter_changed', { dimension: 'todos', action: 'cleared', active_filters: 0 });
      return;
    }
    changed.forEach((dimension) => trackFunnelEvent('filter_changed', { dimension, action: filterSnapshot[dimension] ? 'applied' : 'removed', active_filters: activeFilterCount }));
  }, [activeFilterCount, filterSnapshot]);
  const searchCorrection = useMemo(() => suggestSearchCorrection(query), [query]);
  const comparisonIds = useMemo(() => comparison.map((product) => product.id).sort().join(','), [comparison]);

  // Só um termo novo na URL reescreve o campo: ao montar sem `q`, o rascunho da
  // sessão (N-176) é quem preenche.
  const queryRef = useRef(query);
  useEffect(() => {
    if (queryRef.current === query) return;
    queryRef.current = query;
    setSearchInput(query);
  }, [query]);
  useEffect(() => scheduleSearchDraft(searchInput), [searchInput]);
  // Guarda se havia campanha ativa na última execução do efeito. Em montagem
  // nova do /catalogo (ex.: "Adicionar mais produtos" vindo do orçamento) não há
  // estado anterior, então o contexto do carrinho é preservado — só limpamos em
  // transição ativa → inativa dentro desta mesma sessão (remover o último filtro).
  const campaignActiveRef = useRef<boolean | null>(null);
  useEffect(() => {
    const brief = occasionCampaign || campaignBriefFromSelection(campaignSelection);
    const nowActive = Boolean(brief);
    const wasActive = campaignActiveRef.current;
    campaignActiveRef.current = nowActive;
    if (brief) cart.setCampaign(brief);
    // Sem recorte de campanha ativo, o contexto do carrinho não deve reter uma
    // direção descartada: limpar tudo ou remover o último filtro no catálogo
    // não pode fazer o briefing herdar um contexto errado rumo ao comercial.
    else if (wasActive && !nowActive) cart.setCampaign(undefined);
    // campaignKey estabiliza campaignSelection, lido pela closure deste efeito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignKey, cart, occasionCampaign]);
  useEffect(() => { saveCatalogComparison(comparison); }, [comparison]);
  // N-166: comparação marcada em outra aba aparece aqui; o retrato vem daquela aba.
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== STORAGE_KEYS.catalogComparison.name) return;
      setComparison(loadCatalogComparison());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  // N-166: o que está comparado fica na URL; o retorno do navegador a atualiza.
  const comparisonKey = useMemo(() => comparison.map((product) => product.id).join(','), [comparison]);
  useEffect(() => {
    const current = new URLSearchParams(window.location.search).get('comparar') || '';
    if (current === comparisonKey) return;
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (comparisonKey) next.set('comparar', comparisonKey); else next.delete('comparar');
      return next;
    }, { replace: true });
    // setParams é estável; a troca só precisa reagir à própria comparação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comparisonKey]);
  useEffect(() => {
    if (!comparisonIds) return;
    const controller = new AbortController();
    const requestEpoch = ++comparisonRefreshEpochRef.current;
    void fetchProductsByIds(comparisonIds.split(',').filter(Boolean), controller.signal)
      .then((available) => {
        if (comparisonRefreshEpochRef.current !== requestEpoch) return;
        const byId = new Map(available.map((product) => [product.id, product]));
        setComparison((current) => {
          // A checagem dentro do setter cobre a janela entre a resposta HTTP e
          // a atualização de estado concorrente do React.
          if (current.map((product) => product.id).sort().join(',') !== comparisonIds) return current;
          const next = current.flatMap((product) => byId.has(product.id) ? [byId.get(product.id)!] : []);
          const missing = current.length - next.length;
          setComparisonNotice(missing ? `${missing === 1 ? 'Uma referência não está mais ativa e foi retirada da comparação.' : `${missing} referências não estão mais ativas e foram retiradas da comparação.`}` : '');
          return next;
        });
      })
      .catch(() => {
        if (comparisonRefreshEpochRef.current === requestEpoch && !controller.signal.aborted) {
          setComparisonNotice('Não foi possível atualizar as referências agora; os dados exibidos são o último retrato salvo.');
        }
      });
    return () => {
      controller.abort();
      // Invalida callbacks que já tenham passado pela camada de fetch.
      if (comparisonRefreshEpochRef.current === requestEpoch) comparisonRefreshEpochRef.current += 1;
    };
  }, [comparisonIds]);
  useEffect(() => {
    if (!catalog.data.products.length) return;
    setComparison((current) => {
      const next = current.map((item) => catalog.data.products.find((product) => product.id === item.id) || item);
      return next.every((item, index) => item === current[index]) ? current : next;
    });
  }, [catalog.data.products]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 47.5em)');
    const update = () => setComparisonExpanded(!media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (rawQuery === query) return;
    const next = new URLSearchParams(params);
    if (query) next.set('q', query); else next.delete('q');
    setParams(next, { replace: true });
  }, [params, query, rawQuery, setParams]);
  useEffect(() => {
    if (catalogLoading || catalogError || page <= totalPages) return;
    const next = new URLSearchParams(params);
    if (totalPages > 1) next.set('pagina', String(totalPages)); else next.delete('pagina');
    setParams(next, { replace: true });
  }, [catalogError, catalogLoading, page, params, setParams, totalPages]);
  useEffect(() => {
    // N-175: o parâmetro antigo `categoria` (link de home, cabeçalho e ficha) é
    // migrado para `categorias`, para toda URL gerada daqui em diante ser a mesma.
    if (!params.has('categoria')) return;
    const next = new URLSearchParams(params);
    if (!next.get('categorias')) next.set('categorias', next.get('categoria') || '');
    next.delete('categoria');
    setParams(next, { replace: true });
  }, [params, setParams]);
  useEffect(() => {
    // N-162: resultados anteriores ficam como desatualizados, não como esqueleto.
    // `stale` é o intervalo em que a consulta já mudou e o estado ainda descreve
    // a anterior: sem esta guarda o evento sairia com `has_query` da busca nova e
    // a contagem de resultados da busca antiga.
    if (catalogLoading || catalogError || catalog.stale) return;
    const viewKey = `${paramsKey}|${catalog.data.total}`;
    if (trackedCatalogViewsRef.current.has(viewKey)) return;
    trackedCatalogViewsRef.current.add(viewKey);
    // A busca por SKU exato troca `q` por `sku` (NOVO-CA-22): sem `skuQueryActive`
    // o evento classificado como busca sairia com `has_query: false`.
    trackFunnelEvent('catalog_result_viewed', { result_count: catalog.data.total, page: catalog.data.page, active_filters: activeFilterCount, campaign: campaignCount > 0, has_query: Boolean(query) || skuQueryActive });
  }, [activeFilterCount, campaignCount, catalog.data.page, catalog.data.total, catalog.stale, catalogError, catalogLoading, paramsKey, query, skuQueryActive]);
  // N-168: o painel de filtros do celular entra no histórico, então o gesto de
  // voltar fecha o painel em vez de desfazer um filtro sem querer.
  useOverlayHistory(mobileFiltersOpen, () => setMobileFiltersOpen(false));
  // N-032: o painel de filtros usa o mesmo papel de diálogo das outras
  // sobreposições. O gatilho é lido na hora de fechar, porque o botão pode ter
  // sido trocado por outro render.
  useDialogLayer({
    open: mobileFiltersOpen,
    layerRef: mobileDialogRef,
    onEscape: () => setMobileFiltersOpen(false),
    focusOnOpen: () => mobileCloseRef.current?.focus(),
    focusable: 'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    visibleOnly: true,
    onClosedFocus: () => restoreFocus(mobileTriggerRef.current),
  });

  function updateParams(values: Record<string, string | null>, scroll = false, policy?: CatalogHistoryPolicy) {
    const next = new URLSearchParams(params);
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    if (!('pagina' in values)) next.delete('pagina');
    // N-016: mudança de lugar empilha; refinamento substitui.
    setParams(next, { replace: (policy ?? catalogHistoryPolicy(values)) === 'replace' });
    // E-098/N-091: a preferência por menos movimento é decidida em scrollBehavior.
    if (scroll) scrollToTop();
  }
  function submitSearch(value: string, suggestion = false) {
    trackFunnelEvent('search_started', { source: 'catalog', query_length: value.length, suggestion });
    updateParams({ q: value || null, sku: null }, true);
    // Submetido, o termo vive na URL: o rascunho deixa de existir.
    scheduleSearchDraft('');
  }
  // Fallback do NOVO-CA-22: quando a busca textual não encontrou correspondência
  // e o termo parece um código de produto, oferece a busca por SKU exato.
  function submitSkuExact(value: string) {
    trackFunnelEvent('search_started', { source: 'catalog', query_length: value.length, suggestion: false });
    updateParams({ q: null, sku: value || null }, true);
    scheduleSearchDraft('');
  }
  // N-165: limpar filtros não apaga a ordenação — filtrar e ordenar são controles distintos.
  // N-057: mostra de qual data o visitante veio e devolve o catálogo completo.
  function clearOccasion() {
    setParams((current) => { const next = new URLSearchParams(current); ['ocasiao', 'ocasiao_nome', 'ocasiao_data'].forEach((key) => next.delete(key)); return next; });
  }
  function clearAll() {
    setSearchInput('');
    writeSearchDraft('');
    setParams((current) => {
      const next = new URLSearchParams();
      const sort = current.get('ordem');
      if (sort) next.set('ordem', sort);
      return next;
    });
  }
  function toggleParamValue(key: 'cores' | 'materiais', current: string[], value: string) {
    updateParams({ [key]: serializeFilterIds(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]) });
  }
  function toggleCategory(id: string) {
    const next = selectedCategoryIds.includes(id) ? selectedCategoryIds.filter((item) => item !== id) : [...selectedCategoryIds, id];
    updateParams({ categorias: serializeFilterIds(next), categoria: null, nome: null });
  }
  function removeCampaignFilter(key: keyof CampaignSelection) {
    updateParams({ [key === 'moment' ? 'momento' : key === 'audience' ? 'publico' : key === 'scale' ? 'escala' : 'clima']: null });
  }
  function toggleComparison(product: CatalogProduct) {
    setComparison((current) => {
      const exists = current.some((item) => item.id === product.id);
      if (exists) { const next = current.filter((item) => item.id !== product.id); trackFunnelEvent('comparison_changed', { item_count: next.length, action: 'removed' }); return next; }
      if (current.length >= 3) {
        // E-099: o botao fica acionavel mesmo no limite para explicar o motivo
        // em regiao de status; antes so o aria-describedby (invisivel) contava.
        setComparisonNotice('A comparação comporta até três produtos. Remova um para incluir outro.');
        setComparisonNoticeAttempt((attempt) => attempt + 1);
        // No celular o painel nasce recolhido e o aviso ficaria oculto.
        setComparisonExpanded(true);
        // O painel aberto sobe e cobre os cartões: rolar até ele mostra o motivo
        // onde o aviso aparece. Fora daqui o painel nasce recolhido no celular,
        // e as asserções dos testes esperam o aviso, não um clique no painel.
        if (!comparisonExpanded)
          window.requestAnimationFrame(() => document.querySelector('.compare-tray')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
        return current;
      }
      setComparisonNotice('');
      const next = [...current, product];
      trackFunnelEvent('comparison_changed', { item_count: next.length, action: 'added' });
      return next;
    });
  }
  function removeComparison(product: CatalogProduct) {
    toggleComparison(product);
    window.requestAnimationFrame(() => comparisonControlRefs.current.get(product.id)?.focus());
  }
  function clearComparison() { setComparison([]); trackFunnelEvent('comparison_changed', { item_count: 0, action: 'cleared' }); }

  const filterPanelProps = {
    categories: categories.data, categoriesLoading: categories.loading, categoriesError: categories.error, profile: filterPanelProfile,
    selectedCategoryIds, selectedColors: effectiveColors, selectedMaterials: effectiveMaterials, personalizable, giftPackaging,
    onProfileChange: (value: ProfileParam) => updateParams({ perfil: value === 'todos' && !campaignCount ? null : value }),
    onToggleCategory: toggleCategory, onClearCategories: () => updateParams({ categorias: null, categoria: null, nome: null }),
    onRetryCategories: () => setRetryKey((key) => key + 1),
    onToggleColor: (value: string) => campaignFilters.colors.includes(value) && !selectedColors.includes(value) ? removeCampaignFilter('mood') : toggleParamValue('cores', selectedColors, value),
    onToggleMaterial: (value: string) => campaignFilters.materials.includes(value) && !selectedMaterials.includes(value) ? removeCampaignFilter('mood') : toggleParamValue('materiais', selectedMaterials, value),
    onPersonalizableChange: (value: boolean) => campaignFilters.personalizable && !value && !personalizable ? removeCampaignFilter('audience') : updateParams({ personalizavel: value ? '1' : null }),
    onGiftPackagingChange: (value: boolean) => updateParams({ embalagem: value ? '1' : null }),
  };

  return {
    activeFilterCount, campaignCount, campaignSignals, catalogQueryKey, occasionLabel: occasionCampaign?.occasion?.name || '', catalog: rankedCatalog, catalogError, catalogLoading, categoryNameById, clearAll, clearComparison, comparison,
    comparisonControlRefs, comparisonExpanded, comparisonNotice, comparisonNoticeAttempt, effectiveColors, effectiveMaterials, filterPanelProfile, filterPanelProps,
    giftPackaging, isSkuQueryActive: Boolean(query) && isSkuQuery(query) && catalog.data.products.length === 0, mobileCloseRef, mobileDialogRef, mobileFiltersOpen,
    mobileTriggerRef, page, personalizable, profile, profileWasExplicitlySet, query, removeCampaignFilter, removeComparison, searchCorrection, searchInput,
    selectedCampaignLabels, activeFilters, occasionClear: clearOccasion, selectedCategoryIds, selectedCategoryName, selectedColors, selectedMaterials, setComparisonExpanded, setMobileFiltersOpen,
    // N-056: contexto de origem vindo da ideia, da coleção, do kit ou da home.
    origin, setSearchInput, setRetryKey, skuQueryActive, sort, submitSearch, submitSkuExact, toggleCategory, toggleComparison, toggleParamValue, totalPages, updateParams,
    exactSku,
    catalogMore: {
      hasMore: catalogInfinite.hasMore,
      // No modo continuo o recorte inicial tambem e "carregar mais" para o rodape;
      // no modo paginado o estado vem do hook paginado, como antes.
      loadingMore: catalogInfinite.loadingMore,
      fetchNext: catalogInfinite.fetchNext,
      onItemVisible: catalogInfinite.onItemVisible,
      cursor: catalogInfinite.cursor,
    },
  };
}
