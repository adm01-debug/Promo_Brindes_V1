import { beforeEach, describe, expect, it } from 'vitest';
import { clearContactDraft, EMPTY_CONTACT_LEAD, loadContactDraft, saveContactDraft } from './contactDraft';
import { PHONE_MAX_CHARS } from '../../shared/contactRules';

describe('rascunho do contato', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('devolve o que o visitante digitou', () => {
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, name: 'Marina', message: 'Kit de fim de ano' });
    expect(loadContactDraft()).toMatchObject({ name: 'Marina', message: 'Kit de fim de ano' });
  });

  it('nao guarda a autorizacao de contato sozinha', () => {
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, privacyAccepted: true });
    expect(window.sessionStorage.getItem('promo-brindes:contact-draft:v1')).toBeNull();
    expect(loadContactDraft()).toEqual(EMPTY_CONTACT_LEAD);
  });

  it('descarta rascunho com mais de 24 horas', () => {
    const inicio = Date.parse('2026-11-29T10:00:00.000Z');
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, name: 'Marina' }, new Date(inicio));
    expect(loadContactDraft(inicio + 25 * 60 * 60 * 1_000)).toEqual(EMPTY_CONTACT_LEAD);
    expect(window.sessionStorage.getItem('promo-brindes:contact-draft:v1')).toBeNull();
  });

  it('ignora conteudo corrompido e apaga o rascunho', () => {
    window.sessionStorage.setItem('promo-brindes:contact-draft:v1', '{quebrado');
    expect(loadContactDraft()).toEqual(EMPTY_CONTACT_LEAD);
    window.sessionStorage.setItem('promo-brindes:contact-draft:v1', JSON.stringify({ lead: { name: 7 }, updatedAt: new Date().toISOString() }));
    expect(loadContactDraft()).toEqual(EMPTY_CONTACT_LEAD);
  });

  it('preserva a preferencia de canal quando ha texto digitado', () => {
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, name: 'Marina', responseChannel: 'whatsapp', privacyAccepted: true });
    expect(loadContactDraft()).toMatchObject({ name: 'Marina', responseChannel: 'whatsapp' });
  });

  it('apaga o rascunho a pedido', () => {
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, email: 'a@b.co' });
    clearContactDraft();
    expect(window.sessionStorage.getItem('promo-brindes:contact-draft:v1')).toBeNull();
  });

  it('E-166: corta o telefone no teto da regra compartilhada, não num número copiado', () => {
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, name: 'Marina', phone: '1'.repeat(PHONE_MAX_CHARS + 6) });
    expect(loadContactDraft().phone).toHaveLength(PHONE_MAX_CHARS);
  });
});
