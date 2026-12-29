import { createHash } from 'node:crypto';
import { callSiteRpc } from './siteDatabase.js';
import { internalEmail } from './internalEmail.js';
import { errorClass, logServerInfo, logServerWarning } from './observability.js';

/**
 * E262: avisa o comercial do que espera uma decisao dele -- pedido ou contato sem ninguem
 * assumir, cliente que retirou o consentimento, pedido marcado como spam antes de ser
 * respondido e pedido ja respondido sem desfecho (ganho/perdido).
 *
 * O banco diz o que esta pendente (public.site_commercial_watch) e guarda que avisou
 * (mark_site_commercial_watch_seen), entao rodada atrasada ou repetida nao duplica. So
 * protocolo, motivo e tempo no e-mail: nada do cliente, do orcamento ou do briefing.
 *
 * Roda de carona no cron /api/commercial-alerts, com fila e prazo proprios; nunca lanca.
 */
const LER_TIMEOUT_MS = 2_000;
const ENVIAR_TIMEOUT_MS = 4_000;
const MARCAR_TIMEOUT_MS = 2_000;
/** Pior caso de uma rodada; conferido em tests/api/maxDuration.test.ts. */
export const VIGIA_DO_COMERCIAL_TIMEOUT_MS = LER_TIMEOUT_MS + ENVIAR_TIMEOUT_MS + MARCAR_TIMEOUT_MS;

export type MotivoDaEspera = 'aguardando_assumir' | 'titular_retirou_consentimento' | 'marcado_como_spam' | 'sem_desfecho';

interface Espera { kind: 'quote' | 'contact'; id: string; protocol: string; reason: MotivoDaEspera; idleHours: number }

function lerEspera(value: unknown): Espera | null {
  if (!value || typeof value !== 'object') return null;
  const e = value as Partial<Espera>;
  if (e.kind !== 'quote' && e.kind !== 'contact') return null;
  if (typeof e.id !== 'string' || typeof e.protocol !== 'string') return null;
  if (!Number.isInteger(e.idleHours)) return null;
  const motivos: MotivoDaEspera[] = ['aguardando_assumir', 'titular_retirou_consentimento', 'marcado_como_spam', 'sem_desfecho'];
  if (!e.reason || !motivos.includes(e.reason)) return null;
  return e as Espera;
}

function tempo(horas: number): string {
  if (horas < 48) return `${horas} h`;
  return `${Math.floor(horas / 24)} dias`;
}

function linha({ kind, protocol, reason, idleHours }: Espera): string {
  const oQue = kind === 'contact' ? 'Contato' : 'Pedido';
  switch (reason) {
    case 'titular_retirou_consentimento':
      return `- ${oQue} ${protocol}: o cliente retirou o consentimento de contato ha ${tempo(idleHours)}. Ninguem deve procurar essa pessoa; registre o retorno no pedido.`;
    case 'marcado_como_spam':
      return `- ${oQue} ${protocol}: marcado como spam ha ${tempo(idleHours)} sem nunca ter sido respondido. Confirme se era lixo mesmo ou devolva para a fila.`;
    case 'sem_desfecho':
      return `- ${oQue} ${protocol}: a proposta foi publicada ha ${tempo(idleHours)} e o pedido segue aberto. Feche como ganho ou perdido, com o motivo da perda.`;
    default:
      return `- ${oQue} ${protocol}: esperando alguem assumir ha ${tempo(idleHours)}. O prazo e de 24 horas.`;
  }
}

/** Quais pendencias o aviso cobriu. O mesmo aviso nao se repete: cada pendencia tem um id. */
function chaveDoAviso(esperas: Espera[]): string {
  return createHash('sha256')
    .update(esperas.map((e) => `${e.kind}:${e.id}:${e.reason}`).sort().join())
    .digest('hex');
}

/** Nunca lanca: roda junto dos outros lembretes do cron e nao pode derrubá-los. */
export async function avisarEsperasDoComercial(agora = new Date()): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.SITE_EMAIL_FROM?.trim();
  if (process.env.VERCEL_ENV !== 'production') return;
  if (!apiKey || !from) return;
  let esperas: Espera[] = [];
  try {
    const cru = await callSiteRpc<'site_commercial_watch', unknown>('site_commercial_watch', { p_hours: 24, p_limit: 40 }, AbortSignal.timeout(LER_TIMEOUT_MS));
    esperas = (Array.isArray(cru) ? cru : []).map(lerEspera).filter((e): e is Espera => e !== null);
    if (!esperas.length) return;
    const origem = process.env.SITE_PUBLIC_ORIGIN?.trim().replace(/\/+$/, '');
    const resposta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(ENVIAR_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        // Mesmas pendencias = mesmo aviso, se o registro no banco falhar depois.
        'Idempotency-Key': `comercial-esperando-${chaveDoAviso(esperas)}`,
      },
      body: JSON.stringify({
        from,
        to: [internalEmail('COMMERCIAL_TEAM_ALERT_EMAIL')],
        subject: esperas.length === 1
          ? `O comercial precisa decidir: ${esperas[0]!.protocol}`
          : `${esperas.length} pedidos do site esperando uma decisao do comercial`,
        text: [
          'Esperando uma decisao do comercial no site:', '', ...esperas.map(linha), '',
          'O contato e o briefing estao no e-mail de cada pedido, pelo protocolo.',
          ...(origem ? [`Fila de orcamentos: ${origem}/admin/orcamentos`] : []),
        ].join('\n'),
      }),
    });
    // 409: este mesmo aviso ja saiu e so faltou registrar.
    if (!resposta.ok && resposta.status !== 409) throw new Error(`commercial_watch_email_${resposta.status}`);
    await registrarVisto(esperas);
    logServerInfo('commercial_watch_reminded', { count: esperas.length });
  } catch (error) {
    logServerWarning('commercial_watch_reminder_failed', { errorClass: errorClass(error), agora: agora.toISOString() });
  }
}

async function registrarVisto(esperas: Espera[]): Promise<void> {
  const ids = esperas.filter((e) => e.kind === 'quote').map((e) => e.id);
  if (!ids.length) return;
  try {
    await callSiteRpc('mark_site_commercial_watch_seen', { p_ids: ids }, AbortSignal.timeout(MARCAR_TIMEOUT_MS));
  } catch (error) {
    // Fica sem registro: a proxima rodada avisa de novo. Melhor repetir do que perder.
    logServerWarning('commercial_watch_mark_failed', { errorClass: errorClass(error), count: ids.length });
  }
}