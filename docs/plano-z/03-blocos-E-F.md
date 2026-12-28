## Bloco E — Swipe, índice de uso e duelo (Z-111..Z-135)

### Z-111 · Gesto de arrastar reutilizável
Origem: lib `@use-gesture/react` + `gsap` · Toca: `src/components/gesture/useSwipeCard.ts`, teste · Depende: Z-028 · Gate: C
- [x] Direita = salvar, esquerda = descartar, cima = abrir; limiar 35% da largura ou velocidade; cancelamento ao soltar antes; mesma API para botões e teclado (←, →, ↑)
- [x] Trava de eixo (só horizontal após 10 px) e limiar maior para mouse/touchpad (`pointerType !== "touch"` → 80 px); touchpad horizontal no desktop não dispara swipe (X16)

### Z-112 · `SwipePage` (`/escolher`)
Origem: mockup Z-038 · Toca: `src/pages/SwipePage.tsx`, `src/components/swipe/*` · Depende: Z-111, Z-049 · Gate: C
- [x] Pilha de até 3 cartas renderizadas; fonte = 40 curados filtrados pelo `campaignBrief` quando houver; primeira carta ensina o gesto com animação de 1 s (pulável)
- [x] Botões visíveis equivalentes aos gestos; `aria-live` anuncia "salvo"/"descartado"
- [x] Rota `/escolher`: rewrite em `vercel.json`, `shared/pageMeta.ts`, sitemap (regra de rota nova)
- [x] Botão "desfazer" para a última carta (D02)
- [x] Filtro com menos de 8 cartas → completa com curados sem filtro e avisa (D03)

### Z-113 · Carta do swipe
Toca: `src/components/swipe/SwipeCard.tsx` · Depende: Z-057 · Gate: C, T
- [x] Foto/vídeo grande, nome, categoria, "por que", índice de uso (Z-124) quando existir; código nunca

### Z-114 · Salvar com motivo no swipe
Origem: Z-073 · Toca: `SwipePage.tsx` · Depende: Z-073 · Gate: C
- [x] Após "direita", 3 motivos de um toque, pulável; grava em `quoteItems` com `motivo`

### Z-115 · Revelação de estilo após 8 cartas
Toca: `src/lib/swipeStyle.ts`, teste · Depende: Z-112 · Gate: C, T
- [x] 8 estilos nomeados e aprovados em Z-032, derivados de material, categoria e cor dos salvos; cálculo determinístico testado; resultado fala da **campanha** ("sua campanha tem cara de…"), nunca da pessoa
- [x] Limite 8 (nenhum estilo negativo) coberto pelo verificador
- [x] Zero salvas após 8 cartas → "nada te convenceu? conte o que procura" (ideia ou contato), sem estilo forçado (D01)
- [x] Menos de 3 categorias entre os salvos → resultado fala de uso, não de estilo (D12)

### Z-116 · Resultado do swipe = seleção pronta + cartão
Toca: `SwipePage.tsx`, `api/og-card.ts` (tipo `swipe`) · Depende: Z-115, Z-092 · Gate: C
- [x] Seleção já na gaveta; "mandar para o time" (Z-094); "ver tudo no catálogo" — desvio: não há tipo `swipe`; o link `/campanha/<token>` usa o cartão que `api/og-card.ts` gera (`campaignCardImage`, evolução da Z-243), e a capa estática (Z-092) é só o fallback sem token

### Z-117 · Swipe fase 3: catálogo inteiro
Depende: Z-116, sinal do Promo Gifts de banco pronto (ZD-09 anexo) · Gate: C, D
- [ ] Fonte passa de 40 para `useCatalogInfinite` com filtro de foto; só com decisão registrada

### Z-118 · Eventos do swipe
Depende: Z-008 · Gate: C
- [x] `swipe_start`, `swipe_card` (`direcao`, `posicao_faixa`), `swipe_finish`, `swipe_share`; sem id de produto — `direcao: 'guardar'|'descartar'` saiu no `swipe_card` (abrir ficha não é decisão), `swipe_share` dispara no envio nativo e no copiar do "Mandar para o time" (o "Copiar link" simples segue só com `swipe_campaign_link`), e `direcao` entrou na lista branca de `analytics.test.ts`

### Z-119 · Acessibilidade e movimento reduzido no swipe
Depende: Z-112 · Gate: C · `e2e/swipe-a11y.mobile.spec.ts`
- [x] Sem animação de arrasto com `prefers-reduced-motion`; `axe` sem violações; foco preso na carta atual

### Z-120 · e2e do swipe
Toca: `e2e/swipe.mobile.spec.ts` · Depende: Z-116 · Gate: C
- [x] 8 cartas por botão, resultado, seleção com 3 itens, compartilhar (`e2e/swipe.mobile.spec.ts`, verde em `mobile-chromium`)

### Z-121 · Índice de uso: regra com fonte
Objetivo: "teste da gaveta" vira atributo do produto · Toca: `src/lib/usageIndex.ts`, teste, `docs/inventario-afirmacoes/` (fonte ASI 2026: retenção por categoria) · Depende: Z-004 · Gate: C, T
- [x] Índice 1–5 por categoria a partir da tabela de retenção da ASI (fonte citada no inventário), ajustável por `content.indiceDeUso` quando houver dado próprio; nunca número inventado
  - entregue em `src/lib/usageIndex.ts` + `src/lib/usageIndex.test.ts`: o índice sai do que o produto declara (`indiceDeUso` com fonte própria; senão a escada de `vidaDoBrinde`: um mês = 5, uma semana = 4, um dia = 3, só resumo = 2) e some quando não há declaração. A tabela de retenção **por categoria** da ASI 2026 não está no repositório — só as manchetes de `docs/plano-z/00-index.md` (78% guardam o brinde útil; 85% lembram do anunciante) —, então o módulo não escala categoria × índice nem inventa número; quando a tabela for registrada com data, entra em `USAGE_INDEX_SOURCE`.
- [x] `claims:check` reconhece a fonte — `AC-13` em `docs/inventario-afirmacoes/afirmacoes.json` (onde: `ProductPage.tsx` "Vida do brinde" + `usageIndex.ts` com a afirmação da ASI)
- [x] Cada fonte traz data de publicação; o runbook (Z-299) marca revisão anual das fontes de índice de uso (Q19) — `USAGE_INDEX_SOURCE.publicadoEm: '2026'` e `revisarEm: '2027-12-01'`

### Z-122 · Índice de uso na seleção
Toca: `QuoteDrawer.tsx`, `src/lib/quoteItems.ts` · Depende: Z-121 · Gate: C, T
- [x] "3 dos 5 itens vivem na rotina; 2 têm risco de gaveta" com link para a regra — entregue em `src/lib/usageIndexSelection.ts` (frase "2 de 3 itens vivem na rotina; 1 precisa de contexto") + bloco `.quote-drawer__usage` na gaveta, com link para a vida do brinde do item mais fraco
  - **pendente**: a sugestão de troca (item dos 40 com índice maior na mesma faixa de categoria) precisa do catálogo dos curados dentro da gaveta; fica para a próxima rodada deste bloco
- [x] Vocabulário na seleção e na aprovação: "vive na rotina" / "precisa de contexto"; nunca "vai pra gaveta" na frente do chefe (D09) — regra no teste de `usageIndexSelection` (a frase não contém "gaveta")

### Z-123 · Índice de uso na página de produto
Toca: `ProductPage.tsx` · Depende: Z-121 · Gate: C, T
- [x] Bloco "vida do brinde" mostra o índice, a fonte e o porquê em uma frase — `ProductPage.tsx` (bloco `.product-life`: cinco pontos + "5 de 5 — vive na rotina (tempo de uso declarado pela curadoria)", resumo e os degraus declarados); testes em `src/pages/ProductPage.vida.test.tsx`

### Z-124 · Índice de uso no card e na carta
Depende: Z-121, Z-057, Z-113 · Gate: C
- [x] Badge só quando índice ≥ 4 (respeita badge única: tem prioridade menor que "chegou esta semana")
- [x] Ícone + texto, nunca só cor (daltonismo, D10)

> **Entrega**: `resolveProductBadge` ganhou o terceiro argumento de uso e a ordem
> é novidade → uso → kit → personalização; `USAGE_BADGE_MINIMO = 4` é o degrau
> que já significa "vive na rotina". O card carrega só o JSON do próprio SKU
> (`loadProductContent`, import dinâmico — os ~40 outros não entram no bundle) e
> mostra o rótulo do índice com ícone (`Repeat2`), em verde de prova reaproveitado.
> Sem ficha, a badge some como qualquer outra prova ausente. Teste em
> `productBadges.test.ts`, com prova negativa: removida a linha da regra, o teste
> falha (`expected 'personalizable' to be 'usage'`).

### Z-125 · Pergunta rápida "onde ele vai viver?" (opcional, 20 s)
Origem: Experiência 8 reduzida · Toca: `src/components/product/UsageQuickCheck.tsx` · Depende: Z-123 · Gate: C, T
- [x] Três toques (onde, com que frequência, visível para outros) só refinam a frase, não o índice; sem resultado "ruim" (limite 8)

> **Entrega**: `src/lib/usageQuickCheck.ts` (3 perguntas, até 4 opções cada) monta a
> frase "Aqui, ele fica na mesa e volta todo dia." O índice **não** muda: número
> que a pessoa ajustou não é prova, e o índice continua vindo da ficha (Z-121).
> Não existe veredito ruim, e a frase nunca fala de nota nem de gaveta (D09).
> `UsageQuickCheck` entra dentro de "Vida do brinde" na ficha, `<details>` fechado
> para não empurrar o conteúdo. Verificado no navegador com a ficha real do 05045:
> índice 4 de 5 antes e depois das três respostas; frase final montada corretamente.

### Z-126 · Dados próprios de uso (preparação)
Objetivo: a página do presente (Z-289) alimentará o índice · Toca: `content/schema/produto.schema.json` (`indiceDeUso.fonte: 'asi'|'propria'`) · Depende: Z-121 · Gate: C
- [x] Esquema pronto; nenhum dado próprio ainda
- Evidência: `content/schema/produto.schema.json` (`indiceDeUso.fonte: ['asi','cliente','interno','propria']`).

### Z-127 · Duelo de brindes: lógica
Origem: V4 `src/components/compare/{ComparisonHighlights.tsx,ComparisonScoreCard.tsx}` (critérios e destaques) portados para `src/lib/pg4/compare/` sem preço e sem fornecedor · Toca: `src/lib/duel.ts`, teste · Depende: Z-005, `catalogComparison.ts` · Gate: C
- [x] Critérios: índice de uso, mínimo, técnicas disponíveis, categoria, material; veredito "para campanha X, Y leva" com o porquê; empate possível

> **Entrega**: o módulo já existia no commit `22e4a2ec` (7 critérios, veredito na
> bandeja de comparação, teste de componente) mas o arquivo `src/lib/duel.ts` **não
> estava no HEAD** — a bandeja importava um módulo que não existia. Restaurado
> byte a byte de `22e4a2ec8`, e ampliado com o índice de uso (Z-121), que entrou
> depois: peso 3, só quando os dois lados declaram, com o número na frase. Empate
> é resultado válido. Sem preço e sem fornecedor. 9 testes verdes.

### Z-128 · Duelo: tela mobile
Origem: V4 `ComparisonDuelView.tsx`, `ComparisonMobileView.tsx` (só a lógica de comparação; tela reescrita em BEM, ZD-01) · Toca: `src/pages/DuelPage.tsx` (`/duelo`), `src/components/compare/*` (novo), `src/lib/pg4/compare/*` · Depende: Z-127, Z-027, Z-039 · Gate: C, V
- [x] Dois itens da comparação existente (`CatalogComparisonTray`); deslize entre os dois; "levar os dois" e "levar o vencedor" — *entrega: `DuelPage.tsx` lê os dois primeiros itens da comparação local (`loadCatalogComparison`), lê a ficha de cada lado para o índice de uso, mostra veredito, motivos, a tabela dos 7 critérios e os botões "Levar este"/"Levar o vencedor"/"Levar os dois" (carrinho `quiet`) mais "Encerrar o duelo". Os dois lados empilham abaixo de 560px. Provado no navegador (390×844): veredito "Caneca Ceramica leva para a sua campanha", motivos "vive mais na rotina… (5 de 5 contra 4 de 5)" e "está entre os mais pedidos", 8 linhas de tabela, status "Os dois foram para a sua seleção." e, após encerrar, o estado "precisa de duas referências".*
- [x] Rota `/duelo`: rewrite em `vercel.json`, `shared/pageMeta.ts`, `noindex` (estado efêmero) — *entrega: rewrite `/duelo` → `/api/site-page?page=duelo` (`vercel.json:48`), meta `duelo` em `shared/pageMeta.ts` e `<Seo noIndex path="/duelo" />`; rota lazy em `App.tsx`.*

### Z-129 · Duelo: entrada pela comparação atual
Toca: `CatalogComparisonTray.tsx` · Depende: Z-128 · Gate: C
- [x] Com 2 itens na comparação, botão "duelo"; com 3, escolhe os dois primeiros (limite de 3 preservado, D17) — *entrega: `CatalogComparisonTray.tsx` mostra o link "Abrir o duelo lado a lado" (2 referências) ou "Abrir o duelo dos dois primeiros" (3), em pílula `.compare-tray__duel-link`; tocar leva a `/duelo`, que já corta em `slice(0, 2)` e portanto mantém o limite de 3 no armazenamento. 3 casos em `CatalogComparisonTray.duel.test.tsx` (2 itens, 3 itens, nenhum duelo).*

### Z-130 · Duelo: eventos e e2e
Toca: `analytics.ts`, `e2e/duel.mobile.spec.ts` · Depende: Z-128 · Gate: C
- [x] `duel_open`, `duel_decide` (`escolha: 'a'|'b'|'ambos'`) — *entrega: os eventos saem da `DuelPage` (`duel_open` no mount, `duel_decide` com `escolha`, `vencedor` e `criterio` na ação); `escolha` entrou na allowlist de propriedades do teste de analytics. Spec `e2e/duel.mobile.spec.ts` com 4 casos no Pixel 7 (bandeja → duelo com veredito, levar os dois + encerrar, estado sem par, empilhamento em coluna): 4/4 verdes.*

### Z-131 · Verificador cobre swipe, índice e duelo
Depende: Z-115, Z-121, Z-127 · Gate: T
- [x] `persuasion:check` e `claims:check` sobre `src/components/swipe/**`, `usageIndex.ts`, `duel.ts`, `src/lib/pg4/compare/**` — *entrega: os dois verificadores ja varrem `src/` inteiro (`SCANNED_ROOTS`), entao os alvos estavam cobertos por construcao; o que faltava era prova de que nao saem da varredura se alguem mudar os roots. Novo caso em `tests/validate-persuasion-limits.node.mjs` ("swipe, indice de uso e duelo entram na varredura (Z-131)") firma `SwipeCard.tsx`, `usageIndex.ts` e `duel.ts`. `persuasion:check`: 8 regras em 420 arquivos; `claims:check`: 12 afirmacoes, 11 confirmadas; `test:persuasion` 30/30.*

### Z-132 · Teste com os 5 analistas: swipe e duelo
Depende: Z-120, Z-130 · Gate: T
- [ ] Tarefa 1 do roteiro em versão swipe; comparação com o feed (qual preferem e por quê) anotada

### Z-133 · Ajustes do teste
Depende: Z-132 · Gate: C, V (se visual)
- [ ] Registrados ou "sem ajustes"

### Z-134 · Desempenho do swipe
Depende: Z-133 · Gate: C
- [ ] 60 fps no arrasto em `mobile-chromium` com CPU 4× mais lenta; chunk ≤ 35 kB

### Z-135 · Ligar `VITE_SWIPE` e relatório do bloco E
Depende: Z-134 · Gate: C
- [ ] Flag em Production (variável + redeploy); 7 dias de `swipe_finish` → seleção → briefing comparados

## Bloco F — Brinde além da imagem (Z-136..Z-170)

### Z-136 · Esquema final de `content/produtos/<SKU>.json`
Toca: `content/schema/produto.schema.json`, `content/README.md` · Depende: Z-004 · Gate: C
- [x] Campos do anexo A com tipos, obrigatoriedade (nada obrigatório além de `sku`), `fontes[]` por afirmação numérica, `atualizadoEm`
- [x] Campo opcional `fimDeVida: { material, reciclavel: boolean, durabilidadeEsperada, fonte }`; `claims:check` proíbe "sustentável", "eco", "verde", "consciente" em qualquer texto de produto sem esse campo preenchido com fonte (G13)
- Evidência: schema com `atualizadoEm`, `fimDeVida` e `fontes[]`; `claims:check` (`validate-commercial-claims.mjs`) recusa sustentabilidade sem `fimDeVida.fonte`.

### Z-137 · Verificador de conteúdo de produto
Toca: `scripts/validate-product-content.mjs`, `tests/validate-product-content.node.mjs`, `package.json` (`content:check`, incluído em `npm run check`) · Depende: Z-136 · Gate: C
- [x] Valida esquema; textos passam pelas regras de `shared/persuasionLimits.ts` (o `persuasion:check` varre só `src/`) e pelo `claims:check`; mídia referenciada existe no proxy (HEAD)
- [x] SKU ausente em `v_site_products_public` (consulta somente leitura com a chave pública, cache de 1 h em CI) é **aviso**, nunca erro: o catálogo do Promo Gifts V4 está em ajuste e um SKU retirado não pode derrubar o deploy do site; em runtime a camada some sozinha (Z-141)
- [x] Mídia de conteúdo aceita só `mp4`, `jpg`, `webp`, `png`; `svg` e `gif` recusados com mensagem (T13)
- [x] `content/aliases.json` (SKU antigo → SKU novo): o validador aplica o alias antes de conferir a view e avisa para renomear o arquivo (V06)
- [x] Toda imagem no JSON leva `origem: "promo" | "cliente-autorizado"`; sem o campo, o validador recusa — nenhuma foto de banco de imagens entra no site (G10)
- Evidência: `scripts/validate-product-content.mjs` (`content:check` no `npm run check`): esquema, persuasão, claims, T13, G10 e `content/aliases.json`.

### Z-138 · Leitura da camada no cliente e no servidor
Toca: `src/lib/productContent.ts`, `api/_lib/productContent.ts`, testes · Depende: Z-137 · Gate: C
- [x] Cliente importa só o JSON do SKU aberto (import dinâmico por rota); servidor lê o índice gerado (Z-139); ausência = `null`, nunca erro
- Evidência: `src/lib/productContent.ts` (`import.meta.glob` por SKU) e `api/_lib/productContent.ts` (índice de `stage-content.mjs`), ausência = `null`.

### Z-139 · Índice gerado no build
Toca: `scripts/stage-content.mjs`, `scripts/stage-app-shell.mjs` (encadeado no `build`), `api/_lib/content.generated.json` (ignorado no Git, incluído em `vercel.json functions.includeFiles`) · Depende: Z-138 · Gate: C
- [x] Build falha só em erro de esquema ou de texto; aviso de SKU ausente não quebra o build; `tests/stage-content.node.mjs`

### Z-140 · Página de produto mostra só a camada que existe
Toca: `ProductPage.tsx`, `src/components/product/*` (um componente por camada) · Depende: Z-036, Z-138 · Gate: C, V
- [x] Ordem do mockup; componente de camada retorna `null` sem dado; snapshot da página de um produto sem camadas = página atual

### Z-141 · Produto retirado do catálogo some com a camada
Toca: `productContent.ts`, `api/_lib/publicProductPage.ts` · Depende: Z-138 · Gate: C
- [ ] SKU fora da view → 404 atual, sem resíduo da camada; teste

### Z-142 · Roteiro de gravação por categoria
Toca: `docs/conteudo/ROTEIRO_GRAVACAO.md` · Depende: ZD-11 · Gate: T
- [ ] Por categoria (garrafa, mochila, caderno, tech, têxtil, kit): take 1 "catálogo" (tripé, fundo neutro, 5–10 s: abrir, encher, carregar, vestir), take 2 "no mundo" (na mão, luz natural, 5–10 s), foto "tamanho na mão" (mão + celular + A4), 2 closes de textura, som original ligado, legenda em uma linha; 30 min por produto
- [ ] Termo de uso de imagem assinado por quem aparece no vídeo, guardado com o conteúdo (E13)
- [ ] ZD-11 (02/12): a lista dos 40 SKUs vem do dono; até chegar, o agente pode preparar uma proposta de 40 (featured + mais pedidos) em `content/curados.proposta.json`, sem publicar; quem grava: alguém da equipe, meio período por 2 semanas
- [ ] Take 3 "bastidores" por técnica (laser, bordado, serigrafia, montagem do kit): 10 s, sem rosto obrigatório, som original; vira item `bastidores` no feed e cartão de tendência (G09)
- [ ] Gancho no segundo 0: a ação (abrir, encher, vestir) já acontecendo; sem logo, sem fade, sem produto parado; último quadro ≈ primeiro para o loop não "pular" (G12)

### Z-143 · Pipeline de mídia (local → R2)
Origem: Cloudflare Images (`cf_images_*`) e R2 já usados pela empresa · Toca: `scripts/media/encode-and-upload.mjs` (ffmpeg: H.264, 720×1280, ≤ 2 MB, poster JPG, `-movflags +faststart`), `docs/conteudo/PIPELINE_MIDIA.md` · Depende: ZD-05, Z-068 · Gate: S, C
- [ ] Roda local com credenciais em variável; grava caminhos no JSON do SKU; teste do script com fixture
- [ ] Recusa vídeo com proporção diferente de 9:16 (E02); normaliza volume com `loudnorm` (E12); roda no PC de quem grava ou no container com `ffmpeg`; `README` diz como (L11)
- [ ] O script gera `content/midia/CONTATO.png` (folha de contato: miniatura + SKU) para revisão visual na PR; dois SKUs trocados aparecem na hora (U08)
- [ ] Legenda queimada no vídeo: 1 linha de `videoUso.legenda` (≤ 40 caracteres), fonte do site, área segura inferior, contraste AA, via `ffmpeg drawtext`; a versão sem legenda também fica no R2 para o pack e o OG (G08)

### Z-144 · Lote 1 de conteúdo: 10 produtos
Depende: Z-142, Z-143, Z-066 · Gate: T
- [ ] 10 JSONs com `videoUso`, `tamanhoNaMao`, `texturas`; `content:check` verde; tempo real por produto anotado (ajusta a estimativa de 30 min)

### Z-145 · Camada "vídeo de uso" na página e no feed
Toca: `src/components/product/UseVideo.tsx`, `ProductFeedItem.tsx`, `ProductGallery.tsx` (vídeo como primeira mídia) · Depende: Z-144, Z-067 · Gate: C
- [x] Vídeo primeiro, fotos ao lado; legenda visível; evento `product_video_play` (faixa de duração assistida)
- [x] Legenda "cor mostrada: X; outras cores na ficha" quando o produto tem variantes (E03)

### Z-146 · Camada "tamanho na mão"
Toca: `src/components/product/SizeInHand.tsx` · Depende: Z-144 · Gate: C
- [x] Foto padrão com legenda "ao lado de um celular e uma folha A4"; medidas em cm da ficha técnica ao lado

### Z-147 · Camada "textura"
Toca: `src/components/product/TextureCloseups.tsx` · Depende: Z-144 · Gate: C
- [x] 2 closes com zoom por toque (pinch nativo via `touch-action`), `alt` descritivo

### Z-148 · Técnicas por produto: view no BD Gold criada pelo agente (ZD-09 autorizada)
Origem: V4 migrations `*techniques_public_rebuild_v*`, `*techniques_for_lovable*` · Toca: BD Gold (`CREATE VIEW` via MCP do projeto do Promo Gifts), PR no repo `Promo_Gifts_V4` com a migration espelho, `docs/decisoes/2026-12-xx-views-bd-gold.md` · Depende: ZD-09 (respondida) · Gate: G
- [ ] `v_site_product_techniques` (sku, técnica, nome amigável, área, cores máximas, mínimo, prazo em dias úteis) com `GRANT SELECT TO anon`, sem custo nem fornecedor; D16 já pediu `personalization_techniques` — unificar
- [ ] Antes do `CREATE VIEW`: ler o esquema real das tabelas de técnicas no BD Gold e registrar as colunas usadas; depois: `npm run check:catalog-contract` ganha a view; PR no `Promo_Gifts_V4` aberta no mesmo dia

### Z-149 · Camada "técnica lado a lado"
Origem: V4 `src/components/personalization/{TechniqueSelector,TechniqueSLACard}.tsx`, `mockup/TechniqueTooltip.tsx` (portados para `src/lib/pg4/techniques/`) · Toca: `src/components/product/Techniques.tsx`, `src/lib/techniques.ts` · Depende: Z-148 (view) ou `content.tecnicas` (fallback manual) · Gate: C, T
- [ ] Amostra fotografada por técnica × material (conteúdo, Z-150), nome amigável, "serve para", prazo quando a view existir; jargão explicado em uma linha

### Z-150 · Fotos de amostra por técnica
Depende: Z-142 · Gate: T
- [ ] Laser, UV, bordado, serigrafia, sublimação: uma foto por técnica × material real da Promo; `content/tecnicas/<tecnica>-<material>.json`

### Z-151 · Camada "vida do brinde": rascunho com o pipeline do V4
Origem: V4 `supabase/functions/word-magic/index.ts` (estrutura do prompt, config por categoria, campos travados) · Toca: `scripts/content/draft-product-life.mjs` (roda local com o provedor de ZD-02), `docs/voz/PROMPT_VIDA_DO_BRINDE.md` · Depende: ZD-02, Z-010 · Gate: T, S
- [ ] Prompt reescrito para o guia de voz: 3 frases (um dia, uma semana, um mês), sem adjetivo vazio, sem prazo, sem preço; saída revisada por pessoa antes de entrar no JSON; `claims:check`
- [ ] Revisão humana confere o texto contra a ficha técnica antes do commit (E18)

### Z-152 · Camada "vida do brinde" na página
Toca: `src/components/product/ProductLife.tsx` · Depende: Z-151, Z-123 · Gate: C, T
- [x] Texto + índice de uso + pergunta rápida (Z-125)

### Z-153 · Faixas de preço: view agregada criada pelo agente (ZD-03 sim, ZD-09 autorizada)
Origem: V4 `price_tiers` · Toca: BD Gold (`CREATE VIEW` via MCP), PR no `Promo_Gifts_V4`, `docs/decisoes/` · Depende: ZD-03, ZD-09 (respondidas) · Gate: G, D
- [ ] `v_site_price_bands` (sku, faixa "a partir de" para 100/300/500 un., moeda, `valid_until`) calculada de `price_tiers` **sem** custo, margem ou fornecedor; a view arredonda para a dezena (faixa, não preço); conferir com o dono um SKU antes de ligar Z-154

### Z-154 · Calculadora por quantidade
Origem: V4 `src/components/pricing/{QuantityPriceCalculator.tsx,calculator/QuantityComparisonTable.tsx}` (lógica portada; pele própria) · Toca: `src/lib/pg4/pricing/*`, `src/components/product/PriceBands.tsx` · Depende: Z-153 · Gate: C, T
- [ ] "A partir de" por faixa; aviso "orçamento oficial pode variar por técnica e prazo" (texto aprovado); `claims:check`
- [ ] Aviso reescrito: "o preço final depende da gravação e do prazo — a gente confirma em até 4 h úteis" (G04)

### Z-155 · Verba no quiz vira número
Depende: Z-154, Z-087 · Gate: C
- [ ] Faixas de verba em reais só quando ZD-03; sugestões respeitam verba ÷ quantidade
- [ ] Verba baixa para a quantidade: mensagem honesta "com essa verba por pessoa o caminho é X", sem bloquear (C13)

### Z-156 · Preço no card e na carta
Depende: Z-154, Z-057, Z-113 · Gate: C, V (variante aprovada em Z-035)
- [ ] Faixa menor em cinza, nunca em destaque; sem preço quando a view não cobre o SKU

### Z-157 · Preço na página de aprovação e na revista
Depende: Z-154, Z-210, Z-190 · Gate: C
- [ ] Soma estimada por quantidade com o mesmo aviso; desligável pela pessoa

### Z-158 · Prazo de produção: view criada pelo agente (ZD-09 autorizada) e regra
Origem: V4 `production_lead_time_calendar`, `ProductionLeadTimeCard.tsx`, hook `useProductionLeadTime` · Toca: BD Gold (`CREATE VIEW` via MCP), PR no `Promo_Gifts_V4`, `src/lib/pg4/leadTime.ts` (lógica portada) · Depende: ZD-09 (respondida) · Gate: G, C
- [ ] View `v_site_lead_time` (sku ou categoria, dias úteis de produção); cálculo "para chegar até X, peça até Y" com feriados de `commemorativeDates.ts`; **ZD-11: não existe prazo genérico (D13 descartada)** — sem view para o SKU, a camada fica ausente
- [ ] Datas de prazo calculadas em data local (ver `parseLocalDate`, Z-281) (Y04)

### Z-159 · Prazo honesto na página, na seleção e na aprovação
Toca: `src/components/product/LeadTime.tsx`, `QuoteDrawer.tsx` · Depende: Z-158 · Gate: C, T
- [ ] Texto "pedindo até <data>, chega até <data>" com fonte; nunca contagem regressiva, nunca "últimas unidades"; `persuasion:check` com padrão proibido de urgência
- [ ] Prazo impossível: informa e deixa pedir; "nosso time confirma o que dá para fazer" (P02)

### Z-160 · Camada "combina com"
Toca: `content/produtos/<SKU>.json` (`combinaCom[]`), `src/components/product/PairsWith.tsx` · Depende: Z-144 · Gate: C, T
- [ ] 2–3 SKUs curados por produto; botão "montar kit com esses" leva ao kit com os itens; curadoria manual
- [x] SKU de "combina com" fora do catálogo some em runtime; validador avisa (E06) — `PairsWith` descarta o SKU que não veio do catálogo e o bloco desaparece com menos de dois; `checkPairsWith` avisa (E06) e `checkViewPresence` confere os SKUs do bloco na view pública
- Evidência parcial (17/12/2026): o código e o link "montar kit com esses" (`/montar-kit?itens=SKU,SKU`, consumido por `KitBuilderPage`) estão prontos, mas `content/produtos/` segue sem ficha publicada — enquanto ninguém escrever `combinaCom[]`, a camada não aparece em produto nenhum

### Z-161 · Camada "na vida real" (D15)
Toca: `content/produtos/<SKU>.json` (`naVidaReal[]` com `autorizacao`), `src/components/product/RealLife.tsx` · Depende: D15, Z-143 · Gate: T, D
- [ ] Só fotos com autorização registrada (arquivo e data); ZD-11 (02/12): **nenhum cliente nomeado por enquanto** — legenda anônima ("empresa de tecnologia, 300 pessoas"); nome só quando a autorização chegar

### Z-162 · Área do logo marcada nos 40 (preparação do mockup)
Toca: `content/produtos/<SKU>.json` (`areaLogo: {x,y,w,h,rotacao,superficie:'plana'|'curva'}` em % da foto principal), `src/pages/admin/AreaMarkerPage.tsx` (ferramenta interna atrás de `CustomerRoute` de operador, rota `/admin/marcar-area`) · Depende: Z-144, ZD-09 (se vier `v_kit_component_print_areas`) · Gate: C
- [ ] Ferramenta desenha o retângulo sobre a foto e grava no JSON via PR (exporta o JSON; não escreve no banco); 40 produtos marcados; `superficie: 'curva'` desliga o mockup até a fase 3
- [ ] `areaLogo.fotoHash` guarda o hash da foto principal; validador avisa quando a foto mudou e o mockup daquele SKU desliga até remarcar (E10)

### Z-163 · Lote 2 de conteúdo: produtos 11–25
Depende: Z-144 · Gate: T
- [ ] JSONs completos (vídeo, mão, texturas, vida, combina com, área do logo)

### Z-164 · Lote 3 de conteúdo: produtos 26–40
Depende: Z-163 · Gate: T
- [ ] Idem; registro do tempo médio real por produto no `PLANO_Z_PROGRESSO.md`

### Z-165 · SEO específico dos 40 no HTML do servidor
Depende: Z-025, Z-021 · Gate: C
- [x] `content.seo` entra em título, descrição e JSON-LD `Product` (sem preço quando não há ZD-03); teste

### Z-166 · Som original nos vídeos (padrão, não camada)
Depende: Z-142, Z-071 · Gate: T
- [x] Roteiro exige som original; vídeos do lote 1 reconferidos; nada toca sozinho

### Z-167 · Girar 360° (só quando o fornecedor já tiver)
Toca: `content/produtos/<SKU>.json` (`giro360: url`), `src/components/product/Spin360.tsx` (sequência de frames, arrastar com `useSwipeCard`) · Depende: Z-111 · Gate: C
- [x] Sem arquivo, sem bloco; nada produzido internamente

### Z-168 · e2e da página de produto com camadas
Toca: `e2e/product-layers.mobile.spec.ts` · Depende: Z-145..Z-152, Z-159, Z-160 · Gate: C
- [x] Produto curado mostra as camadas; produto não curado mostra página atual; sem JS, texto das camadas presente (Z-026)

### Z-169 · Métrica "o produto convence?" sem viés
Toca: `docs/metricas/linha-de-base-2026-12.md`, `analytics.ts` · Depende: Z-145 · Gate: C
- [ ] Comparação **mesmo produto antes e depois** da camada (data da camada no JSON) em taxa produto → seleção; não comparar os 40 com o resto

### Z-170 · Relatório do bloco F
Depende: Z-164..Z-169 · Gate: —
- [ ] 40 produtos com camadas no ar; tempo real de produção; decisões ZD-03/ZD-05/ZD-09 com estado

