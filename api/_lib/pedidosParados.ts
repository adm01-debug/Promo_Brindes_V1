import { createHash } from 'node:crypto';
import { BUSINESS_TIME_ZONE, businessHoursElapsed, FIRST_REPLY_SLA_BUSINESS_HOURS, firstReplyDueAt, isBusinessTime } from '../../shared/businessHours.js';
import { callSiteRpc } from './siteDatabase.js';
import { internalEmail } from './internalEmail.js';
import { errorClass, logServerInfo, logServerWarning } from './observability.js';

/**
 * Lembra o comercial do pedido que ninguém tocou: 4 horas úteis sem primeira resposta, 24 horas sem ser assumido, 10 e 15 dias parado. Só no expediente (feriado nacional não conta).
 * O banco diz quais e guarda que lembrou, então rodada atrasada ou repetida não duplica nem pula.
 * Só protocolo e tempo no e-mail; nada vai ao cliente.
 */
const LISTAR_TIMEOUT_MS = 2_000;
const ENVIAR_TIMEOUT_MS = 4_000;
const MARCAR_TIMEOUT_MS = 2_000;
/** Pior caso de uma rodada; conferido em tests/api/maxDuration.test.ts. */
export const PEDIDOS_PARADOS_TIMEOUT_MS = LISTAR_TIMEOUT_MS + ENVIAR_TIMEOUT_MS + MARCAR_TIMEOUT_MS;

interface PedidoParado { id: string; protocol: string; milestone: number; idleHours: number; since?: string }

function lerPedido(value: unknown): PedidoParado | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Partial<PedidoParado>;
  return typeof p.id === 'string' && typeof p.protocol === 'string' && Number.isInteger(p.milestone) && Number.isInteger(p.idleHours)
    ? p as PedidoParado : null;
}

/** Vencimento do SLA no fuso de São Paulo, dd/mm às hh:mm; quem lê o e-mail confere sem converter. */
function vencimento(since: string, agora: Date): string {
  const due = new Date(firstReplyDueAt(Date.parse(since)));
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: BUSINESS_TIME_ZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(due);
  const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? '';
  const quando = `${valor('day')}/${valor('month')} às ${valor('hour')}:${valor('minute')}`;
  return due.getTime() < agora.getTime() ? quando : `${quando} (dentro do prazo)`;
}

function linha(pedido: PedidoParado, agora: Date): string {
  const { protocol, milestone, idleHours, since } = pedido;
  const dias = Math.floor(idleHours / 24);
  if (milestone >= 3) return `- ${protocol}: ${dias} dias parado. Passou dos 15 dias: volta para a fila do gestor.`;
  if (milestone === 2) return `- ${protocol}: ${dias} dias parado. Com 15 dias volta para a fila do gestor.`;
  if (milestone === 0) {
    const quando = since
      ? ` O prazo de ${FIRST_REPLY_SLA_BUSINESS_HOURS} horas úteis venceu em ${vencimento(since, agora)}.`
      : ` O prazo é de ${FIRST_REPLY_SLA_BUSINESS_HOURS} horas úteis.`;
    return `- ${protocol}: ${idleHours} horas úteis sem primeira resposta.${quando}`;
  }
  return `- ${protocol}: ${idleHours} horas sem ninguém assumir. O prazo para montar o orçamento é de 24 horas.`;
}

/** Marco 0: passou das 4 horas úteis sem primeira resposta. A hora de chegada vem do banco. */
function lerEspera(value: unknown, agora: Date): PedidoParado | null {
  if (!value || typeof value !== 'object') return null;
  const { id, protocol, since } = value as { id?: unknown; protocol?: unknown; since?: unknown };
  if (typeof id !== 'string' || typeof protocol !== 'string' || typeof since !== 'string') return null;
  const horas = businessHoursElapsed(Date.parse(since), agora.getTime());
  return horas >= FIRST_REPLY_SLA_BUSINESS_HOURS ? { id, protocol, milestone: 0, idleHours: Math.floor(horas), since } : null;
}

/** Nunca lança: roda junto do aviso de pedido novo e não pode derrubá-lo. */
export async function lembrarPedidosParados(agora = new Date()): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.SITE_EMAIL_FROM?.trim();
  if (process.env.VERCEL_ENV !== 'production' || !isBusinessTime(agora.getTime())) return;
  if (!apiKey || !from) return;
  try {
    const sinal = AbortSignal.timeout(LISTAR_TIMEOUT_MS);
    const [parados, esperando] = await Promise.all([
      callSiteRpc<'site_quotes_without_progress', unknown>('site_quotes_without_progress', { p_limit: 50 }, sinal),
      // Falhou só esta: os outros marcos seguem, e a próxima rodada tenta de novo.
      callSiteRpc<'site_quotes_awaiting_first_reply', unknown>('site_quotes_awaiting_first_reply', { p_limit: 50 }, sinal)
        .catch((error: unknown) => { logServerWarning('site_quotes_first_reply_failed', { errorClass: errorClass(error) }); return []; }),
    ]);
    const emMarco = (Array.isArray(parados) ? parados : []).map(lerPedido).filter((p): p is PedidoParado => p !== null);
    const jaListados = new Set(emMarco.map((p) => p.id));
    const pedidos = [
      ...emMarco,
      ...(Array.isArray(esperando) ? esperando : []).map((item) => lerEspera(item, agora))
        .filter((p): p is PedidoParado => p !== null && !jaListados.has(p.id)),
    ];
    if (!pedidos.length) return;
    const origem = process.env.SITE_PUBLIC_ORIGIN?.trim().replace(/\/+$/, '');
    const resposta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(ENVIAR_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        // Mesmos pedidos nos mesmos marcos = mesmo lembrete, se o registro no banco falhar depois.
        'Idempotency-Key': `pedidos-parados-${createHash('sha256').update(pedidos.map((p) => `${p.id}:${p.milestone}`).join()).digest('hex')}`,
      },
      body: JSON.stringify({
        from,
        to: [internalEmail('COMMERCIAL_TEAM_ALERT_EMAIL')],
        subject: pedidos.length === 1 ? `Pedido do site sem andamento: ${pedidos[0]!.protocol}` : `${pedidos.length} pedidos do site sem andamento`,
        text: [
          'Pedidos do site sem andamento registrado:', '', ...pedidos.map((p) => linha(p, agora)), '',
          'O contato e o briefing estão no e-mail de cada pedido, pelo protocolo.',
          ...(origem ? [`Fila de orçamentos: ${origem}/admin/orcamentos`] : []),
        ].join('\n'),
      }),
    });
    // 409: este mesmo lembrete já saiu e só faltou registrar.
    if (!resposta.ok && resposta.status !== 409) throw new Error(`reminder_email_${resposta.status}`);
    await callSiteRpc('mark_site_quotes_reminded', { p_ids: pedidos.map((p) => p.id) }, AbortSignal.timeout(MARCAR_TIMEOUT_MS));
    logServerInfo('site_quotes_reminded', { count: pedidos.length });
  } catch (error) {
    logServerWarning('site_quotes_reminder_failed', { errorClass: errorClass(error) });
  }
}
