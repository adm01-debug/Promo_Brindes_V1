import { emailIsValid, phoneDigits } from '../../shared/contactRules';
import { localDateInputValue } from './quoteCalendar';
import { siteSupabase } from './siteSupabase';
import {
  parseCustomerQuoteDetail,
  parseCustomerQuoteAdjustmentResult,
  parseCustomerQuotePage,
  isCustomerQuoteId,
  type CustomerProposal,
  type CustomerQuoteDetail,
  type CustomerQuotePage,
  type CustomerQuoteStatus,
} from './customerQuoteContract';
import { runSiteRpc } from './siteRpc';
import { SiteRpcError } from './visitorErrors';

export type { CustomerProposal, CustomerQuoteDetail, CustomerQuotePage, CustomerQuoteStatus } from './customerQuoteContract';

export interface CustomerAccessReport {
  profile: { displayName: string | null; company: string | null };
  counts: { quotes: number; selections: number; favorites: number; contacts: number };
}

export interface CustomerDataExport {
  exportedAt: string;
  email: string;
  profile: { displayName: string | null; company: string | null };
  quotes: CustomerQuoteDetail[];
  selections: unknown[];
  favorites: string[];
  contacts: unknown[];
  adjustments: unknown[];
  rights: Array<{ rightType: string; requestedAt: string }>;
  /**
   * E-188: o recibo de consentimento do titular. `recordedAt` é o instante
   * oficial, do relógio do servidor; `declaredAt` é o que o navegador informou.
   */
  consent: Array<{
    requestKind: 'quote' | 'contact';
    purpose: string;
    noticeVersion: string;
    accepted: boolean;
    recordedAt: string;
    declaredAt: string;
    quoteRequestId: string | null;
    contactRequestId: string | null;
  }>;
}

export interface CustomerProfileCorrection {
  updated: boolean;
  displayName: string | null;
  company: string | null;
}


function customerPayloadIsObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readCount(value: unknown): number {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 1_000_000 ? Number(value) : Number.NaN;
}

function parseCustomerPayload<T>(data: unknown): T {
  if (!customerPayloadIsObject(data)) throw customerAreaError('unavailable');
  return data as unknown as T;
}

// E-077: validade comercial é o dia em São Paulo, não o fuso do aparelho de quem consulta.
export function isProposalExpired(proposal: Pick<CustomerProposal, 'validUntil'>, today = localDateInputValue(new Date())): boolean {
  return Boolean(proposal.validUntil && proposal.validUntil < today);
}

export const customerStatusOptions: Array<{ value: '' | CustomerQuoteStatus; label: string }> = [
  { value: '', label: 'Todos os status' },
  { value: 'new', label: 'Recebida' },
  { value: 'triaged', label: 'Briefing em análise' },
  { value: 'in_progress', label: 'Curadoria em andamento' },
  { value: 'quoted', label: 'Proposta disponível' },
  { value: 'closed', label: 'Encerrada' },
];

export function customerStatusLabel(status: CustomerQuoteStatus): string {
  return customerStatusOptions.find((option) => option.value === status)?.label || 'Em acompanhamento';
}

const NEXT_STEP_BY_STATUS: Record<CustomerQuoteStatus, string> = {
  new: 'Recebemos seu briefing. O próximo passo é a leitura pelo nosso time de especialistas.',
  triaged: 'Seu briefing está em análise. Em seguida montamos a curadoria das opções.',
  in_progress: 'Estamos selecionando produtos e quantidades. Depois disso a proposta fica disponível aqui.',
  quoted: 'Sua proposta está disponível acima. Abra o arquivo, confira as versões e envie um pedido de ajuste se precisar.',
  closed: 'Esta solicitação foi encerrada. Você pode usar o briefing como ponto de partida para uma nova solicitação.',
};

export function customerNextStep(status: CustomerQuoteStatus): string {
  return NEXT_STEP_BY_STATUS[status] || NEXT_STEP_BY_STATUS.new;
}

export function customerStatusTone(status: CustomerQuoteStatus): 'new' | 'progress' | 'ready' | 'closed' {
  if (status === 'quoted') return 'ready';
  if (status === 'closed') return 'closed';
  if (status === 'triaged' || status === 'in_progress') return 'progress';
  return 'new';
}

/** Sob demanda: quem só navega não baixa o módulo. */
async function linkDeviceSelections(): Promise<void> {
  try {
    await (await import('./linkOwnership')).linkSelectionsToAccount();
  } catch { /* melhor esforço */ }
}

function requireClient() {
  if (!siteSupabase) throw customerAreaError('not_configured');
  return siteSupabase;
}

/** Mensagem devolvida quando a RPC recusa um 4º pedido de ajuste pendente. */
export const ADJUSTMENT_PENDING_LIMIT_MESSAGE =
  'Você já tem 3 ajustes em análise neste orçamento. Assim que respondermos um deles, você pode enviar outro.';

/** Falha da área do Cliente já traduzida: `message` é o que a pessoa lê, `originalMessage` fica para os logs. */
export class CustomerAreaError extends Error {
  readonly reason: string;
  readonly originalMessage: string;

  constructor(reason: string, originalMessage = '') {
    super(CUSTOMER_AREA_MESSAGES[reason] || CUSTOMER_AREA_GENERIC_MESSAGE);
    this.name = 'CustomerAreaError';
    this.reason = reason;
    this.originalMessage = originalMessage;
  }
}

/** Frase para toda falha que a página não sabe explicar (E-067). */
export const CUSTOMER_AREA_GENERIC_MESSAGE =
  'Não conseguimos carregar estas informações agora. Tente novamente em alguns instantes.';

const CUSTOMER_AREA_MESSAGES: Record<string, string> = {
  unavailable: CUSTOMER_AREA_GENERIC_MESSAGE,
  not_configured: 'A área de acompanhamento está temporariamente indisponível. Fale com a equipe para consultar seu orçamento.',
  too_many_pending_adjustments: ADJUSTMENT_PENDING_LIMIT_MESSAGE,
  // CONTRACTS-rate_limit_adjustment: o estouro de 5 ajustes/hora é recusa da ação, não
  // falha de leitura — sem esta entrada caía na frase de "não conseguimos carregar".
  rate_limit_exceeded: 'Você enviou 5 ajustes nesta última hora. Aguarde um pouco antes de enviar outro.',
  quote_request_not_found: 'Não encontramos este pedido na sua conta.',
  quote_request_not_open: 'Este pedido já foi encerrado ou respondido e não aceita mais alterações por aqui. Fale com a equipe.',
  invalid_phone: 'Informe um telefone válido, com DDD (10 a 15 dígitos).',
};

function customerAreaError(reason: string, originalMessage = ''): CustomerAreaError {
  return new CustomerAreaError(Object.hasOwn(CUSTOMER_AREA_MESSAGES, reason) ? reason : 'unavailable', originalMessage);
}

/**
 * E-067: a tela mostra a frase em português; o texto técnico da RPC fica só em `originalMessage`
 * (observabilidade). Código ainda não mapeado cai na frase genérica.
 */
export function customerAreaErrorMessage(error: unknown): string {
  return error instanceof CustomerAreaError ? error.message : CUSTOMER_AREA_GENERIC_MESSAGE;
}

const KNOWN_RPC_ERRORS: Array<[string, string]> = [
  ['too_many_pending_adjustments', 'too_many_pending_adjustments'],
  ['rate_limit_exceeded', 'rate_limit_exceeded'],
  ['quote_request_not_found', 'quote_request_not_found'],
  ['quote_request_not_open', 'quote_request_not_open'],
  ['invalid_phone', 'invalid_phone'],
];

function rpcError(error: { message?: string } | null): never {
  const message = error?.message ?? '';
  const known = KNOWN_RPC_ERRORS.find(([needle]) => message.includes(needle));
  throw customerAreaError(known?.[1] ?? 'unavailable', message);
}

export async function claimMyQuoteRequests(): Promise<number> {
  // Os links criados antes de entrar passam a ser da conta, como os pedidos.
  void linkDeviceSelections();
  const { data, error } = await runSiteRpc(requireClient().rpc('claim_my_quote_requests'));
  if (error) rpcError(error);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw customerAreaError('unavailable');
  const claimed = (data as Record<string, unknown>).claimed;
  if (!Number.isInteger(claimed) || Number(claimed) < 0 || Number(claimed) > 1_000_000) throw customerAreaError('unavailable');
  return Number(claimed);
}

export async function fetchMyQuoteRequests(options: {
  limit?: number;
  offset?: number;
  status?: CustomerQuoteStatus | '';
  search?: string;
} = {}): Promise<CustomerQuotePage> {
  const { data, error } = await runSiteRpc(requireClient().rpc('get_my_quote_requests', {
    p_limit: options.limit ?? 20,
    p_offset: options.offset ?? 0,
    p_status: options.status || undefined,
    p_search: options.search?.trim().slice(0, 80) || undefined,
  }));
  if (error) rpcError(error);
  try {
    return parseCustomerQuotePage(data);
  } catch {
    throw customerAreaError('unavailable');
  }
}

export async function fetchMyQuoteRequest(id: string): Promise<CustomerQuoteDetail | null> {
  if (!isCustomerQuoteId(id)) return null;
  const { data, error } = await runSiteRpc(requireClient().rpc('get_my_quote_request', { p_request_id: id }));
  if (error) rpcError(error);
  try {
    return parseCustomerQuoteDetail(data);
  } catch {
    throw customerAreaError('unavailable');
  }
}

export async function requestMyQuoteAdjustment(requestId: string, message: string, clientRequestId: string): Promise<{ id: string; createdAt: string }> {
  if (!isCustomerQuoteId(requestId)) throw new Error('quote_not_found');
  const normalizedMessage = message.trim().slice(0, 800);
  if (normalizedMessage.length < 2) throw new Error('adjustment_message_required');
  const { data, error } = await runSiteRpc(requireClient().rpc('request_my_quote_adjustment', {
    p_request_id: requestId,
    p_message: normalizedMessage,
    p_client_request_id: clientRequestId,
  }));
  if (error) rpcError(error);
  try {
    return parseCustomerQuoteAdjustmentResult(data);
  } catch {
    throw customerAreaError('unavailable');
  }
}

export async function fetchMyDataAccess(): Promise<CustomerAccessReport> {
  const { data, error } = await runSiteRpc(requireClient().rpc('get_my_data_access'));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<CustomerAccessReport>(data);
  const counts = customerPayloadIsObject(payload.counts)
    ? { quotes: readCount(payload.counts.quotes), selections: readCount(payload.counts.selections), favorites: readCount(payload.counts.favorites), contacts: readCount(payload.counts.contacts) }
    : { quotes: Number.NaN, selections: Number.NaN, favorites: Number.NaN, contacts: Number.NaN };
  if (Number.isNaN(counts.quotes)) throw customerAreaError('unavailable');
  return {
    profile: customerPayloadIsObject(payload.profile)
      ? { displayName: typeof payload.profile.displayName === 'string' || payload.profile.displayName === null ? payload.profile.displayName : null, company: typeof payload.profile.company === 'string' || payload.profile.company === null ? payload.profile.company : null }
      : { displayName: null, company: null },
    counts,
  };
}

// Acesso por convite (31/12): o cliente convidado pelo administrador ve em que pe
// esta o proprio acesso. Devolve null quando nao ha convite -- nao e erro.
export type CustomerInvite = { state: 'pending' | 'sent' | 'accepted' | 'failed' | 'cancelled'; sentAt: string | null; acceptedAt: string | null };

export async function fetchMyInvite(): Promise<CustomerInvite | null> {
  const { data, error } = await runSiteRpc(requireClient().rpc('get_customer_invite'));
  if (error) return null;
  if (!customerPayloadIsObject(data)) return null;
  const state = typeof data.state === 'string' ? data.state : 'none';
  if (state === 'none') return null;
  return {
    state: state as CustomerInvite['state'],
    sentAt: typeof data.sentAt === 'string' ? data.sentAt : null,
    acceptedAt: typeof data.acceptedAt === 'string' ? data.acceptedAt : null,
  };
}

export async function exportMyData(): Promise<CustomerDataExport> {
  const { data, error } = await runSiteRpc(requireClient().rpc('export_my_data'));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<CustomerDataExport>(data);
  if (typeof payload.exportedAt !== 'string' || !Array.isArray(payload.quotes) || !Array.isArray(payload.rights)) throw customerAreaError('unavailable');
  return payload;
}

export async function downloadMyData(): Promise<void> {
  const payload = await exportMyData();
  const filename = 'meus-dados-promo-brindes-' + new Date(payload.exportedAt).toISOString().slice(0, 10) + '.json';
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function correctMyData(displayName: string, company: string): Promise<CustomerProfileCorrection> {
  const normalizedName = displayName.trim().slice(0, 100);
  const normalizedCompany = company.trim().slice(0, 150);
  if (!normalizedName && !normalizedCompany) throw new SiteRpcError('invalid_profile_fields');
  if (normalizedName.length > 0 && normalizedName.length < 2) throw new SiteRpcError('invalid_profile_fields');
  if (normalizedCompany.length > 0 && normalizedCompany.length < 2) throw new SiteRpcError('invalid_profile_fields');
  const { data, error } = await runSiteRpc(requireClient().rpc('correct_my_data', {
    p_display_name: normalizedName,
    p_company: normalizedCompany,
  }));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<CustomerProfileCorrection>(data);
  if (payload.updated !== true) throw customerAreaError('unavailable');
  return payload;
}

/** MG7: o titular corrige o telefone de um pedido seu ainda em aberto. Mesma regra do servidor (api/_lib/contracts.ts). */
export async function correctMyQuotePhone(requestId: string, phone: string): Promise<string> {
  if (!isCustomerQuoteId(requestId)) throw customerAreaError('quote_request_not_found');
  const normalized = phone.trim();
  const digits = phoneDigits(normalized).length;
  if (normalized.length < 10 || normalized.length > 24 || !/^\+?[0-9\s().-]+$/.test(normalized) || digits < 10 || digits > 15) {
    throw customerAreaError('invalid_phone');
  }
  const { data, error } = await runSiteRpc(requireClient().rpc('correct_my_quote_phone', { p_request_id: requestId, p_phone: normalized }));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<{ updated?: unknown; phone?: unknown }>(data);
  if (payload.updated !== true || typeof payload.phone !== 'string') throw customerAreaError('unavailable');
  return payload.phone;
}

/** MG6: retira o consentimento de contato comercial de um pedido em aberto; o pedido passa a `closed`. */
export async function withdrawMyQuoteContactConsent(requestId: string): Promise<{ notificationsCancelled: number }> {
  if (!isCustomerQuoteId(requestId)) throw customerAreaError('quote_request_not_found');
  const { data, error } = await runSiteRpc(requireClient().rpc('withdraw_my_quote_contact_consent', { p_request_id: requestId }));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<{ status?: unknown; notificationsCancelled?: unknown }>(data);
  const cancelled = readCount(payload.notificationsCancelled);
  if (payload.status !== 'closed' || Number.isNaN(cancelled)) throw customerAreaError('unavailable');
  return { notificationsCancelled: cancelled };
}

/**
 * MG6: retira a cópia por WhatsApp de um pedido (`requestId`) ou de todos (`null`).
 * `requests` = total de pedidos do titular; `preferencesUpdated` = pedidos realmente alterados.
 */
export async function withdrawMyWhatsappConsent(requestId: string | null = null): Promise<{ requests: number; preferencesUpdated: number; notificationsCancelled: number }> {
  if (requestId !== null && !isCustomerQuoteId(requestId)) throw customerAreaError('quote_request_not_found');
  const { data, error } = await runSiteRpc(requireClient().rpc('withdraw_my_whatsapp_consent', requestId === null ? {} : { p_request_id: requestId }));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<{ requests?: unknown; preferencesUpdated?: unknown; notificationsCancelled?: unknown }>(data);
  const requests = readCount(payload.requests);
  const preferencesUpdated = readCount(payload.preferencesUpdated);
  const cancelled = readCount(payload.notificationsCancelled);
  if (Number.isNaN(requests) || Number.isNaN(preferencesUpdated) || Number.isNaN(cancelled)) throw customerAreaError('unavailable');
  return { requests, preferencesUpdated, notificationsCancelled: cancelled };
}

export async function deleteMyData(confirmationEmail: string, accountEmail: string): Promise<{ protocol: string; blockedAt: string }> {
  const normalizedConfirmation = confirmationEmail.trim().toLowerCase();
  if (!emailIsValid(normalizedConfirmation)) throw new SiteRpcError('invalid_email_confirmation');
  // E-083: maiúscula não impede a exclusão prevista na política de privacidade.
  if (normalizedConfirmation !== accountEmail.trim().toLowerCase()) throw new SiteRpcError('invalid_email_confirmation');
  // Última chance de alcançar o que a pessoa escreveu nos links deste navegador.
  await linkDeviceSelections();
  const { data, error } = await runSiteRpc(requireClient().rpc('delete_my_data'));
  if (error) rpcError(error);
  const payload = parseCustomerPayload<Record<string, unknown>>(data);
  const deleted = readCount(payload.authUsersDeleted);
  if (Number.isNaN(deleted) || typeof payload.protocol !== 'string' || typeof payload.blockedAt !== 'string') throw customerAreaError('unavailable');
  return { protocol: payload.protocol, blockedAt: payload.blockedAt };
}

export function sanitizeCustomerNextPath(value: string | null): string {
  if (!value || value.startsWith('//') || value.includes('..') || value.includes('\\')) return '/minha-conta';
  // O back-office usa a mesma sessao de cliente, entao o login precisa devolver o
  // operador para /admin/orcamentos em vez de descarta-lo na Area do Cliente.
  if (value === '/admin/orcamentos' || /^\/admin\/orcamentos[?#]/.test(value)) return value;
  // CRIT-2-4: a fila de contatos é a rota-irmã e usa a mesma sessão de operador.
  if (value === '/admin/contatos' || /^\/admin\/contatos[?#]/.test(value)) return value;
  // N-004: lista explícita de rotas internas de onde o login é oferecido, para
  // devolver a pessoa ao que estava fazendo (ex.: anexar arquivo no briefing).
  // Só caminho relativo próprio: nada de outro host, `..` ou barra invertida (acima).
  if (/^\/(orcamento|datas-comemorativas|montar-kit)(?:[?#]|$)/.test(value)) return value;
  return value.startsWith('/minha-conta') ? value : '/minha-conta';
}

/** Normaliza a paginação antes de ela virar uma consulta RPC ou URL compartilhada. */
export function normalizeCustomerHistoryPage(value: string | null, maximumPage = 834): number {
  const requested = Number(value);
  return Number.isInteger(requested) && requested >= 1 ? Math.min(maximumPage, requested) : 1;
}
