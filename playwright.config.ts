import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT || 4175);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // A suíte usa rotas lazy, imagens e dois viewports. Dois workers mantêm os
  // tempos determinísticos no CI sem criar falsos negativos por saturação.
  workers: 2,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
    : 'list',
  // #849: o padrão do Playwright para espera de asserção é 5 s, e a suíte roda
  // um worker num runner de 4 GB com rotas lazy — o mesmo teste passa em 2 s
  // numa máquina rápida e estoura em 14 s no runner. No CI, dos 5 testes
  // reprovados, 3 eram `Timeout: 5000ms` e 2 `click` estourando os 30 s do
  // teste; o conjunto mudava a cada execução. 15 s dá folga sem esconder
  // regressão: esperar não muda o que a asserção aceita, só por quanto tempo.
  expect: { timeout: 15000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: {
    // Z-060: a flag entra no preview do e2e para o modo continuo do celular
    // ser exercitado; no desktop a paginacao numerada continua igual.
    // Z-277: `VITE_IDEAS_AI` entra para o e2e da tela "Me dá uma ideia" provar
    // o caminho do formulário até o resultado; sem a flag a rota cai no 404.
    // Z-091: idem para `VITE_QUIZ_V2` — o e2e do quiz percorre as seis telas e
    // prova que a escala respondida vira filtro de quantidade mínima no catálogo.
    command: `VITE_SITE_SUPABASE_URL=https://xlzmclcjdncjfdrjxclt.supabase.co VITE_SITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_playwright_test VITE_CUSTOMER_ADJUSTMENTS_ENABLED=true VITE_QUOTE_DECISION_GROUPS_ENABLED=true VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED=true VITE_QUOTE_REQUEST_ENDPOINT=/api/quote-requests VITE_CATALOGO_CONTINUO=on VITE_IDEAS_AI=true VITE_QUIZ_V2=on VITE_TRENDS_FEED=true VITE_SWIPE=on npm run build && npm run preview -- --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    // Em paralelo, use PLAYWRIGHT_PORT=4176 (ou outro valor) para isolar cada
    // execução. Reaproveitar um preview desconhecido mascara o build testado.
    reuseExistingServer: false,
  },
  projects: [
    // Os specs `.mobile.spec.ts` só fazem sentido no viewport de celular: rodá-los
    // no desktop media uma tela que ninguém vê e cobrava comportamento mobile de
    // uma janela larga (duelo, bandeja, gesto), o que mantinha o `npm run check`
    // vermelho por motivo que não é defeito do site.
    { name: 'desktop-chromium', testIgnore: /\.mobile\.spec\.ts$/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
    { name: 'desktop-firefox', testIgnore: /\.mobile\.spec\.ts$/, use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', testIgnore: /\.mobile\.spec\.ts$/, use: { ...devices['Desktop Safari'] } },
    // N-190: tablet na vertical e celular na horizontal. Cada perfil roda só
    // e2e/viewports.spec.ts (largura e navegação), para não dobrar o tempo de CI.
    { name: 'tablet-chromium', testMatch: /viewports\.spec\.ts$/, use: { ...devices['Galaxy Tab S4'] } },
    { name: 'mobile-landscape-chromium', testMatch: /viewports\.spec\.ts$/, use: { ...devices['Pixel 7 landscape'] } },
  ],
});
