import { createHmac } from 'node:crypto';
import { callSiteRpc } from './siteDatabase.js';
import { errorClass, logServerInfo, logServerWarning } from './observability.js';

/**
 * Entrega a fila de avisos do site para os outros sistemas da Promo (hoje, `lead.captado`
 * para o Singu). É o papel da edge `eventos-despachante` do kit promo-tarefas 0.23.0,
 * escrito aqui porque o backend do site são as funções da Vercel, não edges do Supabase.
 *
 * Mesmo formato de assinatura do kit (`edge/_shared/promo-tarefas/assinatura.ts`): HMAC-SHA256
 * em hex sobre `${x-timestamp}.${corpo}`. Sem destino ativo no banco a fila vem vazia e nada sai.
 */
const RESERVE_TIMEOUT_MS = 2_500;
const SECRET_TIMEOUT_MS = 1_500;
const POST_TIMEOUT_MS = 4_000;
const FINALIZE_TIMEOUT_MS = 2_000;
/** Pior caso de uma rodada; conferido em tests/api/maxDuration.test.ts. */
export const EVENTOS_TIMEOUT_MS = RESERVE_TIMEOUT_MS + SECRET_TIMEOUT_MS + POST_TIMEOUT_MS + FINALIZE_TIMEOUT_MS;
const LOTE = 10;

export interface ResumoDosEventos { entregues: number; falhas: number }

interface Entrega {
  evento_id: string;
  destino: string;
  url: string;
  segredo_env: string;
  nome_chave: string;
  envelope: { tipo: string; versao?: number };
}

function lerEntrega(value: unknown): Entrega | null {
  if (!value || typeof value !== 'object') return null;
  const e = value as Partial<Entrega>;
  if (typeof e.evento_id !== 'string' || typeof e.destino !== 'string' || typeof e.url !== 'string'
    || typeof e.segredo_env !== 'string' || !e.envelope || typeof e.envelope.tipo !== 'string') return null;
  return { ...(e as Entrega), nome_chave: e.nome_chave || 'ativa' };
}

/** Texto puro (a primeira chave é a `ativa`) ou `{"ativa":"...","proxima":"..."}`, como no kit. */
export function chaveDoSegredo(valor: string | undefined | null, nome: string): string | undefined {
  const texto = (valor ?? '').trim();
  if (!texto) return undefined;
  if (!texto.startsWith('{')) return nome === 'ativa' ? texto.split(',')[0]?.trim() || undefined : undefined;
  try {
    const chave = (JSON.parse(texto) as Record<string, unknown>)[nome];
    return typeof chave === 'string' && chave.trim() ? chave.trim() : undefined;
  } catch {
    return undefined;
  }
}

/** Cabeçalhos assinados de um aviso. Exportado para o teste que compara com o kit. */
export function cabecalhosDoAviso(segredo: string, corpo: string, contrato: string, agoraMs = Date.now()): Record<string, string> {
  const timestamp = String(Math.floor(agoraMs / 1000));
  return {
    'content-type': 'application/json',
    'x-timestamp': timestamp,
    'x-webhook-signature': `sha256=${createHmac('sha256', segredo).update(`${timestamp}.${corpo}`).digest('hex')}`,
    'x-evento-contrato': contrato,
  };
}

/** Variável de ambiente primeiro; sem ela, o cofre do banco, para ligar um destino sem novo deploy. */
async function segredoDo(entrega: Entrega): Promise<string | undefined> {
  if (!/^PROMO_EVENTOS_[A-Z0-9_]+$/.test(entrega.segredo_env)) return undefined;
  const doAmbiente = chaveDoSegredo(process.env[entrega.segredo_env], entrega.nome_chave);
  if (doAmbiente) return doAmbiente;
  const doCofre = await callSiteRpc<'eventos_segredo_destino', string | null>(
    'eventos_segredo_destino', { p_nome: entrega.segredo_env }, AbortSignal.timeout(SECRET_TIMEOUT_MS),
  ).catch(() => null);
  return chaveDoSegredo(doCofre, entrega.nome_chave);
}

/** `null` = entregue; texto = motivo, que fica em `outbox_entregas.ultimo_erro`. */
async function entregar(entrega: Entrega): Promise<string | null> {
  if (!entrega.url.startsWith('https://')) return 'url_sem_https';
  const segredo = await segredoDo(entrega);
  if (!segredo) return `sem_segredo:${entrega.segredo_env}`;
  const corpo = JSON.stringify(entrega.envelope);
  try {
    const response = await fetch(entrega.url, {
      method: 'POST',
      headers: cabecalhosDoAviso(segredo, corpo, `${entrega.envelope.tipo}@${entrega.envelope.versao ?? 1}`),
      body: corpo,
      // O corpo leva dado de cliente: não segue para outro endereço.
      redirect: 'error',
      signal: AbortSignal.timeout(POST_TIMEOUT_MS),
    });
    if (response.ok) return null;
    const resposta = (await response.text().catch(() => '')).replace(/\s+/g, ' ').trim();
    return resposta ? `http_${response.status}:${resposta.slice(0, 900)}` : `http_${response.status}`;
  } catch (error) {
    return `rede:${errorClass(error)}`;
  }
}

/** Nunca lança: aviso entre sistemas não pode derrubar o alerta por e-mail que roda junto. */
export async function despacharEventos(): Promise<ResumoDosEventos> {
  const resumo: ResumoDosEventos = { entregues: 0, falhas: 0 };
  // Preview não avisa sistema de verdade (mesma trava de commercialAlertsEnabled).
  if (process.env.VERCEL_ENV === 'preview') return resumo;
  try {
    const lote = await callSiteRpc<'eventos_reservar_lote', unknown>(
      'eventos_reservar_lote', { p_limite: LOTE }, AbortSignal.timeout(RESERVE_TIMEOUT_MS),
    );
    const entregas = (Array.isArray(lote) ? lote : []).map(lerEntrega).filter((e): e is Entrega => e !== null);
    await Promise.all(entregas.map(async (entrega) => {
      const erro = await entregar(entrega);
      if (erro) resumo.falhas += 1;
      else resumo.entregues += 1;
      // Sem este registro a reserva vence em 5 minutos e o aviso volta para a fila; quem
      // recebe descarta o repetido pelo evento_id.
      await callSiteRpc('eventos_finalizar', {
        p_evento_id: entrega.evento_id, p_destino: entrega.destino, p_ok: !erro, ...(erro ? { p_erro: erro } : {}),
      }, AbortSignal.timeout(FINALIZE_TIMEOUT_MS)).catch((error: unknown) => {
        logServerWarning('site_event_finalize_failed', { eventId: entrega.evento_id, errorClass: errorClass(error) });
      });
    }));
    if (entregas.length) logServerInfo('site_events_dispatched', { ...resumo });
  } catch (error) {
    logServerWarning('site_events_dispatch_failed', { errorClass: errorClass(error) });
  }
  return resumo;
}
