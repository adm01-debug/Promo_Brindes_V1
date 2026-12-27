import { callSiteRpc } from './siteDatabase.js';
import { errorClass, logServerInfo, logServerWarning } from './observability.js';
import { OPERATIONAL_ALERT_TIMEOUT_MS, sendOperationalAlert } from './operationalAlerts.js';

/**
 * Cuida da fila de avisos para os outros sistemas a cada rodada do cron: o banco encerra o que
 * não pode mais sair e refaz o que falhou ao publicar; aqui o que sobra vira alerta interno,
 * só com motivo, destino e contagem.
 */
const CUIDAR_TIMEOUT_MS = 3_000;
/** Pior caso de uma rodada; conferido em tests/api/maxDuration.test.ts. */
export const EVENTOS_VIGIA_TIMEOUT_MS = CUIDAR_TIMEOUT_MS + OPERATIONAL_ALERT_TIMEOUT_MS;

interface Problema { motivo: string; destino: string | null; quantidade: number; mais_antiga: string | null }

/** O cron roda a cada 5 minutos; o problema que dura avisa uma vez por hora, não doze. */
function horaDeAvisar(agora: Date): boolean {
  return agora.getUTCMinutes() < 5;
}

/** Nunca lança: roda junto do alerta comercial e não pode derrubá-lo. */
export async function cuidarDosEventos(agora = new Date()): Promise<void> {
  if (process.env.VERCEL_ENV === 'preview') return;
  try {
    const rodada = await callSiteRpc<'eventos_cuidar', { retidos?: number; republicados?: number; problemas?: Problema[] } | null>(
      'eventos_cuidar', {}, AbortSignal.timeout(CUIDAR_TIMEOUT_MS),
    );
    const { retidos = 0, republicados = 0 } = rodada ?? {};
    const problemas = Array.isArray(rodada?.problemas) ? rodada.problemas : [];
    if (retidos || republicados) logServerInfo('site_events_cared', { retidos, republicados });
    if (!problemas.length) return;
    logServerWarning('site_events_need_attention', { problemas });
    if (!horaDeAvisar(agora)) return;
    const avisado = await sendOperationalAlert('site_events_need_attention', { problemas });
    if (process.env.OPERATIONS_ALERT_WEBHOOK_URL?.trim() && !avisado) logServerWarning('site_events_alert_delivery_failed', {});
  } catch (error) {
    logServerWarning('site_events_care_failed', { errorClass: errorClass(error) });
  }
}
