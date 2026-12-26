// Z-098: link de retorno pelo WhatsApp ("continuar em outro aparelho").
// O link reaproveita a selecao compartilhada persistente (token, retencao e
// revogacao em `api/shared-selections.ts`); aqui so mora o texto da mensagem e
// a uniao de selecoes. Nada de sincronizacao automatica (D17/PF-52).
import { MAX_QUOTE_ITEMS, normalizeQuoteItems } from './quoteItems';
import type { QuoteItem } from '../types';

/** Cabecalho fixo: quem recebe sabe de que site veio antes de abrir o link. */
export const HANDOFF_TITLE = 'Selecao de brindes | Promo Brindes';
/** Acima disso a mensagem vira uma parede no WhatsApp; o link ja tem todos os itens. */
export const HANDOFF_MAX_ITEM_LINES = 20;

export interface HandoffMessageInput {
  /** Link de retorno da selecao compartilhada. */
  url: string;
  /** Origem publica do site, sem barra final, para montar o link de cada item. */
  siteUrl: string;
  items: QuoteItem[];
  /** Z-218: link do proprio `/aprovacao/<token>` que vai no fim da mensagem. */
  approvalUrl?: string | null;
  /**
   * Z-218: linha do briefing do pedido, quando a pessoa o preencheu. Quem for
   * perguntado sobre a selecao ja sabe o que esta sendo combinado.
   */
  briefingLine?: string;
}

/** Mensagem que a pessoa manda para si mesma: link de retorno e um item por linha. */
export function handoffMessage({ url, siteUrl, items, briefingLine, approvalUrl }: HandoffMessageInput): string {
  const base = siteUrl.replace(/\/+$/, '');
  const linhas = items.slice(0, HANDOFF_MAX_ITEM_LINES).map((item) => {
    const link = item.slug ? `${base}/produto/${item.slug}` : base;
    const sku = item.sku ? ` (${item.sku})` : '';
    return `- ${item.name}${sku}: ${link}`;
  });
  const restantes = items.length - linhas.length;
  const contexto = briefingLine ? [briefingLine] : [];
  const corpo = [HANDOFF_TITLE, url, ...contexto, '', ...linhas];
  // Z-218: quem recebe decide pelo link de aprovacao, com o mesmo briefing.
  if (approvalUrl) corpo.push('', `Aprovar: ${approvalUrl}`);
  if (restantes > 0) corpo.push(`- e mais ${restantes} ${restantes === 1 ? 'item' : 'itens'} no link acima`);
  return corpo.join('\n');
}

/** `wa.me` sem numero abre o seletor de conversa; o texto vai codificado. */
export function whatsappHandoffUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/**
 * Z-098: acrescenta a capa assinada (`?c=`, `api/campaign-token.ts`, tipo `capa`)
 * ao link da selecao. Sem token o link continua valido: a capa e complemento.
 */
export function withCoverToken(url: string, coverToken: string | null | undefined): string {
  if (!coverToken) return url;
  return `${url}${url.includes('?') ? '&' : '?'}c=${encodeURIComponent(coverToken)}`;
}

export interface MergeSelectionResult {
  items: QuoteItem[];
  /** Itens que ja existiam na selecao atual e tiveram a quantidade somada. */
  somados: number;
  /** Itens do link que nao couberam no limite de `MAX_QUOTE_ITEMS`. */
  descartados: number;
}

/**
 * Z-098: "Juntar com a minha selecao" — uniao sem duplicar SKU, respeitando o
 * limite de itens. Mesmo produto e mesma variante somam quantidade; o limite
 * vale para itens distintos, nunca para a quantidade.
 */
export function mergeSelectionItems(
  atuais: QuoteItem[],
  novos: QuoteItem[],
  max = MAX_QUOTE_ITEMS,
): MergeSelectionResult {
  const porChave = new Map<string, QuoteItem>();
  for (const item of normalizeQuoteItems(atuais)) porChave.set(item.key, item);
  let somados = 0;
  let descartados = 0;
  for (const item of normalizeQuoteItems(novos)) {
    const existente = porChave.get(item.key);
    if (existente) {
      somados += 1;
      porChave.set(item.key, { ...existente, quantity: existente.quantity + item.quantity });
      continue;
    }
    if (porChave.size >= max) {
      descartados += 1;
      continue;
    }
    porChave.set(item.key, item);
  }
  return { items: [...porChave.values()], somados, descartados };
}
