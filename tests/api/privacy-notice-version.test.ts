import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeLeadPayload } from '../../api/_lib/contracts.js';
import {
  PRIVACY_NOTICE_VERSION, PREVIOUS_PRIVACY_NOTICE_VERSION, PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL,
} from '../../shared/privacyNotice.js';

// E-170: a função aceita exatamente a versão compartilhada com o front e recusa outra.
function contactBody(noticeVersion: string) {
  const now = new Date().toISOString();
  return {
    source: 'site-promo-brindes-contact',
    clientRequestId: 'privacy-notice-version-1',
    submittedAt: now,
    pageUrl: '',
    consent: { accepted: true, noticeVersion, acceptedAt: now },
    contact: { name: 'Ana Silva', email: 'ana@empresa.com.br', phone: '(11) 99999-9999', message: 'Quero um kit para onboarding.', responseChannel: 'whatsapp' },
  };
}

describe('versão do aviso de privacidade (E-170)', () => {
  it('aceita a versão compartilhada e a devolve no payload normalizado', () => {
    expect(normalizeLeadPayload('contact', contactBody(PRIVACY_NOTICE_VERSION)).consent.noticeVersion).toBe(PRIVACY_NOTICE_VERSION);
  });

  it('recusa qualquer outra versão', () => {
    expect(() => normalizeLeadPayload('contact', contactBody('2020-01-01'))).toThrow('A versão do aviso de privacidade é inválida.');
  });

  describe('janela de transição da versão anterior (D8)', () => {
    afterEach(() => { vi.useRealTimers(); });

    it('aceita a versão anterior ainda dentro da data-limite', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(new Date(PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL).getTime() - 1));
      expect(normalizeLeadPayload('contact', contactBody(PREVIOUS_PRIVACY_NOTICE_VERSION)).consent.noticeVersion)
        .toBe(PREVIOUS_PRIVACY_NOTICE_VERSION);
    });

    it('recusa a versão anterior depois da data-limite', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(new Date(PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL).getTime() + 1));
      expect(() => normalizeLeadPayload('contact', contactBody(PREVIOUS_PRIVACY_NOTICE_VERSION)))
        .toThrow('A versão do aviso de privacidade é inválida.');
    });
  });
});
