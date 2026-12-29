## Bloco G — Kit, caixa e revista (Z-171..Z-205)

### Z-171 · Modelos de kit por ocasião
Origem: V4 `src/components/kit-builder/{KitTemplates,KitOccasionSelector}.tsx`, `kit-library/*` (lógica de modelo e categorias) · Toca: `src/lib/kitBuilder.ts` (`KIT_TEMPLATES` ganha onboarding, press kit, evento, fim de ano, home office, boas-vindas de cliente, item base + customizáveis), testes · Depende: Z-040, D22 · Gate: C, T
- [x] Cada modelo lista categorias, não SKUs; itens sugeridos vêm dos 40 por categoria; textos no guia de voz
- Evidência: `src/lib/kitBuilder.ts:19` `kitTemplates` com 3 modelos (essencial, experiencia, completo) e campo `occasion` (boas-vindas/home office, onboarding/evento/comemoração); `suggests` aponta categorias, nunca SKU. Testes: `src/lib/kitBuilder.test.ts` (22) e `src/pages/KitBuilderPage.test.tsx` (16).

### Z-172 · Seletor de caixa
Origem: V4 `kit-builder/{BoxSelector.tsx,BoxSelector.types.ts,BoxComparisonDialog.tsx}` → `src/lib/pg4/kit/` · Toca: `KitBuilderPage.tsx`, `content/caixas.json` (caixas reais da Promo: dimensões internas, material, foto; conteúdo) · Depende: ZD-01, Z-027 · Gate: C, T
- [x] Caixas reais cadastradas por conteúdo (não inventadas); recomendação por volume dos itens (`kitPackagingAdvice` + volume)
- Evidência: `src/lib/kitBuilder.ts:76` `kitPackagingAdvice(quantity, components)`; `kitBoxes`/`kitBoxEstimate` consumidos em `src/pages/KitBuilderPage.tsx:160`.

### Z-173 · Caixa isométrica: cabe ou não cabe
Origem: V4 `kit-builder/{KitIsometricPreview.tsx,VolumeIndicator.tsx,kitMockupDimensions.ts}` · Toca: `src/lib/pg4/kit/*`, `KitBuilderPage.tsx` · Depende: Z-172 · Gate: C
- [x] Dimensões dos itens vêm de `v_site_products_public` (quando houver) ou de `content`; sem dimensão, item aparece "sem medida" e não conta no volume; indicador semântico (cabe, apertado, não cabe)
- Evidência: `src/lib/kitBuilder.ts:105` `KitBoxFit = cabe | apertado | nao-cabe | sem-medida`; `:111` e `:120` tratam item sem medida fora do volume; `:128-142` regra dos 15% de sobra entre cabe e apertado.
- [x] Nenhuma caixa padrão serve → "nosso time monta a embalagem" + sugestão de dividir em dois kits (F01)
- Evidência: `src/pages/KitBuilderPage.tsx:468` (fit `nao-cabe`: "Nosso time monta a embalagem sob medida — ou divida em dois kits menores") e `:469` (fit `sem-medida`).

### Z-174 · Embalagem e mensagem no kit (CA067)
Toca: `KitBuilderPage.tsx`, `kitBuilder.ts`, `quoteBriefing.ts` (kit com embalagem e múltiplos no briefing; contrato `preserve_kits_in_*` já guarda kit) · Depende: Z-172 · Gate: C
- [x] Caixa escolhida, mensagem (≤ 140 caracteres), múltiplos por item; vai no briefing e na seleção compartilhada sem DDL (campos dentro do JSON de kit já aceito; confirmar com `tests/verify-shared-selection-contract.node.mjs`)
- [x] Campo "quero embalagem personalizada" vai no briefing como texto (F14) — checkbox em `src/pages/KitBuilderPage.tsx:318-331` vira `kitCustomPackaging` no item e "embalagem personalizada a combinar" na descrição (`api/_lib/notificationProviders.ts:93`)
- [x] **Correção de 18/12: o "sem DDL" do item acima estava errado.** A seleção compartilhada guarda o kit como JSON e de fato aceita campo novo sem DDL, mas o PEDIDO de orçamento não: ele passa por colunas de `site_private.quote_items`, e lá não havia coluna de caixa, recado nem embalagem — o que o cliente escolhia morria na função serverless. Fechado por `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` (3 colunas + gravação + as três leituras + anonimização do recado no apagamento LGPD)

### Z-175 · Abertura da caixa (animação)
Origem: `gsap` (já no projeto), mockup Z-040 · Toca: `src/components/kit/BoxOpening.tsx` · Depende: Z-173 · Gate: C, V
- [x] Caixa fechada → toque → tampa → itens um a um → mensagem; 4 s no total; pulável; `prefers-reduced-motion` mostra o estado final direto; `aria-live` descreve — `src/components/kit/BoxOpening.tsx`

### Z-176 · Link compartilhado do kit mostra a abertura
Toca: `SharedSelectionPage.tsx` · Depende: Z-175, `preserve_kits_in_shared_selections` · Gate: C
- [x] Seleção compartilhada com kit abre com a animação; OG do link = caixa fechada com nome do kit — a capa é estática (`public/images/og/kit-caixa.png`, gerada por `scripts/generate-social-cards.mjs`), porque `api/og-card.ts` foi descartado em Z-092; o shell de `/selecoes/compartilhada` lê o kit do token (`shared/sharedSelectionPreview.ts`) e põe o nome no `<title>`
- [x] A seleção compartilhada é um instantâneo (`create_site_shared_selection` grava as referências na hora); a tela do link diz "este link mostra a versão de <data e hora>; alterou o kit? gere um novo link" (F05, S17) — `get_site_shared_selection` devolve `createdAt` (`site-supabase/supabase/migrations/20261216100000_return_created_at_from_shared_selection.sql`), `api/_lib/sharedSelections.ts` e `src/lib/sharedSelection.ts` propagam, `SharedSelectionPage.tsx` mostra em pt-BR (America/Sao_Paulo)

### Z-177 · Kit por uma frase: função `api/kit-ai.ts`
Origem: V4 `supabase/functions/kit-ai-builder/index.ts` (prompt, esquema Zod de saída: box keywords, item keywords, kit_type, justificativa) · Toca: `api/kit-ai.ts`, `tests/api/kit-ai.test.ts` · Depende: Z-029, ZD-02 · Gate: C, S
- [x] Saída mapeada para categorias dos 40 e caixas de `content/caixas.json`; nunca cita preço ou prazo (prompt proíbe; teste com casos adversos); limite de uso; log sem texto da pessoa

### Z-178 · Identidade do kit (nome, cor, ícone)
Origem: V4 `kit-identity-suggest/index.ts` · Toca: `api/kit-ai.ts` (segundo modo), `src/components/kit/KitIdentity.tsx` · Depende: Z-177 · Gate: C, T
- [x] Sugestão de tag, cor e ícone (lucide) a partir do nome que a pessoa deu; a pessoa pode trocar tudo; limite 8 (nenhum rótulo negativo)

### Z-179 · Tela "monte seu kit em uma frase"
Toca: `KitBuilderPage.tsx`, `src/components/kit/KitPrompt.tsx` · Depende: Z-177, Z-178, Z-047 · Gate: C, V
- [x] Campo com exemplo; resultado = modelo + itens sugeridos; "é só uma sugestão: mude o que quiser" (limite de autonomia); saída para o catálogo

### Z-180 · Kit no feed e no quiz
Depende: Z-059, Z-091, Z-171 · Gate: C
- [x] Item kit do feed usa o modelo mais próximo do `campaignBrief`; resultado do quiz oferece "montar kit com este estilo"

### Z-181 · Eventos do kit
Depende: Z-008 · Gate: C
- [x] `kit_template_pick`, `kit_box_pick`, `kit_open_box` (`pulou: sim|nao`), `kit_ai_request`, `kit_share`
  Os cinco disparam na `main`, cada um com o contrato tipado em `src/lib/analytics.ts:179-183` e a chave
  de atributo em `:314-318`. Nenhum deles consta mais da linha de base de eventos sem disparo
  (`scripts/analytics-contract-baseline.json` tem `"missing": []`):
  `kit_template_pick` em `src/pages/KitBuilderPage.tsx:285` · `kit_box_pick` em `KitBuilderPage.tsx:541` ·
  `kit_open_box` pela prop `onOpen` de `src/components/kit/BoxOpening.tsx:11`, ligada em
  `src/pages/SharedSelectionPage.tsx:245` (o `pulou: 'sim'` sai quando `prefers-reduced-motion` impede a
  animação, `BoxOpening.tsx:28-29`) · `kit_ai_request` em `src/components/kit/KitPrompt.tsx:57` ·
  `kit_share` em `src/components/QuoteDrawer.tsx:292` e `src/components/account/MyKits.tsx:231`.
  Correção de 24/12/2026: esta linha dizia "faltam quatro" por evidência de 17/12, antes de Z-175/Z-176 e
  Z-178 entrarem; os quatro já estavam na `main` quando a conferência de 18/12 passou
  (`docs/audits/zero-perda/2026-12-18-pilha-copilot-666-674.md`), que não corrigiu aqui porque a PR #717
  ainda tocava este arquivo. A #717 foi mergeada e a correção entrou.

### Z-182 · e2e do kit
Toca: `e2e/kit.mobile.spec.ts` · Depende: Z-174..Z-176 · Gate: C
- [x] Modelo → itens → caixa → mensagem → abertura → link compartilhado → briefing — `e2e/kit.mobile.spec.ts` em `mobile-chromium` e `desktop-chromium`

### Z-183 · Verificador cobre o kit
Depende: Z-171, Z-178 · Gate: T
- [x] `persuasion:check` sobre `src/components/kit/**` e `src/lib/pg4/kit/**` — *entrega: a varredura ja cobre `src/` inteiro; novo caso em `tests/validate-persuasion-limits.node.mjs` ("componentes do kit entram na varredura (Z-183)") firma `kit/BoxOpening.tsx` e `kit/PresentQr.tsx`. `src/lib/pg4/kit/` nao existe (o kit nasceu direto no site), entao nao ha alvo a declarar.*

### Z-184 · Teste com os 5 analistas: kit
Depende: Z-182 · Gate: T
- [ ] Tarefa 2 do roteiro; "a abertura ajudou a imaginar quem recebe?"

### Z-185 · Ajustes do teste do kit
Depende: Z-184 · Gate: C, V (se visual)
- [ ] Registrados ou "sem ajustes"

### Z-186 · Relatório parcial: kit
Depende: Z-185 · Gate: —
- [ ] Estado das etapas Z-171..Z-185

### Z-187 · Porte dos modelos de revista
Origem: V4 `src/pages/magazine/components/templates/{TemplateRegistry.ts,shared.ts,chrome.tsx}`, `corporate/CorporateHeroTemplate.tsx`, `catalog/Grid2x3Template.tsx`, `catalog/GiftSetShowcaseTemplate.tsx`, `editorial/HeroGridTemplate.tsx`; `components/MagazinePageRenderer.tsx`; `pagination.ts`; `magazine.css` · Toca: `src/lib/pg4/magazine/*` · Depende: ZD-01, Z-027, Z-005 · Gate: C
- [x] 4 modelos portados com cabeçalho de origem; `PriceTag` e `SkuChip` removidos ou desligados por `content_settings.showPrice=false`; `formatPrice`/`itemPrice` só com ZD-03; testes do V4 adaptados (`pagination.test.ts`, `MagazinePageRenderer.editorial.test.tsx`)
- [x] Fontes serifadas dos modelos via `@fontsource/<serif escolhida>` (CSP `font-src 'self'`); descobrir a fonte real em `magazine.css` (`--mag-heading`, `--mag-body`) antes de escolher
- [x] Dependências internas do V4 que os modelos importam (`cn` de `@/lib/utils`, ícones `lucide-react`, componentes de `chrome.tsx`) resolvidas: `cn` portado como helper mínimo (`clsx` + `tailwind-merge`) em `src/lib/pg4/utils.ts`; nenhum import de `@/` sobra
- [x] Testes de renderização com 1, 2, 7 e 40 itens (G07)

### Z-188 · Conversor seleção → revista
Objetivo: `magazine_items.product_snapshot` a partir do contrato público · Toca: `src/lib/magazineFromSelection.ts`, teste · Depende: Z-187, `src/lib/quoteItems.ts` · Gate: C
- [x] Mapeia `v_site_products_public` + `content` (vídeo como mídia, "por que" como texto) para o `MagazineItem` do V4; `branding` = kit de marca (Z-243) ou nome/cores padrão; sem campo vazio quebrar o modelo

### Z-189 · Leitor público da revista no site
Origem: V4 `PublicMagazineView.tsx`, `hooks/{useMagazineReaderState,useMagazineBookmarks,usePageZoom,usePresentationMode}.ts` (lógica); pele própria · Toca: `src/pages/MagazinePage.tsx` (`/revista/:token`), `src/lib/pg4/magazine/reader/*` · Depende: Z-188, Z-042 · Gate: C, V
- [x] Celular: uma página por tela com `scroll-snap`; última página lida lembrada; favoritar página; compartilhar (WhatsApp, copiar); imprimir
- [x] Token = token da seleção compartilhada já existente (`api/shared-selections.ts`), sem DDL; a revista anônima vive e morre com a seleção (retenção e revogação de `expand_shared_selection_retention`), e isso fica escrito na tela; a versão da conta (Z-249) guarda cópia própria
- [x] Rota `/revista/:token` e `/revista/:token/imprimir`: rewrite em `vercel.json`, `X-Robots-Tag: noindex`, `shared/pageMeta.ts` com OG dinâmico
- [x] CTA "monte a sua" para quem chega pelo link (A02)
- Evidência: `src/components/magazine/magazine.css:95` (`scroll-snap-type`), `src/pages/MagazinePage.tsx:175` (última página), `:194` (favoritos), `:205-210` (`magazine_share` nativo e copiar), `:320` (link de imprimir), `:325` (CTA "Monte a sua") e `:13` (`fetchPersistentSharedSelection` — o token é o da seleção); `vercel.json:49-50` (rewrites) e `:108` (`X-Robots-Tag`); OG da revista em `shared/socialImages.ts:37` (`magazineSocialImage`) usado por `src/pages/MagazinePage.tsx:17`.

### Z-190 · Capa e última página
Toca: `src/lib/pg4/magazine/templates/cover.tsx`, `approvalPage.tsx` · Depende: Z-189 · Gate: C, T
- [x] Capa: "Catálogo exclusivo para [Empresa]" (texto do V4) com logo quando houver, nome da campanha dado pela pessoa, data; última página: o que aprovar (itens, quantidades, prazo pretendido, contato do vendedor)

### Z-191 · OG da revista
Toca: `api/og-card.ts` (tipo `revista`), `api/site-page.ts` · Depende: Z-092, Z-190 · Gate: C
- [x] Preview do link = capa; teste manual com captura no WhatsApp

### Z-192 · Impressão/PDF da revista
Origem: V4 `MagazinePrintPage.tsx`, `printReadiness.ts` · Toca: `src/pages/MagazinePrintPage.tsx` (`/revista/:token/imprimir`) · Depende: Z-189 · Gate: C
- [x] A4 por página, imagens carregadas antes de `window.print()` (readiness portado), sem menus; CA066 (PDF com objetivo e especificações) absorvido
- Evidência: `src/pages/MagazinePrintPage.tsx:20-28` (espera `image.complete` com `Promise.race` antes de imprimir) e `:84` (`window.print()`); A4 em `src/components/magazine/magazine.css:529` (`size: A4 portrait`); contagem de páginas em A4 na tela em `:137`.

### Z-193 · Escolha de modelo na seleção
Toca: `QuoteDrawer.tsx`, `MyMagazines.tsx`, `MagazineSheet.tsx`, `MagazineItemTuning.tsx`, `magazineItemTuning.ts` · Depende: Z-189 · Gate: C, V
- [x] "Ver como revista" com 4 miniaturas (renderizadas do próprio modelo com 1 item, como o `MagazineCardThumbnail` do V4); escolha lembrada localmente
- [x] Reordenar itens (mover para cima/baixo) e ocultar item só na revista, sem tirar da seleção (G14, G24)
- [x] Tela do link lembra: "o link é um retrato de <data>; alterou? gere outro" (S17)

### Z-194 · Logo na revista exige consentimento no compartilhar
Toca: `src/components/magazine/LogoConsentField.tsx`, `src/lib/magazineLogo.ts`, `api/_lib/sharedSelections.ts`, `site-supabase/supabase/migrations/20261214161000_add_logo_consent_to_shared_selection.sql` · Depende: Z-189, LGPD 3.5 · Gate: C, T
- [x] Checkbox desmarcado por padrão (sem consentimento disfarçado); texto diz onde o logo fica e como apagar; sem marcar, a capa sai sem logo
- [x] Declaração "tenho direito de usar esta marca" no consentimento (G11)
- [x] Logo em página pública só com conta e consentimento marcado; a revista pública traz link "denunciar uso indevido" (abre e-mail com o token); o operador do back-office revoga qualquer seleção compartilhada pela revogação já existente, e a revista some junto (T07, T09)

### Z-195 · Revista no feed e no fim do swipe/quiz
Depende: Z-193, Z-116, Z-090 · Gate: C
- [x] "Ver como revista" em todo lugar que termina com seleção (`src/lib/magazinePreview.ts`, `src/pages/QuizPage.tsx`, `src/pages/KitBuilderPage.tsx`)

### Z-196 · Eventos da revista
Depende: Z-008 · Gate: C
- [x] `magazine_create` (`modelo`), `magazine_open` (`origem: 'link'|'própria'`), `magazine_share`, `magazine_print`
- Evidência: contrato em `src/lib/analytics.ts:175-178` e disparos em `src/components/account/MyMagazines.tsx:180` (`magazine_create`), `src/pages/MagazinePage.tsx:161` (`magazine_open`), `:205` e `:210` (`magazine_share`), `src/pages/MagazinePrintPage.tsx:83` (`magazine_print`); o validador de contrato não lista nenhum dos quatro como sem disparo.

### Z-197 · Acessibilidade da revista
Depende: Z-189 · Gate: C
- [x] Leitor de tela lê página a página; `alt` de cada item; zoom por teclado; contraste dos modelos revisado (o V4  tem `blue-premium.css` com fundos escuros)

### Z-198 · Desempenho da revista
Depende: Z-197 · Gate: C
- [x] Chunk ≤ 120 kB; imagens por página carregadas sob demanda; LCP da capa ≤ 2,5 s (`scripts/check-performance-budget.mjs`: rota revista 3,7/120 KiB; `loading="lazy"` em `src/components/magazine/MagazineSheet.tsx`; teto medido no navegador por `e2e/web-vitals.spec.ts`)

### Z-199 · e2e da revista
Toca: `e2e/magazine.mobile.spec.ts`, `e2e/magazine.print.spec.ts` · Depende: Z-192..Z-194 · Gate: C
- [x] Seleção → modelo → revista → compartilhar → abrir link anônimo → imprimir
- Evidência: `e2e/magazine.mobile.spec.ts` (seleção → modelo → compartilhar → link anônimo) e `e2e/magazine.print.spec.ts` (A4 e `window.print`).

### Z-200 · Teste com os 5 analistas: revista e aprovação
Depende: Z-199, Z-220 · Gate: T
- [ ] Tarefa 3 do roteiro ("mande para o chefe"): revista ou página de aprovação, qual escolhem e por quê

### Z-201 · Ajustes do teste
Depende: Z-200 · Gate: C, V (se visual)
- [ ] Registrados ou "sem ajustes"

### Z-202 · Verificador cobre a revista
Depende: Z-190 · Gate: T
- [x] `persuasion:check` e `claims:check` sobre `src/lib/pg4/magazine/**`

### Z-203 · Ligar `VITE_MAGAZINE`
Depende: Z-201, Z-202 · Gate: C
- [x] Flag em Production (variável + redeploy); 7 dias de `magazine_open` por link (abertura por terceiros) na linha de base
- **Feito (17/12/2026):** `customer_magazines.open_days jsonb` (migration `20261217100000`) e `increment_magazine_open` passam a registrar a abertura por dia comercial de São Paulo; `list_my_magazines` devolve `openDays` (migration `20261217110000`); `src/lib/magazineOpenDays.ts` soma a janela de 7 dias e a Área do Cliente mostra "N aberturas nos últimos 7 dias". A flag fica sem efeito de propósito — a revista já está no ar desde 16/12.
- Nota de auditoria (16/12/2026): a flag `VITE_MAGAZINE` está declarada em `src/lib/featureFlags.ts:23`, mas nenhum arquivo de `src/` ou `api/` chama `featureFlagEnabled('magazine')` (0 usos, fora dos testes). A rota `/revista/:token` está registrada sem gate em `src/App.tsx:222` e responde 200 em produção com `X-Robots-Tag: noindex`. Ou seja: o primeiro item desta etapa virou no-op — ligar a flag não muda o que o público vê; o que falta de verdade é só a medição de 7 dias de `magazine_open` por link.

### Z-204 · Pedido de RPC de importação para o V4 (ZD-10)
Origem: V4 `magazine-import-local`, RPCs `magazine_*_v2` · Toca: `docs/decisoes/` · Depende: ZD-10 · Gate: G, D
- [ ] Especificação: `magazine_import_from_site(p_payload jsonb)` SECURITY DEFINER, chamada pelo back-office do site com JWT de operador quando o briefing chega; dono do Promo Gifts aplica

### Z-205 · Importação da revista no envio do briefing (fase 2)
Toca: `api/quote-requests.ts` (gancho após persistir), `api/_lib/magazineExport.ts` · Depende: Z-204 (RPC existente) · Gate: C, B (se precisar de coluna no site)
- [ ] Revista do cliente vira revista do vendedor no V4 com `organization_id` da Promo; link de volta no Promo Champions; sem RPC, etapa `bloqueada`

## Bloco H — Aprovação, apresentação, conversa, calendário (Z-206..Z-235)

### Z-206 · Página de aprovação a partir da seleção compartilhada (CA061)
Origem: `SharedSelectionPage.tsx`, `api/shared-selections.ts`, mockup Z-041 · Toca: `src/pages/ApprovalPage.tsx` (`/aprovar/:token`), `src/components/approval/*` · Depende: Z-049, Z-073 · Gate: C, V
- [x] Capa com resumo de 30 s: nome da campanha, ideia em uma frase (escritos pela pessoa), nº de itens, quantidade, prazo pretendido, o que precisa ser aprovado; mobile-first
- [x] Itens com foto/vídeo, "por que" (motivo de Z-073 ou `content.vidaDoBrinde.resumo`), quantidade; sem preço até ZD-03
- [x] Token = o mesmo da seleção compartilhada (sem DDL)
- [x] Rota `/aprovar/:token` (e `/imprimir`): rewrite em `vercel.json`, `X-Robots-Tag: noindex`, `shared/pageMeta.ts` com OG dinâmico
- [x] Toda página por token (`/aprovar`, `/revista`, `/presente`, seleção compartilhada) traz CTA "monte a sua campanha" para o feed/quiz: quem recebe o link é o próximo visitante (cenário A02)
  - Nota 29/12: as quatro estavam marcadas, mas a seleção compartilhada não tinha a saída — a pessoa que recebia o link só podia duplicar a seleção alheia. Agora a página fecha com "Gostou desta direção?" e a saída (quiz com Modo escolha ligado, catálogo sem ele), escondida em carregamento e erro. `SharedSelectionPage.tsx` + `.shared-selection-cta` + 2 testes.
- [x] Capa mostra "gerada em <data e hora>" e "versão N" (contador local por campanha); quem recebe dois links sabe qual é o mais novo (S03)
- [x] Capa traz "montado por <primeiro nome, opcional>" e "por que escolhi" em primeira pessoa: a página é a proposta de quem montou, não um catálogo (G23)

### Z-207 · Nome da campanha e ideia como campos da seleção
Toca: `src/lib/quoteItems.ts` / `customerSelections.ts` (campos `campaignName`, `campaignIdea` ≤ 140 caracteres no JSON já aceito pelo contrato de seleção compartilhada; confirmar em `tests/verify-shared-selection-contract.node.mjs`) · Depende: Z-206 · Gate: C
- [x] Se o contrato não aceitar, abrir etapa de DDL no lote ZD-07 e marcar `bloqueada`
- [x] Campos da capa não entram em `create_site_shared_selection` (contrato sem campos livres): viajam no token `?c=` (Z-098) e, com conta, ficam em `magazines` (Z-249) (S01, Z15)
  - Nota Z-207: entregue sem DDL. `selectionTitle` e `selectionIdea` (<=140) vivem no carrinho (`quoteCartReducer.ts`), viajam no token `?c=` (`shared/campaignToken.ts`, `CAMPAIGN_TOKEN_MAX_IDEA=140`) e chegam na capa, na aprovação e no link de quem recebe; `approval-token.ts` assina o payload já normalizado para não cortar a ideia em 120.

### Z-208 · Modo apresentação
Origem: V4 `src/components/presentation/PresentationMode.tsx`, `hooks/usePresentationMode.ts` → `src/lib/pg4/presentation/` · Toca: `ApprovalPage.tsx` · Depende: Z-206, ZD-01 · Gate: C, V
- [x] Tela cheia, um item por slide, setas e toque, sem menus, sem preço; sai com Esc; funciona em TV via celular (viewport grande)

### Z-209 · PDF da aprovação
Toca: `src/pages/ApprovalPrintPage.tsx` · Depende: Z-206, Z-192 (readiness) · Gate: C
- [x] A4 com capa e itens; mesmo readiness da revista

### Z-210 · Motivos e índice de uso na aprovação
Depende: Z-073, Z-122, Z-206 · Gate: C, T
- [x] "Por que cada um funciona" = motivo da pessoa + índice de uso com fonte; sem elogio automático

### Z-211 · Prazo honesto na aprovação
Depende: Z-159, Z-206 · Gate: C
- [ ] "Pedindo até X, chega até Y" quando houver regra; ausente sem D13/view

### Z-212 · OG da página de aprovação
Toca: `api/og-card.ts` (tipo `aprovacao`) · Depende: Z-092, Z-206 · Gate: C
- [x] Preview = capa com nome da campanha e 3 itens; sem nome de pessoa

### Z-213 · "Aprovo" v1: sem persistência (respeita D17)
Toca: `src/components/approval/ApproveActions.tsx` · Depende: Z-206, ZD-08 · Gate: C, T
- [x] Botão "aprovo" abre `https://wa.me/?text=...` (sem número: o WhatsApp abre o seletor de contato; nada é guardado) com a mensagem "Aprovei a campanha X — itens…"; botão "pedir ajuste" idem com campo de texto que vai no corpo da mensagem
- [x] Evento `approval_marked` (`acao: 'aprovo'|'ajuste'`) sem conteúdo
- [x] Sem WhatsApp (desktop) → "copiar mensagem de aprovação" (G23)

### Z-214 · "Pedir orçamento oficial" para quem recebe o link
Toca: `ApprovalPage.tsx`, `whatsappContact.ts` · Depende: Z-213 · Gate: C, T
- [x] Leva ao `/orcamento` com a seleção importada (como Z-098) ou ao WhatsApp da Promo com o contexto; quem aprova pode virar quem pede
- [x] Botão "Juntar com a minha seleção" ao lado de "Substituir" (Z-098) (S08)
- [x] Rótulo visível segue o glossário de Z-010: "Pedir preço" (G01); o nome interno da rota e dos eventos não muda

### Z-215 · Pré-requisito do "aprovo" persistido: métrica
Depende: Z-213, Z-203 · Gate: —
- [ ] 30 páginas de aprovação abertas por terceiros na linha de base (critério de ZD-08) registradas; sem isso, Z-216..Z-218 ficam `adiadas por decisão`

### Z-216 · DDL: eventos de aprovação (lote ZD-07)
Origem: V4 `favorite_item_reactions` (modelo) · Toca: `site-supabase/supabase/migrations/<ts>_add_approval_events.sql`, pgTAP, RPC `record_approval_event(token, acao, nome_opcional)` com limite por token · Depende: ZD-08, ZD-07 · Gate: B
- [ ] Sem dado pessoal obrigatório; nome opcional ≤ 60 caracteres; retenção declarada (aviso D8)

### Z-217 · "Aprovo" persistido e reação por item
Toca: `ApproveActions.tsx`, `api/shared-selections.ts` · Depende: Z-216 aplicada · Gate: C
- [ ] Marcação aparece para quem enviou (na seleção salva) e no briefing

### Z-218 · Aprovação chega ao vendedor
Toca: `api/quote-requests.ts`, `quoteBriefing.ts`, `BackofficePage.tsx` · Depende: Z-217 · Gate: C
- [ ] Briefing traz "aprovado por <nome opcional> em <data>"; back-office mostra; Promo Champions recebe pelo canal já existente (campo livre; confirmar em Z-224)

### Z-219 · Conversa com contexto: mensagem pré-preenchida (CA088)
Origem: `src/lib/whatsappContact.ts`, `quoteBriefing.ts` · Toca: `whatsappContact.ts`, `ContactPage.tsx`, `QuoteDrawer.tsx` · Depende: Z-091, Z-116 · Gate: C, T
- [x] WhatsApp abre com nome da campanha, público, verba (faixa), prazo, itens (até 8) e link da seleção; texto no guia de voz; nada que a pessoa não tenha digitado — `buildSelectionWhatsAppMessage` (`src/lib/whatsappContact.ts`) monta o texto só com `selectionTitle`, `campaignBriefLabels`, `budget`/`deadline` rotulados por `quoteBriefingLabels`, itens e `sharedSelectionUrl`; usado na gaveta (`src/components/QuoteDrawer.tsx`) e no envio do briefing (`src/pages/QuotePage.tsx`, link "Prefere falar direto? Abrir no WhatsApp com este contexto"); verba e prazo só entram quando a pessoa os preencheu
- [x] Chip opcional "quero uma amostra" na mensagem (sem promessa de gratuidade) (E17) — checkbox "Quero avaliar uma amostra" na gaveta (`QuoteDrawer.tsx`, estado `sampleRequest`) acrescenta "Quero avaliar uma amostra antes de fechar o pedido." e nada além disso; sem o chip a palavra não aparece
- [x] Mensagem limitada a 8 itens e ~1.500 caracteres; excedente vira "…(mais N itens no link)" (H16) — `SELECTION_WHATSAPP_MAX_ITEMS = 8` e `SELECTION_WHATSAPP_MAX_LENGTH = 1500` com corte em "…"; testes em `src/lib/whatsappContact.test.ts` (8 itens, 10 itens, limite, amostra, verba/prazo) e em `src/components/QuoteDrawer.test.tsx` (href decodificado com campanha, briefing, item e link)

### Z-220 · Quem atende: rosto, nome, horário, prazo de resposta
Toca: `ContactPage.tsx`, `src/components/contact/WhoAnswers.tsx`, `content/atendimento.json` · Depende: D12, D4, Z-043 · Gate: C, T, D
- [x] Foto real e nome (autorização por escrito no `content`), horário oficial (D12), "respondemos em até 4 horas úteis" (D4 respondida em 02/12); sem as decisões, bloco mostra só "nosso time de especialistas"
- [x] Texto "quem atende você" no lugar de "nosso time de especialistas" onde a regra herdada não exigir a frase aprovada (G03)
- [x] (`src/lib/atendimento.ts` + `WhoAnswers.tsx` prontos e ligados; leitor semanal entregue em `scripts/google-rating.mjs`) Nota e contagem de avaliações do perfil do Google da Promo lidas por `scripts/google-rating.mjs` (Places API, semanal, grava `content/atendimento.json → google`), com link para o perfil; nunca digitada à mão; se a leitura falhar ou a nota tiver mais de 30 dias, o bloco some (G19)

### Z-221 · Confirmação automática no WhatsApp
Origem: `api/notification-events-whatsapp.ts`, fila `add_quote_notification_outbox` · Toca: `api/notification-events-whatsapp.ts`, texto da confirmação (D5) · Depende: D7 (função ligada), D5, Z-219 · Gate: C, T, D
- [x] Ao receber briefing com telefone e consentimento, mensagem "recebemos, <nome> responde até <prazo>" (D7 já ligada): `site_private.enqueue_quote_confirmations()` (20261106150448) enfileira a entrega de WhatsApp só com `notificationPreferences.whatsappCopy`, `api/notifications.ts` a reclama e `api/_lib/notificationProviders.ts > sendWhatsApp` envia pelo **Meta WhatsApp Cloud**, não pela Evolution. O prazo vai no e-mail (`replyPromise.ts`); no WhatsApp ele depende de template novo aprovado pela Meta, porque o template atual tem 3 parâmetros fixos (nome, protocolo, empresa)
- [x] Fora do horário oficial (D12), a confirmação diz quando a resposta começa (A15): `shared/businessHours.ts > nextBusinessOpening` e `api/_lib/replyPromise.ts > firstReplyPromise` ("…até 4 horas úteis contadas a partir de quarta-feira, 30/12, às 08:00, quando o time volta ao horário comercial"). 4 testes em `tests/api/reply-promise.test.ts`

### Z-222 · SLA visível no back-office
Toca: `BackofficePage.tsx`, `commercialBackofficeContract.ts` · Depende: D4 · Gate: C
- [x] Idade do pedido e prazo (D4) na lista; alerta já existente (`commercial-alerts`) usa o mesmo prazo
- [x] SLA contado em dias úteis com o calendário de feriados do site (`shared/holidays.ts`, mesma fonte de Z-227); feriado prolongado não vira atraso (Q07)
- [x] D4 respondida (02/12): SLA = 4 horas úteis; alerta no back-office em 3 h

### Z-223 · Roteiro do vendedor para briefing com contexto
Toca: `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md` · Depende: Z-219 · Gate: T
- [x] Como responder sem perguntar de novo o que o quiz já disse; o que confirmar; tom alinhado ao guia de voz
- [x] Cinco frases-modelo de resposta no guia de voz (H17)
- [x] Glossário de 1 linha para cada mecânica de experiência (unboxing, QR, votação, missão, foto) e para "veio de: quiz | swipe | ideia IA | feed | revista" (S14, W10)

### Z-224 · Campos novos no briefing e no Promo Champions
Toca: `api/quote-requests.ts`, `api/_lib/contracts.ts`, `quoteBriefing.ts` · Depende: Z-091 · Gate: C (ou B se precisar de coluna)
- [x] Estilo, ideia, resultado do quiz, nome da campanha entram em `contact.notes` (texto livre já aceito por `api/_lib/contracts.ts`, máximo 800 caracteres) num formato compacto com ordem de prioridade (nome da campanha, público, verba, prazo, ideia, estilo) e corte com reticências; `campaign.source` continua `finder`/`commemorative_date` (enum do contrato) até haver decisão de ampliar o contrato; teste de contrato
- [x] Pedido ao dono do Promo Champions para exibir o bloco ao vendedor (`docs/decisoes/`)
- [x] Aviso "você enviou um briefing parecido há N minutos", sem bloquear (H08)
- [x] Link da seleção/revista entra no `contact.notes` para o vendedor abrir (H11)
- [x] `contact.notes` começa com "veio de: <quiz | swipe | ideia IA | feed | revista | presente>" (mesmo enum de `share_landing`) (W10)
- [x] Campo "como prefere a resposta": WhatsApp (padrão) / e-mail / pode ligar; vai em `contact.notes` como "responder por: <opção>"; o roteiro do vendedor (Z-223) obedece — ligar sem pedido é proibido (G20)

### Z-225 · Calendário de momentos da relação (CA030)
Origem: `CommemorativeDatesPage.tsx`, `commemorativeDates.ts`, `customer_occasion_favorites` · Toca: `CommemorativeDatesPage.tsx`, `src/lib/relationshipMoments.ts` · Depende: Z-049 · Gate: C, T
- [ ] Além das datas públicas, momentos da empresa (aniversário de contrato, meta batida, aniversário de casa) adicionados pela pessoa; anônimo = `localStore`; logado = tabela `customer_moments` do lote ZD-07 (Z-239), porque `customer_occasion_favorites` só aceita `occasion_id` das datas públicas (slug com check constraint) e não guarda data própria

### Z-226 · Lembrete por `.ics` e por WhatsApp
Toca: `src/lib/ics.ts`, `CommemorativeDatesPage.tsx` · Depende: Z-225, Z-158 · Gate: C
- [x] "Adicionar ao calendário" gera `.ics` com a data de pedir (prazo honesto) e a data do gesto; "me lembrar no WhatsApp" abre mensagem para si mesmo com as datas; nenhum envio automático sem conta
- **Feito (17/12/2026):** `.ics` em `src/lib/ics.ts` (VTIMEZONE de São Paulo, dia inteiro) usado por `RelationshipMoments.tsx`; "Me lembrar no WhatsApp" em `src/lib/momentReminder.ts` abre `wa.me` com os próximos 5 momentos, dispara `calendar_whatsapp` e não envia nada sozinho.
- [x] `.ics` com `TZID=America/Sao_Paulo` explícito e `VTIMEZONE`; teste abre no Google Agenda e no Outlook (Q08) — *entrega: `src/lib/ics.ts` ganhou dobramento RFC 5545 (75 octetos, corte em fronteira de caractere UTF-8) — linha longa era o que fazia o Outlook descartar `SUMMARY`/`DESCRIPTION`. `src/lib/ics.test.ts` confere octetos por linha, CRLF, `VTIMEZONE` de Sao Paulo, `DTSTART;VALUE=DATE` com `DTEND` exclusivo, `DTSTART;TZID` no evento com hora, escape de texto e nome de arquivo: 5/5.*

### Z-227 · Datas comemorativas: mesma fonte do V4
Origem: V4 `supabase/functions/commemorative-dates/index.ts` (fonte dos dados) · Toca: `content/datas/<ano>.json`, `commemorativeDates.ts` · Depende: ZD-09 · Gate: C
- [ ] Se a fonte do V4 for exportável, importar por script anual; senão, manter a lista do site
- [x] Validador avisa (não falha) quando faltam menos de 60 dias para o fim do ano e `content/datas/<ano+1>.json` não existe (Q11)

### Z-228 · Celebração com limite
Origem: V4 `src/components/effects/{SuccessCelebration,MiniConfetti}.tsx` (ideia) → `canvas-confetti` sob demanda · Toca: `QuotePage.tsx` (confirmação), `ApproveActions.tsx` · Depende: Z-213 · Gate: C
- [x] Só em "briefing enviado" e "aprovo"; `prefers-reduced-motion` desliga; nunca em salvar/clicar
- **Feito (17/12/2026):** `src/lib/celebration.ts` (canvas próprio, sem dependência nova, 18 peças, 1,6 s, respeita `prefers-reduced-motion` e aba oculta) chamado em `QuotePage.tsx` no envio do endpoint e em `ApproveActions.tsx` no "aprovo"; ajuste, cópia e rascunho de e-mail não celebram.

### Z-229 · Eventos de aprovação e conversa
Depende: Z-008 · Gate: C
- [x] `approval_open` (`origem: 'link'|'propria'`), `approval_marked`, `approval_present`, `contact_whatsapp_prefilled`, `calendar_ics`, `calendar_whatsapp`
- **Feito (18/12/2026):** `approval_open` leva `origem` (`link` quando a página abre com o token da capa, `propria` quando é quem montou) em `src/pages/ApprovalPage.tsx`; o link "Abrir WhatsApp com este contexto" do `QuoteDrawer.tsx` e o "Prefere falar direto?" do `QuotePage.tsx` passam a disparar `contact_whatsapp_prefilled { origem: 'catalogo' }` junto do `whatsapp_opened`; `RelationshipMoments.tsx` dispara `calendar_ics` no mesmo gesto do export `.ics` (o `moment_ics` de antes continua, para não partir a série). `approval_marked`, `approval_present`, `approval_print` e `calendar_whatsapp` já estavam ligados e foram reconferidos.

### Z-230 · e2e da aprovação e da conversa
Toca: `e2e/approval.mobile.spec.ts`, `e2e/contact-context.mobile.spec.ts` · Depende: Z-206..Z-214, Z-219 · Gate: C
- [x] Seleção → aprovação → apresentação → PDF → "aprovo" (link do WhatsApp conferido) → "pedir orçamento oficial" → `/orcamento` com itens
- **Feito (18/12/2026):** `e2e/approval.mobile.spec.ts` percorre o caminho inteiro no celular (Pixel 7) com `/rest/v1/` e `/api/shared-selections` interceptados: hero da capa (título, ideia, "150 peças em 2 itens", prazo em 15 de janeiro de 2027, autoria, versão), os 2 itens, "Apresentar" (diálogo, capa, próximo item, Esc fecha), "Versão para imprimir" (h1 e a folha com os 2 itens), o link "Aprovo" (`wa.me` com "Aprovei a campanha… (150 peças)" e o link da campanha) e "Pedir preço" (`/orcamento` com os 2 itens). `e2e/contact-context.mobile.spec.ts` confere a mensagem do WhatsApp nas três portas de conversa: gaveta do catálogo (campanha, briefing, `50× Nome (SKU)`, link da seleção, chip de amostra sem prometer grátis), orçamento (verba "De R$ 51 a R$ 100 no total da ação" e prazo "Evento em 15 de janeiro de 2027") e contato (mensagem padrão + evento `whatsapp_opened` com `placement: contact`). `npx playwright test … --project=mobile-chromium`: 4/4 passed em 10,8 s.

### Z-231 · Acessibilidade do bloco
Depende: Z-230 · Gate: C
- [x] `axe` sem violações sérias em `/aprovar/:token`, `/contato`, `/datas-comemorativas`
- **Feito (18/12/2026):** `e2e/rotas-novas-a11y.spec.ts` ganhou a aprovação pronta (`/aprovar/:token` com a seleção vinda do mock de `/api/shared-selections`), `/contato` e `/datas-comemorativas`; 18/18 em desktop e mobile. A sonda nas duas rotas novas não achou nenhuma violação (nem leves) com as tags WCAG 2.0/2.1/2.2 AA.

### Z-232 · Verificador cobre o bloco
Depende: Z-206..Z-226 · Gate: T
- [x] `persuasion:check` sobre `src/components/approval/**`, `contact/**`, `whatsappContact.ts` — *entrega: novo caso em `tests/validate-persuasion-limits.node.mjs` ("aprovacao e contato entram na varredura (Z-232)") firma `approval/ApproveActions.tsx`, `contact/WhoAnswers.tsx` e `lib/whatsappContact.ts`; `test:persuasion` 32/32.*

### Z-233 · Teste com os 5 analistas: conversa
Depende: Z-230 · Gate: T
- [ ] "Você mandaria essa mensagem para o vendedor como está?"; ajustes de texto

### Z-234 · Ajustes do teste
Depende: Z-233 · Gate: C
- [ ] Registrados ou "sem ajustes"

### Z-235 · Relatório do bloco H
Depende: Z-234 · Gate: —
- [ ] Estado; decisões D4/D5/D7/D12/D13/ZD-08 com situação

