/**
 * Z-217: grava e le as reacoes de quem abriu o link de aprovacao (Z-216).
 *
 * O link e publico e nao pede conta: a escrita e identificada pelo proprio
 * token, e o servidor aceita 20 envios por token por hora. Falha aqui nunca
 * trava a decisao da pessoa — o botao do WhatsApp continua funcionando —, por
 * isso todos os retornos sao neutros em vez de excecao.
 */

export type ApprovalResponseAction = 'aprovo' | 'quero-mudar' | 'aprovo-com-ressalva';

export interface ApprovalResponse {
  acao: ApprovalResponseAction;
  nome: string | null;
  em: string;
}

const ACTIONS: readonly ApprovalResponseAction[] = ['aprovo', 'quero-mudar', 'aprovo-com-ressalva'];
const TIMEOUT_MS = 8_000;

function isAction(value: unknown): value is ApprovalResponseAction {
  return typeof value === 'string' && (ACTIONS as readonly string[]).includes(value);
}

/** Rótulo curto para a lista de quem respondeu; `null` quando a acao e desconhecida. */
export function approvalResponseLabel(action: unknown): string | null {
  if (action === 'aprovo') return 'Aprovou';
  if (action === 'quero-mudar') return 'Pediu ajuste';
  if (action === 'aprovo-com-ressalva') return 'Aprovou com ressalva';
  return null;
}

function normalizeResponses(value: unknown): ApprovalResponse[] {
  if (!Array.isArray(value)) return [];
  const responses: ApprovalResponse[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as { acao?: unknown; nome?: unknown; em?: unknown };
    if (!isAction(entry.acao)) continue;
    const em = typeof entry.em === 'string' && !Number.isNaN(Date.parse(entry.em)) ? entry.em : '';
    // Nome so passa como o banco devolveu: 1 a 60 caracteres.
    const nome = typeof entry.nome === 'string' && entry.nome.trim() && entry.nome.length <= 60 ? entry.nome : null;
    responses.push({ acao: entry.acao, nome, em });
  }
  return responses.slice(0, 50);
}

async function call(payload: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return await response.json().catch(() => null);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/** `true` quando o servidor confirmou o registro; `false` em qualquer outra situacao. */
export async function recordApprovalResponse(
  token: string,
  acao: ApprovalResponseAction,
  nome?: string | null,
): Promise<boolean> {
  const payload = await call({ action: 'approval-response', token, acao, ...(nome?.trim() ? { nome: nome.trim().slice(0, 60) } : {}) });
  return Boolean(payload && typeof payload === 'object' && (payload as { savedAt?: unknown }).savedAt);
}

export async function fetchApprovalResponses(token: string): Promise<ApprovalResponse[]> {
  const payload = await call({ action: 'approval-responses', token });
  if (!payload || typeof payload !== 'object') return [];
  return normalizeResponses((payload as { eventos?: unknown }).eventos);
}
