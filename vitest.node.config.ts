import { defineConfig } from 'vitest/config';

/**
 * E-045: projeto `node` para os testes que rodam a API de verdade.
 * `tests/api/**` carrega os handlers de `/api` e suas dependências de servidor;
 * o ambiente jsdom da configuração principal mascarava `Buffer`, `crypto` e
 * `Request`/`Response` como se fossem do navegador. Nada aqui depende do DOM.
 */
export default defineConfig({
  test: {
    include: ['tests/api/**/*.test.ts'],
    environment: 'node',
    globals: true,
    fileParallelism: true,
    // E-045: a cobertura de `api/**` é medida aqui, junto dos testes que
    // executam os handlers. Antes, estes arquivos centrais saíam do
    // denominador e o gate não via nenhuma linha deles.
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['api/**/*.ts'],
      thresholds: {
        'api/**': { statements: 70, branches: 70, functions: 75, lines: 80 },
      },
    },
  },
});
