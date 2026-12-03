import { describe, expect, it } from 'vitest';
import { contactFieldErrors } from './serverFieldErrors';

describe('contactFieldErrors (E-034/E-035)', () => {
  it('mapeia só os campos de contato conhecidos, mantendo o primeiro recado de cada um', () => {
    expect(contactFieldErrors([
      { field: 'contact.email', code: 'invalid_format', message: 'Informe um e-mail válido.' },
      { field: 'contact.email', code: 'out_of_range', message: 'outro' },
      { field: 'items[0].quantity', code: 'out_of_range', message: 'O campo items[0].quantity é inválido.' },
      { field: 'contact.responseChannel', code: 'invalid_value', message: 'canal' },
      { field: 'contact.name', code: 'required', message: 'O campo nome deve ter entre 2 e 100 caracteres.' },
    ], ['name', 'email', 'phone'] as const)).toEqual({
      email: 'Informe um e-mail válido.',
      name: 'O campo nome deve ter entre 2 e 100 caracteres.',
    });
  });
});
