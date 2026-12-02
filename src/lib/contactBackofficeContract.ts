/**
 * Contrato do back-office para pedidos de contato (MG9).
 *
 * `list_site_contact_requests` e `update_site_contact_status` devolvem jsonb livre
 * do PostgREST; estes parsers são a fronteira, mesma convenção de
 * `commercialBackofficeContract.ts` (orçamentos). Ficam num arquivo próprio porque o
 * contato tem outra máquina de estados (sem `quoted`) e outro formato de linha.
 *
 * Os estados espelham o check de `site_private.contact_requests.status`. Quais
 * transições valem é decisão do banco (`site_private.status_transitions`, entity
 * `contact_requests`); a RPC recusa com `invalid_status_transition`.
 */
import { siteOperatorErrorMessage } from './commercialBackofficeContract';

export const SITE_CONTACT_STATUSES = ['new', 'triaged', 'in_progress', 'closed', 'spam'] as const;
export type SiteContactStatus = (typeof SITE_CONTACT_STATUSES)[number];

export const SITE_CONTACT_STATUS_LABELS: Record<SiteContactStatus, string> = {
  new: 'Novo',
  triaged: 'Triado',
  in_progress: 'Em atendimento',
  closed: 'Encerrado',
  spam: 'Spam',
};

export const SITE_CONTACT_CHANNELS = ['email', 'telefone', 'whatsapp'] as const;
export type SiteContactChannel = (typeof SITE_CONTACT_CHANNELS)[number];

export interface SiteContactListItem {
  id: string;
  status: SiteContactStatus;
  contactName: string;
  email: string;
  phone: string | null;
  preferredChannel: SiteContactChannel | null;
  message: string | null;
  pageUrl: string | null;
  createdAt: string;
}

export interface SiteContactListPage {
  operator: string;
  total: number;
  limit: number;
  offset: number;
  rows: SiteContactListItem[];
}

export interface SiteContactStatusChange {
  id: string;
  previousStatus: SiteContactStatus;
  status: SiteContactStatus;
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

export function isSiteContactStatus(value: unknown): value is SiteContactStatus {
  return typeof value === 'string' && (SITE_CONTACT_STATUSES as readonly string[]).includes(value);
}

/** Status desconhecido não vira 'new': isso ofereceria transições que o banco recusa.
 * Cai em 'closed', que é terminal e não oferece botão nenhum. */
function readStatus(value: unknown): SiteContactStatus {
  return isSiteContactStatus(value) ? value : 'closed';
}

function readChannel(value: unknown): SiteContactChannel | null {
  return typeof value === 'string' && (SITE_CONTACT_CHANNELS as readonly string[]).includes(value)
    ? (value as SiteContactChannel)
    : null;
}

function parseListItem(value: unknown): SiteContactListItem {
  if (!isRecord(value)) throw new Error('contact_backoffice_invalid_row');
  return {
    id: readString(value.id),
    status: readStatus(value.status),
    contactName: readString(value.contactName),
    email: readString(value.email),
    phone: readNullableString(value.phone),
    preferredChannel: readChannel(value.preferredChannel),
    message: readNullableString(value.message),
    pageUrl: readNullableString(value.pageUrl),
    createdAt: readString(value.createdAt),
  };
}

export function parseSiteContactListPage(data: unknown): SiteContactListPage {
  if (!isRecord(data) || !Array.isArray(data.rows)) throw new Error('contact_backoffice_unavailable');
  return {
    operator: readString(data.operator),
    total: readCount(data.total),
    limit: readCount(data.limit),
    offset: readCount(data.offset),
    rows: data.rows.map(parseListItem),
  };
}

export function parseSiteContactStatusChange(data: unknown): SiteContactStatusChange {
  if (!isRecord(data) || !isSiteContactStatus(data.status) || !isSiteContactStatus(data.previousStatus)) {
    throw new Error('contact_backoffice_invalid_status_change');
  }
  return {
    id: readString(data.id),
    previousStatus: data.previousStatus,
    status: data.status,
  };
}

/** Helper para a aba Contatos (L25, ainda sem tela): detecta o conflito para ela recarregar a fila em vez de só exibir erro. */
export function isSiteContactConflict(error: unknown): boolean {
  return isRecord(error) && readString(error.message).includes('contact_request_changed_concurrently');
}

/** Mensagens específicas do contato; o resto (operador, transição) é o mesmo dos orçamentos. */
export function siteContactErrorMessage(error: unknown): string {
  if (isRecord(error)) {
    const message = readString(error.message);
    if (message.includes('contact_request_changed_concurrently')) return 'Outra pessoa alterou este contato. Recarregue antes de continuar.';
    if (message.includes('contact_request_not_found')) return 'Contato não encontrado.';
    if (message.includes('invalid_status_filter')) return 'Filtro de status inválido para contatos.';
  }
  return siteOperatorErrorMessage(error);
}
