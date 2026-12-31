/**
 * Z-217: grava a reacao de quem abriu o link de aprovacao (Z-216). A leitura
 * mora em `approvalResponses.ts`, que o back-office tambem usa (Z-218).
 *
 * O link e publico e nao pede conta: a escrita e identificada pelo proprio
 * token, e o servidor aceita 20 envios por token por hora. Falha aqui nunca
 * trava a decisao da pessoa — o botao do WhatsApp continua funcionando —, por
 * isso o retorno e neutro em vez de excecao.
 */
import type { ApprovalResponseAction } from './approvalResponses';

const TIMEOUT_MS = 8_000;

/** `true` quando o servidor confirmou o registro; `false` em qualquer outra situacao. */
export async function recordApprovalResponse(
  token: string,
  acao: ApprovalResponseAction,
  nome?: string | null,
  recado?: string | null,
): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        action: 'approval-response', token, acao,
        ...(nome?.trim() ? { nome: nome.trim().slice(0, 60) } : {}),
        // Z-210: sem o recado, o "o que precisa mudar" existia so no WhatsApp.
        ...(recado?.trim() ? { recado: recado.trim().slice(0, 280) } : {}),
      }),
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const payload = await response.json().catch(() => null) as { savedAt?: unknown } | null;
    return Boolean(payload?.savedAt);
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
