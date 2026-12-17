import { LEGACY_PRODUCT_RESOURCE, PUBLIC_PRODUCT_RESOURCE, resolveCatalogApiKey, resolveCatalogBaseUrl, resolveCatalogResource } from '../../shared/catalogAccess';
import { anyAbortSignal } from './browserCompat';

// O catalogo vive no projeto canonico. Ler `VITE_SITE_SUPABASE_URL` mandava a
// consulta para o projeto isolado do site, que nao tem as views do catalogo:
// a listagem e a ficha voltavam 401 e o visitante via catalogo vazio.
const API_URL = `${resolveCatalogBaseUrl(import.meta.env.VITE_SUPABASE_URL)}/rest/v1`;
const API_KEY = resolveCatalogApiKey(import.meta.env as Record<string, string | undefined>);
export let activeProductResource = resolveCatalogResource(import.meta.env.VITE_PRODUCT_CATALOG_RESOURCE);
export const setActiveProductResource = (value: typeof PUBLIC_PRODUCT_RESOURCE | typeof LEGACY_PRODUCT_RESOURCE) => { activeProductResource = value; };
export const isPublicProductResource = () => activeProductResource === PUBLIC_PRODUCT_RESOURCE;

export function parseContentRange(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const total = Number(value.split('/')[1]);
  return Number.isFinite(total) ? total : fallback;
}

const RETRYABLE_HTTP_STATUS = new Set([429, 500, 502, 503, 504]);
export const CATALOG_REQUEST_TIMEOUT_MS = 12_000;

function waitForRetry(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      globalThis.clearTimeout(timeout);
      reject(signal?.reason ?? new DOMException('Consulta interrompida.', 'AbortError'));
    };
    const timeout = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, 180);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function fetchRestResponse(url: string, signal?: AbortSignal): Promise<Response> {
  // E-115: a contagem exata é a parte mais cara da consulta e só a listagem
  // paginada (a única que envia offset) usa o total. Ficha, busca por IDs,
  // categorias e prévias de foto saem sem o cabeçalho.
  const withTotal = new URL(url).searchParams.has('offset');
  // E-115 — só a listagem paginada pede o `Prefer: count=exact`; o resto sai sem.
  const headers: Record<string, string> = {
    apikey: API_KEY,
    Authorization: `Bearer ${API_KEY}`,
    Accept: 'application/json',
  };
  if (withTotal) headers.Prefer = 'count=exact';
  const options: RequestInit = { signal, headers };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, options);
      if (response.ok || !RETRYABLE_HTTP_STATUS.has(response.status) || attempt === 1) return response;
      void response.body?.cancel();
    } catch (error) {
      if (signal?.aborted || attempt === 1) throw error;
    }
    await waitForRetry(signal);
  }
  throw new Error('Não foi possível consultar o catálogo.');
}

export async function rest<T>(resource: string, params: URLSearchParams, signal?: AbortSignal): Promise<{ data: T; total: number }> {
  const controller = new AbortController();
  const requestSignal = signal ? anyAbortSignal([signal, controller.signal]) : controller.signal;
  const timeout = globalThis.setTimeout(() => controller.abort(new DOMException('Catálogo demorou além do esperado.', 'TimeoutError')), CATALOG_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchRestResponse(`${API_URL}/${resource}?${params.toString()}`, requestSignal);
    if (!response.ok) {
      const detail = await response.json().catch(() => null) as { message?: string } | null;
      if (controller.signal.aborted && !signal?.aborted) throw new Error('O catálogo demorou além do esperado. Tente novamente.');
      // E-185: a mensagem do banco (nome de coluna, sintaxe) não chega à tela; fica só na causa.
      const error = new Error(`Não foi possível carregar o catálogo (${response.status}).`, { cause: detail });
      const rangeTotal = Number(response.headers.get('content-range')?.split('/')[1]);
      Object.assign(error, { status: response.status, total: Number.isFinite(rangeTotal) ? rangeTotal : undefined });
      throw error;
    }
    const data = await response.json() as T;
    return { data, total: parseContentRange(response.headers.get('content-range'), Array.isArray(data) ? data.length : 0) };
  } catch (error) {
    if (controller.signal.aborted && !signal?.aborted) throw new Error('O catálogo demorou além do esperado. Tente novamente.', { cause: error });
    throw error;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

export async function productRest<T>(params: URLSearchParams, signal?: AbortSignal): Promise<{ data: T; total: number }> {
  try {
    return await rest<T>(activeProductResource, params, signal);
  } catch (error) {
    // Compatibilidade temporária: a nova view é preferida automaticamente assim que a
    // migração for aprovada. Até lá, só um 404 permite recuar para o contrato legado.
    if (
      activeProductResource !== LEGACY_PRODUCT_RESOURCE &&
      error instanceof Error &&
      (error as Error & { status?: number }).status === 404
    ) {
      activeProductResource = LEGACY_PRODUCT_RESOURCE;
      return rest<T>(activeProductResource, params, signal);
    }
    throw error;
  }
}
