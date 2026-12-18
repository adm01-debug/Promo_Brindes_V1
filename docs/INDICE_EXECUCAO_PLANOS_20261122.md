# Índice de execução dos planos de 22/11/2026

> Gerado por `npm run planos:indice` · **não edite à mão.**
> Gerado por `npm run planos:indice` · 2026-12-18 09:00 UTC · HEAD em `b6cb34dc` · **não edite à mão.**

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

| Etapa | Assunto | Marcador no código (arquivo:linha) |
|---|---|---|
| `E-001` | Adicionar Zod como dependência direta e fixar a política de uso | `api/_lib/schemas/lead.ts:1` |
| `E-002` | Criar o envelope único de erro de API | `api/_lib/apiError.ts:5`<br>`tests/api/contracts/backward-compatibility.contract.test.ts:9`<br>`tests/api/contracts/leadContractHarness.ts:96` |
| `E-003` | Dar campo e código ao erro de validação do fluxo de lead | `api/_lib/contracts.ts:86` |
| `E-004` | Separar 400 (forma) de 422 (regra de campo) | `api/_lib/apiError.ts:7`<br>`api/_lib/apiError.ts:50`<br>`api/_lib/schemas/briefingAsset.ts:21` |
| `E-005` | Acumular todos os erros de campo em uma resposta | `api/_lib/contracts.ts:421` |
| `E-006` | Schema Zod do payload de orçamento | `api/_lib/contracts.ts:455`<br>`api/_lib/schemas/lead.ts:8`<br>`api/_lib/schemas/lead.ts:119` |
| `E-007` | Schema Zod do payload de contato | `api/_lib/contracts.ts:455`<br>`api/_lib/schemas/lead.ts:8`<br>`api/_lib/schemas/lead.ts:140` |
| `E-008` | Schema Zod das referências de seleção compartilhada | `api/_lib/sharedSelections.ts:106`<br>`tests/api/shared-selections.test.ts:78`<br>`tests/api/shared-selections.test.ts:158` |
| `E-009` | Schema Zod do pedido de ativo de briefing | `api/_lib/schemas/briefingAsset.ts:6`<br>`api/approval-token.ts:61`<br>`api/briefing-assets.ts:33` |
| `E-010` | Schema Zod do pedido de proposta do cliente | `api/_lib/schemas/customerProposal.ts:4`<br>`api/customer-proposals.ts:33`<br>`api/customer-proposals.ts:107` |
| `E-011` | Schema Zod do webhook do Resend | `api/_lib/schemas/lead.ts:1`<br>`api/_lib/schemas/resendEvent.ts:4`<br>`api/notification-events-resend.ts:45` |
| `E-012` | Schema Zod do webhook do WhatsApp | `api/_lib/schemas/whatsappEvent.ts:4`<br>`api/_lib/schemas/whatsappEvent.ts:35`<br>`api/notification-events-whatsapp.ts:31` |
| `E-013` | Schema Zod dos parâmetros das rotas de HTML | `api/_lib/schemas/pages.ts:4`<br>`api/product-page.ts:63`<br>`api/site-page.ts:176` |
| `E-014` | Matriz table-driven de validação por endpoint | `tests/api/contracts/validation-matrix.contract.test.ts:12`<br>`tests/api/contracts/validation-matrix.contract.test.ts:280`<br>`tests/api/contracts/validation-matrix.contract.test.ts:399` |
| `E-015` | Casos de campo ausente em todos os blocos obrigatórios | `tests/api/contracts/validation-matrix.contract.test.ts:138` |
| `E-016` | Casos de tipo incorreto por campo | `tests/api/contracts/validation-matrix.contract.test.ts:68`<br>`tests/api/contracts/validation-matrix.contract.test.ts:213`<br>`tests/api/contracts/validation-matrix.contract.test.ts:216` |
| `E-017` | Casos de valor vazio e só espaços | `tests/api/contracts/validation-matrix.contract.test.ts:138` |
| `E-018` | Caso do consentimento recusado (422 `consent_required`) | `tests/api/contracts/validation-matrix.contract.test.ts:145`<br>`tests/api/contracts/validation-matrix.contract.test.ts:150`<br>`tests/api/contracts/validation-matrix.contract.test.ts:157` |
| `E-019` | Caso do item duplicado e do limite de itens | `tests/api/contracts/validation-matrix.contract.test.ts:12`<br>`tests/api/contracts/validation-matrix.contract.test.ts:183` |
| `E-020` | Caso de `pageUrl` hostil que hoje não é exercitado | `tests/api/lead-requests.test.ts:702` |
| `E-021` | Caso de JSON inválido em todos os POST | `tests/api/contracts/invalid-json.contract.test.ts:7`<br>`tests/api/contracts/invalid-json.contract.test.ts:47` |
| `E-022` | Caso de método não permitido com header `Allow` | `tests/api/notification-events-whatsapp.test.ts:38` |
| `E-023` | Caso de `content-type` incompatível (415) | `tests/api/contracts/media-type.contract.test.ts:6`<br>`tests/api/contracts/media-type.contract.test.ts:20` |
| `E-024` | Caso de corpo acima do limite (413) com pré-checagem | `tests/api/contracts/payload-size.contract.test.ts:1`<br>`tests/api/contracts/payload-size.contract.test.ts:60` |
| `E-025` | Caso de assinatura inválida nos dois webhooks | `tests/api/notification-events-resend.test.ts:266`<br>`tests/api/notification-events-resend.test.ts:271`<br>`tests/api/notification-events-resend.test.ts:284` |
| `E-026` | Relógio fixo na verificação de assinatura | `tests/api/contracts/webhook-version.contract.test.ts:41`<br>`tests/api/notification-events-resend.test.ts:7`<br>`tests/api/webhookSignature.test.ts:14` |
| `E-027` | Testes do handler sem cobertura nenhuma (`commercial-alerts`) | `tests/api/commercial-alerts-cron.test.ts:203`<br>`tests/api/commercial-alerts-cron.test.ts:215`<br>`tests/api/commercial-alerts-cron.test.ts:228` |
| `E-028` | Casos faltantes do webhook do Resend | `tests/api/notification-events-resend.test.ts:311`<br>`tests/api/notification-events-resend.test.ts:312`<br>`tests/api/notification-events-resend.test.ts:322` |
| `E-029` | Casos faltantes de `shared-selections` | `api/shared-selections.ts:108`<br>`tests/api/shared-selections.test.ts:376`<br>`tests/api/shared-selections.test.ts:389` |
| `E-030` | Asserções exatas onde hoje se aceita `status >= 400` | `tests/api/briefing-assets.test.ts:293`<br>`tests/api/customer-proposals.test.ts:128` |
| `E-031` | Cobrir os 503 do fluxo de lead | `tests/api/lead-requests.test.ts:871`<br>`tests/api/lead-requests.test.ts:883` |
| `E-032` | Teste golden do shape de resposta de sucesso e de erro | `tests/api/contracts/response-shapes.contract.test.ts:6`<br>`tests/api/contracts/response-shapes.contract.test.ts:52` |
| `E-033` | Consumir `fields` no cliente HTTP do front | `src/lib/http.test.ts:138` |
| `E-034` | Marcar o campo com erro no formulário de orçamento a partir de `fields` | `src/lib/serverFieldErrors.test.ts:4`<br>`src/lib/serverFieldErrors.ts:4`<br>`src/pages/QuotePage.context.test.tsx:701` |
| `E-035` | Marcar o campo com erro no formulário de contato | `src/components/ConversationForm.test.tsx:208`<br>`src/components/ConversationForm.tsx:165`<br>`src/lib/serverFieldErrors.test.ts:4` |
| `E-036` | Definir a política de versão dos contratos | `api/_lib/contractVersion.ts:4` |
| `E-037` | Resolver a versão do contrato por requisição | `api/_lib/contractVersion.ts:4`<br>`tests/api/contracts/validation-matrix.contract.test.ts:255` |
| `E-038` | `v1` continua com um erro por resposta | `api/_lib/apiError.ts:5` |
| `E-039` | `v2` emite `fields` e 422 consistente | `api/_lib/apiError.ts:5`<br>`src/lib/http.ts:15`<br>`src/lib/http.ts:113` |
| `E-040` | Versão no envelope do webhook comercial de saída | `api/_lib/commercialTeamAlerts.ts:413` |
| `E-041` | Versão no envelope dos alertas operacionais | `api/_lib/operationalAlerts.ts:119` |
| `E-042` | Despacho por versão nos webhooks de entrada | `api/_lib/webhookVersion.ts:4`<br>`api/notification-events-resend.ts:77`<br>`api/notification-events-resend.ts:115` |
| `E-040` | Versão no envelope do webhook comercial de saída | `api/_lib/commercialTeamAlerts.ts:391` |
| `E-041` | Versão no envelope dos alertas operacionais | `api/_lib/operationalAlerts.ts:32` |
| `E-042` | Despacho por versão nos webhooks de entrada | `api/_lib/webhookVersion.ts:4`<br>`api/notification-events-resend.ts:80`<br>`api/notification-events-resend.ts:105` |
| `E-043` | Teste de compatibilidade retroativa com fixtures congelados | `tests/api/contracts/backward-compatibility.contract.test.ts:9`<br>`tests/api/contracts/backward-compatibility.contract.test.ts:17`<br>`tests/api/contracts/leadContractHarness.ts:96` |
| `E-044` | Marcar `v1` como em descontinuação sem desligar | `api/_lib/apiError.ts:11`<br>`api/_lib/leadHandler.ts:100`<br>`tests/api/contracts/response-shapes.contract.test.ts:137` |
| `E-045` | Projeto Vitest `node` para `tests/` e resumo de cobertura por endpoint **[regra 8]** | `vite.config.ts:68`<br>`vitest.node.config.ts:4`<br>`vitest.node.config.ts:15` |
| `E-046` | Chave de prototype na URL deixa de virar página 200 | `tests/api/site-page.test.ts:171` |
| `E-047` | Assinatura de arquivo não pode vir do prototype | `api/_lib/fileSignatures.ts:23`<br>`tests/api/serverless-hardening.test.ts:16` |
| `E-048` | Tipo de evento do Resend não pode vir do prototype | `api/notification-events-resend.ts:94`<br>`tests/api/notification-events-resend.test.ts:231` |
| `E-049` | Helpers HTTP compartilhados para os handlers | `api/_lib/httpRequest.ts:1`<br>`api/briefing-assets.ts:97`<br>`api/notification-events-resend.ts:63` |
| `E-050` | Rejeitar corpo grande antes de lê-lo | `tests/api/notification-events-resend.test.ts:217`<br>`tests/api/notification-events-whatsapp.test.ts:345` |
| `E-051` | Orçamento de tempo do cron de notificações estoura o limite da função | `api/notifications.ts:27`<br>`api/notifications.ts:36`<br>`api/notifications.ts:40` |
| `E-052` | Cron de retenção sem folga | `api/retention.ts:19`<br>`tests/api/maxDuration.test.ts:108` |
| `E-053` | Gate de `maxDuration` somando o pior caso dos quatro crons | `tests/api/maxDuration.test.ts:104`<br>`tests/api/maxDuration.test.ts:108`<br>`tests/api/maxDuration.test.ts:113` |
| `E-054` | Erro 500 de seleção compartilhada sem nenhum registro | `api/shared-selections.ts:156` |
| `E-055` | Log de webhook não pode carregar mensagem de erro | `api/notification-events-resend.ts:189`<br>`api/notification-events-whatsapp.ts:125`<br>`tests/api/notification-events-resend.test.ts:247` |
| `E-056` | `Cache-Control: no-store` em toda resposta de API | `api/notification-events-resend.ts:52`<br>`api/notification-events-whatsapp.ts:47`<br>`tests/api/notification-events-whatsapp.test.ts:38` |
| `E-057` | Limitar a concorrência de RPC do webhook do WhatsApp | `api/notification-events-whatsapp.ts:24`<br>`api/notification-events-whatsapp.ts:139`<br>`tests/api/notification-events-whatsapp.test.ts:359` |
| `E-058` | Dado corrompido do banco não é erro do cliente | `api/_lib/sharedSelections.ts:270`<br>`tests/api/serverless-hardening.test.ts:24` |
| `E-059` | Status desconhecido de heartbeat não pode passar por saudável | `api/_lib/cronHeartbeats.ts:83`<br>`tests/api/serverless-hardening.test.ts:32` |
| `E-060` | Chamada "como usuário" não deve levar credencial de serviço | `api/_lib/siteDatabase.ts:31`<br>`api/briefing-assets.ts:57`<br>`api/briefing-assets.ts:180` |
| `E-061` | Preview por URL de branch recebe 403 nos formulários | `api/_lib/siteOrigin.ts:4`<br>`tests/api/site-origin.test.ts:88` |
| `E-062` | Canonical do 404 de produto não reflete a entrada | `api/product-page.ts:85`<br>`tests/api/product-page.test.ts:108` |
| `E-063` | Sitemap passa a usar a origem validada | `api/sitemap.ts:151`<br>`tests/api/sitemap.test.ts:115` |
| `E-064` | Campo "Nome da campanha" descarta o espaço digitado | `src/context/QuoteCartContext.test.ts:66`<br>`src/context/quoteCartReducer.ts:129` |
| `E-065` | Quantidade de kits não aceita apagar nem valor intermediário | `src/pages/KitBuilderPage.test.tsx:108`<br>`src/pages/KitBuilderPage.tsx:203`<br>`src/pages/QuotePage.tsx:567` |
| `E-066` | Sucesso do pedido de ajuste é apagado no mesmo instante | `src/pages/CustomerQuotePage.adjustment.test.tsx:48`<br>`src/pages/CustomerQuotePage.tsx:289` |
| `E-067` | Mensagem técnica da RPC chega crua ao cliente | `src/lib/customerAccount.rpc.test.ts:67`<br>`src/lib/customerAccount.ts:136`<br>`src/lib/customerAccount.ts:157` |
| `E-068` | Validação local do ajuste mostra erro de rede | `src/pages/CustomerQuotePage.adjustment.test.tsx:39`<br>`src/pages/CustomerQuotePage.tsx:268` |
| `E-063` | Sitemap passa a usar a origem validada | `api/sitemap.ts:150`<br>`tests/api/sitemap.test.ts:92` |
| `E-064` | Campo "Nome da campanha" descarta o espaço digitado | `src/context/QuoteCartContext.test.ts:66`<br>`src/context/quoteCartReducer.ts:120` |
| `E-065` | Quantidade de kits não aceita apagar nem valor intermediário | `src/pages/KitBuilderPage.test.tsx:108`<br>`src/pages/KitBuilderPage.tsx:191`<br>`src/pages/QuotePage.tsx:481` |
| `E-066` | Sucesso do pedido de ajuste é apagado no mesmo instante | `src/pages/CustomerQuotePage.adjustment.test.tsx:48`<br>`src/pages/CustomerQuotePage.tsx:288` |
| `E-067` | Mensagem técnica da RPC chega crua ao cliente | `src/lib/customerAccount.rpc.test.ts:67`<br>`src/lib/customerAccount.ts:115`<br>`src/lib/customerAccount.ts:136` |
| `E-068` | Validação local do ajuste mostra erro de rede | `src/pages/CustomerQuotePage.adjustment.test.tsx:39`<br>`src/pages/CustomerQuotePage.tsx:267` |
| `E-069` | "Sair" ignora o erro e deixa a sessão ativa | `src/context/CustomerAuthContext.test.tsx:117`<br>`src/context/CustomerAuthContext.tsx:101` |
| `E-070` | "Preparando link…" pode ficar para sempre | `src/lib/sharedSelection.test.ts:323`<br>`src/lib/sharedSelection.ts:268` |
| `E-071` | Envio falha com erro cru em Safari antigo | `src/lib/browserCompat.test.ts:4`<br>`src/lib/browserCompat.ts:3` |
| `E-072` | Falha de ação no back-office apaga o pedido inteiro | `src/pages/BackofficePage.test.tsx:163`<br>`src/pages/BackofficePage.tsx:434` |
| `E-073` | Rascunho de proposta é zerado a cada recarga do detalhe | `src/pages/BackofficePage.test.tsx:86`<br>`src/pages/BackofficePage.tsx:447` |
| `E-074` | "Link copiado" permanece depois de a seleção mudar | `src/components/QuoteDrawer.tsx:152` |
| `E-075` | Área do cliente mostra "Carregando…" e erro ao mesmo tempo | `src/pages/CustomerAccountPage.test.tsx:55`<br>`src/pages/CustomerAccountPage.test.tsx:66`<br>`src/pages/CustomerAccountPage.tsx:245` |
| `E-076` | Histórico refaz uma RPC de escrita a cada filtro e a cada mudança de sessão | `src/pages/CustomerAccountPage.test.tsx:41`<br>`src/pages/CustomerAccountPage.tsx:53` |
| `E-077` | Validade da proposta usa o fuso do dispositivo | `src/lib/customerAccount.test.ts:63`<br>`src/lib/customerAccount.ts:70` |
| `E-078` | Nova tentativa de categorias não volta ao carregamento | `src/lib/hooks.categories.test.tsx:9`<br>`src/lib/hooks.ts:109`<br>`src/lib/hooks.ts:125` |
| `E-079` | "Apagar rascunho" não apaga o nome da seleção | `src/pages/QuotePage.tsx:606` |
| `E-080` | Data inválida derruba a página do cliente | `src/components/SavedSelections.tsx:12`<br>`src/pages/CustomerAccountPage.tsx:23`<br>`src/pages/CustomerQuotePage.tsx:28` |
| `E-081` | Montar kit usa API de identificador sem alternativa | `src/lib/browserCompat.test.ts:4`<br>`src/lib/browserCompat.ts:4` |
| `E-082` | Seleção compartilhada e orçamento histórico sem imagem de reserva | `src/lib/images.ts:18`<br>`src/pages/CustomerQuotePage.adjustment.test.tsx:95`<br>`src/pages/SharedSelectionPage.test.tsx:65` |
| `E-083` | Confirmação de exclusão de conta é sensível a maiúsculas | `src/lib/customerAccount.delete.test.ts:8`<br>`src/lib/customerAccount.ts:339` |
| `E-084` | Back-office aceita página além do total | `src/pages/BackofficePage.test.tsx:183`<br>`src/pages/BackofficePage.test.tsx:190`<br>`src/pages/BackofficePage.tsx:723` |
| `E-085` | Gravação do rascunho a cada tecla e a cada aviso | `src/pages/QuotePage.context.test.tsx:508`<br>`src/pages/QuotePage.tsx:59`<br>`src/pages/QuotePage.tsx:424` |
| `E-086` | Rascunhos de quantidade não são limpos ao remover item | `src/components/QuoteDrawer.tsx:143`<br>`src/pages/QuotePage.tsx:172` |
| `E-087` | Proposta assinada abre em nova aba em vez de sair da aplicação | `src/pages/CustomerQuotePage.tsx:244` |
| `E-088` | Nova tentativa da seleção compartilhada recarrega a página inteira | `src/pages/SharedSelectionPage.tsx:61` |
| `E-089` | Monte seu kit mostra 12 resultados sem "carregar mais" | `e2e/smoke.spec.ts:2258`<br>`src/pages/KitBuilderPage.e089.test.tsx:16`<br>`src/pages/KitBuilderPage.e089.test.tsx:57` |
| `E-090` | Título da home é lido duas vezes pelo leitor de tela | `e2e/smoke.spec.ts:2360` |
| `E-072` | Falha de ação no back-office apaga o pedido inteiro | `src/pages/BackofficePage.test.tsx:129`<br>`src/pages/BackofficePage.tsx:411` |
| `E-073` | Rascunho de proposta é zerado a cada recarga do detalhe | `src/pages/BackofficePage.test.tsx:86`<br>`src/pages/BackofficePage.tsx:424` |
| `E-074` | "Link copiado" permanece depois de a seleção mudar | `src/components/QuoteDrawer.tsx:148` |
| `E-075` | Área do cliente mostra "Carregando…" e erro ao mesmo tempo | `src/pages/CustomerAccountPage.test.tsx:55`<br>`src/pages/CustomerAccountPage.test.tsx:66`<br>`src/pages/CustomerAccountPage.tsx:242` |
| `E-076` | Histórico refaz uma RPC de escrita a cada filtro e a cada mudança de sessão | `src/pages/CustomerAccountPage.test.tsx:41`<br>`src/pages/CustomerAccountPage.tsx:52` |
| `E-077` | Validade da proposta usa o fuso do dispositivo | `src/lib/customerAccount.test.ts:63`<br>`src/lib/customerAccount.ts:56` |
| `E-079` | "Apagar rascunho" não apaga o nome da seleção | `src/pages/QuotePage.tsx:520` |
| `E-080` | Data inválida derruba a página do cliente | `src/components/SavedSelections.tsx:11`<br>`src/pages/CustomerAccountPage.tsx:22`<br>`src/pages/CustomerQuotePage.tsx:27` |
| `E-082` | Seleção compartilhada e orçamento histórico sem imagem de reserva | `src/lib/images.ts:7` |
| `E-083` | Confirmação de exclusão de conta é sensível a maiúsculas | `src/lib/customerAccount.delete.test.ts:8`<br>`src/lib/customerAccount.ts:316` |
| `E-084` | Back-office aceita página além do total | `src/pages/BackofficePage.test.tsx:149`<br>`src/pages/BackofficePage.test.tsx:156`<br>`src/pages/BackofficePage.tsx:693` |
| `E-085` | Gravação do rascunho a cada tecla e a cada aviso | `src/pages/QuotePage.context.test.tsx:417`<br>`src/pages/QuotePage.tsx:51`<br>`src/pages/QuotePage.tsx:374` |
| `E-086` | Rascunhos de quantidade não são limpos ao remover item | `src/components/QuoteDrawer.tsx:139`<br>`src/pages/QuotePage.tsx:160` |
| `E-087` | Proposta assinada abre em nova aba em vez de sair da aplicação | `src/pages/CustomerQuotePage.tsx:243` |
| `E-088` | Nova tentativa da seleção compartilhada recarrega a página inteira | `src/pages/SharedSelectionPage.tsx:58` |
| `E-089` | Monte seu kit mostra 12 resultados sem "carregar mais" | `e2e/smoke.spec.ts:2231`<br>`src/pages/KitBuilderPage.e089.test.tsx:16`<br>`src/pages/KitBuilderPage.e089.test.tsx:36` |
| `E-090` | Título da home é lido duas vezes pelo leitor de tela | `e2e/smoke.spec.ts:2293` |
| `E-091` | Atributo de nome proibido em 14 elementos sem papel | `e2e/smoke.spec.ts:267` |
| `E-092` | Campo de arquivo oculto continua na ordem de tabulação | `src/components/BriefingAssetUploader.test.tsx:128` |
| `E-093` | Alerta de indisponibilidade recebe foco sem indicador visível | `src/pages/QuotePage.context.test.tsx:684` |
| `E-094` | Passo futuro do briefing com contraste abaixo do mínimo | `e2e/smoke.spec.ts:180`<br>`e2e/smoke.spec.ts:221`<br>`src/pages/QuotePage.context.test.tsx:668` |
| `E-095` | Diferença na tabela de comparação indicada só por cor | `e2e/smoke.spec.ts:1379`<br>`src/components/CatalogComparisonTray.tsx:91` |
| `E-096` | Chips de filtro não dizem que removem o filtro | `e2e/smoke.spec.ts:1383` |
| `E-097` | Avisos montados já com conteúdo não são anunciados | `e2e/smoke.spec.ts:1729`<br>`src/components/Layout.tsx:445`<br>`src/lib/liveRegion.ts:4` |
| `E-098` | Rolagem suave ignora a preferência por menos movimento | `src/lib/useCatalogPageState.ts:476` |
| `E-099` | Botão de comparar desabilitado esconde o motivo | `e2e/smoke.spec.ts:2273`<br>`src/components/CatalogComparisonTray.tsx:59`<br>`src/lib/useCatalogPageState.test.tsx:168` |
| `E-100` | Calendário de datas sem nome completo e com tipo só por cor | `e2e/smoke.spec.ts:2289`<br>`src/components/CatalogComparisonTray.tsx:29`<br>`src/pages/CatalogPage.compare.test.tsx:88` |
| `E-101` | Erro de e-mail no login sem marcação nem foco | `e2e/smoke.spec.ts:1383`<br>`src/pages/CustomerLoginPage.tsx:90` |
| `E-102` | Estados de carregamento não são anunciados | `src/components/CatalogFeedback.tsx:16`<br>`src/components/CatalogFilterPanel.loading.test.tsx:8`<br>`src/components/CatalogFilterPanel.loading.test.tsx:32` |
| `E-103` | Envio de arquivo desabilita o conjunto e derruba o foco | `src/components/BriefingAssetUploader.tsx:141` |
| `E-104` | Rótulos em inglês sem marcação de idioma | `e2e/smoke.spec.ts:2334` |
| `E-105` | Estado da cor é anunciado duas vezes | `e2e/smoke.spec.ts:2345` |
| `E-106` | Bordas de controles abaixo de 3:1 | `tests/ui/estilos-legibilidade.test.ts:53`<br>`tests/ui/estilos-legibilidade.test.ts:56` |
| `E-107` | Estado "ativo" desaparece no modo de alto contraste | `e2e/smoke.spec.ts:2381` |
| `E-108` | Varredura automática não cobre tamanho de alvo nem casos indeterminados | `e2e/smoke.spec.ts:234`<br>`tests/ui/estilos-legibilidade.test.ts:24` |
| `E-109` | Varredura em sobreposições e nas rotas hoje ignoradas | `e2e/smoke.spec.ts:241`<br>`e2e/smoke.spec.ts:1768` |
| `E-110` | Home dispara até oito consultas ao catálogo para usar só a imagem | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:53`<br>`e2e/performance-network.spec.ts:70` |
| `E-111` | Script bloqueante no topo de todas as rotas para agir só na home | `api/_lib/pageShell.ts:156`<br>`e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:25` |
| `E-112` | Fontes dos títulos sem pré-carregamento | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:25`<br>`tests/api/page-shell-preload.test.ts:7` |
| `E-113` | Folha de estilo única de 183 KB entregue em toda rota | `e2e/performance-css.spec.ts:3`<br>`e2e/performance-css.spec.ts:12`<br>`scripts/check-performance-budget.mjs:823` |
| `E-114` | Tabela de categorias buscada três vezes na home | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:53`<br>`src/lib/catalog.requests.test.ts:71` |
| `E-115` | Contagem exata pedida em toda consulta, inclusive nas de um item | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:70`<br>`e2e/performance-network.spec.ts:76` |
| `E-116` | Ficha de produto não pré-carrega a imagem que o servidor já conhece | `api/_lib/pageShell.ts:39`<br>`api/_lib/pageShell.ts:159`<br>`tests/api/page-shell-preload.test.ts:7` |
| `E-117` | Relacionados buscam 24 produtos para mostrar quatro | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:76`<br>`src/pages/ProductPage.tsx:54` |
| `E-118` | Painel de seleção entra no pacote inicial sem ser usado | `scripts/check-performance-budget.mjs:676` |
| `E-119` | Sem conexão antecipada ao host do catálogo | `tests/api/page-shell-preload.test.ts:7`<br>`tests/api/page-shell-preload.test.ts:42` |
| `E-120` | Mesma imagem original servida para quatro tamanhos diferentes | `docs/contexto/regras/manual/recusas-infra-20261201.md:35` |
| `E-121` | Listas longas sem carregamento adiado | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:67` |
| `E-122` | Imagem ampliada sem dimensão declarada no elemento | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:52` |
| `E-123` | Logotipo de 800 por 420 pixels servido em tamanho pequeno | `e2e/performance-document.spec.ts:3`<br>`e2e/performance-document.spec.ts:41`<br>`e2e/smoke.spec.ts:143` |
| `E-124` | Fonte carregada em toda página para uma assinatura do rodapé | `e2e/performance-fonts.spec.ts:3`<br>`tests/ui/gift-lovers-signature.test.tsx:7` |
| `E-125` | 24 cartões re-renderizam a cada tecla digitada na busca | `src/components/ProductCard.tsx:125`<br>`src/pages/CatalogPage.tsx:179`<br>`tests/ui/product-card-memo.test.tsx:24` |
| `E-126` | Voltar ao catálogo refaz a consulta e mostra esqueleto | `e2e/performance-network.spec.ts:3`<br>`e2e/performance-network.spec.ts:93`<br>`src/lib/catalogInfinite.test.tsx:22` |
| `E-127` | Medir o que o usuário sente, não só os bytes **[regra 8]** | `e2e/web-vitals.spec.ts:4` |
| `E-128` | Título e descrição do servidor divergem do que o cliente grava | `api/site-page.ts:55`<br>`api/site-page.ts:292`<br>`shared/pageMeta.ts:5` |
| `E-129` | Sufixo do título de coleção difere entre servidor e cliente | `api/site-page.ts:292` |
| `E-130` | Descrição das páginas de data difere entre servidor e cliente | `tests/ui/seo-route-parity.test.tsx:90` |
| `E-131` | Dado estruturado do produto piora na hidratação | `shared/structuredData.ts:8`<br>`src/lib/productSeo.ts:7`<br>`src/pages/ProductPage.tsx:160` |
| `E-132` | Descrição do produto cortada em tamanhos diferentes | `shared/structuredData.ts:8`<br>`shared/structuredData.ts:16`<br>`src/lib/productSeo.ts:7` |
| `E-133` | Trilha de navegação não é publicada | `api/site-page.ts:40`<br>`shared/structuredData.ts:40`<br>`src/pages/CatalogsPage.tsx:115` |
| `E-134` | Produtos sem data de última modificação | `api/sitemap.ts:40` |
| `E-135` | URL com barra no fim responde 404 enquanto a página aparece | `tests/ui/seo-shell-infra.test.tsx:48` |
| `E-136` | Landings de ideias listadas à mão | `api/sitemap.ts:72`<br>`tests/api/sitemap-idea-landings.test.ts:5`<br>`tests/api/sitemap-idea-landings.test.ts:24` |
| `E-137` | Caminho das funções não é bloqueado para rastreadores | `tests/ui/seo-shell-infra.test.tsx:54` |
| `E-138` | Ano futuro das datas indexável sem estar no sitemap | `api/site-page.ts:332`<br>`src/pages/CommemorativeDatesPage.tsx:303`<br>`tests/api/site-page.test.ts:352` |
| `E-139` | Dado da organização só existe no cliente | `src/pages/HomePage.tsx:127`<br>`tests/ui/seo-shell-infra.test.tsx:75` |
| `E-140` | Metadados de compartilhamento incompletos | `api/_lib/pageShell.ts:144`<br>`shared/socialMeta.ts:4`<br>`src/components/Seo.tsx:58` |
| `E-141` | Página não indexável publica canonical para si mesma | `api/_lib/pageShell.ts:142`<br>`src/components/Seo.tsx:69`<br>`tests/api/product-page.test.ts:108` |
| `E-142` | Shell do servidor não tem texto nenhum no corpo | `api/_lib/pageShell.ts:68`<br>`tests/ui/seo-shell-infra.test.tsx:177` |
| `E-143` | Política explícita para o catálogo com parâmetros | `shared/catalogIndexing.ts:4`<br>`tests/ui/seo-route-parity.test.tsx:196` |
| `E-144` | Menu móvel não rola e esconde os últimos links | `tests/ui/menu-movel-rolagem.test.tsx:14`<br>`tests/ui/menu-movel-rolagem.test.tsx:18` |
| `E-145` | Campos com fonte pequena fazem o iOS dar zoom | `scripts/check-performance-budget.mjs:560` |
| `E-146` | Botão flutuante cobre o aviso de desfazer | `e2e/smoke.spec.ts:1684` |
| `E-147` | Botão flutuante cobre as ações da comparação | `e2e/smoke.spec.ts:1699`<br>`tests/scripts/areas-seguras-e-camadas.test.ts:49` |
| `E-148` | Indicador de etapas do briefing perde os rótulos no celular | `e2e/smoke.spec.ts:196`<br>`e2e/smoke.spec.ts:1590` |
| `E-149` | "Limpar seleção" apaga sem confirmar em uma das telas | `scripts/check-performance-budget.mjs:670` |
| `E-150` | Quantidade abaixo do mínimo é corrigida em silêncio | `scripts/check-performance-budget.mjs:564`<br>`scripts/check-performance-budget.mjs:670`<br>`src/components/QuoteDrawer.test.tsx:216` |
| `E-151` | Cinco nomes para a mesma coisa | `tests/ui/glossario-jornada.test.ts:5`<br>`tests/ui/glossario-jornada.test.ts:36` |
| `E-152` | Lista de canais mostra "Sem preferência" duas vezes | `src/components/ConversationForm.test.tsx:200`<br>`src/components/ConversationForm.test.tsx:203` |
| `E-153` | Controles frequentes abaixo de 44 pixels | `tests/ui/estilos-legibilidade.test.ts:22`<br>`tests/ui/estilos-legibilidade.test.ts:26` |
| `E-154` | Textos de apoio abaixo de 10 pixels | `tests/ui/estilos-legibilidade.test.ts:5`<br>`tests/ui/estilos-legibilidade.test.ts:11` |
| `E-155` | Campos de busca sem o teclado e o tipo adequados | `src/components/SearchAutocomplete.test.tsx:53` |
| `E-156` | Reenvio do acesso existe, mas é invisível e sem intervalo mínimo | `src/pages/CustomerLoginPage.tsx:15`<br>`src/pages/CustomerLoginPage.tsx:61`<br>`src/pages/CustomerLoginPage.tsx:96` |
| `E-157` | Definir senha mistura três causas de erro e manda pedir novo link sem link | `scripts/check-performance-budget.mjs:670`<br>`src/pages/SetPasswordPage.test.tsx:90`<br>`src/pages/SetPasswordPage.test.tsx:96` |
| `E-158` | Canal escolhido sem o dado de contato correspondente | `src/components/ConversationForm.test.tsx:136` |
| `E-159` | Bloco de erro de envio não oferece canal alternativo | `scripts/check-performance-budget.mjs:670`<br>`src/components/ConversationForm.test.tsx:149`<br>`src/pages/QuotePage.context.test.tsx:530` |
| `E-160` | 404 sem busca e com uma única saída | `src/pages/NotFoundPage.test.tsx:11` |
| `E-161` | Nenhum teste cobre estouro horizontal nas rotas de conversão | `e2e/smoke.spec.ts:1556` |
| `E-162` | Dependência circular entre o tratador de lead e o cron de notificações | `api/_lib/apiTypes.ts:3`<br>`api/_lib/leadHandler.ts:17`<br>`tests/api/architecture-boundaries.test.ts:38` |
| `E-163` | Quatro implementações diferentes de chamada ao banco isolado | `api/_lib/siteDatabase.ts:308`<br>`tests/api/architecture-boundaries.test.ts:50` |
| `E-164` | Duas chamadas de RPC fora do contrato tipado | `api/_lib/commercialTeamAlerts.ts:207`<br>`api/_lib/sharedSelections.ts:12`<br>`api/_lib/siteDatabase.ts:308` |
| `E-163` | Quatro implementações diferentes de chamada ao banco isolado | `api/_lib/siteDatabase.ts:303`<br>`tests/api/architecture-boundaries.test.ts:50` |
| `E-164` | Duas chamadas de RPC fora do contrato tipado | `api/_lib/commercialTeamAlerts.ts:201`<br>`api/_lib/sharedSelections.ts:12`<br>`api/_lib/siteDatabase.ts:303` |
| `E-165` | Padrão de identificador redefinido em cinco arquivos com duas formas | `api/_lib/identifiers.ts:2`<br>`tests/api/architecture-boundaries.test.ts:108` |
| `E-166` | Validação de contato duplicada entre front e funções | `api/_lib/schemas/lead.ts:48`<br>`shared/contactRules.ts:1`<br>`src/lib/contactDraft.test.ts:44` |
| `E-167` | Origem pública fixa em oito arquivos, dois ignorando a variável | `api/_lib/publicProductPage.ts:12`<br>`shared/campaignCard.ts:48`<br>`shared/siteOrigin.ts:2` |
| `E-168` | Variáveis de ambiente lidas em dez módulos do front | `src/lib/siteSupabase.test.ts:30`<br>`src/lib/siteSupabaseConfig.ts:42` |
| `E-169` | Chave do catálogo resolvida de três formas diferentes | `api/_lib/catalogValidation.ts:62`<br>`api/_lib/publicProductPage.ts:10`<br>`api/sitemap.ts:157` |
| `E-170` | Versão do aviso de privacidade literal em seis pontos | `shared/privacyNotice.ts:3`<br>`src/lib/privacyNotice.test.ts:6`<br>`tests/api/privacy-notice-version.test.ts:5` |
| `E-171` | Chaves de armazenamento local espalhadas em onze arquivos | `scripts/check-performance-budget.mjs:776`<br>`src/lib/personalDataReset.ts:39`<br>`src/lib/storageKeys.ts:1` |
| `E-172` | Erro de uma página derruba o cabeçalho e a navegação | `src/App.tsx:226`<br>`tests/ui/app-route-boundary.test.tsx:5`<br>`tests/ui/app-route-boundary.test.tsx:19` |
| `E-173` | Gate de qualidade enumera 25 testes à mão e esquece cinco suítes | `scripts/run-node-tests.mjs:2`<br>`tests/run-node-tests.node.mjs:9`<br>`tests/run-node-tests.node.mjs:18` |
| `E-174` | Registro direto no console em 16 pontos das funções | `api/_lib/observability.ts:25`<br>`src/components/AppErrorBoundary.tsx:43`<br>`tests/api/architecture-boundaries.test.ts:134` |
| `E-175` | Camada de funções importa tipos do front | `api/_lib/siteRpcContract.ts:1` |
| `E-176` | Quatro arquivos acima de 500 linhas concentram responsabilidades distintas | `api/_lib/notificationProviders.ts:3`<br>`api/_lib/notificationTypes.ts:2`<br>`src/lib/catalogTransport.test.ts:4` |
| `E-177` | Navegadores de teste baixados do zero em toda execução **[regra 8]** | `.github/workflows/quality.yml:73` |
| `E-178` | Verificação pós-deploy não cobre a rota de produto **[regra 8]** | `scripts/smoke-deployment.mjs:157`<br>`scripts/smoke-deployment.mjs:168` |
| `E-179` | Nenhum inventário dos segredos usados só pelo CI **[regra 8]** | `scripts/validate-env-example.mjs:14`<br>`tests/validate-env-example.node.mjs:142`<br>`tests/validate-env-example.node.mjs:156` |
| `E-180` | Binário de lint de workflow instalado sem conferir integridade **[regra 8]** | `.github/workflows/workflows-lint.yml:35` |
| `E-181` | Um job herda a credencial do Actions no repositório clonado **[regra 8]** | `.github/workflows/release.yml:54` |
| `E-182` | Contrato do artefato de deploy só é verificado depois do merge **[regra 8]** | `tests/api/vercelContract.test.ts:94`<br>`tests/api/vercelContract.test.ts:98` |
| `E-183` | Build do empacotador roda três vezes e a suíte roda duas **[regra 8]** | `.github/workflows/quality.yml:132`<br>`scripts/check-performance-budget.mjs:210` |
| `E-184` | Mensagem do servidor com nome técnico de campo chega ao visitante | `src/lib/http.test.ts:58`<br>`src/lib/http.test.ts:154`<br>`src/lib/http.ts:12` |
| `E-185` | Erro bruto do banco e erro de configuração renderizados como texto da interface | `e2e/smoke.spec.ts:871`<br>`src/lib/catalog.requests.test.ts:100`<br>`src/lib/catalog.test.ts:117` |
| `E-186` | Aviso de privacidade não nomeia controlador, encarregado nem base legal | `src/pages/PrivacyPage.tsx:54`<br>`tests/ui/aviso-privacidade.test.tsx:17`<br>`tests/ui/aviso-privacidade.test.tsx:21` |
| `E-187` | Transferência internacional de dados não é informada | `src/pages/PrivacyPage.test.tsx:64`<br>`src/pages/PrivacyPage.test.tsx:80`<br>`src/pages/PrivacyPage.tsx:90` |
| `E-188` | Recibo de consentimento datado pelo relógio do visitante | `api/_lib/contracts.ts:341`<br>`api/_lib/contracts.ts:477`<br>`api/_lib/schemas/lead.ts:35` |
| `E-189` | Aviso de privacidade distante do ponto de coleta no acesso à conta | `src/pages/CustomerLoginPage.tsx:210`<br>`tests/ui/reenvio-acesso.test.tsx:45`<br>`tests/ui/reenvio-acesso.test.tsx:177` |
| `E-190` | Data em formato técnico no e-mail, agenda no fuso do navegador e arquivo de calendário incompleto | `src/lib/commemorativeDates.test.ts:112`<br>`src/lib/commemorativeDates.test.ts:132`<br>`src/lib/commemorativeDates.ts:319` |
| `N-001` | [alto · S] · Preservar a origem no link de produto | `e2e/smoke.spec.ts:1422`<br>`src/components/BackLink.tsx:9`<br>`src/components/ProductCard.tsx:28` |
| `N-002` | [alto · S] · "Voltar aos resultados" na ficha de produto | `e2e/smoke.spec.ts:1422`<br>`src/components/BackLink.tsx:9`<br>`src/lib/catalogReturn.test.ts:4` |
| `N-003` | [alto · S] · Componente único de retorno | `src/components/BackLink.tsx:15` |
| `N-004` | [alto · S] · Allowlist de rotas de retorno depois do login | `e2e/smoke.spec.ts:1460`<br>`src/lib/customerAccount.test.ts:27`<br>`src/lib/customerAccount.ts:358` |
| `N-004` | [alto · S] · Allowlist de rotas de retorno depois do login | `e2e/smoke.spec.ts:1460`<br>`src/lib/customerAccount.test.ts:27`<br>`src/lib/customerAccount.ts:333` |
| `N-005` | [alto · S] · Propagar o destino de retorno em todos os convites de login | `e2e/smoke.spec.ts:1460` |
| `N-006` | [alto · S] · Memória da última lista vista | `e2e/journey.spec.ts:130`<br>`src/lib/catalogReturn.test.ts:4`<br>`src/lib/catalogReturn.ts:3` |
| `N-007` | [alto · S] · "Voltar ao kit" quando a seleção nasceu no montar kit | `src/lib/quoteOrigin.test.ts:5`<br>`src/lib/quoteOrigin.test.ts:9`<br>`src/lib/quoteOrigin.ts:2` |
| `N-008` | [médio · S] · Preservar os filtros da lista ao abrir e voltar do detalhe do orçamento | `src/pages/CustomerAccountPage.tsx:145`<br>`src/pages/CustomerQuotePage.return.test.tsx:28`<br>`src/pages/CustomerQuotePage.return.test.tsx:39` |
| `N-009` | [médio · S] · Ações de retorno nas telas de "não encontrado" | `src/components/ReturnActions.tsx:14`<br>`src/pages/NotFoundPage.test.tsx:19`<br>`src/pages/NotFoundPage.test.tsx:24` |
| `N-010` | [médio · S] · Vocabulário único de direção | `src/components/BackLink.tsx:17`<br>`src/components/ReturnActions.tsx:17` |
| `N-011` | [médio · S] · Retorno na área do cliente com sessão visível | `src/pages/CustomerQuotePage.return.test.tsx:46` |
| `N-012` | [médio · S] · Mensagem contextual quando o link de acesso expirou | `src/pages/CustomerLoginPage.test.tsx:6`<br>`src/pages/CustomerLoginPage.test.tsx:8`<br>`src/pages/CustomerLoginPage.tsx:45` |
| `N-013` | [médio · S] · Saída explícita para o catálogo na seleção compartilhada | `src/pages/SharedSelectionPage.tsx:222` |
| `N-014` | [médio · M] · Rota própria para a confirmação do orçamento | `api/site-page.ts:100`<br>`scripts/check-performance-budget.mjs:696`<br>`src/App.tsx:262` |
| `N-015` | [médio · S] · Retorno do briefing para a seleção sem perder itens | `e2e/journey.spec.ts:129`<br>`e2e/journey.spec.ts:132`<br>`src/components/QuoteDrawer.tsx:650` |
| `N-016` | [médio · S] · Política explícita de empilhar ou substituir no histórico | `src/lib/useCatalogPageState.test.tsx:195`<br>`src/lib/useCatalogPageState.test.tsx:197`<br>`src/lib/useCatalogPageState.ts:61` |
| `N-017` | [médio · S] · Histórico navegável no back-office | `e2e/backoffice.spec.ts:62`<br>`src/pages/BackofficePage.history.test.tsx:61`<br>`src/pages/BackofficePage.tsx:710` |
| `N-018` | [baixo · S] · Trilha completa na ficha de produto | `src/components/Breadcrumbs.test.tsx:49`<br>`src/pages/ProductPage.tsx:201` |
| `N-019` | [baixo · S] · Persistir a posição de rolagem entre recarregamentos | `src/App.tsx:82`<br>`src/lib/scrollRestoration.test.ts:69`<br>`src/lib/scrollRestoration.test.ts:71` |
| `N-020` | [médio · S] · Testes de retorno no fluxo principal | `e2e/smoke.spec.ts:1422` |
| `N-021` | [médio · S] · Retorno visível no cabeçalho das landings de ideias | `src/pages/IdeaLandingPage.tsx:44` |
| `N-022` | [médio · S] · Retorno no cabeçalho das coleções e das datas | `src/pages/CatalogsPage.tsx:201` |
| `N-023` | [baixo · S] · Retorno no montar kit | `src/pages/KitBuilderPage.tsx:510` |
| `N-024` | [baixo · S] · Rótulo de retorno que nomeia o destino | `src/components/BackLink.tsx:18`<br>`src/components/ReturnActions.tsx:9`<br>`src/components/ReturnActions.tsx:18` |
| `N-025` | [baixo · S] · Área de toque e espaçamento do retorno no celular | `src/components/BackLink.tsx:18` |
| `N-026` | [baixo · S] · Ordem de tabulação do retorno | `src/components/BackLink.tsx:17` |
| `N-027` | [baixo · S] · Evento de uso do retorno | `src/components/BackLink.tsx:20`<br>`src/components/BackLink.tsx:28`<br>`src/components/ReturnActions.tsx:33` |
| `N-028` | [baixo · S] · Documentar a política de retorno | `docs/agentes/regras-dominio.md:92`<br>`src/components/Layout.tsx:153` |
| `N-029` | [alto · M] · Ligar as sobreposições ao histórico | `src/components/Layout.tsx:216`<br>`src/components/ProductGallery.tsx:44`<br>`src/components/QuoteDrawer.tsx:195` |
| `N-030` | [alto · S] · Comitar o que foi digitado antes de qualquer fechamento | `src/components/QuoteDrawer.test.tsx:208`<br>`src/components/QuoteDrawer.tsx:121` |
| `N-031` | [alto · S] · Não abrir o painel a cada produto adicionado | `e2e/feed-to-briefing.mobile.spec.ts:60`<br>`src/components/Layout.addNotice.test.tsx:32`<br>`src/components/Layout.tsx:448` |
| `N-032` | [alto · L] · Um componente único de sobreposição | `src/components/Layout.tsx:250`<br>`src/components/QuoteDrawer.tsx:198`<br>`src/components/SavedSelections.tsx:61` |
| `N-028` | [baixo · S] · Documentar a política de retorno | `docs/agentes/regras-dominio.md:69`<br>`src/components/Layout.tsx:153` |
| `N-029` | [alto · M] · Ligar as sobreposições ao histórico | `src/components/Layout.tsx:216`<br>`src/components/ProductGallery.tsx:44`<br>`src/components/QuoteDrawer.tsx:191` |
| `N-030` | [alto · S] · Comitar o que foi digitado antes de qualquer fechamento | `src/components/QuoteDrawer.test.tsx:203`<br>`src/components/QuoteDrawer.tsx:117` |
| `N-031` | [alto · S] · Não abrir o painel a cada produto adicionado | `e2e/feed-to-briefing.mobile.spec.ts:60`<br>`src/components/Layout.addNotice.test.tsx:32`<br>`src/components/Layout.tsx:433` |
| `N-032` | [alto · L] · Um componente único de sobreposição | `src/components/Layout.tsx:250`<br>`src/components/QuoteDrawer.tsx:194`<br>`src/components/SavedSelections.tsx:60` |
| `N-033` | [médio · S] · Travamento de rolagem com contagem de camadas | `src/lib/scrollLock.test.ts:4`<br>`src/lib/scrollLock.ts:2` |
| `N-034` | [médio · M] · Impedir duas sobreposições modais ao mesmo tempo | `src/components/Layout.scrollLock.test.tsx:16`<br>`src/components/Layout.tsx:110` |
| `N-035` | [médio · S] · Fundo escurecido e fechar ao toque fora no menu de celular | `src/components/Layout.mobileNav.test.tsx:16`<br>`src/components/Layout.tsx:220`<br>`src/components/Layout.tsx:331` |
| `N-036` | [médio · S] · Menu de celular com rolagem interna | `src/components/Layout.tsx:49`<br>`tests/scripts/menu-rolagem-propria.test.ts:5`<br>`tests/ui/menu-movel-rolagem.test.tsx:21` |
| `N-037` | [médio · S] · Aviso de desfazer não pode ficar sob o painel | `e2e/feed-to-briefing.mobile.spec.ts:75`<br>`src/components/Layout.tsx:450` |
| `N-038` | [médio · S] · Escala de camadas em variáveis | `src/styles/README.md:6` |
| `N-039` | [médio · S] · Avisos com pausa e duração mínima | `src/components/Layout.tsx:203`<br>`src/context/QuoteCartContext.tsx:19`<br>`src/context/QuoteCartContext.tsx:54` |
| `N-040` | [médio · S] · Retorno de foco com verificação de existência | `src/lib/overlayDismiss.test.ts:75`<br>`src/lib/overlayDismiss.ts:49` |
| `N-041` | [médio · S] · Tirar a confirmação de limpar do ciclo do painel | `src/components/QuoteDrawer.tsx:76` |
| `N-042` | [baixo · S] · Fechar o fundo no clique completo, não no pressionar | `e2e/smoke.spec.ts:1465`<br>`src/lib/overlayDismiss.test.ts:4`<br>`src/lib/overlayDismiss.ts:2` |
| `N-043` | [médio · M] · Marcar o fundo como inerte enquanto há sobreposição | `e2e/smoke.spec.ts:1509`<br>`e2e/smoke.spec.ts:1516`<br>`e2e/smoke.spec.ts:1527` |
| `N-044` | [baixo · S] · Dois diálogos de seleções salvas compartilham a mesma referência | `src/components/SavedSelections.tsx:38`<br>`src/components/SavedSelections.tsx:57`<br>`src/components/SavedSelections.tsx:62` |
| `N-045` | [baixo · S] · Gatilhos declarando que abrem diálogo | `e2e/smoke.spec.ts:1465` |
| `N-046` | [médio · M] · Alternativa de histórico via URL para o painel de seleção | `e2e/smoke.spec.ts:1497`<br>`src/components/QuoteDrawer.test.tsx:47`<br>`src/components/QuoteDrawer.test.tsx:252` |
| `N-047` | [médio · S] · Guarda de saída com dados não salvos | `e2e/journey.spec.ts:145`<br>`scripts/check-performance-budget.mjs:912`<br>`src/components/ConversationForm.tsx:49` |
| `N-048` | [médio · S] · Rascunho do formulário de contato | `src/components/ConversationForm.tsx:45`<br>`src/lib/contactDraft.ts:8` |
| `N-049` | [médio · S] · Instrumentar abertura e fechamento de sobreposição | `src/lib/analytics.ts:13` |
| `N-050` | [médio · S] · Testes de sobreposição: retorno, foco e empilhamento | `e2e/smoke.spec.ts:1494`<br>`e2e/smoke.spec.ts:1509`<br>`src/components/Layout.tsx:49` |
| `N-051` | [alto · S] · Componente de trilha reutilizável | `src/components/Breadcrumbs.test.tsx:7`<br>`src/components/Breadcrumbs.test.tsx:11`<br>`src/components/Breadcrumbs.tsx:5` |
| `N-052` | [alto · S] · Menu ativo por seção, não por igualdade de rota | `src/components/Layout.tsx:69`<br>`tests/ui/menu-ativo-secao.test.tsx:8`<br>`tests/ui/menu-ativo-secao.test.tsx:12` |
| `N-053` | [alto · S] · Trilha publicada também como dado estruturado | `src/components/Breadcrumbs.tsx:31` |
| `N-054` | [alto · S] · Fonte única de título e descrição por rota | `shared/pageMeta.ts:5` |
| `N-055` | [alto · S] · Anunciar a mudança de página para leitor de tela | `src/components/RouteAnnouncer.test.tsx:1`<br>`src/components/RouteAnnouncer.test.tsx:49`<br>`src/components/RouteAnnouncer.test.tsx:66` |
| `N-056` | [alto · M] · Contexto de origem no catálogo | `e2e/smoke.spec.ts:632`<br>`e2e/smoke.spec.ts:681`<br>`src/lib/ideaLandings.test.ts:28` |
| `N-057` | [alto · M] · Nome da data comemorativa visível no catálogo | `src/lib/useCatalogPageState.test.tsx:1`<br>`src/lib/useCatalogPageState.test.tsx:23`<br>`src/lib/useCatalogPageState.ts:493` |
| `N-058` | [médio · S] · Vocabulário único de navegação | `e2e/journey.spec.ts:86`<br>`src/lib/navigation.ts:2`<br>`src/lib/navigation.ts:101` |
| `N-059` | [médio · S] · Desambiguar "minha seleção" | `src/lib/navigation.ts:103`<br>`tests/ui/vocabulario-navegacao.test.ts:10`<br>`tests/ui/vocabulario-navegacao.test.ts:14` |
| `N-060` | [médio · S] · Indicador visível do item ativo no menu de celular | `src/components/Layout.tsx:357` |
| `N-061` | [médio · S] · Trilha nas páginas de segundo nível | `tests/ui/trilha-segundo-nivel.test.ts:5`<br>`tests/ui/trilha-segundo-nivel.test.ts:17` |
| `N-062` | [médio · S] · Primeiro título único e coerente com o menu | `tests/ui/vocabulario-navegacao.test.ts:44` |
| `N-063` | [médio · S] · Home espelhando a hierarquia do menu | `e2e/smoke.spec.ts:646`<br>`src/pages/HomePage.tsx:324` |
| `N-064` | [médio · S] · Botão de voltar ao topo e foco nos resultados ao paginar | `e2e/catalog-continuo.spec.ts:124`<br>`e2e/smoke.spec.ts:2401`<br>`e2e/smoke.spec.ts:2417` |
| `N-065` | [médio · M] · Índice de ideias e entrada no menu | `api/site-page.ts:152`<br>`api/sitemap.ts:58`<br>`e2e/smoke.spec.ts:690` |
| `N-066` | [médio · S] · Atalhos de pular para filtros e resultados | `e2e/skip-links.spec.ts:3`<br>`src/pages/CatalogPage.tsx:236`<br>`tests/ui/atalho-de-resultados.test.ts:8` |
| `N-067` | [médio · S] · 404 com busca e caminhos populares | `e2e/account-journeys.spec.ts:199`<br>`src/pages/NotFoundPage.test.tsx:17`<br>`src/pages/NotFoundPage.tsx:30` |
| `N-068` | [baixo · M] · Página de mapa do site | `api/site-page.ts:96`<br>`api/sitemap.ts:70`<br>`e2e/smoke.spec.ts:710` |
| `N-069` | [baixo · S] · Trilha e sessão na área do cliente | `src/pages/CustomerQuotePage.return.test.tsx:55` |
| `N-070` | [médio · S] · Rótulos de seção coerentes nos painéis | `e2e/filter-labels.spec.ts:3` |
| `N-071` | [baixo · S] · Rótulo do destino nos chips da home | `e2e/home-labels.spec.ts:3`<br>`src/pages/HomePage.tsx:197` |
| `N-072` | [baixo · S] · Rótulo ambíguo de abertura da seleção na home | `e2e/home-labels.spec.ts:21` |
| `N-073` | [médio · S] · Eventos de orientação | `src/components/Breadcrumbs.tsx:5`<br>`src/components/InternalBreadcrumbs.test.tsx:32`<br>`src/components/InternalBreadcrumbs.tsx:5` |
| `N-074` | [médio · M] · Testes de orientação | `e2e/navigation.spec.ts:3`<br>`e2e/navigation.spec.ts:13`<br>`e2e/navigation.spec.ts:34` |
| `N-075` | [alto · S] · Barra de progresso de rota no topo | `src/App.tsx:30`<br>`src/App.tsx:229`<br>`src/components/RouteProgress.test.tsx:12` |
| `N-076` | [alto · M] · Conteúdo inicial no documento em vez de tela branca | `src/main.tsx:9`<br>`tests/scripts/app-shell-sem-tela-branca.test.ts:5`<br>`tests/scripts/app-shell-sem-tela-branca.test.ts:9` |
| `N-077` | [alto · M] · Esqueleto por rota, com a silhueta da página de destino | `src/App.tsx:154`<br>`src/App.tsx:231`<br>`src/components/RouteSkeleton.test.tsx:6` |
| `N-078` | [alto · M] · Manter a tela atual durante a troca de rota | `src/App.tsx:158`<br>`src/components/RouteTransition.test.tsx:6`<br>`src/components/RouteTransition.tsx:5` |
| `N-079` | [alto · S] · Indicador de carregamento que sobrevive à preferência de menos movimento | `tests/scripts/reduced-motion-feedback.test.ts:6`<br>`tests/scripts/reduced-motion-feedback.test.ts:9`<br>`tests/scripts/reduced-motion-feedback.test.ts:11` |
| `N-080` | [alto · S] · Estado pressionado em toda a camada de ação | `tests/scripts/reduced-motion-feedback.test.ts:5`<br>`tests/scripts/reduced-motion-feedback.test.ts:25`<br>`tests/scripts/reduced-motion-feedback.test.ts:29` |
| `N-081` | [alto · S] · Indicador de envio no botão do briefing | `tests/scripts/reduced-motion-feedback.test.ts:37` |
| `N-082` | [alto · S] · Mesmo indicador no formulário de contato | `src/components/ConversationForm.test.tsx:42`<br>`tests/scripts/reduced-motion-feedback.test.ts:37` |
| `N-083` | [alto · M] · Pré-carregar a rota pela intenção | `src/components/PrefetchLink.test.tsx:10`<br>`src/components/PrefetchLink.test.tsx:11`<br>`src/components/PrefetchLink.tsx:5` |
| `N-084` | [alto · S] · Erro de rota dentro do layout | `src/components/AppErrorBoundary.test.tsx:26`<br>`src/components/AppErrorBoundary.tsx:50`<br>`src/components/AppErrorBoundary.tsx:79` |
| `N-085` | [alto · S] · Esqueleto do produto alinhado ao layout real | `src/components/CatalogFeedback.tsx:15`<br>`src/pages/ProductPage.tsx:185` |
| `N-086` | [médio · S] · Esqueleto da ficha anunciado para leitor de tela | `src/pages/ProductPage.tsx:185` |
| `N-087` | [médio · S] · Contrato único de acessibilidade dos esqueletos | `src/components/CatalogFeedback.tsx:15`<br>`src/components/LoadingSurface.tsx:3` |
| `N-088` | [médio · S] · Região de espera com texto real | `src/App.tsx:133`<br>`src/App.tsx:136`<br>`src/components/RouteFallback.test.tsx:1` |
| `N-089` | [médio · M] · Transições de elemento entre lista e ficha | `src/components/ProductCard.tsx:62`<br>`src/components/ProductGallery.tsx:87` |
| `N-090` | [médio · S] · Paginar e filtrar sem apagar a grade | `src/pages/CatalogPage.tsx:300`<br>`tests/scripts/catalogo-refino-sem-esqueleto.test.ts:5`<br>`tests/scripts/catalogo-refino-sem-esqueleto.test.ts:8` |
| `N-091` | [médio · S] · Comportamento de rolagem respeitando a preferência de movimento | `src/lib/scrollBehavior.test.ts:8`<br>`src/lib/scrollBehavior.ts:1`<br>`src/lib/useCatalogPageState.ts:476` |
| `N-092` | [médio · S] · Mensagem escalonada para espera longa | `src/lib/useSlowLoadingNotice.test.tsx:5`<br>`src/lib/useSlowLoadingNotice.ts:3`<br>`src/pages/CatalogPage.tsx:143` |
| `N-093` | [médio · S] · Nova tentativa com estado próprio | `src/components/CatalogFeedback.test.tsx:8`<br>`src/components/CatalogFeedback.tsx:67` |
| `N-094` | [baixo · S] · Declarar as dimensões da imagem ampliada | `src/components/ProductGallery.tsx:107`<br>`tests/scripts/galeria-dimensoes.test.ts:5`<br>`tests/scripts/galeria-dimensoes.test.ts:8` |
| `N-095` | [médio · S] · Foco no título ao chegar à confirmação | `src/lib/useInitialSuccessScroll.test.tsx:54`<br>`src/lib/useInitialSuccessScroll.test.tsx:70`<br>`src/lib/useInitialSuccessScroll.ts:4` |
| `N-096` | [médio · S] · Instrumentar falha de carregamento | `src/components/AppErrorBoundary.tsx:6`<br>`src/components/AppErrorBoundary.tsx:37`<br>`src/components/CatalogFeedback.tsx:51` |
| `N-097` | [baixo · S] · Transição de entrada do painel respeitando a preferência | `tests/scripts/sobreposicao-transicao.test.ts:5`<br>`tests/scripts/sobreposicao-transicao.test.ts:8` |
| `N-098` | [baixo · S] · Transição de hover e foco somente onde há ponteiro | `tests/scripts/reduced-motion-feedback.test.ts:54`<br>`tests/scripts/reduced-motion-feedback.test.ts:55`<br>`tests/scripts/reduced-motion-feedback.test.ts:57` |
| `N-099` | [médio · S] · Testes de feedback de navegação | `e2e/smoke.spec.ts:2432`<br>`e2e/smoke.spec.ts:2435`<br>`e2e/smoke.spec.ts:2454` |
| `N-100` | [médio · S] · Orçamento de deslocamento de layout nas rotas principais | `e2e/web-vitals.spec.ts:4` |
| `N-101` | [alto · S] · Botões do back-office sem estilo nenhum | `tests/ui/botoes-backoffice.test.ts:9`<br>`tests/ui/botoes-backoffice.test.ts:12` |
| `N-102` | [alto · M] · Reduzir as variantes de botão a quatro papéis declarados | `tests/ui/css-sem-alvo.test.ts:39`<br>`tests/ui/css-sem-alvo.test.ts:75`<br>`tests/ui/tokens-e-botoes-unicos.test.ts:40` |
| `N-103` | [alto · M] · Eliminar a camada de design duplicada | `tests/ui/tokens-e-botoes-unicos.test.ts:16`<br>`tests/ui/tokens-e-botoes-unicos.test.ts:19` |
| `N-104` | [alto · S] · Indicador de seção atual no menu de celular | `src/components/Layout.tsx:358`<br>`tests/ui/menu-celular-ativo.test.ts:9`<br>`tests/ui/menu-celular-ativo.test.ts:12` |
| `N-105` | [alto · S] · Glossário de rótulos em um só arquivo | `src/lib/navigation.ts:101` |
| `N-106` | [alto · S] · Navegação principal enxugada | `src/components/Layout.tsx:409`<br>`tests/ui/vocabulario-navegacao.test.ts:70`<br>`tests/ui/vocabulario-navegacao.test.ts:89` |
| `N-107` | [médio · S] · Acesso permanente à seleção no celular | `src/components/Layout.tsx:318`<br>`tests/ui/selecao-visivel.test.ts:9`<br>`tests/ui/selecao-visivel.test.ts:13` |
| `N-108` | [médio · S] · Estado ativo e foco próprios nos botões | `tests/scripts/reduced-motion-feedback.test.ts:5` |
| `N-109` | [médio · S] · Estados do botão de texto | `tests/ui/estados-botao.test.ts:8`<br>`tests/ui/estados-botao.test.ts:12` |
| `N-110` | [médio · S] · Cursor coerente com o motivo do bloqueio | `tests/ui/estados-botao.test.ts:10`<br>`tests/ui/estados-botao.test.ts:19` |
| `N-111` | [médio · S] · Alvo de "adicionar" do cartão de produto | `tests/ui/alvos-e-rodape.test.ts:9`<br>`tests/ui/alvos-e-rodape.test.ts:12` |
| `N-112` | [médio · S] · Navegação secundária do rodapé com alvo e estado | `tests/ui/alvos-e-rodape.test.ts:10`<br>`tests/ui/alvos-e-rodape.test.ts:20` |
| `N-113` | [médio · S] · Contato acessível no celular | `src/components/Layout.tsx:368`<br>`tests/ui/contato-no-celular.test.ts:9`<br>`tests/ui/contato-no-celular.test.ts:12` |
| `N-114` | [médio · S] · Botão de fechar único para as sobreposições | `src/components/OverlayCloseButton.tsx:5`<br>`tests/ui/fechar-unico.test.ts:9`<br>`tests/ui/fechar-unico.test.ts:12` |
| `N-115` | [médio · M] · Um só padrão de chip de filtro | `tests/ui/chip-de-filtro-unico.test.ts:11`<br>`tests/ui/chip-de-filtro-unico.test.ts:14` |
| `N-116` | [baixo · S] · Âncoras de rolagem diferentes de troca de rota | `src/pages/CatalogsPage.tsx:209`<br>`tests/ui/ancoras-de-rolagem.test.ts:17`<br>`tests/ui/ancoras-de-rolagem.test.ts:18` |
| `N-117` | [baixo · S] · Variante de link declarada de fato | `tests/ui/foco-e-variantes-de-link.test.ts:29`<br>`tests/ui/foco-e-variantes-de-link.test.ts:30` |
| `N-118` | [médio · S] · Documentar o sistema de navegação no próprio repositório | `tests/ui/documentacao-de-navegacao.test.ts:9`<br>`tests/ui/documentacao-de-navegacao.test.ts:10` |
| `N-119` | [alto · S] · Devolver o indicador de foco aos campos de busca | `tests/ui/foco-e-variantes-de-link.test.ts:13`<br>`tests/ui/foco-e-variantes-de-link.test.ts:14` |
| `N-120` | [alto · S] · Token único de anel de foco | `tests/ui/anel-de-foco-unico.test.ts:7`<br>`tests/ui/anel-de-foco-unico.test.ts:8` |
| `N-121` | [alto · M] · Sugestões de busca no padrão correto | `e2e/smoke.spec.ts:892`<br>`src/components/SearchAutocomplete.test.tsx:70`<br>`tests/ui/busca-sugestoes-padrao.test.ts:8` |
| `N-122` | [alto · S] · Anunciar quantas sugestões apareceram | `e2e/smoke.spec.ts:892`<br>`src/components/SearchAutocomplete.test.tsx:81`<br>`src/components/SearchAutocomplete.test.tsx:97` |
| `N-123` | [alto · M] · Neutralizar o fundo das sobreposições | `tests/ui/roles-e-nomes-de-navegacao.test.ts:27`<br>`tests/ui/roles-e-nomes-de-navegacao.test.ts:28` |
| `N-124` | [alto · S] · Rolagem interna no painel do menu de celular | `tests/scripts/menu-rolagem-propria.test.ts:5`<br>`tests/ui/menu-celular-modal.test.ts:29`<br>`tests/ui/menu-celular-modal.test.ts:30` |
| `N-125` | [médio · S] · Menu de celular: escolher entre revelação e modal | `src/components/Layout.tsx:53`<br>`src/components/Layout.tsx:334`<br>`tests/ui/menu-celular-modal.test.ts:9` |
| `N-126` | [médio · S] · Papel nos contêineres que hoje têm nome ignorado | `e2e/filter-labels.spec.ts:8`<br>`src/pages/CatalogPage.tsx:242`<br>`tests/ui/roles-e-nomes-de-navegacao.test.ts:10` |
| `N-127` | [médio · S] · Anunciar a nova página na troca de rota | `src/components/RouteAnnouncer.tsx:6` |
| `N-128` | [médio · M] · Altura do cabeçalho medida de verdade | `src/components/Layout.tsx:153`<br>`src/components/Layout.tsx:233`<br>`tests/ui/altura-do-cabecalho.test.ts:8` |
| `N-129` | [médio · S] · Aviso de desfazer com tempo suficiente e foco gerenciado | `src/components/Layout.tsx:203`<br>`src/context/QuoteCartContext.tsx:79`<br>`src/context/QuoteCartNotices.test.tsx:54` |
| `N-130` | [médio · S] · Segundo atalho para os resultados do catálogo | `tests/ui/atalho-de-resultados.test.ts:8`<br>`tests/ui/atalho-de-resultados.test.ts:9` |
| `N-131` | [médio · M] · Marcação de página atual além do menu principal | `src/lib/navigation.ts:110`<br>`src/lib/navigation.ts:120`<br>`tests/ui/alvos-e-rodape.test.ts:26` |
| `N-132` | [médio · S] · Alvo de toque dos atalhos de atendimento | `tests/ui/pagina-atual-e-aviso.test.ts:32`<br>`tests/ui/pagina-atual-e-aviso.test.ts:33` |
| `N-133` | [médio · S] · Trilha como lista ordenada | `src/components/Breadcrumbs.tsx:32` |
| `N-134` | [baixo · L] · Pontos de quebra e alturas em unidades relativas | `tests/ui/pontos-de-quebra-relativos.test.ts:8`<br>`tests/ui/pontos-de-quebra-relativos.test.ts:9` |
| `N-135` | [baixo · S] · Miniaturas da galeria navegáveis por teclado | `src/components/ProductGallery.tsx:98`<br>`tests/ui/galeria-e-trilha.test.tsx:5` |
| `N-136` | [baixo · S] · Setas de navegação também na galeria em linha | `src/components/ProductGallery.tsx:26`<br>`tests/ui/galeria-e-trilha.test.tsx:5` |
| `N-137` | [médio · M] · Testes de acessibilidade da navegação | `e2e/smoke.spec.ts:317` |
| `N-138` | [médio · M] · Foco programático nos estados vazio e de erro | `src/components/CatalogFeedback.tsx:98`<br>`src/pages/CatalogPage.tsx:159`<br>`src/pages/CatalogPage.tsx:172` |
| `N-139` | [alto · S] · Aviso de rascunho recuperado, com data e saída | `src/lib/quoteDraft.test.ts:69`<br>`src/lib/quoteDraft.ts:29`<br>`src/pages/QuotePage.tsx:631` |
| `N-140` | [alto · S] · Progresso textual e etapa atual marcada | `src/pages/QuotePage.tsx:903`<br>`tests/ui/aviso-de-rascunho.test.ts:31`<br>`tests/ui/aviso-de-rascunho.test.ts:32` |
| `N-141` | [alto · M] · Protocolo com endereço próprio, sobrevivente a recarregar | `src/lib/quoteReceipt.ts:3` |
| `N-142` | [alto · M] · Rascunho da composição do kit | `src/lib/kitDraft.test.ts:25`<br>`src/lib/kitDraft.ts:9`<br>`src/pages/KitBuilderPage.test.tsx:63` |
| `N-143` | [alto · S] · Desfazer ao apagar o rascunho | `src/components/ConversationForm.test.tsx:124`<br>`src/components/ConversationForm.tsx:80`<br>`src/pages/QuotePage.context.test.tsx:834` |
| `N-144` | [alto · M] · Tornar o reenvio do acesso visível, com contagem e foco | `src/pages/CustomerLoginPage.tsx:19` |
| `N-145` | [alto · M] · Diagnóstico correto do link expirado ✔ feito em 2026-11-29 | `src/pages/AuthConfirmPage.tsx:8` |
| `N-146` | [médio · M] · Aviso ao trocar a estrutura do kit | `src/pages/KitBuilderPage.test.tsx:49`<br>`src/pages/KitBuilderPage.tsx:36`<br>`src/pages/KitBuilderPage.tsx:66` |
| `N-147` | [médio · M] · Validação por campo no momento de sair do campo | `src/pages/QuotePage.tsx:143`<br>`src/pages/QuotePage.tsx:497` |
| `N-148` | [médio · S] · Erro por campo e medidor de força ao definir senha | `src/pages/SetPasswordPage.test.tsx:28`<br>`src/pages/SetPasswordPage.tsx:10` |
| `N-149` | [médio · S] · Recibo visível da senha alterada | `src/pages/SetPasswordPage.tsx:84` |
| `N-150` | [médio · S] · Rascunho do formulário de contato ✔ feito em 2026-11-29 | `src/lib/contactDraft.ts:8` |
| `N-151` | [médio · M] · Bloquear o envio durante o anexo e mostrar progresso por arquivo ✔ feito em 2026-11-29 | `src/components/BriefingAssetUploader.tsx:41` |
| `N-152` | [médio · S] · Anexos no rascunho do briefing | `src/lib/briefingAssets.prune.test.ts:8`<br>`src/lib/briefingAssets.ts:92`<br>`src/lib/quoteDraft.test.ts:75` |
| `N-153` | [médio · S] · Nomear o que veio do orçamento repetido | `src/lib/quoteRepeat.test.ts:48`<br>`src/lib/quoteRepeat.ts:83`<br>`src/lib/quoteRepeat.ts:95` |
| `N-154` | [médio · S] · Desfazer ao recomeçar o questionário de campanha | `src/components/CampaignFinder.test.tsx:59`<br>`src/components/CampaignFinder.tsx:36` |
| `N-155` | [médio · S] · Desfazer ao remover componente do kit | `src/pages/KitBuilderPage.test.tsx:182`<br>`src/pages/KitBuilderPage.test.tsx:183`<br>`src/pages/KitBuilderPage.tsx:219` |
| `N-156` | [médio · S] · Etapas reais no montar kit | `src/pages/KitBuilderPage.test.tsx:165`<br>`src/pages/KitBuilderPage.test.tsx:166`<br>`src/pages/KitBuilderPage.tsx:256` |
| `N-157` | [médio · S] · Separar as três causas do erro de saída do kit | `src/lib/quoteItems.ts:267`<br>`src/pages/KitBuilderPage.test.tsx:196`<br>`src/pages/KitBuilderPage.test.tsx:198` |
| `N-158` | [baixo · S] · Gravação do rascunho com atraso curto | `src/pages/QuotePage.tsx:59`<br>`src/pages/QuotePage.tsx:424` |
| `N-159` | [baixo · S] · Explicar a diferença entre seleção e rascunho na retenção | `src/pages/QuotePage.context.test.tsx:143` |
| `N-160` | [médio · S] · Eventos de funil dentro dos fluxos de várias etapas | `src/lib/quoteDraft.test.ts:16`<br>`src/lib/quoteDraft.test.ts:31`<br>`src/lib/quoteDraft.test.ts:64` |
| `N-161` | [alto · S] · Histórico granular: substituir ao refinar, empilhar ao buscar | `src/lib/useCatalogPageState.ts:59` |
| `N-162` | [alto · S] · Resultados anteriores em estado desatualizado, não esqueleto | `src/lib/useCatalogPageState.analytics.test.tsx:1`<br>`src/lib/useCatalogPageState.analytics.test.tsx:56`<br>`src/lib/useCatalogPageState.ts:442` |
| `N-163` | [alto · S] · Compartilhar a busca filtrada | `src/pages/CatalogPage.tsx:60` |
| `N-164` | [alto · M] · Chips como fonte única dos filtros ativos | `src/lib/useCatalogPageState.test.tsx:38`<br>`src/lib/useCatalogPageState.ts:43`<br>`src/lib/useCatalogPageState.ts:273` |
| `N-165` | [médio · S] · "Limpar tudo" não deve apagar a ordenação | `src/lib/useCatalogPageState.test.tsx:54`<br>`src/lib/useCatalogPageState.ts:492` |
| `N-166` | [médio · M] · Comparação na URL e sincronizada entre abas | `e2e/duel.mobile.spec.ts:5`<br>`src/lib/catalogComparison.test.ts:23`<br>`src/lib/catalogComparison.ts:32` |
| `N-167` | [médio · S] · Foco preservado ao remover um chip de filtro | `src/pages/CatalogPage.tsx:280` |
| `N-168` | [médio · M] · Painel de filtros de celular no histórico | `src/lib/useCatalogPageState.test.tsx:64`<br>`src/lib/useCatalogPageState.ts:454` |
| `N-169` | [médio · M] · Estado vazio que remove um filtro por vez | `src/components/CatalogFeedback.test.tsx:26`<br>`src/components/CatalogFeedback.tsx:105` |
| `N-170` | [médio · M] · Buscas recentes no campo de busca | `src/components/SearchAutocomplete.recent.test.tsx:29`<br>`src/components/SearchAutocomplete.tsx:44`<br>`src/lib/recentSearches.ts:3` |
| `N-171` | [médio · S] · Primeira sugestão sempre "buscar o termo digitado" | `e2e/smoke.spec.ts:884`<br>`src/components/SearchAutocomplete.test.tsx:98`<br>`src/components/SearchAutocomplete.test.tsx:106` |
| `N-172` | [médio · S] · Anunciar a contagem de filtros junto ao total de resultados | `src/lib/useCatalogPageState.test.tsx:75`<br>`src/lib/useCatalogPageState.ts:90`<br>`src/pages/CatalogPage.tsx:125` |
| `N-173` | [médio · M] · Paginar com âncora nos resultados | `src/pages/CatalogPage.tsx:153` |
| `N-174` | [médio · M] · Sinais do briefing como chips removíveis | `src/lib/campaignPresets.ts:202`<br>`src/lib/useCatalogPageState.test.tsx:84`<br>`src/lib/useCatalogPageState.ts:190` |
| `N-175` | [baixo · S] · Vocabulário único de parâmetro de categoria | `src/lib/useCatalogPageState.test.tsx:98`<br>`src/lib/useCatalogPageState.ts:433` |
| `N-176` | [baixo · S] · Rascunho do termo de busca por sessão | `src/lib/searchDraft.test.ts:9`<br>`src/lib/searchDraft.ts:3`<br>`src/lib/useCatalogPageState.test.tsx:105` |
| `N-177` | [médio · M] · Canonical e indexação do catálogo por lista de parâmetros | `api/site-page.ts:76`<br>`api/site-page.ts:301`<br>`shared/catalogIndexing.test.ts:4` |
| `N-178` | [médio · S] · Evento por filtro aplicado | `src/lib/analytics.ts:31`<br>`src/lib/useCatalogPageState.test.tsx:115`<br>`src/lib/useCatalogPageState.ts:291` |
| `N-179` | [alto · M] · Feedback de toque em toda a camada de ação | `tests/scripts/reduced-motion-feedback.test.ts:27` |
| `N-180` | [alto · S] · Campos que fazem o iOS dar zoom ao focar | `tests/scripts/campo-sem-zoom.test.ts:5`<br>`tests/scripts/campo-sem-zoom.test.ts:9`<br>`tests/scripts/campo-sem-zoom.test.ts:10` |
| `N-181` | [alto · S] · Menu de celular com rolagem própria | `tests/scripts/menu-rolagem-propria.test.ts:5`<br>`tests/scripts/menu-rolagem-propria.test.ts:10`<br>`tests/scripts/menu-rolagem-propria.test.ts:11` |
| `N-182` | [alto · M] · Teclado virtual cobre a ação principal do painel | `src/components/Layout.tsx:174`<br>`src/components/Layout.viewportHeight.test.tsx:16`<br>`src/components/Layout.viewportHeight.test.tsx:18` |
| `N-183` | [alto · M] · Manifesto de aplicativo, ícone de toque e cor de tema | `tests/scripts/manifesto-aplicativo.test.ts:5`<br>`tests/scripts/manifesto-aplicativo.test.ts:20` |
| `N-184` | [médio · S] · Área segura em todos os elementos fixos | `tests/scripts/areas-seguras-e-camadas.test.ts:5`<br>`tests/scripts/areas-seguras-e-camadas.test.ts:16` |
| `N-185` | [médio · M] · Deslizar entre as fotos do produto | `src/components/ProductGallery.tsx:23`<br>`src/lib/swipeGesture.test.ts:4`<br>`src/lib/swipeGesture.ts:2` |
| `N-186` | [médio · M] · Bandeja de comparação e botão flutuante deixam de brigar | `tests/scripts/areas-seguras-e-camadas.test.ts:42` |
| `N-187` | [médio · S] · Fechar sobreposição tocando fora, de forma confiável no iOS | `src/lib/overlayDismiss.test.ts:43`<br>`src/lib/overlayDismiss.ts:25` |
| `N-188` | [médio · M] · Rolagem aninhada no painel de filtros | `tests/scripts/areas-seguras-e-camadas.test.ts:55` |
| `N-189` | [médio · M] · Modo horizontal e faixa de tablet | `tests/scripts/areas-seguras-e-camadas.test.ts:69` |
| `N-190` | [médio · M] · Testes em tablet, modo horizontal e largura estreita | `e2e/helpers/overflow.ts:3`<br>`e2e/viewports.spec.ts:5`<br>`e2e/viewports.spec.ts:23` |
| `N-191` | [alto · S] · Caminho de reserva por e-mail invisível no funil | `src/lib/analytics.ts:91`<br>`src/pages/QuotePage.context.test.tsx:295`<br>`src/pages/QuotePage.tsx:802` |
| `N-192` | [alto · M] · Abrir a seleção passa a ser um evento | `src/components/Layout.tsx:221`<br>`src/context/QuoteCartContext.tsx:27`<br>`src/context/QuoteCartContext.tsx:40` |
| `N-193` | [alto · S] · Abandono de etapa visível | `src/lib/analytics.ts:22` |
| `N-194` | [alto · S] · Retomada e descarte de rascunho medidos | `src/lib/analytics.ts:24`<br>`src/lib/analytics.ts:443` |
| `N-195` | [alto · S] · Evento de navegação por destino e superfície | `src/components/Layout.tsx:264`<br>`src/lib/analytics.ts:11` |
| `N-196` | [médio · M] · Falha de carregamento e nova tentativa medidas | `src/components/CatalogFeedback.tsx:51`<br>`src/lib/analytics.test.ts:155`<br>`src/lib/analytics.ts:19` |
| `N-197` | [médio · M] · Asserção de evento nos testes de jornada | `e2e/helpers/analytics.ts:3`<br>`e2e/journey.spec.ts:120` |
| `N-198` | [médio · S] · Guarda de contrato dos eventos | `scripts/validate-analytics-contract.mjs:2` |
| `N-199` | [médio · M] · Base técnica para comparar duas variantes | `src/lib/experiments.test.ts:9`<br>`src/lib/experiments.ts:1`<br>`src/lib/storageKeys.ts:45` |
| `N-200` | [médio · S] · Dicionário de métricas e respeito à preferência de não rastrear | `src/lib/analytics.ts:519`<br>`src/lib/analyticsConsent.test.ts:15`<br>`src/lib/analyticsConsent.ts:1` |
| `Z-003` | Branch e PR do próprio plano | `tests/planos-indice.node.mjs:98` |
| `Z-004` | Pasta `content/` e esquema dos arquivos de conteúdo | `scripts/content/import-sheet.mjs:2`<br>`tests/planos-indice.node.mjs:67` |
| `Z-005` | `src/lib/pg4/README.md` e política de porte | `tests/planos-indice.node.mjs:71`<br>`tests/vendor-pg4-headers.node.mjs:1` |
| `Z-006` | Prefixo `Z` no índice de execução | `tests/planos-indice.node.mjs:65` |
| `Z-007` | Flags de experiência | `scripts/check-performance-budget.mjs:807`<br>`src/components/MobileHomeGate.tsx:12`<br>`src/lib/featureFlags.test.ts:5` |
| `Z-008` | Eventos de funil novos no mapa de analytics | `scripts/check-performance-budget.mjs:725`<br>`scripts/check-performance-budget.mjs:792`<br>`scripts/check-performance-budget.mjs:951` |
| `Z-009` | Dois limites novos no verificador de persuasão | `api/_lib/persuasionGuard.ts:4`<br>`scripts/validate-persuasion-limits.mjs:22`<br>`scripts/validate-persuasion-limits.mjs:46` |
| `Z-010` | Guia de voz de uma página | `scripts/validate-voice.mjs:3` |
| `Z-011` | CSP: `media-src` e fontes próprias | `scripts/smoke-deployment.mjs:136` |
| `Z-012` | Detecção de viewport mobile sem user-agent | `docs/agentes/mapa-repo.md:33`<br>`scripts/check-performance-budget.mjs:807`<br>`src/components/MobileHomeGate.tsx:12` |
| `Z-013` | Armazenamento local com prefixo e expiração | `src/lib/feedJourneyIdentity.ts:17`<br>`src/lib/feedViews.ts:57`<br>`src/lib/localStore.test.ts:4` |
| `Z-014` | Documento de linha de base | `scripts/metrics/weekly.mjs:3` |
| `Z-019` | Flag de retorno sem identificador | `scripts/check-performance-budget.mjs:725`<br>`scripts/check-performance-budget.mjs:792`<br>`src/App.tsx:176` |
| `Z-020` | Pack do produto em um clique (pedido do dono, 02/12; número reaproveitado da etapa Clarity, cancelada por ZD-04) | `e2e/product-detail.spec.ts:39`<br>`e2e/product-pack.spec.ts:83`<br>`scripts/check-performance-budget.mjs:742` |
| `Z-021` | Conteúdo do produto no HTML do servidor (GEO) | `api/_lib/pageShell.ts:18`<br>`api/_lib/pageShell.ts:41`<br>`api/_lib/pageShell.ts:100` |
| `Z-022` | Páginas de ideia e home com conteúdo no servidor | `api/_lib/publicProductPage.ts:109`<br>`api/site-page.ts:43`<br>`api/site-page.ts:64` |
| `Z-023` | `llms.txt` e `llms-full.txt` | `api/llms-full.ts:27`<br>`api/robots.ts:26`<br>`scripts/smoke-deployment.mjs:182` |
| `Z-024` | `robots.txt` e sitemap no domínio oficial | `api/robots.ts:14`<br>`scripts/smoke-deployment.mjs:182`<br>`tests/api/robots.test.ts:17` |
| `Z-025` | SEO dos 40 produtos com o gerador do V4 | `scripts/generate-product-seo.mjs:2` |
| `Z-026` | Teste automático de leitura sem JavaScript | `e2e/geo-no-js.spec.ts:4`<br>`e2e/product-layers.mobile.spec.ts:58`<br>`scripts/smoke-deployment.mjs:128` |
| `Z-027` | Mandar o pack do produto (WhatsApp, Instagram) (pedido do dono, 02/12; número reaproveitado da etapa Tailwind, cancelada por ZD-01) | `e2e/product-detail.spec.ts:40`<br>`scripts/check-performance-budget.mjs:581`<br>`scripts/check-performance-budget.mjs:745` |
| `Z-028` | Orçamento de performance por rota nova | `scripts/check-performance-budget.mjs:432` |
| `Z-029` | Padrão de função Vercel com `zod` e limite de uso | `api/_lib/aiProvider.ts:2`<br>`api/_lib/rateLimit.ts:2`<br>`api/_lib/validatedHandler.ts:2` |
| `Z-030` | Relatório do bloco A | `tests/planos-indice.node.mjs:103` |
| `Z-032` | Teste de voz com os 5 analistas | `src/lib/campaignResult.ts:13`<br>`src/lib/swipeStyle.ts:20` |
| `Z-051` | Casca `FeedShell` | `api/site-page.ts:87`<br>`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:123`<br>`e2e/feed-shell.mobile.spec.ts:4` |
| `Z-052` | Tipos de item do feed e registro de renderizadores | `e2e/feed-a11y.mobile.spec.ts:22`<br>`e2e/feed-to-briefing.mobile.spec.ts:38`<br>`scripts/check-performance-budget.mjs:760` |
| `Z-053` | Barra inferior fixa | `src/components/feed/FeedBar.test.tsx:14`<br>`src/components/feed/FeedBar.tsx:10` |
| `Z-054` | Barra lateral do item (salvar, compartilhar, abrir) | `e2e/feed-shell.mobile.spec.ts:4`<br>`scripts/check-performance-budget.mjs:592`<br>`scripts/check-performance-budget.mjs:765` |
| `Z-055` | Home mobile passa a ser o feed (atrás da flag) | `scripts/check-performance-budget.mjs:805`<br>`src/App.tsx:235`<br>`src/components/BrandManifesto.tsx:5` |
| `Z-056` | Fonte de dados do feed inicial | `e2e/feed-a11y.mobile.spec.ts:22`<br>`scripts/check-performance-budget.mjs:14`<br>`src/components/feed/feedItems.ts:105` |
| `Z-057` | Card-quadro de produto | `scripts/check-performance-budget.mjs:14` |
| `Z-058` | Item "pergunta" (Experiência 1, CA016/CA021) | `e2e/feed-a11y.mobile.spec.ts:22`<br>`e2e/feed-shell.mobile.spec.ts:12`<br>`e2e/feed-shell.mobile.spec.ts:161` |
| `Z-059` | Item "ideia" e item "kit" | `e2e/feed-editorial.mobile.spec.ts:4`<br>`e2e/feed-to-briefing.mobile.spec.ts:38`<br>`src/components/feed/feedItems.ts:45` |
| `Z-060` | Catálogo mobile vira rolagem contínua (atrás da flag) | `e2e/catalog-continuo.spec.ts:4`<br>`e2e/performance-network.spec.ts:95`<br>`e2e/smoke.spec.ts:2418` |
| `Z-061` | Cursor em vez de página no `useCatalog` | `e2e/catalog-continuo.spec.ts:87`<br>`e2e/catalog-continuo.spec.ts:101`<br>`e2e/catalog-continuo.spec.ts:114` |
| `Z-062` | Chips de filtro no topo do catálogo mobile | `e2e/catalog-continuo.spec.ts:131`<br>`src/components/feed/FilterChips.test.tsx:5`<br>`src/components/feed/FilterChips.tsx:18` |
| `Z-063` | Busca por intenção no mobile (fase 1: sugestões locais) | `scripts/check-performance-budget.mjs:770`<br>`scripts/check-performance-budget.mjs:941`<br>`src/components/SearchAutocomplete.tsx:19` |
| `Z-064` | Estado vazio inteligente | `scripts/check-performance-budget.mjs:771`<br>`scripts/check-performance-budget.mjs:941`<br>`src/components/CatalogFeedback.test.tsx:54` |
| `Z-065` | Fim do feed com saída | `src/components/feed/feedItems.ts:133`<br>`src/components/feed/useFeedSource.test.tsx:137`<br>`src/components/feed/useFeedSource.ts:155` |
| `Z-066` | Os 40 curados primeiro | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:123`<br>`scripts/check-content-orphans.mjs:13`<br>`scripts/check-performance-budget.mjs:18` |
| `Z-067` | Componente de vídeo curto | `scripts/check-performance-budget.mjs:742`<br>`scripts/check-performance-budget.mjs:923`<br>`src/components/feed/renderers/BehindTheScenesFeedItem.tsx:5` |
| `Z-068` | Proxy de mídia e cache | `src/components/media/BlurImage.tsx:16`<br>`src/lib/images.ts:7`<br>`src/lib/productContent.test.ts:44` |
| `Z-069` | Blurhash nas fotos do feed | `scripts/check-performance-budget.mjs:597`<br>`scripts/check-performance-budget.mjs:945`<br>`scripts/generate-blurhashes.mjs:2` |
| `Z-070` | Pré-carregamento do próximo item | `src/components/feed/FeedShell.tsx:156`<br>`src/components/feed/feedPreload.test.ts:32`<br>`src/components/feed/feedPreload.ts:4` |
| `Z-071` | Som nunca sozinho | `scripts/check-performance-budget.mjs:12`<br>`scripts/check-performance-budget.mjs:956`<br>`src/components/media/ShortVideo.test.tsx:138` |
| `Z-072` | Compartilhar item do feed | `src/App.tsx:199`<br>`src/components/feed/FeedItemActions.tsx:74`<br>`src/lib/analytics.test.ts:281` |
| `Z-073` | Salvar com motivo (opcional) | `e2e/feed-to-briefing.mobile.spec.ts:59`<br>`shared/campaignToken.ts:25`<br>`src/components/QuoteDrawer.test.tsx:108` |
| `Z-074` | Ranking local da visita | `src/components/feed/FeedItemActions.tsx:44`<br>`src/components/feed/FeedItemActions.tsx:231`<br>`src/components/feed/FeedShell.tsx:114` |
| `Z-075` | Eventos de visualização | `src/components/feed/FeedShell.tsx:187`<br>`src/lib/feedViews.test.ts:11`<br>`src/lib/feedViews.ts:4` |
| `Z-076` | Acessibilidade do feed | `e2e/feed-a11y.mobile.spec.ts:5`<br>`scripts/check-performance-budget.mjs:13` |
| `Z-077` | Desempenho do feed | `e2e/feed-viewports.mobile.spec.ts:5`<br>`e2e/feed-viewports.mobile.spec.ts:48`<br>`e2e/helpers/overflow.ts:3` |
| `Z-078` | Desktop inalterado | `e2e/desktop-inalterado.spec.ts:4`<br>`e2e/desktop-inalterado.spec.ts:73` |
| `Z-079` | Experiência 12 no feed: falha de carga | `e2e/feed-shell.mobile.spec.ts:14`<br>`e2e/feed-shell.mobile.spec.ts:200`<br>`src/components/feed/FeedShell.test.tsx:142` |
| `Z-080` | Link "versão completa" no mobile | `e2e/feed-shell.mobile.spec.ts:185`<br>`scripts/check-performance-budget.mjs:12`<br>`src/components/MobileHomeGate.test.tsx:97` |
| `Z-081` | Spec e2e do fluxo feed → salvar → briefing | `e2e/feed-to-briefing.mobile.spec.ts:4`<br>`scripts/check-performance-budget.mjs:956` |
| `Z-087` | Quinta pergunta: verba e quantidade | `e2e/quiz.mobile.spec.ts:18`<br>`scripts/check-performance-budget.mjs:301`<br>`src/lib/budgetFit.ts:2` |
| `Z-088` | Sétima pergunta: prazo pretendido | `e2e/quiz.mobile.spec.ts:18`<br>`src/pages/QuizPage.test.tsx:45`<br>`src/pages/QuizPage.tsx:68` |
| `Z-089` | `QuizPage` mobile, uma pergunta por tela | `scripts/check-performance-budget.mjs:84`<br>`shared/pageMeta.ts:44`<br>`src/lib/storageKeys.ts:53` |
| `Z-090` | Resultado do quiz: a cara da campanha | `scripts/check-performance-budget.mjs:84`<br>`shared/campaignToken.ts:19`<br>`shared/pageMeta.ts:44` |
| `Z-091` | Resultado segue para catálogo, kit e briefing (sem repetir) | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:120`<br>`e2e/quiz.desktop.spec.ts:4`<br>`e2e/quiz.desktop.spec.ts:8` |
| `Z-092` | Capa social do resultado da campanha | `api/_lib/campaignShareSecret.ts:2`<br>`api/campaign-token.ts:15`<br>`api/site-page.ts:49` |
| `Z-093` | Página pública do resultado (`/campanha/:token`) | `api/_lib/campaignShareSecret.ts:2`<br>`api/_lib/schemas/campaignToken.ts:4`<br>`api/campaign-token.ts:11` |
| `Z-094` | Compartilhar no WhatsApp e no time | `e2e/quiz.mobile.spec.ts:77`<br>`e2e/quiz.mobile.spec.ts:89`<br>`e2e/swipe.mobile.spec.ts:5` |
| `Z-095` | Nome da pessoa em pontos escolhidos | `src/components/QuoteDrawer.tsx:42`<br>`src/pages/KitBuilderPage.test.tsx:311`<br>`src/pages/KitBuilderPage.test.tsx:320` |
| `Z-096` | Quiz respeita o verificador de persuasão | `scripts/validate-persuasion-limits.mjs:35`<br>`shared/persuasionLimits.ts:88`<br>`tests/validate-persuasion-limits.node.mjs:226` |
| `Z-097` | Eventos do quiz | `src/pages/QuizPage.tsx:146` |
| `Z-098` | Link de retorno pelo WhatsApp ("continuar em outro aparelho") | `scripts/check-performance-budget.mjs:130`<br>`scripts/check-performance-budget.mjs:151`<br>`scripts/check-performance-budget.mjs:377` |
| `Z-099` | e2e do quiz | `e2e/quiz.mobile.spec.ts:70`<br>`scripts/check-performance-budget.mjs:187`<br>`scripts/check-performance-budget.mjs:240` |
| `Z-102` | Item "pergunta" ligado ao quiz | `e2e/feed-shell.mobile.spec.ts:174`<br>`e2e/quiz.mobile.spec.ts:18`<br>`e2e/quiz.mobile.spec.ts:49` |
| `Z-103` | Entradas por objetivo (CA022) | `e2e/home-labels.spec.ts:29`<br>`src/lib/analytics.ts:69`<br>`src/pages/CatalogPage.tsx:30` |
| `Z-104` | Navegação e rodapé por tarefa (CA027) | `src/components/Layout.tsx:347`<br>`src/components/Layout.tsx:393`<br>`src/lib/navigation.ts:53` |
| `Z-105` | Validação do formulário ao digitar (CA075) | `e2e/smoke.spec.ts:1615`<br>`e2e/smoke.spec.ts:1628`<br>`src/components/ConversationForm.test.tsx:222` |
| `Z-106` | Mensagens de falha que ajudam (CA089, D29) | `src/components/ConversationForm.test.tsx:60`<br>`src/components/ConversationForm.test.tsx:62` |
| `Z-107` | Rascunho sobrevive à falha e ao fechamento | `api/cnpj.ts:11`<br>`e2e/errors-progress.mobile.spec.ts:9`<br>`src/lib/quoteDraft.test.ts:36` |
| `Z-108` | Progresso que reconhece (Experiência 9) | `scripts/check-performance-budget.mjs:742`<br>`scripts/check-performance-budget.mjs:923`<br>`scripts/check-performance-budget.mjs:954` |
| `Z-109` | e2e de erros e progresso | `e2e/errors-progress.mobile.spec.ts:4`<br>`e2e/errors-progress.mobile.spec.ts:143`<br>`src/lib/quoteItems.test.ts:41` |
| `Z-111` | Gesto de arrastar reutilizável | `e2e/swipe.mobile.spec.ts:97`<br>`scripts/check-performance-budget.mjs:91`<br>`scripts/check-performance-budget.mjs:110` |
| `Z-112` | `SwipePage` (`/escolher`) | `src/lib/swipeDeck.test.ts:38`<br>`src/lib/swipeDeck.ts:2` |
| `Z-113` | Carta do swipe | `src/components/swipe/SwipeCard.tsx:10`<br>`src/components/swipe/SwipeCard.tsx:24`<br>`src/lib/swipeDeck.test.ts:62` |
| `Z-114` | Salvar com motivo no swipe | `src/pages/SwipePage.test.tsx:85`<br>`src/pages/SwipePage.test.tsx:99`<br>`src/pages/SwipePage.test.tsx:107` |
| `Z-115` | Revelação de estilo após 8 cartas | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:121`<br>`shared/campaignToken.ts:19`<br>`src/lib/swipeStyle.test.ts:45` |
| `Z-116` | Resultado do swipe = seleção pronta + cartão | `src/pages/SwipePage.tsx:554` |
| `Z-118` | Eventos do swipe | `src/lib/analytics.test.ts:257`<br>`src/lib/analytics.ts:52`<br>`src/pages/SwipePage.tsx:196` |
| `Z-119` | Acessibilidade e movimento reduzido no swipe | `e2e/swipe-a11y.mobile.spec.ts:5`<br>`src/components/swipe/SwipeCard.tsx:19`<br>`src/pages/SwipePage.tsx:289` |
| `Z-120` | e2e do swipe | `e2e/swipe.mobile.spec.ts:4` |
| `Z-121` | Índice de uso: regra com fonte | `scripts/check-performance-budget.mjs:104`<br>`scripts/generate-social-video.mjs:167`<br>`scripts/generate-social-video.mjs:174` |
| `Z-122` | Índice de uso na seleção | `scripts/check-performance-budget.mjs:104`<br>`src/components/QuoteDrawer.tsx:114`<br>`src/components/QuoteDrawer.uso.test.tsx:45` |
| `Z-123` | Índice de uso na página de produto | `scripts/check-performance-budget.mjs:104`<br>`src/components/product/ProductLife.tsx:21`<br>`src/pages/ProductPage.tsx:141` |
| `Z-124` | Índice de uso no card e na carta | `src/components/ProductCard.tsx:31`<br>`src/components/ProductCard.tsx:74`<br>`src/lib/productBadges.test.ts:24` |
| `Z-125` | Pergunta rápida "onde ele vai viver?" (opcional, 20 s) | `src/components/product/ProductLife.tsx:2`<br>`src/components/product/UsageQuickCheck.tsx:10`<br>`src/lib/usageQuickCheck.ts:2` |
| `Z-126` | Dados próprios de uso (preparação) | `shared/productContentTypes.ts:36` |
| `Z-127` | Duelo de brindes: lógica | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:109`<br>`e2e/smoke.spec.ts:1576`<br>`scripts/check-performance-budget.mjs:738` |
| `Z-128` | Duelo: tela mobile | `api/site-page.ts:84`<br>`e2e/duel.mobile.spec.ts:43`<br>`shared/pageMeta.ts:70` |
| `Z-129` | Duelo: entrada pela comparação atual | `e2e/duel.mobile.spec.ts:43`<br>`src/components/CatalogComparisonTray.duel.test.tsx:50`<br>`src/components/CatalogComparisonTray.duel.test.tsx:56` |
| `Z-130` | Duelo: eventos e e2e | `e2e/duel.mobile.spec.ts:4`<br>`e2e/duel.mobile.spec.ts:43`<br>`src/lib/analytics.ts:178` |
| `Z-131` | Verificador cobre swipe, índice e duelo | `tests/validate-persuasion-limits.node.mjs:175` |
| `Z-134` | Desempenho do swipe | `e2e/swipe-performance.mobile.spec.ts:4`<br>`e2e/swipe-performance.mobile.spec.ts:24` |
| `Z-136` | Esquema final de `content/produtos/<SKU>.json` | `scripts/validate-product-content.mjs:3`<br>`shared/productContentTypes.ts:1` |
| `Z-137` | Verificador de conteúdo de produto | `content/README.md:27`<br>`scripts/content/import-sheet.mjs:12`<br>`scripts/validate-product-content.mjs:2` |
| `Z-138` | Leitura da camada no cliente e no servidor | `api/_lib/productContent.ts:1`<br>`api/_lib/publicProductPage.ts:185`<br>`shared/productContentTypes.ts:1` |
| `Z-139` | Índice gerado no build | `api/_lib/productContent.ts:2`<br>`scripts/stage-content.mjs:2`<br>`tests/api/maxDuration.test.ts:157` |
| `Z-140` | Página de produto mostra só a camada que existe | `src/components/product/ProductLife.tsx:3` |
| `Z-141` | Produto retirado do catálogo some com a camada | `api/_lib/publicProductPage.ts:185`<br>`content/README.md:49`<br>`scripts/check-content-orphans.mjs:8` |
| `Z-143` | Pipeline de mídia (local → R2) | `scripts/media/encode-and-upload.mjs:2`<br>`tests/encode-and-upload.node.mjs:1` |
| `Z-145` | Camada "vídeo de uso" na página e no feed | `scripts/check-performance-budget.mjs:222`<br>`src/components/media/ShortVideo.test.tsx:184`<br>`src/components/media/ShortVideo.tsx:161` |
| `Z-146` | Camada "tamanho na mão" | `e2e/product-layers.mobile.spec.ts:42`<br>`scripts/check-performance-budget.mjs:225`<br>`scripts/check-performance-budget.mjs:324` |
| `Z-147` | Camada "textura" | `e2e/product-layers.mobile.spec.ts:42`<br>`scripts/check-performance-budget.mjs:225`<br>`scripts/check-performance-budget.mjs:324` |
| `Z-148` | Técnicas por produto: view no BD Gold criada pelo agente (ZD-09 autorizada) | `scripts/check-catalog-public-contract.mjs:52`<br>`scripts/check-catalog-public-contract.mjs:492`<br>`tests/catalog-public-contract.node.mjs:604` |
| `Z-149` | Camada "técnica lado a lado" | `scripts/check-performance-budget.mjs:277`<br>`shared/productContentTypes.ts:28`<br>`src/components/product/Techniques.test.tsx:5` |
| `Z-151` | Camada "vida do brinde": rascunho com o pipeline do V4 | `scripts/content/draft-life-guard.mjs:2`<br>`tests/draft-life-guard.node.mjs:1` |
| `Z-152` | Camada "vida do brinde" na página | `scripts/check-performance-budget.mjs:351`<br>`src/components/product/ProductLife.tsx:1` |
| `Z-154` | Calculadora por quantidade | `scripts/check-performance-budget.mjs:225`<br>`scripts/check-performance-budget.mjs:324`<br>`src/components/product/PriceBands.test.tsx:10` |
| `Z-155` | Verba no quiz vira número | `scripts/check-performance-budget.mjs:317`<br>`src/lib/budgetFit.test.ts:4`<br>`src/lib/budgetFit.test.ts:38` |
| `Z-158` | Prazo de produção: view criada pelo agente (ZD-09 autorizada) e regra | `src/lib/techniques.ts:11` |
| `Z-159` | Prazo honesto na página, na seleção e na aprovação | `scripts/check-performance-budget.mjs:278`<br>`scripts/check-performance-budget.mjs:393`<br>`scripts/content/draft-life-guard.mjs:19` |
| `Z-160` | Camada "combina com" | `scripts/check-performance-budget.mjs:148`<br>`scripts/validate-product-content.mjs:224`<br>`src/components/product/PairsWith.tsx:1` |
| `Z-161` | Camada "na vida real" (D15) | `scripts/check-performance-budget.mjs:216`<br>`scripts/check-performance-budget.mjs:221`<br>`scripts/validate-product-content.mjs:179` |
| `Z-162` | Área do logo marcada nos 40 (preparação do mockup) | `scripts/check-performance-budget.mjs:283`<br>`scripts/validate-product-content.mjs:246`<br>`shared/productContentTypes.ts:40` |
| `Z-165` | SEO específico dos 40 no HTML do servidor | `scripts/check-performance-budget.mjs:225`<br>`scripts/check-performance-budget.mjs:324`<br>`src/lib/productSeo.test.ts:17` |
| `Z-168` | e2e da página de produto com camadas | `api/_lib/publicProductPage.ts:164`<br>`e2e/product-layers.mobile.spec.ts:4`<br>`e2e/product-layers.mobile.spec.ts:35` |
| `Z-169` | Métrica "o produto convence?" sem viés | `content/README.md:18`<br>`scripts/metrics/convince.mjs:3`<br>`shared/productContentTypes.ts:16` |
| `Z-171` | Modelos de kit por ocasião | `scripts/check-performance-budget.mjs:262`<br>`src/lib/kitBuilder.test.ts:165`<br>`src/lib/kitBuilder.test.ts:166` |
| `Z-172` | Seletor de caixa | `src/lib/kitBuilder.test.ts:117`<br>`src/lib/kitBuilder.ts:106`<br>`src/pages/KitBuilderPage.tsx:259` |
| `Z-173` | Caixa isométrica: cabe ou não cabe | `src/lib/kitBuilder.test.ts:117`<br>`src/lib/kitBuilder.ts:144`<br>`src/pages/KitBuilderPage.tsx:259` |
| `Z-174` | Embalagem e mensagem no kit (CA067) | `api/_lib/commercialTeamAlerts.ts:94`<br>`api/_lib/commercialTeamAlerts.ts:221`<br>`api/_lib/contracts.ts:26` |
| `Z-137` | Verificador de conteúdo de produto | `content/README.md:20`<br>`scripts/content/import-sheet.mjs:12`<br>`scripts/validate-product-content.mjs:2` |
| `Z-138` | Leitura da camada no cliente e no servidor | `api/_lib/productContent.ts:1`<br>`api/_lib/publicProductPage.ts:167`<br>`shared/productContentTypes.ts:1` |
| `Z-139` | Índice gerado no build | `api/_lib/productContent.ts:2`<br>`scripts/stage-content.mjs:2`<br>`tests/api/maxDuration.test.ts:153` |
| `Z-141` | Produto retirado do catálogo some com a camada | `api/_lib/publicProductPage.ts:167`<br>`content/README.md:42`<br>`scripts/check-content-orphans.mjs:8` |
| `Z-144` | Lote 1 de conteúdo: 10 produtos | `src/lib/feedCurados.ts:3` |
| `Z-160` | Camada "combina com" | `scripts/check-performance-budget.mjs:148`<br>`scripts/validate-product-content.mjs:201`<br>`src/components/product/PairsWith.tsx:1` |
| `Z-171` | Modelos de kit por ocasião | `scripts/check-performance-budget.mjs:230`<br>`src/lib/kitBuilder.test.ts:165`<br>`src/lib/kitBuilder.test.ts:166` |
| `Z-172` | Seletor de caixa | `src/lib/kitBuilder.test.ts:117`<br>`src/lib/kitBuilder.ts:106`<br>`src/pages/KitBuilderPage.tsx:233` |
| `Z-173` | Caixa isométrica: cabe ou não cabe | `src/lib/kitBuilder.test.ts:117`<br>`src/lib/kitBuilder.ts:144`<br>`src/pages/KitBuilderPage.tsx:233` |
| `Z-174` | Embalagem e mensagem no kit (CA067) | `api/_lib/commercialTeamAlerts.ts:93`<br>`api/_lib/commercialTeamAlerts.ts:215`<br>`api/_lib/contracts.ts:29` |
| `Z-175` | Abertura da caixa (animação) | `src/components/kit/BoxOpening.tsx:16` |
| `Z-176` | Link compartilhado do kit mostra a abertura | `api/_lib/schemas/pages.ts:39`<br>`api/_lib/sharedSelections.ts:279`<br>`api/site-page.ts:314` |
| `Z-177` | Kit por uma frase: função `api/kit-ai.ts` | `api/_lib/kitCatalog.ts:2`<br>`api/_lib/kitPrompt.ts:2`<br>`api/_lib/kitPrompt.ts:6` |
| `Z-178` | Identidade do kit (nome, cor, ícone) | `api/_lib/kitPrompt.ts:2`<br>`api/kit-ai.ts:2`<br>`api/kit-ai.ts:13` |
| `Z-179` | Tela "monte seu kit em uma frase" | `scripts/check-performance-budget.mjs:195`<br>`scripts/check-performance-budget.mjs:274`<br>`src/components/kit/KitPrompt.test.tsx:2` |
| `Z-180` | Kit no feed e no quiz | `src/components/feed/useFeedSource.test.tsx:151`<br>`src/components/feed/useFeedSource.test.tsx:153`<br>`src/components/feed/useFeedSource.test.tsx:165` |
| `Z-181` | Eventos do kit | `src/components/QuoteDrawer.tsx:319`<br>`src/components/kit/BoxOpening.tsx:11`<br>`src/components/kit/KitPrompt.test.tsx:50` |
| `Z-182` | e2e do kit | `e2e/kit.mobile.spec.ts:4`<br>`e2e/kit.mobile.spec.ts:46`<br>`e2e/kit.mobile.spec.ts:65` |
| `Z-183` | Verificador cobre o kit | `tests/validate-persuasion-limits.node.mjs:190` |
| `Z-186` | Relatório parcial: kit | `tests/planos-indice.node.mjs:110` |
| `Z-187` | Porte dos modelos de revista | `scripts/check-performance-budget.mjs:44`<br>`scripts/check-performance-budget.mjs:52`<br>`site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql:168` |
| `Z-188` | Conversor seleção → revista | `scripts/check-performance-budget.mjs:44`<br>`src/lib/magazineFromSelection.test.ts:45`<br>`src/lib/magazineFromSelection.test.ts:80` |
| `Z-189` | Leitor público da revista no site | `api/site-page.ts:107`<br>`scripts/check-performance-budget.mjs:44`<br>`scripts/check-performance-budget.mjs:96` |
| `Z-190` | Capa e última página | `scripts/check-performance-budget.mjs:64`<br>`scripts/check-performance-budget.mjs:96`<br>`src/components/magazine/MagazineSheet.test.tsx:36` |
| `Z-191` | OG da revista | `api/site-page.ts:109`<br>`scripts/check-performance-budget.mjs:70`<br>`scripts/check-performance-budget.mjs:96` |
| `Z-192` | Impressão/PDF da revista | `scripts/check-performance-budget.mjs:44`<br>`scripts/check-performance-budget.mjs:52`<br>`src/pages/MagazinePrintPage.test.tsx:34` |
| `Z-193` | Escolha de modelo na seleção | `scripts/check-performance-budget.mjs:56`<br>`scripts/check-performance-budget.mjs:123`<br>`scripts/check-performance-budget.mjs:373` |
| `Z-194` | Logo na revista exige consentimento no compartilhar | `api/_lib/sharedSelections.ts:31`<br>`api/_lib/sharedSelections.ts:74`<br>`api/_lib/sharedSelections.ts:203` |
| `Z-195` | Revista no feed e no fim do swipe/quiz | `src/components/feed/ClosingFeedItem.test.tsx:53`<br>`src/components/feed/renderers/ClosingFeedItem.tsx:15`<br>`src/lib/magazinePreview.test.ts:34` |
| `Z-196` | Eventos da revista | `e2e/magazine.mobile.spec.ts:148`<br>`src/lib/analytics.ts:54`<br>`src/pages/MagazinePage.test.tsx:112` |
| `Z-197` | Acessibilidade da revista | `src/components/magazine/MagazineSheet.tsx:47`<br>`src/lib/magazineAccent.test.ts:4`<br>`src/lib/magazineAccent.ts:2` |
| `Z-198` | Desempenho da revista | `e2e/web-vitals.spec.ts:163`<br>`e2e/web-vitals.spec.ts:169` |
| `Z-199` | e2e da revista | `e2e/magazine.mobile.spec.ts:6`<br>`e2e/magazine.mobile.spec.ts:115`<br>`e2e/magazine.mobile.spec.ts:165` |
| `Z-202` | Verificador cobre a revista | `tests/validate-commercial-claims.node.mjs:202`<br>`tests/validate-persuasion-limits.node.mjs:158` |
| `Z-203` | Ligar `VITE_MAGAZINE` | `site-supabase/supabase/migrations/20261217100000_magazine_open_days_to_customer_magazines.sql:1`<br>`site-supabase/supabase/migrations/20261217110000_list_my_magazines_open_days.sql:1`<br>`site-supabase/supabase/migrations/20261217110000_list_my_magazines_open_days.sql:47` |
| `Z-204` | Pedido de RPC de importação para o V4 (ZD-10) | `tests/planos-indice.node.mjs:115` |
| `Z-206` | Página de aprovação a partir da seleção compartilhada (CA061) | `api/_lib/schemas/approvalToken.ts:4`<br>`api/_lib/schemas/pages.ts:50`<br>`api/approval-token.ts:11` |
| `Z-207` | Nome da campanha e ideia como campos da seleção | `shared/approvalToken.ts:97`<br>`shared/campaignToken.test.ts:124`<br>`shared/campaignToken.ts:50` |
| `Z-208` | Modo apresentação | `src/components/ApprovalPresentation.test.tsx:37`<br>`src/components/ApprovalPresentation.tsx:21`<br>`src/pages/ApprovalPage.tsx:68` |
| `Z-209` | PDF da aprovação | `src/pages/ApprovalPrintPage.test.tsx:71`<br>`src/pages/ApprovalPrintPage.tsx:43` |
| `Z-210` | Motivos e índice de uso na aprovação | `src/lib/approvalUsage.test.ts:11`<br>`src/lib/approvalUsage.test.ts:38`<br>`src/lib/approvalUsage.ts:2` |
| `Z-211` | Prazo honesto na aprovação | `src/lib/approvalLeadTime.test.ts:4`<br>`src/lib/approvalLeadTime.ts:2`<br>`src/pages/ApprovalPage.tsx:59` |
| `Z-212` | OG da página de aprovação | `api/site-page.ts:260`<br>`scripts/generate-social-cards.mjs:48`<br>`shared/socialImages.ts:59` |
| `Z-213` | "Aprovo" v1: sem persistência (respeita D17) | `src/components/approval/ApproveActions.test.tsx:38`<br>`src/components/approval/ApproveActions.tsx:2`<br>`src/components/approval/ApproveActions.tsx:26` |
| `Z-214` | "Pedir orçamento oficial" para quem recebe o link | `scripts/check-performance-budget.mjs:185`<br>`scripts/check-performance-budget.mjs:240`<br>`scripts/validate-voice.mjs:8` |
| `Z-216` | DDL: eventos de aprovação (lote ZD-07) | `site-supabase/supabase/migrations/20261226214000_add_approval_events.sql:1`<br>`site-supabase/supabase/migrations/20261226214000_add_approval_events.sql:38`<br>`site-supabase/supabase/migrations/20261226214000_add_approval_events.sql:148` |
| `Z-217` | "Aprovo" persistido e reação por item | `api/_lib/sharedSelections.ts:309`<br>`api/shared-selections.ts:113`<br>`src/components/BackofficeApprovalActivity.tsx:5` |
| `Z-218` | Aprovação chega ao vendedor | `api/site-page.ts:231`<br>`shared/campaignToken.test.ts:134`<br>`shared/campaignToken.test.ts:135` |
| `Z-219` | Conversa com contexto: mensagem pré-preenchida (CA088) | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:3`<br>`e2e/contact-context.mobile.spec.ts:6`<br>`scripts/check-performance-budget.mjs:140` |
| `Z-220` | Quem atende: rosto, nome, horário, prazo de resposta | `scripts/check-performance-budget.mjs:164`<br>`scripts/check-performance-budget.mjs:253`<br>`scripts/google-rating.mjs:3` |
| `Z-222` | SLA visível no back-office | `scripts/check-performance-budget.mjs:738`<br>`scripts/check-performance-budget.mjs:742`<br>`scripts/check-performance-budget.mjs:923` |
| `Z-223` | Roteiro do vendedor para briefing com contexto | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:1`<br>`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:3`<br>`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:88` |
| `Z-224` | Campos novos no briefing e no Promo Champions | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:4`<br>`scripts/check-performance-budget.mjs:306`<br>`scripts/check-performance-budget.mjs:391` |
| `Z-225` | Calendário de momentos da relação (CA030) | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql:1`<br>`site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql:37`<br>`site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql:70` |
| `Z-226` | Lembrete por `.ics` e por WhatsApp | `scripts/check-performance-budget.mjs:255`<br>`src/lib/commemorativeDates.test.ts:66`<br>`src/lib/commemorativeDates.test.ts:148` |
| `Z-227` | Datas comemorativas: mesma fonte do V4 | `content/datas/README.md:1`<br>`scripts/check-performance-budget.mjs:742`<br>`scripts/check-performance-budget.mjs:923` |
| `Z-228` | Celebração com limite | `src/components/approval/ApproveActions.test.tsx:46`<br>`src/components/approval/ApproveActions.tsx:53`<br>`src/lib/celebration.test.ts:17` |
| `Z-229` | Eventos de aprovação e conversa | `src/components/QuoteDrawer.test.tsx:172`<br>`src/components/RelationshipMoments.test.tsx:83`<br>`src/components/RelationshipMoments.tsx:166` |
| `Z-230` | e2e da aprovação e da conversa | `e2e/approval.mobile.spec.ts:5`<br>`e2e/contact-context.mobile.spec.ts:6`<br>`scripts/check-performance-budget.mjs:301` |
| `Z-231` | Acessibilidade do bloco | `e2e/rotas-novas-a11y.spec.ts:88` |
| `Z-232` | Verificador cobre o bloco | `tests/validate-persuasion-limits.node.mjs:204` |
| `Z-235` | Relatório do bloco H | `tests/planos-indice.node.mjs:122` |
| `Z-236` | Login progressivo: pedir conta só no primeiro "guardar" | `e2e/brand-studio.mobile.spec.ts:13`<br>`src/lib/brandKit.ts:90` |
| `Z-238` | Importar o estado local para a conta | `e2e/brand-studio.mobile.spec.ts:13`<br>`e2e/brand-studio.mobile.spec.ts:42`<br>`src/App.tsx:218` |
| `Z-239` | DDL lote ZD-07: tabelas do estúdio | `api/_lib/rateLimit.ts:5`<br>`api/_lib/rateLimit.ts:5`<br>`api/cnpj.ts:7` |
| `Z-240` | Upload do logo com consentimento | `api/site-page.ts:119`<br>`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:111`<br>`scripts/check-performance-budget.mjs:17` |
| `Z-241` | Fundo branco → transparente | `scripts/check-performance-budget.mjs:17`<br>`site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql:1`<br>`src/components/brand/LogoUpload.tsx:41` |
| `Z-242` | Cores do logo sem IA | `scripts/check-performance-budget.mjs:17`<br>`site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql:1`<br>`src/components/brand/LogoUpload.tsx:42` |
| `Z-243` | Kit de marca aplicado em tudo | `api/_lib/schemas/pages.ts:44`<br>`api/_lib/sharedSelections.ts:29`<br>`api/_lib/sharedSelections.ts:45` |
| `Z-244` | "Ver com minha marca": motor de composição | `e2e/account-a11y.spec.ts:50`<br>`scripts/validate-product-content.mjs:259`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql:5` |
| `Z-245` | "Ver com minha marca" na página de produto | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:111`<br>`scripts/check-performance-budget.mjs:166`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql:5` |
| `Z-246` | Interruptor "com minha marca" no feed e no catálogo | `e2e/product-detail.spec.ts:40`<br>`src/components/feed/renderers/ProductFeedItem.test.tsx:33`<br>`src/components/feed/renderers/ProductFeedItem.tsx:21` |
| `Z-247` | Galeria de mockups na conta | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql:1`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql:278`<br>`site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql:280` |
| `Z-248` | Meus kits | `scripts/check-performance-budget.mjs:171`<br>`site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql:1`<br>`site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql:65` |
| `Z-249` | Minhas revistas | `api/_lib/sharedSelections.ts:291`<br>`api/shared-selections.ts:101`<br>`scripts/check-performance-budget.mjs:37` |
| `Z-250` | Identidade de quem está logado no feed e no quiz | `src/components/Layout.addNotice.test.tsx:16`<br>`src/components/Layout.mobileNav.test.tsx:13`<br>`src/components/Layout.scrollLock.test.tsx:13` |
| `Z-251` | CNPJ preenche empresa e setor | `api/_lib/contracts.ts:131`<br>`api/_lib/contracts.ts:567`<br>`api/cnpj.test.ts:21` |
| `Z-252` | Calendário da empresa na conta | `src/components/account/CompanyCalendar.tsx:9`<br>`src/lib/momentCalendar.test.ts:15`<br>`src/lib/momentCalendar.ts:2` |
| `Z-253` | Apagamento e exportação cobrem o estúdio | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql:21`<br>`site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql:22`<br>`site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql:422` |
| `Z-254` | Aviso de privacidade: estúdio e flag de retorno | `site-supabase/supabase/migrations/20261212150000_bump_privacy_notice_brand_studio.sql:1` |
| `Z-255` | Estados vazios da conta | `src/components/account/MyMagazines.test.tsx:137`<br>`src/components/account/MyMagazines.tsx:297` |
| `Z-256` | Eventos do estúdio | `src/components/feed/FeedShell.test.tsx:90`<br>`src/components/feed/FeedShell.test.tsx:131`<br>`src/components/feed/renderers/AccountFeedItem.tsx:9` |
| `Z-257` | e2e do estúdio | `e2e/brand-studio.mobile.spec.ts:11`<br>`e2e/brand-studio.mobile.spec.ts:42`<br>`e2e/brand-studio.mobile.spec.ts:72` |
| `Z-258` | Acessibilidade do estúdio | `e2e/account-a11y.spec.ts:6`<br>`src/components/product/SeeWithMyBrand.tsx:52`<br>`src/components/product/SeeWithMyBrand.tsx:108` |
| `Z-259` | Desempenho do estúdio | `src/lib/mockup/compose.budget.test.ts:4`<br>`src/lib/mockup/compose.budget.test.ts:34` |
| `Z-261` | Verificador cobre o estúdio | `tests/validate-persuasion-limits.node.mjs:275` |
| `Z-266` | Base de conhecimento própria da Promo | `api/_lib/knowledgeIndex.ts:2`<br>`scripts/build-knowledge.mjs:3`<br>`shared/knowledge.test.ts:20` |
| `Z-267` | Função `api/ideas.ts` | `api/_lib/aiProvider.ts:14`<br>`api/_lib/ideaCatalog.ts:2`<br>`api/_lib/ideasComposer.ts:2` |
| `Z-268` | Persona e prompt no guia de voz | `api/_lib/ideasPrompt.ts:2` |
| `Z-269` | Verificadores sobre a saída da IA | `api/_lib/ideasComposer.ts:11`<br>`api/_lib/ideasComposer.ts:151`<br>`api/_lib/ideasComposer.ts:156` |
| `Z-270` | Tela "Me dá uma ideia" (`/ideia`) | `api/_lib/ideasComposer.ts:57`<br>`api/_lib/ideasPrompt.ts:29`<br>`api/site-page.ts:162` |
| `Z-271` | Ideia no briefing e no WhatsApp | `src/lib/ideaCampaign.ts:2`<br>`src/lib/whatsappContact.test.ts:96`<br>`src/lib/whatsappContact.ts:46` |
| `Z-272` | Entrada de voz (Web Speech API, sem serviço) | `src/components/ideas/VoiceInput.tsx:2` |
| `Z-273` | Ideia a partir do quiz e do swipe | `src/lib/ideaCampaign.ts:13`<br>`src/pages/IdeaAiPage.tsx:69`<br>`src/pages/QuizPage.tsx:299` |
| `Z-274` | Eventos da IA | `src/lib/analytics.test.ts:270`<br>`src/lib/analytics.test.ts:324`<br>`src/lib/analytics.ts:211` |
| `Z-275` | Custo e teto | `api/_lib/aiProvider.ts:56`<br>`api/ideas.ts:10`<br>`api/ideas.ts:44` |
| `Z-277` | e2e e testes adversários | `e2e/ideas.mobile.spec.ts:4`<br>`tests/api/ideas.adversarial.test.ts:2` |
| `Z-281` | Esquema e verificador dos cartões de tendência | `scripts/check-performance-budget.mjs:742`<br>`scripts/check-performance-budget.mjs:923`<br>`scripts/validate-product-content.mjs:273` |
| `Z-282` | Lote inicial: 12 cartões | `scripts/check-performance-budget.mjs:114`<br>`scripts/generate-social-video.mjs:50`<br>`scripts/generate-social-video.mjs:240` |
| `Z-283` | Item tendência no feed e página `/tendencias` | `scripts/check-performance-budget.mjs:77`<br>`scripts/check-performance-budget.mjs:83`<br>`shared/pageMeta.ts:49` |
| `Z-284` | Rotina semanal de um cartão | `scripts/check-content-orphans.mjs:3`<br>`scripts/check-content-orphans.mjs:165`<br>`scripts/check-content-orphans.mjs:185` |
| `Z-285` | Exportar cartão como vídeo vertical para Reels/TikTok | `scripts/generate-social-cards.mjs:21`<br>`scripts/generate-social-video.mjs:1` |
| `Z-286` | Série "esse brinde vai pra gaveta?" | `scripts/generate-social-video.mjs:163`<br>`scripts/generate-social-video.mjs:277` |
| `Z-287` | Novidades: "chegou esta semana" | `scripts/check-performance-budget.mjs:168`<br>`src/components/feed/feedItems.ts:64`<br>`src/components/feed/renderers/NoveltyFeedItem.tsx:7` |
| `Z-288` | Prova social agregada: pedido de view (ZD-09) | `api/_lib/siteDatabase.ts:267`<br>`api/sector-demand.ts:4`<br>`site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql:1` |
| `Z-289` | "Empresas do seu setor pedem…" | `api/_lib/siteDatabase.ts:267`<br>`api/sector-demand.ts:2`<br>`site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql:44` |
| `Z-290` | Página do presente (QR no kit) | `api/_lib/presentTokenSecret.ts:4`<br>`api/present-page.ts:9`<br>`api/shared-selections.ts:131` |
| `Z-291` | Busca semântica e por foto (fase 3) | `api/_lib/aiProvider.ts:32`<br>`api/_lib/aiProvider.ts:39`<br>`api/_lib/fatorxAgents.ts:4` |
| `Z-292` | Ligar `VITE_TRENDS_FEED` e relatório do bloco K | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md:127`<br>`src/components/feed/useFeedSource.test.tsx:114`<br>`src/components/feed/useFeedSource.test.tsx:115` |
| `Z-295` | Auditoria de acessibilidade completa | `e2e/rotas-novas-a11y.spec.ts:6`<br>`e2e/rotas-novas-a11y.spec.ts:21` |
| `Z-299` | Documentação para quem opera | `scripts/check-performance-budget.mjs:274`<br>`src/lib/usageIndex.ts:15` |
