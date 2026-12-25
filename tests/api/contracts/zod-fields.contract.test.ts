import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fieldsFromZodError, zodFieldPath } from '../../../api/_lib/schemas/zodFields.js';

/**
 * E-004: o tradutor único de falha do Zod para `fields[]` do envelope 422.
 *
 * Antes de existir, cada endpoint que validava por schema inventava o seu:
 * `validatedHandler` e `ideas` achatavam os nove códigos de `FieldIssueCode` em
 * `invalid_value`, `briefing-assets` descartava `issues` inteiro e `kit-ai`
 * mandava só a primeira mensagem num 400. O que este arquivo garante é a
 * distinção que o enum existe para fazer — e ela não pode vir do texto da
 * mensagem do Zod, que é tradução e muda de versão para versão.
 */

const schema = z.looseObject({
  nome: z.string().min(2),
  idade: z.number().min(18),
  email: z.email(),
  id: z.uuid(),
  tipo: z.enum(['a', 'b']),
  ativo: z.boolean(),
  tags: z.array(z.string()).min(1),
  itens: z.array(z.looseObject({ q: z.number().min(1) })),
});

function fieldsFor(body: unknown) {
  const parsed = schema.safeParse(body);
  if (parsed.success) throw new Error('o corpo devia ter sido recusado');
  return fieldsFromZodError(parsed.error, body);
}

function codeOf(body: unknown, field: string): string | undefined {
  return fieldsFor(body).find((issue) => issue.field === field)?.code;
}

const VALIDO = {
  nome: 'Ana', idade: 30, email: 'ana@empresa.com.br',
  id: '11111111-1111-4111-8111-111111111111', tipo: 'a' as const, ativo: true,
  tags: ['x'], itens: [{ q: 1 }],
};

describe('zodFieldPath', () => {
  it('escreve índice de lista em colchete, como o fluxo de lead', () => {
    expect(zodFieldPath(['items', 0, 'quantity'])).toBe('items[0].quantity');
    expect(zodFieldPath(['contact', 'email'])).toBe('contact.email');
    expect(zodFieldPath(['items', 3])).toBe('items[3]');
    expect(zodFieldPath([])).toBe('');
  });
});

describe('fieldsFromZodError: código por campo (E-004)', () => {
  it('chave que não veio é `required`, qualquer que seja o tipo esperado', () => {
    const { nome: _n, idade: _i, tags: _t, ...semTres } = VALIDO;
    const fields = fieldsFor(semTres);
    expect(fields.map((issue) => [issue.field, issue.code]).sort()).toEqual([
      ['idade', 'required'], ['nome', 'required'], ['tags', 'required'],
    ]);
  });

  it('tipo trocado é `invalid_type`, não `required`', () => {
    expect(codeOf({ ...VALIDO, nome: 42 }, 'nome')).toBe('invalid_type');
    expect(codeOf({ ...VALIDO, idade: '30' }, 'idade')).toBe('invalid_type');
    expect(codeOf({ ...VALIDO, ativo: 'sim' }, 'ativo')).toBe('invalid_type');
    expect(codeOf({ ...VALIDO, tags: 'x' }, 'tags')).toBe('invalid_type');
  });

  it('valor vazio é `empty`, mesmo quando o Zod recusa por formato ou tamanho', () => {
    // `''` recusado por `min(2)` e `''` recusado por `z.email()` dão códigos de
    // issue diferentes no Zod; para o contrato, os dois são campo vazio.
    expect(codeOf({ ...VALIDO, nome: '' }, 'nome')).toBe('empty');
    expect(codeOf({ ...VALIDO, email: '' }, 'email')).toBe('empty');
    expect(codeOf({ ...VALIDO, email: '   ' }, 'email')).toBe('empty');
    expect(codeOf({ ...VALIDO, tags: [] }, 'tags')).toBe('empty');
    expect(codeOf({ ...VALIDO, nome: null }, 'nome')).toBe('empty');
  });

  it('número abaixo do mínimo é `below_minimum`; texto curto demais é `out_of_range`', () => {
    expect(codeOf({ ...VALIDO, idade: 12 }, 'idade')).toBe('below_minimum');
    expect(codeOf({ ...VALIDO, nome: 'A' }, 'nome')).toBe('out_of_range');
  });

  it('formato errado é `invalid_format`; valor fora da lista é `invalid_value`', () => {
    expect(codeOf({ ...VALIDO, email: 'nao-e-email' }, 'email')).toBe('invalid_format');
    expect(codeOf({ ...VALIDO, id: '../segredo' }, 'id')).toBe('invalid_format');
    expect(codeOf({ ...VALIDO, tipo: 'z' }, 'tipo')).toBe('invalid_value');
  });

  it('nomeia o campo dentro de lista com índice', () => {
    expect(codeOf({ ...VALIDO, itens: [{ q: 0 }] }, 'itens[0].q')).toBe('below_minimum');
    expect(codeOf({ ...VALIDO, itens: [{ q: 1 }, { q: 'dois' }] }, 'itens[1].q')).toBe('invalid_type');
    expect(codeOf({ ...VALIDO, itens: [{}] }, 'itens[0].q')).toBe('required');
  });

  it('usa `fallbackField` quando o issue aponta para a raiz do corpo', () => {
    const parsed = schema.safeParse(null);
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const fields = fieldsFromZodError(parsed.error, null, 'corpo');
    expect(fields).toEqual([{ field: 'corpo', code: 'empty', message: expect.any(String) }]);
  });

  it('todo código emitido pertence ao enum de `FieldIssueCode`', () => {
    const PERMITIDOS = new Set([
      'required', 'invalid_type', 'invalid_format', 'invalid_value',
      'out_of_range', 'below_minimum', 'duplicate', 'empty', 'consent_required',
    ]);
    const corpos: unknown[] = [
      {}, null, [], 'texto', 42,
      { ...VALIDO, nome: 42 }, { ...VALIDO, nome: '' }, { ...VALIDO, nome: 'A' },
      { ...VALIDO, idade: 12 }, { ...VALIDO, idade: '30' },
      { ...VALIDO, email: 'x' }, { ...VALIDO, id: 'x' }, { ...VALIDO, tipo: 'z' },
      { ...VALIDO, tags: [] }, { ...VALIDO, tags: [1] },
      { ...VALIDO, itens: [{ q: 0 }] }, { ...VALIDO, itens: 'x' },
    ];
    for (const corpo of corpos) {
      for (const issue of fieldsFor(corpo)) {
        expect(PERMITIDOS.has(issue.code), `${issue.field} saiu com ${issue.code}`).toBe(true);
        expect(issue.field).not.toBe('');
        expect(typeof issue.message).toBe('string');
      }
    }
  });

  it('não repete o mesmo par campo+código', () => {
    const fields = fieldsFor({ ...VALIDO, itens: [{ q: 0 }, { q: 0 }] });
    const chaves = fields.map((issue) => `${issue.field}:${issue.code}`);
    expect(new Set(chaves).size).toBe(chaves.length);
  });
});
