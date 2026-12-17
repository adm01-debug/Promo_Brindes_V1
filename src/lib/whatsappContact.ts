/**
 * Contato via WhatsApp iniciado pelo visitante (F-47).
 *
 * O link wa.me é aberto no app/navegador do próprio visitante; não depende de
 * nenhum secret da Vercel (o envio transacional da confirmação, que usa a
 * WhatsApp Cloud API, continua governado pelas WHATSAPP_* no backend).
 */
export const DEFAULT_WHATSAPP_NUMBER = '551146375517';

export function resolveWhatsAppNumber(): string {
  const configured = import.meta.env.VITE_CONTACT_WHATSAPP?.trim();
  return configured?.replace(/[^\d]/g, '') || DEFAULT_WHATSAPP_NUMBER;
}

export function buildWhatsAppHref(
  message: string,
  number: string = resolveWhatsAppNumber(),
): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildDefaultWhatsAppHref(
  number: string = resolveWhatsAppNumber(),
): string {
  return buildWhatsAppHref(
    'Olá! Vim pelo site da Promo Brindes e gostaria de falar com o time de especialistas.',
    number,
  );
}

/** Z-219: a conversa aberta no WhatsApp carrega o que a pessoa já escolheu no site. */
export interface SelectionWhatsAppContext {
  /** Nome interno que a pessoa deu à seleção — nunca nome de pessoa ou e-mail. */
  campaignName?: string | null;
  /** Rótulos do briefing respondidos no descobridor (ocasião, público, escala...). */
  briefing?: string[];
  items: Array<{ name: string; quantity: number; sku?: string | null }>;
  /** Link da seleção, quando as referências couberem no link. */
  selectionUrl?: string | null;
  /** Faixa de investimento já rotulada pelo formulário; nunca preço final. */
  budget?: string | null;
  /** Prazo de recebimento/evento já rotulado pelo formulário. */
  deadline?: string | null;
  /** Chip opcional de amostra; o texto não promete gratuidade nem prazo. */
  sample?: boolean;
  /** Z-271: texto do caminho de campanha (nome, ideia e SKUs) vindo do "Me dá uma ideia". */
  idea?: string | null;
}

export const SELECTION_WHATSAPP_MAX_ITEMS = 8;
export const SELECTION_WHATSAPP_MAX_LENGTH = 1500;

/**
 * Monta o texto da conversa apenas com o que a pessoa informou no site: nome da
 * campanha, briefing, itens escolhidos, link da seleção e o pedido opcional de
 * amostra. Acima de 8 itens o texto cita "(mais N itens no link)" em vez de
 * despejar a seleção inteira no WhatsApp.
 */
export function buildSelectionWhatsAppMessage(context: SelectionWhatsAppContext): string {
  const linhas: string[] = ['Olá! Vim pelo site da Promo Brindes e quero conversar sobre esta seleção.'];

  const campanha = context.campaignName?.trim();
  if (campanha) linhas.push(`Campanha: ${campanha}`);

  const briefing = (context.briefing ?? []).map((valor) => valor.trim()).filter(Boolean);
  if (briefing.length > 0) linhas.push(`Briefing: ${briefing.join(' · ')}`);

  const verba = context.budget?.trim();
  if (verba) linhas.push(`Verba: ${verba}`);

  const prazo = context.deadline?.trim();
  if (prazo) linhas.push(`Prazo: ${prazo}`);

  // Z-271: o caminho escolhido no "Me dá uma ideia" chega inteiro na conversa.
  const ideia = context.idea?.trim();
  if (ideia) linhas.push(ideia);

  const itens = context.items.filter((item) => item.name.trim().length > 0);
  if (itens.length > 0) {
    const mostrados = itens.slice(0, SELECTION_WHATSAPP_MAX_ITEMS).map((item) => {
      const sku = item.sku?.trim();
      return `${item.quantity.toLocaleString('pt-BR')}× ${item.name.trim()}${sku ? ` (${sku})` : ''}`;
    });
    const restantes = itens.length - mostrados.length;
    const resto = restantes > 0
      ? `; …(mais ${restantes} ${restantes === 1 ? 'item' : 'itens'} no link)`
      : '';
    linhas.push(`Itens: ${mostrados.join('; ')}${resto}`);
  }

  const link = context.selectionUrl?.trim();
  if (link) linhas.push(`Seleção: ${link}`);

  if (context.sample) linhas.push('Quero avaliar uma amostra antes de fechar o pedido.');

  const mensagem = linhas.join('\n');
  if (mensagem.length <= SELECTION_WHATSAPP_MAX_LENGTH) return mensagem;
  return `${mensagem.slice(0, SELECTION_WHATSAPP_MAX_LENGTH - 1).trimEnd()}…`;
}

export function buildSelectionWhatsAppHref(
  context: SelectionWhatsAppContext,
  number: string = resolveWhatsAppNumber(),
): string {
  return buildWhatsAppHref(buildSelectionWhatsAppMessage(context), number);
}
