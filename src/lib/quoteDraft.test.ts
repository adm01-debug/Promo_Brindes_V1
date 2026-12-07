import { afterEach, describe, expect, it } from 'vitest';
import { clearQuoteDraft, EMPTY_QUOTE_CONTACT, loadQuoteDraft, saveQuoteDraft } from './quoteDraft';
import { EMPTY_QUOTE_BRIEFING } from './quoteBriefing';

const contact = {
  name: 'Ana', company: 'Marca', email: 'ana@marca.test', phone: '(11) 99999-9999', city: 'São Paulo / SP', deadline: '2026-10-10', notes: 'Onboarding para 150 pessoas.', privacyAccepted: true, whatsappCopyAccepted: true,
};

describe('rascunho do briefing', () => {
  afterEach(() => clearQuoteDraft());

  it('mantém o briefing na sessão para a pessoa voltar ao catálogo', () => {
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
    saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-08T11:00:00.000Z'));
    const vencido = loadQuoteDraft(Date.parse('2026-09-10T12:00:00.000Z'));
    expect(vencido).toEqual({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING });
    // N-160: sem rascunho restaurado não existe idade, e é essa ausência que a
    // tela usa como guarda para não anunciar retomada de rascunho nenhum.
    expect(vencido.ageMs).toBeUndefined();
  });

  it('N-160: rascunho ausente também não tem idade', () => {
    clearQuoteDraft();
    expect(loadQuoteDraft(Date.parse('2026-09-10T12:00:00.000Z')).ageMs).toBeUndefined();
  });

  it('N-139: o rascunho recuperado expõe o instante em que foi salvo', () => {
    saveQuoteDraft({ contact, briefing: EMPTY_QUOTE_BRIEFING }, new Date('2026-09-10T12:00:00.000Z'));
    expect(loadQuoteDraft(Date.parse('2026-09-10T20:00:00.000Z')).updatedAt).toBe('2026-09-10T12:00:00.000Z');
    expect(loadQuoteDraft(Date.parse('2026-09-12T20:00:00.000Z')).updatedAt).toBeUndefined();
  });

  it('N-152: guarda só os identificadores dos anexos, para retomar sem reenviar', () => {
    saveQuoteDraft({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING, assetIds: ['a1', 'a1', 'a2', '  ', 'x'.repeat(80)] });
    expect(loadQuoteDraft().assetIds).toEqual(['a1', 'a2']);
    const bruto = JSON.parse(window.sessionStorage.getItem('promo-brindes:quote-draft:v1') || '{}');
    expect(bruto.assetIds).toEqual(['a1', 'a2']);
    expect(JSON.stringify(bruto)).not.toContain('content');
  });

  it('N-152: rascunho só com anexo continua válido', () => {
    expect(saveQuoteDraft({ contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING, assetIds: ['a1'] })).toBe(true);
    expect(loadQuoteDraft().assetIds).toEqual(['a1']);
  });
});
