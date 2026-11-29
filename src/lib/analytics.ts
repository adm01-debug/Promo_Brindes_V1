import { track } from '@vercel/analytics';
import type { BeforeSendEvent } from '@vercel/analytics/react';

export interface FunnelEventMap {
  search_started: { source: 'home' | 'catalog' | 'header'; query_length: number; suggestion: boolean };
  campaign_finder_completed: { moment: string; audience: string; scale: string; mood: string; choices: number };
  campaign_finder_skipped: { choices: number };
  catalog_result_viewed: { result_count: number; page: number; active_filters: number; campaign: boolean; has_query: boolean };
  product_viewed: { product_id: string; category_id: string };
  product_saved: { product_id: string; category_id: string; has_color: boolean };
  selection_limit_reached: { item_count: number };
  product_shared: { product_id: string; mode: 'native' | 'copy' };
  comparison_changed: { item_count: number; action: 'added' | 'removed' | 'cleared' };
  catalog_library_filtered: { theme: string; has_query: boolean; result_count: number };
  catalog_collection_opened: { catalog_id: string; format: 'online' | 'pdf' | 'digital' };
  catalog_collection_shared: { catalog_id: string; format: 'online' | 'pdf' | 'digital' };
  catalog_briefing_started: { source: 'library' };
  kit_composition_added: { component_count: number; kit_quantity: number };
  briefing_started: { item_count: number };
  quote_submitted: { item_count: number; has_deadline: boolean };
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
  whatsapp_opened: { placement: 'contact' | 'utility' | 'footer' | 'catalog' };
  occasion_filtered: { has_query: boolean; audience: 'todos' | 'clientes' | 'colaboradores' | 'eventos' | 'comunidade'; month: number; result_count: number };
  occasion_opened: { occasion_id: string; year: number };
  occasion_saved: { occasion_id: string; saved: boolean };
  occasion_shared: { occasion_id: string; mode: 'native' | 'copy' };
  occasion_exported: { occasion_id: string; type: 'occasion' | 'planning' };
  occasion_catalog_opened: { occasion_id: string; idea: string };
  idea_landing_viewed: { topic: string; result_count: number };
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
}

type FunnelEventName = keyof FunnelEventMap;

const ALLOWED_PROPERTIES: { [Name in FunnelEventName]: ReadonlyArray<keyof FunnelEventMap[Name]> } = {
  search_started: ['source', 'query_length', 'suggestion'],
  campaign_finder_completed: ['moment', 'audience', 'scale', 'mood', 'choices'],
  campaign_finder_skipped: ['choices'],
  catalog_result_viewed: ['result_count', 'page', 'active_filters', 'campaign', 'has_query'],
  product_viewed: ['product_id', 'category_id'],
  product_saved: ['product_id', 'category_id', 'has_color'],
  selection_limit_reached: ['item_count'],
  product_shared: ['product_id', 'mode'],
  comparison_changed: ['item_count', 'action'],
  catalog_library_filtered: ['theme', 'has_query', 'result_count'],
  catalog_collection_opened: ['catalog_id', 'format'],
  catalog_collection_shared: ['catalog_id', 'format'],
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
};

function safeProperties<Name extends FunnelEventName>(name: Name, properties: FunnelEventMap[Name]) {
  const source = properties as Record<string, unknown>;
  const safe: Record<string, string | number | boolean | null> = {};
  ALLOWED_PROPERTIES[name].forEach((key) => {
    const value = source[String(key)];
    if (typeof value === 'string') safe[String(key)] = value.slice(0, 80);
    else if (typeof value === 'number' && Number.isFinite(value)) safe[String(key)] = value;
    else if (typeof value === 'boolean' || value === null) safe[String(key)] = value;
  });
  return safe;
}

const PUBLIC_ANALYTICS_PATHS = new Set([
  '/', '/catalogo', '/catalogos', '/montar-kit', '/datas-comemorativas', '/orcamento',
  '/selecoes/compartilhada', '/sobre', '/contato', '/privacidade',
  '/entrar', '/auth/confirm', '/definir-senha', '/minha-conta',
]);

/** Mantém os eventos úteis sem transmitir IDs, URLs arbitrárias ou caminhos privados. */
export function redactAnalyticsPathname(pathname: string): string {
  if (PUBLIC_ANALYTICS_PATHS.has(pathname)) return pathname;
  if (/^\/minha-conta\/orcamentos\/[^/]+\/?$/i.test(pathname)) return '/minha-conta/orcamentos/:id';
  if (/^\/produto\/[^/]+\/?$/i.test(pathname)) return '/produto/:identifier';
  if (/^\/ideias\/[^/]+\/?$/i.test(pathname)) return '/ideias/:topic';
  return '/rota-nao-listada';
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
  return redactTelemetryUrl(event);
}

// Faixa de tamanho, nunca o byte exato: o evento nao deve virar identificador
// de arquivo nem inflar o payload enviado ao provedor.
export function briefingAssetSizeBand(bytes: number): 'ate-1mb' | 'ate-5mb' | 'acima-5mb' {
  if (bytes <= 1024 * 1024) return 'ate-1mb';
  if (bytes <= 5 * 1024 * 1024) return 'ate-5mb';
  return 'acima-5mb';
}

export function trackFunnelEvent<Name extends FunnelEventName>(name: Name, properties: FunnelEventMap[Name]): void {
  try {
    const safe = safeProperties(name, properties);
    track(name, safe);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('promo:analytics', { detail: { name, properties: safe } }));
    }
  } catch {
    // Telemetria nunca pode interromper a descoberta ou o envio do briefing.
  }
}
