import { z } from 'zod';
import { requestSiteRpc } from './_lib/siteDatabase.js';
import type { ApiRequest, ApiResponse } from './_lib/leadHandler.js';
import type { Json } from '../shared/site-database.types.js';

/**
 * E140: recebe o erro que o navegador capturou e grava em
 * `site_private.client_errors`. O painel de Analytics da Vercel est? pausado,
 * ent?o at? aqui ningu?m ficava sabendo que uma p?gina quebrou.
 *
 * Regras do contrato: `.strict()` (campo desconhecido = 400) para que nenhum
 * dado pessoal entre de fora; lote pequeno; e a resposta ? 204 mesmo quando o
 * banco falha, porque o coletor nunca pode piorar a tela de quem j? tem erro.
 */
const MAX_EVENTS = 10;
const REASON = /^[a-z][a-z0-9_]{2,60}$/;

const eventSchema = z
  .object({
    occurrence: z.string().uuid(),
    occurredAt: z.string().datetime({ offset: true }).optional(),
    errorClass: z.string().min(1).max(80).optional(),
    route: z.string().max(200).optional(),
    // `unknown` existe: navegador que n?o se declara ainda precisa ser contado.
    userAgentKind: z.enum(['desktop', 'mobile', 'tablet', 'bot', 'unknown']),
    incidentId: z.string().min(1).max(16).optional(),
    reason: z.string().regex(REASON).optional(),
    commit: z.string().min(7).max(40).optional(),
  })
  .strict();

const bodySchema = z
  .object({
    events: z.array(eventSchema).min(1).max(MAX_EVENTS),
  })
  .strict();

const ALLOWED_ORIGIN = /^https:\/\/([a-z0-9-]+\.)?(promobrindes\.com\.br|vercel\.app)$/i;

function origemPermitida(request: ApiRequest): boolean {
  const raw = request.headers.origin ?? request.headers.Origin;
  const origin = Array.isArray(raw) ? raw[0] : raw;
  if (!origin) return true;
  return origin === 'http://localhost:5173' || ALLOWED_ORIGIN.test(origin);
}

export type ClientErrorsDeps = {
  record: (events: Json[]) => Promise<number>;
};

export function createClientErrorsHandler(deps: ClientErrorsDeps) {
  return async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      response.status(405).json({ ok: false, code: 'method_not_allowed' });
      return;
    }
    if (!origemPermitida(request)) {
      response.status(403).json({ ok: false, code: 'forbidden_origin' });
      return;
    }
    const parsed = bodySchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ ok: false, code: 'invalid_body' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3_000);
    try {
      await deps.record(parsed.data.events.map(toRow));
      response.status(204).json({ ok: true });
    } catch {
      // Sil?ncio deliberado: o navegador j? est? num estado ruim e n?o h?
      // nada que ele possa fazer com o erro do coletor.
      response.status(204).json({ ok: true });
    } finally {
      clearTimeout(timeout);
    }
  };
}

function toRow(event: z.infer<typeof eventSchema>): Json {
  return {
    occurrence: event.occurrence,
    occurred_at: event.occurredAt ?? new Date().toISOString(),
    error_class: event.errorClass ?? 'UnknownError',
    route: event.route ?? '',
    user_agent_kind: event.userAgentKind,
    error_reason: event.reason ?? null,
    incident_id: event.incidentId ?? null,
    app_commit: event.commit ?? null,
  };
}

async function recordInDatabase(events: Json[]): Promise<number> {
  return requestSiteRpc(
    'record_site_client_errors',
    { p_events: events },
    async (res) => {
      if (!res.ok) throw new Error(`record_site_client_errors_${res.status}`);
      const gravados = (await res.json()) as number | null;
      return typeof gravados === 'number' ? gravados : 0;
    },
    { timeoutMs: 3_000 },
  );
}

export default createClientErrorsHandler({ record: recordInDatabase });
