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
  },
});
