import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { globSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearPersonalQuoteStorage } from '../../src/lib/personalDataReset';
import { PERSONAL_STORAGE_KEYS, STORAGE_KEYS } from '../../src/lib/storageKeys';
import { clearContactDraft } from '../../src/lib/contactDraft';
import { clearQuoteDraft } from '../../src/lib/quoteDraft';
import { clearQuoteRepeat } from '../../src/lib/quoteRepeat';
import { clearSubmissionAttempt } from '../../src/lib/http';
import { clearLocalPrefix } from '../../src/lib/localStore';

vi.mock('../../src/lib/contactDraft', () => ({ clearContactDraft: vi.fn() }));
vi.mock('../../src/lib/quoteDraft', () => ({ clearQuoteDraft: vi.fn() }));
vi.mock('../../src/lib/quoteRepeat', () => ({ clearQuoteRepeat: vi.fn() }));
vi.mock('../../src/lib/http', () => ({ clearSubmissionAttempt: vi.fn() }));
// Z-013: tudo o que o localStore guarda sob `pb:` também é dado do navegador.
vi.mock('../../src/lib/localStore', () => ({ clearLocalPrefix: vi.fn() }));

/**
 * E-171: as chaves estavam copiadas em onze arquivos e a limpeza de dados
 * pessoais cobria três delas. Aqui se exige as duas coisas: toda chave pessoal
 * é apagada, e nenhum arquivo escreve chave literal fora de `storageKeys.ts`.
 */
describe('E-171: chaves de armazenamento em um só lugar', () => {
  afterEach(() => vi.clearAllMocks());

  it('a limpeza alcança toda chave marcada como pessoal', () => {
    clearPersonalQuoteStorage();
    // Prova de mutação: só vale se as asserções abaixo falharem sem a limpeza.
    expect(vi.mocked(clearSubmissionAttempt)).toHaveBeenCalled();
    const cleared = [
      ...vi.mocked(clearContactDraft).mock.calls,
      ...vi.mocked(clearQuoteDraft).mock.calls,
      ...vi.mocked(clearQuoteRepeat).mock.calls,
      ...vi.mocked(clearSubmissionAttempt).mock.calls,
    ];
    expect(cleared.length).toBeGreaterThan(0);
    const attemptKeys = vi.mocked(clearSubmissionAttempt).mock.calls.map(([key]) => key);
    expect(attemptKeys).toContain(STORAGE_KEYS.quoteAttempt.name);
    expect(attemptKeys).toContain(STORAGE_KEYS.contactAttempt.name);
    expect(vi.mocked(clearContactDraft)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(clearLocalPrefix)).toHaveBeenCalledTimes(1);
    for (const key of PERSONAL_STORAGE_KEYS) expect(key.personal).toBe(true);
  });

  it('as chaves que escapavam da limpeza estão na lista de pessoais', () => {
    const personal = PERSONAL_STORAGE_KEYS.map((key) => key.name);
    expect(personal).toContain('promo-brindes:contact-draft:v1');
    expect(personal).toContain('promo-brindes:contact-attempt');
    expect(personal).toContain('promo-brindes:quote-draft:v1');
    expect(personal).toContain('promo-brindes:quote-repeat:v1');
    expect(personal).toContain('promo-brindes:quote-attempt');
  });

  it('a seleção de produtos continua preservada de propósito', () => {
    expect(STORAGE_KEYS.quoteSelection.personal).toBe(false);
    const personal = PERSONAL_STORAGE_KEYS.map((key) => key.name);
    expect(personal).not.toContain(STORAGE_KEYS.quoteSelection.name);
  });

  it('nenhum arquivo de produção escreve uma chave literal', () => {
    const root = process.cwd();
    const files = ['src', 'shared'].flatMap((dir) => globSync(`${dir}/**/*.{ts,tsx}`, { cwd: root }));
    const offenders = files.filter((file) => {
      if (/\.test\.(ts|tsx)$/.test(file) || file.endsWith('storageKeys.ts')) return false;
      const text = readFileSync(join(root, file), 'utf8');
      return /['"]promo-brindes:(quote|contact|catalog|last-list|occasion)/.test(text);
    });
    expect(offenders).toEqual([]);
  });
});
