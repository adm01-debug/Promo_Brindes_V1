# Índice de execução dos planos de 22/11/2026

> Gerado por `npm run planos:indice` · 2026-12-10 01:14 UTC · HEAD em `24dadc1` · **não edite à mão.**

Os dois planos de 22/11/2026 descrevem 390 etapas. Este arquivo responde uma única
pergunta — **quais delas já têm evidência de entrega** — e é regerado por
comando, porque inventário mantido à mão apodrece: os cabeçalhos dos dois planos
ainda diziam "nenhuma etapa foi executada" com dezenas delas entregues, e os anexos
11 e 12 da auditoria de 20/11 congelaram um placar de 29/11.

## Placar

| Plano | Etapas | Com evidência de entrega | Sem evidência |
|---|---:|---:|---:|
| Correções (E) — `docs/PLANO_CORRECOES_190_ETAPAS_20261122.md` | 190 | 190 | 0 |
| Navegação (N) — `docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md` | 200 | 200 | 0 |
| **Total** | **390** | **390** | **0** |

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

| Etapa | Assunto | Marcador no código (arquivo:linha) |
|---|---|---|
| `E-001` | Adicionar Zod como dependência direta e fixar a política de uso | `api/_lib/schemas/lead.ts:1` |
| `E-002` | Criar o envelope único de erro de API | `api/_lib/apiError.ts:5`<br>`tests/api/contracts/backward-compatibility.contract.test.ts:9`<br>`tests/api/contracts/leadContractHarness.ts:96` |
| `E-003` | Dar campo e código ao erro de validação do fluxo de lead | `api/_lib/contracts.ts:84` |
| `E-004` | Separar 400 (forma) de 422 (regra de campo) | `api/_lib/apiError.ts:7`<br>`api/_lib/apiError.ts:50`<br>`tests/api/contracts/backward-compatibility.contract.test.ts:41` |
| `E-005` | Acumular todos os erros de campo em uma resposta | `api/_lib/contracts.ts:402` |
| `E-006` | Schema Zod do payload de orçamento | `api/_lib/contracts.ts:436`<br>`api/_lib/schemas/lead.ts:8`<br>`api/_lib/schemas/lead.ts:116` |
| `E-007` | Schema Zod do payload de contato | `api/_lib/contracts.ts:436`<br>`api/_lib/schemas/lead.ts:8`<br>`api/_lib/schemas/lead.ts:137` |
| `E-008` | Schema Zod das referências de seleção compartilhada | `api/_lib/sharedSelections.ts:51`<br>`tests/api/shared-selections.test.ts:78`<br>`tests/api/shared-selections.test.ts:110` |
| `E-009` | Schema Zod do pedido de ativo de briefing | `api/_lib/schemas/briefingAsset.ts:4`<br>`api/briefing-assets.ts:33`<br>`tests/api/briefing-assets.test.ts:293` |
| `E-010` | Schema Zod do pedido de proposta do cliente | `api/_lib/schemas/customerProposal.ts:4`<br>`api/customer-proposals.ts:33`<br>`api/customer-proposals.ts:107` |
| `E-011` | Schema Zod do webhook do Resend | `api/_lib/schemas/lead.ts:1`<br>`api/_lib/schemas/resendEvent.ts:4`<br>`api/notification-events-resend.ts:40` |
| `E-012` | Schema Zod do webhook do WhatsApp | `api/_lib/schemas/whatsappEvent.ts:4`<br>`api/_lib/schemas/whatsappEvent.ts:35`<br>`api/notification-events-whatsapp.ts:26` |
| `E-013` | Schema Zod dos parâmetros das rotas de HTML | `api/_lib/schemas/pages.ts:4`<br>`api/product-page.ts:63`<br>`api/site-page.ts:100` |
| `E-014` | Matriz table-driven de validação por endpoint | `tests/api/contracts/validation-matrix.contract.test.ts:12`<br>`tests/api/contracts/validation-matrix.contract.test.ts:280`<br>`tests/api/contracts/validation-matrix.contract.test.ts:396` |
| `E-015` | Casos de campo ausente em todos os blocos obrigatórios | `tests/api/contracts/validation-matrix.contract.test.ts:138` |
| `E-016` | Casos de tipo incorreto por campo | `tests/api/contracts/validation-matrix.contract.test.ts:68`<br>`tests/api/contracts/validation-matrix.contract.test.ts:213`<br>`tests/api/contracts/validation-matrix.contract.test.ts:216` |
| `E-017` | Casos de valor vazio e só espaços | `tests/api/contracts/validation-matrix.contract.test.ts:138` |
| `E-018` | Caso do consentimento recusado (422 `consent_required`) | `tests/api/contracts/validation-matrix.contract.test.ts:145`<br>`tests/api/contracts/validation-matrix.contract.test.ts:150`<br>`tests/api/contracts/validation-matrix.contract.test.ts:157` |
| `E-019` | Caso do item duplicado e do limite de itens | `tests/api/contracts/validation-matrix.contract.test.ts:12`<br>`tests/api/contracts/validation-matrix.contract.test.ts:183` |
| `E-020` | Caso de `pageUrl` hostil que hoje não é exercitado | `tests/api/lead-requests.test.ts:635` |
| `E-021` | Caso de JSON inválido em todos os POST | `tests/api/contracts/invalid-json.contract.test.ts:7`<br>`tests/api/contracts/invalid-json.contract.test.ts:45` |
| `E-022` | Caso de método não permitido com header `Allow` | `tests/api/notification-events-whatsapp.test.ts:38` |
| `E-023` | Caso de `content-type` incompatível (415) | `tests/api/contracts/media-type.contract.test.ts:6`<br>`tests/api/contracts/media-type.contract.test.ts:20` |
| `E-024` | Caso de corpo acima do limite (413) com pré-checagem | `tests/api/contracts/payload-size.contract.test.ts:1`<br>`tests/api/contracts/payload-size.contract.test.ts:60` |
| `E-025` | Caso de assinatura inválida nos dois webhooks | `tests/api/notification-events-resend.test.ts:255`<br>`tests/api/notification-events-resend.test.ts:260`<br>`tests/api/notification-events-resend.test.ts:273` |
| `E-026` | Relógio fixo na verificação de assinatura | `tests/api/notification-events-resend.test.ts:7`<br>`tests/api/webhookSignature.test.ts:14` |
| `E-027` | Testes do handler sem cobertura nenhuma (`commercial-alerts`) | `tests/api/commercial-alerts-cron.test.ts:203`<br>`tests/api/commercial-alerts-cron.test.ts:215`<br>`tests/api/commercial-alerts-cron.test.ts:228` |
| `E-028` | Casos faltantes do webhook do Resend | `tests/api/notification-events-resend.test.ts:300`<br>`tests/api/notification-events-resend.test.ts:301`<br>`tests/api/notification-events-resend.test.ts:311` |
| `E-029` | Casos faltantes de `shared-selections` | `api/shared-selections.ts:76`<br>`tests/api/shared-selections.test.ts:233`<br>`tests/api/shared-selections.test.ts:246` |
| `E-030` | Asserções exatas onde hoje se aceita `status >= 400` | `tests/api/briefing-assets.test.ts:293`<br>`tests/api/customer-proposals.test.ts:128` |
| `E-031` | Cobrir os 503 do fluxo de lead | `tests/api/lead-requests.test.ts:804`<br>`tests/api/lead-requests.test.ts:816` |
| `E-032` | Teste golden do shape de resposta de sucesso e de erro | `tests/api/contracts/response-shapes.contract.test.ts:6`<br>`tests/api/contracts/response-shapes.contract.test.ts:52` |
| `E-033` | Consumir `fields` no cliente HTTP do front | `src/lib/http.test.ts:138` |
| `E-034` | Marcar o campo com erro no formulário de orçamento a partir de `fields` | `src/lib/serverFieldErrors.test.ts:4`<br>`src/lib/serverFieldErrors.ts:4`<br>`src/pages/QuotePage.context.test.tsx:610` |
| `E-035` | Marcar o campo com erro no formulário de contato | `src/components/ConversationForm.test.tsx:191`<br>`src/components/ConversationForm.tsx:146`<br>`src/lib/serverFieldErrors.test.ts:4` |
| `E-036` | Definir a política de versão dos contratos | `api/_lib/contractVersion.ts:4` |
| `E-037` | Resolver a versão do contrato por requisição | `api/_lib/contractVersion.ts:4`<br>`tests/api/contracts/validation-matrix.contract.test.ts:255` |
| `E-038` | `v1` continua com um erro por resposta | `api/_lib/apiError.ts:5` |
| `E-039` | `v2` emite `fields` e 422 consistente | `api/_lib/apiError.ts:5`<br>`src/lib/http.ts:15`<br>`src/lib/http.ts:113` |
| `E-040` | Versão no envelope do webhook comercial de saída | `api/_lib/commercialTeamAlerts.ts:364` |
| `E-041` | Versão no envelope dos alertas operacionais | `api/_lib/operationalAlerts.ts:32` |
| `E-042` | Despacho por versão nos webhooks de entrada | `api/_lib/webhookVersion.ts:4`<br>`api/notification-events-resend.ts:80`<br>`api/notification-events-resend.ts:105` |
| `E-043` | Teste de compatibilidade retroativa com fixtures congelados | `tests/api/contracts/backward-compatibility.contract.test.ts:9`<br>`tests/api/contracts/leadContractHarness.ts:96` |
| `E-044` | Marcar `v1` como em descontinuação sem desligar | `api/_lib/apiError.ts:11`<br>`api/_lib/leadHandler.ts:100`<br>`tests/api/contracts/validation-matrix.contract.test.ts:235` |
| `E-045` | Projeto Vitest `node` para `tests/` e resumo de cobertura por endpoint **[regra 8]** | `vite.config.ts:62`<br>`vitest.node.config.ts:4` |
| `E-046` | Chave de prototype na URL deixa de virar página 200 | `tests/api/site-page.test.ts:118` |
| `E-047` | Assinatura de arquivo não pode vir do prototype | `api/_lib/fileSignatures.ts:23`<br>`tests/api/serverless-hardening.test.ts:16` |
| `E-048` | Tipo de evento do Resend não pode vir do prototype | `api/notification-events-resend.ts:84`<br>`tests/api/notification-events-resend.test.ts:220` |
| `E-049` | Helpers HTTP compartilhados para os handlers | `api/_lib/httpRequest.ts:1`<br>`api/briefing-assets.ts:97`<br>`api/notification-events-resend.ts:58` |
| `E-050` | Rejeitar corpo grande antes de lê-lo | `tests/api/notification-events-resend.test.ts:206`<br>`tests/api/notification-events-whatsapp.test.ts:335` |
| `E-051` | Orçamento de tempo do cron de notificações estoura o limite da função | `api/notifications.ts:27`<br>`api/notifications.ts:36`<br>`api/notifications.ts:40` |
| `E-052` | Cron de retenção sem folga | `api/retention.ts:19`<br>`tests/api/maxDuration.test.ts:105` |
| `E-053` | Gate de `maxDuration` somando o pior caso dos quatro crons | `tests/api/maxDuration.test.ts:101`<br>`tests/api/maxDuration.test.ts:105`<br>`tests/api/maxDuration.test.ts:110` |
| `E-054` | Erro 500 de seleção compartilhada sem nenhum registro | `api/shared-selections.ts:86` |
| `E-055` | Log de webhook não pode carregar mensagem de erro | `api/notification-events-resend.ts:151`<br>`api/notification-events-whatsapp.ts:131`<br>`tests/api/notification-events-resend.test.ts:236` |
| `E-056` | `Cache-Control: no-store` em toda resposta de API | `api/notification-events-resend.ts:47`<br>`api/notification-events-whatsapp.ts:58`<br>`tests/api/notification-events-whatsapp.test.ts:38` |
| `E-057` | Limitar a concorrência de RPC do webhook do WhatsApp | `api/notification-events-whatsapp.ts:19`<br>`api/notification-events-whatsapp.ts:142`<br>`tests/api/notification-events-whatsapp.test.ts:349` |
| `E-058` | Dado corrompido do banco não é erro do cliente | `api/_lib/sharedSelections.ts:138`<br>`tests/api/serverless-hardening.test.ts:24` |
| `E-059` | Status desconhecido de heartbeat não pode passar por saudável | `api/_lib/cronHeartbeats.ts:83`<br>`tests/api/serverless-hardening.test.ts:32` |
| `E-060` | Chamada "como usuário" não deve levar credencial de serviço | `api/_lib/siteDatabase.ts:31`<br>`api/briefing-assets.ts:57`<br>`api/briefing-assets.ts:178` |
| `E-061` | Preview por URL de branch recebe 403 nos formulários | `api/_lib/siteOrigin.ts:4`<br>`tests/api/site-origin.test.ts:88` |
| `E-062` | Canonical do 404 de produto não reflete a entrada | `api/product-page.ts:85`<br>`tests/api/product-page.test.ts:81` |
| `E-063` | Sitemap passa a usar a origem validada | `api/sitemap.ts:141`<br>`tests/api/sitemap.test.ts:91` |
| `E-064` | Campo "Nome da campanha" descarta o espaço digitado | `src/context/QuoteCartContext.test.ts:66`<br>`src/context/quoteCartReducer.ts:116` |
| `E-065` | Quantidade de kits não aceita apagar nem valor intermediário | `src/pages/KitBuilderPage.test.tsx:102`<br>`src/pages/KitBuilderPage.tsx:71`<br>`src/pages/QuotePage.tsx:407` |
| `E-066` | Sucesso do pedido de ajuste é apagado no mesmo instante | `src/pages/CustomerQuotePage.adjustment.test.tsx:48`<br>`src/pages/CustomerQuotePage.tsx:287` |
| `E-067` | Mensagem técnica da RPC chega crua ao cliente | `src/lib/customerAccount.rpc.test.ts:60`<br>`src/lib/customerAccount.ts:115`<br>`src/lib/customerAccount.ts:133` |
| `E-068` | Validação local do ajuste mostra erro de rede | `src/pages/CustomerQuotePage.adjustment.test.tsx:39`<br>`src/pages/CustomerQuotePage.tsx:266` |
| `E-069` | "Sair" ignora o erro e deixa a sessão ativa | `src/context/CustomerAuthContext.test.tsx:117`<br>`src/context/CustomerAuthContext.tsx:101` |
| `E-070` | "Preparando link…" pode ficar para sempre | `src/lib/sharedSelection.test.ts:208`<br>`src/lib/sharedSelection.ts:238` |
| `E-071` | Envio falha com erro cru em Safari antigo | `src/lib/browserCompat.test.ts:4`<br>`src/lib/browserCompat.ts:3` |
| `E-072` | Falha de ação no back-office apaga o pedido inteiro | `src/pages/BackofficePage.test.tsx:129`<br>`src/pages/BackofficePage.tsx:398` |
| `E-073` | Rascunho de proposta é zerado a cada recarga do detalhe | `src/pages/BackofficePage.test.tsx:86`<br>`src/pages/BackofficePage.tsx:411` |
| `E-074` | "Link copiado" permanece depois de a seleção mudar | `src/components/QuoteDrawer.tsx:73` |
| `E-075` | Área do cliente mostra "Carregando…" e erro ao mesmo tempo | `src/pages/CustomerAccountPage.test.tsx:51`<br>`src/pages/CustomerAccountPage.test.tsx:62`<br>`src/pages/CustomerAccountPage.tsx:226` |
| `E-076` | Histórico refaz uma RPC de escrita a cada filtro e a cada mudança de sessão | `src/pages/CustomerAccountPage.test.tsx:37`<br>`src/pages/CustomerAccountPage.tsx:46` |
| `E-077` | Validade da proposta usa o fuso do dispositivo | `src/lib/customerAccount.test.ts:63`<br>`src/lib/customerAccount.ts:56` |
| `E-078` | Nova tentativa de categorias não volta ao carregamento | `src/lib/hooks.categories.test.tsx:9`<br>`src/lib/hooks.ts:86`<br>`src/lib/hooks.ts:102` |
| `E-079` | "Apagar rascunho" não apaga o nome da seleção | `src/pages/QuotePage.tsx:446` |
| `E-080` | Data inválida derruba a página do cliente | `src/components/SavedSelections.tsx:11`<br>`src/pages/CustomerAccountPage.tsx:16`<br>`src/pages/CustomerQuotePage.tsx:26` |
| `E-081` | Montar kit usa API de identificador sem alternativa | `src/lib/browserCompat.test.ts:4`<br>`src/lib/browserCompat.ts:4` |
| `E-082` | Seleção compartilhada e orçamento histórico sem imagem de reserva | `src/lib/images.ts:7` |
| `E-083` | Confirmação de exclusão de conta é sensível a maiúsculas | `src/lib/customerAccount.delete.test.ts:8`<br>`src/lib/customerAccount.ts:312` |
| `E-084` | Back-office aceita página além do total | `src/pages/BackofficePage.test.tsx:149`<br>`src/pages/BackofficePage.test.tsx:156`<br>`src/pages/BackofficePage.tsx:680` |
| `E-085` | Gravação do rascunho a cada tecla e a cada aviso | `src/pages/QuotePage.context.test.tsx:417`<br>`src/pages/QuotePage.tsx:47`<br>`src/pages/QuotePage.tsx:324` |
| `E-086` | Rascunhos de quantidade não são limpos ao remover item | `src/components/QuoteDrawer.tsx:64`<br>`src/pages/QuotePage.tsx:149` |
| `E-087` | Proposta assinada abre em nova aba em vez de sair da aplicação | `src/pages/CustomerQuotePage.tsx:242` |
| `E-088` | Nova tentativa da seleção compartilhada recarrega a página inteira | `src/pages/SharedSelectionPage.tsx:39` |
| `E-089` | Monte seu kit mostra 12 resultados sem "carregar mais" | `e2e/smoke.spec.ts:2191`<br>`src/pages/KitBuilderPage.e089.test.tsx:14`<br>`src/pages/KitBuilderPage.e089.test.tsx:34` |
| `E-090` | Título da home é lido duas vezes pelo leitor de tela | `e2e/smoke.spec.ts:2253` |
| `E-091` | Atributo de nome proibido em 14 elementos sem papel | `e2e/smoke.spec.ts:247` |
| `E-092` | Campo de arquivo oculto continua na ordem de tabulação | `src/components/BriefingAssetUploader.test.tsx:128` |
| `E-093` | Alerta de indisponibilidade recebe foco sem indicador visível | `src/pages/QuotePage.context.test.tsx:593` |
| `E-094` | Passo futuro do briefing com contraste abaixo do mínimo | `e2e/smoke.spec.ts:180`<br>`e2e/smoke.spec.ts:221`<br>`src/pages/QuotePage.context.test.tsx:577` |
| `E-095` | Diferença na tabela de comparação indicada só por cor | `e2e/smoke.spec.ts:1346`<br>`src/components/CatalogComparisonTray.tsx:65` |
| `E-096` | Chips de filtro não dizem que removem o filtro | `e2e/smoke.spec.ts:1350` |
| `E-097` | Avisos montados já com conteúdo não são anunciados | `e2e/smoke.spec.ts:1663`<br>`src/components/Layout.tsx:424` |
| `E-098` | Rolagem suave ignora a preferência por menos movimento | `src/lib/useCatalogPageState.ts:436` |
| `E-099` | Botão de comparar desabilitado esconde o motivo | `e2e/smoke.spec.ts:2206`<br>`src/lib/useCatalogPageState.test.tsx:167`<br>`src/lib/useCatalogPageState.ts:482` |
| `E-100` | Calendário de datas sem nome completo e com tipo só por cor | `src/pages/CommemorativeDatesPage.calendar.test.tsx:16`<br>`src/pages/CommemorativeDatesPage.tsx:42` |
| `E-101` | Erro de e-mail no login sem marcação nem foco | `e2e/smoke.spec.ts:1350`<br>`src/pages/CustomerLoginPage.tsx:76` |
| `E-102` | Estados de carregamento não são anunciados | `tests/ui/regiao-viva.test.tsx:6`<br>`tests/ui/regiao-viva.test.tsx:15` |
| `E-103` | Envio de arquivo desabilita o conjunto e derruba o foco | `src/components/BriefingAssetUploader.tsx:141` |
| `E-104` | Rótulos em inglês sem marcação de idioma | `e2e/smoke.spec.ts:2227` |
| `E-105` | Estado da cor é anunciado duas vezes | `e2e/smoke.spec.ts:2238` |
| `E-106` | Bordas de controles abaixo de 3:1 | `tests/ui/estilos-legibilidade.test.ts:53`<br>`tests/ui/estilos-legibilidade.test.ts:56` |
| `E-107` | Estado "ativo" desaparece no modo de alto contraste | `e2e/smoke.spec.ts:2274` |
| `E-108` | Varredura automática não cobre tamanho de alvo nem casos indeterminados | `e2e/smoke.spec.ts:234`<br>`tests/ui/estilos-legibilidade.test.ts:24` |
| `E-109` | Varredura em sobreposições e nas rotas hoje ignoradas | `e2e/smoke.spec.ts:1702` |
| `E-110` | Home dispara até oito consultas ao catálogo para usar só a imagem | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:53`<br>`e2e/performance-network.spec.ts:70` |
| `E-111` | Script bloqueante no topo de todas as rotas para agir só na home | `api/_lib/pageShell.ts:97`<br>`e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:25` |
| `E-112` | Fontes dos títulos sem pré-carregamento | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:25`<br>`tests/api/page-shell-preload.test.ts:7` |
| `E-113` | Folha de estilo única de 183 KB entregue em toda rota | `e2e/performance-css.spec.ts:3`<br>`e2e/performance-css.spec.ts:12`<br>`scripts/check-performance-budget.mjs:290` |
| `E-114` | Tabela de categorias buscada três vezes na home | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:53`<br>`src/lib/catalog.requests.test.ts:71` |
| `E-115` | Contagem exata pedida em toda consulta, inclusive nas de um item | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:70`<br>`e2e/performance-network.spec.ts:76` |
| `E-116` | Ficha de produto não pré-carrega a imagem que o servidor já conhece | `api/_lib/pageShell.ts:14`<br>`api/_lib/pageShell.ts:100`<br>`tests/api/page-shell-preload.test.ts:7` |
| `E-117` | Relacionados buscam 24 produtos para mostrar quatro | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:76`<br>`src/pages/ProductPage.tsx:35` |
| `E-118` | Painel de seleção entra no pacote inicial sem ser usado | `scripts/check-performance-budget.mjs:217` |
| `E-119` | Sem conexão antecipada ao host do catálogo | `tests/api/page-shell-preload.test.ts:7`<br>`tests/api/page-shell-preload.test.ts:42` |
| `E-120` | Mesma imagem original servida para quatro tamanhos diferentes | `docs/contexto/regras/manual/recusas-infra-20261201.md:35` |
| `E-121` | Listas longas sem carregamento adiado | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:67` |
| `E-122` | Imagem ampliada sem dimensão declarada no elemento | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:52` |
| `E-123` | Logotipo de 800 por 420 pixels servido em tamanho pequeno | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:41`<br>`e2e/smoke.spec.ts:143` |
| `E-124` | Fonte carregada em toda página para uma assinatura do rodapé | `e2e/performance-fonts.spec.ts:3`<br>`tests/ui/gift-lovers-signature.test.tsx:7` |
| `E-125` | 24 cartões re-renderizam a cada tecla digitada na busca | `src/components/ProductCard.tsx:106`<br>`src/pages/CatalogPage.tsx:115`<br>`tests/ui/product-card-memo.test.tsx:24` |
| `E-126` | Voltar ao catálogo refaz a consulta e mostra esqueleto | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:93`<br>`src/lib/hooks.catalogCache.test.tsx:20` |
| `E-127` | Medir o que o usuário sente, não só os bytes **[regra 8]** | `e2e/web-vitals.spec.ts:4` |
| `E-128` | Título e descrição do servidor divergem do que o cliente grava | `api/site-page.ts:40`<br>`api/site-page.ts:125`<br>`shared/pageMeta.ts:5` |
| `E-129` | Sufixo do título de coleção difere entre servidor e cliente | `api/site-page.ts:125` |
| `E-130` | Descrição das páginas de data difere entre servidor e cliente | `tests/ui/seo-route-parity.test.tsx:90` |
| `E-131` | Dado estruturado do produto piora na hidratação | `shared/structuredData.ts:8`<br>`src/lib/productSeo.ts:6`<br>`src/pages/ProductPage.tsx:119` |
| `E-132` | Descrição do produto cortada em tamanhos diferentes | `shared/structuredData.ts:8`<br>`shared/structuredData.ts:16`<br>`src/lib/productSeo.ts:6` |
| `E-133` | Trilha de navegação não é publicada | `api/site-page.ts:36`<br>`shared/structuredData.ts:40`<br>`src/pages/CatalogsPage.tsx:115` |
| `E-134` | Produtos sem data de última modificação | `api/sitemap.ts:26`<br>`api/sitemap.ts:38`<br>`api/sitemap.ts:43` |
| `E-135` | URL com barra no fim responde 404 enquanto a página aparece | `tests/ui/seo-shell-infra.test.tsx:46` |
| `E-136` | Landings de ideias listadas à mão | `api/sitemap.ts:62`<br>`tests/api/sitemap-idea-landings.test.ts:5`<br>`tests/api/sitemap-idea-landings.test.ts:24` |
| `E-137` | Caminho das funções não é bloqueado para rastreadores | `tests/ui/seo-shell-infra.test.tsx:52` |
| `E-138` | Ano futuro das datas indexável sem estar no sitemap | `api/site-page.ts:152`<br>`src/pages/CommemorativeDatesPage.tsx:284`<br>`tests/api/site-page.test.ts:250` |
| `E-139` | Dado da organização só existe no cliente | `src/pages/HomePage.tsx:124`<br>`tests/ui/seo-shell-infra.test.tsx:73` |
| `E-140` | Metadados de compartilhamento incompletos | `api/_lib/pageShell.ts:85`<br>`shared/socialMeta.ts:4`<br>`src/components/Seo.tsx:58` |
| `E-141` | Página não indexável publica canonical para si mesma | `api/_lib/pageShell.ts:83`<br>`src/components/Seo.tsx:69`<br>`tests/api/product-page.test.ts:81` |
| `E-142` | Shell do servidor não tem texto nenhum no corpo | `api/_lib/pageShell.ts:41`<br>`tests/ui/seo-shell-infra.test.tsx:164` |
| `E-143` | Política explícita para o catálogo com parâmetros | `shared/catalogIndexing.ts:4`<br>`tests/ui/seo-route-parity.test.tsx:196` |
| `E-144` | Menu móvel não rola e esconde os últimos links | `tests/ui/menu-movel-rolagem.test.tsx:14`<br>`tests/ui/menu-movel-rolagem.test.tsx:18` |
| `E-145` | Campos com fonte pequena fazem o iOS dar zoom | `scripts/check-performance-budget.mjs:124` |
| `E-146` | Botão flutuante cobre o aviso de desfazer | `e2e/smoke.spec.ts:1618` |
| `E-147` | Botão flutuante cobre as ações da comparação | `e2e/smoke.spec.ts:1633`<br>`tests/scripts/areas-seguras-e-camadas.test.ts:49` |
| `E-148` | Indicador de etapas do briefing perde os rótulos no celular | `e2e/smoke.spec.ts:196`<br>`e2e/smoke.spec.ts:1551` |
| `E-149` | "Limpar seleção" apaga sem confirmar em uma das telas | `scripts/check-performance-budget.mjs:211` |
| `E-150` | Quantidade abaixo do mínimo é corrigida em silêncio | `scripts/check-performance-budget.mjs:128`<br>`scripts/check-performance-budget.mjs:211`<br>`src/components/QuoteDrawer.test.tsx:143` |
| `E-151` | Cinco nomes para a mesma coisa | `tests/ui/glossario-jornada.test.ts:5`<br>`tests/ui/glossario-jornada.test.ts:36` |
| `E-152` | Lista de canais mostra "Sem preferência" duas vezes | `src/components/ConversationForm.test.tsx:183`<br>`src/components/ConversationForm.test.tsx:186` |
| `E-153` | Controles frequentes abaixo de 44 pixels | `tests/ui/estilos-legibilidade.test.ts:22`<br>`tests/ui/estilos-legibilidade.test.ts:26` |
| `E-154` | Textos de apoio abaixo de 10 pixels | `tests/ui/estilos-legibilidade.test.ts:5`<br>`tests/ui/estilos-legibilidade.test.ts:11` |
| `E-155` | Campos de busca sem o teclado e o tipo adequados | `src/components/SearchAutocomplete.test.tsx:53` |
| `E-156` | Reenvio do acesso existe, mas é invisível e sem intervalo mínimo | `src/pages/CustomerLoginPage.tsx:14`<br>`src/pages/CustomerLoginPage.tsx:55`<br>`tests/ui/reenvio-acesso.test.tsx:42` |
| `E-157` | Definir senha mistura três causas de erro e manda pedir novo link sem link | `scripts/check-performance-budget.mjs:211`<br>`src/pages/SetPasswordPage.test.tsx:90`<br>`src/pages/SetPasswordPage.test.tsx:96` |
| `E-158` | Canal escolhido sem o dado de contato correspondente | `src/components/ConversationForm.test.tsx:119` |
| `E-159` | Bloco de erro de envio não oferece canal alternativo | `scripts/check-performance-budget.mjs:211`<br>`src/components/ConversationForm.test.tsx:132`<br>`src/pages/QuotePage.context.test.tsx:439` |
| `E-160` | 404 sem busca e com uma única saída | `src/pages/NotFoundPage.test.tsx:11` |
| `E-161` | Nenhum teste cobre estouro horizontal nas rotas de conversão | `e2e/smoke.spec.ts:1523` |
| `E-162` | Dependência circular entre o tratador de lead e o cron de notificações | `api/_lib/apiTypes.ts:3`<br>`api/_lib/leadHandler.ts:17`<br>`tests/api/architecture-boundaries.test.ts:38` |
| `E-163` | Quatro implementações diferentes de chamada ao banco isolado | `api/_lib/siteDatabase.ts:300`<br>`tests/api/architecture-boundaries.test.ts:50` |
| `E-164` | Duas chamadas de RPC fora do contrato tipado | `api/_lib/commercialTeamAlerts.ts:188`<br>`api/_lib/sharedSelections.ts:11`<br>`api/_lib/siteDatabase.ts:300` |
| `E-165` | Padrão de identificador redefinido em cinco arquivos com duas formas | `api/_lib/identifiers.ts:2`<br>`tests/api/architecture-boundaries.test.ts:108` |
| `E-166` | Validação de contato duplicada entre front e funções | `api/_lib/schemas/lead.ts:48`<br>`shared/contactRules.ts:1`<br>`tests/api/contact-parity.test.ts:27` |
| `E-167` | Origem pública fixa em oito arquivos, dois ignorando a variável | `api/_lib/publicProductPage.ts:11`<br>`shared/siteOrigin.ts:2`<br>`src/components/Seo.tsx:43` |
| `E-168` | Variáveis de ambiente lidas em dez módulos do front | `src/lib/siteSupabase.test.ts:30`<br>`src/lib/siteSupabaseConfig.ts:42` |
| `E-169` | Chave do catálogo resolvida de três formas diferentes | `api/_lib/catalogValidation.ts:62`<br>`api/_lib/publicProductPage.ts:9`<br>`api/sitemap.ts:145` |
| `E-170` | Versão do aviso de privacidade literal em seis pontos | `shared/privacyNotice.ts:3`<br>`src/lib/privacyNotice.test.ts:6`<br>`tests/api/privacy-notice-version.test.ts:7` |
| `E-171` | Chaves de armazenamento local espalhadas em onze arquivos | `scripts/check-performance-budget.mjs:274`<br>`src/lib/personalDataReset.ts:28`<br>`src/lib/personalDataReset.ts:31` |
| `E-172` | Erro de uma página derruba o cabeçalho e a navegação | `src/App.tsx:148`<br>`tests/ui/app-route-boundary.test.tsx:5`<br>`tests/ui/app-route-boundary.test.tsx:19` |
| `E-173` | Gate de qualidade enumera 25 testes à mão e esquece cinco suítes | `scripts/run-node-tests.mjs:2`<br>`tests/run-node-tests.node.mjs:9`<br>`tests/run-node-tests.node.mjs:18` |
| `E-174` | Registro direto no console em 16 pontos das funções | `api/_lib/observability.ts:25`<br>`src/components/AppErrorBoundary.tsx:43`<br>`tests/api/architecture-boundaries.test.ts:134` |
| `E-175` | Camada de funções importa tipos do front | `api/_lib/siteRpcContract.ts:1` |
| `E-176` | Quatro arquivos acima de 500 linhas concentram responsabilidades distintas | `api/_lib/notificationProviders.ts:3`<br>`api/_lib/notificationTypes.ts:2`<br>`src/lib/catalogTransport.test.ts:4` |
| `E-177` | Navegadores de teste baixados do zero em toda execução **[regra 8]** | `.github/workflows/quality.yml:73` |
| `E-178` | Verificação pós-deploy não cobre a rota de produto **[regra 8]** | `scripts/smoke-deployment.mjs:103`<br>`scripts/smoke-deployment.mjs:113` |
| `E-179` | Nenhum inventário dos segredos usados só pelo CI **[regra 8]** | `scripts/validate-env-example.mjs:14`<br>`tests/validate-env-example.node.mjs:142`<br>`tests/validate-env-example.node.mjs:156` |
| `E-180` | Binário de lint de workflow instalado sem conferir integridade **[regra 8]** | `.github/workflows/workflows-lint.yml:35` |
| `E-181` | Um job herda a credencial do Actions no repositório clonado **[regra 8]** | `.github/workflows/release.yml:54` |
| `E-182` | Contrato do artefato de deploy só é verificado depois do merge **[regra 8]** | `tests/api/vercelContract.test.ts:93`<br>`tests/api/vercelContract.test.ts:97` |
| `E-183` | Build do empacotador roda três vezes e a suíte roda duas **[regra 8]** | `.github/workflows/quality.yml:132` |
| `E-184` | Mensagem do servidor com nome técnico de campo chega ao visitante | `src/lib/http.test.ts:58`<br>`src/lib/http.test.ts:154`<br>`src/lib/http.ts:12` |
| `E-185` | Erro bruto do banco e erro de configuração renderizados como texto da interface | `e2e/smoke.spec.ts:847`<br>`src/lib/catalog.requests.test.ts:100`<br>`src/lib/catalog.test.ts:117` |
| `E-186` | Aviso de privacidade não nomeia controlador, encarregado nem base legal | `src/pages/PrivacyPage.tsx:50`<br>`tests/ui/aviso-privacidade.test.tsx:17`<br>`tests/ui/aviso-privacidade.test.tsx:21` |
| `E-187` | Transferência internacional de dados não é informada | `src/pages/PrivacyPage.test.tsx:36`<br>`src/pages/PrivacyPage.test.tsx:52`<br>`src/pages/PrivacyPage.tsx:85` |
| `E-188` | Recibo de consentimento datado pelo relógio do visitante | `api/_lib/contracts.ts:333`<br>`api/_lib/contracts.ts:458`<br>`api/_lib/schemas/lead.ts:35` |
| `E-189` | Aviso de privacidade distante do ponto de coleta no acesso à conta | `src/pages/CustomerLoginPage.tsx:185`<br>`tests/ui/reenvio-acesso.test.tsx:45`<br>`tests/ui/reenvio-acesso.test.tsx:90` |
| `E-190` | Data em formato técnico no e-mail, agenda no fuso do navegador e arquivo de calendário incompleto | `src/lib/commemorativeDates.test.ts:110`<br>`src/lib/commemorativeDates.test.ts:130`<br>`src/lib/commemorativeDates.ts:291` |
| `N-001` | — | `e2e/smoke.spec.ts:1389`<br>`src/components/BackLink.tsx:9`<br>`src/components/ProductCard.tsx:26` |
| `N-002` | — | `e2e/smoke.spec.ts:1389`<br>`src/components/BackLink.tsx:9`<br>`src/lib/catalogReturn.test.ts:4` |
| `N-003` | — | `src/components/BackLink.tsx:15` |
| `N-004` | — | `e2e/smoke.spec.ts:1427`<br>`src/lib/customerAccount.test.ts:27`<br>`src/lib/customerAccount.ts:329` |
| `N-005` | — | `e2e/smoke.spec.ts:1427` |
| `N-006` | — | `e2e/journey.spec.ts:130`<br>`src/lib/catalogReturn.test.ts:4`<br>`src/lib/catalogReturn.ts:3` |
| `N-007` | — | `src/lib/quoteOrigin.test.ts:5`<br>`src/lib/quoteOrigin.test.ts:9`<br>`src/lib/quoteOrigin.ts:2` |
| `N-008` | — | `src/pages/CustomerAccountPage.tsx:126`<br>`src/pages/CustomerQuotePage.return.test.tsx:28`<br>`src/pages/CustomerQuotePage.return.test.tsx:39` |
| `N-009` | — | `src/components/ReturnActions.tsx:14`<br>`src/pages/NotFoundPage.test.tsx:19`<br>`src/pages/NotFoundPage.test.tsx:24` |
| `N-010` | — | `src/components/BackLink.tsx:17`<br>`src/components/ReturnActions.tsx:17` |
| `N-011` | — | `src/pages/CustomerQuotePage.return.test.tsx:46` |
| `N-012` | — | `src/pages/CustomerLoginPage.test.tsx:6`<br>`src/pages/CustomerLoginPage.test.tsx:8`<br>`src/pages/CustomerLoginPage.tsx:39` |
| `N-013` | — | `src/pages/SharedSelectionPage.tsx:173` |
| `N-014` | — | `api/site-page.ts:62`<br>`scripts/check-performance-budget.mjs:237`<br>`src/App.tsx:164` |
| `N-015` | — | `e2e/journey.spec.ts:129`<br>`e2e/journey.spec.ts:132`<br>`src/components/QuoteDrawer.tsx:308` |
| `N-016` | — | `src/lib/useCatalogPageState.ts:59`<br>`src/lib/useCatalogPageState.ts:434` |
| `N-017` | — | `e2e/backoffice.spec.ts:62`<br>`src/pages/BackofficePage.history.test.tsx:61`<br>`src/pages/BackofficePage.tsx:667` |
| `N-018` | — | `src/components/Breadcrumbs.test.tsx:49`<br>`src/pages/ProductPage.tsx:156` |
| `N-019` | — | `src/App.tsx:49`<br>`src/lib/scrollRestoration.test.ts:69`<br>`src/lib/scrollRestoration.test.ts:71` |
| `N-020` | — | `e2e/smoke.spec.ts:1389` |
| `N-021` | — | `src/pages/IdeaLandingPage.tsx:44` |
| `N-022` | — | `src/pages/CatalogsPage.tsx:201` |
| `N-023` | — | `src/pages/KitBuilderPage.tsx:214` |
| `N-024` | — | `src/components/BackLink.tsx:18`<br>`src/components/ReturnActions.tsx:9`<br>`src/components/ReturnActions.tsx:18` |
| `N-025` | — | `src/components/BackLink.tsx:18` |
| `N-026` | — | `src/components/BackLink.tsx:17` |
| `N-027` | — | `src/components/BackLink.tsx:20`<br>`src/components/BackLink.tsx:28`<br>`src/lib/analytics.ts:10` |
| `N-028` | — | `docs/agentes/regras-dominio.md:69`<br>`src/components/Layout.tsx:150` |
| `N-029` | — | `src/components/Layout.tsx:213`<br>`src/components/ProductGallery.tsx:44`<br>`src/components/QuoteDrawer.tsx:116` |
| `N-030` | — | `src/components/QuoteDrawer.test.tsx:135`<br>`src/components/QuoteDrawer.tsx:42` |
| `N-031` | — | `src/components/Layout.addNotice.test.tsx:29`<br>`src/components/Layout.tsx:427`<br>`src/context/QuoteCartAddNotice.test.tsx:1` |
| `N-032` | — | `src/components/Layout.tsx:247`<br>`src/components/QuoteDrawer.tsx:119`<br>`src/components/SavedSelections.tsx:60` |
| `N-033` | — | `src/lib/scrollLock.test.ts:4`<br>`src/lib/scrollLock.ts:2` |
| `N-034` | — | `src/components/Layout.scrollLock.test.tsx:13`<br>`src/components/Layout.tsx:107` |
| `N-035` | — | `src/components/Layout.mobileNav.test.tsx:13`<br>`src/components/Layout.tsx:217`<br>`src/components/Layout.tsx:328` |
| `N-036` | — | `src/components/Layout.tsx:49`<br>`tests/scripts/menu-rolagem-propria.test.ts:5`<br>`tests/ui/menu-movel-rolagem.test.tsx:21` |
| `N-037` | — | `src/components/Layout.tsx:429` |
| `N-038` | — | `src/styles/README.md:6` |
| `N-039` | — | `src/components/Layout.tsx:200`<br>`src/context/QuoteCartContext.tsx:19`<br>`src/context/QuoteCartContext.tsx:54` |
| `N-040` | — | `src/lib/overlayDismiss.test.ts:75`<br>`src/lib/overlayDismiss.ts:49` |
| `N-041` | — | `src/components/QuoteDrawer.tsx:33` |
| `N-042` | — | `e2e/smoke.spec.ts:1432`<br>`src/lib/overlayDismiss.test.ts:4`<br>`src/lib/overlayDismiss.ts:2` |
| `N-043` | — | `e2e/smoke.spec.ts:1476`<br>`e2e/smoke.spec.ts:1483`<br>`e2e/smoke.spec.ts:1494` |
| `N-044` | — | `src/components/SavedSelections.tsx:38`<br>`src/components/SavedSelections.tsx:57`<br>`src/components/SavedSelections.tsx:62` |
| `N-045` | — | `e2e/smoke.spec.ts:1432` |
| `N-046` | — | `e2e/smoke.spec.ts:1464`<br>`src/components/QuoteDrawer.test.tsx:42`<br>`src/components/QuoteDrawer.test.tsx:179` |
| `N-047` | — | `e2e/journey.spec.ts:145`<br>`scripts/check-performance-budget.mjs:371`<br>`src/components/ConversationForm.tsx:48` |
| `N-048` | — | `src/components/ConversationForm.tsx:44`<br>`src/lib/contactDraft.ts:7` |
| `N-049` | — | `src/lib/analytics.ts:12` |
| `N-050` | — | `e2e/smoke.spec.ts:1461`<br>`e2e/smoke.spec.ts:1476`<br>`src/components/Layout.tsx:49` |
| `N-051` | — | `src/components/Breadcrumbs.test.tsx:7`<br>`src/components/Breadcrumbs.test.tsx:11`<br>`src/components/Breadcrumbs.tsx:5` |
| `N-052` | — | `src/components/Layout.tsx:69`<br>`tests/ui/menu-ativo-secao.test.tsx:8`<br>`tests/ui/menu-ativo-secao.test.tsx:12` |
| `N-053` | — | `src/components/Breadcrumbs.tsx:31` |
| `N-054` | — | `shared/pageMeta.ts:5` |
| `N-055` | — | `src/components/RouteAnnouncer.test.tsx:1`<br>`src/components/RouteAnnouncer.test.tsx:49`<br>`src/components/RouteAnnouncer.test.tsx:66` |
| `N-056` | — | `e2e/smoke.spec.ts:608`<br>`e2e/smoke.spec.ts:657`<br>`src/lib/ideaLandings.test.ts:28` |
| `N-057` | — | `src/lib/useCatalogPageState.test.tsx:1`<br>`src/lib/useCatalogPageState.test.tsx:22`<br>`src/lib/useCatalogPageState.ts:453` |
| `N-058` | — | `e2e/journey.spec.ts:86`<br>`src/lib/navigation.ts:2`<br>`src/lib/navigation.ts:51` |
| `N-059` | — | `src/lib/navigation.ts:53`<br>`tests/ui/vocabulario-navegacao.test.ts:10`<br>`tests/ui/vocabulario-navegacao.test.ts:14` |
| `N-060` | — | `src/components/Layout.tsx:346` |
| `N-061` | — | `tests/ui/trilha-segundo-nivel.test.ts:5`<br>`tests/ui/trilha-segundo-nivel.test.ts:17` |
| `N-062` | — | `tests/ui/vocabulario-navegacao.test.ts:43` |
| `N-063` | — | `e2e/smoke.spec.ts:622`<br>`src/pages/HomePage.tsx:356` |
| `N-064` | — | `e2e/smoke.spec.ts:2294`<br>`e2e/smoke.spec.ts:2310`<br>`src/components/BackToTop.tsx:9` |
| `N-065` | — | `api/site-page.ts:89`<br>`api/sitemap.ts:53`<br>`e2e/smoke.spec.ts:666` |
| `N-066` | — | `e2e/skip-links.spec.ts:3`<br>`src/pages/CatalogPage.tsx:154`<br>`tests/ui/atalho-de-resultados.test.ts:8` |
| `N-067` | — | `e2e/account-journeys.spec.ts:199`<br>`src/pages/NotFoundPage.test.tsx:17`<br>`src/pages/NotFoundPage.tsx:30` |
| `N-068` | — | `api/site-page.ts:58`<br>`api/sitemap.ts:60`<br>`e2e/smoke.spec.ts:686` |
| `N-069` | — | `src/pages/CustomerQuotePage.return.test.tsx:55` |
| `N-070` | — | `e2e/filter-labels.spec.ts:3` |
| `N-071` | — | `e2e/home-labels.spec.ts:3`<br>`src/pages/HomePage.tsx:194` |
| `N-072` | — | `e2e/home-labels.spec.ts:21` |
| `N-073` | — | `src/components/Breadcrumbs.tsx:5`<br>`src/components/InternalBreadcrumbs.test.tsx:32`<br>`src/components/InternalBreadcrumbs.tsx:5` |
| `N-074` | — | `e2e/navigation.spec.ts:3`<br>`e2e/navigation.spec.ts:13`<br>`e2e/navigation.spec.ts:34` |
| `N-075` | — | `src/App.tsx:151`<br>`src/components/RouteProgress.test.tsx:14`<br>`src/components/RouteProgress.tsx:8` |
| `N-076` | — | `src/main.tsx:9`<br>`tests/scripts/app-shell-sem-tela-branca.test.ts:5`<br>`tests/scripts/app-shell-sem-tela-branca.test.ts:9` |
| `N-077` | — | `src/App.tsx:120`<br>`src/App.tsx:153`<br>`src/components/RouteSkeleton.test.tsx:6` |
| `N-078` | — | `src/App.tsx:124`<br>`src/components/RouteTransition.test.tsx:6`<br>`src/components/RouteTransition.tsx:5` |
| `N-079` | — | `tests/scripts/reduced-motion-feedback.test.ts:6`<br>`tests/scripts/reduced-motion-feedback.test.ts:9`<br>`tests/scripts/reduced-motion-feedback.test.ts:11` |
| `N-080` | — | `tests/scripts/reduced-motion-feedback.test.ts:5`<br>`tests/scripts/reduced-motion-feedback.test.ts:25`<br>`tests/scripts/reduced-motion-feedback.test.ts:29` |
| `N-081` | — | `tests/scripts/reduced-motion-feedback.test.ts:37` |
| `N-082` | — | `src/components/ConversationForm.test.tsx:42`<br>`tests/scripts/reduced-motion-feedback.test.ts:37` |
| `N-083` | — | `src/components/PrefetchLink.test.tsx:10`<br>`src/components/PrefetchLink.test.tsx:11`<br>`src/components/PrefetchLink.tsx:5` |
| `N-084` | — | `src/components/AppErrorBoundary.test.tsx:26`<br>`src/components/AppErrorBoundary.tsx:50`<br>`src/components/AppErrorBoundary.tsx:64` |
| `N-085` | — | `src/components/CatalogFeedback.tsx:25`<br>`src/pages/ProductPage.tsx:141` |
| `N-086` | — | `src/pages/ProductPage.tsx:141` |
| `N-087` | — | `src/components/CatalogFeedback.tsx:14`<br>`src/components/CatalogFeedback.tsx:25` |
| `N-088` | — | `src/App.tsx:99`<br>`src/App.tsx:102`<br>`src/components/RouteFallback.test.tsx:1` |
| `N-089` | — | `src/components/ProductCard.tsx:45`<br>`src/components/ProductGallery.tsx:87` |
| `N-090` | — | `src/pages/CatalogPage.tsx:215`<br>`tests/scripts/catalogo-refino-sem-esqueleto.test.ts:5`<br>`tests/scripts/catalogo-refino-sem-esqueleto.test.ts:8` |
| `N-091` | — | `src/lib/scrollBehavior.test.ts:8`<br>`src/lib/scrollBehavior.ts:1`<br>`src/lib/useCatalogPageState.ts:436` |
| `N-092` | — | `src/lib/useSlowLoadingNotice.test.tsx:5`<br>`src/lib/useSlowLoadingNotice.ts:3`<br>`src/pages/CatalogPage.tsx:85` |
| `N-093` | — | `src/components/CatalogFeedback.test.tsx:8`<br>`src/components/CatalogFeedback.tsx:75` |
| `N-094` | — | `src/components/ProductGallery.tsx:107`<br>`tests/scripts/galeria-dimensoes.test.ts:5`<br>`tests/scripts/galeria-dimensoes.test.ts:8` |
| `N-095` | — | `src/lib/useInitialSuccessScroll.test.tsx:54`<br>`src/lib/useInitialSuccessScroll.test.tsx:70`<br>`src/lib/useInitialSuccessScroll.ts:4` |
| `N-096` | — | `src/components/AppErrorBoundary.tsx:6`<br>`src/components/AppErrorBoundary.tsx:37`<br>`src/components/CatalogFeedback.tsx:59` |
| `N-097` | — | `tests/scripts/sobreposicao-transicao.test.ts:5`<br>`tests/scripts/sobreposicao-transicao.test.ts:8` |
| `N-098` | — | `tests/scripts/reduced-motion-feedback.test.ts:54`<br>`tests/scripts/reduced-motion-feedback.test.ts:55`<br>`tests/scripts/reduced-motion-feedback.test.ts:57` |
| `N-099` | — | `e2e/smoke.spec.ts:2322`<br>`e2e/smoke.spec.ts:2325`<br>`e2e/smoke.spec.ts:2344` |
| `N-100` | — | `e2e/web-vitals.spec.ts:4` |
| `N-101` | — | `tests/ui/botoes-backoffice.test.ts:9`<br>`tests/ui/botoes-backoffice.test.ts:12` |
| `N-102` | — | `tests/ui/tokens-e-botoes-unicos.test.ts:40`<br>`tests/ui/tokens-e-botoes-unicos.test.ts:43` |
| `N-103` | — | `tests/ui/tokens-e-botoes-unicos.test.ts:16`<br>`tests/ui/tokens-e-botoes-unicos.test.ts:19` |
| `N-104` | — | `src/components/Layout.tsx:347`<br>`tests/ui/menu-celular-ativo.test.ts:9`<br>`tests/ui/menu-celular-ativo.test.ts:12` |
| `N-105` | — | `src/lib/navigation.ts:51` |
| `N-106` | — | `src/components/Layout.tsx:390`<br>`tests/ui/vocabulario-navegacao.test.ts:69`<br>`tests/ui/vocabulario-navegacao.test.ts:87` |
| `N-107` | — | `src/components/Layout.tsx:315`<br>`tests/ui/selecao-visivel.test.ts:9`<br>`tests/ui/selecao-visivel.test.ts:13` |
| `N-108` | — | `tests/scripts/reduced-motion-feedback.test.ts:5` |
| `N-109` | — | `tests/ui/estados-botao.test.ts:8`<br>`tests/ui/estados-botao.test.ts:12` |
| `N-110` | — | `tests/ui/estados-botao.test.ts:10`<br>`tests/ui/estados-botao.test.ts:19` |
| `N-111` | — | `tests/ui/alvos-e-rodape.test.ts:9`<br>`tests/ui/alvos-e-rodape.test.ts:12` |
| `N-112` | — | `tests/ui/alvos-e-rodape.test.ts:10`<br>`tests/ui/alvos-e-rodape.test.ts:20` |
| `N-113` | — | `src/components/Layout.tsx:354`<br>`tests/ui/contato-no-celular.test.ts:9`<br>`tests/ui/contato-no-celular.test.ts:12` |
| `N-114` | — | `src/components/OverlayCloseButton.tsx:5`<br>`tests/ui/fechar-unico.test.ts:9`<br>`tests/ui/fechar-unico.test.ts:12` |
| `N-115` | — | `tests/ui/chip-de-filtro-unico.test.ts:11`<br>`tests/ui/chip-de-filtro-unico.test.ts:14` |
| `N-116` | — | `src/pages/CatalogsPage.tsx:209`<br>`tests/ui/ancoras-de-rolagem.test.ts:12`<br>`tests/ui/ancoras-de-rolagem.test.ts:13` |
| `N-117` | — | `tests/ui/foco-e-variantes-de-link.test.ts:25`<br>`tests/ui/foco-e-variantes-de-link.test.ts:26` |
| `N-118` | — | `tests/ui/documentacao-de-navegacao.test.ts:9`<br>`tests/ui/documentacao-de-navegacao.test.ts:10` |
| `N-119` | — | `tests/ui/foco-e-variantes-de-link.test.ts:13`<br>`tests/ui/foco-e-variantes-de-link.test.ts:14` |
| `N-120` | — | `tests/ui/anel-de-foco-unico.test.ts:7`<br>`tests/ui/anel-de-foco-unico.test.ts:8` |
| `N-121` | — | `e2e/smoke.spec.ts:866`<br>`src/components/SearchAutocomplete.test.tsx:70`<br>`tests/ui/busca-sugestoes-padrao.test.ts:8` |
| `N-122` | — | `e2e/smoke.spec.ts:866`<br>`src/components/SearchAutocomplete.test.tsx:81`<br>`src/components/SearchAutocomplete.test.tsx:97` |
| `N-123` | — | `tests/ui/roles-e-nomes-de-navegacao.test.ts:27`<br>`tests/ui/roles-e-nomes-de-navegacao.test.ts:28` |
| `N-124` | — | `tests/scripts/menu-rolagem-propria.test.ts:5`<br>`tests/ui/menu-celular-modal.test.ts:29`<br>`tests/ui/menu-celular-modal.test.ts:30` |
| `N-125` | — | `src/components/Layout.tsx:53`<br>`src/components/Layout.tsx:331`<br>`tests/ui/menu-celular-modal.test.ts:9` |
| `N-126` | — | `e2e/filter-labels.spec.ts:8`<br>`src/pages/CatalogPage.tsx:160`<br>`tests/ui/roles-e-nomes-de-navegacao.test.ts:10` |
| `N-127` | — | `src/components/RouteAnnouncer.tsx:6` |
| `N-128` | — | `src/components/Layout.tsx:150`<br>`src/components/Layout.tsx:230`<br>`tests/ui/altura-do-cabecalho.test.ts:8` |
| `N-129` | — | `src/components/Layout.tsx:200`<br>`src/context/QuoteCartContext.tsx:79`<br>`src/context/QuoteCartNotices.test.tsx:54` |
| `N-130` | — | `tests/ui/atalho-de-resultados.test.ts:8`<br>`tests/ui/atalho-de-resultados.test.ts:9` |
| `N-131` | — | `src/lib/navigation.ts:60`<br>`src/lib/navigation.ts:70`<br>`tests/ui/alvos-e-rodape.test.ts:26` |
| `N-132` | — | `tests/ui/pagina-atual-e-aviso.test.ts:32`<br>`tests/ui/pagina-atual-e-aviso.test.ts:33` |
| `N-133` | — | `src/components/Breadcrumbs.tsx:32` |
| `N-134` | — | `tests/ui/pontos-de-quebra-relativos.test.ts:8`<br>`tests/ui/pontos-de-quebra-relativos.test.ts:9` |
| `N-135` | — | `src/components/ProductGallery.tsx:98`<br>`tests/ui/galeria-e-trilha.test.tsx:5` |
| `N-136` | — | `src/components/ProductGallery.tsx:26`<br>`tests/ui/galeria-e-trilha.test.tsx:5` |
| `N-137` | — | `e2e/smoke.spec.ts:297` |
| `N-138` | — | `src/components/CatalogFeedback.tsx:103`<br>`src/pages/CatalogPage.tsx:98`<br>`src/pages/CatalogPage.tsx:108` |
| `N-139` | — | `src/lib/quoteDraft.test.ts:40`<br>`src/lib/quoteDraft.ts:24`<br>`src/pages/QuotePage.tsx:471` |
| `N-140` | — | `src/pages/QuotePage.tsx:715`<br>`tests/ui/aviso-de-rascunho.test.ts:31`<br>`tests/ui/aviso-de-rascunho.test.ts:32` |
| `N-141` | — | `src/lib/quoteReceipt.ts:3` |
| `N-142` | — | `src/lib/kitDraft.test.ts:25`<br>`src/lib/kitDraft.ts:9`<br>`src/pages/KitBuilderPage.test.tsx:57` |
| `N-143` | — | `src/components/ConversationForm.test.tsx:107`<br>`src/components/ConversationForm.tsx:77`<br>`src/pages/QuotePage.context.test.tsx:743` |
| `N-144` | — | `src/pages/CustomerLoginPage.tsx:18` |
| `N-145` | — | `src/pages/AuthConfirmPage.tsx:8` |
| `N-146` | — | `src/pages/KitBuilderPage.test.tsx:43`<br>`src/pages/KitBuilderPage.tsx:21`<br>`src/pages/KitBuilderPage.tsx:32` |
| `N-147` | — | `src/pages/QuotePage.tsx:126`<br>`src/pages/QuotePage.tsx:367` |
| `N-148` | — | `src/pages/SetPasswordPage.test.tsx:28`<br>`src/pages/SetPasswordPage.tsx:10` |
| `N-149` | — | `src/pages/SetPasswordPage.tsx:84` |
| `N-150` | — | `src/lib/contactDraft.ts:7` |
| `N-151` | — | `src/components/BriefingAssetUploader.tsx:41` |
| `N-152` | — | `src/lib/briefingAssets.prune.test.ts:8`<br>`src/lib/briefingAssets.ts:92`<br>`src/lib/quoteDraft.test.ts:46` |
| `N-153` | — | `src/lib/quoteRepeat.test.ts:48`<br>`src/lib/quoteRepeat.ts:83`<br>`src/lib/quoteRepeat.ts:95` |
| `N-154` | — | `src/components/CampaignFinder.test.tsx:59`<br>`src/components/CampaignFinder.tsx:36` |
| `N-155` | — | `src/pages/KitBuilderPage.test.tsx:176`<br>`src/pages/KitBuilderPage.test.tsx:177`<br>`src/pages/KitBuilderPage.tsx:79` |
| `N-156` | — | `src/pages/KitBuilderPage.test.tsx:159`<br>`src/pages/KitBuilderPage.test.tsx:160`<br>`src/pages/KitBuilderPage.tsx:100` |
| `N-157` | — | `src/lib/quoteItems.ts:200`<br>`src/pages/KitBuilderPage.test.tsx:190`<br>`src/pages/KitBuilderPage.test.tsx:192` |
| `N-158` | — | `src/pages/QuotePage.tsx:47`<br>`src/pages/QuotePage.tsx:324` |
| `N-159` | — | `src/pages/QuotePage.context.test.tsx:143` |
| `N-160` | — | `src/lib/quoteDraft.test.ts:15`<br>`src/lib/quoteDraft.test.ts:30`<br>`src/lib/quoteDraft.test.ts:35` |
| `N-161` | — | `src/lib/useCatalogPageState.ts:57` |
| `N-162` | — | `src/lib/useCatalogPageState.ts:402` |
| `N-163` | — | `src/pages/CatalogPage.tsx:38` |
| `N-164` | — | `src/lib/useCatalogPageState.test.tsx:37`<br>`src/lib/useCatalogPageState.ts:41`<br>`src/lib/useCatalogPageState.ts:232` |
| `N-165` | — | `src/lib/useCatalogPageState.test.tsx:53`<br>`src/lib/useCatalogPageState.ts:452` |
| `N-166` | — | `src/lib/catalogComparison.test.ts:23`<br>`src/lib/catalogComparison.ts:32`<br>`src/lib/catalogComparison.ts:43` |
| `N-167` | — | `src/pages/CatalogPage.tsx:195` |
| `N-168` | — | `src/lib/useCatalogPageState.test.tsx:63`<br>`src/lib/useCatalogPageState.ts:414` |
| `N-169` | — | `src/components/CatalogFeedback.test.tsx:26`<br>`src/components/CatalogFeedback.tsx:110` |
| `N-170` | — | `src/components/SearchAutocomplete.recent.test.tsx:29`<br>`src/components/SearchAutocomplete.tsx:35`<br>`src/lib/recentSearches.ts:3` |
| `N-171` | — | `e2e/smoke.spec.ts:858`<br>`src/components/SearchAutocomplete.test.tsx:98`<br>`src/components/SearchAutocomplete.test.tsx:106` |
| `N-172` | — | `src/lib/useCatalogPageState.test.tsx:74`<br>`src/lib/useCatalogPageState.ts:88`<br>`src/pages/CatalogPage.tsx:80` |
| `N-173` | — | `src/pages/CatalogPage.tsx:92` |
| `N-174` | — | `src/lib/campaignPresets.ts:166`<br>`src/lib/useCatalogPageState.test.tsx:83`<br>`src/lib/useCatalogPageState.ts:183` |
| `N-175` | — | `src/lib/useCatalogPageState.test.tsx:97`<br>`src/lib/useCatalogPageState.ts:393` |
| `N-176` | — | `src/lib/searchDraft.test.ts:9`<br>`src/lib/searchDraft.ts:3`<br>`src/lib/useCatalogPageState.test.tsx:104` |
| `N-177` | — | `api/site-page.ts:46`<br>`api/site-page.ts:134`<br>`shared/catalogIndexing.test.ts:4` |
| `N-178` | — | `src/lib/analytics.ts:30`<br>`src/lib/useCatalogPageState.test.tsx:114`<br>`src/lib/useCatalogPageState.ts:251` |
| `N-179` | — | `tests/scripts/reduced-motion-feedback.test.ts:27` |
| `N-180` | — | `tests/scripts/campo-sem-zoom.test.ts:5`<br>`tests/scripts/campo-sem-zoom.test.ts:9`<br>`tests/scripts/campo-sem-zoom.test.ts:10` |
| `N-181` | — | `tests/scripts/menu-rolagem-propria.test.ts:5`<br>`tests/scripts/menu-rolagem-propria.test.ts:10`<br>`tests/scripts/menu-rolagem-propria.test.ts:11` |
| `N-182` | — | `src/components/Layout.tsx:171`<br>`src/components/Layout.viewportHeight.test.tsx:13`<br>`src/components/Layout.viewportHeight.test.tsx:15` |
| `N-183` | — | `tests/scripts/manifesto-aplicativo.test.ts:5`<br>`tests/scripts/manifesto-aplicativo.test.ts:20` |
| `N-184` | — | `tests/scripts/areas-seguras-e-camadas.test.ts:5`<br>`tests/scripts/areas-seguras-e-camadas.test.ts:16` |
| `N-185` | — | `src/components/ProductGallery.tsx:23`<br>`src/lib/swipeGesture.test.ts:4`<br>`src/lib/swipeGesture.ts:2` |
| `N-186` | — | `tests/scripts/areas-seguras-e-camadas.test.ts:42` |
| `N-187` | — | `src/lib/overlayDismiss.test.ts:43`<br>`src/lib/overlayDismiss.ts:25` |
| `N-188` | — | `tests/scripts/areas-seguras-e-camadas.test.ts:55` |
| `N-189` | — | `tests/scripts/areas-seguras-e-camadas.test.ts:69` |
| `N-190` | — | `e2e/viewports.spec.ts:4`<br>`e2e/viewports.spec.ts:39`<br>`e2e/viewports.spec.ts:53` |
| `N-191` | — | `src/lib/analytics.ts:51`<br>`src/pages/QuotePage.context.test.tsx:295`<br>`src/pages/QuotePage.tsx:614` |
| `N-192` | — | `src/components/Layout.tsx:218`<br>`src/context/QuoteCartContext.tsx:27`<br>`src/context/QuoteCartContext.tsx:40` |
| `N-193` | — | `src/lib/analytics.ts:21` |
| `N-194` | — | `src/lib/analytics.ts:23`<br>`src/lib/analytics.ts:252` |
| `N-195` | — | `src/components/Layout.tsx:261`<br>`src/lib/analytics.ts:10` |
| `N-196` | — | `src/components/CatalogFeedback.tsx:59`<br>`src/lib/analytics.test.ts:145`<br>`src/lib/analytics.ts:18` |
| `N-197` | — | `e2e/helpers/analytics.ts:3`<br>`e2e/journey.spec.ts:120` |
| `N-198` | — | `scripts/validate-analytics-contract.mjs:2` |
| `N-199` | — | `src/lib/experiments.test.ts:9`<br>`src/lib/experiments.ts:1`<br>`src/lib/storageKeys.ts:30` |
| `N-200` | — | `src/lib/analytics.ts:279`<br>`src/lib/analyticsConsent.test.ts:15`<br>`src/lib/analyticsConsent.ts:1` |
