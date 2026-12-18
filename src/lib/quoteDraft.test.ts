import { afterEach, describe, expect, it } from 'vitest';
import { clearQuoteDraft, EMPTY_QUOTE_CONTACT, loadQuoteDraft, saveQuoteDraft } from './quoteDraft';
import { PHONE_MAX_CHARS } from '../../shared/contactRules';
import { EMPTY_QUOTE_BRIEFING } from './quoteBriefing';

const contact = {
  name: 'Ana', company: 'Marca', email: 'ana@marca.test', phone: '(11) 99999-9999', city: 'São Paulo / SP', deadline: '2026-10-10', notes: 'Onboarding para 150 pessoas.', privacyAccepted: true, whatsappCopyAccepted: true,
};

describe('rascunho do briefing', () => {
  afterEach(() => clearQuoteDraft());

  it('mantém o briefing no navegador para a pessoa voltar ao catálogo', () => {
    const briefing = { actionName: 'Boas-vindas 2026', budgetRange: '51-100' as const, budgetScope: 'por-pessoa' as const, eventDate: '2026-12-20', deadlineFlexibility: 'data-fixa' as const, responseChannel: 'whatsapp' as const, brandAssetStatus: 'logo-pronto' as const };
    saveQuoteDraft({ contact, briefing }, new Date('2026-09-10T12:00:00.000Z'));
    // N-160: a idade do rascunho sai junto, para o evento de funil publicar a
    // faixa. Trinta minutos entre a gravação e a leitura.
    expect(loadQuoteDraft(Date.parse('2026-09-10T12:30:00.000Z'))).toEqual({ contact, briefing, ageMs: 1_800_000, updatedAt: '2026-09-10T12:00:00.000Z' });
  });

  it('confirma que o rascunho foi persistido e que o navegador aceitou o storage', () => {
    const persisted = saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-10T12:00:00.000Z'));
    expect(persisted).toBe(true);
    expect(saveQuoteDraft({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING })).toBe(true);
  });

  it('remove o rascunho vencido em vez de reapresentar dados pessoais antigos', () => {
    saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-01T11:00:00.000Z'));
    const vencido = loadQuoteDraft(Date.parse('2026-09-10T12:00:00.000Z'));
    expect(vencido).toEqual({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING });
    // N-160: sem rascunho restaurado não existe idade, e é essa ausência que a
    // tela usa como guarda para não anunciar retomada de rascunho nenhum.
    expect(vencido.ageMs).toBeUndefined();
  });

  it('Z-107: o rascunho sobrevive a fechar a aba e vale pelos sete dias combinados', () => {
    saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-10T12:00:00.000Z'));
    // Nada aqui depende de uma aba aberta: o rascunho está no armazenamento
    // local, que é o que sobrevive ao fechamento do navegador.
    expect(window.localStorage.getItem('promo-brindes:quote-draft:v1')).toContain('ana@marca.test');
    expect(window.sessionStorage.getItem('promo-brindes:quote-draft:v1')).toBeNull();
    // 6 dias depois ainda vale; 8 dias depois não.
    expect(loadQuoteDraft(Date.parse('2026-09-16T12:00:00.000Z')).contact).toEqual(contact);
    expect(loadQuoteDraft(Date.parse('2026-09-18T13:00:00.000Z')).contact).toEqual(EMPTY_QUOTE_CONTACT);
  });

  it('Z-107: o rascunho que a versão anterior deixou na aba é adotado uma vez', () => {
    const antigo = { contact, briefing: EMPTY_QUOTE_BRIEFING, updatedAt: '2026-09-10T12:00:00.000Z' };
    window.sessionStorage.setItem('promo-brindes:quote-draft:v1', JSON.stringify(antigo));
    const retomado = loadQuoteDraft(Date.parse('2026-09-11T09:00:00.000Z'));
    expect(retomado.contact).toEqual(contact);
    expect(window.localStorage.getItem('promo-brindes:quote-draft:v1')).toContain('ana@marca.test');
    expect(window.sessionStorage.getItem('promo-brindes:quote-draft:v1')).toBeNull();
  });

  it('Z-107: o rascunho ativo apaga a cópia que a versão anterior deixou na aba', () => {
    const antigo = { contact: { ...contact, email: 'antiga@marca.test' }, briefing: EMPTY_QUOTE_BRIEFING, updatedAt: '2026-09-09T12:00:00.000Z' };
    window.sessionStorage.setItem('promo-brindes:quote-draft:v1', JSON.stringify(antigo));
    saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-10T12:00:00.000Z'));
    expect(loadQuoteDraft(Date.parse('2026-09-11T09:00:00.000Z')).contact).toEqual(contact);
    expect(window.sessionStorage.getItem('promo-brindes:quote-draft:v1')).toBeNull();
  });

  it('N-160: rascunho ausente também não tem idade', () => {
    clearQuoteDraft();
    expect(loadQuoteDraft(Date.parse('2026-09-10T12:00:00.000Z')).ageMs).toBeUndefined();
  });

  it('N-139: o rascunho recuperado expõe o instante em que foi salvo', () => {
    saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-10T12:00:00.000Z'));
    expect(loadQuoteDraft(Date.parse('2026-09-10T20:00:00.000Z')).updatedAt).toBe('2026-09-10T12:00:00.000Z');
    expect(loadQuoteDraft(Date.parse('2026-09-20T20:00:00.000Z')).updatedAt).toBeUndefined();
  });

  it('N-152: guarda só os identificadores dos anexos, para retomar sem reenviar', () => {
    saveQuoteDraft({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING, assetIds: ['a1', 'a1', 'a2', '  ', 'x'.repeat(80)] });
    expect(loadQuoteDraft().assetIds).toEqual(['a1', 'a2']);
    const bruto = JSON.parse(window.localStorage.getItem('promo-brindes:quote-draft:v1') || '{}');
    expect(bruto.assetIds).toEqual(['a1', 'a2']);
    expect(JSON.stringify(bruto)).not.toContain('content');
  });

  it('N-152: rascunho só com anexo continua válido', () => {
    expect(saveQuoteDraft({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING, assetIds: ['a1'] })).toBe(true);
    expect(loadQuoteDraft().assetIds).toEqual(['a1']);
  });

  it('E-166: corta o telefone no teto da regra compartilhada, não num número copiado', () => {
    saveQuoteDraft({ contact: { ...contact, phone: '1'.repeat(PHONE_MAX_CHARS + 6) }, briefing: EMPTY_QUOTE_BRIEFING });
    expect(loadQuoteDraft().contact.phone).toHaveLength(PHONE_MAX_CHARS);
  });
});
