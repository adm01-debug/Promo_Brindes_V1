import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * Z-290: o QR do kit carrega a selecao do presente, nao o token da selecao de
 * quem comprou.
 *
 * O token da selecao (`shared_selections.token`) da acesso as referencias, ao
 * branding e ao logo de quem montou o kit. O recebedor da caixa so precisa do
 * nome da campanha, de uma frase e das pecas do kit, entao o QR leva um
 * envelope AES-256-GCM com exatamente esse conteudo: sem o segredo do servidor
 * (`PRESENT_TOKEN_SECRET`) o envelope nao revela nada, e o que nao entrou nele
 * (motivos, verba, restante da selecao) nunca chega ao navegador. Se a chave
 * nao existir, o recurso fica desligado: sem fallback adivinhado, porque aqui
 * o envelope e cifrado e nao so assinado (Z17 da etapa).
 */

const ENVELOPE_VERSION = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const MAX_TOKEN_LENGTH = 2400;

export const PRESENT_TOKEN_MAX_NAME = 60;
export const PRESENT_TOKEN_MAX_MESSAGE = 140;
export const PRESENT_TOKEN_MAX_ITEMS = 12;
/** O presente e uma lembranca de campanha: um ano cobre o ciclo do brinde. */
export const PRESENT_TOKEN_TTL_SECONDS = 365 * 24 * 60 * 60;

export interface PresentTokenItem {
  /** Nome publico do produto, como a pessoa ve na caixa. */
  n: string;
  /** Caminho da imagem no proprio site (`/images/...`), nunca URL externa. */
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

export function presentTokenSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  const secret = env.PRESENT_TOKEN_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

function keyOf(secret: string): Buffer {
  return createHash('sha256').update(`promo-present-v1:${secret}`).digest();
}

function text(value: unknown, limit: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/https?:\/\/\S+/gi, ' ').replace(/[\u200b\u200e\u200f\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

// Host p?blico das fotos do cat?logo. URL de fora do site s? entra nesta lista
// fechada: o envelope ? montado no navegador, ent?o n?o basta confiar no cliente.
const PRESENT_IMAGE_HOSTS = ['promo-brindes-images.adm01.workers.dev'];

function safeImagePath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const path = value.trim();
  if (path.length > 300) return undefined;
  if (/^\/(?!\/)[\w\-./%]{1,180}$/.test(path) && !path.includes('..')) return path;
  try {
    const url = new URL(path);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && PRESENT_IMAGE_HOSTS.includes(host) ? url.toString() : undefined;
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

function base64UrlEncode(bytes: Buffer): string {
  return bytes.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) return null;
  return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

/** AAD amarra o envelope a versao: envelope de outra versao nao abre. */
function additionalData(): Buffer {
  return Buffer.from(`promo-present:${ENVELOPE_VERSION}`, 'utf8');
}

export function encryptPresentPayload(input: unknown, secret: string | null, now = Date.now()): string | null {
  const payload = sanitizePresentPayload({ ...(input as Record<string, unknown> | null), t: Math.floor(now / 1000) });
  if (!payload || !secret) return null;
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', keyOf(secret), iv);
  cipher.setAAD(additionalData());
  const sealed = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return `${ENVELOPE_VERSION}.${base64UrlEncode(iv)}.${base64UrlEncode(Buffer.concat([sealed, cipher.getAuthTag()]))}`;
}

export interface ReadPresentTokenOptions {
  secret: string | null;
  now?: number;
  ttlSeconds?: number;
}

export function decryptPresentToken(token: string | null | undefined, options: ReadPresentTokenOptions): PresentTokenPayload | null {
  const { secret, now = Date.now(), ttlSeconds = PRESENT_TOKEN_TTL_SECONDS } = options;
  if (!token || !secret || token.length > MAX_TOKEN_LENGTH) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== ENVELOPE_VERSION) return null;
  const iv = base64UrlDecode(parts[1] ?? '');
  const sealed = base64UrlDecode(parts[2] ?? '');
  if (!iv || iv.length !== IV_BYTES || !sealed || sealed.length <= TAG_BYTES) return null;
  let plain: string;
  try {
    const decipher = createDecipheriv('aes-256-gcm', keyOf(secret), iv);
    decipher.setAAD(additionalData());
    decipher.setAuthTag(sealed.subarray(sealed.length - TAG_BYTES));
    plain = Buffer.concat([decipher.update(sealed.subarray(0, sealed.length - TAG_BYTES)), decipher.final()]).toString('utf8');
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