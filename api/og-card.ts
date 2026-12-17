import type { ApiResponse } from './_lib/apiTypes.js';
import { pageParam } from './_lib/schemas/pages.js';
import { campaignShareSecret } from './_lib/campaignShareSecret.js';
import { CAMPAIGN_TOKEN_MAX_LENGTH, verifyCampaignToken } from '../shared/campaignToken.js';
import { campaignCardSvg } from '../shared/campaignCard.js';

/**
 * Z-243: cartao social da campanha com o nome e a cor da marca da conta.
 *
 * O token ja carrega `m` (nome da marca) e `c` (cor `#rrggbb`) — o logo nunca
 * entra no link. `api/site-page.ts` e `src/pages/CampaignResultPage.tsx`
 * apontam `og:image` para `/api/og-card?token=…`. Sem token valido, a resposta
 * e 404 e quem montou o link usa a capa padrao (`/images/og/campanha-capa.png`).
 */

/** O cartao responde SVG, entao a resposta aceita `send` alem de `json`. */
interface CardRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface CardResponse extends ApiResponse {
  send(body: string): void;
}

export default async function handler(request: CardRequest, response: CardResponse) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
    return;
  }
  const token = pageParam(request.query, 'token');
  const payload = token.length <= CAMPAIGN_TOKEN_MAX_LENGTH && token
    ? await verifyCampaignToken(token, { secret: campaignShareSecret() })
    : null;
  if (!payload) {
    response.setHeader('Cache-Control', 'no-store');
    response.status(404).json({ error: 'invalid_campaign', message: 'Cartão não encontrado.' });
    return;
  }
  // O conteudo inteiro esta no token assinado: o cartao de um link nunca muda.
  const card = campaignCardSvg(payload);
  response.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, immutable');
  response.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  (response as CardResponse).status(200).send(card);
}
