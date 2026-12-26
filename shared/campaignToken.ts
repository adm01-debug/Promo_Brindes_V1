/**
 * Z-093: o resultado da campanha viaja num token assinado, sem banco.
 *
 * Quem assina e o servidor (`api/campaign-token.ts`); o navegador so envia o
 * JSON e recebe o token. Saem do mesmo par: `signCampaignToken` e
 * `verifyCampaignToken` usam a mesma Web Crypto nos dois lados (Node 20 e
 * navegador), sem `node:crypto`, porque `api/site-page.ts` roda em Edge.
 *
 * O conteudo e so o que a pessoa viu na tela: nome editado da campanha, os
 * rotulos ja resolvidos, a frase do estilo e ate tres SKUs. Nada pessoal —
 * nome, e-mail ou telefone nunca entram aqui.
 */

/** Z-218: briefing curto no link; mesmos codigos que o navegador ja usa. */
export interface CampaignTokenBriefing {
  /** Nome da ação (ate 100 caracteres). */
  a?: string;
  br?: string;
  bs?: string;
  d?: string;
  df?: string;
  rc?: string;
  ba?: string;
}

export interface CampaignTokenPayload {
  /** Nome da campanha (C04, cortado em 40 pelo cliente). */
  n: string;
  /** Rotulos ja legiveis: momento, publico, escala, clima. */
  r?: string[];
  /** Frase do estilo calculada no navegador (Z-115/Z-090). */
  s?: string;
  /** Ate tres SKUs do catalogo publico. */
  k?: string[];
  /** Z-098: prazo combinado da campanha (AAAA-MM-DD), quando o briefing tem data. */
  d?: string;
  /** Z-098: motivo curto de cada SKU de `k`, na mesma ordem (Z-073). */
  e?: string[];
  /** Z-243: nome da marca da conta que assina a campanha (kit de marca). */
  m?: string;
  /** Z-243: cor de destaque `#rrggbb` da marca; sem ela, o cartao usa o padrao. */
  c?: string;
  /**
   * Z-218: briefing do pedido de orcamento (verba, prazo, evento, canal) para
   * quem abriu o link responder com o mesmo contexto. Codigos curtos, nada pessoal.
   */
  b?: CampaignTokenBriefing;
  /**
   * Z-218: codigo da selecao, para o link publicado apontar para a aprovacao
   * dela (`/aprovacao/<p>?c=<token>`). E o mesmo token que ja viaja no link.
   */
  p?: string;
  /** Emissao em segundos desde a epoca. */
  t: number;
}

/** Z-243: a marca viaja so como rotulo e cor — o logo nunca entra no link. */
export const CAMPAIGN_TOKEN_MAX_BRAND = 40;

function hexColor(value: unknown): string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim().toLowerCase() : '';
}

export const CAMPAIGN_TOKEN_MAX_SKUS = 3;
export const CAMPAIGN_TOKEN_MAX_LABELS = 4;
export const CAMPAIGN_TOKEN_MAX_TEXT = 120;
/** Z-218: o briefing no link repete os limites de `src/lib/quoteBriefing.ts`. */
export const CAMPAIGN_TOKEN_MAX_ACTION = 100;
const BRIEFING_CODES = {
  budgetRange: ['ate-25', '26-50', '51-100', '101-200', 'acima-200', 'a-definir'],
  budgetScope: ['por-pessoa', 'total'],
  deadlineFlexibility: ['flexivel', 'data-fixa'],
  responseChannel: ['whatsapp', 'email', 'telefone', 'sem-preferencia'],
  brandAssetStatus: ['logo-pronto', 'identidade-em-criacao', 'preciso-de-ajuda'],
} as const;
/** Z-207: a ideia da campanha em uma frase acompanha a capa com ate 140 caracteres. */
export const CAMPAIGN_TOKEN_MAX_IDEA = 140;
/** O motivo cabe numa linha da capa: acima disso nao e etiqueta, e texto. */
export const CAMPAIGN_TOKEN_MAX_MOTIVE = 60;
/** O link vale 30 dias: uma campanha planejada em um mes ainda abre no outro. */
export const CAMPAIGN_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
export const CAMPAIGN_TOKEN_MAX_LENGTH = 2000;

function subtle(): SubtleCrypto {
  // `globalThis.crypto` cobre Edge e Node 20 sem importar `node:crypto`.
  const webcrypto = (globalThis as unknown as { crypto?: Crypto }).crypto;
  if (!webcrypto?.subtle) throw new Error('Web Crypto indisponivel neste runtime.');
  return webcrypto.subtle;
}

async function hmac(secret: string, data: string): Promise<Uint8Array> {
  const material = new TextEncoder().encode(secret);
  const key = await subtle().importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await subtle().sign('HMAC', key, new TextEncoder().encode(data));
  return new Uint8Array(signature);
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function compare(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= (a[index] ?? 0) ^ (b[index] ?? 0);
  return diff === 0;
}

/** Corta texto do cartao: sem URL, sem quebra de linha e no limite do cartao. */
// Z-092: a capa social e o <title> saem do mesmo texto. Emoji vira espaco
// porque o card publicado nao tem a fonte colorida e mostraria quadrado, e a
// sigla de termos fora de uso (ver `BLOCKED_TERMS`) nao vira vitrine.
// ZWJ e seletor de variacao ficam fora da classe (lint de caractere combinado):
// depois de trocar as figuras por espaco, eles nao tem mais o que unir.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]|[\u{FE0F}\u{200D}]/gu;
const BLOCKED_TERMS = [
  'gratis', 'gratuito', 'promocao imperdivel', 'ultima chance',
  'melhor do mercado', 'numero 1 do brasil', 'o melhor do brasil',
];

export function campaignTokenText(value: unknown, limit = CAMPAIGN_TOKEN_MAX_TEXT): string {
  if (typeof value !== 'string') return '';
  const limpo = value
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(EMOJI, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Compara sem acento: "grátis" e "gratis" sao a mesma promessa.
  const semAcento = limpo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const proibido = BLOCKED_TERMS.some((termo) => semAcento.includes(termo));
  return (proibido ? '' : limpo).slice(0, limit);
}

/** Z-218: aceita so o codigo conhecido; qualquer outra coisa e descartada. */
function briefingCode(value: unknown, allowed: readonly string[]): string {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value.trim()) ? value.trim() : '';
}

function sanitizeBriefing(value: unknown): CampaignTokenBriefing | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const action = campaignTokenText(raw.a, CAMPAIGN_TOKEN_MAX_ACTION);
  const eventDate = typeof raw.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.d.trim()) ? raw.d.trim() : '';
  const briefing: CampaignTokenBriefing = {
    ...(action ? { a: action } : {}),
    ...(briefingCode(raw.br, BRIEFING_CODES.budgetRange) ? { br: briefingCode(raw.br, BRIEFING_CODES.budgetRange) } : {}),
    ...(briefingCode(raw.bs, BRIEFING_CODES.budgetScope) ? { bs: briefingCode(raw.bs, BRIEFING_CODES.budgetScope) } : {}),
    ...(eventDate ? { d: eventDate } : {}),
    ...(briefingCode(raw.df, BRIEFING_CODES.deadlineFlexibility) ? { df: briefingCode(raw.df, BRIEFING_CODES.deadlineFlexibility) } : {}),
    ...(briefingCode(raw.rc, BRIEFING_CODES.responseChannel) ? { rc: briefingCode(raw.rc, BRIEFING_CODES.responseChannel) } : {}),
    ...(briefingCode(raw.ba, BRIEFING_CODES.brandAssetStatus) ? { ba: briefingCode(raw.ba, BRIEFING_CODES.brandAssetStatus) } : {}),
  };
  return Object.keys(briefing).length ? briefing : null;
}

function sanitizePayload(input: unknown): CampaignTokenPayload | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const name = campaignTokenText(raw.n, 40);
  if (!name) return null;
  const labels = Array.isArray(raw.r)
    ? raw.r.map((label) => campaignTokenText(label, 40)).filter(Boolean).slice(0, CAMPAIGN_TOKEN_MAX_LABELS)
    : [];
  const style = campaignTokenText(raw.s, CAMPAIGN_TOKEN_MAX_IDEA);
  const skus = Array.isArray(raw.k)
    ? raw.k
      .filter((sku): sku is string => typeof sku === 'string')
      .map((sku) => sku.trim().toUpperCase())
      // Filtra antes de cortar (e antes do `trim`/`toUpperCase`, que vem na
      // cadeia acima): um valor invalido nao pode gastar uma das tres vagas.
      // Precisa de duas letras: o catalogo nao tem SKU de uma letra so.
      .filter((sku) => /^(?=.*[A-Z])[A-Z0-9-]{2,20}$/.test(sku))
      .slice(0, CAMPAIGN_TOKEN_MAX_SKUS)
    : [];
  // Z-098: os motivos acompanham os SKUs aceitos, entao a capa mostra "SKU: motivo"
  // na mesma ordem em que os produtos aparecem no link.
  const motives = skus.length && Array.isArray(raw.e)
    ? raw.e
      .slice(0, skus.length)
      .map((motive) => campaignTokenText(motive, CAMPAIGN_TOKEN_MAX_MOTIVE))
    : [];
  const deadline = typeof raw.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.d.trim())
    ? raw.d.trim()
    : '';
  const brand = campaignTokenText(raw.m, CAMPAIGN_TOKEN_MAX_BRAND);
  const brandColor = hexColor(raw.c);
  const briefing = sanitizeBriefing(raw.b);
  const approval = typeof raw.p === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw.p.trim())
    ? raw.p.trim().toLowerCase()
    : '';
  const issuedAt = typeof raw.t === 'number' && Number.isFinite(raw.t)
    ? Math.floor(raw.t)
    : Math.floor(Date.now() / 1000);
  return {
    n: name,
    ...(labels.length ? { r: labels } : {}),
    ...(style ? { s: style } : {}),
    ...(skus.length ? { k: skus } : {}),
    ...(deadline ? { d: deadline } : {}),
    ...(motives.some(Boolean) ? { e: motives } : {}),
    ...(brand ? { m: brand } : {}),
    ...(brandColor ? { c: brandColor } : {}),
    ...(briefing ? { b: briefing } : {}),
    ...(approval ? { p: approval } : {}),
    t: issuedAt,
  };
}

function bodyOf(payload: unknown): string {
  return base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
}

/** Assina um payload ja normalizado pelo contrato de quem o criou (Z-207). */
export async function signTokenPayload(payload: unknown, secret: string): Promise<string | null> {
  if (!payload || typeof payload !== 'object' || !secret) return null;
  const body = bodyOf(payload);
  return `${body}.${base64UrlEncode(await hmac(secret, body))}`;
}

export async function signCampaignToken(input: unknown, secret: string): Promise<string | null> {
  const payload = sanitizePayload(input);
  if (!payload || !secret) return null;
  return signTokenPayload(payload, secret);
}

export interface VerifyCampaignTokenOptions {
  secret: string;
  now?: number;
  ttlSeconds?: number;
}

/** Recalcula a assinatura em cima do corpo recebido, e nao do reserializado. */
async function readBody(
  token: string,
  secret: string,
): Promise<{ body: string; payload: CampaignTokenPayload } | null> {
  if (token.length > CAMPAIGN_TOKEN_MAX_LENGTH) return null;
  const parts = token.split('.');
  const body = parts[0];
  const signature = parts[1];
  if (!body || !signature || parts.length !== 2) return null;
  let received: Uint8Array;
  let expected: Uint8Array;
  try {
    received = base64UrlDecode(signature);
    expected = await hmac(secret, body);
  } catch {
    return null;
  }
  if (!compare(expected, received)) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(base64UrlDecode(body)));
  } catch {
    return null;
  }
  const payload = sanitizePayload(parsed);
  return payload ? { body, payload } : null;
}

export async function verifyCampaignToken(
  token: string | null | undefined,
  options: VerifyCampaignTokenOptions,
): Promise<CampaignTokenPayload | null> {
  const { secret, now = Date.now(), ttlSeconds = CAMPAIGN_TOKEN_TTL_SECONDS } = options;
  if (!token || !secret) return null;
  const read = await readBody(token, secret);
  if (!read) return null;
  const age = Math.floor(now / 1000) - read.payload.t;
  // Assinatura valida mas velha: o link de 30 dias expirou (A12).
  if (age > ttlSeconds || age < -300) return null;
  return read.payload;
}

/**
 * Le o conteudo do token no navegador, sem verificar assinatura.
 *
 * A verificacao e do servidor (`verifyCampaignToken`); o cliente so desenha o
 * que veio na URL. Serve para `/campanha/:token` mostrar o resultado na hora,
 * sem round-trip, e devolve `null` para qualquer token fora do formato.
 */
export function decodeCampaignToken(token: string | null | undefined): CampaignTokenPayload | null {
  if (!token || token.length > CAMPAIGN_TOKEN_MAX_LENGTH) return null;
  const body = token.split('.')[0];
  if (!body) return null;
  try {
    return sanitizePayload(JSON.parse(new TextDecoder().decode(base64UrlDecode(body))));
  } catch {
    return null;
  }
}
