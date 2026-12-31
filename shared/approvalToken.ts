/**
 * Z-206: a capa da página de aprovação, assinada no mesmo molde do token da
 * campanha (Z-093) e com o mesmo segredo. O token da seleção continua sendo o
 * que abre os itens — esta capa é complemento, como o `?c=` de
 * `withCoverToken`.
 *
 * Nome, ideia e autor são escritos por quem montou a campanha, então o
 * contrato é só texto curto: sem URL, sem quebra de linha, dentro dos limites.
 */
import {
  CAMPAIGN_TOKEN_TTL_SECONDS,
  campaignTokenText,
  signTokenPayload,
  verifyCampaignToken,
  type CampaignTokenPayload,
  type VerifyCampaignTokenOptions,
} from './campaignToken.js';

export const APPROVAL_TOKEN_NAME_LIMIT = 40;
export const APPROVAL_TOKEN_IDEA_LIMIT = 140;
export const APPROVAL_TOKEN_AUTHOR_LIMIT = 24;
export const APPROVAL_TOKEN_TTL_SECONDS = CAMPAIGN_TOKEN_TTL_SECONDS;

/**
 * O mesmo corpo do token da campanha (`n`, `r`, `s`, `k`, `d`, `e`, `t`) mais
 * `a` (autor) e `v` (versão). Campos extras são descartados na leitura, então o
 * verificador da campanha continua aceitando este token.
 */
export interface ApprovalTokenPayload extends CampaignTokenPayload {
  /** G23: primeiro nome de quem montou, opcional. */
  a?: string;
  /** S03: versão local da campanha, para separar dois links do mesmo kit. */
  v?: number;
}

/** Nome de quem montou: só a primeira palavra, sem ponto nem dígito. */
export function approvalAuthorName(value: unknown): string {
  const first = campaignTokenText(value, 60).split(/\s+/)[0] ?? '';
  return first.replace(/[^A-Za-zÀ-ÿ'-]/g, '').slice(0, APPROVAL_TOKEN_AUTHOR_LIMIT);
}

/** Normaliza o que chega de fora (URL ou token) para o contrato da capa. */
export function approvalTokenPayload(input: unknown): ApprovalTokenPayload | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const name = campaignTokenText(raw.n, APPROVAL_TOKEN_NAME_LIMIT);
  if (!name) return null;
  const idea = campaignTokenText(raw.s, APPROVAL_TOKEN_IDEA_LIMIT);
  const author = approvalAuthorName(raw.a);
  const version = typeof raw.v === 'number' && Number.isFinite(raw.v)
    ? Math.max(1, Math.min(999, Math.trunc(raw.v)))
    : 0;
  const issuedAt = typeof raw.t === 'number' && Number.isFinite(raw.t)
    ? Math.floor(raw.t)
    : Math.floor(Date.now() / 1000);
  const labels = Array.isArray(raw.r)
    ? raw.r.map((label) => campaignTokenText(label, 40)).filter(Boolean).slice(0, 4)
    : [];
  const skus = Array.isArray(raw.k)
    ? raw.k.filter((sku): sku is string => typeof sku === 'string').map((sku) => sku.trim().toUpperCase())
      .filter((sku) => /^(?=.*[A-Z])[A-Z0-9-]{2,20}$/.test(sku)).slice(0, 3)
    : [];
  const motives = skus.length && Array.isArray(raw.e)
    ? raw.e.slice(0, skus.length).map((motive) => campaignTokenText(motive, 60))
    : [];
  const deadline = typeof raw.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.d.trim()) ? raw.d.trim() : '';
  return {
    n: name,
    ...(labels.length ? { r: labels } : {}),
    ...(idea ? { s: idea } : {}),
    ...(skus.length ? { k: skus } : {}),
    ...(deadline ? { d: deadline } : {}),
    ...(motives.some(Boolean) ? { e: motives } : {}),
    ...(author ? { a: author } : {}),
    ...(version ? { v: version } : {}),
    t: issuedAt,
  };
}

/**
 * Lê a capa do link sem consultar o servidor: a página de aprovação desenha o
 * resumo na hora e o shell (`api/site-page`) valida a assinatura por conta dele.
 * Assinatura forjada não passa no servidor; aqui só se descarta o formato.
 */
export function decodeApprovalToken(token: string | null | undefined): ApprovalTokenPayload | null {
  const body = token?.split('.')[0];
  if (!body) return null;
  try {
    const binary = atob(body.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
    return approvalTokenPayload(JSON.parse(json));
  } catch {
    return null;
  }
}

/** A leitura do servidor: so devolve a capa com assinatura valida e no prazo. */
export async function verifyApprovalToken(
  token: string | null | undefined,
  options: VerifyCampaignTokenOptions,
): Promise<ApprovalTokenPayload | null> {
  return (await verifyCampaignToken(token, options)) ? decodeApprovalToken(token) : null;
}

/**
 * Z-207: assina o payload da capa ja normalizado por `approvalTokenPayload`,
 * preservando a ideia de ate 140 caracteres (o sanitizador da campanha corta em 120).
 */
export async function signApprovalToken(input: unknown, secret: string): Promise<string | null> {
  const payload = approvalTokenPayload(input);
  if (!payload || !secret) return null;
  return signTokenPayload(payload, secret);
}

export type { VerifyCampaignTokenOptions };
