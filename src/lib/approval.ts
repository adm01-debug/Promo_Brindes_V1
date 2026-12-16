/**
 * Z-206: a página de aprovação (`/aprovar/:token`).
 *
 * O token é o mesmo da seleção compartilhada — nada de tabela nova. Os itens
 * chegam de `fetchPersistentSharedSelection`; a capa assinada (`?c=`, de
 * `api/approval-token`) diz o nome da campanha, a ideia em uma frase, quem
 * montou e a versão local.
 *
 * Sem capa, a página não inventa título: mostra o kit do token legado (quando
 * houver) e, sem isso, pede o resumo a quem montou. O resumo é escrito na
 * própria página e o link atualizado é o que se manda para aprovação.
 */
import { approvalTokenPayload, decodeApprovalToken, type ApprovalTokenPayload } from '../../shared/approvalToken';
import { campaignTokenText } from '../../shared/campaignToken';
import { getLocal, setLocal } from './localStore';

/** S03: contador de versão por seleção, no navegador de quem montou. */
const VERSION_PREFIX = 'approval-version:';

export interface ApprovalCover {
  name: string;
  idea: string;
  author: string;
  version: number;
  /** Prazo pretendido (AAAA-MM-DD), quando a campanha tem data. */
  deadline: string;
  /** Emissão em segundos desde a época; 0 quando não veio. */
  issuedAt: number;
}

const EMPTY_COVER: ApprovalCover = { name: '', idea: '', author: '', version: 0, deadline: '', issuedAt: 0 };

export function coverFromToken(payload: ApprovalTokenPayload | null): ApprovalCover {
  if (!payload) return { ...EMPTY_COVER };
  return {
    name: payload.n,
    idea: campaignTokenText(payload.s, 140),
    author: campaignTokenText(payload.a, 24),
    version: payload.v ?? 0,
    deadline: payload.d ?? '',
    issuedAt: payload.t,
  };
}

/** Capa lida do link, sem consultar o servidor (a assinatura é do shell). */
export function readApprovalCover(coverToken: string | null | undefined): ApprovalCover {
  return coverFromToken(decodeApprovalToken(coverToken));
}

export function hasApprovalCover(cover: ApprovalCover): boolean {
  return Boolean(cover.name);
}

/** Lê o contador local da seleção; `0` quando nunca houve entrega. */
export function readApprovalVersion(token: string): number {
  const raw = getLocal(`${VERSION_PREFIX}${token}`);
  const value = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Grava a versão entregue. Quem monta dois links vê "versão 2" no segundo. */
export function rememberApprovalVersion(token: string, version: number): void {
  if (!Number.isFinite(version) || version < 1) return;
  if (version <= readApprovalVersion(token)) return;
  setLocal(`${VERSION_PREFIX}${token}`, String(Math.trunc(version)));
}

export interface ApprovalCopyInput {
  name: string;
  idea?: string;
  author?: string;
  version?: number;
  deadline?: string;
}

/**
 * Fala com `api/approval-token` e devolve o `?c=` pronto. Sem rede (ou sem
 * origem autorizada) devolve `null`: a página avisa e oferece só o link puro
 * da seleção, que já abre os itens.
 */
export async function requestApprovalCover(
  input: ApprovalCopyInput,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  const payload = approvalTokenPayload({
    n: input.name,
    s: input.idea || undefined,
    a: input.author || undefined,
    v: input.version || undefined,
    d: input.deadline || undefined,
    t: Math.floor(Date.now() / 1000),
  });
  if (!payload) return null;
  try {
    const response = await fetcher('/api/approval-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) return null;
    const result = (await response.json()) as { token?: unknown };
    return typeof result.token === 'string' && result.token.includes('.') ? result.token : null;
  } catch {
    return null;
  }
}

/** O link de aprovação de um token de seleção, com a capa quando houver. */
export function approvalUrl(selectionToken: string, coverToken?: string | null): string {
  const base = `/aprovar/${selectionToken}`;
  return coverToken ? `${base}?c=${encodeURIComponent(coverToken)}` : base;
}

/** Resumo de 30 s: o que a pessoa que recebe o link precisa saber primeiro. */
export interface ApprovalSummary {
  items: number;
  kinds: number;
  units: number;
  kits: number;
  deadlineLabel: string;
  issuedLabel: string;
}

export function approvalSummaryLabel(value: string | undefined): string {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(date);
}

export function approvalIssuedLabel(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(date);
}

/** Quantas peças e quantos tipos a campanha tem, para a capa. */
export function approvalSummary(
  items: { quantity: number; productId: string; kitGroupId?: string | null }[],
  cover: ApprovalCover,
): ApprovalSummary {
  const ids = new Set(items.map((item) => item.productId));
  const kits = new Set(items.map((item) => item.kitGroupId).filter((id): id is string => Boolean(id)));
  return {
    items: items.length,
    kinds: ids.size,
    units: items.reduce((total, item) => total + item.quantity, 0),
    kits: kits.size,
    deadlineLabel: approvalSummaryLabel(cover.deadline),
    issuedLabel: approvalIssuedLabel(cover.issuedAt),
  };
}

/** "por que" de cada peça: o texto que a curadoria declara sobre o uso. */
export function approvalReason(text: string | undefined | null): string {
  return campaignTokenText(text ?? '', 180);
}
