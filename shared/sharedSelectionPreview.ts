/**
 * Z-176: o preview do link de selecao compartilhada. O WhatsApp e o resto dos
 * crawlers nao executam o SPA, entao o shell do servidor precisa ler o mesmo
 * token `s` que o navegador le. Nada aqui consulta o banco: o token legado e
 * um JSON em base64url; o link persistente nao carrega kit, entao cai no
 * titulo padrao.
 */
const MAX_TOKEN_LENGTH = 8_000;

const DEFAULT_HEADLINE = 'Seleção compartilhada';
const DEFAULT_DESCRIPTION = 'Referências de brindes compartilhadas pela Promo Brindes.';

export interface SharedSelectionPreview {
  itemCount: number;
  /** Nome do kit escolhido no montador (`kn` no payload). */
  kitName?: string;
  /** Recado da tampa (`km` no payload). */
  kitMessage?: string;
}

/** v1 usava Latin-1 via `btoa`; v2 usa UTF-8 para nomes com acento e emoji. */
function decodeBase64Url(value: string): string | null {
  try {
    const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
    return atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
  } catch {
    return null;
  }
}

function previewText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  // ⏎ é a quebra de linha do recado dentro do link (src/lib/quoteItems.ts).
  const text = value.replaceAll(/[\s\u23ce]+/g, ' ').trim();
  return text ? text.slice(0, max) : undefined;
}

/**
 * Le um token legado e devolve o que o preview precisa. Token invalido, de
 * versao desconhecida ou sem itens devolve `null` — o shell volta ao titulo
 * padrao em vez de anunciar uma caixa que nao existe.
 */
export function sharedSelectionPreview(token: string | null | undefined): SharedSelectionPreview | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  const raw = decodeBase64Url(token);
  if (!raw) return null;
  try {
    const version = (JSON.parse(raw) as { v?: number }).v;
    if (version !== 1 && version !== 2) return null;
    const text = version === 1
      ? raw
      : new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (char) => char.charCodeAt(0)));
    const entries = (JSON.parse(text) as { i?: unknown }).i;
    if (!Array.isArray(entries) || !entries.length) return null;
    let kitName: string | undefined;
    let kitMessage: string | undefined;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const candidate = entry as { kn?: unknown; km?: unknown };
      kitName ??= previewText(candidate.kn, 60);
      kitMessage ??= previewText(candidate.km, 140);
    }
    return { itemCount: entries.length, ...(kitName ? { kitName } : {}), ...(kitMessage ? { kitMessage } : {}) };
  } catch {
    return null;
  }
}

/** Titulo sem o sufixo da marca, igual ao que o `<Seo>` grava depois da hidratacao. */
export function sharedSelectionHeadline(kitName: string | null | undefined): string {
  const name = previewText(kitName, 60);
  return name ? `Kit ${name} — seleção compartilhada` : DEFAULT_HEADLINE;
}

/** O recado da tampa vira a descricao do preview; sem recado fica a padrao. */
export function sharedSelectionDescription(kitMessage: string | null | undefined): string {
  return previewText(kitMessage, 140) ?? DEFAULT_DESCRIPTION;
}