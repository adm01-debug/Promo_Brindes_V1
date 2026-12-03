import { describe, expect, it } from 'vitest';
import { PRIVACY_NOTICE_VERSION } from '../../shared/privacyNotice';
import { buildContactPayload } from './contactRequest';
import { buildQuotePayload } from './quoteRequest';

// E-170: os dois formulários enviam a versão do aviso que a função aceita.
describe('versão do aviso de privacidade no envio', () => {
  it('contato e orçamento usam a constante compartilhada', () => {
    const contact = buildContactPayload({ name: 'Ana', email: 'ana@empresa.com.br', phone: '(11) 99999-0000', message: 'Oi', responseChannel: 'email', privacyAccepted: true });
    const quote = buildQuotePayload(
      { name: 'Ana', company: 'Empresa', email: 'ana@empresa.com.br', phone: '(11) 99999-0000', city: '', deadline: '', notes: '', privacyAccepted: true, whatsappCopyAccepted: false },
      [],
    );
    expect(contact.consent.noticeVersion).toBe(PRIVACY_NOTICE_VERSION);
    expect(quote.consent.noticeVersion).toBe(PRIVACY_NOTICE_VERSION);
  });
});
