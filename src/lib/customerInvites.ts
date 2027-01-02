/**
 * Camada de dados dos convites de acesso (ordem do dono de 31/12, mural 10049).
 *
 * Mesmo padrao do back-office: tudo passa por `runSiteRpc` (deadline real) e quem decide
 * autorizacao e o banco (`site_private.assert_site_operator`); o front apenas reage ao 42501.
 */
import {
  parseSiteCustomerInvite,
  parseSiteCustomerInviteChange,
  parseSiteCustomerInvitePage,
  type SiteCustomerInvite,
  type SiteCustomerInvitePage,
  type SiteInviteState,
} from './customerInvitesContract';
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';

function siteClient() {
  if (!siteSupabase) throw new Error('customer_invites_unavailable');
  return siteSupabase;
}

export interface SiteCustomerInviteQuery {
  state?: SiteInviteState | null;
  search?: string | null;
  limit?: number;
  offset?: number;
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