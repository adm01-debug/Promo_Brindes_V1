# Índice de execução dos planos de 22/11/2026

> Gerado por `npm run planos:indice` · 2026-12-02 12:08 UTC · HEAD em `29fb20d` · **não edite à mão.**

Os dois planos de 22/11/2026 descrevem 390 etapas. Este arquivo responde uma única
pergunta — **quais delas já têm evidência de entrega** — e é regerado por
comando, porque inventário mantido à mão apodrece: os cabeçalhos dos dois planos
ainda diziam "nenhuma etapa foi executada" com dezenas delas entregues, e os anexos
11 e 12 da auditoria de 20/11 congelaram um placar de 29/11.

## Placar

| Plano | Etapas | Com evidência de entrega | Sem evidência |
|---|---:|---:|---:|
| Correções (E) — `docs/PLANO_CORRECOES_190_ETAPAS_20261122.md` | 190 | 135 | 55 |
| Navegação (N) — `docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md` | 200 | 35 | 165 |
| **Total** | **390** | **170** | **220** |

## Como ler, e o que este arquivo NÃO afirma

**Duas fontes, as duas verificáveis:**

1. **Marcador no código** — o código ou o teste cita o id da etapa que o produziu
   (ex. `api/_lib/sharedSelections.ts:49`, `// E-008: sem coerção`). É a evidência
   forte: aponta arquivo e linha.
2. **Assunto de commit no histórico** — inclusive faixas, como `E-036 a E-044`.

**"Sem evidência" não quer dizer "não feita".** Algumas etapas entraram sem citar o
id em nenhum dos dois lugares — o envelope único de erro do bloco 1 é o caso
conhecido: `api/_lib/apiError.ts` e `docs/CONTRATOS_API.md` existem e cobrem
`E-036` a `E-044`, mas várias etapas vizinhas não deixaram marcador próprio. Para
decidir sobre uma etapa listada como sem evidência, **leia o código**, não este
arquivo nem os anexos 11 e 12.

**Este arquivo também não afirma que a etapa entregue está completa**: ele afirma que
existe evidência de que foi trabalhada. "Pronto" continua sendo o do `AGENTS.md` —
PR mergeada, deploy confirmado e comportamento verificado.

## Etapas com evidência de entrega

| Etapa | Assunto | Commit na main | Marcador no código |
|---|---|---|---|
| `E-001` | Adicionar Zod como dependência direta e fixar a política de uso | — | `scripts/gerar-indice-etapas.mjs:2` |
| `E-002` | Criar o envelope único de erro de API | — | `api/_lib/apiError.ts:5`<br>`tests/api/contracts/leadContractHarness.ts:96`<br>`tests/api/contracts/backward-compatibility.contract.test.ts:9` |
| `E-003` | Dar campo e código ao erro de validação do fluxo de lead | — | `api/_lib/contracts.ts:80` |
| `E-005` | Acumular todos os erros de campo em uma resposta | — | `api/_lib/contracts.ts:380` |
| `E-008` | Schema Zod das referências de seleção compartilhada | 2026-12-01 · #283 | `api/_lib/sharedSelections.ts:51`<br>`tests/api/shared-selections.test.ts:78`<br>`tests/api/shared-selections.test.ts:110` |
| `E-009` | Schema Zod do pedido de ativo de briefing | — | `api/briefing-assets.ts:31`<br>`tests/api/briefing-assets.test.ts:138` |
| `E-010` | Schema Zod do pedido de proposta do cliente | — | `api/customer-proposals.ts:33`<br>`tests/api/customer-proposals.test.ts:72` |
| `E-012` | Schema Zod do webhook do WhatsApp | 2026-12-01 · #282 | `api/notification-events-whatsapp.ts:19`<br>`api/notification-events-whatsapp.ts:105`<br>`tests/api/notification-events-whatsapp.test.ts:117` |
| `E-013` | Schema Zod dos parâmetros das rotas de HTML | 2026-12-01 · #282 | `api/site-page.ts:76`<br>`api/site-page.ts:81`<br>`tests/api/site-page.test.ts:95` |
| `E-014` | Matriz table-driven de validação por endpoint | — | `tests/api/contracts/validation-matrix.contract.test.ts:11`<br>`tests/api/contracts/validation-matrix.contract.test.ts:152`<br>`tests/api/contracts/validation-matrix.contract.test.ts:264` |
| `E-015` | Casos de campo ausente em todos os blocos obrigatórios | — | `tests/api/contracts/validation-matrix.contract.test.ts:118` |
| `E-017` | Casos de valor vazio e só espaços | — | `tests/api/contracts/validation-matrix.contract.test.ts:118` |
| `E-019` | Caso do item duplicado e do limite de itens | — | `tests/api/contracts/validation-matrix.contract.test.ts:11`<br>`tests/api/contracts/validation-matrix.contract.test.ts:125` |
| `E-021` | Caso de JSON inválido em todos os POST | — | `tests/api/contracts/invalid-json.contract.test.ts:7`<br>`tests/api/contracts/invalid-json.contract.test.ts:45` |
| `E-022` | Caso de método não permitido com header `Allow` | 2026-12-01 · #282 | `tests/api/notification-events-whatsapp.test.ts:34` |
| `E-023` | Caso de `content-type` incompatível (415) | — | `tests/api/contracts/media-type.contract.test.ts:6`<br>`tests/api/contracts/media-type.contract.test.ts:20` |
| `E-027` | Testes do handler sem cobertura nenhuma (`commercial-alerts`) | — | `tests/api/commercial-alerts-cron.test.ts:203`<br>`tests/api/commercial-alerts-cron.test.ts:215`<br>`tests/api/commercial-alerts-cron.test.ts:228` |
| `E-029` | Casos faltantes de `shared-selections` | — | `api/shared-selections.ts:76`<br>`tests/api/shared-selections.test.ts:233`<br>`tests/api/shared-selections.test.ts:246` |
| `E-030` | Asserções exatas onde hoje se aceita `status >= 400` | — | `tests/api/briefing-assets.test.ts:138`<br>`tests/api/customer-proposals.test.ts:72` |
| `E-031` | Cobrir os 503 do fluxo de lead | — | `tests/api/lead-requests.test.ts:734`<br>`tests/api/lead-requests.test.ts:746` |
| `E-032` | Teste golden do shape de resposta de sucesso e de erro | — | `tests/api/contracts/response-shapes.contract.test.ts:6`<br>`tests/api/contracts/response-shapes.contract.test.ts:52` |
| `E-034` | Marcar o campo com erro no formulário de orçamento a partir de `fields` | — | `src/lib/serverFieldErrors.ts:4`<br>`src/lib/serverFieldErrors.test.ts:4`<br>`src/pages/QuotePage.tsx:509` |
| `E-035` | Marcar o campo com erro no formulário de contato | — | `src/components/ConversationForm.test.tsx:135`<br>`src/components/ConversationForm.tsx:125`<br>`src/lib/serverFieldErrors.ts:4` |
| `E-036` | Definir a política de versão dos contratos | — | `api/_lib/contractVersion.ts:4`<br>`scripts/gerar-indice-etapas.mjs:14`<br>`scripts/gerar-indice-etapas.mjs:139` |
| `E-037` | Resolver a versão do contrato por requisição | — | `api/_lib/contractVersion.ts:4`<br>`tests/api/contracts/validation-matrix.contract.test.ts:142` |
| `E-038` | `v1` continua com um erro por resposta | — | `api/_lib/apiError.ts:5` |
| `E-039` | `v2` emite `fields` e 422 consistente | — | `api/_lib/apiError.ts:5`<br>`src/lib/http.ts:104`<br>`tests/api/contracts/validation-matrix.contract.test.ts:11` |
| `E-040` | Versão no envelope do webhook comercial de saída | — | `api/_lib/commercialTeamAlerts.ts:364` |
| `E-041` | Versão no envelope dos alertas operacionais | — | `api/_lib/operationalAlerts.ts:32` |
| `E-043` | Teste de compatibilidade retroativa com fixtures congelados | — | `tests/api/contracts/leadContractHarness.ts:96`<br>`tests/api/contracts/backward-compatibility.contract.test.ts:9` |
| `E-044` | Marcar `v1` como em descontinuação sem desligar | — | `scripts/gerar-indice-etapas.mjs:14`<br>`scripts/gerar-indice-etapas.mjs:139`<br>`scripts/gerar-indice-etapas.mjs:144` |
| `E-047` | Assinatura de arquivo não pode vir do prototype | 2026-12-01 · #302 | `api/_lib/fileSignatures.ts:23`<br>`tests/api/serverless-hardening.test.ts:16` |
| `E-052` | Cron de retenção sem folga | 2026-12-01 · #302 | `api/retention.ts:19`<br>`tests/api/maxDuration.test.ts:89` |
| `E-053` | Gate de `maxDuration` somando o pior caso dos quatro crons | 2026-12-01 · #302 | `tests/api/maxDuration.test.ts:85`<br>`tests/api/maxDuration.test.ts:89`<br>`tests/api/maxDuration.test.ts:94` |
| `E-054` | Erro 500 de seleção compartilhada sem nenhum registro | 2026-12-01 · #302 | `api/shared-selections.ts:86` |
| `E-056` | `Cache-Control: no-store` em toda resposta de API | 2026-12-01 · #282 | `api/notification-events-whatsapp.ts:68`<br>`api/notification-events-resend.ts:52`<br>`tests/api/notification-events-whatsapp.test.ts:34` |
| `E-058` | Dado corrompido do banco não é erro do cliente | 2026-12-01 · #302 | `api/_lib/sharedSelections.ts:138`<br>`tests/api/serverless-hardening.test.ts:24` |
| `E-059` | Status desconhecido de heartbeat não pode passar por saudável | 2026-12-01 · #302 | `api/_lib/cronHeartbeats.ts:83`<br>`tests/api/serverless-hardening.test.ts:32` |
| `E-061` | Preview por URL de branch recebe 403 nos formulários | 2026-12-01 · #302 | `api/_lib/siteOrigin.ts:4`<br>`tests/api/site-origin.test.ts:88` |
| `E-062` | Canonical do 404 de produto não reflete a entrada | 2026-12-01 · #302 | `api/product-page.ts:78`<br>`tests/api/product-page.test.ts:81` |
| `E-063` | Sitemap passa a usar a origem validada | 2026-12-01 · #302 | `api/sitemap.ts:134`<br>`tests/api/sitemap.test.ts:86` |
| `E-064` | Campo "Nome da campanha" descarta o espaço digitado | 2026-12-01 · #305 | `src/context/QuoteCartContext.test.ts:66`<br>`src/context/quoteCartReducer.ts:115`<br>`scripts/gerar-indice-etapas.mjs:13` |
| `E-065` | Quantidade de kits não aceita apagar nem valor intermediário | 2026-12-01 · #305 | `src/pages/QuotePage.tsx:323`<br>`src/pages/KitBuilderPage.tsx:63`<br>`src/pages/KitBuilderPage.test.tsx:90` |
| `E-066` | Sucesso do pedido de ajuste é apagado no mesmo instante | 2026-12-01 · #301 | `src/pages/CustomerQuotePage.adjustment.test.tsx:46`<br>`src/pages/CustomerQuotePage.tsx:238` |
| `E-068` | Validação local do ajuste mostra erro de rede | 2026-12-01 · #301 | `src/pages/CustomerQuotePage.adjustment.test.tsx:38`<br>`src/pages/CustomerQuotePage.tsx:217` |
| `E-069` | "Sair" ignora o erro e deixa a sessão ativa | — | `src/context/CustomerAuthContext.tsx:101`<br>`src/context/CustomerAuthContext.test.tsx:117` |
| `E-070` | "Preparando link…" pode ficar para sempre | — | `src/lib/sharedSelection.test.ts:196`<br>`src/lib/sharedSelection.ts:235` |
| `E-071` | Envio falha com erro cru em Safari antigo | — | `src/lib/browserCompat.test.ts:4`<br>`src/lib/browserCompat.ts:3` |
| `E-072` | Falha de ação no back-office apaga o pedido inteiro | 2026-12-01 · #301 | `src/pages/BackofficePage.tsx:397`<br>`src/pages/BackofficePage.test.tsx:129` |
| `E-073` | Rascunho de proposta é zerado a cada recarga do detalhe | — | `src/pages/BackofficePage.tsx:410`<br>`src/pages/BackofficePage.test.tsx:86` |
| `E-074` | "Link copiado" permanece depois de a seleção mudar | — | `src/components/QuoteDrawer.tsx:63` |
| `E-075` | Área do cliente mostra "Carregando…" e erro ao mesmo tempo | 2026-12-01 · #305 | `src/pages/CustomerAccountPage.test.tsx:48`<br>`src/pages/CustomerAccountPage.test.tsx:59`<br>`src/pages/CustomerAccountPage.tsx:145` |
| `E-076` | Histórico refaz uma RPC de escrita a cada filtro e a cada mudança de sessão | 2026-12-01 · #305 | `src/pages/CustomerAccountPage.test.tsx:34`<br>`src/pages/CustomerAccountPage.tsx:45` |
| `E-077` | Validade da proposta usa o fuso do dispositivo | — | `src/lib/customerAccount.ts:55`<br>`src/lib/customerAccount.test.ts:59` |
| `E-078` | Nova tentativa de categorias não volta ao carregamento | — | `src/lib/hooks.ts:86`<br>`src/lib/hooks.ts:102`<br>`src/lib/hooks.categories.test.tsx:9` |
| `E-079` | "Apagar rascunho" não apaga o nome da seleção | 2026-12-01 · #305 | `src/pages/QuotePage.tsx:358` |
| `E-080` | Data inválida derruba a página do cliente | — | `src/components/SavedSelections.tsx:10`<br>`src/pages/CustomerAccountPage.tsx:15`<br>`src/pages/CustomerQuotePage.tsx:22` |
| `E-081` | Montar kit usa API de identificador sem alternativa | — | `src/lib/browserCompat.test.ts:4`<br>`src/lib/browserCompat.ts:4` |
| `E-084` | Back-office aceita página além do total | 2026-12-01 · #301 | `src/pages/BackofficePage.tsx:679`<br>`src/pages/BackofficePage.test.tsx:138` |
| `E-085` | Gravação do rascunho a cada tecla e a cada aviso | 2026-12-01 · #301 | `src/pages/QuotePage.tsx:36`<br>`src/pages/QuotePage.tsx:245`<br>`src/pages/QuotePage.context.test.tsx:313` |
| `E-086` | Rascunhos de quantidade não são limpos ao remover item | — | `src/components/QuoteDrawer.tsx:54`<br>`src/pages/QuotePage.tsx:126` |
| `E-087` | Proposta assinada abre em nova aba em vez de sair da aplicação | — | `src/pages/CustomerQuotePage.tsx:195` |
| `E-088` | Nova tentativa da seleção compartilhada recarrega a página inteira | — | `src/pages/SharedSelectionPage.tsx:36` |
| `E-090` | Título da home é lido duas vezes pelo leitor de tela | 2026-12-01 · #303 | — |
| `E-091` | Atributo de nome proibido em 14 elementos sem papel | 2026-12-01 · #303 | — |
| `E-092` | Campo de arquivo oculto continua na ordem de tabulação | 2026-12-01 · #303 | — |
| `E-093` | Alerta de indisponibilidade recebe foco sem indicador visível | 2026-12-01 · #303 | — |
| `E-095` | Diferença na tabela de comparação indicada só por cor | 2026-12-01 · #303 | `src/components/CatalogComparisonTray.tsx:65`<br>`e2e/smoke.spec.ts:1173` |
| `E-096` | Chips de filtro não dizem que removem o filtro | 2026-12-01 · #303 | `e2e/smoke.spec.ts:1177` |
| `E-097` | Avisos montados já com conteúdo não são anunciados | 2026-12-01 · #303 | `src/components/Layout.tsx:285`<br>`e2e/smoke.spec.ts:1434` |
| `E-098` | Rolagem suave ignora a preferência por menos movimento | 2026-12-01 · #303 | `src/lib/useCatalogPageState.ts:276` |
| `E-100` | Calendário de datas sem nome completo e com tipo só por cor | 2026-12-01 · #319 | `src/pages/CommemorativeDatesPage.calendar.test.tsx:16`<br>`src/pages/CommemorativeDatesPage.tsx:36` |
| `E-101` | Erro de e-mail no login sem marcação nem foco | 2026-12-01 · #303 | `src/pages/CustomerLoginPage.tsx:45`<br>`e2e/smoke.spec.ts:1177` |
| `E-102` | Estados de carregamento não são anunciados | 2026-12-01 · #314 | — |
| `E-103` | Envio de arquivo desabilita o conjunto e derruba o foco | 2026-12-01 · #314 | `src/components/BriefingAssetUploader.tsx:140` |
| `E-104` | Rótulos em inglês sem marcação de idioma | 2026-12-01 · #303 | — |
| `E-105` | Estado da cor é anunciado duas vezes | 2026-12-01 · #303 | — |
| `E-107` | Estado "ativo" desaparece no modo de alto contraste | 2026-12-01 · #314 | — |
| `E-108` | Varredura automática não cobre tamanho de alvo nem casos indeterminados | 2026-12-01 · #314 | `e2e/smoke.spec.ts:181` |
| `E-109` | Varredura em sobreposições e nas rotas hoje ignoradas | 2026-12-01 · #314 | `e2e/smoke.spec.ts:1473` |
| `E-110` | Home dispara até oito consultas ao catálogo para usar só a imagem | — | `src/lib/catalog.ts:101`<br>`src/lib/catalog.ts:159`<br>`src/lib/catalog.requests.test.ts:53` |
| `E-111` | Script bloqueante no topo de todas as rotas para agir só na home | — | `api/_lib/pageShell.ts:97`<br>`tests/api/page-shell-preload.test.ts:7`<br>`tests/api/page-shell-preload.test.ts:24` |
| `E-112` | Fontes dos títulos sem pré-carregamento | — | `tests/api/page-shell-preload.test.ts:7`<br>`tests/api/page-shell-preload.test.ts:31`<br>`e2e/performance-document.spec.ts:3` |
| `E-114` | Tabela de categorias buscada três vezes na home | — | `src/lib/catalog.ts:516`<br>`src/lib/catalog.requests.test.ts:71`<br>`e2e/performance-network.spec.ts:3` |
| `E-115` | Contagem exata pedida em toda consulta, inclusive nas de um item | — | `src/lib/catalog.ts:159`<br>`src/lib/catalog.ts:306`<br>`src/lib/catalog.requests.test.ts:30` |
| `E-116` | Ficha de produto não pré-carrega a imagem que o servidor já conhece | — | `api/_lib/pageShell.ts:14`<br>`api/_lib/pageShell.ts:100`<br>`tests/api/page-shell-preload.test.ts:7` |
| `E-117` | Relacionados buscam 24 produtos para mostrar quatro | — | `src/pages/ProductPage.tsx:35`<br>`e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:76` |
| `E-118` | Painel de seleção entra no pacote inicial sem ser usado | — | `scripts/check-performance-budget.mjs:203` |
| `E-119` | Sem conexão antecipada ao host do catálogo | — | `tests/api/page-shell-preload.test.ts:7`<br>`tests/api/page-shell-preload.test.ts:42` |
| `E-120` | Mesma imagem original servida para quatro tamanhos diferentes | — | `docs/contexto/regras/manual/recusas-infra-20261201.md:35` |
| `E-121` | Listas longas sem carregamento adiado | — | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:67` |
| `E-122` | Imagem ampliada sem dimensão declarada no elemento | — | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:52` |
| `E-123` | Logotipo de 800 por 420 pixels servido em tamanho pequeno | — | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:41`<br>`e2e/smoke.spec.ts:142` |
| `E-124` | Fonte carregada em toda página para uma assinatura do rodapé | 2026-12-01 · #310 | `tests/ui/gift-lovers-signature.test.tsx:7`<br>`e2e/performance-fonts.spec.ts:3` |
| `E-126` | Voltar ao catálogo refaz a consulta e mostra esqueleto | — | `src/lib/hooks.catalogCache.test.tsx:20`<br>`src/lib/hooks.ts:16`<br>`src/pages/IdeaLandingPage.test.tsx:44` |
| `E-128` | Título e descrição do servidor divergem do que o cliente grava | 2026-12-01 · #304 | `api/site-page.ts:37`<br>`shared/pageMeta.ts:8`<br>`tests/ui/seo-route-parity.test.tsx:66` |
| `E-130` | Descrição das páginas de data difere entre servidor e cliente | 2026-12-01 · #304 | `tests/ui/seo-route-parity.test.tsx:89` |
| `E-131` | Dado estruturado do produto piora na hidratação | 2026-12-01 · #304 | `src/lib/productSeo.ts:6`<br>`src/pages/ProductPage.tsx:117`<br>`shared/structuredData.ts:7` |
| `E-132` | Descrição do produto cortada em tamanhos diferentes | 2026-12-01 · #304 | `src/lib/productSeo.ts:6`<br>`src/pages/ProductPage.tsx:117`<br>`shared/structuredData.ts:7` |
| `E-133` | Trilha de navegação não é publicada | 2026-12-01 · #304 | `api/site-page.ts:33`<br>`src/pages/IdeaLandingPage.tsx:38`<br>`src/pages/CatalogsPage.tsx:112` |
| `E-135` | URL com barra no fim responde 404 enquanto a página aparece | — | `tests/ui/seo-shell-infra.test.tsx:46` |
| `E-136` | Landings de ideias listadas à mão | — | `api/sitemap.ts:35`<br>`tests/api/sitemap-idea-landings.test.ts:5`<br>`tests/api/sitemap-idea-landings.test.ts:24` |
| `E-137` | Caminho das funções não é bloqueado para rastreadores | — | `tests/ui/seo-shell-infra.test.tsx:52` |
| `E-138` | Ano futuro das datas indexável sem estar no sitemap | 2026-12-01 · #304 | `api/site-page.ts:108`<br>`src/pages/CommemorativeDatesPage.tsx:298`<br>`tests/ui/seo-route-parity.test.tsx:98` |
| `E-139` | Dado da organização só existe no cliente | — | `src/pages/HomePage.tsx:121`<br>`tests/ui/seo-shell-infra.test.tsx:73` |
| `E-140` | Metadados de compartilhamento incompletos | — | `api/_lib/pageShell.ts:85`<br>`src/components/Seo.tsx:53`<br>`shared/socialMeta.ts:4` |
| `E-141` | Página não indexável publica canonical para si mesma | — | `api/_lib/pageShell.ts:83`<br>`src/components/Seo.tsx:64`<br>`tests/ui/seo-shell-infra.test.tsx:131` |
| `E-142` | Shell do servidor não tem texto nenhum no corpo | — | `api/_lib/pageShell.ts:41`<br>`tests/ui/seo-shell-infra.test.tsx:154` |
| `E-143` | Política explícita para o catálogo com parâmetros | 2026-12-01 · #304 | `shared/pageMeta.ts:43`<br>`tests/ui/seo-route-parity.test.tsx:194` |
| `E-144` | Menu móvel não rola e esconde os últimos links | 2026-11-30 · #277 | — |
| `E-145` | Campos com fonte pequena fazem o iOS dar zoom | 2026-12-01 · #278 | `scripts/check-performance-budget.mjs:124` |
| `E-146` | Botão flutuante cobre o aviso de desfazer | — | `e2e/smoke.spec.ts:1389` |
| `E-147` | Botão flutuante cobre as ações da comparação | — | `e2e/smoke.spec.ts:1404` |
| `E-149` | "Limpar seleção" apaga sem confirmar em uma das telas | — | `scripts/check-performance-budget.mjs:197` |
| `E-150` | Quantidade abaixo do mínimo é corrigida em silêncio | 2026-12-01 · #279 | `src/components/QuoteDrawer.test.tsx:119`<br>`src/lib/quantityAdjustment.ts:2`<br>`src/lib/quantityAdjustment.test.ts:4` |
| `E-152` | Lista de canais mostra "Sem preferência" duas vezes | — | `src/components/ConversationForm.test.tsx:128` |
| `E-155` | Campos de busca sem o teclado e o tipo adequados | — | `src/components/SearchAutocomplete.test.tsx:53` |
| `E-157` | Definir senha mistura três causas de erro e manda pedir novo link sem link | — | `src/pages/SetPasswordPage.tsx:19`<br>`src/pages/SetPasswordPage.test.tsx:82`<br>`src/pages/SetPasswordPage.test.tsx:88` |
| `E-158` | Canal escolhido sem o dado de contato correspondente | — | `src/components/ConversationForm.test.tsx:103` |
| `E-159` | Bloco de erro de envio não oferece canal alternativo | — | `src/components/ConversationForm.test.tsx:116`<br>`src/pages/QuotePage.context.test.tsx:335`<br>`scripts/check-performance-budget.mjs:197` |
| `E-160` | 404 sem busca e com uma única saída | — | `src/pages/NotFoundPage.test.tsx:11` |
| `E-161` | Nenhum teste cobre estouro horizontal nas rotas de conversão | 2026-12-01 · #292 | `e2e/smoke.spec.ts:1307` |
| `E-162` | Dependência circular entre o tratador de lead e o cron de notificações | — | `api/_lib/leadHandler.ts:17`<br>`api/_lib/apiTypes.ts:3`<br>`tests/api/architecture-boundaries.test.ts:38` |
| `E-163` | Quatro implementações diferentes de chamada ao banco isolado | — | `api/_lib/siteDatabase.ts:278`<br>`tests/api/architecture-boundaries.test.ts:50` |
| `E-164` | Duas chamadas de RPC fora do contrato tipado | — | `api/_lib/commercialTeamAlerts.ts:188`<br>`api/_lib/sharedSelections.ts:11`<br>`api/_lib/siteDatabase.ts:278` |
| `E-165` | Padrão de identificador redefinido em cinco arquivos com duas formas | — | `api/_lib/identifiers.ts:2`<br>`tests/api/architecture-boundaries.test.ts:108` |
| `E-168` | Variáveis de ambiente lidas em dez módulos do front | 2026-12-01 · #313 | `src/lib/siteSupabaseConfig.ts:42`<br>`src/lib/siteSupabase.test.ts:30` |
| `E-170` | Versão do aviso de privacidade literal em seis pontos | 2026-12-01 · #313 | `src/lib/privacyNotice.test.ts:6`<br>`shared/privacyNotice.ts:3`<br>`tests/api/privacy-notice-version.test.ts:5` |
| `E-173` | Gate de qualidade enumera 25 testes à mão e esquece cinco suítes | 2026-12-01 · #313 | `tests/run-node-tests.node.mjs:9`<br>`tests/run-node-tests.node.mjs:18`<br>`tests/run-node-tests.node.mjs:26` |
| `E-174` | Registro direto no console em 16 pontos das funções | — | `api/_lib/observability.ts:25`<br>`src/components/AppErrorBoundary.tsx:38`<br>`tests/api/architecture-boundaries.test.ts:134` |
| `E-178` | Verificação pós-deploy não cobre a rota de produto **[regra 8]** | — | `scripts/smoke-deployment.mjs:103`<br>`scripts/smoke-deployment.mjs:113` |
| `E-179` | Nenhum inventário dos segredos usados só pelo CI **[regra 8]** | — | `tests/validate-env-example.node.mjs:105`<br>`tests/validate-env-example.node.mjs:119`<br>`scripts/validate-env-example.mjs:14` |
| `E-182` | Contrato do artefato de deploy só é verificado depois do merge **[regra 8]** | — | `tests/api/vercelContract.test.ts:82`<br>`tests/api/vercelContract.test.ts:86` |
| `E-185` | Erro bruto do banco e erro de configuração renderizados como texto da interface | 2026-12-01 · #312 | `src/lib/http.test.ts:4`<br>`src/lib/catalog.ts:340`<br>`src/lib/catalog.requests.test.ts:100` |
| `E-190` | Data em formato técnico no e-mail, agenda no fuso do navegador e arquivo de calendário incompleto | 2026-12-01 · #312 | `src/lib/commemorativeDates.test.ts:110`<br>`src/lib/commemorativeDates.test.ts:130`<br>`src/lib/quoteRequest.ts:50` |
| `N-001` | — | 2026-12-01 · #284 | `src/components/ProductCard.tsx:26`<br>`src/lib/catalogReturn.ts:2`<br>`src/lib/catalogReturn.test.ts:4` |
| `N-002` | — | 2026-12-01 · #284 | `src/lib/catalogReturn.ts:2`<br>`src/lib/catalogReturn.test.ts:4`<br>`src/pages/ProductPage.tsx:51` |
| `N-004` | — | 2026-12-01 · #297 | `src/lib/customerAccount.ts:237`<br>`src/lib/customerAccount.test.ts:27`<br>`e2e/smoke.spec.ts:1254` |
| `N-005` | — | 2026-12-01 · #297 | `e2e/smoke.spec.ts:1254` |
| `N-006` | — | 2026-12-01 · #284 | `src/lib/catalogReturn.ts:2`<br>`src/lib/catalogReturn.test.ts:4`<br>`src/pages/CatalogPage.tsx:23` |
| `N-017` | — | 2026-12-01 · #322 | `src/pages/BackofficePage.history.test.tsx:61`<br>`src/pages/BackofficePage.tsx:666`<br>`e2e/backoffice.spec.ts:62` |
| `N-020` | — | — | `e2e/smoke.spec.ts:1216` |
| `N-024` | — | — | `src/lib/catalogReturn.ts:57`<br>`src/lib/catalogReturn.test.ts:34` |
| `N-027` | — | — | `src/lib/analytics.ts:8` |
| `N-030` | — | 2026-12-01 · #289 | `src/components/QuoteDrawer.tsx:32`<br>`src/components/QuoteDrawer.test.tsx:111` |
| `N-033` | — | — | `src/lib/scrollLock.test.ts:4`<br>`src/lib/scrollLock.ts:2` |
| `N-034` | — | 2026-12-01 · #290 | `src/components/Layout.scrollLock.test.tsx:13`<br>`src/components/Layout.tsx:73` |
| `N-039` | — | — | `src/context/QuoteCartNotices.test.tsx:17`<br>`src/context/quoteCart.ts:31`<br>`src/context/QuoteCartContext.tsx:17` |
| `N-040` | — | 2026-12-01 · #290 | `src/lib/overlayDismiss.ts:33`<br>`src/lib/overlayDismiss.test.ts:43` |
| `N-041` | — | — | `src/components/QuoteDrawer.tsx:23` |
| `N-042` | — | 2026-12-01 · #290 | `src/lib/overlayDismiss.ts:2`<br>`src/lib/overlayDismiss.test.ts:4`<br>`e2e/smoke.spec.ts:1259` |
| `N-045` | — | 2026-12-01 · #290 | `e2e/smoke.spec.ts:1259` |
| `N-049` | — | — | `src/lib/analytics.ts:10` |
| `N-073` | — | — | `src/components/InternalBreadcrumbs.tsx:5`<br>`src/components/InternalBreadcrumbs.test.tsx:32`<br>`src/lib/analytics.ts:8` |
| `N-096` | — | — | `src/components/CatalogFeedback.tsx:33`<br>`src/components/CatalogFeedback.test.tsx:18`<br>`src/lib/analytics.ts:14` |
| `N-121` | — | 2026-12-01 · #320 | `src/components/SearchAutocomplete.test.tsx:70`<br>`e2e/smoke.spec.ts:693` |
| `N-122` | — | 2026-12-01 · #320 | `src/components/SearchAutocomplete.test.tsx:81`<br>`src/components/SearchAutocomplete.test.tsx:99`<br>`e2e/smoke.spec.ts:693` |
| `N-146` | — | — | `src/pages/KitBuilderPage.tsx:17`<br>`src/pages/KitBuilderPage.tsx:28`<br>`src/pages/KitBuilderPage.tsx:85` |
| `N-147` | — | — | `src/pages/QuotePage.tsx:114`<br>`src/pages/QuotePage.tsx:287` |
| `N-148` | — | — | `src/pages/SetPasswordPage.tsx:10`<br>`src/pages/SetPasswordPage.test.tsx:20` |
| `N-149` | — | — | `src/pages/SetPasswordPage.tsx:83` |
| `N-190` | — | — | `e2e/viewports.spec.ts:4`<br>`e2e/viewports.spec.ts:39`<br>`e2e/viewports.spec.ts:53` |
| `N-191` | — | — | `src/lib/analytics.ts:89` |
| `N-192` | — | — | `src/lib/analytics.ts:12` |
| `N-193` | — | — | `src/lib/analytics.ts:17` |
| `N-194` | — | — | `src/lib/analytics.ts:19`<br>`src/lib/analytics.ts:224` |
| `N-195` | — | — | `src/lib/analytics.ts:8` |
| `N-196` | — | — | `src/components/CatalogFeedback.tsx:33`<br>`src/components/CatalogFeedback.test.tsx:18`<br>`src/lib/analytics.ts:14` |
| `N-197` | — | — | `e2e/helpers/analytics.ts:3`<br>`e2e/journey.spec.ts:125` |
| `N-200` | — | — | `scripts/gerar-indice-etapas.mjs:2` |
