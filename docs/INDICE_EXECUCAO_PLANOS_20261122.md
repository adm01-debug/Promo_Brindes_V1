# Índice de execução dos planos de 22/11/2026

> Gerado por `npm run planos:indice` · **não edite à mão.**

Os dois planos de 22/11/2026 e o plano Z de 02/12/2026 descrevem 690 etapas. Este
arquivo responde uma única pergunta — **quais delas já têm evidência de entrega** — e
é regerado por comando, porque inventário mantido à mão apodrece: os cabeçalhos dos
planos ainda diziam "nenhuma etapa foi executada" com dezenas delas entregues, e os
anexos 11 e 12 da auditoria de 20/11 congelaram um placar de 29/11.

## Placar

| Plano | Etapas | Com evidência de entrega | Sem evidência |
|---|---:|---:|---:|
| Correções (E) — `docs/PLANO_CORRECOES_190_ETAPAS_20261122.md` | 190 | 190 | 0 |
| Navegação (N) — `docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md` | 200 | 200 | 0 |
| Plano Z — `docs/plano-z/` | 300 | 227 | 73 |
| **Total** | **690** | **617** | **73** |

## Como ler, e o que este arquivo NÃO afirma

**Uma fonte, verificável linha a linha:** o código ou o teste cita o id da etapa que
o produziu — por exemplo `api/_lib/sharedSelections.ts:49`, `// E-008: sem coerção`.
O índice imprime até três arquivos e linhas por etapa, então qualquer afirmação daqui
se confere abrindo o arquivo.

O assunto dos commits **não** entra: ele também cita ids, mas `git log` devolve
conjuntos diferentes conforme o checkout (no CI, o merge commit da PR, raso), e o
índice regerado nunca bateria com o versionado. Para saber qual PR entregou uma etapa,
use `git log --grep='E-064'`.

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

| Etapa | Assunto | Marcador no código (arquivo) |
|---|---|---|
| `E-001` | Adicionar Zod como dependência direta e fixar a política de uso | `api/_lib/schemas/lead.ts` |
| `E-002` | Criar o envelope único de erro de API | `api/_lib/apiError.ts`<br>`tests/api/contracts/backward-compatibility.contract.test.ts`<br>`tests/api/contracts/leadContractHarness.ts` |
| `E-003` | Dar campo e código ao erro de validação do fluxo de lead | `api/_lib/contracts.ts` |
| `E-004` | Separar 400 (forma) de 422 (regra de campo) | `api/_lib/apiError.ts`<br>`api/_lib/schemas/briefingAsset.ts`<br>`api/_lib/schemas/sharedSelection.ts` |
| `E-005` | Acumular todos os erros de campo em uma resposta | `api/_lib/contracts.ts` |
| `E-006` | Schema Zod do payload de orçamento | `api/_lib/contracts.ts`<br>`api/_lib/schemas/lead.ts`<br>`tests/api/contracts/lead-schema-parity.contract.test.ts` |
| `E-007` | Schema Zod do payload de contato | `api/_lib/contracts.ts`<br>`api/_lib/schemas/lead.ts`<br>`tests/api/contracts/lead-schema-parity.contract.test.ts` |
| `E-008` | Schema Zod das referências de seleção compartilhada | `api/_lib/sharedSelections.ts`<br>`tests/api/shared-selections.test.ts` |
| `E-009` | Schema Zod do pedido de ativo de briefing | `api/_lib/schemas/briefingAsset.ts`<br>`api/approval-token.ts`<br>`api/briefing-assets.ts` |
| `E-010` | Schema Zod do pedido de proposta do cliente | `api/_lib/schemas/customerProposal.ts`<br>`api/customer-proposals.ts`<br>`tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-011` | Schema Zod do webhook do Resend | `api/_lib/schemas/lead.ts`<br>`api/_lib/schemas/resendEvent.ts`<br>`api/notification-events-resend.ts` |
| `E-012` | Schema Zod do webhook do WhatsApp | `api/_lib/schemas/whatsappEvent.ts`<br>`api/notification-events-whatsapp.ts`<br>`tests/api/contracts/webhook-version.contract.test.ts` |
| `E-013` | Schema Zod dos parâmetros das rotas de HTML | `api/_lib/schemas/pages.ts`<br>`api/product-page.ts`<br>`api/site-page.ts` |
| `E-014` | Matriz table-driven de validação por endpoint | `tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-015` | Casos de campo ausente em todos os blocos obrigatórios | `tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-016` | Casos de tipo incorreto por campo | `tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-017` | Casos de valor vazio e só espaços | `tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-018` | Caso do consentimento recusado (422 `consent_required`) | `tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-019` | Caso do item duplicado e do limite de itens | `tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-020` | Caso de `pageUrl` hostil que hoje não é exercitado | `tests/api/lead-requests.test.ts` |
| `E-021` | Caso de JSON inválido em todos os POST | `tests/api/contracts/invalid-json.contract.test.ts` |
| `E-022` | Caso de método não permitido com header `Allow` | `tests/api/notification-events-whatsapp.test.ts` |
| `E-023` | Caso de `content-type` incompatível (415) | `tests/api/contracts/media-type.contract.test.ts` |
| `E-024` | Caso de corpo acima do limite (413) com pré-checagem | `tests/api/contracts/payload-size.contract.test.ts` |
| `E-025` | Caso de assinatura inválida nos dois webhooks | `tests/api/notification-events-resend.test.ts`<br>`tests/api/notification-events-whatsapp.test.ts` |
| `E-026` | Relógio fixo na verificação de assinatura | `tests/api/contracts/webhook-version.contract.test.ts`<br>`tests/api/notification-events-resend.test.ts`<br>`tests/api/webhookSignature.test.ts` |
| `E-027` | Testes do handler sem cobertura nenhuma (`commercial-alerts`) | `tests/api/commercial-alerts-cron.test.ts` |
| `E-028` | Casos faltantes do webhook do Resend | `tests/api/notification-events-resend.test.ts` |
| `E-029` | Casos faltantes de `shared-selections` | `api/shared-selections.ts`<br>`tests/api/shared-selections.test.ts` |
| `E-030` | Asserções exatas onde hoje se aceita `status >= 400` | `tests/api/briefing-assets.test.ts`<br>`tests/api/customer-proposals.test.ts` |
| `E-031` | Cobrir os 503 do fluxo de lead | `tests/api/lead-requests.test.ts` |
| `E-032` | Teste golden do shape de resposta de sucesso e de erro | `tests/api/contracts/response-shapes.contract.test.ts` |
| `E-033` | Consumir `fields` no cliente HTTP do front | `src/lib/http.test.ts` |
| `E-034` | Marcar o campo com erro no formulário de orçamento a partir de `fields` | `src/lib/serverFieldErrors.test.ts`<br>`src/lib/serverFieldErrors.ts`<br>`src/pages/QuotePage.context.test.tsx` |
| `E-035` | Marcar o campo com erro no formulário de contato | `src/components/ConversationForm.test.tsx`<br>`src/components/ConversationForm.tsx`<br>`src/lib/serverFieldErrors.test.ts` |
| `E-036` | Definir a política de versão dos contratos | `api/_lib/contractVersion.ts` |
| `E-037` | Resolver a versão do contrato por requisição | `api/_lib/contractVersion.ts`<br>`tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-038` | `v1` continua com um erro por resposta | `api/_lib/apiError.ts` |
| `E-039` | `v2` emite `fields` e 422 consistente | `api/_lib/apiError.ts`<br>`src/lib/http.ts`<br>`tests/api/contracts/validation-matrix.contract.test.ts` |
| `E-040` | Versão no envelope do webhook comercial de saída | `api/_lib/commercialTeamAlerts.ts` |
| `E-041` | Versão no envelope dos alertas operacionais | `api/_lib/operationalAlerts.ts` |
| `E-042` | Despacho por versão nos webhooks de entrada | `api/_lib/webhookVersion.ts`<br>`api/notification-events-resend.ts`<br>`api/notification-events-whatsapp.ts` |
| `E-043` | Teste de compatibilidade retroativa com fixtures congelados | `tests/api/contracts/backward-compatibility.contract.test.ts`<br>`tests/api/contracts/leadContractHarness.ts` |
| `E-044` | Marcar `v1` como em descontinuação sem desligar | `api/_lib/apiError.ts`<br>`api/_lib/leadHandler.ts`<br>`tests/api/contracts/response-shapes.contract.test.ts` |
| `E-045` | Projeto Vitest `node` para `tests/` e resumo de cobertura por endpoint **[regra 8]** | `vite.config.ts`<br>`vitest.node.config.ts` |
| `E-046` | Chave de prototype na URL deixa de virar página 200 | `tests/api/site-page.test.ts` |
| `E-047` | Assinatura de arquivo não pode vir do prototype | `api/_lib/fileSignatures.ts`<br>`tests/api/serverless-hardening.test.ts` |
| `E-048` | Tipo de evento do Resend não pode vir do prototype | `api/notification-events-resend.ts`<br>`tests/api/notification-events-resend.test.ts` |
| `E-049` | Helpers HTTP compartilhados para os handlers | `api/_lib/httpRequest.ts`<br>`api/briefing-assets.ts`<br>`api/notification-events-resend.ts` |
| `E-050` | Rejeitar corpo grande antes de lê-lo | `tests/api/notification-events-resend.test.ts`<br>`tests/api/notification-events-whatsapp.test.ts` |
| `E-051` | Orçamento de tempo do cron de notificações estoura o limite da função | `api/notifications.ts`<br>`tests/api/maxDuration.test.ts` |
| `E-052` | Cron de retenção sem folga | `api/retention.ts`<br>`tests/api/maxDuration.test.ts` |
| `E-053` | Gate de `maxDuration` somando o pior caso dos quatro crons | `tests/api/maxDuration.test.ts` |
| `E-054` | Erro 500 de seleção compartilhada sem nenhum registro | `api/shared-selections.ts` |
| `E-055` | Log de webhook não pode carregar mensagem de erro | `api/notification-events-resend.ts`<br>`api/notification-events-whatsapp.ts`<br>`tests/api/notification-events-resend.test.ts` |
| `E-056` | `Cache-Control: no-store` em toda resposta de API | `api/notification-events-resend.ts`<br>`api/notification-events-whatsapp.ts`<br>`tests/api/notification-events-whatsapp.test.ts` |
| `E-057` | Limitar a concorrência de RPC do webhook do WhatsApp | `api/notification-events-whatsapp.ts`<br>`tests/api/notification-events-whatsapp.test.ts` |
| `E-058` | Dado corrompido do banco não é erro do cliente | `api/_lib/sharedSelections.ts`<br>`tests/api/serverless-hardening.test.ts` |
| `E-059` | Status desconhecido de heartbeat não pode passar por saudável | `api/_lib/cronHeartbeats.ts`<br>`tests/api/serverless-hardening.test.ts` |
| `E-060` | Chamada "como usuário" não deve levar credencial de serviço | `api/_lib/siteDatabase.ts`<br>`api/briefing-assets.ts`<br>`api/customer-proposals.ts` |
| `E-061` | Preview por URL de branch recebe 403 nos formulários | `api/_lib/siteOrigin.ts`<br>`tests/api/site-origin.test.ts` |
| `E-062` | Canonical do 404 de produto não reflete a entrada | `api/product-page.ts`<br>`tests/api/product-page.test.ts` |
| `E-063` | Sitemap passa a usar a origem validada | `api/sitemap.ts`<br>`tests/api/sitemap.test.ts` |
| `E-064` | Campo "Nome da campanha" descarta o espaço digitado | `src/context/QuoteCartContext.test.ts`<br>`src/context/quoteCartReducer.ts` |
| `E-065` | Quantidade de kits não aceita apagar nem valor intermediário | `src/pages/KitBuilderPage.test.tsx`<br>`src/pages/KitBuilderPage.tsx`<br>`src/pages/QuotePage.tsx` |
| `E-066` | Sucesso do pedido de ajuste é apagado no mesmo instante | `src/pages/CustomerQuotePage.adjustment.test.tsx`<br>`src/pages/CustomerQuotePage.tsx` |
| `E-067` | Mensagem técnica da RPC chega crua ao cliente | `src/lib/customerAccount.rpc.test.ts`<br>`src/lib/customerAccount.ts`<br>`src/pages/CustomerQuotePage.adjustment.test.tsx` |
| `E-068` | Validação local do ajuste mostra erro de rede | `src/pages/CustomerQuotePage.adjustment.test.tsx`<br>`src/pages/CustomerQuotePage.tsx` |
| `E-069` | "Sair" ignora o erro e deixa a sessão ativa | `src/context/CustomerAuthContext.test.tsx`<br>`src/context/CustomerAuthContext.tsx` |
| `E-070` | "Preparando link…" pode ficar para sempre | `src/lib/sharedSelection.test.ts`<br>`src/lib/sharedSelection.ts` |
| `E-071` | Envio falha com erro cru em Safari antigo | `src/lib/browserCompat.test.ts`<br>`src/lib/browserCompat.ts` |
| `E-072` | Falha de ação no back-office apaga o pedido inteiro | `src/pages/BackofficePage.test.tsx`<br>`src/pages/BackofficePage.tsx` |
| `E-073` | Rascunho de proposta é zerado a cada recarga do detalhe | `src/pages/BackofficePage.test.tsx`<br>`src/pages/BackofficePage.tsx` |
| `E-074` | "Link copiado" permanece depois de a seleção mudar | `src/components/QuoteDrawer.tsx` |
| `E-075` | Área do cliente mostra "Carregando…" e erro ao mesmo tempo | `src/pages/CustomerAccountPage.test.tsx`<br>`src/pages/CustomerAccountPage.tsx` |
| `E-076` | Histórico refaz uma RPC de escrita a cada filtro e a cada mudança de sessão | `src/pages/CustomerAccountPage.test.tsx`<br>`src/pages/CustomerAccountPage.tsx` |
| `E-077` | Validade da proposta usa o fuso do dispositivo | `src/lib/customerAccount.test.ts`<br>`src/lib/customerAccount.ts` |
| `E-078` | Nova tentativa de categorias não volta ao carregamento | `src/lib/hooks.categories.test.tsx`<br>`src/lib/hooks.ts` |
| `E-079` | "Apagar rascunho" não apaga o nome da seleção | `src/pages/QuotePage.tsx` |
| `E-080` | Data inválida derruba a página do cliente | `src/components/SavedSelections.tsx`<br>`src/pages/CustomerAccountPage.tsx`<br>`src/pages/CustomerQuotePage.tsx` |
| `E-081` | Montar kit usa API de identificador sem alternativa | `src/lib/browserCompat.test.ts`<br>`src/lib/browserCompat.ts` |
| `E-082` | Seleção compartilhada e orçamento histórico sem imagem de reserva | `src/lib/images.ts`<br>`src/pages/CustomerQuotePage.adjustment.test.tsx`<br>`src/pages/SharedSelectionPage.test.tsx` |
| `E-083` | Confirmação de exclusão de conta é sensível a maiúsculas | `src/lib/customerAccount.delete.test.ts`<br>`src/lib/customerAccount.ts` |
| `E-084` | Back-office aceita página além do total | `src/pages/BackofficePage.test.tsx`<br>`src/pages/BackofficePage.tsx` |
| `E-085` | Gravação do rascunho a cada tecla e a cada aviso | `src/pages/QuotePage.context.test.tsx`<br>`src/pages/QuotePage.tsx` |
| `E-086` | Rascunhos de quantidade não são limpos ao remover item | `src/components/QuoteDrawer.tsx`<br>`src/pages/QuotePage.tsx` |
| `E-087` | Proposta assinada abre em nova aba em vez de sair da aplicação | `src/pages/CustomerQuotePage.tsx` |
| `E-088` | Nova tentativa da seleção compartilhada recarrega a página inteira | `src/pages/SharedSelectionPage.tsx` |
| `E-089` | Monte seu kit mostra 12 resultados sem "carregar mais" | `e2e/smoke.spec.ts`<br>`src/pages/KitBuilderPage.e089.test.tsx`<br>`src/pages/KitBuilderPage.tsx` |
| `E-090` | Título da home é lido duas vezes pelo leitor de tela | `e2e/smoke.spec.ts` |
| `E-091` | Atributo de nome proibido em 14 elementos sem papel | `e2e/smoke.spec.ts` |
| `E-092` | Campo de arquivo oculto continua na ordem de tabulação | `src/components/BriefingAssetUploader.test.tsx` |
| `E-093` | Alerta de indisponibilidade recebe foco sem indicador visível | `src/pages/QuotePage.context.test.tsx` |
| `E-094` | Passo futuro do briefing com contraste abaixo do mínimo | `e2e/smoke.spec.ts`<br>`src/pages/QuotePage.context.test.tsx` |
| `E-095` | Diferença na tabela de comparação indicada só por cor | `e2e/smoke.spec.ts`<br>`src/components/CatalogComparisonTray.tsx` |
| `E-096` | Chips de filtro não dizem que removem o filtro | `e2e/smoke.spec.ts` |
| `E-097` | Avisos montados já com conteúdo não são anunciados | `e2e/smoke.spec.ts`<br>`src/components/Layout.tsx`<br>`src/lib/liveRegion.ts` |
| `E-098` | Rolagem suave ignora a preferência por menos movimento | `src/lib/useCatalogPageState.ts` |
| `E-099` | Botão de comparar desabilitado esconde o motivo | `e2e/smoke.spec.ts`<br>`src/components/CatalogComparisonTray.tsx`<br>`src/lib/useCatalogPageState.test.tsx` |
| `E-100` | Calendário de datas sem nome completo e com tipo só por cor | `e2e/smoke.spec.ts`<br>`src/components/CatalogComparisonTray.tsx`<br>`src/pages/CatalogPage.compare.test.tsx` |
| `E-101` | Erro de e-mail no login sem marcação nem foco | `e2e/smoke.spec.ts`<br>`src/pages/CustomerLoginPage.tsx` |
| `E-102` | Estados de carregamento não são anunciados | `src/components/CatalogFeedback.tsx`<br>`src/components/CatalogFilterPanel.loading.test.tsx`<br>`src/components/CatalogFilterPanel.tsx` |
| `E-103` | Envio de arquivo desabilita o conjunto e derruba o foco | `src/components/BriefingAssetUploader.tsx` |
| `E-104` | Rótulos em inglês sem marcação de idioma | `e2e/smoke.spec.ts` |
| `E-105` | Estado da cor é anunciado duas vezes | `e2e/smoke.spec.ts` |
| `E-106` | Bordas de controles abaixo de 3:1 | `tests/ui/estilos-legibilidade.test.ts` |
| `E-107` | Estado "ativo" desaparece no modo de alto contraste | `e2e/smoke.spec.ts` |
| `E-108` | Varredura automática não cobre tamanho de alvo nem casos indeterminados | `e2e/smoke.spec.ts`<br>`tests/ui/estilos-legibilidade.test.ts` |
| `E-109` | Varredura em sobreposições e nas rotas hoje ignoradas | `e2e/smoke.spec.ts` |
| `E-110` | Home dispara até oito consultas ao catálogo para usar só a imagem | `e2e/performance-network.spec.ts`<br>`e2e/smoke.spec.ts`<br>`src/lib/catalog.requests.test.ts` |
| `E-111` | Script bloqueante no topo de todas as rotas para agir só na home | `api/_lib/pageShell.ts`<br>`e2e/performance-document.spec.ts`<br>`tests/api/page-shell-preload.test.ts` |
| `E-112` | Fontes dos títulos sem pré-carregamento | `e2e/performance-document.spec.ts`<br>`tests/api/page-shell-preload.test.ts` |
| `E-113` | Folha de estilo única de 183 KB entregue em toda rota | `e2e/performance-css.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`tests/ui/classe-so-dentro-de-media.test.ts` |
| `E-114` | Tabela de categorias buscada três vezes na home | `e2e/performance-network.spec.ts`<br>`src/lib/catalog.requests.test.ts`<br>`src/lib/catalog.ts` |
| `E-115` | Contagem exata pedida em toda consulta, inclusive nas de um item | `e2e/performance-network.spec.ts`<br>`src/lib/catalog.requests.test.ts`<br>`src/lib/catalog.ts` |
| `E-116` | Ficha de produto não pré-carrega a imagem que o servidor já conhece | `api/_lib/pageShell.ts`<br>`tests/api/page-shell-preload.test.ts` |
| `E-117` | Relacionados buscam 24 produtos para mostrar quatro | `e2e/performance-network.spec.ts`<br>`src/pages/ProductPage.tsx` |
| `E-118` | Painel de seleção entra no pacote inicial sem ser usado | `scripts/check-performance-budget.mjs` |
| `E-119` | Sem conexão antecipada ao host do catálogo | `tests/api/page-shell-preload.test.ts` |
| `E-120` | Mesma imagem original servida para quatro tamanhos diferentes | `docs/contexto/regras/manual/recusas-infra-20261201.md` |
| `E-121` | Listas longas sem carregamento adiado | `e2e/performance-document.spec.ts` |
| `E-122` | Imagem ampliada sem dimensão declarada no elemento | `e2e/performance-document.spec.ts` |
| `E-123` | Logotipo de 800 por 420 pixels servido em tamanho pequeno | `e2e/performance-document.spec.ts`<br>`e2e/smoke.spec.ts` |
| `E-124` | Fonte carregada em toda página para uma assinatura do rodapé | `e2e/performance-fonts.spec.ts`<br>`tests/ui/gift-lovers-signature.test.tsx` |
| `E-125` | 24 cartões re-renderizam a cada tecla digitada na busca | `src/components/ProductCard.tsx`<br>`src/pages/CatalogPage.tsx`<br>`tests/ui/product-card-memo.test.tsx` |
| `E-126` | Voltar ao catálogo refaz a consulta e mostra esqueleto | `e2e/performance-network.spec.ts`<br>`src/lib/catalogInfinite.test.tsx`<br>`src/lib/catalogInfinite.ts` |
| `E-127` | Medir o que o usuário sente, não só os bytes **[regra 8]** | `e2e/web-vitals.spec.ts` |
| `E-128` | Título e descrição do servidor divergem do que o cliente grava | `api/site-page.ts`<br>`shared/pageMeta.ts`<br>`tests/ui/seo-route-parity.test.tsx` |
| `E-129` | Sufixo do título de coleção difere entre servidor e cliente | `api/site-page.ts` |
| `E-130` | Descrição das páginas de data difere entre servidor e cliente | `tests/ui/seo-route-parity.test.tsx` |
| `E-131` | Dado estruturado do produto piora na hidratação | `shared/structuredData.ts`<br>`src/lib/productSeo.ts`<br>`src/pages/ProductPage.tsx` |
| `E-132` | Descrição do produto cortada em tamanhos diferentes | `shared/structuredData.ts`<br>`src/lib/productSeo.ts`<br>`src/pages/ProductPage.tsx` |
| `E-133` | Trilha de navegação não é publicada | `api/site-page.ts`<br>`shared/structuredData.ts`<br>`src/pages/CatalogsPage.tsx` |
| `E-134` | Produtos sem data de última modificação | `api/sitemap.ts` |
| `E-135` | URL com barra no fim responde 404 enquanto a página aparece | `tests/ui/seo-shell-infra.test.tsx` |
| `E-136` | Landings de ideias listadas à mão | `api/sitemap.ts`<br>`tests/api/sitemap-idea-landings.test.ts` |
| `E-137` | Caminho das funções não é bloqueado para rastreadores | `tests/ui/seo-shell-infra.test.tsx` |
| `E-138` | Ano futuro das datas indexável sem estar no sitemap | `api/site-page.ts`<br>`src/pages/CommemorativeDatesPage.tsx`<br>`tests/api/site-page.test.ts` |
| `E-139` | Dado da organização só existe no cliente | `src/pages/HomePage.tsx`<br>`tests/ui/seo-shell-infra.test.tsx` |
| `E-140` | Metadados de compartilhamento incompletos | `api/_lib/pageShell.ts`<br>`shared/socialMeta.ts`<br>`src/components/Seo.tsx` |
| `E-141` | Página não indexável publica canonical para si mesma | `api/_lib/pageShell.ts`<br>`src/components/Seo.tsx`<br>`tests/api/product-page.test.ts` |
| `E-142` | Shell do servidor não tem texto nenhum no corpo | `api/_lib/pageShell.ts`<br>`tests/ui/seo-shell-infra.test.tsx` |
| `E-143` | Política explícita para o catálogo com parâmetros | `shared/catalogIndexing.ts`<br>`tests/ui/seo-route-parity.test.tsx` |
| `E-144` | Menu móvel não rola e esconde os últimos links | `tests/ui/menu-movel-rolagem.test.tsx` |
| `E-145` | Campos com fonte pequena fazem o iOS dar zoom | `scripts/check-performance-budget.mjs` |
| `E-146` | Botão flutuante cobre o aviso de desfazer | `e2e/smoke.spec.ts` |
| `E-147` | Botão flutuante cobre as ações da comparação | `e2e/smoke.spec.ts`<br>`tests/scripts/areas-seguras-e-camadas.test.ts` |
| `E-148` | Indicador de etapas do briefing perde os rótulos no celular | `e2e/smoke.spec.ts` |
| `E-149` | "Limpar seleção" apaga sem confirmar em uma das telas | `scripts/check-performance-budget.mjs` |
| `E-150` | Quantidade abaixo do mínimo é corrigida em silêncio | `scripts/check-performance-budget.mjs`<br>`src/components/QuoteDrawer.test.tsx`<br>`src/lib/quantityAdjustment.test.ts` |
| `E-151` | Cinco nomes para a mesma coisa | `tests/ui/glossario-jornada.test.ts` |
| `E-152` | Lista de canais mostra "Sem preferência" duas vezes | `src/components/ConversationForm.test.tsx` |
| `E-153` | Controles frequentes abaixo de 44 pixels | `tests/ui/estilos-legibilidade.test.ts` |
| `E-154` | Textos de apoio abaixo de 10 pixels | `tests/ui/estilos-legibilidade.test.ts` |
| `E-155` | Campos de busca sem o teclado e o tipo adequados | `src/components/SearchAutocomplete.test.tsx` |
| `E-156` | Reenvio do acesso existe, mas é invisível e sem intervalo mínimo | `src/pages/CustomerLoginPage.tsx`<br>`tests/ui/reenvio-acesso.test.tsx` |
| `E-157` | Definir senha mistura três causas de erro e manda pedir novo link sem link | `scripts/check-performance-budget.mjs`<br>`src/pages/SetPasswordPage.test.tsx`<br>`src/pages/SetPasswordPage.tsx` |
| `E-158` | Canal escolhido sem o dado de contato correspondente | `src/components/ConversationForm.test.tsx` |
| `E-159` | Bloco de erro de envio não oferece canal alternativo | `scripts/check-performance-budget.mjs`<br>`src/components/ConversationForm.test.tsx`<br>`src/pages/QuotePage.context.test.tsx` |
| `E-160` | 404 sem busca e com uma única saída | `src/pages/NotFoundPage.test.tsx` |
| `E-161` | Nenhum teste cobre estouro horizontal nas rotas de conversão | `e2e/smoke.spec.ts` |
| `E-162` | Dependência circular entre o tratador de lead e o cron de notificações | `api/_lib/apiTypes.ts`<br>`api/_lib/leadHandler.ts`<br>`tests/api/architecture-boundaries.test.ts` |
| `E-163` | Quatro implementações diferentes de chamada ao banco isolado | `api/_lib/siteDatabase.ts`<br>`tests/api/architecture-boundaries.test.ts` |
| `E-164` | Duas chamadas de RPC fora do contrato tipado | `api/_lib/commercialTeamAlerts.ts`<br>`api/_lib/sharedSelections.ts`<br>`api/_lib/siteDatabase.ts` |
| `E-165` | Padrão de identificador redefinido em cinco arquivos com duas formas | `api/_lib/identifiers.ts`<br>`tests/api/architecture-boundaries.test.ts` |
| `E-166` | Validação de contato duplicada entre front e funções | `api/_lib/schemas/lead.ts`<br>`shared/contactRules.ts`<br>`src/lib/contactDraft.test.ts` |
| `E-167` | Origem pública fixa em oito arquivos, dois ignorando a variável | `api/_lib/publicProductPage.ts`<br>`shared/campaignCard.ts`<br>`shared/siteOrigin.ts` |
| `E-168` | Variáveis de ambiente lidas em dez módulos do front | `src/lib/siteSupabase.test.ts`<br>`src/lib/siteSupabaseConfig.ts` |
| `E-169` | Chave do catálogo resolvida de três formas diferentes | `api/_lib/catalogValidation.ts`<br>`api/_lib/publicProductPage.ts`<br>`api/sitemap.ts` |
| `E-170` | Versão do aviso de privacidade literal em seis pontos | `shared/privacyNotice.ts`<br>`src/lib/privacyNotice.test.ts`<br>`tests/api/privacy-notice-version.test.ts` |
| `E-171` | Chaves de armazenamento local espalhadas em onze arquivos | `scripts/check-performance-budget.mjs`<br>`src/lib/personalDataReset.ts`<br>`src/lib/storageKeys.ts` |
| `E-172` | Erro de uma página derruba o cabeçalho e a navegação | `src/App.tsx`<br>`tests/ui/app-route-boundary.test.tsx`<br>`tests/ui/barreira-erro-por-rota.test.tsx` |
| `E-173` | Gate de qualidade enumera 25 testes à mão e esquece cinco suítes | `scripts/run-node-tests.mjs`<br>`tests/run-node-tests.node.mjs` |
| `E-174` | Registro direto no console em 16 pontos das funções | `api/_lib/observability.ts`<br>`src/components/AppErrorBoundary.tsx`<br>`tests/api/architecture-boundaries.test.ts` |
| `E-175` | Camada de funções importa tipos do front | `api/_lib/siteRpcContract.ts` |
| `E-176` | Quatro arquivos acima de 500 linhas concentram responsabilidades distintas | `api/_lib/notificationProviders.ts`<br>`api/_lib/notificationTypes.ts`<br>`src/lib/catalogTransport.test.ts` |
| `E-177` | Navegadores de teste baixados do zero em toda execução **[regra 8]** | `.github/workflows/quality.yml` |
| `E-178` | Verificação pós-deploy não cobre a rota de produto **[regra 8]** | `scripts/smoke-deployment.mjs` |
| `E-179` | Nenhum inventário dos segredos usados só pelo CI **[regra 8]** | `scripts/validate-env-example.mjs`<br>`tests/validate-env-example.node.mjs` |
| `E-180` | Binário de lint de workflow instalado sem conferir integridade **[regra 8]** | `.github/workflows/workflows-lint.yml` |
| `E-181` | Um job herda a credencial do Actions no repositório clonado **[regra 8]** | `.github/workflows/release.yml` |
| `E-182` | Contrato do artefato de deploy só é verificado depois do merge **[regra 8]** | `tests/api/vercelContract.test.ts` |
| `E-183` | Build do empacotador roda três vezes e a suíte roda duas **[regra 8]** | `.github/workflows/quality.yml`<br>`scripts/check-performance-budget.mjs` |
| `E-184` | Mensagem do servidor com nome técnico de campo chega ao visitante | `src/lib/http.test.ts`<br>`src/lib/http.ts`<br>`src/pages/QuotePage.context.test.tsx` |
| `E-185` | Erro bruto do banco e erro de configuração renderizados como texto da interface | `e2e/smoke.spec.ts`<br>`src/lib/catalog.requests.test.ts`<br>`src/lib/catalog.test.ts` |
| `E-186` | Aviso de privacidade não nomeia controlador, encarregado nem base legal | `src/pages/PrivacyPage.tsx`<br>`tests/ui/aviso-privacidade.test.tsx` |
| `E-187` | Transferência internacional de dados não é informada | `src/pages/PrivacyPage.test.tsx`<br>`src/pages/PrivacyPage.tsx` |
| `E-188` | Recibo de consentimento datado pelo relógio do visitante | `api/_lib/contracts.ts`<br>`api/_lib/schemas/lead.ts`<br>`api/_lib/siteDatabase.ts` |
| `E-189` | Aviso de privacidade distante do ponto de coleta no acesso à conta | `src/pages/CustomerLoginPage.tsx`<br>`tests/ui/reenvio-acesso.test.tsx` |
| `E-190` | Data em formato técnico no e-mail, agenda no fuso do navegador e arquivo de calendário incompleto | `src/lib/commemorativeDates.test.ts`<br>`src/lib/commemorativeDates.ts`<br>`src/lib/quoteRequest.test.ts` |
| `N-001` | [alto · S] · Preservar a origem no link de produto | `e2e/smoke.spec.ts`<br>`src/components/BackLink.tsx`<br>`src/components/ProductCard.tsx` |
| `N-002` | [alto · S] · "Voltar aos resultados" na ficha de produto | `e2e/smoke.spec.ts`<br>`src/components/BackLink.tsx`<br>`src/lib/catalogReturn.test.ts` |
| `N-003` | [alto · S] · Componente único de retorno | `src/components/BackLink.tsx` |
| `N-004` | [alto · S] · Allowlist de rotas de retorno depois do login | `e2e/smoke.spec.ts`<br>`src/lib/customerAccount.test.ts`<br>`src/lib/customerAccount.ts` |
| `N-005` | [alto · S] · Propagar o destino de retorno em todos os convites de login | `e2e/smoke.spec.ts` |
| `N-006` | [alto · S] · Memória da última lista vista | `e2e/journey.spec.ts`<br>`src/lib/catalogReturn.test.ts`<br>`src/lib/catalogReturn.ts` |
| `N-007` | [alto · S] · "Voltar ao kit" quando a seleção nasceu no montar kit | `src/lib/quoteOrigin.test.ts`<br>`src/lib/quoteOrigin.ts`<br>`src/pages/KitBuilderPage.tsx` |
| `N-008` | [médio · S] · Preservar os filtros da lista ao abrir e voltar do detalhe do orçamento | `src/pages/CustomerAccountPage.tsx`<br>`src/pages/CustomerQuotePage.return.test.tsx`<br>`src/pages/CustomerQuotePage.tsx` |
| `N-009` | [médio · S] · Ações de retorno nas telas de "não encontrado" | `src/components/ReturnActions.tsx`<br>`src/pages/NotFoundPage.test.tsx` |
| `N-010` | [médio · S] · Vocabulário único de direção | `src/components/BackLink.tsx`<br>`src/components/ReturnActions.tsx` |
| `N-011` | [médio · S] · Retorno na área do cliente com sessão visível | `src/pages/CustomerQuotePage.return.test.tsx` |
| `N-012` | [médio · S] · Mensagem contextual quando o link de acesso expirou | `src/pages/CustomerLoginPage.test.tsx`<br>`src/pages/CustomerLoginPage.tsx`<br>`src/pages/SetPasswordPage.test.tsx` |
| `N-013` | [médio · S] · Saída explícita para o catálogo na seleção compartilhada | `src/pages/SharedSelectionPage.tsx` |
| `N-014` | [médio · M] · Rota própria para a confirmação do orçamento | `api/site-page.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/App.tsx` |
| `N-015` | [médio · S] · Retorno do briefing para a seleção sem perder itens | `e2e/journey.spec.ts`<br>`src/components/QuoteDrawer.tsx`<br>`src/lib/quoteOrigin.test.ts` |
| `N-016` | [médio · S] · Política explícita de empilhar ou substituir no histórico | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-017` | [médio · S] · Histórico navegável no back-office | `e2e/backoffice.spec.ts`<br>`src/pages/BackofficePage.history.test.tsx`<br>`src/pages/BackofficePage.tsx` |
| `N-018` | [baixo · S] · Trilha completa na ficha de produto | `src/components/Breadcrumbs.test.tsx`<br>`src/pages/ProductPage.tsx` |
| `N-019` | [baixo · S] · Persistir a posição de rolagem entre recarregamentos | `src/App.tsx`<br>`src/lib/scrollRestoration.test.ts`<br>`src/lib/scrollRestoration.ts` |
| `N-020` | [médio · S] · Testes de retorno no fluxo principal | `e2e/smoke.spec.ts` |
| `N-021` | [médio · S] · Retorno visível no cabeçalho das landings de ideias | `src/pages/IdeaLandingPage.tsx` |
| `N-022` | [médio · S] · Retorno no cabeçalho das coleções e das datas | `src/pages/CatalogsPage.tsx` |
| `N-023` | [baixo · S] · Retorno no montar kit | `src/pages/KitBuilderPage.tsx` |
| `N-024` | [baixo · S] · Rótulo de retorno que nomeia o destino | `src/components/BackLink.tsx`<br>`src/components/ReturnActions.tsx`<br>`src/lib/catalogReturn.test.ts` |
| `N-025` | [baixo · S] · Área de toque e espaçamento do retorno no celular | `src/components/BackLink.tsx` |
| `N-026` | [baixo · S] · Ordem de tabulação do retorno | `src/components/BackLink.tsx` |
| `N-027` | [baixo · S] · Evento de uso do retorno | `src/components/BackLink.tsx`<br>`src/components/ReturnActions.tsx`<br>`src/lib/analytics.test.ts` |
| `N-028` | [baixo · S] · Documentar a política de retorno | `docs/agentes/regras-dominio.md`<br>`src/components/Layout.tsx` |
| `N-029` | [alto · M] · Ligar as sobreposições ao histórico | `src/components/Layout.tsx`<br>`src/components/ProductGallery.tsx`<br>`src/components/QuoteDrawer.tsx` |
| `N-030` | [alto · S] · Comitar o que foi digitado antes de qualquer fechamento | `src/components/QuoteDrawer.test.tsx`<br>`src/components/QuoteDrawer.tsx` |
| `N-031` | [alto · S] · Não abrir o painel a cada produto adicionado | `e2e/feed-to-briefing.mobile.spec.ts`<br>`src/components/Layout.addNotice.test.tsx`<br>`src/components/Layout.tsx` |
| `N-032` | [alto · L] · Um componente único de sobreposição | `src/components/Layout.tsx`<br>`src/components/QuoteDrawer.tsx`<br>`src/components/SavedSelections.tsx` |
| `N-033` | [médio · S] · Travamento de rolagem com contagem de camadas | `src/lib/scrollLock.test.ts`<br>`src/lib/scrollLock.ts` |
| `N-034` | [médio · M] · Impedir duas sobreposições modais ao mesmo tempo | `src/components/Layout.scrollLock.test.tsx`<br>`src/components/Layout.tsx` |
| `N-035` | [médio · S] · Fundo escurecido e fechar ao toque fora no menu de celular | `src/components/Layout.mobileNav.test.tsx`<br>`src/components/Layout.tsx` |
| `N-036` | [médio · S] · Menu de celular com rolagem interna | `src/components/Layout.tsx`<br>`tests/scripts/menu-rolagem-propria.test.ts`<br>`tests/ui/menu-movel-rolagem.test.tsx` |
| `N-037` | [médio · S] · Aviso de desfazer não pode ficar sob o painel | `e2e/feed-to-briefing.mobile.spec.ts`<br>`src/components/Layout.tsx` |
| `N-038` | [médio · S] · Escala de camadas em variáveis | `src/styles/README.md` |
| `N-039` | [médio · S] · Avisos com pausa e duração mínima | `src/components/Layout.tsx`<br>`src/context/QuoteCartContext.tsx`<br>`src/context/QuoteCartNotices.test.tsx` |
| `N-040` | [médio · S] · Retorno de foco com verificação de existência | `src/lib/overlayDismiss.test.ts`<br>`src/lib/overlayDismiss.ts` |
| `N-041` | [médio · S] · Tirar a confirmação de limpar do ciclo do painel | `src/components/QuoteDrawer.tsx` |
| `N-042` | [baixo · S] · Fechar o fundo no clique completo, não no pressionar | `e2e/smoke.spec.ts`<br>`src/lib/overlayDismiss.test.ts`<br>`src/lib/overlayDismiss.ts` |
| `N-043` | [médio · M] · Marcar o fundo como inerte enquanto há sobreposição | `e2e/smoke.spec.ts`<br>`src/lib/useBackgroundInert.test.tsx`<br>`src/lib/useBackgroundInert.ts` |
| `N-044` | [baixo · S] · Dois diálogos de seleções salvas compartilham a mesma referência | `src/components/SavedSelections.tsx` |
| `N-045` | [baixo · S] · Gatilhos declarando que abrem diálogo | `e2e/smoke.spec.ts` |
| `N-046` | [médio · M] · Alternativa de histórico via URL para o painel de seleção | `e2e/smoke.spec.ts`<br>`src/components/QuoteDrawer.test.tsx`<br>`src/components/QuoteDrawer.tsx` |
| `N-047` | [médio · S] · Guarda de saída com dados não salvos | `e2e/journey.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/ConversationForm.tsx` |
| `N-048` | [médio · S] · Rascunho do formulário de contato | `src/components/ConversationForm.tsx`<br>`src/lib/contactDraft.ts` |
| `N-049` | [médio · S] · Instrumentar abertura e fechamento de sobreposição | `src/lib/analytics.ts` |
| `N-050` | [médio · S] · Testes de sobreposição: retorno, foco e empilhamento | `e2e/smoke.spec.ts`<br>`src/components/Layout.tsx` |
| `N-051` | [alto · S] · Componente de trilha reutilizável | `src/components/Breadcrumbs.test.tsx`<br>`src/components/Breadcrumbs.tsx`<br>`src/pages/ProductPage.tsx` |
| `N-052` | [alto · S] · Menu ativo por seção, não por igualdade de rota | `src/components/Layout.tsx`<br>`tests/ui/menu-ativo-secao.test.tsx` |
| `N-053` | [alto · S] · Trilha publicada também como dado estruturado | `src/components/Breadcrumbs.tsx` |
| `N-054` | [alto · S] · Fonte única de título e descrição por rota | `shared/pageMeta.ts` |
| `N-055` | [alto · S] · Anunciar a mudança de página para leitor de tela | `src/components/RouteAnnouncer.test.tsx`<br>`src/components/RouteAnnouncer.tsx`<br>`src/components/Seo.tsx` |
| `N-056` | [alto · M] · Contexto de origem no catálogo | `e2e/smoke.spec.ts`<br>`src/lib/ideaLandings.test.ts`<br>`src/lib/ideaLandings.ts` |
| `N-057` | [alto · M] · Nome da data comemorativa visível no catálogo | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-058` | [médio · S] · Vocabulário único de navegação | `e2e/journey.spec.ts`<br>`src/lib/navigation.ts`<br>`tests/ui/vocabulario-navegacao.test.ts` |
| `N-059` | [médio · S] · Desambiguar "minha seleção" | `src/lib/navigation.ts`<br>`tests/ui/vocabulario-navegacao.test.ts` |
| `N-060` | [médio · S] · Indicador visível do item ativo no menu de celular | `src/components/Layout.tsx` |
| `N-061` | [médio · S] · Trilha nas páginas de segundo nível | `tests/ui/trilha-segundo-nivel.test.ts` |
| `N-062` | [médio · S] · Primeiro título único e coerente com o menu | `tests/ui/vocabulario-navegacao.test.ts` |
| `N-063` | [médio · S] · Home espelhando a hierarquia do menu | `e2e/smoke.spec.ts`<br>`src/pages/HomePage.tsx` |
| `N-064` | [médio · S] · Botão de voltar ao topo e foco nos resultados ao paginar | `e2e/catalog-continuo.spec.ts`<br>`e2e/smoke.spec.ts`<br>`src/components/BackToTop.tsx` |
| `N-065` | [médio · M] · Índice de ideias e entrada no menu | `api/site-page.ts`<br>`api/sitemap.ts`<br>`e2e/smoke.spec.ts` |
| `N-066` | [médio · S] · Atalhos de pular para filtros e resultados | `e2e/skip-links.spec.ts`<br>`src/pages/CatalogPage.tsx`<br>`tests/ui/atalho-de-resultados.test.ts` |
| `N-067` | [médio · S] · 404 com busca e caminhos populares | `e2e/account-journeys.spec.ts`<br>`src/pages/NotFoundPage.test.tsx`<br>`src/pages/NotFoundPage.tsx` |
| `N-068` | [baixo · M] · Página de mapa do site | `api/site-page.ts`<br>`api/sitemap.ts`<br>`e2e/smoke.spec.ts` |
| `N-069` | [baixo · S] · Trilha e sessão na área do cliente | `src/pages/CustomerQuotePage.return.test.tsx` |
| `N-070` | [médio · S] · Rótulos de seção coerentes nos painéis | `e2e/filter-labels.spec.ts` |
| `N-071` | [baixo · S] · Rótulo do destino nos chips da home | `e2e/home-labels.spec.ts`<br>`src/pages/HomePage.tsx` |
| `N-072` | [baixo · S] · Rótulo ambíguo de abertura da seleção na home | `e2e/home-labels.spec.ts` |
| `N-073` | [médio · S] · Eventos de orientação | `src/components/Breadcrumbs.tsx`<br>`src/components/InternalBreadcrumbs.test.tsx`<br>`src/components/InternalBreadcrumbs.tsx` |
| `N-074` | [médio · M] · Testes de orientação | `e2e/navigation.spec.ts` |
| `N-075` | [alto · S] · Barra de progresso de rota no topo | `src/App.tsx`<br>`src/components/RouteProgress.test.tsx`<br>`src/components/RouteProgress.tsx` |
| `N-076` | [alto · M] · Conteúdo inicial no documento em vez de tela branca | `src/main.tsx`<br>`tests/scripts/app-shell-sem-tela-branca.test.ts` |
| `N-077` | [alto · M] · Esqueleto por rota, com a silhueta da página de destino | `src/App.tsx`<br>`src/components/RouteSkeleton.test.tsx`<br>`src/components/RouteSkeleton.tsx` |
| `N-078` | [alto · M] · Manter a tela atual durante a troca de rota | `src/App.tsx`<br>`src/components/RouteTransition.test.tsx`<br>`src/components/RouteTransition.tsx` |
| `N-079` | [alto · S] · Indicador de carregamento que sobrevive à preferência de menos movimento | `tests/scripts/reduced-motion-feedback.test.ts` |
| `N-080` | [alto · S] · Estado pressionado em toda a camada de ação | `tests/scripts/reduced-motion-feedback.test.ts` |
| `N-081` | [alto · S] · Indicador de envio no botão do briefing | `tests/scripts/reduced-motion-feedback.test.ts` |
| `N-082` | [alto · S] · Mesmo indicador no formulário de contato | `src/components/ConversationForm.test.tsx`<br>`tests/scripts/reduced-motion-feedback.test.ts` |
| `N-083` | [alto · M] · Pré-carregar a rota pela intenção | `src/components/PrefetchLink.test.tsx`<br>`src/components/PrefetchLink.tsx`<br>`src/lib/routePrefetch.test.ts` |
| `N-084` | [alto · S] · Erro de rota dentro do layout | `src/components/AppErrorBoundary.test.tsx`<br>`src/components/AppErrorBoundary.tsx` |
| `N-085` | [alto · S] · Esqueleto do produto alinhado ao layout real | `src/components/CatalogFeedback.tsx`<br>`src/pages/ProductPage.tsx` |
| `N-086` | [médio · S] · Esqueleto da ficha anunciado para leitor de tela | `src/pages/ProductPage.tsx` |
| `N-087` | [médio · S] · Contrato único de acessibilidade dos esqueletos | `src/components/CatalogFeedback.tsx`<br>`src/components/LoadingSurface.tsx` |
| `N-088` | [médio · S] · Região de espera com texto real | `src/App.tsx`<br>`src/components/RouteFallback.test.tsx` |
| `N-089` | [médio · M] · Transições de elemento entre lista e ficha | `src/components/ProductCard.tsx`<br>`src/components/ProductGallery.tsx` |
| `N-090` | [médio · S] · Paginar e filtrar sem apagar a grade | `src/pages/CatalogPage.tsx`<br>`tests/scripts/catalogo-refino-sem-esqueleto.test.ts` |
| `N-091` | [médio · S] · Comportamento de rolagem respeitando a preferência de movimento | `src/lib/scrollBehavior.test.ts`<br>`src/lib/scrollBehavior.ts`<br>`src/lib/useCatalogPageState.ts` |
| `N-092` | [médio · S] · Mensagem escalonada para espera longa | `src/lib/useSlowLoadingNotice.test.tsx`<br>`src/lib/useSlowLoadingNotice.ts`<br>`src/pages/CatalogPage.tsx` |
| `N-093` | [médio · S] · Nova tentativa com estado próprio | `src/components/CatalogFeedback.test.tsx`<br>`src/components/CatalogFeedback.tsx` |
| `N-094` | [baixo · S] · Declarar as dimensões da imagem ampliada | `src/components/ProductGallery.tsx`<br>`tests/scripts/galeria-dimensoes.test.ts` |
| `N-095` | [médio · S] · Foco no título ao chegar à confirmação | `src/lib/useInitialSuccessScroll.test.tsx`<br>`src/lib/useInitialSuccessScroll.ts`<br>`src/pages/QuotePage.context.test.tsx` |
| `N-096` | [médio · S] · Instrumentar falha de carregamento | `src/components/AppErrorBoundary.tsx`<br>`src/components/CatalogFeedback.tsx`<br>`src/lib/analytics.ts` |
| `N-097` | [baixo · S] · Transição de entrada do painel respeitando a preferência | `tests/scripts/sobreposicao-transicao.test.ts` |
| `N-098` | [baixo · S] · Transição de hover e foco somente onde há ponteiro | `tests/scripts/reduced-motion-feedback.test.ts` |
| `N-099` | [médio · S] · Testes de feedback de navegação | `e2e/smoke.spec.ts` |
| `N-100` | [médio · S] · Orçamento de deslocamento de layout nas rotas principais | `e2e/web-vitals.spec.ts` |
| `N-101` | [alto · S] · Botões do back-office sem estilo nenhum | `tests/ui/botoes-backoffice.test.ts` |
| `N-102` | [alto · M] · Reduzir as variantes de botão a quatro papéis declarados | `tests/ui/css-sem-alvo.test.ts`<br>`tests/ui/tokens-e-botoes-unicos.test.ts` |
| `N-103` | [alto · M] · Eliminar a camada de design duplicada | `tests/ui/tokens-e-botoes-unicos.test.ts` |
| `N-104` | [alto · S] · Indicador de seção atual no menu de celular | `src/components/Layout.tsx`<br>`tests/ui/menu-celular-ativo.test.ts` |
| `N-105` | [alto · S] · Glossário de rótulos em um só arquivo | `src/lib/navigation.ts` |
| `N-106` | [alto · S] · Navegação principal enxugada | `src/components/Layout.tsx`<br>`tests/ui/vocabulario-navegacao.test.ts` |
| `N-107` | [médio · S] · Acesso permanente à seleção no celular | `src/components/Layout.tsx`<br>`tests/ui/selecao-visivel.test.ts` |
| `N-108` | [médio · S] · Estado ativo e foco próprios nos botões | `tests/scripts/reduced-motion-feedback.test.ts` |
| `N-109` | [médio · S] · Estados do botão de texto | `tests/ui/estados-botao.test.ts` |
| `N-110` | [médio · S] · Cursor coerente com o motivo do bloqueio | `tests/ui/estados-botao.test.ts` |
| `N-111` | [médio · S] · Alvo de "adicionar" do cartão de produto | `tests/ui/alvos-e-rodape.test.ts` |
| `N-112` | [médio · S] · Navegação secundária do rodapé com alvo e estado | `tests/ui/alvos-e-rodape.test.ts` |
| `N-113` | [médio · S] · Contato acessível no celular | `src/components/Layout.tsx`<br>`tests/ui/contato-no-celular.test.ts` |
| `N-114` | [médio · S] · Botão de fechar único para as sobreposições | `src/components/OverlayCloseButton.tsx`<br>`tests/ui/fechar-unico.test.ts` |
| `N-115` | [médio · M] · Um só padrão de chip de filtro | `tests/ui/chip-de-filtro-unico.test.ts` |
| `N-116` | [baixo · S] · Âncoras de rolagem diferentes de troca de rota | `src/pages/CatalogsPage.tsx`<br>`tests/ui/ancoras-de-rolagem.test.ts` |
| `N-117` | [baixo · S] · Variante de link declarada de fato | `tests/ui/foco-e-variantes-de-link.test.ts` |
| `N-118` | [médio · S] · Documentar o sistema de navegação no próprio repositório | `tests/ui/documentacao-de-navegacao.test.ts` |
| `N-119` | [alto · S] · Devolver o indicador de foco aos campos de busca | `tests/ui/foco-e-variantes-de-link.test.ts` |
| `N-120` | [alto · S] · Token único de anel de foco | `tests/ui/anel-de-foco-unico.test.ts` |
| `N-121` | [alto · M] · Sugestões de busca no padrão correto | `e2e/smoke.spec.ts`<br>`src/components/SearchAutocomplete.test.tsx`<br>`tests/ui/busca-sugestoes-padrao.test.ts` |
| `N-122` | [alto · S] · Anunciar quantas sugestões apareceram | `e2e/smoke.spec.ts`<br>`src/components/SearchAutocomplete.test.tsx`<br>`src/components/SearchAutocomplete.tsx` |
| `N-123` | [alto · M] · Neutralizar o fundo das sobreposições | `tests/ui/roles-e-nomes-de-navegacao.test.ts` |
| `N-124` | [alto · S] · Rolagem interna no painel do menu de celular | `tests/scripts/menu-rolagem-propria.test.ts`<br>`tests/ui/menu-celular-modal.test.ts` |
| `N-125` | [médio · S] · Menu de celular: escolher entre revelação e modal | `src/components/Layout.tsx`<br>`tests/ui/menu-celular-modal.test.ts` |
| `N-126` | [médio · S] · Papel nos contêineres que hoje têm nome ignorado | `e2e/filter-labels.spec.ts`<br>`src/pages/CatalogPage.tsx`<br>`tests/ui/roles-e-nomes-de-navegacao.test.ts` |
| `N-127` | [médio · S] · Anunciar a nova página na troca de rota | `src/components/RouteAnnouncer.tsx` |
| `N-128` | [médio · M] · Altura do cabeçalho medida de verdade | `src/components/Layout.tsx`<br>`tests/ui/altura-do-cabecalho.test.ts`<br>`tests/ui/menu-movel-rolagem.test.tsx` |
| `N-129` | [médio · S] · Aviso de desfazer com tempo suficiente e foco gerenciado | `src/components/Layout.tsx`<br>`src/context/QuoteCartContext.tsx`<br>`src/context/QuoteCartNotices.test.tsx` |
| `N-130` | [médio · S] · Segundo atalho para os resultados do catálogo | `tests/ui/atalho-de-resultados.test.ts` |
| `N-131` | [médio · M] · Marcação de página atual além do menu principal | `src/lib/navigation.ts`<br>`tests/ui/alvos-e-rodape.test.ts`<br>`tests/ui/pagina-atual-e-aviso.test.ts` |
| `N-132` | [médio · S] · Alvo de toque dos atalhos de atendimento | `tests/ui/pagina-atual-e-aviso.test.ts` |
| `N-133` | [médio · S] · Trilha como lista ordenada | `src/components/Breadcrumbs.tsx` |
| `N-134` | [baixo · L] · Pontos de quebra e alturas em unidades relativas | `tests/ui/pontos-de-quebra-relativos.test.ts` |
| `N-135` | [baixo · S] · Miniaturas da galeria navegáveis por teclado | `src/components/ProductGallery.tsx`<br>`tests/ui/galeria-e-trilha.test.tsx` |
| `N-136` | [baixo · S] · Setas de navegação também na galeria em linha | `src/components/ProductGallery.tsx`<br>`tests/ui/galeria-e-trilha.test.tsx` |
| `N-137` | [médio · M] · Testes de acessibilidade da navegação | `e2e/smoke.spec.ts` |
| `N-138` | [médio · M] · Foco programático nos estados vazio e de erro | `src/components/CatalogFeedback.tsx`<br>`src/pages/CatalogPage.tsx`<br>`tests/ui/foco-em-resultados.test.ts` |
| `N-139` | [alto · S] · Aviso de rascunho recuperado, com data e saída | `src/lib/quoteDraft.test.ts`<br>`src/lib/quoteDraft.ts`<br>`src/pages/QuotePage.tsx` |
| `N-140` | [alto · S] · Progresso textual e etapa atual marcada | `src/pages/QuotePage.tsx`<br>`tests/ui/aviso-de-rascunho.test.ts`<br>`tests/ui/etapas-do-orcamento-contraste.test.ts` |
| `N-141` | [alto · M] · Protocolo com endereço próprio, sobrevivente a recarregar | `src/lib/quoteReceipt.ts` |
| `N-142` | [alto · M] · Rascunho da composição do kit | `src/lib/kitDraft.test.ts`<br>`src/lib/kitDraft.ts`<br>`src/pages/KitBuilderPage.test.tsx` |
| `N-143` | [alto · S] · Desfazer ao apagar o rascunho | `src/components/ConversationForm.test.tsx`<br>`src/components/ConversationForm.tsx`<br>`src/pages/QuotePage.context.test.tsx` |
| `N-144` | [alto · M] · Tornar o reenvio do acesso visível, com contagem e foco | `src/pages/CustomerLoginPage.tsx` |
| `N-145` | [alto · M] · Diagnóstico correto do link expirado ✔ feito em 2026-11-29 | `src/pages/AuthConfirmPage.tsx` |
| `N-146` | [médio · M] · Aviso ao trocar a estrutura do kit | `src/pages/KitBuilderPage.test.tsx`<br>`src/pages/KitBuilderPage.tsx` |
| `N-147` | [médio · M] · Validação por campo no momento de sair do campo | `src/pages/QuotePage.tsx` |
| `N-148` | [médio · S] · Erro por campo e medidor de força ao definir senha | `src/pages/SetPasswordPage.test.tsx`<br>`src/pages/SetPasswordPage.tsx` |
| `N-149` | [médio · S] · Recibo visível da senha alterada | `src/pages/SetPasswordPage.tsx` |
| `N-150` | [médio · S] · Rascunho do formulário de contato ✔ feito em 2026-11-29 | `src/lib/contactDraft.ts` |
| `N-151` | [médio · M] · Bloquear o envio durante o anexo e mostrar progresso por arquivo ✔ feito em 2026-11-29 | `src/components/BriefingAssetUploader.tsx` |
| `N-152` | [médio · S] · Anexos no rascunho do briefing | `src/lib/briefingAssets.prune.test.ts`<br>`src/lib/briefingAssets.ts`<br>`src/lib/quoteDraft.test.ts` |
| `N-153` | [médio · S] · Nomear o que veio do orçamento repetido | `src/lib/quoteRepeat.test.ts`<br>`src/lib/quoteRepeat.ts`<br>`src/pages/QuotePage.tsx` |
| `N-154` | [médio · S] · Desfazer ao recomeçar o questionário de campanha | `src/components/CampaignFinder.test.tsx`<br>`src/components/CampaignFinder.tsx` |
| `N-155` | [médio · S] · Desfazer ao remover componente do kit | `src/pages/KitBuilderPage.test.tsx`<br>`src/pages/KitBuilderPage.tsx` |
| `N-156` | [médio · S] · Etapas reais no montar kit | `src/pages/KitBuilderPage.test.tsx`<br>`src/pages/KitBuilderPage.tsx` |
| `N-157` | [médio · S] · Separar as três causas do erro de saída do kit | `src/lib/quoteItems.ts`<br>`src/pages/KitBuilderPage.test.tsx`<br>`src/pages/KitBuilderPage.tsx` |
| `N-158` | [baixo · S] · Gravação do rascunho com atraso curto | `src/pages/QuotePage.tsx` |
| `N-159` | [baixo · S] · Explicar a diferença entre seleção e rascunho na retenção | `src/pages/QuotePage.context.test.tsx` |
| `N-160` | [médio · S] · Eventos de funil dentro dos fluxos de várias etapas | `src/lib/quoteDraft.test.ts`<br>`src/lib/quoteDraft.ts`<br>`src/pages/KitBuilderPage.test.tsx` |
| `N-161` | [alto · S] · Histórico granular: substituir ao refinar, empilhar ao buscar | `src/lib/useCatalogPageState.ts` |
| `N-162` | [alto · S] · Resultados anteriores em estado desatualizado, não esqueleto | `src/lib/useCatalogPageState.analytics.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-163` | [alto · S] · Compartilhar a busca filtrada | `src/pages/CatalogPage.tsx` |
| `N-164` | [alto · M] · Chips como fonte única dos filtros ativos | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts`<br>`src/pages/CatalogPage.tsx` |
| `N-165` | [médio · S] · "Limpar tudo" não deve apagar a ordenação | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-166` | [médio · M] · Comparação na URL e sincronizada entre abas | `e2e/duel.mobile.spec.ts`<br>`src/lib/catalogComparison.test.ts`<br>`src/lib/catalogComparison.ts` |
| `N-167` | [médio · S] · Foco preservado ao remover um chip de filtro | `src/pages/CatalogPage.tsx` |
| `N-168` | [médio · M] · Painel de filtros de celular no histórico | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-169` | [médio · M] · Estado vazio que remove um filtro por vez | `src/components/CatalogFeedback.test.tsx`<br>`src/components/CatalogFeedback.tsx` |
| `N-170` | [médio · M] · Buscas recentes no campo de busca | `src/components/SearchAutocomplete.recent.test.tsx`<br>`src/components/SearchAutocomplete.tsx`<br>`src/lib/recentSearches.ts` |
| `N-171` | [médio · S] · Primeira sugestão sempre "buscar o termo digitado" | `e2e/smoke.spec.ts`<br>`src/components/SearchAutocomplete.test.tsx`<br>`src/lib/search.test.ts` |
| `N-172` | [médio · S] · Anunciar a contagem de filtros junto ao total de resultados | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts`<br>`src/pages/CatalogPage.tsx` |
| `N-173` | [médio · M] · Paginar com âncora nos resultados | `src/pages/CatalogPage.tsx` |
| `N-174` | [médio · M] · Sinais do briefing como chips removíveis | `src/lib/campaignPresets.ts`<br>`src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-175` | [baixo · S] · Vocabulário único de parâmetro de categoria | `src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-176` | [baixo · S] · Rascunho do termo de busca por sessão | `src/lib/searchDraft.test.ts`<br>`src/lib/searchDraft.ts`<br>`src/lib/useCatalogPageState.test.tsx` |
| `N-177` | [médio · M] · Canonical e indexação do catálogo por lista de parâmetros | `api/site-page.ts`<br>`shared/catalogIndexing.test.ts`<br>`shared/catalogIndexing.ts` |
| `N-178` | [médio · S] · Evento por filtro aplicado | `src/lib/analytics.ts`<br>`src/lib/useCatalogPageState.test.tsx`<br>`src/lib/useCatalogPageState.ts` |
| `N-179` | [alto · M] · Feedback de toque em toda a camada de ação | `tests/scripts/reduced-motion-feedback.test.ts` |
| `N-180` | [alto · S] · Campos que fazem o iOS dar zoom ao focar | `tests/scripts/campo-sem-zoom.test.ts` |
| `N-181` | [alto · S] · Menu de celular com rolagem própria | `tests/scripts/menu-rolagem-propria.test.ts` |
| `N-182` | [alto · M] · Teclado virtual cobre a ação principal do painel | `src/components/Layout.tsx`<br>`src/components/Layout.viewportHeight.test.tsx` |
| `N-183` | [alto · M] · Manifesto de aplicativo, ícone de toque e cor de tema | `tests/scripts/manifesto-aplicativo.test.ts` |
| `N-184` | [médio · S] · Área segura em todos os elementos fixos | `tests/scripts/areas-seguras-e-camadas.test.ts` |
| `N-185` | [médio · M] · Deslizar entre as fotos do produto | `src/components/ProductGallery.tsx`<br>`src/lib/swipeGesture.test.ts`<br>`src/lib/swipeGesture.ts` |
| `N-186` | [médio · M] · Bandeja de comparação e botão flutuante deixam de brigar | `tests/scripts/areas-seguras-e-camadas.test.ts` |
| `N-187` | [médio · S] · Fechar sobreposição tocando fora, de forma confiável no iOS | `src/lib/overlayDismiss.test.ts`<br>`src/lib/overlayDismiss.ts` |
| `N-188` | [médio · M] · Rolagem aninhada no painel de filtros | `tests/scripts/areas-seguras-e-camadas.test.ts` |
| `N-189` | [médio · M] · Modo horizontal e faixa de tablet | `tests/scripts/areas-seguras-e-camadas.test.ts` |
| `N-190` | [médio · M] · Testes em tablet, modo horizontal e largura estreita | `e2e/helpers/overflow.ts`<br>`e2e/viewports.spec.ts` |
| `N-191` | [alto · S] · Caminho de reserva por e-mail invisível no funil | `src/lib/analytics.ts`<br>`src/pages/QuotePage.context.test.tsx`<br>`src/pages/QuotePage.tsx` |
| `N-192` | [alto · M] · Abrir a seleção passa a ser um evento | `src/components/Layout.tsx`<br>`src/context/QuoteCartContext.tsx`<br>`src/context/quoteCart.ts` |
| `N-193` | [alto · S] · Abandono de etapa visível | `src/lib/analytics.ts` |
| `N-194` | [alto · S] · Retomada e descarte de rascunho medidos | `src/lib/analytics.ts` |
| `N-195` | [alto · S] · Evento de navegação por destino e superfície | `src/components/Layout.tsx`<br>`src/lib/analytics.ts` |
| `N-196` | [médio · M] · Falha de carregamento e nova tentativa medidas | `src/components/CatalogFeedback.tsx`<br>`src/lib/analytics.test.ts`<br>`src/lib/analytics.ts` |
| `N-197` | [médio · M] · Asserção de evento nos testes de jornada | `e2e/helpers/analytics.ts`<br>`e2e/journey.spec.ts` |
| `N-198` | [médio · S] · Guarda de contrato dos eventos | `scripts/validate-analytics-contract.mjs` |
| `N-199` | [médio · M] · Base técnica para comparar duas variantes | `src/lib/experiments.test.ts`<br>`src/lib/experiments.ts`<br>`src/lib/storageKeys.ts` |
| `N-200` | [médio · S] · Dicionário de métricas e respeito à preferência de não rastrear | `src/lib/analytics.ts`<br>`src/lib/analyticsConsent.test.ts`<br>`src/lib/analyticsConsent.ts` |
| `Z-003` | Branch e PR do próprio plano | `tests/planos-indice.node.mjs` |
| `Z-004` | Pasta `content/` e esquema dos arquivos de conteúdo | `scripts/content/import-sheet.mjs`<br>`tests/planos-indice.node.mjs` |
| `Z-005` | `src/lib/pg4/README.md` e política de porte | `tests/planos-indice.node.mjs`<br>`tests/vendor-pg4-headers.node.mjs` |
| `Z-006` | Prefixo `Z` no índice de execução | `tests/planos-indice.node.mjs` |
| `Z-007` | Flags de experiência | `scripts/check-performance-budget.mjs`<br>`src/components/MobileHomeGate.tsx`<br>`src/lib/featureFlags.test.ts` |
| `Z-008` | Eventos de funil novos no mapa de analytics | `scripts/check-performance-budget.mjs`<br>`src/components/feed/FeedShell.tsx`<br>`src/lib/analytics.test.ts` |
| `Z-009` | Dois limites novos no verificador de persuasão | `api/_lib/persuasionGuard.ts`<br>`scripts/validate-persuasion-limits.mjs`<br>`shared/persuasionLimits.ts` |
| `Z-010` | Guia de voz de uma página | `scripts/validate-voice.mjs` |
| `Z-011` | CSP: `media-src` e fontes próprias | `scripts/smoke-deployment.mjs` |
| `Z-012` | Detecção de viewport mobile sem user-agent | `docs/agentes/mapa-repo.md`<br>`scripts/check-performance-budget.mjs`<br>`src/components/MobileHomeGate.tsx` |
| `Z-013` | Armazenamento local com prefixo e expiração | `src/lib/feedJourneyIdentity.ts`<br>`src/lib/feedViews.ts`<br>`src/lib/localStore.test.ts` |
| `Z-014` | Documento de linha de base | `scripts/metrics/weekly.mjs` |
| `Z-019` | Flag de retorno sem identificador | `scripts/check-performance-budget.mjs`<br>`src/App.tsx`<br>`src/lib/analytics.test.ts` |
| `Z-020` | Pack do produto em um clique (pedido do dono, 02/12; número reaproveitado da etapa Clarity, cancelada por ZD-04) | `e2e/product-detail.spec.ts`<br>`e2e/product-pack.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-021` | Conteúdo do produto no HTML do servidor (GEO) | `api/_lib/pageShell.ts`<br>`api/_lib/publicProductPage.ts`<br>`scripts/smoke-deployment.mjs` |
| `Z-022` | Páginas de ideia e home com conteúdo no servidor | `api/_lib/publicProductPage.ts`<br>`api/site-page.ts`<br>`shared/ideaLandingPages.ts` |
| `Z-023` | `llms.txt` e `llms-full.txt` | `api/llms-full.ts`<br>`api/robots.ts`<br>`scripts/smoke-deployment.mjs` |
| `Z-024` | `robots.txt` e sitemap no domínio oficial | `api/robots.ts`<br>`scripts/smoke-deployment.mjs`<br>`tests/api/robots.test.ts` |
| `Z-025` | SEO dos 40 produtos com o gerador do V4 | `scripts/generate-product-seo.mjs` |
| `Z-026` | Teste automático de leitura sem JavaScript | `e2e/geo-no-js.spec.ts`<br>`e2e/product-layers.mobile.spec.ts`<br>`scripts/smoke-deployment.mjs` |
| `Z-027` | Mandar o pack do produto (WhatsApp, Instagram) (pedido do dono, 02/12; número reaproveitado da etapa Tailwind, cancelada por ZD-01) | `e2e/product-detail.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/kit/PresentQr.tsx` |
| `Z-028` | Orçamento de performance por rota nova | `scripts/check-performance-budget.mjs` |
| `Z-029` | Padrão de função Vercel com `zod` e limite de uso | `api/_lib/aiProvider.ts`<br>`api/_lib/rateLimit.ts`<br>`api/_lib/validatedHandler.ts` |
| `Z-030` | Relatório do bloco A | `tests/planos-indice.node.mjs` |
| `Z-032` | Teste de voz com os 5 analistas | `src/lib/campaignResult.ts`<br>`src/lib/swipeStyle.ts` |
| `Z-051` | Casca `FeedShell` | `api/site-page.ts`<br>`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`e2e/feed-shell.mobile.spec.ts` |
| `Z-052` | Tipos de item do feed e registro de renderizadores | `e2e/feed-a11y.mobile.spec.ts`<br>`e2e/feed-to-briefing.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-053` | Barra inferior fixa | `src/components/feed/FeedBar.test.tsx`<br>`src/components/feed/FeedBar.tsx` |
| `Z-054` | Barra lateral do item (salvar, compartilhar, abrir) | `e2e/feed-shell.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/feed/FeedItemActions.test.tsx` |
| `Z-055` | Home mobile passa a ser o feed (atrás da flag) | `scripts/check-performance-budget.mjs`<br>`src/App.tsx`<br>`src/components/BrandManifesto.tsx` |
| `Z-056` | Fonte de dados do feed inicial | `e2e/feed-a11y.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/feed/feedItems.ts` |
| `Z-057` | Card-quadro de produto | `scripts/check-performance-budget.mjs` |
| `Z-058` | Item "pergunta" (Experiência 1, CA016/CA021) | `e2e/feed-a11y.mobile.spec.ts`<br>`e2e/feed-shell.mobile.spec.ts`<br>`e2e/feed-to-briefing.mobile.spec.ts` |
| `Z-059` | Item "ideia" e item "kit" | `e2e/feed-editorial.mobile.spec.ts`<br>`e2e/feed-to-briefing.mobile.spec.ts`<br>`src/components/feed/feedItems.ts` |
| `Z-060` | Catálogo mobile vira rolagem contínua (atrás da flag) | `e2e/catalog-continuo.spec.ts`<br>`e2e/performance-network.spec.ts`<br>`e2e/smoke.spec.ts` |
| `Z-061` | Cursor em vez de página no `useCatalog` | `e2e/catalog-continuo.spec.ts`<br>`e2e/performance-network.spec.ts`<br>`src/lib/catalogInfinite.test.tsx` |
| `Z-062` | Chips de filtro no topo do catálogo mobile | `e2e/catalog-continuo.spec.ts`<br>`src/components/feed/FilterChips.test.tsx`<br>`src/components/feed/FilterChips.tsx` |
| `Z-063` | Busca por intenção no mobile (fase 1: sugestões locais) | `scripts/check-performance-budget.mjs`<br>`src/components/SearchAutocomplete.tsx`<br>`src/lib/search.ts` |
| `Z-064` | Estado vazio inteligente | `scripts/check-performance-budget.mjs`<br>`src/components/CatalogFeedback.test.tsx`<br>`src/components/CatalogFeedback.tsx` |
| `Z-065` | Fim do feed com saída | `src/components/feed/feedItems.ts`<br>`src/components/feed/useFeedSource.test.tsx`<br>`src/components/feed/useFeedSource.ts` |
| `Z-066` | Os 40 curados primeiro | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`scripts/check-content-orphans.mjs`<br>`scripts/check-performance-budget.mjs` |
| `Z-067` | Componente de vídeo curto | `scripts/check-performance-budget.mjs`<br>`src/components/feed/renderers/BehindTheScenesFeedItem.tsx`<br>`src/components/media/ShortVideo.test.tsx` |
| `Z-068` | Proxy de mídia e cache | `src/components/media/BlurImage.tsx`<br>`src/lib/images.ts`<br>`src/lib/productContent.test.ts` |
| `Z-069` | Blurhash nas fotos do feed | `scripts/check-performance-budget.mjs`<br>`scripts/generate-blurhashes.mjs`<br>`src/components/media/BlurImage.tsx` |
| `Z-070` | Pré-carregamento do próximo item | `src/components/feed/FeedShell.tsx`<br>`src/components/feed/feedPreload.test.ts`<br>`src/components/feed/feedPreload.ts` |
| `Z-071` | Som nunca sozinho | `scripts/check-performance-budget.mjs`<br>`src/components/media/ShortVideo.test.tsx`<br>`src/components/media/ShortVideo.tsx` |
| `Z-072` | Compartilhar item do feed | `src/App.tsx`<br>`src/components/feed/FeedItemActions.tsx`<br>`src/lib/analytics.test.ts` |
| `Z-073` | Salvar com motivo (opcional) | `e2e/feed-to-briefing.mobile.spec.ts`<br>`shared/campaignToken.ts`<br>`src/components/QuoteDrawer.test.tsx` |
| `Z-074` | Ranking local da visita | `src/components/feed/FeedItemActions.tsx`<br>`src/components/feed/FeedShell.tsx`<br>`src/lib/feedRanking.test.ts` |
| `Z-075` | Eventos de visualização | `src/components/feed/FeedShell.tsx`<br>`src/lib/feedViews.test.ts`<br>`src/lib/feedViews.ts` |
| `Z-076` | Acessibilidade do feed | `e2e/feed-a11y.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-077` | Desempenho do feed | `e2e/feed-viewports.mobile.spec.ts`<br>`e2e/helpers/overflow.ts`<br>`e2e/web-vitals.spec.ts` |
| `Z-078` | Desktop inalterado | `e2e/desktop-inalterado.spec.ts` |
| `Z-079` | Experiência 12 no feed: falha de carga | `e2e/feed-shell.mobile.spec.ts`<br>`src/components/feed/FeedShell.test.tsx`<br>`src/components/feed/FeedShell.tsx` |
| `Z-080` | Link "versão completa" no mobile | `e2e/feed-shell.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/MobileHomeGate.test.tsx` |
| `Z-081` | Spec e2e do fluxo feed → salvar → briefing | `e2e/feed-to-briefing.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-087` | Quinta pergunta: verba e quantidade | `e2e/quiz.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/lib/budgetFit.ts` |
| `Z-088` | Sétima pergunta: prazo pretendido | `e2e/quiz.mobile.spec.ts`<br>`src/pages/QuizPage.test.tsx`<br>`src/pages/QuizPage.tsx` |
| `Z-089` | `QuizPage` mobile, uma pergunta por tela | `scripts/check-performance-budget.mjs`<br>`shared/pageMeta.ts`<br>`src/lib/storageKeys.ts` |
| `Z-090` | Resultado do quiz: a cara da campanha | `scripts/check-performance-budget.mjs`<br>`shared/campaignToken.ts`<br>`shared/pageMeta.ts` |
| `Z-091` | Resultado segue para catálogo, kit e briefing (sem repetir) | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`e2e/quiz.desktop.spec.ts`<br>`e2e/quiz.mobile.spec.ts` |
| `Z-092` | Capa social do resultado da campanha | `api/_lib/campaignShareSecret.ts`<br>`api/campaign-token.ts`<br>`api/site-page.ts` |
| `Z-093` | Página pública do resultado (`/campanha/:token`) | `api/_lib/campaignShareSecret.ts`<br>`api/_lib/schemas/campaignToken.ts`<br>`api/campaign-token.ts` |
| `Z-094` | Compartilhar no WhatsApp e no time | `e2e/quiz.mobile.spec.ts`<br>`e2e/swipe.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-095` | Nome da pessoa em pontos escolhidos | `src/components/QuoteDrawer.tsx`<br>`src/pages/KitBuilderPage.test.tsx`<br>`src/pages/KitBuilderPage.tsx` |
| `Z-096` | Quiz respeita o verificador de persuasão | `scripts/validate-persuasion-limits.mjs`<br>`shared/persuasionLimits.ts`<br>`tests/validate-persuasion-limits.node.mjs` |
| `Z-097` | Eventos do quiz | `src/pages/QuizPage.tsx` |
| `Z-098` | Link de retorno pelo WhatsApp ("continuar em outro aparelho") | `scripts/check-performance-budget.mjs`<br>`shared/campaignToken.test.ts`<br>`shared/campaignToken.ts` |
| `Z-099` | e2e do quiz | `e2e/quiz.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-102` | Item "pergunta" ligado ao quiz | `e2e/feed-shell.mobile.spec.ts`<br>`e2e/quiz.mobile.spec.ts`<br>`src/components/feed/FeedJourneyChip.test.tsx` |
| `Z-103` | Entradas por objetivo (CA022) | `e2e/home-labels.spec.ts`<br>`src/lib/analytics.ts`<br>`src/pages/CatalogPage.tsx` |
| `Z-104` | Navegação e rodapé por tarefa (CA027) | `src/components/Layout.tsx`<br>`src/lib/navigation.ts`<br>`tests/ui/alvos-e-rodape.test.ts` |
| `Z-105` | Validação do formulário ao digitar (CA075) | `e2e/smoke.spec.ts`<br>`src/components/ConversationForm.test.tsx`<br>`src/components/ConversationForm.tsx` |
| `Z-106` | Mensagens de falha que ajudam (CA089, D29) | `src/components/ConversationForm.test.tsx` |
| `Z-107` | Rascunho sobrevive à falha e ao fechamento | `api/cnpj.ts`<br>`e2e/errors-progress.mobile.spec.ts`<br>`src/lib/quoteDraft.test.ts` |
| `Z-108` | Progresso que reconhece (Experiência 9) | `scripts/check-performance-budget.mjs`<br>`src/components/Layout.tsx`<br>`src/components/ProgressTrail.test.tsx` |
| `Z-109` | e2e de erros e progresso | `e2e/errors-progress.mobile.spec.ts`<br>`src/lib/quoteItems.test.ts`<br>`src/lib/quoteItems.ts` |
| `Z-111` | Gesto de arrastar reutilizável | `e2e/swipe.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`shared/pageMeta.ts` |
| `Z-112` | `SwipePage` (`/escolher`) | `src/lib/swipeDeck.test.ts`<br>`src/lib/swipeDeck.ts` |
| `Z-113` | Carta do swipe | `src/components/swipe/SwipeCard.tsx`<br>`src/lib/swipeDeck.test.ts`<br>`src/lib/swipeDeck.ts` |
| `Z-114` | Salvar com motivo no swipe | `src/pages/SwipePage.test.tsx`<br>`src/pages/SwipePage.tsx` |
| `Z-115` | Revelação de estilo após 8 cartas | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`shared/campaignToken.ts`<br>`src/lib/swipeStyle.test.ts` |
| `Z-116` | Resultado do swipe = seleção pronta + cartão | `src/pages/SwipePage.tsx` |
| `Z-118` | Eventos do swipe | `src/lib/analytics.test.ts`<br>`src/lib/analytics.ts`<br>`src/pages/SwipePage.tsx` |
| `Z-119` | Acessibilidade e movimento reduzido no swipe | `e2e/swipe-a11y.mobile.spec.ts`<br>`src/components/swipe/SwipeCard.tsx`<br>`src/pages/SwipePage.tsx` |
| `Z-120` | e2e do swipe | `e2e/swipe.mobile.spec.ts` |
| `Z-121` | Índice de uso: regra com fonte | `scripts/check-performance-budget.mjs`<br>`scripts/generate-social-video.mjs`<br>`src/components/product/ProductLife.tsx` |
| `Z-122` | Índice de uso na seleção | `scripts/check-performance-budget.mjs`<br>`src/components/QuoteDrawer.tsx`<br>`src/components/QuoteDrawer.uso.test.tsx` |
| `Z-123` | Índice de uso na página de produto | `scripts/check-performance-budget.mjs`<br>`src/components/product/ProductLife.tsx`<br>`src/pages/ProductPage.tsx` |
| `Z-124` | Índice de uso no card e na carta | `src/components/ProductCard.tsx`<br>`src/lib/productBadges.test.ts`<br>`src/lib/productBadges.ts` |
| `Z-125` | Pergunta rápida "onde ele vai viver?" (opcional, 20 s) | `src/components/product/ProductLife.tsx`<br>`src/components/product/UsageQuickCheck.tsx`<br>`src/lib/usageQuickCheck.ts` |
| `Z-126` | Dados próprios de uso (preparação) | `shared/productContentTypes.ts` |
| `Z-127` | Duelo de brindes: lógica | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`e2e/smoke.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-128` | Duelo: tela mobile | `api/site-page.ts`<br>`e2e/duel.mobile.spec.ts`<br>`shared/pageMeta.ts` |
| `Z-129` | Duelo: entrada pela comparação atual | `e2e/duel.mobile.spec.ts`<br>`src/components/CatalogComparisonTray.duel.test.tsx`<br>`src/components/CatalogComparisonTray.tsx` |
| `Z-130` | Duelo: eventos e e2e | `e2e/duel.mobile.spec.ts`<br>`src/lib/analytics.ts` |
| `Z-131` | Verificador cobre swipe, índice e duelo | `tests/validate-persuasion-limits.node.mjs` |
| `Z-134` | Desempenho do swipe | `e2e/swipe-performance.mobile.spec.ts` |
| `Z-136` | Esquema final de `content/produtos/<SKU>.json` | `scripts/validate-product-content.mjs`<br>`shared/productContentTypes.ts` |
| `Z-137` | Verificador de conteúdo de produto | `content/README.md`<br>`scripts/content/import-sheet.mjs`<br>`scripts/validate-product-content.mjs` |
| `Z-138` | Leitura da camada no cliente e no servidor | `api/_lib/productContent.ts`<br>`api/_lib/publicProductPage.ts`<br>`shared/productContentTypes.ts` |
| `Z-139` | Índice gerado no build | `api/_lib/productContent.ts`<br>`scripts/stage-content.mjs`<br>`tests/api/maxDuration.test.ts` |
| `Z-140` | Página de produto mostra só a camada que existe | `src/components/product/ProductLife.tsx` |
| `Z-141` | Produto retirado do catálogo some com a camada | `api/_lib/publicProductPage.ts`<br>`content/README.md`<br>`scripts/check-content-orphans.mjs` |
| `Z-143` | Pipeline de mídia (local → R2) | `scripts/media/encode-and-upload.mjs`<br>`tests/encode-and-upload.node.mjs` |
| `Z-145` | Camada "vídeo de uso" na página e no feed | `scripts/check-performance-budget.mjs`<br>`src/components/media/ShortVideo.test.tsx`<br>`src/components/media/ShortVideo.tsx` |
| `Z-146` | Camada "tamanho na mão" | `e2e/product-layers.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/product/SizeInHand.test.tsx` |
| `Z-147` | Camada "textura" | `e2e/product-layers.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/components/product/TextureCloseups.test.tsx` |
| `Z-148` | Técnicas por produto: view no BD Gold criada pelo agente (ZD-09 autorizada) | `scripts/check-catalog-public-contract.mjs`<br>`tests/catalog-public-contract.node.mjs` |
| `Z-149` | Camada "técnica lado a lado" | `scripts/check-performance-budget.mjs`<br>`shared/productContentTypes.ts`<br>`src/components/product/Techniques.test.tsx` |
| `Z-151` | Camada "vida do brinde": rascunho com o pipeline do V4 | `scripts/content/draft-life-guard.mjs`<br>`tests/draft-life-guard.node.mjs` |
| `Z-152` | Camada "vida do brinde" na página | `scripts/check-performance-budget.mjs`<br>`src/components/product/ProductLife.tsx` |
| `Z-154` | Calculadora por quantidade | `scripts/check-performance-budget.mjs`<br>`src/components/product/PriceBands.test.tsx`<br>`src/components/product/PriceBands.tsx` |
| `Z-155` | Verba no quiz vira número | `scripts/check-performance-budget.mjs`<br>`src/lib/budgetFit.test.ts`<br>`src/lib/budgetFit.ts` |
| `Z-158` | Prazo de produção: view criada pelo agente (ZD-09 autorizada) e regra | `src/lib/techniques.ts` |
| `Z-159` | Prazo honesto na página, na seleção e na aprovação | `scripts/check-performance-budget.mjs`<br>`scripts/content/draft-life-guard.mjs`<br>`src/components/QuoteDrawer.tsx` |
| `Z-160` | Camada "combina com" | `scripts/check-performance-budget.mjs`<br>`scripts/validate-product-content.mjs`<br>`src/components/product/PairsWith.tsx` |
| `Z-161` | Camada "na vida real" (D15) | `scripts/check-performance-budget.mjs`<br>`scripts/validate-product-content.mjs`<br>`src/components/product/RealLife.test.tsx` |
| `Z-162` | Área do logo marcada nos 40 (preparação do mockup) | `scripts/check-performance-budget.mjs`<br>`scripts/validate-product-content.mjs`<br>`shared/productContentTypes.ts` |
| `Z-165` | SEO específico dos 40 no HTML do servidor | `scripts/check-performance-budget.mjs`<br>`src/lib/productSeo.test.ts`<br>`src/lib/productSeo.ts` |
| `Z-168` | e2e da página de produto com camadas | `api/_lib/publicProductPage.ts`<br>`e2e/product-layers.mobile.spec.ts`<br>`tests/api/product-content-layers.test.ts` |
| `Z-169` | Métrica "o produto convence?" sem viés | `content/README.md`<br>`scripts/metrics/convince.mjs`<br>`shared/productContentTypes.ts` |
| `Z-171` | Modelos de kit por ocasião | `scripts/check-performance-budget.mjs`<br>`src/lib/kitBuilder.test.ts`<br>`src/lib/kitBuilder.ts` |
| `Z-172` | Seletor de caixa | `src/lib/kitBuilder.test.ts`<br>`src/lib/kitBuilder.ts`<br>`src/pages/KitBuilderPage.tsx` |
| `Z-173` | Caixa isométrica: cabe ou não cabe | `src/lib/kitBuilder.test.ts`<br>`src/lib/kitBuilder.ts`<br>`src/pages/KitBuilderPage.tsx` |
| `Z-174` | Embalagem e mensagem no kit (CA067) | `api/_lib/commercialTeamAlerts.ts`<br>`api/_lib/contracts.ts`<br>`api/_lib/notificationProviders.ts` |
| `Z-175` | Abertura da caixa (animação) | `src/components/kit/BoxOpening.tsx` |
| `Z-176` | Link compartilhado do kit mostra a abertura | `api/_lib/schemas/pages.ts`<br>`api/_lib/sharedSelections.ts`<br>`api/site-page.ts` |
| `Z-177` | Kit por uma frase: função `api/kit-ai.ts` | `api/_lib/kitCatalog.ts`<br>`api/_lib/kitPrompt.ts`<br>`api/kit-ai.ts` |
| `Z-178` | Identidade do kit (nome, cor, ícone) | `api/_lib/kitPrompt.ts`<br>`api/kit-ai.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-179` | Tela "monte seu kit em uma frase" | `scripts/check-performance-budget.mjs`<br>`src/components/kit/KitPrompt.test.tsx`<br>`src/components/kit/KitPrompt.tsx` |
| `Z-180` | Kit no feed e no quiz | `src/components/feed/useFeedSource.test.tsx`<br>`src/components/feed/useFeedSource.ts` |
| `Z-181` | Eventos do kit | `src/components/QuoteDrawer.tsx`<br>`src/components/kit/BoxOpening.tsx`<br>`src/components/kit/KitPrompt.test.tsx` |
| `Z-182` | e2e do kit | `e2e/kit.mobile.spec.ts` |
| `Z-183` | Verificador cobre o kit | `tests/validate-persuasion-limits.node.mjs` |
| `Z-186` | Relatório parcial: kit | `tests/planos-indice.node.mjs` |
| `Z-187` | Porte dos modelos de revista | `scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql`<br>`src/lib/magazinePages.test.ts` |
| `Z-188` | Conversor seleção → revista | `scripts/check-performance-budget.mjs`<br>`src/lib/magazineFromSelection.test.ts`<br>`src/lib/magazineFromSelection.ts` |
| `Z-189` | Leitor público da revista no site | `api/site-page.ts`<br>`scripts/check-performance-budget.mjs`<br>`src/App.tsx` |
| `Z-190` | Capa e última página | `scripts/check-performance-budget.mjs`<br>`src/components/magazine/MagazineSheet.test.tsx`<br>`src/lib/magazineFromSelection.test.ts` |
| `Z-191` | OG da revista | `api/site-page.ts`<br>`scripts/check-performance-budget.mjs`<br>`shared/socialImages.ts` |
| `Z-192` | Impressão/PDF da revista | `scripts/check-performance-budget.mjs`<br>`src/pages/MagazinePrintPage.test.tsx` |
| `Z-193` | Escolha de modelo na seleção | `scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql`<br>`src/components/QuoteDrawer.test.tsx` |
| `Z-194` | Logo na revista exige consentimento no compartilhar | `api/_lib/sharedSelections.ts`<br>`scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261214161000_add_logo_consent_to_shared_selection.sql` |
| `Z-195` | Revista no feed e no fim do swipe/quiz | `src/components/feed/ClosingFeedItem.test.tsx`<br>`src/components/feed/renderers/ClosingFeedItem.tsx`<br>`src/lib/magazinePreview.test.ts` |
| `Z-196` | Eventos da revista | `e2e/magazine.mobile.spec.ts`<br>`src/lib/analytics.ts`<br>`src/pages/MagazinePage.test.tsx` |
| `Z-197` | Acessibilidade da revista | `src/components/magazine/MagazineSheet.tsx`<br>`src/lib/magazineAccent.test.ts`<br>`src/lib/magazineAccent.ts` |
| `Z-198` | Desempenho da revista | `e2e/web-vitals.spec.ts` |
| `Z-199` | e2e da revista | `e2e/magazine.mobile.spec.ts`<br>`e2e/magazine.print.spec.ts` |
| `Z-202` | Verificador cobre a revista | `tests/validate-commercial-claims.node.mjs`<br>`tests/validate-persuasion-limits.node.mjs` |
| `Z-203` | Ligar `VITE_MAGAZINE` | `site-supabase/supabase/migrations/20261217100000_magazine_open_days_to_customer_magazines.sql`<br>`site-supabase/supabase/migrations/20261217110000_list_my_magazines_open_days.sql`<br>`site-supabase/supabase/tests/database/account_magazines.test.sql` |
| `Z-204` | Pedido de RPC de importação para o V4 (ZD-10) | `tests/planos-indice.node.mjs` |
| `Z-206` | Página de aprovação a partir da seleção compartilhada (CA061) | `api/_lib/schemas/approvalToken.ts`<br>`api/_lib/schemas/pages.ts`<br>`api/approval-token.ts` |
| `Z-207` | Nome da campanha e ideia como campos da seleção | `shared/approvalToken.ts`<br>`shared/campaignToken.test.ts`<br>`shared/campaignToken.ts` |
| `Z-208` | Modo apresentação | `src/components/ApprovalPresentation.test.tsx`<br>`src/components/ApprovalPresentation.tsx`<br>`src/pages/ApprovalPage.tsx` |
| `Z-209` | PDF da aprovação | `src/pages/ApprovalPrintPage.test.tsx`<br>`src/pages/ApprovalPrintPage.tsx` |
| `Z-210` | Motivos e índice de uso na aprovação | `src/lib/approvalUsage.test.ts`<br>`src/lib/approvalUsage.ts`<br>`src/pages/ApprovalPage.tsx` |
| `Z-211` | Prazo honesto na aprovação | `src/lib/approvalLeadTime.test.ts`<br>`src/lib/approvalLeadTime.ts`<br>`src/pages/ApprovalPage.tsx` |
| `Z-212` | OG da página de aprovação | `api/site-page.ts`<br>`scripts/generate-social-cards.mjs`<br>`shared/socialImages.ts` |
| `Z-213` | "Aprovo" v1: sem persistência (respeita D17) | `src/components/approval/ApproveActions.test.tsx`<br>`src/components/approval/ApproveActions.tsx`<br>`src/lib/approvalMark.test.ts` |
| `Z-214` | "Pedir orçamento oficial" para quem recebe o link | `scripts/check-performance-budget.mjs`<br>`scripts/validate-voice.mjs`<br>`src/components/approval/ApproveActions.test.tsx` |
| `Z-216` | DDL: eventos de aprovação (lote ZD-07) | `site-supabase/supabase/migrations/20261226214000_add_approval_events.sql`<br>`site-supabase/supabase/tests/database/lead_storage.test.sql`<br>`src/components/BackofficeApprovalActivity.tsx` |
| `Z-217` | "Aprovo" persistido e reação por item | `api/_lib/sharedSelections.ts`<br>`api/shared-selections.ts`<br>`src/components/BackofficeApprovalActivity.tsx` |
| `Z-218` | Aprovação chega ao vendedor | `api/site-page.ts`<br>`shared/campaignToken.test.ts`<br>`shared/campaignToken.ts` |
| `Z-219` | Conversa com contexto: mensagem pré-preenchida (CA088) | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`e2e/contact-context.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-220` | Quem atende: rosto, nome, horário, prazo de resposta | `scripts/check-performance-budget.mjs`<br>`scripts/google-rating.mjs`<br>`src/components/contact/WhoAnswers.tsx` |
| `Z-222` | SLA visível no back-office | `scripts/check-performance-budget.mjs`<br>`shared/holidays.ts`<br>`src/pages/BackofficePage.tsx` |
| `Z-223` | Roteiro do vendedor para briefing com contexto | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`tests/atendimento-roteiro.node.mjs` |
| `Z-224` | Campos novos no briefing e no Promo Champions | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`scripts/check-performance-budget.mjs`<br>`src/App.tsx` |
| `Z-225` | Calendário de momentos da relação (CA030) | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql`<br>`site-supabase/supabase/tests/database/account_moments.test.sql`<br>`src/components/RelationshipMoments.test.tsx` |
| `Z-226` | Lembrete por `.ics` e por WhatsApp | `scripts/check-performance-budget.mjs`<br>`src/lib/commemorativeDates.test.ts`<br>`src/lib/commemorativeDates.ts` |
| `Z-227` | Datas comemorativas: mesma fonte do V4 | `content/datas/README.md`<br>`scripts/check-performance-budget.mjs`<br>`scripts/validate-product-content.mjs` |
| `Z-228` | Celebração com limite | `src/components/approval/ApproveActions.test.tsx`<br>`src/components/approval/ApproveActions.tsx`<br>`src/lib/celebration.test.ts` |
| `Z-229` | Eventos de aprovação e conversa | `src/components/QuoteDrawer.test.tsx`<br>`src/components/RelationshipMoments.test.tsx`<br>`src/components/RelationshipMoments.tsx` |
| `Z-230` | e2e da aprovação e da conversa | `e2e/approval.mobile.spec.ts`<br>`e2e/contact-context.mobile.spec.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-231` | Acessibilidade do bloco | `e2e/rotas-novas-a11y.spec.ts` |
| `Z-232` | Verificador cobre o bloco | `tests/validate-persuasion-limits.node.mjs` |
| `Z-235` | Relatório do bloco H | `tests/planos-indice.node.mjs` |
| `Z-236` | Login progressivo: pedir conta só no primeiro "guardar" | `e2e/brand-studio.mobile.spec.ts`<br>`src/lib/brandKit.ts` |
| `Z-238` | Importar o estado local para a conta | `e2e/brand-studio.mobile.spec.ts`<br>`src/App.tsx`<br>`src/components/account/LocalStateImport.test.tsx` |
| `Z-239` | DDL lote ZD-07: tabelas do estúdio | `api/_lib/rateLimit.ts`<br>`api/cnpj.ts`<br>`site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql` |
| `Z-240` | Upload do logo com consentimento | `api/site-page.ts`<br>`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`scripts/check-performance-budget.mjs` |
| `Z-241` | Fundo branco → transparente | `scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql`<br>`src/components/brand/LogoUpload.tsx` |
| `Z-242` | Cores do logo sem IA | `scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql`<br>`src/components/brand/LogoUpload.tsx` |
| `Z-243` | Kit de marca aplicado em tudo | `api/_lib/schemas/pages.ts`<br>`api/_lib/sharedSelections.ts`<br>`api/og-card.ts` |
| `Z-244` | "Ver com minha marca": motor de composição | `e2e/account-a11y.spec.ts`<br>`scripts/validate-product-content.mjs`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `Z-245` | "Ver com minha marca" na página de produto | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `Z-246` | Interruptor "com minha marca" no feed e no catálogo | `e2e/product-detail.spec.ts`<br>`src/components/feed/renderers/ProductFeedItem.test.tsx`<br>`src/components/feed/renderers/ProductFeedItem.tsx` |
| `Z-247` | Galeria de mockups na conta | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql`<br>`site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql`<br>`site-supabase/supabase/tests/database/account_mockups.test.sql` |
| `Z-248` | Meus kits | `scripts/check-performance-budget.mjs`<br>`site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `Z-249` | Minhas revistas | `api/_lib/sharedSelections.ts`<br>`api/shared-selections.ts`<br>`scripts/check-performance-budget.mjs` |
| `Z-250` | Identidade de quem está logado no feed e no quiz | `src/components/Layout.addNotice.test.tsx`<br>`src/components/Layout.mobileNav.test.tsx`<br>`src/components/Layout.scrollLock.test.tsx` |
| `Z-251` | CNPJ preenche empresa e setor | `api/_lib/contracts.ts`<br>`api/cnpj.test.ts`<br>`api/cnpj.ts` |
| `Z-252` | Calendário da empresa na conta | `src/components/account/CompanyCalendar.tsx`<br>`src/lib/momentCalendar.test.ts`<br>`src/lib/momentCalendar.ts` |
| `Z-253` | Apagamento e exportação cobrem o estúdio | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql`<br>`site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql`<br>`site-supabase/supabase/migrations/20261226213000_include_consent_receipts_in_export.sql` |
| `Z-254` | Aviso de privacidade: estúdio e flag de retorno | `site-supabase/supabase/migrations/20261212150000_bump_privacy_notice_brand_studio.sql` |
| `Z-255` | Estados vazios da conta | `src/components/account/MyMagazines.test.tsx`<br>`src/components/account/MyMagazines.tsx` |
| `Z-256` | Eventos do estúdio | `src/components/feed/FeedShell.test.tsx`<br>`src/components/feed/renderers/AccountFeedItem.tsx`<br>`src/components/product/SeeWithMyBrand.tsx` |
| `Z-257` | e2e do estúdio | `e2e/brand-studio.mobile.spec.ts` |
| `Z-258` | Acessibilidade do estúdio | `e2e/account-a11y.spec.ts`<br>`src/components/product/SeeWithMyBrand.tsx`<br>`src/lib/mockup/logoPlacement.test.ts` |
| `Z-259` | Desempenho do estúdio | `src/lib/mockup/compose.budget.test.ts` |
| `Z-261` | Verificador cobre o estúdio | `tests/validate-persuasion-limits.node.mjs` |
| `Z-266` | Base de conhecimento própria da Promo | `api/_lib/knowledgeIndex.ts`<br>`scripts/build-knowledge.mjs`<br>`shared/knowledge.test.ts` |
| `Z-267` | Função `api/ideas.ts` | `api/_lib/aiProvider.ts`<br>`api/_lib/ideaCatalog.ts`<br>`api/_lib/ideasComposer.ts` |
| `Z-268` | Persona e prompt no guia de voz | `api/_lib/ideasPrompt.ts` |
| `Z-269` | Verificadores sobre a saída da IA | `api/_lib/ideasComposer.ts`<br>`api/_lib/persuasionGuard.ts`<br>`api/ideas.ts` |
| `Z-270` | Tela "Me dá uma ideia" (`/ideia`) | `api/_lib/ideasComposer.ts`<br>`api/_lib/ideasPrompt.ts`<br>`api/site-page.ts` |
| `Z-271` | Ideia no briefing e no WhatsApp | `src/lib/ideaCampaign.ts`<br>`src/lib/whatsappContact.test.ts`<br>`src/lib/whatsappContact.ts` |
| `Z-272` | Entrada de voz (Web Speech API, sem serviço) | `src/components/ideas/VoiceInput.tsx` |
| `Z-273` | Ideia a partir do quiz e do swipe | `src/lib/ideaCampaign.ts`<br>`src/pages/IdeaAiPage.tsx`<br>`src/pages/QuizPage.tsx` |
| `Z-274` | Eventos da IA | `src/lib/analytics.test.ts`<br>`src/lib/analytics.ts`<br>`src/pages/IdeaAiPage.test.tsx` |
| `Z-275` | Custo e teto | `api/_lib/aiProvider.ts`<br>`api/ideas.ts`<br>`shared/ideaResult.ts` |
| `Z-277` | e2e e testes adversários | `e2e/ideas.mobile.spec.ts`<br>`tests/api/ideas.adversarial.test.ts` |
| `Z-281` | Esquema e verificador dos cartões de tendência | `scripts/check-performance-budget.mjs`<br>`scripts/validate-product-content.mjs`<br>`shared/dates.test.ts` |
| `Z-282` | Lote inicial: 12 cartões | `scripts/check-performance-budget.mjs`<br>`scripts/generate-social-video.mjs` |
| `Z-283` | Item tendência no feed e página `/tendencias` | `scripts/check-performance-budget.mjs`<br>`shared/pageMeta.ts`<br>`src/components/feed/useFeedSource.test.tsx` |
| `Z-284` | Rotina semanal de um cartão | `scripts/check-content-orphans.mjs`<br>`scripts/check-content-pr-sla.mjs`<br>`scripts/check-performance-budget.mjs` |
| `Z-285` | Exportar cartão como vídeo vertical para Reels/TikTok | `scripts/generate-social-cards.mjs`<br>`scripts/generate-social-video.mjs` |
| `Z-286` | Série "esse brinde vai pra gaveta?" | `scripts/generate-social-video.mjs` |
| `Z-287` | Novidades: "chegou esta semana" | `scripts/check-performance-budget.mjs`<br>`src/components/feed/feedItems.ts`<br>`src/components/feed/renderers/NoveltyFeedItem.tsx` |
| `Z-288` | Prova social agregada: pedido de view (ZD-09) | `api/_lib/siteDatabase.ts`<br>`api/sector-demand.ts`<br>`site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql` |
| `Z-289` | "Empresas do seu setor pedem…" | `api/_lib/siteDatabase.ts`<br>`api/sector-demand.ts`<br>`site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql` |
| `Z-290` | Página do presente (QR no kit) | `api/_lib/presentTokenSecret.ts`<br>`api/present-page.ts`<br>`api/shared-selections.ts` |
| `Z-291` | Busca semântica e por foto (fase 3) | `api/_lib/aiProvider.ts`<br>`api/_lib/fatorxAgents.ts`<br>`api/search-intent.ts` |
| `Z-292` | Ligar `VITE_TRENDS_FEED` e relatório do bloco K | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`<br>`src/components/feed/useFeedSource.test.tsx`<br>`src/lib/shareLanding.test.ts` |
| `Z-295` | Auditoria de acessibilidade completa | `e2e/rotas-novas-a11y.spec.ts` |
| `Z-299` | Documentação para quem opera | `scripts/check-performance-budget.mjs`<br>`src/lib/usageIndex.ts` |
