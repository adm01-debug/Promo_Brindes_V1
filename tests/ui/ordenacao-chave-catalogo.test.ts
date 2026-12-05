import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  isPublicCatalogKey,
  resolveCatalogApiKey,
  resolveCatalogOrigin,
  resolveCatalogResource,
} from '../../shared/catalogAccess.js';
import { resolveProductResource, resolvePublicApiKey } from '../../src/lib/catalog';

const anonJwt = (() => {
  const payload = Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url');
  return `eyJhbGciOiJIUzI1NiJ9.${payload}.assinatura-falsa`;
})();
const publishable = 'sb_publishable_chave-publica-de-teste';

describe('E-169 / ordem unica da chave do catalogo', () => {
  it('as tres camadas leem a mesma chave, nas mesmas ordens', () => {
    const scenarios = [
      { env: { CATALOG_SUPABASE_PUBLISHABLE_KEY: publishable }, expected: publishable },
      { env: { VITE_SUPABASE_PUBLISHABLE_KEY: anonJwt }, expected: anonJwt },
      {
        env: { CATALOG_SUPABASE_PUBLISHABLE_KEY: publishable, VITE_SUPABASE_PUBLISHABLE_KEY: anonJwt },
        expected: publishable,
      },
      { env: {}, expected: '' },
    ];

    for (const { env, expected } of scenarios) {
      expect(resolveCatalogApiKey(env)).toBe(expected);
      expect(resolvePublicApiKey(env.CATALOG_SUPABASE_PUBLISHABLE_KEY ?? env.VITE_SUPABASE_PUBLISHABLE_KEY)).toBe(
        expected,
      );
    }
  });

  it('chave secreta nunca e aceita, venha de qual variavel vier', () => {
    const secret = 'sb_secret_vazamento';
    expect(resolveCatalogApiKey({ CATALOG_SUPABASE_PUBLISHABLE_KEY: secret })).toBe('');
    expect(resolveCatalogApiKey({ VITE_SUPABASE_PUBLISHABLE_KEY: secret })).toBe('');
    expect(resolvePublicApiKey(secret)).toBe('');
    expect(isPublicCatalogKey(secret)).toBe(false);
  });

  it('recursos e origem seguem a mesma regra em todas as camadas', () => {
    expect(resolveCatalogResource('v_products_public')).toBe('v_products_public');
    expect(resolveProductResource('v_products_public')).toBe('v_products_public');
    expect(resolveCatalogResource('outra_coisa')).toBe('v_site_products_public');
    expect(resolveProductResource('outra_coisa')).toBe('v_site_products_public');

    const fallback = 'https://www.promobrindes.com.br';
    expect(resolveCatalogOrigin({ VITE_PUBLIC_URL: 'https://preview.exemplo.com/x' }, fallback)).toBe(
      'https://preview.exemplo.com',
    );
    expect(resolveCatalogOrigin({ SITE_PUBLIC_ORIGIN: 'https://staging.exemplo.com' }, fallback)).toBe(
      'https://staging.exemplo.com',
    );
    expect(resolveCatalogOrigin({ VITE_PUBLIC_URL: 'http://inseguro.exemplo.com' }, fallback)).toBe(fallback);
  });

  it('nenhuma camada mantem leitura propria das variaveis do catalogo', () => {
    const offenders = [
      'api/_lib/catalogValidation.ts',
      'api/_lib/publicProductPage.ts',
      'api/sitemap.ts',
      'src/lib/catalog.ts',
    ];
    for (const file of offenders) {
      const source = readFileSync(file, 'utf8');
      const directReads = source.match(/process\.env\.(VITE_SUPABASE_PUBLISHABLE_KEY|CATALOG_SUPABASE_PUBLISHABLE_KEY)/g);
      expect(directReads, file + ' le a chave diretamente').toBeNull();
      expect(source, file + ' deve importar shared/catalogAccess').toContain('catalogAccess');
    }
  });
});
