# CONTEXTO PARA AGENTES DE IA — ÍNDICE ÚNICO

> Gerado automaticamente por indice.py · 2027-01-01 10:11 UTC · HEAD `69cd3b354e` · Não edite à mão.

Um sistema, três fontes de verdade, três produtores independentes. **Leia este arquivo e vá direto à fonte certa.** Cada fato tem um dono: se duas fontes discordarem, vale o dono.

## Onde está cada coisa

| Preciso de… | Fonte (dona do fato) | Onde ler | Estado |
|---|---|---|---|
| Regras que não podem ser quebradas: RLS por operação, estados e transições, validações, fórmulas, prazos, erros de negócio, testes como especificação, inconsistências código×schema (NÃO VERIFICADO) e regras humanas (`manual/`) | **regras de negócio** | `docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md` | ok · 0 min atrás |
| Tabelas, colunas, RLS/políticas, funções, triggers, cron, storage, lints — **como está em produção agora** | **banco real** | `docs/contexto/supabase/README.md` | desatualizado · 115 min atrás · ⚠️ desatualizado há 1h55 |
| Rotas, telas, módulos, hooks, edge functions, grafo de dependências, testes, scripts, convenções | **código** | `docs/contexto/codigo/INDEX.md` | ok · 0 min atrás |

## Ordem de leitura antes de qualquer tarefa ou planejamento

1. **regras de negócio** — Qualquer mudança de comportamento · Antes de criar status/valor/validação · Antes de planejar.
2. **banco real** — Vou tocar tabela/coluna/política/função SQL · Quero saber se algo existe de verdade no banco.
3. **código** — Vou mexer em tela/rota/hook/edge · Preciso saber onde uma coisa vive e quem a usa.

## Regras do protocolo

- Tabela/coluna/política existe? → **banco real**. Migrations do repo são histórico, não estado.
- Onde fica, quem chama, o que importa o quê? → **código**.
- Pode fazer isso? Qual estado vem depois? Qual o limite? → **regras de negócio** (inclui `manual/`, escrito por humanos, prioridade máxima).
- Item listado como **NÃO VERIFICADO** ou **inconsistência** em qualquer fonte: confirme na fonte dona antes de assumir.
- Nada aqui é editado à mão. Para registrar uma regra que só o negócio sabe, escreva em `manual/` da fonte de regras.

<details><summary>Arquivos de <b>banco real</b> (`docs/contexto/supabase/`)</summary>

- `docs/contexto/supabase/CHANGELOG.md`
- `docs/contexto/supabase/README.md`
- `docs/contexto/supabase/auth.md`
- `docs/contexto/supabase/cron-runs.md`
- `docs/contexto/supabase/cron.md`
- `docs/contexto/supabase/edge-functions.md`
- `docs/contexto/supabase/errors.md`
- `docs/contexto/supabase/extensions.md`
- `docs/contexto/supabase/foreign-servers.md`
- `docs/contexto/supabase/functions.md`
- `docs/contexto/supabase/grants.md`
- `docs/contexto/supabase/indexes.md`
- `docs/contexto/supabase/lints.md`
- `docs/contexto/supabase/manifest.json`
- `docs/contexto/supabase/migrations.md`
- `docs/contexto/supabase/policies.md`
- `docs/contexto/supabase/project-config.md`
- `docs/contexto/supabase/queues.md`
- `docs/contexto/supabase/realtime.md`
- `docs/contexto/supabase/relationships.md`
- `docs/contexto/supabase/roles.md`
- `docs/contexto/supabase/schemas.md`
- `docs/contexto/supabase/sequences.md`
- `docs/contexto/supabase/snapshot.json`
- `docs/contexto/supabase/stats.json`
- `docs/contexto/supabase/stats.md`
- `docs/contexto/supabase/storage.md`
- `docs/contexto/supabase/tables.md`
- `docs/contexto/supabase/tables/_supabase_internal_triggers.md`
- `docs/contexto/supabase/tables/public/contratos_produzidos.md`
- `docs/contexto/supabase/tables/public/evento_destinos.md`
- `docs/contexto/supabase/tables/public/evento_inbox.md`
- `docs/contexto/supabase/tables/public/evento_inbox_erros.md`
- `docs/contexto/supabase/tables/public/evento_publicacao_falha.md`
- `docs/contexto/supabase/tables/public/outbox.md`
- `docs/contexto/supabase/tables/public/outbox_entregas.md`
- `docs/contexto/supabase/tables/site_private/admin_audit_log.md`
- `docs/contexto/supabase/tables/site_private/admin_ddl_log.md`
- `docs/contexto/supabase/tables/site_private/approval_events.md`
- `docs/contexto/supabase/tables/site_private/client_errors.md`
- `docs/contexto/supabase/tables/site_private/commercial_audit_log.md`
- `docs/contexto/supabase/tables/site_private/commercial_operators.md`
- `docs/contexto/supabase/tables/site_private/consent_receipts.md`
- `docs/contexto/supabase/tables/site_private/contact_requests.md`
- `docs/contexto/supabase/tables/site_private/cron_heartbeats.md`
- `docs/contexto/supabase/tables/site_private/customer_brand_kits.md`
- `docs/contexto/supabase/tables/site_private/customer_briefing_assets.md`
- `docs/contexto/supabase/tables/site_private/customer_data_vault.md`
- `docs/contexto/supabase/tables/site_private/customer_kits.md`
- `docs/contexto/supabase/tables/site_private/customer_magazines.md`
- `docs/contexto/supabase/tables/site_private/customer_mockups.md`
- `docs/contexto/supabase/tables/site_private/customer_moments.md`
- `docs/contexto/supabase/tables/site_private/customer_occasion_favorites.md`
- `docs/contexto/supabase/tables/site_private/customer_profiles.md`
- `docs/contexto/supabase/tables/site_private/customer_selections.md`
- `docs/contexto/supabase/tables/site_private/erased_customer_identities.md`
- `docs/contexto/supabase/tables/site_private/notification_deliveries.md`
- `docs/contexto/supabase/tables/site_private/notification_provider_events.md`
- `docs/contexto/supabase/tables/site_private/pii_read_audit_log.md`
- `docs/contexto/supabase/tables/site_private/privacy_notice_versions.md`
- `docs/contexto/supabase/tables/site_private/proposal_documents.md`
- `docs/contexto/supabase/tables/site_private/quote_adjustment_requests.md`
- `docs/contexto/supabase/tables/site_private/quote_items.md`
- `docs/contexto/supabase/tables/site_private/quote_loss_reasons.md`
- `docs/contexto/supabase/tables/site_private/quote_request_events.md`
- `docs/contexto/supabase/tables/site_private/quote_requests.md`
- `docs/contexto/supabase/tables/site_private/rate_limit_buckets.md`
- `docs/contexto/supabase/tables/site_private/shared_selection_rate_limits.md`
- `docs/contexto/supabase/tables/site_private/shared_selections.md`
- `docs/contexto/supabase/tables/site_private/site_rate_limits.md`
- `docs/contexto/supabase/tables/site_private/status_transitions.md`
- `docs/contexto/supabase/tables/site_private/storage_deletion_queue.md`
- `docs/contexto/supabase/tables/site_private/subject_right_requests.md`
- `docs/contexto/supabase/triggers.md`
- `docs/contexto/supabase/types-enums.md`
- `docs/contexto/supabase/vault.md`
- `docs/contexto/supabase/views.md`
- `docs/contexto/supabase/webhooks.md`

</details>

<details><summary>Arquivos de <b>código</b> (`docs/contexto/codigo/`)</summary>

- `docs/contexto/codigo/GRAPH_REPORT.md`
- `docs/contexto/codigo/INDEX.md`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/manifest.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`

</details>

<details><summary>Arquivos de <b>regras de negócio</b> (`docs/contexto/regras/`)</summary>

- `docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md`
- `docs/contexto/regras/10-ACESSO-E-SEGURANCA.md`
- `docs/contexto/regras/11-GLOSSARIO-E-LACUNAS.md`
- `docs/contexto/regras/context.json`
- `docs/contexto/regras/manifest.json`
- `docs/contexto/regras/manual/README.md`
- `docs/contexto/regras/manual/TEMPLATE-regras-de-negocio.md`
- `docs/contexto/regras/manual/confirmacoes.md`
- `docs/contexto/regras/manual/encerramento-planos-20261201.md`
- `docs/contexto/regras/manual/recusas-infra-20261201.md`
- `docs/contexto/regras/manual/roadmap-produto-20261201.md`

</details>
