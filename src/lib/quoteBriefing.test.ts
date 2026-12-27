import { describe, expect, it } from 'vitest';
import { EMPTY_QUOTE_BRIEFING, addBusinessDays, getQuoteBriefingValidationError, normalizeQuoteBriefing, quoteBriefingForm, quoteBriefingLine, quoteBriefingSummary, quoteBriefingChannelNotice } from './quoteBriefing';
import { shortDeadlineNotice } from './leadTime';

describe('contexto opcional do briefing', () => {
  it('preserva apenas escolhas reconhecidas e texto limitado', () => {
    const result = normalizeQuoteBriefing({
      actionName: '  Kit de boas-vindas  ',
      budgetRange: '51-100',
      budgetScope: 'por-pessoa',
      eventDate: '2026-12-20',
      deadlineFlexibility: 'data-fixa',
      responseChannel: 'whatsapp',
      brandAssetStatus: 'logo-pronto',
      injected: '<script>',
    });
    expect(result).toEqual({
      actionName: 'Kit de boas-vindas',
      budgetRange: '51-100',
      budgetScope: 'por-pessoa',
      eventDate: '2026-12-20',
      deadlineFlexibility: 'data-fixa',
      responseChannel: 'whatsapp',
      brandAssetStatus: 'logo-pronto',
    });
  });

  it('descarta briefing vazio ou valores manipulados', () => {
    expect(normalizeQuoteBriefing({})).toBeUndefined();
    expect(normalizeQuoteBriefing({ budgetRange: 'valor-forjado' })).toBeUndefined();
    expect(quoteBriefingForm({ budgetRange: 'valor-forjado' })).toEqual(EMPTY_QUOTE_BRIEFING);
  });

  it('gera um resumo humano para e-mail e área do cliente', () => {
    expect(quoteBriefingSummary({ actionName: 'Evento anual', budgetRange: 'ate-25', budgetScope: 'total', eventDate: '2026-12-20', responseChannel: 'email' })).toEqual([
      'Ação: Evento anual',
      'Até R$ 25 no total da ação',
      'Evento em 20 de dezembro de 2026',
      'Contato por E-mail',
    ]);
  });

  it('exige contexto para a faixa e evita receber depois do evento', () => {
    // O campo importa tanto quanto a mensagem: QuotePage.tsx:242-245 usa `field`
    // para focar o input errado. Antes nenhum teste afirmava o campo, porque
    // todos passavam por um wrapper que descartava essa metade do retorno.
    expect(getQuoteBriefingValidationError({ ...EMPTY_QUOTE_BRIEFING, budgetRange: '51-100' })).toEqual({ field: 'budgetScope', message: expect.stringMatching(/por pessoa/i) });
    expect(getQuoteBriefingValidationError({ ...EMPTY_QUOTE_BRIEFING, budgetScope: 'total' })).toEqual({ field: 'budgetRange', message: expect.stringMatching(/faixa/i) });
    expect(getQuoteBriefingValidationError({ ...EMPTY_QUOTE_BRIEFING, eventDate: '2026-12-10' }, '2026-12-11')).toEqual({ field: 'eventDate', message: expect.stringMatching(/depois/i) });
    expect(getQuoteBriefingValidationError({ ...EMPTY_QUOTE_BRIEFING, budgetRange: '51-100', budgetScope: 'por-pessoa', eventDate: '2026-12-10' }, '2026-12-09')).toBeNull();
  });

  it('impede evento passado antes de transmitir dados ao servidor', () => {
    expect(getQuoteBriefingValidationError({ ...EMPTY_QUOTE_BRIEFING, eventDate: '2026-09-11' }, '', '2026-09-12')).toEqual({ field: 'eventDate', message: expect.stringMatching(/a partir de hoje/i) });
    expect(getQuoteBriefingValidationError({ ...EMPTY_QUOTE_BRIEFING, eventDate: '2026-09-12' }, '', '2026-09-12')).toBeNull();
  });
});

describe('explicacao do canal preferido (CA 081)', () => {
  it('nomeia o canal escolhido e o registra no orcamento', () => {
    expect(quoteBriefingChannelNotice({ responseChannel: 'email' })).toBe(
      'A equipe combina os detalhes por E-mail e registra essa preferência no seu orçamento.',
    );
  });

  it('explica o padrao quando nada foi escolhido', () => {
    const esperado = 'Sem preferência de canal: a equipe responde pelo contato que você informou.';
    expect(quoteBriefingChannelNotice({})).toBe(esperado);
    expect(quoteBriefingChannelNotice({ responseChannel: 'sem-preferencia' })).toBe(esperado);
  });

  it('ignora canal fora da lista aceita', () => {
    expect(quoteBriefingChannelNotice({ responseChannel: 'telegram' })).toContain('Sem preferência');
  });

  it('conta dias úteis pulando o fim de semana', () => {
    expect(addBusinessDays('2026-12-04', 1)).toBe('2026-12-07');
    expect(addBusinessDays('2026-12-05', 1)).toBe('2026-12-07');
    expect(addBusinessDays('2026-12-04', 10)).toBe('2026-12-18');
    expect(addBusinessDays('2026-12-04', 0)).toBe('2026-12-04');
  });

  it('o aviso de prazo curto conta feriado nacional como a ficha do produto', () => {
    // 26/12/2026 + 7 dias úteis: 01/01 é feriado, então fica pronto em 06/01 e não em 05/01.
    expect(shortDeadlineNotice('2027-01-05', '2026-12-26', 7)?.minimumDate).toBe('2027-01-06');
    expect(shortDeadlineNotice('2027-01-06', '2026-12-26', 7)).toBeNull();
  });

  // UX63/ZD-11: o limite vem do prazo publicado do produto, não de um número genérico.
  it('UX63: avisa prazo curto apenas contra o prazo de produção do produto', () => {
    expect(shortDeadlineNotice(undefined, '2026-12-04')).toBeNull();
    expect(shortDeadlineNotice('data-invalida', '2026-12-04')).toBeNull();
    // Sem prazo publicado na seleção, nenhum número é inventado.
    expect(shortDeadlineNotice('2026-12-10', '2026-12-04')).toBeNull();
    expect(shortDeadlineNotice('2026-12-10', '2026-12-04', 0)).toBeNull();
    expect(shortDeadlineNotice('2026-12-10', '2026-12-04', Number.NaN)).toBeNull();
    // Data fora da janela do prazo do produto.
    expect(shortDeadlineNotice('2026-12-18', '2026-12-04', 10)).toBeNull();
    expect(shortDeadlineNotice('2026-12-21', '2026-12-04', 10)).toBeNull();

    const aviso = shortDeadlineNotice('2026-12-10', '2026-12-04', 15);
    // O 15º dia útil cairia no Natal: feriado não conta, passa para a segunda seguinte.
    expect(aviso).toMatchObject({ minimumDate: '2026-12-28', businessDays: 15 });
    expect(aviso?.message).toContain('15 dias úteis');
    expect(aviso?.message).toContain('confirma a viabilidade');
    expect(shortDeadlineNotice('2026-12-04', '2026-12-04', 1)?.message).toContain('1 dia útil');
  });
});

// Z-218: a mensagem que a pessoa manda para si mesma leva uma linha do briefing.
describe('linha do briefing na mensagem (Z-218)', () => {
  it('junta verba, evento e nome da acao, nessa ordem', () => {
    expect(quoteBriefingLine({
      actionName: 'Onboarding 2026', budgetRange: '26-50', budgetScope: 'por-pessoa', eventDate: '2026-03-10', deadlineFlexibility: 'data-fixa',
    })).toMatch(/por pessoa · evento em .*2026.* · ação: Onboarding 2026$/);
  });

  it('sem briefing nao inventa linha', () => {
    expect(quoteBriefingLine(undefined)).toBe('');
    expect(quoteBriefingLine(normalizeQuoteBriefing(EMPTY_QUOTE_BRIEFING))).toBe('');
  });
});
