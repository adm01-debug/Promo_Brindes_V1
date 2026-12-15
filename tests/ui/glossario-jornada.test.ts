import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * E-151: glossario fixado — selecao = a lista de produtos; briefing = o
 * formulario enviado; orcamento = a solicitacao enviada pelo cliente;
 * proposta = o documento que o time prepara em resposta (D1, 01/12/2026:
 * "o documento do time: 'proposta'" — QuoteDrawer.tsx passa a usar esse
 * termo, em vez de tratar "orcamento" como sinonimo do documento de volta).
 * As telas da jornada nao podem mais tratar os termos como sinonimos.
 */
const glossary: Array<[string, RegExp, string]> = [
  ['src/components/Layout.tsx', /monte sua seleção e envie o briefing/i, 'Layout deve falar selecao + briefing'],
  ['src/pages/QuotePage.tsx', /Enviar briefing/, 'QuotePage deve ter titulo "Enviar briefing"'],
  // N-014: a confirmacao saiu da QuotePage para a rota propria do recibo.
  ['src/pages/QuoteSentPage.tsx', /Preparamos seu orçamento/, 'o retorno ao cliente e o orcamento'],
  ['src/components/QuoteDrawer.tsx', /prepara uma proposta/i, 'Drawer deve fechar a jornada na proposta (D1)'],
  ['src/pages/HomePage.tsx', /Receba o orçamento/, 'HomePage deve anunciar o orcamento'],
  ['src/lib/quoteRequest.ts', /receber um orçamento desta seleção/i, 'a mensagem enviada a curadoria pede orcamento'],
  ['src/lib/customerAccount.ts', /Recebemos seu briefing/, 'o andamento da conta fala do briefing recebido'],
  ['src/pages/CustomerQuotePage.tsx', /Recebemos seu briefing/, 'o historico vazio fala do briefing recebido'],
  ['src/components/ContextualFaq.tsx', /recebe um orçamento feito/i, 'a explicacao de preco termina no orcamento'],
];

const banned: Array<[string, RegExp, string]> = [
  ['src/pages/QuotePage.tsx', /Solicitar orçamento/, '"solicitar orcamento" como rotulo de envio'],
  ['src/pages/QuotePage.tsx', /Seleção para cotação/, '"selecao para cotacao" como nome da lista'],
  ['src/pages/QuotePage.tsx', /proposta personalizada|proposta real/i, '"proposta" como sinonimo de orcamento'],
  ['src/components/Layout.tsx', /peça uma proposta/i, '"peca uma proposta" no rodape'],
  ['src/lib/customerAccount.ts', /Recebemos sua solicitação/, '"solicitacao" no andamento da conta'],
  ['src/pages/CustomerQuotePage.tsx', /Recebemos a solicitação/, '"solicitacao" no historico vazio'],
  ['src/components/ContextualFaq.tsx', /recebe uma proposta/i, '"proposta" como sinonimo de orcamento na FAQ'],
  ['src/lib/quoteRequest.ts', /receber uma proposta/i, '"proposta" na mensagem enviada a curadoria'],
];

describe('E-151 · glossario da jornada', () => {
  it('cada tela usa o termo combinado', () => {
    for (const [file, pattern, message] of glossary) {
      expect(readFileSync(file, 'utf8'), message).toMatch(pattern);
    }
  });

  it('nenhuma tela da jornada volta a usar sinonimo', () => {
    for (const [file, pattern, message] of banned) {
      expect(readFileSync(file, 'utf8'), `${file}: ${message}`).not.toMatch(pattern);
    }
  });
});
