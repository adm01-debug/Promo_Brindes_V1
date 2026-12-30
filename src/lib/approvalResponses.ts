/**
 * Z-218: a resposta de quem abriu o link de aprovacao (Z-217) chega a quem
 * atende. O link e publico e nao pede conta, entao a leitura e identificada
 * pelo proprio token — o mesmo que o servidor usa para gravar (`Z-216`).
 *
 * Mesma regra do Z-217: nada aqui trava a tela. Sem rede, o bloco do
 * back-office mostra "nao foi possivel ler agora" e o pedido continua normal.
 */

export type ApprovalResponseAction = 'aprovo' | 'quero-mudar' | 'aprovo-com-ressalva';

export interface ApprovalResponseEntry {
  acao: ApprovalResponseAction;
  nome: string | null;
  /** Z-210: o que a pessoa escreveu ao pedir ajuste; null quando nao escreveu. */
  recado?: string | null;
  em: string;
}

const ACTIONS: readonly ApprovalResponseAction[] = ['aprovo', 'quero-mudar', 'aprovo-com-ressalva'];
const TIMEOUT_MS = 8_000;

/** Rotulo curto de cada resposta; a tela do vendedor usa a mesma palavra da do aprovador. */
export function approvalResponseLabel(action: unknown): string | null {
  if (action === 'aprovo') return 'Aprovou';
  if (action === 'quero-mudar') return 'Pediu ajuste';
  if (action === 'aprovo-com-ressalva') return 'Aprovou com ressalva';
  return null;
}

function isAction(value: unknown): value is ApprovalResponseAction {
  return typeof value === 'string' && (ACTIONS as readonly string[]).includes(value);
}

/** So o que o banco devolveu e reconhecivel: acao conhecida e data valida. */
export function normalizeApprovalResponses(value: unknown): ApprovalResponseEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: ApprovalResponseEntry[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as { acao?: unknown; nome?: unknown; recado?: unknown; em?: unknown };
    if (!isAction(entry.acao)) continue;
    const em = typeof entry.em === 'string' && !Number.isNaN(Date.parse(entry.em)) ? entry.em : '';
    const nome = typeof entry.nome === 'string' && entry.nome.trim() && entry.nome.length <= 60 ? entry.nome.trim() : null;
    const recado = typeof entry.recado === 'string' && entry.recado.trim() && entry.recado.length <= 280 ? entry.recado.trim() : null;
    entries.push({ acao: entry.acao, nome, recado, em });
  }
  return entries.slice(0, 50);
}

export type ApprovalResponsesResult =
  | { status: 'ok'; entries: ApprovalResponseEntry[] }
  | { status: 'unavailable' };

export async function fetchApprovalResponses(token: string): Promise<ApprovalResponsesResult> {
  if (!token) return { status: 'unavailable' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action: 'approval-responses', token }),
      signal: controller.signal,
    });
    if (!response.ok) return { status: 'unavailable' };
    const payload = await response.json().catch(() => null) as { eventos?: unknown } | null;
    return { status: 'ok', entries: normalizeApprovalResponses(payload?.eventos) };
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timeout);
  }
}
