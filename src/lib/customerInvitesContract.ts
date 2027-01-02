/**
 * Convite de acesso do cliente (ordem do dono de 31/12, mural 10049): com o cadastro livre
 * fechado, quem cria o acesso e o administrador. Este contrato interpreta o que as RPCs
 * `admin_*_customer_invite` devolvem, sem confiar no formato do banco.
 */
import { runSiteRpc } from './siteRpc';
import { siteSupabase } from './siteSupabase';

export type SiteInviteState = 'pending' | 'sent' | 'accepted' | 'failed' | 'cancelled';

export const SITE_INVITE_STATE_LABELS: Record<SiteInviteState, string> = {
  pending: 'Pedido registrado',
  sent: 'Convite enviado',
  accepted: 'Acesso em uso',
  failed: 'Envio falhou',
  cancelled: 'Cancelado',
};

export interface SiteCustomerInvite {
  id: string;
  email: string;
  state: SiteInviteState;
  reason: string | null;
  lastError: string | null;
  createdAt: string | null;
  sentAt: string | null;
  acceptedAt: string | null;
}

export interface SiteCustomerInvitePage {
  total: number;
  offset: number;
  limit: number;
  operator: string | null;
  items: SiteCustomerInvite[];
}

export interface SiteCustomerInviteQuery {
  state?: SiteInviteState | null;
  search?: string | null;
  limit?: number;
  offset?: number;
}

const INVITE_STATES: SiteInviteState[] = ['pending', 'sent', 'accepted', 'failed', 'cancelled'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function readNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function parseSiteCustomerInvite(value: unknown): SiteCustomerInvite {
  const record = isRecord(value) ? value : {};
  return {
    id: readString(record.id),
    email: readString(record.email),
    state: INVITE_STATES.includes(record.state as SiteInviteState) ? (record.state as SiteInviteState) : 'pending',
    reason: readNullableString(record.reason),
    lastError: readNullableString(record.lastError),
    createdAt: readNullableString(record.createdAt),
    sentAt: readNullableString(record.sentAt),
    acceptedAt: readNullableString(record.acceptedAt),
  };
}

export function parseSiteCustomerInvitePage(value: unknown): SiteCustomerInvitePage {
  const record = isRecord(value) ? value : {};
  if (record.items !== undefined && !Array.isArray(record.items)) throw new Error('invalid_customer_invite_page');
  return {
    total: readNumber(record.total),
    offset: readNumber(record.offset),
    limit: readNumber(record.limit, 25),
    operator: readNullableString(record.operator),
    items: Array.isArray(record.items) ? record.items.map(parseSiteCustomerInvite) : [],
  };
}

export function parseSiteCustomerInviteChange(value: unknown): { id: string; state: SiteInviteState } {
  const record = isRecord(value) ? value : {};
  if (!INVITE_STATES.includes(record.state as SiteInviteState)) throw new Error('invalid_customer_invite_state');
  return { id: readString(record.id), state: record.state as SiteInviteState };
}

/** Recusas previstas pela RPC de convite: o administrador corrige o endereco e continua. */
export function siteInviteErrorMessage(error: unknown): string {
  if (!isRecord(error)) return 'Não foi possível falar com o servidor.';
  const message = readString(error.message);
  if (message.includes('not_a_site_operator') || message.includes('not_a_site_admin')) {
    return 'Sua conta não tem acesso a esta tela. Peça a um administrador para incluir seu usuário no back-office.';
  }
  if (message.includes('authentication_required')) return 'Entre com a conta de administrador para convidar.';
  if (message.includes('invalid_invite_email')) return 'Informe um e-mail válido, como nome@empresa.com.br.';
  if (message.includes('invalid_invite_reason')) return 'A observação pode ter no máximo 200 caracteres.';
  if (message.includes('invite_email_already_has_account')) {
    return 'Esse e-mail já tem acesso: o caminho é "Esqueci minha senha" na tela de entrada, não um convite novo.';
  }
  if (message.includes('invalid_invite_state')) return 'Esse estado de convite não existe.';
  if (message.includes('invite_not_found')) return 'O pedido não foi encontrado: recarregue a lista.';
  return 'Não foi possível concluir a operação.';
}

/**
 * Camada de dados dos convites de acesso (ordem do dono de 31/12, mural 10049).
 *
 * Mesmo padrao do back-office: tudo passa por `runSiteRpc` (deadline real) e quem decide
 * autorizacao e o banco (`site_private.assert_site_operator`); o front apenas reage ao 42501.
 */
function siteClient() {
  if (!siteSupabase) throw new Error('customer_invites_unavailable');
  return siteSupabase;
}

export async function listCustomerInvites(query: SiteCustomerInviteQuery = {}): Promise<SiteCustomerInvitePage> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('admin_list_customer_invites', {
      p_state: query.state ?? undefined,
      p_search: query.search?.trim() ? query.search.trim() : undefined,
      p_limit: query.limit ?? 25,
      p_offset: query.offset ?? 0,
    }),
  );
  if (error) throw error;
  return parseSiteCustomerInvitePage(data);
}

export async function inviteCustomer(email: string, reason?: string | null): Promise<SiteCustomerInvite> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('admin_invite_customer', {
      p_email: email.trim(),
      p_reason: reason?.trim() ? reason.trim() : undefined,
    }),
  );
  if (error) throw error;
  return parseSiteCustomerInvite(data);
}

export async function markCustomerInvite(
  inviteId: string,
  state: Extract<SiteInviteState, 'sent' | 'accepted' | 'cancelled' | 'failed'>,
  failureReason?: string | null,
): Promise<{ id: string; state: SiteInviteState }> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('admin_mark_customer_invite', {
      p_invite_id: inviteId,
      p_state: state,
      p_error: failureReason?.trim() ? failureReason.trim() : undefined,
    }),
  );
  if (error) throw error;
  return parseSiteCustomerInviteChange(data);
}