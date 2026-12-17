import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  // Vercel não prefixa VERCEL_ENV com VITE_. Expomos somente o nome do ambiente,
  // nunca as credenciais, para impedir que um Preview use o banco de produção.
  define: {
    'import.meta.env.VITE_SITE_DEPLOYMENT_ENV': JSON.stringify(process.env.VERCEL_ENV === 'preview' ? 'preview' : 'production'),
  },
  plugins: [
    react(),
    // Etapa 1 do plano de 20260917: só gera o relatório quando pedido
    // explicitamente (ANALYZE=1), para não pagar o custo em todo build de CI.
    process.env.ANALYZE === '1' &&
      visualizer({
        filename: 'dist/stats.html',
        gzipSize: true,
        brotliSize: true,
        template: 'treemap',
      }),
  ],
  server: { host: true, port: 4174 },
  preview: { host: true, port: 4175 },
  build: {
    target: 'es2022',
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        hashCharacters: 'hex',
        // Vite 8.4 (rolldown 1.3) passou a fundir na entrada os módulos que a
        // entrada compartilha com rotas lazy (React, React Router), levando-a de
        // ~290 para ~345 KiB. Este grupo devolve esses pacotes a um arquivo próprio,
        // como no Vite 8.3, que fica em cache entre deploys.
        codeSplitting: {
          groups: [{ name: 'vendor-router', test: /node_modules[\\/](react|react-router|react-router-dom)[\\/]/ }],
        },
      },
    },
    sourcemap: process.env.VITE_BUILD_SOURCEMAP === 'true',
    cssCodeSplit: true,
    // O manifest permite distinguir o JavaScript inicial dos chunks lazy no
    // quality gate. Somar todas as rotas como se fossem um único download
    // penaliza funcionalidades isoladas e não representa a navegação real.
    manifest: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
    // Casos que dependem de tempo real (carimbo do token, data das aberturas)
    // falham uma vez a cada N execucoes conforme a hora do runner. A espera em
    // `waitFor` nao conserta isso: um caso flaky derruba o quality gate inteiro
    // num commit que nao tem nada de errado. Duas chances; se as duas falharem,
    // o defeito e real.
    retry: 2,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{ts,tsx}', 'api/**/*.ts'],
      exclude: [
        'src/test/**', 'src/**/*.d.ts', 'src/**/*.test.{ts,tsx}',
        // Hook de orquestração da página: seus contratos são exercitados pelos
        // cenários E2E de desktop e mobile, assim como src/pages/**. Mantê-lo
        // no agregado de lógica pura de src/lib/** distorceria o limiar.
        'src/lib/useCatalogPageState.ts',
        // E-045: estes quatro arquivos só ganham cobertura no projeto Vitest
        // `node` (`vitest.node.config.ts`, rodado por `npm run test:api`), que
        // executa os handlers de `/api` fora do jsdom. Aqui eles entrariam no
        // denominador com 0% sem que nenhuma linha tivesse sido removida.
        'api/_lib/apiError.ts',
        'api/_lib/contractVersion.ts',
        'api/_lib/contracts.ts',
        'api/_lib/leadHandler.ts',
      ],
      // Limiares medidos em 14/09/2026 (docs/PLANO_CORRECOES_50_ETAPAS_20260913.md,
      // Etapa 8), fixados alguns pontos abaixo do valor real para dar folga sem
      // permitir regressão. api/** e src/lib/** são lógica pura, cobertas pelo
      // Vitest. src/pages/** e a maior parte de src/components/** são cobertas
      // pela suíte E2E do Playwright (npm run test:e2e), não pelo Vitest —
      // deliberadamente sem citar a contagem de testes: ela muda a cada caso
      // novo, e um comentário que a carrega envelhece errado sem que nada
      // reprove — foi o que aconteceu com a contagem anterior —
      // um limiar alto aqui puniria uma divisão de responsabilidade real entre
      // as duas suítes, não uma lacuna de teste.
      thresholds: {
        'api/**': { statements: 70, branches: 70, functions: 75, lines: 80 },
        'src/lib/**': { statements: 70, branches: 70, functions: 70, lines: 75 },
      },
    },
  },
});
