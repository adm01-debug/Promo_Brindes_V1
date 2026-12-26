import { describe, expect, it } from 'vitest';
import { MAGAZINE_MODELS, magazineNameError } from './magazines';

describe('textos da revista na conta', () => {
  it('pede o nome e nomeia os modelos com acento', () => {
    expect(magazineNameError('  ')).toBe('Dê um nome para a revista.');
    expect(magazineNameError('x'.repeat(500))).toMatch(/^O nome da revista vai até \d+ caracteres\.$/);
    expect(MAGAZINE_MODELS.find((modelo) => modelo.id === 'grade')?.label).toBe('Grade de catálogo');
  });
});
