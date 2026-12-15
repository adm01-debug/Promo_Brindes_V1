/**
 * Z-290: o link do presente que vai impresso dentro do QR.
 *
 * O envelope e cifrado no servidor (`api/present-page.ts`) e o navegador so
 * recebe o que a pagina mostra: nome da campanha, mensagem e pecas do kit.
 * O token da selecao compartilhada, os motivos e a verba de quem comprou ficam
 * de fora do QR.
 */

export interface PresentLinkItem {
  /** Nome do produto como a pessoa ve na caixa. */
  n: string;
  /** Foto do catalogo: caminho do site ou host publico de imagens. */
  i?: string;
  /** Unidades por kit, quando a composicao tem mais de uma. */
  q?: number;
}

export interface PresentLink {
  c: string;
  m?: string;
  i: PresentLinkItem[];
  t: number;
}

const PRESENT_TOKEN_PATTERN = /^v1\.[A-Za-z0-9_-]{10,64}\.[A-Za-z0-9_-]{20,2600}$/;
const PRESENT_LINK_TIMEOUT_MS = 10_000;

export function presentPathFor(token: string): string {
  return `/presente/${token}`;
}

export async function createPresentLink(input: {
  campaign: string;
  message?: string;
  items: PresentLinkItem[];
}): Promise<{ token: string; path: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PRESENT_LINK_TIMEOUT_MS);
  try {
    const response = await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action: 'present', campaign: input.campaign, message: input.message || '', items: input.items }),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({})) as { token?: unknown; path?: unknown; message?: unknown };
    if (!response.ok) {
      throw new Error(typeof payload.message === 'string' ? payload.message : 'Não conseguimos gerar o QR agora.');
    }
    if (typeof payload.token !== 'string' || !PRESENT_TOKEN_PATTERN.test(payload.token)) {
      throw new Error('O serviço não confirmou um QR válido.');
    }
    return { token: payload.token, path: presentPathFor(payload.token) };
  } catch (error) {
    if (controller.signal.aborted) throw new Error('O QR demorou além do esperado. Tente de novo.', { cause: error });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/** Le o envelope pelo servidor: sem segredo no bundle, sem decifrar no navegador. */
export async function fetchPresentLink(token: string, signal?: AbortSignal): Promise<PresentLink | null> {
  if (!PRESENT_TOKEN_PATTERN.test(token)) return null;
  const response = await fetch(`/api/present-page?token=${encodeURIComponent(token)}&format=json`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('O presente não abriu agora.');
  const payload = await response.json().catch(() => ({})) as { present?: Partial<PresentLink> };
  const present = payload.present;
  if (!present || typeof present.c !== 'string' || !Array.isArray(present.i) || !present.i.length) return null;
  return {
    c: present.c,
    ...(typeof present.m === 'string' && present.m ? { m: present.m } : {}),
    i: present.i.filter((item): item is PresentLinkItem => Boolean(item) && typeof item.n === 'string'),
    t: typeof present.t === 'number' ? present.t : 0,
  };
}
