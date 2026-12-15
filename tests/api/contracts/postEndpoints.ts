import briefingAssetsHandler from '../../../api/briefing-assets.js';
import contactHandler from '../../../api/contact-requests.js';
import customerProposalsHandler from '../../../api/customer-proposals.js';
import quoteHandler from '../../../api/quote-requests.js';
import sharedSelectionsHandler from '../../../api/shared-selections.js';
import type { ApiRequest, ApiResponse } from '../../../api/_lib/leadHandler.js';
import { contactPayload, leadRequest, quotePayload } from './leadContractHarness.js';

/**
 * Os cinco POST públicos chamados pelo navegador, com um corpo canônico válido
 * cada. Os dois webhooks de notification-events-* ficam de fora: leem o corpo
 * bruto para conferir a assinatura HMAC e têm suíte própria.
 */
export const ASSET_ID = '11111111-1111-4111-8111-111111111111';
export const PROPOSAL_ID = '33333333-3333-4333-8333-333333333333';
export const SELECTION_TOKEN = '44444444-4444-4444-8444-444444444444';
export const MANAGEMENT_TOKEN = '55555555-5555-4555-8555-555555555555';
export const SELECTION_ITEM = { id: '66666666-6666-4666-8666-666666666666', q: 100, v: 'azul' };

const SESSION = `Bearer ${'a'.repeat(40)}`;

export interface PostEndpoint {
  name: string;
  handler: (request: ApiRequest, response: ApiResponse) => Promise<void>;
  /** Corpo canônico válido, já como a Vercel o entrega (objeto parseado). */
  body: () => Record<string, unknown>;
  /** Cabeçalhos além de content-type e origin (sessão do cliente). */
  headers: Record<string, string>;
}

export const POST_ENDPOINTS: PostEndpoint[] = [
  { name: 'quote-requests', handler: quoteHandler, body: quotePayload, headers: {} },
  { name: 'contact-requests', handler: contactHandler, body: contactPayload, headers: {} },
  { name: 'shared-selections', handler: sharedSelectionsHandler, body: () => ({ action: 'create', items: [{ ...SELECTION_ITEM }] }), headers: {} },
  { name: 'briefing-assets', handler: briefingAssetsHandler, body: () => ({ assetId: ASSET_ID }), headers: { authorization: SESSION } },
  { name: 'customer-proposals', handler: customerProposalsHandler, body: () => ({ proposalId: PROPOSAL_ID }), headers: { authorization: SESSION } },
];

export function endpoint(name: string): PostEndpoint {
  const found = POST_ENDPOINTS.find((item) => item.name === name);
  if (!found) throw new Error(`Endpoint desconhecido: ${name}`);
  return found;
}

export function postRequest(target: PostEndpoint, body: unknown, headers: Record<string, string> = {}): ApiRequest {
  return leadRequest(body, { ...target.headers, ...headers });
}
