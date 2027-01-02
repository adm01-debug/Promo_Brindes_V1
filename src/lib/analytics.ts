import { track } from '@vercel/analytics';
import type { BeforeSendEvent } from '@vercel/analytics/react';
import type { IdeaBudgetBand, IdeaQuantityBand } from '../../shared/ideaBands';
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

// --- Plano Z, etapa Z-008: vocabulário fechado dos eventos das experiências
// novas (feed, quiz, swipe, duelo, kit em 3D, revista, aprovação, brand kit,
// mockup, ideias e tendências). Nenhum destes tipos aceita texto livre.
/** Tipo de item que aparece no feed e nas tendências. */
export type FeedItemType = 'produto' | 'tendencia' | 'combinacao';
/** Posição em faixa: o índice exato não vale a pena e vira identificador de navegação. */
export type PositionBand = '1-5' | '6-20' | '21+';
/** De onde a experiência nova foi aberta. */
export type ExperienceOrigin = 'feed' | 'catalogo' | 'quiz' | 'swipe' | 'duelo' | 'kit' | 'revista' | 'ideias' | 'tendencias' | 'produto';
/** Z-145: quanto do video de uso foi assistido antes de pausar ou sair da tela. */
export type VideoWatchedBand = '0-25' | '25-50' | '50-75' | '75+';
/** Z-072: de onde veio o link compartilhado que abriu a pagina. */
export type ShareLandingOrigin = 'feed' | 'quiz' | 'swipe' | 'revista' | 'aprovacao' | 'presente' | 'reels' | 'tiktok';
/** Superfície que pediu criação de conta. */
/** Z-256: onde a pessoa pediu a prévia com a marca. */
export type MockupSurface = 'produto' | 'feed' | 'catalogo';

export type ExperienceSurface = 'feed' | 'quiz' | 'kit' | 'revista' | 'ideias' | 'tendencias' | 'combinacao';
/** Modo de compartilhamento, igual ao dos eventos que já existiam. */
export type ShareMode = 'native' | 'copy';
/** Z-118: direcao da carta que saiu do baralho. `open` nao conta como decisao. */
export type SwipeCardDirection = 'guardar' | 'descartar';
/** Z-196: `propria` quando quem abre é quem montou a revista; `link` para quem recebeu. */
export type MagazineOpenOrigin = 'link' | 'propria';
/** Grupo de técnica: a técnica exata vem do catálogo, nunca do evento. */
export type TechniqueGroup = 'impressao' | 'gravacao' | 'bordado' | 'outra';
/** Motivo do erro de ideias, nas mesmas faixas de `quote_submission_failed`. */
export type IdeaErrorReason = 'network' | 'timeout' | 'rate_limited' | 'server' | 'validation' | 'unknown';
/** Formato de saida do pack do produto (Z-027): o canal e o arquivo. */
export type ProductShareFormat = 'whatsapp_pdf' | 'whatsapp_link' | 'instagram_feed' | 'instagram_story' | 'instagram_carrossel' | 'copiar_link';
/** Se o visitante já veio antes — sem identificador, só o booleano (Z-019). */
export type SessionReturn = 'sim' | 'nao';
/** Há quanto tempo foi a primeira visita, em faixa (Z-019). */
export type ReturnDayBand = '1-7' | '8-30' | '31+';

export interface FunnelEventMap {
  search_started: { source: 'home' | 'catalog' | 'header'; query_length: number; suggestion: boolean };
  /** Z-103: atalho por objetivo aplicado no catalogo (onboarding, evento, VIP, sustentavel). */
  catalog_intent_shortcut: { objective: string };
  campaign_finder_completed: { moment: string; audience: string; scale: string; mood: string; choices: number };
  campaign_finder_skipped: { choices: number };
  catalog_result_viewed: { result_count: number; page: number; active_filters: number; campaign: boolean; has_query: boolean; source?: EditorialSource; collection_id?: string };
  // Z-169: `product_id` de `product_viewed` e `product_saved` é a chave da métrica
  // "o produto convence?" (scripts/metrics/convince.mjs filtra a API por ele).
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
  // Z-214: quem recebeu o link de aprovacao tambem pode virar quem pede preco.
  quote_started: { item_count: number; via: 'aprovacao' };
  // N-191: caminho de reserva. Abrir o rascunho de e-mail não é pedido enviado —
  // o visitante pode fechar o cliente de e-mail — e por isso tem evento próprio,
  // etapa intermediária do funil. O número de pedidos recebidos vem do banco.
  quote_email_draft_opened: { item_count: number };
  quote_submission_failed: { item_count: number; reason: 'network' | 'rate_limited' | 'conflict' | 'validation' | 'timeout' | 'unknown' };
  selection_printed: { item_count: number };
  selection_shared: { item_count: number; mode: 'native' | 'copy' };
  selection_handoff_whatsapp: { item_count: number; cover: boolean };
  faq_opened: { scope: 'catalog' | 'product' | 'quote'; question: string };
  customer_access_requested: { method: 'email' | 'password' | 'create' | 'recover' };
  customer_history_viewed: { result_count: number; has_filter: boolean };
  customer_quote_repeated: { item_count: number };
  customer_adjustment_requested: { item_count: number };
  customer_proposal_opened: { version: number };
  social_link_opened: { network: 'instagram' | 'facebook' | 'pinterest' | 'youtube' };
  whatsapp_opened: { placement: 'contact' | 'utility' | 'footer' | 'catalog' | 'mobile_menu' | 'drawer' };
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

  // Z-008: os eventos de experiência do plano Z medem por aqui, de uma vez, para
  // que nenhum lote posterior volte a editar este arquivo. Regra do contrato:
  // toda propriedade é faixa, enum fechado ou contagem — nunca texto do visitante.
  feed_item_view: { item_tipo: FeedItemType; posicao_faixa: PositionBand };
  feed_item_save: { item_tipo: FeedItemType; origem: ExperienceOrigin };
  feed_item_share: { item_tipo: FeedItemType; mode: ShareMode };
  share_landing: { origem: ShareLandingOrigin };
  // Z-080: quantos trocam o feed pela pagina classica no celular; sem isso nao
  // se sabe se o link e usado ou so ocupa espaco na barra.
  feed_classic_open: { origem: ExperienceOrigin };
  quiz_start: { origem: ExperienceOrigin };
  quiz_step: { posicao_faixa: PositionBand };
  quiz_finish: { posicao_faixa: PositionBand };
  quiz_share: { mode: ShareMode };
  quiz_to_catalog: { result_count: number };
  quiz_to_ideas: { result_count: number };
  swipe_start: { origem: ExperienceOrigin };
  swipe_card: { direcao: SwipeCardDirection; posicao_faixa: PositionBand };
  swipe_finish: { posicao_faixa: PositionBand };
  swipe_share: { mode: ShareMode };
  /** Z-094/Z-093: o link assinado da campanha foi gerado e o destino usado. */
  swipe_campaign_link: { mode: ShareMode };
  duel_open: { origem: ExperienceOrigin };
  // Z-130: decisão do duelo — os dois, ou o empate quando a tela não elege.
  duel_decide: { posicao_faixa: PositionBand; escolha?: 'a' | 'b' | 'ambos' | 'empate' };
  // Z-145: a faixa fecha cada exibicao no ponto mais adiantado que o visitante
  // chegou. Opcional porque o `play` chega antes de a duracao do arquivo existir.
  product_video_play: { product_id: string; faixa?: VideoWatchedBand };
  product_pack_download: { product_id: string; cor: string };
  kit_template_pick: { posicao_faixa: PositionBand };
  kit_box_pick: { quantity: number };
  kit_open_box: { item_count: number; pulou: 'sim' | 'nao' };
  kit_ai_request: { item_count: number };
  kit_share: { mode: ShareMode };
  magazine_create: { template: number };
  magazine_open: { template: number; origem: MagazineOpenOrigin };
  magazine_share: { mode: ShareMode };
  magazine_print: { pages: number };
  // Z-229: `link` quando quem abre recebeu a seleção, `propria` quando é quem montou.
  approval_open: { item_count: number; origem?: MagazineOpenOrigin };
  approval_marked: { item_count: number; acao: 'aprovo' | 'ajuste' };
  approval_present: { item_count: number };
  approval_print: { item_count: number };
  contact_whatsapp_prefilled: { origem: ExperienceOrigin };
  // Z-229: o mesmo gesto de calendário medido com o nome do anexo C; `moment_ics`
  // e `calendar_whatsapp` ficam como estavam para não partir a série já coletada.
  calendar_ics: { moments: number };
  calendar_whatsapp: { moments: number };
  account_prompt_shown: { surface: ExperienceSurface };
  account_prompt_accepted: { surface: ExperienceSurface };
  brandkit_create: { colors: number };
  mockup_create: { superficie: MockupSurface };
  mockup_save: { tecnica_grupo: TechniqueGroup };
  kit_save: { item_count: number };
  magazine_save: { template: number };
  moment_save: { origem: string; account: boolean };
  moment_ics: { total: number; account: boolean };
  approval_share: { acao: 'copiar' | 'imprimir' };
  // Z-274: o plano pede `faixa_verba` e `faixa_qtd`, mas cada evento leva no
  // máximo duas propriedades (Z-008); as duas faixas viajam juntas.
  idea_request: { origem: ExperienceOrigin; faixa_verba_qtd: `${IdeaBudgetBand}/${IdeaQuantityBand}` };
  idea_result: { result_count: number };
  idea_combine: { item_count: number };
  idea_to_briefing: { item_count: number };
  idea_to_contact: { item_count: number };
  idea_error: { reason: IdeaErrorReason };
  // Z-027: qual formato saiu do pack (PDF no WhatsApp, imagem no Instagram, link).
  product_share: { formato: ProductShareFormat; sku: string };
  trend_view: { posicao_faixa: PositionBand };
  trend_save: { posicao_faixa: PositionBand };
  present_page_open: { slide_count: number };
  // Z-019: uma vez por sessão (30 min sem interação ou aba nova), para não
  // dobrar a conta de eventos. `faixa_dias` só existe para quem já veio antes.
  session_start: { retorno: SessionReturn; faixa_dias?: ReturnDayBand };
}

type FunnelEventName = keyof FunnelEventMap;

export const ALLOWED_PROPERTIES: { [Name in FunnelEventName]: ReadonlyArray<keyof FunnelEventMap[Name]> } = {
  search_started: ['source', 'query_length', 'suggestion'],
  catalog_intent_shortcut: ['objective'],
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
  quote_started: ['item_count', 'via'],
  quote_submission_failed: ['item_count', 'reason'],
  selection_printed: ['item_count'],
  selection_shared: ['item_count', 'mode'],
  selection_handoff_whatsapp: ['item_count', 'cover'],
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
  // Z-008: no máximo duas propriedades por evento — o plano de analytics cobra
  // por volume de evento custom, e a lista branca acima já é a fonte da verdade.
  feed_item_view: ['item_tipo', 'posicao_faixa'],
  feed_item_save: ['item_tipo', 'origem'],
  feed_item_share: ['item_tipo', 'mode'],
  share_landing: ['origem'],
  feed_classic_open: ['origem'],
  quiz_start: ['origem'],
  quiz_step: ['posicao_faixa'],
  quiz_finish: ['posicao_faixa'],
  quiz_share: ['mode'],
  quiz_to_catalog: ['result_count'],
  quiz_to_ideas: ['result_count'],
  swipe_start: ['origem'],
  swipe_card: ['direcao', 'posicao_faixa'],
  swipe_finish: ['posicao_faixa'],
  swipe_share: ['mode'],
  swipe_campaign_link: ['mode'],
  duel_open: ['origem'],
  duel_decide: ['posicao_faixa', 'escolha'],
  product_video_play: ['product_id', 'faixa'],
  product_pack_download: ['product_id', 'cor'],
  kit_template_pick: ['posicao_faixa'],
  kit_box_pick: ['quantity'],
  kit_open_box: ['item_count', 'pulou'],
  kit_ai_request: ['item_count'],
  kit_share: ['mode'],
  magazine_create: ['template'],
  magazine_open: ['template', 'origem'],
  magazine_share: ['mode'],
  magazine_print: ['pages'],
  approval_open: ['item_count', 'origem'],
  approval_marked: ['item_count', 'acao'],
  approval_present: ['item_count'],
  approval_print: ['item_count'],
  contact_whatsapp_prefilled: ['origem'],
  calendar_ics: ['moments'],
  calendar_whatsapp: ['moments'],
  account_prompt_shown: ['surface'],
  account_prompt_accepted: ['surface'],
  brandkit_create: ['colors'],
  mockup_create: ['superficie'],
  mockup_save: ['tecnica_grupo'],
  kit_save: ['item_count'],
  magazine_save: ['template'],
  moment_save: ['origem', 'account'],
  moment_ics: ['total', 'account'],
  approval_share: ['acao'],
  idea_request: ['origem', 'faixa_verba_qtd'],
  idea_result: ['result_count'],
  idea_combine: ['item_count'],
  idea_to_briefing: ['item_count'],
  idea_to_contact: ['item_count'],
  idea_error: ['reason'],
  product_share: ['formato', 'sku'],
  trend_view: ['posicao_faixa'],
  trend_save: ['posicao_faixa'],
  present_page_open: ['slide_count'],
  session_start: ['retorno', 'faixa_dias'],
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
  // Z-283: a pagina de tendencias e publica e tem endereco proprio no painel.
  '/tendencias', '/quiz', '/escolher', '/ideia',
  '/entrar', '/auth/confirm', '/definir-senha', '/minha-conta', '/feed',
  // Z-128: o duelo e publico e efemero; sem estado proprio no caminho,
  // entra no painel com o proprio nome como o resto das telas publicas.
  '/duelo',
]);

// Rotas que existem no roteador mas não entram no painel com o próprio nome.
const UNLISTED_APP_PATHS = new Set(['/admin/orcamentos', '/admin/contatos', '/admin/marcar-area', '/admin/convites', '/estudio']);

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
  // Z-189: o leitor da revista tem endereco publico por token, mas o token e o
  // modelo escolhido nao vao para o painel; a impressao usa o mesmo rotulo.
  if (/^\/revista\/[^/]+(\/imprimir)?\/?$/i.test(pathname)) return '/revista/:token';
  // Z-093: quem recebe o link da campanha aparece no painel sem o token junto.
  if (/^\/campanha\/[^/]+\/?$/i.test(pathname)) return '/campanha/:token';
  // Z-290: o QR do kit abre a pagina do presente por token; o token nao vai para
  // o painel pelo mesmo motivo das outras rotas com segredo no caminho.
  if (/^\/presente\/[^/]+\/?$/i.test(pathname)) return '/presente/:token';
  // Z-206: a aprovacao abre no token da selecao; a impressao usa o mesmo rotulo.
  if (/^\/aprovar\/[^/]+(\/imprimir)?\/?$/i.test(pathname)) return '/aprovar/:token';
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

/** Posição de um item na lista, em faixa (Z-008). */
export function positionBand(position: number): PositionBand {
  if (position <= 5) return '1-5';
  if (position <= 20) return '6-20';
  return '21+';
}

/** Quantos itens do feed medem sempre, mesmo fora da amostragem (Z-008). */
export const FEED_VIEW_ITEM_LIMIT = 20;
/** Fração das sessões que mede o feed inteiro (Z-008). */
export const FEED_VIEW_SESSION_RATE = 0.2;

/**
 * Z-008 — amostragem de `feed_item_view`: os 20 primeiros itens de toda sessão
 * mais o feed inteiro em 20% das sessões. O `random` entra por parâmetro para o
 * teste não depender do sorteio.
 */
export function selectFeedViewSession(random: number = Math.random()): boolean {
  return random < FEED_VIEW_SESSION_RATE;
}

export function shouldTrackFeedItemView(position: number, sessionSelected: boolean): boolean {
  return position <= FEED_VIEW_ITEM_LIMIT || sessionSelected;
}

/**
 * Os eventos do anexo C do plano Z, na ordem em que o anexo os lista (o texto do
 * plano diz 45, a lista enumera 46; a lista é o contrato). Existe para o teste
 * comparar com o documento: evento novo entra aqui e no anexo, nunca em um lugar só.
 */
export const Z_FUNNEL_EVENTS = [
  'feed_item_view', 'feed_item_save', 'feed_item_share',
  'quiz_start', 'quiz_step', 'quiz_finish', 'quiz_share', 'quiz_to_catalog', 'quiz_to_ideas',
  'swipe_start', 'swipe_card', 'swipe_finish', 'swipe_share', 'swipe_campaign_link',
  'duel_open', 'duel_decide',
  'product_video_play',
  'kit_template_pick', 'kit_box_pick', 'kit_open_box', 'kit_ai_request', 'kit_share',
  'magazine_create', 'magazine_open', 'magazine_share', 'magazine_print',
  'approval_open', 'approval_marked', 'approval_present', 'approval_print',
  'contact_whatsapp_prefilled', 'calendar_ics', 'calendar_whatsapp',
  'account_prompt_shown', 'account_prompt_accepted',
  'brandkit_create', 'mockup_create', 'mockup_save', 'kit_save', 'magazine_save', 'moment_save', 'moment_ics', 'approval_share',
  'idea_request', 'idea_result', 'idea_combine', 'idea_to_briefing', 'idea_to_contact', 'idea_error',
  'trend_view', 'trend_save',
  'present_page_open',
  'share_landing',
  'feed_classic_open',
] as const satisfies ReadonlyArray<FunnelEventName>;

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
