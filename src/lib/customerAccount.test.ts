import { describe, expect, it, vi } from 'vitest';
import { customerNextStep, customerStatusLabel, customerStatusTone, isProposalExpired, normalizeCustomerHistoryPage, sanitizeCustomerNextPath } from './customerAccount';

describe('contrato da Área do Cliente', () => {
  it('traduz somente estados operacionais reais', () => {
    expect(customerStatusLabel('new')).toBe('Recebida');
    expect(customerStatusLabel('quoted')).toBe('Proposta disponível');
    expect(customerStatusTone('in_progress')).toBe('progress');
    expect(customerStatusTone('closed')).toBe('closed');
  });

  it('explica o proximo passo de cada status da solicitacao (PF-29)', () => {
    expect(customerNextStep('new')).toContain('leitura pelo nosso time');
    expect(customerNextStep('triaged')).toContain('análise');
    expect(customerNextStep('in_progress')).toContain('proposta fica disponível');
    expect(customerNextStep('quoted')).toContain('pedido de ajuste');
    expect(customerNextStep('closed')).toContain('encerrada');
    for (const status of ['new', 'triaged', 'in_progress', 'quoted', 'closed'] as const) {
      expect(customerNextStep(status).length).toBeGreaterThan(30);
    }
  });

  it('aceita retorno apenas para dentro da Área do Cliente', () => {
    expect(sanitizeCustomerNextPath('/minha-conta/orcamentos/abc')).toBe('/minha-conta/orcamentos/abc');
    expect(sanitizeCustomerNextPath('//evil.test')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('/catalogo')).toBe('/minha-conta');
    // N-004: rotas de onde o login é oferecido voltam para onde a pessoa estava.
    expect(sanitizeCustomerNextPath('/orcamento')).toBe('/orcamento');
    expect(sanitizeCustomerNextPath('/datas-comemorativas?ano=2026&data=natal')).toBe('/datas-comemorativas?ano=2026&data=natal');
    expect(sanitizeCustomerNextPath('/montar-kit')).toBe('/montar-kit');
    expect(sanitizeCustomerNextPath('/orcamentos')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('/orcamento/../admin')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('https://evil.test/orcamento')).toBe('/minha-conta');
  });

  it('devolve o operador ao back-office depois do login', () => {
    expect(sanitizeCustomerNextPath('/admin/orcamentos')).toBe('/admin/orcamentos');
    expect(sanitizeCustomerNextPath('/admin/orcamentos?pedido=abc')).toBe('/admin/orcamentos?pedido=abc');
    // CRIT-2-4: mesma sessão de operador, então o login também devolve para a fila de contatos.
    expect(sanitizeCustomerNextPath('/admin/contatos')).toBe('/admin/contatos');
    expect(sanitizeCustomerNextPath('/admin/contatos?status=new')).toBe('/admin/contatos?status=new');
    expect(sanitizeCustomerNextPath('/admin/contatos-falsos')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('/admin')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('/admin/orcamentos/../catalogo')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('/admin/orcamentosX')).toBe('/minha-conta');
    expect(sanitizeCustomerNextPath('//admin/orcamentos')).toBe('/minha-conta');
  });

  it('distingue a versão mais recente de uma proposta ainda válida', () => {
    expect(isProposalExpired({ validUntil: '2026-09-11' }, '2026-09-12')).toBe(true);
    expect(isProposalExpired({ validUntil: '2026-09-12' }, '2026-09-12')).toBe(false);
    expect(isProposalExpired({ validUntil: null }, '2026-09-12')).toBe(false);
  });

  it('aceita somente páginas inteiras dentro do limite do histórico', () => {
    expect(normalizeCustomerHistoryPage(null)).toBe(1);
    expect(normalizeCustomerHistoryPage('1')).toBe(1);
    expect(normalizeCustomerHistoryPage('2.5')).toBe(1);
    expect(normalizeCustomerHistoryPage('-2')).toBe(1);
    expect(normalizeCustomerHistoryPage('999')).toBe(834);
  });

  it('validade da proposta usa o dia em São Paulo, não o fuso do aparelho (E-077)', () => {
    vi.useFakeTimers();
    // 01/12 01:00 UTC ainda é 30/11 22:00 em São Paulo: proposta válida até 30/11 não venceu.
    vi.setSystemTime(new Date('2026-12-01T01:00:00.000Z'));
    try {
      expect(isProposalExpired({ validUntil: '2026-11-30' })).toBe(false);
      vi.setSystemTime(new Date('2026-12-01T03:30:00.000Z'));
      expect(isProposalExpired({ validUntil: '2026-11-30' })).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
