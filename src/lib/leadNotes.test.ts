import { describe, expect, it } from 'vitest';
import { buildLeadNotes, LEAD_NOTES_MAX_LENGTH, type LeadNotesInput, type LeadOrigin } from './leadNotes';

const fullInput: LeadNotesInput = {
  origin: 'quiz',
  campaign: { source: 'finder', moment: 'onboarding', audience: 'colaboradores', scale: '51-200', mood: 'sustentavel' },
  briefing: { budgetRange: '26-50', budgetScope: 'por-pessoa', responseChannel: 'telefone', eventDate: '2026-12-20', deadlineFlexibility: 'flexivel' },
  deadline: '2026-12-10',
  campaignName: 'Kit de boas-vindas',
  idea: 'Algo útil no primeiro dia',
  quizResult: 'Onboarding que acolhe',
  freeNotes: 'visual street',
};

describe('leadNotes (Z-224)', () => {
  it('monta a nota compacta na ordem de utilidade para o vendedor', () => {
    expect(buildLeadNotes(fullInput)).toBe([
      'veio de: quiz',
      'nome da campanha: Kit de boas-vindas',
      'público: Colaboradores (51–200 pessoas)',
      'verba: De R$ 26 a R$ 50 por pessoa',
      'prazo: 10 de dezembro de 2026 (flexível); evento em 20 de dezembro de 2026',
      'ideia: Algo útil no primeiro dia',
      'estilo: Sustentável',
      'resultado do quiz: Onboarding que acolhe',
      'responder por: pode ligar',
      'observações: visual street',
    ].join('\n'));
  });

  it('sem contexto devolve so o texto livre, sem cabecalho inventado', () => {
    expect(buildLeadNotes({ freeNotes: '  quero   algo útil  ' })).toBe('quero algo útil');
    expect(buildLeadNotes({ freeNotes: 'x'.repeat(900) })).toHaveLength(LEAD_NOTES_MAX_LENGTH);
    expect(buildLeadNotes({ origin: 'forjado' as LeadOrigin })).toBe('');
  });

  it('mapeia o canal de resposta e ignora briefing invalido', () => {
    expect(buildLeadNotes({ origin: 'feed', briefing: { responseChannel: 'whatsapp' } })).toContain('responder por: WhatsApp');
    expect(buildLeadNotes({ origin: 'feed', briefing: { responseChannel: 'email' } })).toContain('responder por: e-mail');
    expect(buildLeadNotes({ origin: 'feed', briefing: { responseChannel: 'sem-preferencia' } })).toContain('responder por: sem preferência');
    expect(buildLeadNotes({ origin: 'feed', briefing: { responseChannel: 'forjado' as never } })).toContain('responder por: sem preferência');
    expect(buildLeadNotes({ origin: 'feed', campaign: { source: 'forjado' } as unknown as LeadNotesInput['campaign'] })).toBe('veio de: feed\nresponder por: sem preferência');
    expect(buildLeadNotes({ origin: 'feed', campaign: { source: 'finder' } })).toBe('veio de: feed\nresponder por: sem preferência');
  });

  it('nunca passa de 800 e preserva o texto digitado quando ele ocupa a maior parte', () => {
    const typed = 'a'.repeat(700);
    const notes = buildLeadNotes({ ...fullInput, freeNotes: typed });
    expect(notes.length).toBeLessThanOrEqual(LEAD_NOTES_MAX_LENGTH);
    expect(notes.endsWith(`observações: ${typed}`)).toBe(true);
    expect(notes).toContain('veio de: quiz');
    expect(notes).toContain('nome da campanha: Kit de boas-vindas');
    expect(notes).toContain('…');
    expect(notes).not.toContain('observações: a'.replace('a', 'a'.repeat(701)));
  });

  it('quando so o texto digitado cabe inteiro, o contexto sai da nota e ele fica sem corte', () => {
    const typed = 'b'.repeat(787);
    expect(buildLeadNotes({ ...fullInput, freeNotes: typed })).toBe(`observações: ${typed}`);
    const huge = buildLeadNotes({ ...fullInput, freeNotes: 'c'.repeat(900) });
    expect(huge).toHaveLength(LEAD_NOTES_MAX_LENGTH);
    expect(huge).toBe(`observações: ${'c'.repeat(786)}…`);
  });

  it('link cortado nao entra: a URL vive inteira ou fica fora', () => {
    const url = `https://www.promobrindes.com.br/selecoes/compartilhada?s=${'z'.repeat(900)}`;
    const longNotes = buildLeadNotes({ origin: 'feed', selectionUrl: url });
    expect(longNotes.length).toBeLessThanOrEqual(LEAD_NOTES_MAX_LENGTH);
    expect(longNotes).not.toContain('seleção:');
    expect(longNotes).toContain('responder por: sem preferência');

    const shortUrl = 'https://www.promobrindes.com.br/revista/abc123?o=revista';
    const shortNotes = buildLeadNotes({ origin: 'revista', selectionUrl: shortUrl, freeNotes: 'obrigado' });
    expect(shortNotes).toContain(`seleção: ${shortUrl}`);
    expect(shortNotes.indexOf('seleção:')).toBeLessThan(shortNotes.indexOf('observações:'));
  });

  it('ignora data invalida no prazo', () => {
    expect(buildLeadNotes({ origin: 'feed', deadline: '2026-02-31' })).not.toContain('prazo:');
    expect(buildLeadNotes({ origin: 'feed', briefing: { eventDate: '2026-02-31' } })).not.toContain('evento em');
  });

  it('compacta quebras de linha do texto digitado', () => {
    expect(buildLeadNotes({ origin: 'feed', freeNotes: 'linha 1\n\nlinha 2' })).toContain('observações: linha 1 linha 2');
  });
});
