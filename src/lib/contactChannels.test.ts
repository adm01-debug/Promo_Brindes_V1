import { describe, expect, it } from 'vitest';
import { COMMERCIAL_HOURS, COMMERCIAL_OPENING_HOURS, COMMERCIAL_PHONE_DISPLAY, COMMERCIAL_PHONE_E164, URGENT_BRIEFING_LABEL, commercialPhoneHref } from './contactChannels';
import { DEFAULT_WHATSAPP_NUMBER } from './whatsappContact';

describe('canais de contato comercial (CRIT-1-4)', () => {
  it('mantém o telefone fixo igual ao WhatsApp padrão já publicado', () => {
    expect(COMMERCIAL_PHONE_E164.replace(/[^\d]/g, '')).toBe(DEFAULT_WHATSAPP_NUMBER);
    expect(commercialPhoneHref()).toBe(`tel:${COMMERCIAL_PHONE_E164}`);
    expect(COMMERCIAL_PHONE_DISPLAY).toMatch(/^\(\d{2}\) \d{4}-\d{4}$/);
  });

  it('declara o horário de atendimento no texto e no schema.org', () => {
    expect(COMMERCIAL_HOURS).toContain('segunda a sexta');
    expect(COMMERCIAL_OPENING_HOURS).toBe('Mo-Fr 09:00-18:00');
    expect(URGENT_BRIEFING_LABEL).toContain('segunda a sexta');
    expect(URGENT_BRIEFING_LABEL).toContain('9h');
  });
});
