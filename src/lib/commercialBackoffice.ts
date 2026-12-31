/**
 * Camada de dados do back-office comercial (F-03).
 *
 * Todas as chamadas passam por `runSiteRpc`, que já impõe deadline real (12 s) —
 * o back-office não pode ficar com spinner pendurado se o PostgREST travar.
 *
 * Nada aqui decide autorização: quem é operador é decidido por
 * `site_private.assert_site_operator()` no banco. O front só reage ao 42501.
 */
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';
import {
  parseSiteApprovalActivity,
  parseSiteNotificationBacklogCut,
  parseSiteNotificationDeliveryReport,
  parseSiteNotificationReprocessingResult,
  parseSiteNotificationSuppression,
  parseSiteQuoteDetail,
  parseSiteQuoteListPage,
  parseSiteQuoteProposalPublication,
  parseSiteQuoteOutcomeChange,
  parseSiteQuoteStatusChange,
  type SiteApprovalActivity,
  type SiteNotificationBacklogCut,
  type SiteNotificationDeliveryReport,
  type SiteNotificationReprocessingResult,
  type SiteNotificationSuppression,
  type SiteQuoteDetail,
  type SiteQuoteListPage,
  type SiteQuoteOutcome,
  type SiteQuoteOutcomeChange,
  type SiteQuoteProposalPublication,
  type SiteQuoteStatus,
  type SiteQuoteStatusChange,
} from './commercialBackofficeContract';
import {
  parseSiteContactListPage,
  parseSiteContactStatusChange,
  type SiteContactListPage,
  type SiteContactStatus,
  type SiteContactStatusChange,
} from './contactBackofficeContract';

function siteClient() {
  if (!siteSupabase) throw new Error('commercial_backoffice_unavailable');
  return siteSupabase;
}

export interface SiteQuoteListQuery {
  status?: SiteQuoteStatus | null;
  search?: string | null;
  limit?: number;
  offset?: number;
}

export async function listSiteQuoteRequests(query: SiteQuoteListQuery = {}): Promise<SiteQuoteListPage> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('list_site_quote_requests', {
      p_status: query.status ?? undefined,
      p_search: query.search?.trim() ? query.search.trim() : undefined,
      p_limit: query.limit ?? 25,
      p_offset: query.offset ?? 0,
    }),
  );
  if (error) throw error;
  return parseSiteQuoteListPage(data);
}

export async function fetchSiteQuoteDetail(requestId: string): Promise<SiteQuoteDetail> {
  const { data, error } = await runSiteRpc(siteClient().rpc('get_site_quote_request', { p_request_id: requestId }));
  if (error) throw error;
  return parseSiteQuoteDetail(data);
}

export async function updateSiteQuoteStatus(
  requestId: string,
  status: SiteQuoteStatus,
): Promise<SiteQuoteStatusChange> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('update_site_quote_status', { p_request_id: requestId, p_status: status }),
  );
  if (error) throw error;
  return parseSiteQuoteStatusChange(data);
}

/**
 * Desfecho comercial do pedido (ganho/perdido). A RPC grava o evento
 * `commercial_outcome` com o motivo da perda, coisa que `update_site_quote_status`
 * nao faz: por la o pedido so vira 'closed' sem dizer se foi ganho ou perdido.
 */
export async function closeSiteQuoteWithOutcome(
  requestId: string,
  outcome: SiteQuoteOutcome,
  lossReason?: string | null,
): Promise<SiteQuoteOutcomeChange> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('close_site_quote_with_outcome', {
      p_request_id: requestId,
      p_outcome: outcome,
      p_loss_reason: outcome === 'lost' ? (lossReason ?? undefined) : undefined,
    }),
  );
  if (error) throw error;
  return parseSiteQuoteOutcomeChange(data);
}

export interface SiteContactListQuery {
  status?: SiteContactStatus | null;
  search?: string | null;
  limit?: number;
  offset?: number;
}

/** MG9: fila dos pedidos de contato. A leitura de PII fica registrada no banco. */
export async function listContactRequests(query: SiteContactListQuery = {}): Promise<SiteContactListPage> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('list_site_contact_requests', {
      p_status: query.status ?? undefined,
      p_search: query.search?.trim() ? query.search.trim() : undefined,
      p_limit: query.limit ?? 25,
      p_offset: query.offset ?? 0,
    }),
  );
  if (error) throw error;
  return parseSiteContactListPage(data);
}

export async function updateContactStatus(
  requestId: string,
  status: SiteContactStatus,
): Promise<SiteContactStatusChange> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('update_site_contact_status', { p_request_id: requestId, p_status: status }),
  );
  if (error) throw error;
  return parseSiteContactStatusChange(data);
}

export async function cancelNotificationBacklog(reason: string): Promise<SiteNotificationBacklogCut> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('cancel_site_notification_backlog', { p_reason: reason.trim() }),
  );
  if (error) throw error;
  return parseSiteNotificationBacklogCut(data);
}

export async function replySiteQuoteAdjustment(
  adjustmentId: string,
  response: string,
  status: 'triaged' | 'resolved' | 'closed' = 'resolved',
): Promise<void> {
  const { error } = await runSiteRpc(
    siteClient().rpc('reply_site_quote_adjustment', {
      p_adjustment_id: adjustmentId,
      p_response: response,
      p_status: status,
    }),
  );
  if (error) throw error;
}

export async function publishSiteQuoteProposal(input: {
  requestId: string;
  title: string;
  storagePath: string;
  validUntil?: string | null;
}): Promise<SiteQuoteProposalPublication> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('publish_site_quote_proposal', {
      p_request_id: input.requestId,
      p_title: input.title,
      p_storage_path: input.storagePath,
      p_valid_until: input.validUntil ?? undefined,
    }),
  );
  if (error) throw error;
  return parseSiteQuoteProposalPublication(data);
}

/**
 * F-12: fila operacional (entregas esgotadas + eventos órfãos). Exige operador;
 * o 42501 é tratado pelo mesmo caminho do restante do back-office.
 */
export async function fetchSiteNotificationDeliveryReport(
  limit = 50,
): Promise<SiteNotificationDeliveryReport> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('get_site_notification_delivery_report', { p_limit: limit }),
  );
  if (error) throw error;
  return parseSiteNotificationDeliveryReport(data);
}

/**
 * F-12: reabre entregas esgotadas. O motivo é obrigatório porque ele é anexado ao
 * registro de auditoria — sem motivo, o reprocessamento vira alteração anônima.
 */
export async function reprocessSiteNotificationDeliveries(
  deliveryIds: string[],
  reason: string,
): Promise<SiteNotificationReprocessingResult> {
  const { data, error } = await runSiteRpc(
    siteClient().rpc('reprocess_site_notification_deliveries', {
      p_delivery_ids: deliveryIds,
      p_reason: reason.trim(),
    }),
  );
  if (error) throw error;
  return parseSiteNotificationReprocessingResult(data);
}
/**
 * sha256 hex do e-mail normalizado. A normalização é a mesma de
 * `site_private.normalize_email` (trim + lower), senão o hash não casa com o que o banco
 * guardou. A equivalência vale para ASCII: `toLowerCase()` do JS e `lower()` do Postgres
 * (conforme o locale do banco) podem divergir em caractere não-ASCII, e então o hash não casa.
 * Por isso a UI avisa, para endereço com acento, que a consulta exata é só para ASCII em vez de
 * afirmar "Sem restrição". O e-mail digitado nunca sai do navegador: só o hash vai à RPC.
 */
export async function hashSiteEmail(email: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('commercial_backoffice_hash_unavailable');
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(email.trim().toLowerCase()));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Consulta se o endereço já deu bounce ou reclamou de spam. Exige operador ativo (a
 * leitura é registrada na trilha de PII pelo banco); o 42501 segue o mesmo caminho do
 * restante do back-office.
 */
export async function lookupSiteNotificationSuppression(email: string): Promise<SiteNotificationSuppression> {
  const emailHash = await hashSiteEmail(email);
  const { data, error } = await runSiteRpc(
    siteClient().rpc('lookup_site_notification_suppression', { p_email_hash: emailHash }),
  );
  if (error) throw error;
  const result = parseSiteNotificationSuppression(data);
  // O banco ecoa o hash consultado: resposta de outro endereço seria atribuída ao e-mail digitado.
  if (result.emailHash !== emailHash) throw new Error('commercial_backoffice_invalid_suppression');
  return result;
}

/**
 * Z-218: o que a pessoa do link de aprovação respondeu, achado pelo e-mail do pedido que o
 * operador já tem na tela -- sem colar token. O e-mail nunca sai do navegador: vai só o sha256,
 * o mesmo de `hashSiteEmail` (e o mesmo que o banco guardou em `shared_selections.person_email_sha256`).
 * Exige operador ativo; a leitura é registrada na trilha de PII pelo banco.
 */
export async function fetchApprovalActivityByEmail(email: string): Promise<SiteApprovalActivity> {
  const emailHash = await hashSiteEmail(email);
  const { data, error } = await runSiteRpc(
    siteClient().rpc('approval_activity_for_email_hash', { p_email_hash: emailHash }),
  );
  if (error) throw error;
  return parseSiteApprovalActivity(data);
}
