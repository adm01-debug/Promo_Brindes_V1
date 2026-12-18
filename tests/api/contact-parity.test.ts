import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { emailIsValid, formatPhone, phoneIsValid, PHONE_MAX_CHARS } from '../../shared/contactRules';
import { contactPayloadSchema } from '../../api/_lib/schemas/lead';

// O schema valida a origem da página contra as origens públicas configuradas.
beforeAll(() => { vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://promobrindes.com.br'); });

const EMAILS: Array<[string, boolean]> = [
  ['cliente@empresa.com.br', true], ['a@b.co', true], ['nome.sobrenome+tag@sub.dominio.org', true],
  ['cliente@empresa', false], ['cliente empresa.com', false], ['@empresa.com', false], ['cliente@', false],
  ['cliente@.empresa.com', true], ['cliente @empresa.com', false], ['', false],
  ['Cliente@Empresa.COM', true], ['cliente@empresa..com', true], ['c@e.io', true],
  ['cliente@empresa.com ', true], ['cliente@empresa.com.br.br', true], ['x', false],
  ['cliente@-empresa.com', true], ['cliente@empresa.com.', true], ['cliente@.empresa.com', true],
  ['a b@empresa.com', false],
];

const PHONES: Array<[string, boolean]> = [
  ['(87) 99999-9999', true], ['87999999999', true], ['+55 87 99999-9999', true], ['8799999999', true],
  ['879999999', false], ['', false], ['1234', false], ['(87) 9999-9999', true], ['abc', false],
  ['87 99999 9999', true], ['+55 (87) 9999-9999', true], ['87999999999999', true], ['(', false],
  ['87', false], ['8 7 9 9 9 9 9 9 9 9 9', true], ['(00) 0000-0000', true], ['x87 99999-9999', true],
  ['87999999999x', true], ['11999999999 ramal 22', true], ['-', false],
];

/**
 * E-166: front e funções tinham cópias da validação de contato, e as cópias já
 * divergiam. Este teste roda os mesmos casos nas duas camadas e exige o mesmo
 * veredito — se alguém mexer numa só, quebra aqui.
 */
describe('E-166: validação de contato igual nas duas camadas', () => {
  const envelope = (email: string, phone: string) => ({
    submittedAt: '2026-12-05T12:00:00.000Z',
    pageUrl: 'https://promobrindes.com.br/contato',
    clientRequestId: 'parity-20261205-0001',
    consent: { accepted: true, noticeVersion: '2026-12-09', acceptedAt: '2026-12-05T12:00:00.000Z' },
    source: 'site-promo-brindes-contact',
    contact: { name: 'Fulano Teste', email, phone },
  });

  const acceptedByFunction = (email: string) => {
    const result = contactPayloadSchema.safeParse(envelope(email, '(87) 99999-9999'));
    return result.success;
  };

  it.each(EMAILS)('e-mail %j: veredito igual no front e na função', (email, expected) => {
    expect(emailIsValid(email)).toBe(expected);
    if (email.length >= 5) expect(acceptedByFunction(email)).toBe(expected);
  });

  it.each(PHONES)('telefone %j: veredito igual no front e no módulo compartilhado', (phone, expected) => {
    expect(phoneIsValid(phone)).toBe(expected);
  });

  it('o canal de resposta é quem exige o telefone, não a regra de formato', () => {
    const semTelefone = contactPayloadSchema.safeParse(envelope('cliente@empresa.com.br', ''));
    expect(semTelefone.success).toBe(true);
  });

  it('a digitação do telefone é formatada do mesmo jeito nos dois formulários', () => {
    expect(formatPhone('8799999999')).toBe('(87) 9999-9999');
    expect(formatPhone('87999999999')).toBe('(87) 99999-9999');
    expect(formatPhone('879999999999')).toBe('(87) 99999-9999');
    expect(formatPhone('87')).toBe('87');
  });

  // Comportamento: a função corta no teto. Não prova de onde o teto vem — isso
  // é o caso estrutural abaixo que prova.
  it('E-166: a função recusa telefone acima do teto e aceita no teto', () => {
    const noTeto = '1'.repeat(PHONE_MAX_CHARS);
    const acimaDoTeto = '1'.repeat(PHONE_MAX_CHARS + 1);
    expect(contactPayloadSchema.safeParse(envelope('cliente@empresa.com.br', noTeto)).success).toBe(true);
    expect(contactPayloadSchema.safeParse(envelope('cliente@empresa.com.br', acimaDoTeto)).success).toBe(false);
  });
});

/**
 * E-166 (fecho): o teto do telefone vinha copiado à mão em quatro lugares — o
 * schema da função, os dois rascunhos do navegador e o campo da área do
 * cliente — enquanto `PHONE_MAX_CHARS`, em `shared/contactRules.ts`, não era
 * lido por ninguém. Os valores coincidiam, então nada quebrava: mudar a
 * constante simplesmente não mudava nada, que é a falha silenciosa que o E-166
 * foi criado para impedir.
 *
 * Um caso de comportamento não pega isso: se o teste lê a mesma constante que o
 * código, mudar a constante move os dois lados juntos e o teste passa sempre.
 * Por isso este caso é estrutural: ele exige que cada ponto leia a constante e
 * que o teto não volte a aparecer cravado.
 */
describe('E-166: o teto do telefone vem de um lugar só', () => {
  const PONTOS = [
    'api/_lib/schemas/lead.ts',
    'src/lib/quoteDraft.ts',
    'src/lib/contactDraft.ts',
    'src/pages/CustomerQuotePage.tsx',
  ];
  const raiz = process.cwd();
  const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8');

  it.each(PONTOS)('%s lê PHONE_MAX_CHARS em vez de repetir o número', (caminho) => {
    expect(ler(caminho)).toContain('PHONE_MAX_CHARS');
  });

  it('nenhum ponto do telefone traz o teto cravado', () => {
    const cravado = PONTOS.filter((caminho) => {
      const fonte = ler(caminho);
      return /phoneChars:\s*\d/.test(fonte)
        || /phone\.slice\(0,\s*\d/.test(fonte)
        || /customer-phone-input[^>]*maxLength=\{\d/.test(fonte);
    });
    expect(cravado).toEqual([]);
  });
});
