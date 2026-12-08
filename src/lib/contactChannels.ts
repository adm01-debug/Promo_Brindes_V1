/**
 * Canais de contato comercial num único lugar (CRIT-1-4).
 *
 * Antes o telefone fixo estava repetido em Layout, ContactPage, PrivacyPage e no
 * JSON-LD do index.html, sem horário de atendimento. Aqui ficam o número, o
 * rótulo legível e o horário que acompanha a promessa de "briefing urgente".
 */
export const COMMERCIAL_PHONE_E164 = '+551146375517';

export const COMMERCIAL_PHONE_DISPLAY = '(11) 4637-5517';

export const COMMERCIAL_HOURS = 'atendimento de segunda a sexta, das 9h às 18h (feriados à parte)';

/** Link tel: do telefone comercial. */
export function commercialPhoneHref(): string {
  return `tel:${COMMERCIAL_PHONE_E164}`;
}

/** Texto do atalho da barra fixa: nomeia o fluxo e diz quando há alguém do outro lado. */
export const URGENT_BRIEFING_LABEL = `Briefing urgente? ${COMMERCIAL_HOURS}`;

/** Horário no formato que o schema.org espera (openingHoursSpecification). */
export const COMMERCIAL_OPENING_HOURS = 'Mo-Fr 09:00-18:00';
