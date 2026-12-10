import { track } from '@vercel/analytics';
import type { BeforeSendEvent } from '@vercel/analytics/react';
import type { QuoteBriefingForm, QuoteContact } from '../types';
import { measurementRefused } from './analyticsConsent';
import { experimentProperties } from './experiments';

// Contrato dos eventos de navegação, sobreposição, falha e briefing (lote L02).
// Os tipos abaixo só aceitam nomes de superfície, campo ou faixa: nunca o texto
// digitado, o rótulo do link nem a URL completa.
/** Onde o clique de navegação aconteceu (N-027, N-073, N-195). */
export type NavigationSurface = 'header' | 'mobile_menu' | 'footer' | 'floating' | 'breadcrumb' | 'back' | 'back_to_results';
/** Qual sobreposição abriu ou fechou (N-049). */
export type OverlayName = 'selection' | 'mobile_menu' | 'filters' | 'comparison' | 'dialog';
/** O que abriu a sobreposição; para a seleção, o gatilho de origem (N-192). */
export type OverlayTrigger = 'header' | 'floating' | 'card' | 'product' | 'kit' | 'auto' | 'button';
// N-192: fechar sem saber por onde perde a diferença entre gesto, Escape e botão.
export type OverlayCloseVia = 'close_button' | 'backdrop' | 'escape' | 'navigation' | 'action';
/** Bloco cujo carregamento falhou ou foi tentado de novo (N-096, N-196). */
export type LoadSurface = 'catalog' | 'featured' | 'categories' | 'product' | 'related' | 'idea' | 'chunk';
export type LoadFailureReason = 'network' | 'timeout' | 'server' | 'not_found' | 'unknown';
/** Nome do campo do briefing, nunca o valor (N-193, PF-120). */
export type QuoteFormField = keyof QuoteContact | keyof QuoteBriefingForm | 'availability' | 'asset_email';
/** Idade do rascunho em faixa, nunca o horário exato (N-194). */
export type DraftAgeBand = 'ate-1h' | 'ate-1d' | 'ate-7d' | 'acima-7d';
/** Tempo até a primeira seleção em faixa (PF-120). */
export type FirstSelectionBand = 'ate-30s' | 'ate-2min' | 'ate-10min' | 'acima-10min';
/** Origem editorial de uma visita ou seleção (NOVO-UX-06). */
export type EditorialSource = 'idea' | 'occasion' | 'catalog_library' | 'campaign_finder';
export type CatalogFilterDimension = 'categoria' | 'cor' | 'material' | 'campanha' | 'destaque' | 'personalizavel' | 'embalagem' | 'ocasiao' | 'ordem';
/** N-178: `todos` identifica a limpeza que apaga várias dimensões de uma vez. */
export type CatalogFilterChangeScope = CatalogFilterDimension | 'todos';

export interface FunnelEventMap {
  search_started: { source: 'home' | 'catalog' | 'header'; query_length: number; suggestion: boolean };
  campaign_finder_completed: { moment: string; audience: string; scale: string; mood: string; choices: number };
  campaign_finder_skipped: { choices: number };
  catalog_result_viewed: { result_count: number; page: number; active_filters: number; campaign: boolean; has_query: boolean; source?: EditorialSource; collection_id?: string };
  product_viewed: { product_id: string; category_id: string; source?: EditorialSource; collection_id?: string };
  product_saved: { product_id: string; category_id: string; has_color: boolean; source?: EditorialSource; collection_id?: string };
  selection_limit_reached: { item_count: number };
  product_shared: { product_id: string; mode: 'native' | 'copy' };
  comparison_changed: { item_count: number; action: 'added' | 'removed' | 'cleared' };
  catalog_library_filtered: { theme: string; has_query: boolean; result_count: number };
  catalog_collection_opened: { catalog_id: string; format: 'online' | 'pdf' | 'digital' };
  catalog_collection_shared: { catalog_id: string; format: 'online' | 'pdf' | 'digital' };
  catalog_shared: { result_count: number; active_filters: number; has_query: boolean };
  catalog_briefing_started: { source: 'library' };
  kit_composition_added: { component_count: number; kit_quantity: number };
  briefing_started: { item_count: number };
  quote_submitted: { item_count: number; has_deadline: boolean };
  // N-191: caminho de reserva. Abrir o rascunho de e-mail não é pedido enviado —
  // o visitante pode fechar o cliente de e-mail — e por isso tem evento próprio,
  // etapa intermediária do funil. O número de pedidos recebidos vem do banco.
  quote_email_draft_opened: { item_count: number };
  quote_submission_failed: { item_count: number; reason: 'network' | 'rate_limited' | 'conflict' | 'validation' | 'timeout' | 'unknown' };
  selection_printed: { item_count: number };
  selection_shared: { item_count: number; mode: 'native' | 'copy' };
  faq_opened: { scope: 'catalog' | 'product' | 'quote'; question: string };
  customer_access_requested: { method: 'email' | 'password' | 'create' | 'recover' };
  customer_history_viewed: { result_count: number; has_filter: boolean };
  customer_quote_repeated: { item_count: number };
  customer_adjustment_requested: { item_count: number };
  customer_proposal_opened: { version: number };
  social_link_opened: { network: 'instagram' | 'facebook' | 'pinterest' | 'youtube' };
  whatsapp_opened: { placement: 'contact' | 'utility' | 'footer' | 'catalog' | 'mobile_menu' };
  occasion_filtered: { has_query: boolean; audience: 'todos' | 'clientes' | 'colaboradores' | 'eventos' | 'comunidade'; month: number; result_count: number };
  occasion_opened: { occasion_id: string; year: number };
  occasion_saved: { occasion_id: string; saved: boolean };
  occasion_shared: { occasion_id: string; mode: 'native' | 'copy' };
  occasion_exported: { occasion_id: string; type: 'occasion' | 'planning' };
  occasion_catalog_opened: { occasion_id: string; idea: string };
  idea_landing_viewed: { topic: string; result_count: number };
  // N-065: o índice abre a mesma curadoria da landing; separar o evento mantém
  // a conversão da landing comparável com a do índice.
  idea_index_opened: { topic: string; placement: 'card' | 'atalho' };
  idea_catalog_opened: { topic: string; placement: 'hero' | 'referencias' };
  contact_submitted: { channel: 'form'; has_message: boolean };
  contact_draft_opened: { has_message: boolean };
  briefing_asset_uploaded: { kind: string; mime: string; size_band: 'ate-1mb' | 'ate-5mb' | 'acima-5mb' };
  selection_item_removed: { item_count: number; via: 'item' | 'clear' };
  shared_selection_opened: { item_count: number; persistent: boolean };
  // PF-54: feedback de clareza, resumo editado e conflito de campanha.
  // Nenhum destes eventos transporta texto digitado pelo visitante: só a
  // dimensão editada, se ficou preenchida e qual foi a resposta escolhida.
  feedback_answered: { scope: 'envio'; answer: 'sim' | 'parcial' | 'nao'; has_campaign: boolean };
  feedback_declined: { scope: 'envio'; has_campaign: boolean };
  summary_edited: { field: 'actionName' | 'eventDate' | 'deadlineFlexibility' | 'budgetScope' | 'budgetRange' | 'responseChannel' | 'brandAssetStatus'; filled: boolean };
  // Mede ajuste e remoção do contexto de campanha recuperado no proprio orcamento.
  // Nao mede troca de direcao no catalogo (ver campaign_finder_completed).
  campaign_context_adjusted: { resolution: 'editada' | 'removida'; fields: number };
  // `origin`, `destination` e `route` passam por redactAnalyticsPathname antes
  // do envio: query, fragmento e identificadores nunca saem do navegador.
  navigation_used: { surface: NavigationSurface; destination: string; origin: string };
  // A seleção tem evento próprio por ser a micro-conversão central do funil;
  // overlay_* cobre as demais sobreposições e o fechamento de todas.
  selection_opened: { trigger: OverlayTrigger; item_count: number };
  overlay_opened: { overlay: OverlayName; trigger: OverlayTrigger };
  overlay_closed: { overlay: OverlayName; via: OverlayCloseVia };
  load_failed: { surface: LoadSurface; route: string; reason?: LoadFailureReason };
  load_retried: { surface: LoadSurface; route: string };
  filter_changed: { dimension: CatalogFilterChangeScope; action: 'applied' | 'removed' | 'cleared'; active_filters: number };
  quote_validation_failed: { field: QuoteFormField };
  quote_draft_resumed: { age_band: DraftAgeBand; item_count: number };
  quote_draft_discarded: { age_band: DraftAgeBand };
  briefing_abandoned: { last_field: QuoteFormField | 'none'; filled_fields: number };
  kit_composition_started: { component_count: number };
  first_selection_made: { elapsed_band: FirstSelectionBand };
  // N-027: mede se o retorno unificado é usado e de onde — sem isso, a decisão
  // de produto do bloco 1 fica no achismo.
  navigation_return_used: { origin: string; destination: string };
  // PF-92/PC-13: o erro de interface passa pelo mesmo contrato fechado.
  frontend_error: { error_class: string; route: string; error_reason?: string };
}

type FunnelEventName = keyof FunnelEventMap;

const ALLOWED_PROPERTIES: { [Name in FunnelEventName]: ReadonlyArray<keyof FunnelEventMap[Name]> } = {
  search_started: ['source', 'query_length', 'suggestion'],
  campaign_finder_completed: ['moment', 'audience', 'scale', 'mood', 'choices'],
  campaign_finder_skipped: ['choices'],
  catalog_result_viewed: ['result_count', 'page', 'active_filters', 'campaign', 'has_query', 'source', 'collection_id'],
  product_viewed: ['product_id', 'category_id', 'source', 'collection_id'],
  product_saved: ['product_id', 'category_id', 'has_color', 'source', 'collection_id'],
  selection_limit_reached: ['item_count'],
  product_shared: ['product_id', 'mode'],
  comparison_changed: ['item_count', 'action'],
  catalog_library_filtered: ['theme', 'has_query', 'result_count'],
  catalog_collection_opened: ['catalog_id', 'format'],
  catalog_collection_shared: ['catalog_id', 'format'],
  catalog_shared: ['result_count', 'active_filters', 'has_query'],
  catalog_briefing_started: ['source'],
  kit_composition_added: ['component_count', 'kit_quantity'],
  briefing_started: ['item_count'],
  quote_submitted: ['item_count', 'has_deadline'],
  quote_submission_failed: ['item_count', 'reason'],
  selection_printed: ['item_count'],
  selection_shared: ['item_count', 'mode'],
  faq_opened: ['scope', 'question'],
  customer_access_requested: ['method'],
  customer_history_viewed: ['result_count', 'has_filter'],
  customer_quote_repeated: ['item_count'],
  customer_adjustment_requested: ['item_count'],
  customer_proposal_opened: ['version'],
  social_link_opened: ['network'],
  whatsapp_opened: ['placement'],
  occasion_filtered: ['has_query', 'audience', 'month', 'result_count'],
  occasion_opened: ['occasion_id', 'year'],
  occasion_saved: ['occasion_id', 'saved'],
  occasion_shared: ['occasion_id', 'mode'],
  occasion_exported: ['occasion_id', 'type'],
  occasion_catalog_opened: ['occasion_id', 'idea'],
  idea_landing_viewed: ['topic', 'result_count'],
  idea_index_opened: ['topic', 'placement'],
  idea_catalog_opened: ['topic', 'placement'],
  contact_submitted: ['channel', 'has_message'],
  contact_draft_opened: ['has_message'],
  briefing_asset_uploaded: ['kind', 'mime', 'size_band'],
  selection_item_removed: ['item_count', 'via'],
  shared_selection_opened: ['item_count', 'persistent'],
  feedback_answered: ['scope', 'answer', 'has_campaign'],
  feedback_declined: ['scope', 'has_campaign'],
  summary_edited: ['field', 'filled'],
  campaign_context_adjusted: ['resolution', 'fields'],
  navigation_used: ['surface', 'destination', 'origin'],
  selection_opened: ['trigger', 'item_count'],
  overlay_opened: ['overlay', 'trigger'],
  overlay_closed: ['overlay', 'via'],
  load_failed: ['surface', 'route', 'reason'],
  load_retried: ['surface', 'route'],
  filter_changed: ['dimension', 'action', 'active_filters'],
  quote_email_draft_opened: ['item_count'],
  quote_validation_failed: ['field'],
  quote_draft_resumed: ['age_band', 'item_count'],
  quote_draft_discarded: ['age_band'],
  briefing_abandoned: ['last_field', 'filled_fields'],
  kit_composition_started: ['component_count'],
  first_selection_made: ['elapsed_band'],
  navigation_return_used: ['origin', 'destination'],
  frontend_error: ['error_class', 'route', 'error_reason'],
};

const PATH_PROPERTIES = new Set(['destination', 'origin', 'route']);

function safeProperties<Name extends FunnelEventName>(name: Name, properties: FunnelEventMap[Name]) {
  const source = properties as Record<string, unknown>;
  const safe: Record<string, string | number | boolean | null> = {};
  ALLOWED_PROPERTIES[name].forEach((key) => {
    const value = source[String(key)];
    if (typeof value === 'string' && PATH_PROPERTIES.has(String(key))) safe[String(key)] = redactAnalyticsPathname(value.split(/[?#]/)[0] || '/');
    else if (typeof value === 'string') safe[String(key)] = value.slice(0, 80);
    else if (typeof value === 'number' && Number.isFinite(value)) safe[String(key)] = value;
    else if (typeof value === 'boolean' || value === null) safe[String(key)] = value;
  });
  return safe;
}

const PUBLIC_ANALYTICS_PATHS = new Set([
  '/', '/catalogo', '/catalogos', '/montar-kit', '/datas-comemorativas', '/orcamento',
  '/selecoes/compartilhada', '/ideias', '/sobre', '/contato', '/privacidade', '/mapa-do-site',
  '/entrar', '/auth/confirm', '/definir-senha', '/minha-conta',
]);

// Rotas que existem no roteador mas não entram no painel com o próprio nome.
const UNLISTED_APP_PATHS = new Set(['/admin/orcamentos', '/admin/contatos']);

/** Mantém os eventos úteis sem transmitir IDs, URLs arbitrárias ou caminhos privados. */
export function redactAnalyticsPathname(pathname: string): string {
  // O roteador ignora caixa e barra final; a redação segue o mesmo critério.
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '').toLowerCase() || '/' : pathname;
  if (PUBLIC_ANALYTICS_PATHS.has(normalized)) return normalized;
  if (/^\/minha-conta\/orcamentos\/[^/]+\/?$/i.test(pathname)) return '/minha-conta/orcamentos/:id';
  // N-014: a confirmação tem endereço próprio; o protocolo não vai para o painel.
  if (/^\/orcamento\/enviado\/[^/]+\/?$/i.test(pathname)) return '/orcamento/enviado/:protocol';
  if (/^\/produto\/[^/]+\/?$/i.test(pathname)) return '/produto/:identifier';
  if (/^\/ideias\/[^/]+\/?$/i.test(pathname)) return '/ideias/:topic';
  if (UNLISTED_APP_PATHS.has(normalized)) return '/rota-nao-listada';
  // N-196: qualquer outro caminho cai na página 404 do roteador (`path="*"`);
  // separado para revelar link interno quebrado em vez de sumir no agregado.
  return '/pagina-nao-encontrada';
}

export function redactTelemetryUrl<Event extends { url: string }>(event: Event): Event | null {
  try {
    const url = new URL(event.url, typeof window === 'undefined' ? 'https://promo-brindes.invalid' : window.location.origin);
    return { ...event, url: `${url.origin}${redactAnalyticsPathname(url.pathname)}` };
  } catch {
    return null;
  }
}

export function redactAnalyticsUrl(event: BeforeSendEvent): BeforeSendEvent | null {
  // D18: GPC/DNT (ou a recusa manual na página de privacidade) bloqueia o
  // page view igual ao evento de funil — nenhum dado sai para o provedor.
  if (measurementRefused()) return null;
  return redactTelemetryUrl(event);
}

/** D18: mesma recusa bloqueia as medidas de desempenho do Speed Insights. */
export function redactSpeedInsightsUrl<Event extends { url: string }>(event: Event): Event | null {
  if (measurementRefused()) return null;
  return redactTelemetryUrl(event);
}

// Faixa de tamanho, nunca o byte exato: o evento nao deve virar identificador
// de arquivo nem inflar o payload enviado ao provedor.
export function briefingAssetSizeBand(bytes: number): 'ate-1mb' | 'ate-5mb' | 'acima-5mb' {
  if (bytes <= 1024 * 1024) return 'ate-1mb';
  if (bytes <= 5 * 1024 * 1024) return 'ate-5mb';
  return 'acima-5mb';
}

/** Faixa de idade do rascunho retomado ou descartado (N-194). */
export function draftAgeBand(ageMs: number): DraftAgeBand {
  const hour = 60 * 60 * 1000;
  if (ageMs <= hour) return 'ate-1h';
  if (ageMs <= 24 * hour) return 'ate-1d';
  if (ageMs <= 7 * 24 * hour) return 'ate-7d';
  return 'acima-7d';
}

/** Faixa do tempo até a primeira seleção da sessão (PF-120). */
export function firstSelectionBand(elapsedMs: number): FirstSelectionBand {
  if (elapsedMs <= 30_000) return 'ate-30s';
  if (elapsedMs <= 2 * 60_000) return 'ate-2min';
  if (elapsedMs <= 10 * 60_000) return 'ate-10min';
  return 'acima-10min';
}

/**
 * N-073 — uso da orientação: item de menu ativo clicado, trilha e retorno à lista.
 * Origem sai da rota atual (redigida pelo contrato); destino é o link escolhido.
 */
export function trackNavigationUsed(surface: NavigationSurface, destination: string): void {
  const origin = typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;
  trackFunnelEvent('navigation_used', { surface, destination, origin });
}

export function trackFunnelEvent<Name extends FunnelEventName>(name: Name, properties: FunnelEventMap[Name]): void {
  // N-200/L20: a recusa do visitante e os sinais GPC/DNT bloqueiam tudo — funil
  // e erro de frontend saem pelo mesmo caminho.
  if (measurementRefused()) return;
  try {
    // A faixa do experimento entra depois da lista branca: é um valor próprio
    // ('a' | 'b'), não dado do titular, e não pode ser descartado pelo filtro.
    const safe = { ...safeProperties(name, properties), ...experimentProperties() };
    track(name, safe);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('promo:analytics', { detail: { name, properties: safe } }));
    }
  } catch {
    // Telemetria nunca pode interromper a descoberta ou o envio do briefing.
  }
}
