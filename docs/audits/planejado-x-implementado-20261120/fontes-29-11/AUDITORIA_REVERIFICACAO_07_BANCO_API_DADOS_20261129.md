# Reverificação — `docs/audits/pending-features-20261011/07-banco-api-dados.md` contra o main de 29/11/2026

Repo: `/home/user/Promo_Brindes_V1` · HEAD verificado `e37fe7d` (origin/main) · Documento auditado datado de 11/10/2026 (HEAD `3f82233` na época). Base de comparação do brief: `a9dab6d` (20/11). Modo: **somente leitura** — nenhum arquivo de código alterado, nenhuma escrita em GitHub/Supabase/Vercel.

## Método

Leitura integral do documento (175 linhas, em um único bloco). Para cada item citado (objeto SQL, endpoint, contrato, recomendação, teste pgTAP, etapa do pipeline de notificação), grep/leitura do código de hoje nos caminhos citados, cruzado com `git log --oneline a9dab6d..HEAD` (66 commits, #211–#270) e com o snapshot `docs/contexto/supabase/migrations.md` da branch `contexto` (gerado 28/11 17:14 UTC, HEAD `3a436b1`) para confirmar que as migrations novas estão no ledger remoto, não só no repositório. Cross-check com a seção "Reverificação de 28/11" de `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` (não tratada como prova; cada claim foi relida no código).

PRs abertas confirmadas via MCP `GITHUB - MCP - FOREVER` (`github_list_pull_requests`, state=open): **#259–#270** abertas; **#259** = "feat: alerta comercial tambem para ajuste pedido pelo titular (PF-01)" — código dela não conta como implementado. #212 e #213 não aparecem mais como abertas (mergeadas: commits `1bb2a90`/`5ad589f` já em `main`).

## Resumo executivo

Desde 11/10 (e sobretudo nas duas semanas antes de 29/11), a maior parte das lacunas que o documento original apontava como "não iniciado"/"bloqueado" foi endereçada: back-office de orçamentos (publicar proposta, mudar status, responder ajuste), direitos LGPD do titular (acesso/exportação/correção/autoexclusão) com anonimização agora cobrindo `request_metadata`/`kit_name_snapshot`/entregas pendentes, vigia independente de cron (heartbeat/watchdog), supressão de bounce/complaint + reprocessamento `exhausted→pending` + re-vínculo de webhook antecipado + purga de eventos órfãos, corte de idade do backlog (30 dias) com cancelamento automático em `spam`/titular apagado, alerta comercial para orçamento e contato (webhook ou e-mail), auditoria de leitura de PII, e testes pgTAP exercitando policies de Storage como `authenticated`/DDL real/estouro de rate limit. Isso **reverte a classificação de ~20 itens** do documento de NÃO INICIADO/PARCIAL para IMPLEMENTADO.

Continuam de pé: alerta comercial para **ajuste** pedido pelo titular (só PR #259, aberta); função órfã `finalize_briefing_asset_retention` ainda não dropada; `finalize_site_storage_retention` (a função que o cron usa de fato) ainda sem pgTAP; apagamento ainda cancela só entregas `request_kind='quote'`, não `'contact'`; `variantId` ainda tratado como vivo no código apesar de a view canônica não expor essa coluna; recuo para `v_products_public`/leitura direta de `categories` ainda presentes (bloqueado por decisão externa sobre o banco canônico); backup/PITR com runbook mas sem ensaio registrado; criptografia de PII em repouso, normalização E.164 e rate limit de borda seguem adiados por decisão.

---

## Divergências confirmadas

- `docs/DATABASE_FUNCTION_CONTRACTS.md:49` nomeia `purge_site_admin_audit_log`; a função real é `purge_site_admin_audit_logs` (plural) — não verificado se o doc foi corrigido desde 11/10.
- `docs/DATABASE_FUNCTION_CONTRACTS.md:50` nomeia `get_site_storage_retention_candidates`, que não existe; a real é `get_briefing_asset_retention_candidates`.
- `erase_customer_data` (migration `20261122070000`, linhas 160-163) cancela `notification_deliveries` só com `request_kind = 'quote'`; alertas comerciais de **contato** (`request_kind='contact'`, migration `20261117010000`) não são cancelados na autoexclusão/apagamento do titular.
- `api/_lib/catalogValidation.ts:38-39,114-135` continua tratando `variantId` como campo vivo; a view canônica espelhada em `docs/sql/canonical/` não expõe `variant_id` — um item com `variantId` no link compartilhado resulta em 422 (código morto/risco, não confirmado contra o banco canônico ao vivo).

## Não verificado

- Estado remoto da Vercel (envs `RESEND_*`, `WHATSAPP_*`, `COMMERCIAL_TEAM_WEBHOOK_URL`, `SITE_SUPABASE_SERVICE_JWT`, `OPERATIONS_ALERT_WEBHOOK_URL`) — sem acesso de management nesta sessão; só se infere do `.env.example` (nomes existem, valores em branco) e dos comentários do código.
- Aplicação real das SQLs pendentes do banco canônico (`docs/sql/canonical-principal/URGENTE_revogar_mcp_kv_get.sql` e as 3 outras) — arquivos continuam na pasta "pendente_"/"URGENTE_", mas a sessão não tem MCP de leitura desse projeto canônico específico para confirmar se já foram aplicadas.
- Contagem exata de quantas das ~74 funções `public.*` hoje retornam `Json` vs tipo escalar (o documento original contava 28/42); não recontado por item devido ao volume.
- Ensaio de carga/concorrência do portal (Etapa 026) e normalização E.164 — grep não encontrou trabalho novo, mas não é prova definitiva de que nada mudou fora do código (ex.: decisão registrada em reunião).

---

*Gerado por reverificação automatizada; cada linha do corpo do documento cita arquivo:linha do código de hoje. Commits relevantes: #211–#270 (`git log --oneline a9dab6d..HEAD`).*
