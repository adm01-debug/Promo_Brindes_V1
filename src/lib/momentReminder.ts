/**
 * Z-226: "me lembrar no WhatsApp" dos momentos da empresa. O link é wa.me com a
 * mensagem já escrita; quem aperta "enviar" é a pessoa — o site não manda nada.
 * O destinatário é a própria pessoa quando ela escolhe, ou o time comercial.
 */
import { buildWhatsAppHref } from './whatsappContact';

export interface MomentReminderEntry {
  titulo: string;
  /** `YYYY-MM-DD`. */
  data: string;
  remindAt?: string | null;
}

/** Datas de pedir/gesto dentro da janela que interessa: do início do ano passado em diante. */
export function upcomingMoments(entries: MomentReminderEntry[], limit = 5, today = new Date()): MomentReminderEntry[] {
  const hoje = today.toISOString().slice(0, 10);
  const limite = new Date(today.getTime());
  limite.setUTCDate(limite.getUTCDate() + 366);
  const ate = limite.toISOString().slice(0, 10);
  return entries
    .filter((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry.data) && entry.data >= hoje && entry.data <= ate)
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, Math.max(1, limit));
}

function dayLabel(data: string): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'short' }).format(new Date(`${data}T12:00:00.000Z`));
}

/** Texto curto e sem promessa: só lista o que a pessoa guardou e o dia. */
export function momentReminderMessage(entries: MomentReminderEntry[], today = new Date()): string {
  const lista = upcomingMoments(entries, 5, today);
  if (!lista.length) return 'Olá! Quero organizar as datas do brinde da minha empresa. Pode me ajudar a planejar?';
  const linhas = lista.map((entry) => {
    const lembrete = entry.remindAt && /^\d{4}-\d{2}-\d{2}$/.test(entry.remindAt)
      ? ` (lembrete em ${dayLabel(entry.remindAt)})`
      : '';
    return `- ${dayLabel(entry.data)}: ${entry.titulo}${lembrete}`;
  });
  return [
    'Olá! Anotei estas datas no site da Promo Brindes e quero me organizar com antecedência:',
    ...linhas,
    'Pode me ajudar a planejar o brinde de cada uma?',
  ].join('\n');
}

/** Link wa.me com a lista dos próximos momentos; abre a conversa, não envia. */
export function momentReminderHref(entries: MomentReminderEntry[], number?: string, today = new Date()): string {
  return buildWhatsAppHref(momentReminderMessage(entries, today), number);
}
