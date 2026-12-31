/**
 * Contrato do back-office comercial (F-03).
 *
 * As RPCs novas (`list_site_quote_requests`, `get_site_quote_request`,
 * `update_site_quote_status`, `reply_site_quote_adjustment`,
 * `publish_site_quote_proposal`) devolvem jsonb livre do PostgREST. Estes parsers
 * são a fronteira: nada do que vem da rede entra na UI sem passar por aqui, mesma
 * convenção de `customerQuoteContract.ts`.
 *
 * Os estados vêm da máquina de estados do banco
 * (`site_private.status_transitions`), não de uma lista duplicada no front. O
 * `allowedStatuses` devolvido por `get_site_quote_request` é a única fonte de
 * verdade para quais botões podem aparecer.
 */

export const SITE_QUOTE_STATUSES = ['new', 'triaged', 'in_progress', 'quoted', 'closed', 'spam'] as const;
export type SiteQuoteStatus = (typeof SITE_QUOTE_STATUSES)[number];

export const SITE_QUOTE_STATUS_LABELS: Record<SiteQuoteStatus, string> = {
  new: 'Nova',
  triaged: 'Triada',
  in_progress: 'Em curadoria',
  quoted: 'Proposta enviada',
  closed: 'Encerrada',
  spam: 'Spam',
};

export interface SiteQuoteListItem {
  id: string;
  protocol: string;
  status: SiteQuoteStatus;
  contactName: string;
  company: string;
  email: string;
  phone: string;
  city: string | null;
  desiredDeadline: string | null;
  createdAt: string;
  clientSubmittedAt: string;
  isClaimed: boolean;
  itemCount: number;
  pendingAdjustments: number;
  currentProposalVersion: number | null;
}

export interface SiteQuoteListPage {
  operator: string;
  total: number;
  limit: number;
  offset: number;
  requests: SiteQuoteListItem[];
}

export interface SiteQuoteItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  minQuantity: number | null;
  variantId: string | null;
  colorName: string | null;
  colorHex: string | null;
  decisionGroup: string | null;
  /** Só no item que faz parte de um kit; o recado é o que o cliente escreveu para a caixa. */
  kit: {
    name: string | null;
    quantity: number | null;
    unitsPerKit: number | null;
    boxName: string | null;
    message: string | null;
    customPackaging: boolean;
  } | null;
}

export interface SiteQuoteEvent {
  id: string;
  type: string;
  status: SiteQuoteStatus | null;
  title: string;
  description: string | null;
  audience: 'customer' | 'internal';
  createdAt: string;
}

export interface SiteQuoteProposal {
  id: string;
  version: number;
  title: string;
  validUntil: string | null;
  publishedAt: string | null;
  supersededAt: string | null;
  isCurrent: boolean;
}

export interface SiteQuoteAdjustment {
  id: string;
  status: string;
  message: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteQuoteAuditEntry {
  action: string;
  actorLabel: string;
  detail: Record<string, unknown>;
  createdAt: string;
}

export interface SiteQuoteDetail {
  operator: string;
  id: string;
  protocol: string;
  status: SiteQuoteStatus;
  allowedStatuses: SiteQuoteStatus[];
  createdAt: string;
  submittedAt: string;
  contactName: string;
  company: string;
  email: string;
  phone: string;
  city: string | null;
  desiredDeadline: string | null;
  notes: string | null;
  pageUrl: string | null;
  isClaimed: boolean;
  campaign: unknown;
  briefing: unknown;
  items: SiteQuoteItem[];
  events: SiteQuoteEvent[];
  proposals: SiteQuoteProposal[];
  adjustments: SiteQuoteAdjustment[];
  audit: SiteQuoteAuditEntry[];
}

export interface SiteQuoteStatusChange {
  id: string;
  previousStatus: SiteQuoteStatus;
  status: SiteQuoteStatus;
}

export interface SiteNotificationBacklogCut {
  cancelled: number;
  scanned: number;
  reason: string;
}

export interface SiteQuoteProposalPublication {
  proposalId: string;
  version: number;
  status: SiteQuoteStatus;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function readNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function readCount(value: unknown): number {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : 0;
}

function readNullableCount(value: unknown): number | null {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null;
}

/** Destinatário da entrega: a confirmação do cliente ou o alerta do time comercial.
 * Valor desconhecido cai em `customer`, que é a audiência com mais restrição. */
function readAudience(value: unknown): 'customer' | 'commercial_team' {
  return value === 'commercial_team' ? 'commercial_team' : 'customer';
}

function readStatus(value: unknown): SiteQuoteStatus {
  return readNullableStatus(value) ?? 'new';
}

/**
 * `allowedStatuses` alimenta os botões de mudança de estágio. Um valor fora da
 * máquina de estados não pode virar 'new' aqui: isso ofereceria ao operador um
 * botão que o servidor recusaria. Retorna null para o chamador filtrar.
 */
function readNullableStatus(value: unknown): SiteQuoteStatus | null {
  return typeof value === 'string' && (SITE_QUOTE_STATUSES as readonly string[]).includes(value)
    ? (value as SiteQuoteStatus)
    : null;
}

function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** F-12: só 12 dígitos do sha256 chegam ao navegador; o e-mail nunca é devolvido. */
export interface SiteNotificationExhaustedDelivery {
  deliveryId: string;
  requestKind: string;
  requestId: string;
  protocol: string | null;
  channel: string;
  attempts: number;
  lastErrorCode: string | null;
  lastErrorAt: string | null;
  updatedAt: string | null;
  emailHashPrefix: string;
  /** Destinatário da entrega: a confirmação do cliente ou o alerta do time comercial. */
  audience: 'customer' | 'commercial_team';
  suppressed: boolean;
  erased: boolean;
  /** Mesmo critério do reprocessamento (janela, spam, anonimização, bloqueio ativo). */
  reopenable: boolean;
}

export interface SiteNotificationDeliveryReport {
  exhausted: SiteNotificationExhaustedDelivery[];
  orphanEventCount: number;
  reconcilableOrphanCount: number;
  orphanEventOldestAt: string | null;
}

export const SITE_NOTIFICATION_SKIP_REASONS = [
  'locked',
  'not_exhausted',
  'erased',
  'out_of_window',
  'ineligible',
] as const;

export type SiteNotificationSkipReason = (typeof SITE_NOTIFICATION_SKIP_REASONS)[number];

export interface SiteNotificationReprocessingSkipped {
  deliveryId: string;
  status: string;
  reason: SiteNotificationSkipReason;
}

export interface SiteNotificationReprocessingResult {
  reopened: number;
  skipped: SiteNotificationReprocessingSkipped[];
}function parseListItem(value: unknown): SiteQuoteListItem {
  if (!isRecord(value)) throw new Error('commercial_backoffice_invalid_item');
  return {
    id: readString(value.id),
    protocol: readString(value.protocol),
    status: readStatus(value.status),
    contactName: readString(value.contactName),
    company: readString(value.company),
    email: readString(value.email),
    phone: readString(value.phone),
    city: readNullableString(value.city),
    desiredDeadline: readNullableString(value.desiredDeadline),
    createdAt: readString(value.createdAt),
    clientSubmittedAt: readString(value.submittedAt),
    isClaimed: value.isClaimed === true,
    itemCount: readCount(value.itemCount),
    pendingAdjustments: readCount(value.pendingAdjustments),
    currentProposalVersion: readNullableCount(value.currentProposalVersion),
  };
}

export function parseSiteQuoteListPage(data: unknown): SiteQuoteListPage {
  if (!isRecord(data)) throw new Error('commercial_backoffice_unavailable');
  return {
    operator: readString(data.operator),
    total: readCount(data.total),
    limit: readCount(data.limit),
    offset: readCount(data.offset),
    requests: readArray(data.requests).map(parseListItem),
  };
}

function parseItem(value: unknown): SiteQuoteItem {
  if (!isRecord(value)) throw new Error('commercial_backoffice_invalid_item_line');
  return {
    key: readString(value.key),
    productId: readString(value.productId),
    slug: readString(value.slug),
    name: readString(value.name),
    sku: readString(value.sku),
    imageUrl: readNullableString(value.imageUrl),
    quantity: readCount(value.quantity),
    minQuantity: readNullableCount(value.minQuantity),
    variantId: readNullableString(value.variantId),
    colorName: readNullableString(value.colorName),
    colorHex: readNullableString(value.colorHex),
    decisionGroup: readNullableString(value.decisionGroup),
    kit: readNullableString(value.kitGroupId) ? {
      name: readNullableString(value.kitName),
      quantity: readNullableCount(value.kitQuantity),
      unitsPerKit: readNullableCount(value.unitsPerKit),
      boxName: readNullableString(value.kitBoxName),
      message: readNullableString(value.kitMessage),
      customPackaging: value.kitCustomPackaging === true,
    } : null,
  };
}

function parseEvent(value: unknown): SiteQuoteEvent {
  if (!isRecord(value)) throw new Error('commercial_backoffice_invalid_event');
  return {
    id: readString(value.id),
    type: readString(value.type),
    status: readNullableStatus(value.status),
    title: readString(value.title),
    description: readNullableString(value.description),
    audience: value.audience === 'internal' ? 'internal' : 'customer',
    createdAt: readString(value.createdAt),
  };
}

function parseProposal(value: unknown): SiteQuoteProposal {
  if (!isRecord(value)) throw new Error('commercial_backoffice_invalid_proposal');
  return {
    id: readString(value.id),
    version: readCount(value.version),
    title: readString(value.title),
    validUntil: readNullableString(value.validUntil),
    publishedAt: readNullableString(value.publishedAt),
    supersededAt: readNullableString(value.supersededAt),
    isCurrent: value.isCurrent === true,
  };
}

function parseAdjustment(value: unknown): SiteQuoteAdjustment {
  if (!isRecord(value)) throw new Error('commercial_backoffice_invalid_adjustment');
  return {
    id: readString(value.id),
    status: readString(value.status, 'new'),
    message: readString(value.message),
    createdAt: readString(value.createdAt),
    updatedAt: readString(value.updatedAt),
  };
}

function parseAuditEntry(value: unknown): SiteQuoteAuditEntry {
  if (!isRecord(value)) throw new Error('commercial_backoffice_invalid_audit');
  return {
    action: readString(value.action),
    actorLabel: readString(value.actorLabel),
    detail: isRecord(value.detail) ? value.detail : {},
    createdAt: readString(value.createdAt),
  };
}

export function parseSiteQuoteDetail(data: unknown): SiteQuoteDetail {
  if (!isRecord(data)) throw new Error('commercial_backoffice_unavailable');
  return {
    operator: readString(data.operator),
    id: readString(data.id),
    protocol: readString(data.protocol),
    status: readStatus(data.status),
    allowedStatuses: readArray(data.allowedStatuses)
      .map(readNullableStatus)
      .filter((value): value is SiteQuoteStatus => value !== null),
    createdAt: readString(data.createdAt),
    submittedAt: readString(data.submittedAt),
    contactName: readString(data.contactName),
    company: readString(data.company),
    email: readString(data.email),
    phone: readString(data.phone),
    city: readNullableString(data.city),
    desiredDeadline: readNullableString(data.desiredDeadline),
    notes: readNullableString(data.notes),
    pageUrl: readNullableString(data.pageUrl),
    isClaimed: data.isClaimed === true,
    campaign: data.campaign,
    briefing: data.briefing,
    items: readArray(data.items).map(parseItem),
    events: readArray(data.events).map(parseEvent),
    proposals: readArray(data.proposals).map(parseProposal),
    adjustments: readArray(data.adjustments).map(parseAdjustment),
    audit: readArray(data.audit).map(parseAuditEntry),
  };
}

export function parseSiteQuoteStatusChange(data: unknown): SiteQuoteStatusChange {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_status_change');
  return {
    id: readString(data.id),
    previousStatus: readStatus(data.previousStatus),
    status: readStatus(data.status),
  };
}

/** Desfecho comercial: `close_site_quote_with_outcome` exige o motivo quando o pedido e perdido. */
export type SiteQuoteOutcome = 'won' | 'lost';

// Lista aprovada (E262/N25). O banco recusa qualquer motivo fora dela pelo gatilho
// quote_request_events_loss_reason, então esta lista e a mesma de site_private.quote_loss_reasons.
export const SITE_LOSS_REASONS = [
  { slug: 'preco', label: 'Preço acima do esperado' },
  { slug: 'prazo', label: 'Prazo de entrega' },
  { slug: 'atendimento', label: 'Atendimento' },
  { slug: 'desistiu', label: 'Cliente desistiu da compra' },
  { slug: 'concorrente', label: 'Fechou com concorrente' },
  { slug: 'sem_resposta', label: 'Cliente sem resposta' },
  { slug: 'sem_estoque', label: 'Produto sem estoque' },
] as const;

export interface SiteQuoteOutcomeChange {
  status: SiteQuoteStatus;
  outcome: SiteQuoteOutcome;
  lossReason: string | null;
  protocol: string | null;
}

export function parseSiteQuoteOutcomeChange(data: unknown): SiteQuoteOutcomeChange {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_outcome_change');
  const outcome = data.outcome === 'won' || data.outcome === 'lost' ? data.outcome : null;
  if (!outcome) throw new Error('commercial_backoffice_invalid_outcome_change');
  return {
    status: readStatus(data.status),
    outcome,
    lossReason: readNullableString(data.lossReason),
    protocol: readNullableString(data.protocol),
  };
}

export function parseSiteNotificationBacklogCut(data: unknown): SiteNotificationBacklogCut {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_backlog_cut');
  return {
    cancelled: readCount(data.cancelled),
    scanned: readCount(data.scanned),
    reason: readString(data.reason),
  };
}

export function parseSiteQuoteProposalPublication(data: unknown): SiteQuoteProposalPublication {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_proposal_publication');
  return {
    proposalId: readString(data.proposalId),
    version: readCount(data.version),
    status: readStatus(data.status),
  };
}

/**
 * A RPC devolve a fila já filtrada por operador. Um item sem `deliveryId` não pode
 * virar linha clicável: o reprocessamento é por UUID, então ele é descartado aqui.
 */
export function parseSiteNotificationDeliveryReport(data: unknown): SiteNotificationDeliveryReport {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_delivery_report');
  const exhausted = readArray(data.exhausted).filter(isRecord).flatMap((item) => {
    const deliveryId = readString(item.deliveryId);
    if (!deliveryId) return [];
    return [{
      deliveryId,
      requestKind: readString(item.requestKind),
      requestId: readString(item.requestId),
      protocol: readNullableString(item.protocol),
      channel: readString(item.channel),
      attempts: readCount(item.attempts),
      lastErrorCode: readNullableString(item.lastErrorCode),
      lastErrorAt: readNullableString(item.lastErrorAt),
      updatedAt: readNullableString(item.updatedAt),
      emailHashPrefix: readString(item.emailHashPrefix),
      audience: readAudience(item.audience),
      suppressed: item.suppressed === true,
      erased: item.erased === true,
      reopenable: item.reopenable !== false,
    }];
  });
  return {
    exhausted,
    orphanEventCount: readCount(data.orphanEventCount),
    reconcilableOrphanCount: readCount(data.reconcilableOrphanCount),
    orphanEventOldestAt: readNullableString(data.orphanEventOldestAt),
  };
}

/**
 * Consulta de supressão por e-mail (`lookup_site_notification_suppression`).
 * O banco responde só com o pseudônimo (sha256), nunca com o e-mail em claro.
 */
export interface SiteNotificationSuppression {
  emailHash: string;
  suppressed: boolean;
  bouncedAt: string | null;
  complainedAt: string | null;
  lastBounceReason: string | null;
  channels: string[];
  matchedDeliveries: number;
}

/**
 * Fronteira estrita: `suppressed` precisa ser booleano e o hash precisa ser sha256 hex.
 * Resposta fora do contrato não pode virar "sem restrição" — o operador concluiria que
 * o endereço está livre para receber quando, na verdade, a leitura falhou.
 */
export function parseSiteNotificationSuppression(data: unknown): SiteNotificationSuppression {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_suppression');
  const emailHash = readString(data.emailHash);
  if (!/^[0-9a-f]{64}$/.test(emailHash) || typeof data.suppressed !== 'boolean') {
    throw new Error('commercial_backoffice_invalid_suppression');
  }
  return {
    emailHash,
    suppressed: data.suppressed,
    bouncedAt: readNullableString(data.bouncedAt),
    complainedAt: readNullableString(data.complainedAt),
    lastBounceReason: readNullableString(data.lastBounceReason),
    channels: readArray(data.channels).filter((channel): channel is string => typeof channel === 'string' && channel.length > 0),
    matchedDeliveries: readCount(data.matchedDeliveries),
  };
}

export function parseSiteNotificationSkipReason(value: unknown): SiteNotificationSkipReason {
  const reason = readString(value);
  // Motivo novo do banco não pode virar "not_exhausted": os dois têm efeitos
  // diferentes na mensagem ao operador.
  return (SITE_NOTIFICATION_SKIP_REASONS as readonly string[]).includes(reason)
    ? (reason as SiteNotificationSkipReason)
    : 'not_exhausted';
}

const SITE_NOTIFICATION_SKIP_LABELS: Record<SiteNotificationSkipReason, string> = {
  locked: 'estavam em uso por outro envio',
  not_exhausted: 'já não estavam esgotadas',
  erased: 'são de pedidos apagados pelo titular',
  out_of_window: 'passaram da janela de 30 dias',
  ineligible: 'são de pedidos marcados como spam',
};

/** Resume os motivos de recusa do reprocessamento na ordem em que o banco devolve. */
export function describeSiteNotificationSkipReasons(skipped: SiteNotificationReprocessingSkipped[]): string {
  const labels = new Set<string>();
  for (const item of skipped) labels.add(SITE_NOTIFICATION_SKIP_LABELS[item.reason]);
  return [...labels].join('; ');
}

export function parseSiteNotificationReprocessingResult(data: unknown): SiteNotificationReprocessingResult {
  if (!isRecord(data)) throw new Error('commercial_backoffice_invalid_reprocessing_result');
  return {
    reopened: readCount(data.reopened),
    skipped: readArray(data.skipped).filter(isRecord).flatMap((item) => {
      const deliveryId = readString(item.deliveryId);
      if (!deliveryId) return [];
      return [{
        deliveryId,
        status: readString(item.status),
        reason: parseSiteNotificationSkipReason(item.reason),
      }];
    }),
  };
}

/**
 * As RPCs recusam quem não está na allowlist com 42501. A UI precisa distinguir
 * "você não é operador" de "o banco caiu", senão o operador legítimo fica vendo
 * erro genérico quando o problema é só falta de cadastro.
 */
export function isSiteOperatorError(error: unknown): boolean {
  if (!isRecord(error)) return false;
  const code = readString(error.code);
  const message = readString(error.message);
  return code === '42501' || message.includes('not_a_site_operator') || message.includes('authentication_required');
}

/**
 * Falhas de entrada do formulario de publicacao. Sao recusas previstas pela RPC,
 * nao indisponibilidade: o pedido continua na tela e o operador corrige o campo
 * sem perder titulo, caminho e validade.
 */
export function isSiteProposalRejected(error: unknown): boolean {
  if (!isRecord(error)) return false;
  const message = readString(error.message);
  return message.includes('invalid_storage_path')
    || message.includes('proposal_file_not_found')
    || message.includes('storage_path_required')
    || message.includes('title_required');
}

/** O pedido mudou em outra aba: a UI recarrega o detalhe em vez de só exibir erro. */
export function isSiteQuoteConflict(error: unknown): boolean {
  return isRecord(error) && readString(error.message).includes('quote_request_changed_concurrently');
}

export function siteOperatorErrorMessage(error: unknown): string {
  if (!isRecord(error)) return 'Não foi possível falar com o servidor.';
  const message = readString(error.message);
  if (message.includes('not_a_site_operator')) return 'Sua conta não tem acesso ao back-office comercial.';
  if (message.includes('authentication_required')) return 'Entre com uma conta de operador para abrir o back-office.';
  if (message.includes('invalid_status_transition')) return 'Essa mudança de status não é permitida pela máquina de estados.';
  if (message.includes('proposal_requires_in_progress')) return 'Só é possível publicar proposta com o pedido em curadoria.';
  if (message.includes('quoted_requires_proposal_publication')) return 'Para marcar como "Proposta enviada", publique a proposta pelo formulário.';
  if (message.includes('invalid_storage_path')) return 'O caminho do PDF precisa ser pasta/arquivo.pdf dentro do bucket customer-proposals.';
  if (message.includes('proposal_file_not_found')) return 'O arquivo da proposta não foi encontrado no armazenamento. Confira o caminho e envie o PDF antes de publicar.';
  if (message.includes('quote_request_changed_concurrently')) return 'Outra pessoa alterou este pedido. Recarregue antes de continuar.';
  if (message.includes('quote_request_not_found')) return 'Pedido não encontrado.';
  if (message.includes('adjustment_not_found')) return 'Ajuste não encontrado.';
  if (message.includes('invalid_notification_reprocessing_input')) return 'Selecione de 1 a 100 entregas e informe um motivo de 3 a 200 caracteres.';
  if (message.includes('invalid_notification_suppression_input')) return 'Informe um e-mail válido para consultar.';
  if (message.includes('not_exhausted')) return 'Essas entregas não estão mais esgotadas — recarregue a fila.';
  return 'Não foi possível concluir a operação.';
}

/** Z-218: uma resposta que o link de aprovação recebeu, achada pelo e-mail do pedido. */
export interface SiteApprovalActivityEntry {
  acao: string;
  nome: string | null;
  item: string | null;
  em: string;
  selecao: string;
}

export interface SiteApprovalActivity {
  eventos: SiteApprovalActivityEntry[];
  /** Quantos links de aprovação deste e-mail existem (com ou sem resposta). */
  links: number;
}

const APPROVAL_ACTIONS = ['aprovo', 'quero-mudar', 'aprovo-com-ressalva'] as const;
const UUID_PATTERN_SOURCE = '[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const SELECTION_TOKEN = new RegExp(`^${UUID_PATTERN_SOURCE}$`, 'i');

/**
 * Fronteira estrita: ação fora da lista, data que não é data ou token fora do formato
 * derrubam a leitura inteira. Um evento inventado apareceria como pessoa dizendo "aprovado por
 * Fulano" no pedido -- melhor o operador ver "não foi possível ler" do que ler uma aprovação
 * que ninguém deu.
 */
export function parseSiteApprovalActivity(data: unknown): SiteApprovalActivity {
  if (!isRecord(data) || !Array.isArray(data.eventos)) throw new Error('commercial_backoffice_invalid_approval_activity');
  const eventos = data.eventos.map((raw): SiteApprovalActivityEntry => {
    if (!isRecord(raw)) throw new Error('commercial_backoffice_invalid_approval_activity');
    const acao = readString(raw.acao);
    const em = readString(raw.em);
    const selecao = readString(raw.selecao);
    if (!(APPROVAL_ACTIONS as readonly string[]).includes(acao) || !SELECTION_TOKEN.test(selecao) || Number.isNaN(Date.parse(em))) {
      throw new Error('commercial_backoffice_invalid_approval_activity');
    }
    return { acao, nome: readNullableString(raw.nome), item: readNullableString(raw.item), em, selecao: selecao.toLowerCase() };
  });
  return { eventos, links: readCount(data.links) };
}
