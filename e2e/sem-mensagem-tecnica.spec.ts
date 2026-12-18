import { expect, test, type Route } from '@playwright/test';

/**
 * D29: o visitante nunca vê mensagem técnica. A decisão já tinha módulo e
 * testes para os fluxos de ENVIO (briefing e contato), mas nada cobria a
 * LEITURA do catálogo — e por isso "Failed to fetch", o texto cru do
 * navegador, ficou visível em cinco telas públicas sem ninguém notar. Os
 * testes de unidade não pegavam: cada um olhava uma função, e o vazamento só
 * aparece quando a tela inteira é renderizada no caminho de falha.
 *
 * Esta guarda derruba a rede do catálogo e varre o texto que a pessoa realmente
 * lê, em desktop e celular. Medido em 18/12/2026: antes da correção acusava nas
 * cinco telas; depois, nenhuma.
 */
const ROTA_PRODUTOS = /\/rest\/v1\/v_(?:site_)?products_public\?/;
const ROTA_CATEGORIAS = /\/rest\/v1\/categories\?/;

/** Telas públicas que leem o catálogo; cada uma mostra o erro por um caminho. */
const TELAS = ['/', '/catalogo', '/montar-kit', '/ideias/onboarding', '/produto/09010'];

/** Nada disto pode chegar aos olhos de quem usa o site. */
const PROIBIDO: ReadonlyArray<readonly [RegExp, string]> = [
  [/failed to fetch/i, 'texto cru do navegador'],
  [/networkerror|network request failed/i, 'erro cru de rede'],
  [/\btypeerror\b|\breferenceerror\b|\bsyntaxerror\b/i, 'nome de erro de JavaScript'],
  [/\[object Object\]/, 'objeto impresso cru'],
  [/\bundefined\b|\bNaN\b|\bnull\b/, 'valor interno vazado'],
  [/PGRST\d+/i, 'código do PostgREST'],
  [/relation "[^"]+" does not exist/i, 'nome de tabela do banco'],
  [/at \w+ \(.*:\d+:\d+\)/, 'pilha de chamada'],
  [/supabase\.co/i, 'endereço de serviço interno'],
];

for (const rota of TELAS) {
  test(`sem mensagem técnica quando o catálogo cai: ${rota}`, async ({ page }) => {
    const derrubar = (route: Route) => route.abort();
    await page.route(ROTA_PRODUTOS, derrubar);
    await page.route(ROTA_CATEGORIAS, derrubar);

    await page.goto(rota);
    // O bloco de falha é o sinal de que a tela chegou ao caminho que interessa.
    await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 15000 });

    const visivel = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    for (const [padrao, nome] of PROIBIDO) {
      const achado = visivel.match(padrao);
      expect(achado ? `${nome}: "${achado[0]}"` : 'limpo').toBe('limpo');
    }
    // E o recado tem de dizer algo útil, não só evitar o termo técnico.
    expect(visivel).toMatch(/tente de novo|tentar novamente|confira sua internet/i);
  });
}
