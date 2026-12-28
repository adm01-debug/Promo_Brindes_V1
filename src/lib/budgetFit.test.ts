import { describe, expect, it } from 'vitest';
import { budgetFit, peopleFor } from './budgetFit';

describe('budgetFit (Z-155)', () => {
  it('sem faixa ou com verba a definir nao inventa numero', () => {
    expect(budgetFit({})).toBeNull();
    expect(budgetFit({ budgetRange: 'a-definir' })).toBeNull();
    expect(budgetFit({ budgetRange: '', budgetScope: 'por-pessoa' })).toBeNull();
  });

  it('usa o teto da faixa como preco por pessoa', () => {
    expect(budgetFit({ budgetRange: '26-50' })?.porPessoa).toBe(50);
    expect(budgetFit({ budgetRange: '51-100' })?.porPessoa).toBe(100);
  });

  it('acima de R$ 200 nao fecha teto: assume 200 sem prometer mais', () => {
    expect(budgetFit({ budgetRange: 'acima-200' })?.porPessoa).toBe(200);
  });

  it('alcance no total da acao divide a verba pelas pessoas', () => {
    const fit = budgetFit({ budgetRange: '101-200', budgetScope: 'total', quantity: '51-200' });
    expect(fit?.porPessoa).toBe(1);
    expect(fit?.mensagem).toContain('total da a');
  });

  it('total da acao sem alcance escolhido nao calcula', () => {
    expect(budgetFit({ budgetRange: '101-200', budgetScope: 'total' })).toBeNull();
  });

  it('verba baixa nao bloqueia: a mensagem mostra o caminho (C13)', () => {
    const fit = budgetFit({ budgetRange: 'ate-25', budgetScope: 'por-pessoa', quantity: '500-mais' });
    expect(fit).not.toBeNull();
    expect(fit?.mensagem).toContain('cabe para');
    expect(fit?.mensagem).not.toMatch(/imposs|n.o d. para|refa/i);
  });
});

describe('peopleFor (Z-155)', () => {
  it('cresce com o preco por pessoa', () => {
    expect(peopleFor(25)).toBe('ate-50');
    expect(peopleFor(50)).toBe('51-200');
    expect(peopleFor(100)).toBe('201-500');
    expect(peopleFor(150)).toBe('500-mais');
  });
});

describe('texto do aviso de verba', () => {
  it('sai com acento nas quatro frases', () => {
    expect(budgetFit({ budgetRange: 'ate-25', budgetScope: 'total', quantity: '51-200' })?.mensagem)
      .toBe('Com essa verba no total da ação, o caminho é uma seleção menor ou uma lembrança de entrada. O time ajuda a ajustar.');
    expect(budgetFit({ budgetRange: '101-200', budgetScope: 'total', quantity: '51-200' })?.mensagem)
      .toMatch(/^No total da ação, essa verba deixa cerca de .* por pessoa para 51–200 pessoas\.$/);
    expect(budgetFit({ budgetRange: 'ate-25', quantity: 'ate-50' })?.mensagem)
      .toMatch(/^Com essa verba, a peça fica em torno de .* por pessoa — cabe para até 50 pessoas\.$/);
    expect(budgetFit({ budgetRange: '51-100' })?.mensagem).toMatch(/^Com essa verba, a peça fica/);
  });
});
