/**
 * Z-290: o QR do kit carrega a selecao do presente, nao o token da selecao de
 * quem comprou.
 *
 * O token da selecao (`shared_selections.token`) da acesso as referencias, ao
 * branding e ao logo de quem montou o kit. O recebedor da caixa so precisa do
 * nome da campanha, de uma frase e das pecas, entao o QR leva um envelope
 * AES-256-GCM com exatamente esse conteudo: sem o segredo do servidor
 * (`PRESENT_TOKEN_SECRET`) o envelope nao revela nada, e o que nao entrou nele
 * (motivos, verba, restante da selecao) nunca chega ao navegador.
 *
 * Aqui nao ha `node:crypto`: como em `campaignToken.ts`, a cifra usa Web Crypto
 * porque `shared/` tambem e compilado para o navegador e a funcao de `api/`
 * pode rodar em Edge. Se a chave nao existir, o recurso fica desligado: sem
 * fallback adivinhado, porque o envelope e cifrado e nao so assinado (Z17).
 */

const ENVELOPE_VERSION = 'v1';
const IV_BYTES = 12;
const TAG_BITS = 128;
const MAX_TOKEN_LENGTH = 2400;
const KEY_LABEL = 'promo-present-v1:';

export const PRESENT_TOKEN_MAX_NAME = 60;
export const PRESENT_TOKEN_MAX_MESSAGE = 140;
export const PRESENT_TOKEN_MAX_ITEMS = 12;
/** O presente e uma lembranca de campanha: um ano cobre o ciclo do brinde. */
export const PRESENT_TOKEN_TTL_SECONDS = 365 * 24 * 60 * 60;
/** Segredo curto nao protege nada: abaixo disso o recurso continua desligado. */
export const PRESENT_TOKEN_SECRET_MIN_LENGTH = 32;

export interface PresentTokenItem {
  /** Nome publico do produto, como a pessoa ve na caixa. */
  n: string;
  /** Foto do catalogo: caminho do site ou host publico de imagens. */
  i?: string;
  /** Unidades por kit, quando a composicao define mais de uma. */
  q?: number;
}

export interface PresentTokenPayload {
  /** Nome da campanha (quem mandou o kit). */
  c: string;
  /** Mensagem de quem mandou. */
  m?: string;
  /** Pecas do kit, na ordem em que aparecem na tela. */
  i: PresentTokenItem[];
  /** Emissao em segundos desde a epoca. */
  t: number;
}

/** Host publico das fotos do catalogo; URL de fora do site nao entra. */
const PRESENT_IMAGE_HOSTS = ['promo-brindes-images.adm01.workers.dev'];

function subtle(): SubtleCrypto {
  const webcrypto = (globalThis as unknown as { crypto?: Crypto }).crypto;
  if (!webcrypto?.subtle) throw new Error('Web Crypto indisponivel neste runtime.');
  return webcrypto.subtle;
}

function text(value: unknown, limit: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[\u200b\u200e\u200f\u2060\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
}

function safeImagePath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const path = value.trim();
  if (path.length > 300) return undefined;
  if (/^\/(?!\/)[\w\-./%]{1,180}$/.test(path) && !path.includes('..')) return path;
  try {
    const url = new URL(path);
    return url.protocol === 'https:' && PRESENT_IMAGE_HOSTS.includes(url.hostname.toLowerCase())
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeItem(input: unknown): PresentTokenItem | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const name = text(raw.n, 80);
  if (!name) return null;
  const image = safeImagePath(raw.i);
  const units = typeof raw.q === 'number' && Number.isFinite(raw.q) ? Math.round(raw.q) : 0;
  return {
    n: name,
    ...(image ? { i: image } : {}),
    ...(units > 1 && units <= 1000 ? { q: units } : {}),
  };
}

export function sanitizePresentPayload(input: unknown): PresentTokenPayload | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const campaign = text(raw.c, PRESENT_TOKEN_MAX_NAME);
  if (!campaign) return null;
  const message = text(raw.m, PRESENT_TOKEN_MAX_MESSAGE);
  const items = Array.isArray(raw.i)
    ? raw.i.map(sanitizeItem).filter((item): item is PresentTokenItem => item !== null).slice(0, PRESENT_TOKEN_MAX_ITEMS)
    : [];
  if (!items.length) return null;
  const issuedAt = typeof raw.t === 'number' && Number.isFinite(raw.t) ? Math.floor(raw.t) : Math.floor(Date.now() / 1000);
  return {
    c: campaign,
    ...(message ? { m: message } : {}),
    i: items,
    t: issuedAt,
  };
}

/** Valida o segredo configurado: curto demais conta como ausente. */
export function normalizePresentTokenSecret(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const secret = value.trim();
  return secret.length >= PRESENT_TOKEN_SECRET_MIN_LENGTH ? secret : null;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) return null;
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  try {
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}

/** Web Crypto exige ArrayBuffer puro; o TS 5.7 estreita `Uint8Array` de forma incompativel.
 *  `BufferSource` so existe com a lib DOM, que `api/tsconfig.json` nao carrega (roda em Node). */
function bufferSource(bytes: Uint8Array): ArrayBuffer {
  const copia = new Uint8Array(bytes.byteLength);
  copia.set(bytes);
  return copia.buffer;
}

/** AAD amarra o envelope a versao: envelope de outra versao nao abre. */
function additionalData(): Uint8Array {
  return new TextEncoder().encode(`promo-present:${ENVELOPE_VERSION}`);
}

/** Chave de 256 bits derivada do segredo do servidor (nunca o segredo cru). */
async function keyOf(secret: string): Promise<CryptoKey> {
  const digest = await subtle().digest('SHA-256', new TextEncoder().encode(`${KEY_LABEL}${secret}`));
  return subtle().importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptPresentPayload(input: unknown, secret: string | null, now = Date.now()): Promise<string | null> {
  if (!normalizePresentTokenSecret(secret)) return null;
  const payload = sanitizePresentPayload({ ...(input as Record<string, unknown> | null), t: Math.floor(now / 1000) });
  if (!payload) return null;
  const iv = new Uint8Array(IV_BYTES);
  (globalThis as unknown as { crypto: Crypto }).crypto.getRandomValues(iv);
  const sealed = await subtle().encrypt(
    { name: 'AES-GCM', iv: bufferSource(iv), additionalData: bufferSource(additionalData()), tagLength: TAG_BITS },
    await keyOf(secret as string),
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  return `${ENVELOPE_VERSION}.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(sealed))}`;
}

export interface ReadPresentTokenOptions {
  secret: string | null;
  now?: number;
  ttlSeconds?: number;
}

export async function decryptPresentToken(
  token: string | null | undefined,
  options: ReadPresentTokenOptions,
): Promise<PresentTokenPayload | null> {
  const { secret, now = Date.now(), ttlSeconds = PRESENT_TOKEN_TTL_SECONDS } = options;
  const normalized = normalizePresentTokenSecret(secret);
  if (!token || !normalized || token.length > MAX_TOKEN_LENGTH) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== ENVELOPE_VERSION) return null;
  const iv = base64UrlDecode(parts[1] ?? '');
  const sealed = base64UrlDecode(parts[2] ?? '');
  if (!iv || iv.length !== IV_BYTES || !sealed || sealed.length <= TAG_BITS / 8) return null;
  let plain: string;
  try {
    plain = new TextDecoder().decode(await subtle().decrypt(
      { name: 'AES-GCM', iv: bufferSource(iv), additionalData: bufferSource(additionalData()), tagLength: TAG_BITS },
      await keyOf(normalized),
      bufferSource(sealed),
    ));
  } catch {
    // Chave trocada ou token adulterado: os dois casos sao "link invalido".
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(plain);
  } catch {
    return null;
  }
  const payload = sanitizePresentPayload(parsed);
  if (!payload) return null;
  const age = Math.floor(now / 1000) - payload.t;
  if (age > ttlSeconds || age < -300) return null;
  return payload;
}
