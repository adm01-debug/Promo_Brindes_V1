# Matriz risco → camada de teste — 18/11/2026, revista em 01/12/2026

Para que serve: dizer, por risco de negócio, **qual camada de teste o cobre e
onde não há cobertura nenhuma**. A contagem de testes não responde isso —
dezenas de arquivos de unitário não cobrem um fluxo que atravessa cinco
páginas, e meia dúzia de arquivos de e2e podem cobrir o que mais importa. Os
vazios desta tabela são o que decide onde vale investir teste.

Camadas que existem hoje no repositório. A coluna "Como contar" traz o comando,
não o número: a versão de 18/11 gravava contagens fixas e todas envelheceram
erradas sem que nada reprovasse (o "3 arquivos" de e2e seguiu na tabela com 6
specs no repositório). `tests/scripts/docs-inventarios.test.ts` reprova a volta
de contagem fixa nesta tabela.

| Camada | O que roda | Como contar |
| --- | --- | --- |
| Unitário (Vitest) | `src/**/*.test.ts(x)` — lógica de componente, hook, biblioteca | `find src -name '*.test.ts*' \| wc -l` |
| Função serverless (Vitest) | `tests/api/*.test.ts` — handler com `fetch` interceptado | `ls tests/api/*.test.ts \| wc -l` |
| Ferramenta (`node --test`) | `tests/*.node.mjs` — scripts, grafo, contratos de automação | `ls tests/*.node.mjs \| wc -l` |
| Banco (pgTAP) | `site-supabase/supabase/tests/database/*.sql` — RPC, RLS, trigger, plano | `ls site-supabase/supabase/tests/database/*.sql \| wc -l` |
| Navegador (Playwright) | `e2e/*.spec.ts` — Chromium desktop e celular; Firefox e WebKit só no CI | `ls e2e/*.spec.ts \| wc -l` |
| Produção (gate de release) | `npm run test:smoke-deployment`, `test:catalog-contract`, `test:performance-budget` | `grep -c '"test:' package.json` |

## Riscos e cobertura

| Risco de negócio | Camada que cobre | Evidência | Vazio |
| --- | --- | --- | --- |
| Lead/orçamento gravado duas vezes ou perdido | banco + serverless | `lead_storage.test.sql`, `quote_protocol.test.sql`, `tests/api/lead-requests.test.ts` | — |
| Rate limit de lead deixa passar ou bloqueia cliente real | banco | `lead_preflight_rate_limit.test.sql` | — |
| Fila de notificação travada sem ninguém saber | banco + serverless | `notification_queue_policy.test.sql`, `notification_outbox.test.sql`, `tests/api/notifications.test.ts`, `tests/api/operationalAlerts.test.ts` | alerta real depende de webhook configurado na Vercel; sem a variável, a notificação não sai e nenhum teste pega isso |
| Entrega/devolução de e-mail e WhatsApp aplicada fora de ordem | banco + serverless | `notification_delivery_status_machine.test.sql`, `notification_provider_events.test.sql`, `tests/api/notification-events-*.test.ts` | — |
| Assinatura de webhook aceita de quem não deveria | serverless | `tests/api/webhookSignature.test.ts` | — |
| Cliente vê orçamento de outro cliente | banco | `customer_portal.test.sql`, `force_rls_hygiene.test.sql`, `site_api_privileges.test.sql`, `default_privileges.test.sql` | — |
| Dado pessoal não apagado no prazo | banco + serverless | `customer_data_erasure.test.sql`, `tests/api/retention.test.ts` | — |
| Seleção compartilhada vazando ou perdendo item | banco + serverless | `customer_selections.test.sql`, `shared_selection_priorities.test.sql`, `selection_asset_integrity.test.sql`, `tests/api/shared-selections.test.ts` | — |
| Anexo do briefing aceito com conteúdo que não é o declarado | serverless + banco + navegador | `tests/api/briefing-assets.test.ts`, `briefing_assets.test.sql`, `e2e/briefing-upload.spec.ts` (PR #206) | — |
| Catálogo público muda de contrato e o site quebra | gate de release | `scripts/check-catalog-public-contract.mjs`, `tests/catalog-public-contract.node.mjs` | — |
| Seleção se perde ao trocar de página | navegador | `e2e/journey.spec.ts` (PR #199) | — |
| Cliente com duas abas ou dois aparelhos perde a seleção | navegador | `e2e/concurrency.spec.ts` (PR #201), `e2e/favorites.spec.ts` | — |
| Site quebra em Firefox ou WebKit | navegador (só no CI) | check `cross-browser` | não roda em nenhuma máquina local: este contêiner só tem Chromium. Um erro específico desses dois motores só aparece no CI, depois do push |
| Deploy sobe quebrado | produção | `test:smoke-deployment`, `test:performance-budget`, `release.yml` | — |
| Kit montado perde composição | banco | `kit_composition.test.sql`, `kit_persistence_guards.test.sql` | nenhum e2e de `/montar-kit` fora do smoke |
| Login e primeira senha do cliente | unitário | `src/pages/CustomerLoginPage.test.tsx`, `src/pages/AuthConfirmPage.test.tsx` | o fluxo autenticado em navegador existe só dentro de `e2e/smoke.spec.ts`; não há caso dedicado para `/minha-conta` |

## Leitura honesta dos vazios

Os três vazios de 18/11 sobre anexo, jornada e concorrência foram fechados
pelos PRs #206 (`e2e/briefing-upload.spec.ts`), #199 (`e2e/journey.spec.ts`) e
#201 (`e2e/concurrency.spec.ts`). Restam quatro, em ordem de risco:

1. **Firefox e WebKit sem execução local.** O contêiner de agente só tem
   Chromium, então toda afirmação sobre esses dois motores depende do CI. Hoje
   o check `cross-browser` é também o mais frágil do repositório.
2. **Alerta depende do provedor de e-mail.** Sem `OPERATIONS_ALERT_WEBHOOK_URL` e
   `COMMERCIAL_TEAM_WEBHOOK_URL`, os alertas saem por e-mail interno (Resend); se o
   provedor cair, sobra o log. Só um envio real em produção prova o caminho.
3. **`/montar-kit` só no smoke.** A composição do kit é coberta no banco, mas o
   único caminho em navegador é o passo de `e2e/smoke.spec.ts`.
4. **`/minha-conta` sem spec dedicado.** O fluxo autenticado em navegador existe
   só dentro de `e2e/smoke.spec.ts`.

Os demais riscos têm cobertura em pelo menos uma camada adequada ao risco —
banco para integridade e isolamento, serverless para contrato de resposta,
navegador para continuidade entre páginas.
