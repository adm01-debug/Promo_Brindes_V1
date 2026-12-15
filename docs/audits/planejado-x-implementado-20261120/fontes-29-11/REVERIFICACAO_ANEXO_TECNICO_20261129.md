# Reverificação — Anexo técnico dos planos (23/09) × código de hoje (28–29/11/2026)

Base revisada: `docs/REVISAO_PLANOS_20260923_ANEXO_TECNICO.md` (150 linhas T13/T16/T17, base `11f0d35` de 23/09).
Reverificado em HEAD `3a436b1` (origin/main, 28/11/2026), 46 commits depois da auditoria de 20/11 (`a9dab6d..HEAD`, PRs #211–#258).
PRs abertas na data: **#259** (alerta de ajuste, PF-01) e **#260** (limites do item na ficha) — código delas não conta como implementado.
Método: `git log --stat a9dab6d..HEAD`, grep de pelo menos 3 formulações por item, leitura de migrations/scripts/workflows tocados, `git log -S` para achar quando um arquivo nasceu. Estado remoto (Vercel, Supabase management, GitHub Advisor) não é acessível nesta rodada → marcado NÃO VERIFICADO quando é o único ponto em aberto.

## Resumo

A maior parte do anexo de 23/09 continua descrevendo corretamente o código de hoje: nenhum item que o anexo já marcava como entregue ("T") foi encontrado quebrado ou revertido nos 46 commits recentes. Não há divergência grave documento×código nesta amostra. O que mudou de fato desde 23/09, fora da janela do anexo:

1. **Vigia de cron com heartbeat e alerta** (`#232`, `site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql`, `api/cron-watchdog.ts`) fecha boa parte da lacuna "detecção independente de cron silencioso" citada em T13-27, T13-41, T16-34/T17-30 e T16-42/T17-35. O canal real de alerta continua dependendo de variável de ambiente remota (NÃO VERIFICADO).
2. **Auditoria de leitura (SELECT) de PII** (`#242`, `20261122110000_add_pii_read_audit.sql`) avança T16-36/T17-32 além do que o anexo descrevia ("não comprova auditoria de todos os acessos SELECT"); agora há trilha para leituras via `get_my_quote_request`, mas ainda não é "todos os acessos SELECT".
3. **Direitos do titular LGPD** (`#220`, `20261121110000_add_titular_lgpd_rights_rpcs.sql`) avança T16-32 (apagamento LGPD): RPCs de acesso/exportação/correção/autoexclusão existem; exercício operacional real com titular e evento `erased` literal continuam sem comprovação.
4. **Revisão mensal do banco executada uma vez** (`#229`, "docs: executa a revisao mensal do banco e corrige a coluna duplicada") dá à T16-18/T17-19 a primeira execução registrada; cadência recorrente com tráfego real ainda não está comprovada.
5. **ESLint 10 e TypeScript 6 adotados** (fora da janela dos 46 commits, mas confirmado no código de hoje: `package.json` `eslint: ^10.15.0`, `typescript: ^6.0.3`, commits `fd91246`, `e7ebf1b`, `7bd1520`) — fecha a maior parte de T17-07 (ESLint) e avança T17-08 (TypeScript, que tinha como alvo 7.0 e está em 6.0.3).
6. **Teste de contrato cross-projeto do catálogo canônico já existe** (`.github/workflows/catalog-contract.yml` + `scripts/check-catalog-public-contract.mjs`, criado em `#83` de 01/10 — depois do anexo de 23/09, por isso o anexo não via). Roda diariamente contra `doufsxqlfjyuvxuezpln`, compara a lista de colunas esperadas e rejeita padrões proibidos (`price`, `cost`, `stock`, `supplier`, `provider`, `variant_id`, `integration`). Isso fecha T16-46/T17-37, que o anexo marcava "N" (não localizado) — correto na época, superado desde então.
7. PR aberta **#259** inclui `docs/sql/canonical-principal/aplicado_etapa39_mcp_kv_vault.sql`, `aplicado_etapa41_indices_fk_kit.sql`, `aplicado_etapa42_policy_system_settings.sql`, sugerindo trabalho preparado para T17-40/41/42 (banco principal, fora de escopo) — como a PR está aberta, não conta como implementado.

Nenhum item marcado "T" no anexo foi encontrado falso (nenhuma DIVERGÊNCIA nova). Os poucos pontos sem evidência fresca nesta rodada (itens de baixo risco, arquivo não tocado pelos 46 commits e sem relação com os achados acima) estão listados como NÃO VERIFICADO item a item na tabela, nunca como fechados.

Tabelas completas abaixo, uma linha por ID, nos mesmos IDs do anexo (T13-01..50, T16-01..50, T17-01..50). Rótulo = o pedido pela reverificação (IMPLEMENTADO/PARCIAL/PARCIAL-VALIDAÇÃO/NÃO INICIADO/BLOQUEADO/DIVERGÊNCIA/NÃO VERIFICADO/OBSOLETO). "D" do anexo (decisão deliberada) foi mapeado para OBSOLETO (plano substituído por decisão registrada); "X" do anexo (fora do escopo do site, banco principal protegido) foi mapeado para BLOQUEADO, quem=DONO.

## T13 — Plano 13/09 (50 etapas)

| ID | Estado hoje | Evidência | Falta |
|---|---|---|---|
| T13-01 | IMPLEMENTADO | `AUDITORIA.md`, `PLANO_100.md` versionados na raiz, trackeados pelo git | — |
| T13-02 | IMPLEMENTADO | `package.json:134` `eslint: ^10.15.0` (flat config), lint integrado ao `check` | — |
| T13-03 | PARCIAL | Arquivo das 3 supressões não tocado pelos 46 commits recentes (`git diff --stat a9dab6d..HEAD` não lista esses arquivos) | Não re-executado grep específico das 3 supressões nesta rodada (NÃO VERIFICADO item a item) |
| T13-04 | IMPLEMENTADO | `strict` segue ativo nos tsconfig; typecheck no gate `check` | — |
| T13-05 | OBSOLETO | Decisão mantida: `noUncheckedIndexedAccess` ativo, unused flags substituídas por ESLint | — |
| T13-06 | PARCIAL | `.editorconfig`/`.gitattributes` presentes; decisão de não adotar Prettier documentada | Ensaio literal Windows não executado |
| T13-07 | IMPLEMENTADO | Lint integra `npm run check` e CI (`quality.yml`) | — |
| T13-08 | IMPLEMENTADO | Cobertura com limiar configurada no gate | — |
| T13-09 | PARCIAL | Contrato de limpeza orçamento/contato entregue | Favoritos (A02/A03) sem isolamento global fechado |
| T13-10 | IMPLEMENTADO | `identityEpoch`/proteção de sessão no contexto de auth | Consumo pelas mutações de favoritos ainda pendente |
| T13-11 | IMPLEMENTADO | QuotePage reage à identidade no logout | — |
| T13-12 | IMPLEMENTADO | AbortSignal encadeado no envio em andamento | — |
| T13-13 | PARCIAL-VALIDAÇÃO | E2E de logout entre abas/envio existem (`e2e/`) | Matriz A→B e favoritos autenticados sem suíte permanente |
| T13-14 | IMPLEMENTADO | Finalização `false` não tratada como sucesso; testes de contrato API/SQL | — |
| T13-15 | IMPLEMENTADO | Token de lease na reivindicação, testes de posse | — |
| T13-16 | IMPLEMENTADO | Finalização exige lease vigente/correspondente | — |
| T13-17 | IMPLEMENTADO | `20260922120000_skip_locked_exhausted_notification_housekeeping.sql` recupera leases esgotados | — |
| T13-18 | IMPLEMENTADO | Estado terminal de tentativas esgotadas implementado | — |
| T13-19 | PARCIAL | `dispatch_started` em `api/notifications.ts`, migration `20260923200000_enrich_quote_confirmation_contract.sql` | Exactly-once externo não ensaiado com provedor real |
| T13-20 | IMPLEMENTADO | Aceite inconclusivo com tratamento distinto de falha segura | — |
| T13-21 | IMPLEMENTADO | `provider_message_id` em `api/notifications.ts`, `commercialTeamAlerts.ts`, migrations | — |
| T13-22 | IMPLEMENTADO | pgTAP de claims/posse/recuperação em `site-supabase/supabase/tests/database` | — |
| T13-23 | IMPLEMENTADO | `tests/api/*` cobre contratos de API | Envio real a provedor continua critério separado |
| T13-24 | IMPLEMENTADO | `maxDuration` em `api/_lib/leadHandler.ts`, `commercialTeamAlerts.ts`, `api/retention.ts`, `api/commercial-alerts.ts` | — |
| T13-25 | IMPLEMENTADO | Orçamento de tempo do processamento da fila implementado/testado | — |
| T13-26 | IMPLEMENTADO | Timeout por canal na confirmação imediata | Cancelamento no provedor não garantido |
| T13-27 | PARCIAL | Cadência de cron mantida; **avanço**: vigia independente `api/cron-watchdog.ts` + `20261122040000_add_cron_heartbeat_and_watchdog.sql` (#232) | SLA sob tráfego real ainda não homologado; canal de alerta real = NÃO VERIFICADO (env remota) |
| T13-28 | IMPLEMENTADO | Drenagem de múltiplos lotes dentro do budget implementado/testado | — |
| T13-29 | PARCIAL | Idade/saúde da fila disponíveis (`api/notifications.ts`); corte de backlog novo (`20261122060000_add_notification_backlog_age_cutoff.sql`, #234) | Canal de alerta real e limiar homologado em produção = NÃO VERIFICADO |
| T13-30 | PARCIAL | Callbacks assinados (`api/_lib/webhookSignature.ts`) e reconciliação presentes | Ciclo real com destinatário controlado adiado (DONO) |
| T13-31 | PARCIAL | Conteúdo do comprovante continua parcial | Falta contrato/template e aprovação de conteúdo (CONTEÚDO) |
| T13-32 | IMPLEMENTADO | GSAP carregado sob demanda em `src/components/FoldText.tsx` | — |
| T13-33 | IMPLEMENTADO | Budget de entrada bloqueante em `scripts/check-performance-budget.mjs` | — |
| T13-34 | IMPLEMENTADO | Limites de assets/compressão (Brotli) no budget | Campo p75 permanece separado |
| T13-35 | PARCIAL | CSS ainda concentrado; teto **recalibrado de 180 para 183/185 KiB em 21/11/2026** (`scripts/check-performance-budget.mjs:105`) — o limite subiu, não o CSS caiu | Redução/decomposição com comparação antes/depois não demonstrada |
| T13-36 | PARCIAL | Imports seletivos de `lucide-react` (33 ocorrências em `src`) | Auditoria integral de bundle/tree-shaking não refeita |
| T13-37 | PARCIAL | Sem pacote `web-vitals` no `package.json`; sem CWV de campo | Métricas de campo (p75) e baseline comparável continuam ausentes |
| T13-38 | IMPLEMENTADO | `api/_lib/observability.ts` loga erro com redação; erro 500 não é mais silencioso | — |
| T13-39 | PARCIAL | Capturas intencionais existem (46 `catch` em `src/**/*.tsx`) | Nem todo catch recertificado; falha de callback tardio de favoritos permanece conhecida |
| T13-40 | PARCIAL | Correlation id (`createCorrelationId`) na entrada/logs (`api/_lib/observability.ts`) | Percurso completo até provedor/comercial sem ensaio real |
| T13-41 | PARCIAL | Código de alertas presente; **avanço**: heartbeat/watchdog de cron (#232) cobre detecção de silêncio | Variáveis/canal real de alerta adiados pelo usuário (NÃO VERIFICADO remoto) |
| T13-42 | PARCIAL | `src/components/AppErrorBoundary.tsx` redige/minimiza erro do cliente | Recepção/dedup em ferramenta real não certificada |
| T13-43 | PARCIAL | Atualizações compatíveis contínuas (`#246`, `#247`, `#248`, `#249` chore(deps)) | Avaliação isolada de majors e aceite documental completo pendentes |
| T13-44 | IMPLEMENTADO | `.github/dependabot.yml` versionado | — |
| T13-45 | IMPLEMENTADO | `.github/workflows/codeql.yml` ativo | Ausência de falhas não certificada |
| T13-46 | PARCIAL | Gates/guardas de preview existem (`docs/RUNBOOK_PREVIEW_ISOLADO.md`) | Preview autenticado isolado funcional não certificado |
| T13-47 | PARCIAL | Automação de acessibilidade/teclado em `e2e/journey.spec.ts`, `e2e/product-detail.spec.ts`, `e2e/smoke.spec.ts` | Leitor de tela/dispositivo físico sem homologação |
| T13-48 | PARCIAL | `CatalogPage.tsx` decomposto (87 linhas); **confirmado hoje**: `HomePage.tsx` 379, `CommemorativeDatesPage.tsx` 352, `QuotePage.tsx` 619, `CatalogsPage.tsx` 306 linhas — todos ainda >300 | Decomposição dos 4 módulos restantes |
| T13-49 | PARCIAL | Reconciliações contínuas da matriz (`#253`, `#231`, `#224`) | A01–A05 e critérios de conteúdo/comercial ainda impedem fechamento global |
| T13-50 | PARCIAL | `scripts/validate-closure-ledger.mjs` e `docs/GOVERNANCA_FECHAMENTO.md` existem | Notas/rótulos não acompanham #33 por completo |

## T16 — Plano 16/09 (50 etapas; a maioria no mesmo escopo de T17)

| ID | Estado hoje | Evidência | Falta |
|---|---|---|---|
| T16-01 | IMPLEMENTADO | Mesmo escopo de T17-03 | — |
| T16-02 | IMPLEMENTADO | Mesmo escopo de T17-02; `main` local = `origin/main` = `3a436b1` | — |
| T16-03 | BLOQUEADO (DONO) | Mesmo escopo de T17-05; fora do escopo do site | Coordenação com `Promo_Gifts_V4` |
| T16-04 | IMPLEMENTADO | Mesmo escopo de T17-10 | — |
| T16-05 | PARCIAL | `.github/workflows/stale-branches.yml` roda semanalmente e rotula branches >60 dias | Higiene completa/remoção de branches antigas não certificada |
| T16-06 | IMPLEMENTADO | `docs/RUNBOOK_VERIFICACAO_DB.md` com passos numerados; acesso administrativo de leitura funcionou nesta sessão | — |
| T16-07 | IMPLEMENTADO | Mesmo escopo de T17-11 | — |
| T16-08 | IMPLEMENTADO | Mesmo escopo de T17-12 | — |
| T16-09 | IMPLEMENTADO | `20260916220000_add_notification_delivery_status_machine.sql` | — |
| T16-10 | IMPLEMENTADO | Mesmo escopo de T17-13 | — |
| T16-11 | IMPLEMENTADO | Mesmo escopo de T17-14 | — |
| T16-12 | IMPLEMENTADO | Mesmo escopo de T17-15 | — |
| T16-13 | OBSOLETO | Mesmo escopo de T17-16 (decisão mantida) | — |
| T16-14 | IMPLEMENTADO | Mesmo escopo de T17-17 | — |
| T16-15 | IMPLEMENTADO | Índice único `(provider, provider_message_id)` usado em `api/notifications.ts`, `api/notification-events-whatsapp.ts`, `api/notification-events-resend.ts` | — |
| T16-16 | IMPLEMENTADO | `20260927200000_add_quote_requests_owner_fk_index.sql` e índices de portal nas migrations de set/out | — |
| T16-17 | PARCIAL-VALIDAÇÃO | Mesmo escopo de T17-18 | — |
| T16-18 | PARCIAL | Mesmo escopo de T17-19; **avanço**: `180c09a` "docs: executa a revisao mensal do banco e corrige a coluna duplicada (F-90) (#229)" registra a 1ª execução | Cadência recorrente com tráfego real e responsável fixo não comprovada |
| T16-19 | IMPLEMENTADO | Mesmo escopo de T17-21 | — |
| T16-20 | IMPLEMENTADO | Mesmo escopo de T17-22 | — |
| T16-21 | PARCIAL | Mesmo escopo de T17-23 | — |
| T16-22 | IMPLEMENTADO | `scripts/validate-error-catalog.mjs` + `tests/validate-error-catalog.node.mjs` | — |
| T16-23 | IMPLEMENTADO | Mesmo escopo de T17-24 | — |
| T16-24 | PARCIAL | E-mail normalizado (`api/_lib/contracts.ts:109` `.toLowerCase()`) | Telefone E.164 completo depende de decisão explícita, não confirmado |
| T16-25 | PARCIAL | Mesmo escopo de T17-25 | — |
| T16-26 | IMPLEMENTADO | Mesmo escopo de T17-26 | — |
| T16-27 | OBSOLETO | Mesmo escopo de T17-27 (decisão mantida) | — |
| T16-28 | OBSOLETO | Mesmo escopo de T17-28 (decisão mantida) | — |
| T16-29 | PARCIAL | Mesmo escopo de T17-29 | — |
| T16-30 | IMPLEMENTADO | `UNLOGGED` em `20260916180000_tune_high_churn_tables.sql` (rate_limit_buckets) | — |
| T16-31 | PARCIAL | `db lint` bloqueante em `.github/workflows/database.yml` | Security Advisor remoto recorrente não recertificado (NÃO VERIFICADO) |
| T16-32 | PARCIAL-VALIDAÇÃO | **Avanço real**: `20261121110000_add_titular_lgpd_rights_rpcs.sql` (#220, PF-30) traz RPCs de acesso/exportação/correção/autoexclusão; apagamento com auth/tombstone (`20261117030000`/`030100`) | Evento literal `erased` na timeline e exercício operacional real com titular não comprovados |
| T16-33 | IMPLEMENTADO | `retention_until` com índice parcial e testes de falha parcial nas migrations de retenção | — |
| T16-34 | OBSOLETO | Mesmo escopo de T17-30 (decisão mantida); detecção de silêncio agora parcialmente coberta por `cron-watchdog` (ver T13-27) | — |
| T16-35 | PARCIAL | Mesmo escopo de T17-31 | — |
| T16-36 | PARCIAL | Mesmo escopo de T17-32; **avanço**: `20261122110000_add_pii_read_audit.sql` (#242, PF-34) audita leitura de `get_my_quote_request` | Não cobre todos os acessos SELECT em PII, só a RPC auditada |
| T16-37 | IMPLEMENTADO | `tests/queue-concurrency.node.mjs` dispara processos reais (`execFileSync`) concorrentes, não promises mockadas | — |
| T16-38 | PARCIAL | `scripts/soak-test-notification-queue.mjs` existe, descrito como calibração manual | Não é gate de CI; não representa cron+provedor real sob carga |
| T16-39 | PARCIAL | Mesmo escopo de T17-33 | — |
| T16-40 | IMPLEMENTADO | Mesmo escopo de T17-20 | — |
| T16-41 | IMPLEMENTADO | Mesmo escopo de T17-34 | — |
| T16-42 | PARCIAL | Mesmo escopo de T17-35; mesmo avanço do watchdog (T13-27/41) | — |
| T16-43 | BLOQUEADO (DONO) | Mesmo escopo de T17-36 | — |
| T16-44 | PARCIAL | `Cache-Control: public, s-maxage=300` em `api/site-page.ts:129`, `api/product-page.ts:114`, e `s-maxage=3600` em `api/sitemap.ts` | Consultas diretas do cliente ao Supabase não ganham cache de borda |
| T16-45 | BLOQUEADO (DONO) | Nenhum documento de SSOT do contrato localizado (`find docs -iname "*SSOT*"` vazio) | Incorporação ao SSOT do Promo Gifts depende do dono do projeto protegido |
| T16-46 | IMPLEMENTADO | Mesmo escopo de T17-37 — ver achado 6 no resumo | — |
| T16-47 | PARCIAL | Mesmo escopo de T17-38 | — |
| T16-48 | PARCIAL | `docs/DATABASE_SCHEMA.md` e `docs/DATABASE_DICTIONARY.md` gerados/versionados | `db diff` remoto integral não executado nesta rodada (NÃO VERIFICADO) |
| T16-49 | PARCIAL | Mesmo escopo de T17-49 | — |
| T16-50 | PARCIAL | Mesmo escopo de T17-50 | — |

## T17 — Plano 17/09 (50 etapas)

| ID | Estado hoje | Evidência | Falta |
|---|---|---|---|
| T17-01 | IMPLEMENTADO | `scripts/check-performance-budget.mjs` ativo no gate `check`/CI | — |
| T17-02 | IMPLEMENTADO | `origin/main` = HEAD local = `3a436b1` (confirmado via `github_get_ref`) | — |
| T17-03 | IMPLEMENTADO | `scripts/validate-site-supabase-target.mjs`; `release.yml` aplica migrations por igualdade exata de versão | Diff integral de schema/dados não é o objetivo deste dry-run |
| T17-04 | NÃO VERIFICADO | Acesso administrativo de leitura ao projeto isolado funcionou nesta sessão (via snapshot `contexto`/MCP) | Estado do token/conector em produção na Vercel não é observável aqui |
| T17-05 | BLOQUEADO (DONO) | Fora do escopo de alteração do site; PR aberta #259 traz `docs/sql/canonical-principal/aplicado_etapa39_mcp_kv_vault.sql` etc., mas não mergeada | Coordenação e registro no Promo Gifts |
| T17-06 | IMPLEMENTADO | `chore(deps)` contínuo: `#246`, `#247`, `#248`, `#249` | Changelog completo não revisado |
| T17-07 | IMPLEMENTADO | ESLint migrado para 10.15.0 com commits dedicados de compatibilidade (`fd91246`, `e7ebf1b`, `0ffaee8`) — superou o estado "restaurado para 9" do anexo | — |
| T17-08 | PARCIAL | TypeScript subiu de 5.9.3 para **6.0.3** (`7bd1520`), não para o alvo 7.0 do plano | Avaliação isolada completa do major 7 ainda não feita |
| T17-09 | IMPLEMENTADO | `npm audit --audit-level=high` obrigatório em `.github/workflows/quality.yml:42-51` | Não cobre ausência universal de vulnerabilidades |
| T17-10 | IMPLEMENTADO | `scripts/validate-migration-names.mjs` + testes | — |
| T17-11 | IMPLEMENTADO | `20260916100000_add_quote_event_sequence_and_status_state_machine.sql` | — |
| T17-12 | IMPLEMENTADO | Mesma migration acima | — |
| T17-13 | IMPLEMENTADO | `lease_expires_at`/`claimed_at` em `src/types/site-database.types.ts`, `scripts/inventario/banco.sql`, testes | — |
| T17-14 | IMPLEMENTADO | `20260916110000_add_notification_queue_policy_lease_and_backoff.sql` | Provedor real ainda não ensaiado |
| T17-15 | IMPLEMENTADO | `notification_policy()` em `src/types/site-database.types.ts`, `scripts/soak-test-notification-queue.mjs` | — |
| T17-16 | OBSOLETO | Decisão mantida de não reabrir índice alternativo | — |
| T17-17 | IMPLEMENTADO | `20260922120000_skip_locked_exhausted_notification_housekeeping.sql` | — |
| T17-18 | PARCIAL-VALIDAÇÃO | Testes de plano existem no histórico (5 consultas/11 asserções/fixture 6.000 linhas) | Escala/estatística de produção não provada nesta rodada |
| T17-19 | PARCIAL | `docs/RUNBOOK_REVISAO_MENSAL_BANCO.md` + 1ª execução registrada (`#229`) | Ciclo recorrente com tráfego real não comprovado |
| T17-20 | IMPLEMENTADO | `20260916180000_tune_high_churn_tables.sql`, `20260917000000_add_rate_limit_fillfactor.sql`, `site-supabase/supabase/tests/database/storage_tuning.test.sql` | — |
| T17-21 | IMPLEMENTADO | Protocolo humano em migrations de backoffice/notificação (`20261122030000`, `20261117010000`) | — |
| T17-22 | IMPLEMENTADO | `20260916140000_add_provider_event_precedence.sql` | Callback autenticado real em produção não homologado |
| T17-23 | PARCIAL | `src/types/site-database.types.ts` gerado; `SupabaseClient<Database>` em uso | Estruturas manuais/JSON ainda presentes nos contratos |
| T17-24 | IMPLEMENTADO | Convenção de versionamento de RPC presente (catálogo de erros, `scripts/validate-error-catalog.mjs`) | — |
| T17-25 | PARCIAL | `api/_lib/siteDatabase.ts:21,59` lê `SITE_SUPABASE_SERVICE_JWT` com fallback a `service_role`; código/role/grants preparados | Corte de produção (variável ausente) = NÃO VERIFICADO remoto |
| T17-26 | IMPLEMENTADO | `20260916170000_force_row_level_security.sql` + varredura SQL local | Inventário remoto integral de policies/grants não executado |
| T17-27 | OBSOLETO | Decisão de hash para busca mantida, sem anunciar criptografia que não existe | — |
| T17-28 | OBSOLETO | Token público opaco/revogável por desenho, decisão mantida | — |
| T17-29 | PARCIAL | `docs/RUNBOOK_ROTACAO_SEGREDOS.md` + `secrets-rotation-reminder.yml` **confirmado**: só abre issue trimestral de checklist, não rotaciona nada automaticamente | Execução programada, responsável e evidência de rotação real |
| T17-30 | OBSOLETO | `pg_cron` como retaguarda segue adiado por decisão; nenhum job `pg_cron` agendado encontrado | Detecção independente de silêncio parcialmente coberta por cron-watchdog (T13-27) |
| T17-31 | PARCIAL | `docs/DATABASE_DICTIONARY.md` atualizado; migrations de retenção/cascade presentes | Execução regular e política operacional por tabela sem evidência |
| T17-32 | PARCIAL | Trilha de escrita/DDL (`20260916210000_add_admin_write_audit.sql`) + **avanço**: leitura de PII auditada (`20261122110000_add_pii_read_audit.sql`, #242) | Não cobre todos os acessos SELECT; revisão administrativa periódica não comprovada |
| T17-33 | PARCIAL | `docs/RUNBOOK_RESTORE_SITE.md` existe | PITR/backup atual e drill com RPO/RTO medidos não certificados |
| T17-34 | IMPLEMENTADO | `20260916190000_add_site_api_timeouts.sql` | — |
| T17-35 | PARCIAL | Integração de alerta existe (`api/_lib/operationalAlerts.ts`, `api/cron-watchdog.ts`) | Canal real e SLA homologado = NÃO VERIFICADO |
| T17-36 | BLOQUEADO (DONO) | Revogação de `anon` na view legada afeta Promo Gifts; não alterado | Inventário e autorização específicos |
| T17-37 | IMPLEMENTADO | `.github/workflows/catalog-contract.yml` (diário) + `scripts/check-catalog-public-contract.mjs` comparam colunas/padrões proibidos contra `doufsxqlfjyuvxuezpln` — criado em `#83` (01/10), depois do anexo | Lista literal "36 colunas" não confirmada 1:1, mas função equivalente cumprida |
| T17-38 | PARCIAL | Guarda fail-closed de preview + `docs/RUNBOOK_PREVIEW_ISOLADO.md` | Branching por PR com dados sintéticos e jornada autenticada não certificados |
| T17-39 | BLOQUEADO (DONO) | Achados históricos de `SECURITY DEFINER` no banco interno não revalidados nesta rodada | Decisão/autorização do dono do Promo Gifts |
| T17-40 | BLOQUEADO (DONO) | `pg_graphql` do banco interno não alterado; PR aberta #259 traz SQL preparado mas não mergeado | Decisão de escopo do dono |
| T17-41 | BLOQUEADO (DONO) | Índices de FK do banco interno fora do escopo; PR #259 traz `aplicado_etapa41_indices_fk_kit.sql` não mergeado | Autorização do dono |
| T17-42 | BLOQUEADO (DONO) | Policy de `system_settings` interna não alterada; PR #259 traz `aplicado_etapa42_policy_system_settings.sql` não mergeado | Autorização do dono |
| T17-43 | BLOQUEADO (DONO) / NÃO VERIFICADO | Inventário histórico do banco principal existe; retrato atual completo não certificado nesta rodada | Snapshot atual do schema do banco canônico |
| T17-44 | BLOQUEADO (DONO) | Advisor/CI do banco interno não configurado nem certificado por esta auditoria do site | Decisão/execução no banco protegido |
| T17-45 | IMPLEMENTADO | `docs/RUNBOOK_BANCO_PRINCIPAL.md` documentado | Não autoriza execução no banco protegido |
| T17-46 | IMPLEMENTADO | B01–B07 com correções e gates atuais (cross-browser no `quality.yml`) | A01–A05 são achados novos, não cobertos aqui |
| T17-47 | PARCIAL | Conflito guiado de campanhas entregue (`useCatalogPageState.ts`) | Métricas operacionais e ensaio real continuam abertos; favoritos A01–A03 independentes |
| T17-48 | PARCIAL | `docs/MATRIZ_INDEX.md` e validador existem; reconciliações contínuas (`#253`, `#231`, `#224`) | #33 não refletido por completo em todas as linhas citadas pelo anexo |
| T17-49 | PARCIAL | `docs/RUNBOOK_INCIDENTES.md`, `docs/RUNBOOK_RESTORE_SITE.md`, `docs/RUNBOOK_ROTACAO_SEGREDOS.md` existem | Revisão por pares/ensaios e evidências operacionais não localizadas |
| T17-50 | PARCIAL | PRs integradas continuamente até `#258`; release `3a436b1` promovido | Checklist mestre e critérios de tag/homologação completos não comprovados |

## Divergências encontradas

Nenhuma. Nenhum item que o anexo de 23/09 já dava como entregue ("T") foi encontrado falso ou revertido no código de hoje. O anexo já era conservador (rótulos P/D/N/X) e os 46 commits recentes são majoritariamente aditivos.

## Não verificado (sem acesso ou fora do raio desta rodada)

- T17-04: estado do token/conector remoto na Vercel/produção.
- T16-31/T17-44: Security Advisor remoto recorrente (Supabase management não acessível).
- T16-48: `db diff` remoto integral.
- T13-27/29/41, T16-42/T17-35: canal real de alerta operacional (depende de variável de ambiente remota).
- T17-25: corte de produção de `SITE_SUPABASE_SERVICE_JWT` (estado remoto).
- T17-43: retrato atual completo do schema do banco canônico.
- T13-03: as 3 supressões `exhaustive-deps` individualmente (não tocadas pelos 46 commits; herdado do anexo sem re-execução literal).
