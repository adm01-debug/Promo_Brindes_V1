# Auditoria "planejado × implementado" — `docs/SITE_SUPABASE_SETUP.md`

Sessão de reverificação, 29/11/2026. Repo `adm01-debug/Promo_Brindes_V1`, HEAD `3a436b1` (origin/main, 28/11/2026). Leitura integral do documento (123 linhas, bloco único); cada afirmação checada contra o código e, quando era estado de banco, contra o snapshot `origin/contexto` (gerado no mesmo HEAD). Rótulos e regras de evidência conforme o brief da sessão. `ref_anterior` preenchido quando o item aparece em `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` (não usado como prova, só como referência cruzada).

## Resumo

33 afirmações/itens extraídos do documento. 1 DIVERGÊNCIA confirmada (contagem de migrations). Os demais itens que descrevem arquitetura, scripts, RPCs, endpoints e validações de código estão IMPLEMENTADOS com evidência de arquivo:linha. Itens que descrevem eventos pontuais do passado (aplicação de migration em data X, limpeza de dados sintéticos, validação remota pontual) são NÃO VERIFICADO — não há como confirmar hoje um evento histórico sem log de auditoria do próprio Supabase, mas nenhum deles contradiz o estado atual do código/ledger.

## Itens

### 1. Decisão arquitetural — catálogo no canônico, dados de lead em projeto isolado sem FK
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/siteDatabase.ts:6-7` define `SITE_DATABASE_PROJECT = 'xlzmclcjdncjfdrjxclt'` e `INTERNAL_DATABASE_PROJECT = 'doufsxqlfjyuvxuezpln'` como constantes separadas; `api/_lib/catalogValidation.ts:3` e `api/_lib/publicProductPage.ts:5-6` só apontam para o projeto canônico. Nenhuma FK cruzando os dois bancos (projetos Supabase distintos, sem `postgres_fdw`/link entre eles no schema).

### 2. `scripts/validate-site-supabase-target.mjs` bloqueia o project ref canônico antes do dry-run
**Estado:** IMPLEMENTADO.
**Evidência:** `scripts/validate-site-supabase-target.mjs:3-35` — compara o vínculo do CLI (`site-supabase/supabase/.temp/project-ref`) e a variável `SUPABASE_PROJECT_ID` contra `SITE_DATABASE_PROJECT`; bloqueia com `process.exit(1)` se apontar para `doufsxqlfjyuvxuezpln` ou qualquer outro valor. Chamado por `npm run db:site:guard` (`package.json:59`), que por sua vez é pré-requisito de `db:site:dry-run` (`package.json:61`).

### 3. API rejeita em runtime `SITE_SUPABASE_URL` apontando para o canônico
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/siteDatabase.ts:71-86` — `getSiteDatabaseConfig()` calcula `expectedProject` (= `SITE_DATABASE_PROJECT` em produção) e lança `SiteDatabaseError('Destino isolado do banco do site inválido.', 'unsafe_database_target')` se o hostname da URL configurada não bater exatamente com esse valor.

### 4. Projeto isolado de produção `xlzmclcjdncjfdrjxclt`, sem tabelas compartilhadas com o catálogo
**Estado:** IMPLEMENTADO.
**Evidência:** confirmado pelo snapshot remoto atual — `origin/contexto:docs/contexto/supabase/README.md` (gerado no HEAD `3a436b1`) lista 26 tabelas, 106 functions no projeto isolado; nenhuma delas é tabela do catálogo (`v_site_products_public` etc. vivem só no canônico, lido via `api/_lib/catalogValidation.ts` por REST, não por FK).

### 5. Migration isolada em `site-supabase/supabase/migrations`
**Estado:** IMPLEMENTADO.
**Evidência:** diretório existe com 77 arquivos `.sql` versionados (`ls site-supabase/supabase/migrations | wc -l` → 77).

### 6. Tabelas privadas, RLS ativo, nenhum grant a `anon`/`authenticated`
**Estado:** IMPLEMENTADO.
**Evidência:** 17 migrations contêm `enable row level security`; `origin/contexto:docs/contexto/supabase/grants.md` (snapshot atual) não lista nenhuma tabela do schema `site_private` com grant a `anon` ou `authenticated` — só grants de sistema (`storage.*`, `graphql_public`) e, nas RPCs da Área do Cliente, grants de **execução de função** a `authenticated` (ver item 33), nunca de tabela.

### 7. RPCs transacionais `create_site_quote_request` e `create_site_contact_request`
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/siteDatabase.ts:217` seleciona o nome da RPC por tipo de lead; definidas em `site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql:203,306` e reescritas nas migrations seguintes (`20260910103000`, `20260910120000`, `20260910140000`, `20260922160000`), sempre com `revoke ... from public, anon, authenticated` e `grant ... to site_api, service_role`.

### 8. Idempotência por `clientRequestId` + hash do conteúdo
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/siteDatabase.ts:112-118` (`parseLeadPersistenceResponse` retorna `duplicate: boolean`) e `:254-255` (`client_request_id_conflict` → HTTP 409 `idempotency_conflict`) — cobre tanto o caminho de repetição exata (`duplicate: true`) quanto o de corpo diferente com a mesma chave (409).

### 9. Rate limit atômico por hash HMAC do IP; IP bruto não persistido
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/siteDatabase.ts:1,95` — `identifierHash()` usa `createHmac('sha256', salt)`; chamado em `:187,233` como `p_identifier_hash`/`identifierHash` ao montar os argumentos da RPC — o IP em si (`metadata.ip`) nunca é passado como payload persistido, só entra no HMAC.

### 10. Endpoints Vercel `/api/quote-requests` e `/api/contact-requests`
**Estado:** IMPLEMENTADO.
**Evidência:** arquivos `api/quote-requests.ts` e `api/contact-requests.ts` existem e chamam o fluxo de `leadHandler.ts`/`siteDatabase.ts` descrito acima.

### 11. Validação de origem, método, tipo, tamanho e conteúdo nos endpoints
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/leadHandler.ts:75-79` (allowlist de origem via `allowedSiteOrigins()`), `:93-94` (só `POST`, outros métodos → `Allow: POST`), `:101` (checa `content-type`), `:108` (`payload_too_large`, HTTP 413 por tamanho).

### 12. Tabela de auditoria para e-mail/WhatsApp; nenhum WhatsApp sem opt-in específico
**Estado:** IMPLEMENTADO.
**Evidência:** `api/_lib/contracts.ts:67,102,105` — `notificationPreferences.whatsappCopy` default `false` quando ausente no payload; `api/_lib/leadHandler.ts:137-138` só dispara/enfileira WhatsApp (`whatsappChannelConfigured()`) quando `payload.notificationPreferences.whatsappCopy` é `true`. Tabela de auditoria de notificação existe (`site_private.admin_audit_log` e as migrations de notification outbox, ex. `20260912170000_add_quote_notification_outbox.sql`).

### 13. Área do Cliente: Auth, titularidade por `auth.uid()`, histórico, linha do tempo, propostas em bucket privado
**Estado:** IMPLEMENTADO.
**Evidência:** `site-supabase/supabase/migrations/20260909180000_create_customer_quote_portal.sql` cria `site_private.customer_profiles` (FK `auth.users`), `site_private.quote_request_events` (`event_type in ('received','status_changed','message','proposal_published')` — a linha do tempo) e as RPCs `claim_my_quote_requests`/`get_my_quote_requests`/`get_my_quote_request`/`get_my_proposal_document`, todas `security definer` fechadas por `auth.uid()`. Bucket privado e URL assinada tratados no item 31.9.

### 14. Migration `20260909180000_create_customer_quote_portal.sql`
**Estado:** IMPLEMENTADO.
**Evidência:** arquivo existe em `site-supabase/supabase/migrations/` e está no ledger remoto (snapshot `origin/contexto`, 77 migrations aplicadas = 77 migrations locais).

### 15. Estado de produção — as 3 migrations citadas (`20260908230000`, `20260909103000`, `20260909180000`) aplicadas no projeto isolado
**Estado:** IMPLEMENTADO (estrutural, hoje).
**Evidência:** as três constam do ledger remoto atual — `origin/contexto:docs/contexto/supabase/migrations.md` lista as três com o número de statements, e o resumo do mesmo snapshot (`README.md`) reporta 77 migrations no remoto = 77 migrations locais (ledger sem drift hoje). O episódio específico de aprovação do proprietário em setembro/2026 é histórico e não tem como ser reconfirmado agora — ver item 16.

### 16. Normalização de identificadores de 8→14 dígitos em 15/09/2026, sem reaplicação de SQL
**Estado:** NÃO VERIFICADO.
**Motivo:** é um evento pontual do passado; não há log de auditoria do Supabase acessível nesta sessão (Supabase management não está disponível) para confirmar a data exata. Não contradiz nada no código ou no ledger atual.

### 17. Reconciliação confirmada em 16/09/2026 (18 versões, formato correto) via `migration list`
**Estado:** NÃO VERIFICADO.
**Motivo:** mesmo caso do item 16 — captura pontual de 16/09/2026, sem forma de reconfirmar hoje; o próprio texto do documento já marca isso como "registro", não como estado atual.

### 18. "O repositório tem hoje 69 migrations em `site-supabase/supabase/migrations`"
**Estado:** DIVERGÊNCIA.
**Evidência:** contagem real hoje é **77** (`ls site-supabase/supabase/migrations/*.sql | wc -l` → 77; confirmado também pelo snapshot remoto atual, `origin/contexto:docs/contexto/supabase/README.md` → `migrations: 77`, gerado no mesmo HEAD `3a436b1`). A auditoria anterior de 20/11/2026 já registrava 69 (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:10,18`), então o número cresceu 69→77 só nos 46 commits entre 20/11 e 28/11 (features novas: back-office comercial, LGPD, watchdog de cron, etc.). O documento se autoqualifica ("esta frase é o registro de 16/09/2026, não uma afirmação sobre o estado atual") e indica o comando certo para conferir (`npm run db:site:dry-run`) — mas a frase em si, lida isoladamente ("tem **hoje**"), está desatualizada e precisa ser corrigida ou ter a data do registro tornada explícita no número também (ex.: "69 em 16/09/2026; hoje, confira com...").

### 19. `npm run db:site:dry-run` existe e é o gate que o `release.yml` exige antes de promover
**Estado:** PARCIAL.
**Evidência do que funciona:** `package.json:61` define exatamente esse script (`db:site:guard && SUPABASE_WORKDIR=site-supabase npx supabase@latest db push --dry-run`); `.github/workflows/release.yml:108-133` implementa o mesmo gate de ledger (compara `expected-migration-versions.txt` com `remote-migration-versions.txt` e falha com `::error::O ledger remoto não corresponde exatamente às migrations versionadas.`).
**O que falta/diverge:** o script local usa `npx supabase@latest` (CLI sempre na versão mais nova), enquanto `.github/workflows/database.yml:36` e `release.yml:78` fixam `supabase@2.115.0`. Um dry-run local pode rodar em uma versão de CLI diferente da que decide o release — o mesmo achado já registrado como `NOVO-WF-06` na auditoria de 20/11 (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:323`) e ainda não corrigido.
**Quem resolve:** ENG (fixar a versão do CLI em `db:site:dry-run`/`db:site:guard` igual ao workflow).

### 20. Variáveis server-side, endpoints relativos e configs públicas da Área do Cliente configuradas na Vercel; formulários ativos em produção
**Estado:** NÃO VERIFICADO (estado remoto: Vercel management não está acessível nesta sessão).
**Evidência parcial:** os nomes de variável citados existem em `.env.example` (`SITE_SUPABASE_URL`, `SITE_SUPABASE_SECRET_KEY`, `SITE_REQUEST_HASH_SALT`, `SITE_PUBLIC_ORIGIN`, `VITE_QUOTE_REQUEST_ENDPOINT`, `VITE_CONTACT_REQUEST_ENDPOINT`, `VITE_SITE_SUPABASE_URL`, `VITE_SITE_SUPABASE_PUBLISHABLE_KEY` — linhas 17-18, 27-28, 41-58) e o código as lê exatamente com esses nomes; mas se estão de fato setadas na Vercel (não só documentadas) não é verificável sem acesso ao painel/MCP da Vercel.

### 21. "Validação remota confirmou saúde dos serviços, ledger reconciliado, lint sem erros, negação de acesso anônimo, bloqueio entre contas, persistência idempotente" (parágrafo da seção "Estado de produção")
**Estado:** NÃO VERIFICADO quanto ao episódio relatado; estruturalmente consistente hoje.
**Evidência:** o snapshot atual (`origin/contexto`, mesmo HEAD) mostra ledger sem drift (77=77), `lints.md` com 0 lints de severidade ALTA (2 BAIXA, não bloqueantes) e `grants.md` sem grant de tabela a `anon`/`authenticated` no schema `site_private` — ou seja, o estado *atual* é compatível com a frase, mas a frase descreve uma validação pontual do passado que não há como reabrir.

### 22. Auth usa URL oficial, exige senha mínima de 8 caracteres, preserva redirects preexistentes
**Estado:** PARCIAL.
**Evidência:** a exigência de 8 caracteres está reforçada no cliente — `src/pages/SetPasswordPage.tsx:40` usa `minLength={8}` nos dois campos de senha. A configuração do Supabase Auth (Site URL, lista de redirects) é administrada no painel do Supabase e não é verificável por código/MCP nesta sessão.
**O que falta:** confirmar no painel do Supabase Auth do projeto isolado que a política de senha mínima do servidor (não só o client) está em 8, e que os redirects `/auth/confirm` e `/definir-senha` estão na lista — NÃO VERIFICADO (estado remoto).
**Quem:** DONO/ENG-REGRA8 (acesso ao painel Supabase Auth).

### 23. Fluxo real de login/associação/listagem/detalhe passou na interface publicada; limpeza pós-teste encontrou zero registros sintéticos
**Estado:** NÃO VERIFICADO.
**Motivo:** evento pontual relatado no documento, sem log de execução acessível nesta sessão para reconfirmar.

### 24. Migration `20260922210000_close_selection_and_asset_integrity_gaps.sql` aplicada; ensaio transacional (criar/ler/revogar seleção com fallback de cor) com `ROLLBACK`
**Estado:** IMPLEMENTADO (a migration em si) / NÃO VERIFICADO (o ensaio pontual).
**Evidência:** arquivo existe em `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` e está no ledger remoto atual (77=77, sem drift). O ensaio transacional específico de 22/09/2026 não é reconfirmável agora.

### 25. Migration `20260922220000_verify_briefing_asset_content.sql` aplicada; dry-run `upToDate: true`; `verified_at`, RPCs, triggers e grants confirmados
**Estado:** IMPLEMENTADO (a migration) / NÃO VERIFICADO (o dry-run pontual relatado).
**Evidência:** arquivo existe e está no ledger remoto atual (mesmo raciocínio do item 24); coluna/RPCs de verificação de asset existem no código (`20260922220000_verify_briefing_asset_content.sql`), mas a confirmação datada de 22/09/2026 não é reconfirmável agora.

### 26. Runbook de reprovisionamento — comandos citados existem e batem com o repo
**Estado:** IMPLEMENTADO.
**Evidência:** `npx supabase@latest login`, `SUPABASE_WORKDIR=site-supabase npx supabase@latest link --project-ref`, `npm run db:site:guard` (`package.json:59`), `npm run db:site:dry-run` (`package.json:61`), `SUPABASE_WORKDIR=site-supabase npx supabase@latest db push` — todos existem exatamente com esses nomes. `db reset --linked` não é usado em nenhum script do `package.json` (`db:site:reset` usa `supabase db reset` sem `--linked`), coerente com o aviso do documento.

### 27. Variáveis da Vercel listadas (nomes e formato)
**Estado:** IMPLEMENTADO (nomes corretos, consumidos pelo código).
**Evidência:** `.env.example:17-18,27-28,41-58` tem exatamente os 8 nomes citados pelo documento; `api/_lib/siteDatabase.ts` lê `SITE_SUPABASE_URL`, `SITE_SUPABASE_SECRET_KEY`/`SITE_SUPABASE_SERVICE_JWT`, `SITE_REQUEST_HASH_SALT`; `api/_lib/siteOrigin.ts`/`commercialTeamAlerts.ts` leem `SITE_PUBLIC_ORIGIN`; `src/lib/quoteRequest.ts:93` e `contactRequest.ts:46` leem `VITE_QUOTE_REQUEST_ENDPOINT`/`VITE_CONTACT_REQUEST_ENDPOINT`.

### 28. Redirects de Auth `/auth/confirm` e `/definir-senha`
**Estado:** IMPLEMENTADO (rotas no app) / NÃO VERIFICADO (lista de redirects no painel Supabase Auth).
**Evidência:** `src/App.tsx:124-125` registra as rotas `/auth/confirm` → `AuthConfirmPage` e `/definir-senha` → `SetPasswordPage`. A configuração da allowlist de redirect no painel do Supabase Auth não é verificável nesta sessão.

### 29. Cadastro exige confirmação de e-mail; `claim_my_quote_requests()` usa essa condição
**Estado:** IMPLEMENTADO (no código da RPC) / NÃO VERIFICADO (exigência do servidor Auth).
**Evidência:** `site-supabase/supabase/migrations/20260909180000_create_customer_quote_portal.sql:168` — `where user_record.id = v_user_id and user_record.email_confirmed_at is not null` dentro de `claim_my_quote_requests()`. Se o Supabase Auth do projeto isolado de fato *exige* confirmação de e-mail no cadastro (opção do painel) não é verificável por código.

### 30. Fallback por e-mail (`mailto:`) quando as variáveis de endpoint estão vazias
**Estado:** IMPLEMENTADO.
**Evidência:** `src/lib/quoteRequest.ts:73,93` e `src/lib/contactRequest.ts:38,46` — se `VITE_QUOTE_REQUEST_ENDPOINT`/`VITE_CONTACT_REQUEST_ENDPOINT` não estiverem definidas, a função monta um link `mailto:` em vez de chamar o endpoint; cobertura em `src/lib/quoteRequest.test.ts:54` e `contactRequest.test.ts:29`.

### 31. Checklist de validação pós-deploy (10 passos) — mecanismos existem no código
**Estado:** IMPLEMENTADO (mecanismo) / NÃO VERIFICADO (execução do checklist em si, que é um procedimento manual, não uma claim de "feito").
**Evidência por passo:**
- 31.3/31.4 (duplicate:true / HTTP 409): `api/_lib/siteDatabase.ts:112-118,254-255`.
- 31.5 (RLS nega `anon`/`authenticated`): `grants.md` do snapshot atual sem grant de tabela nesses roles no schema `site_private` (ver item 6).
- 31.6 (catálogo só no canônico): ver item 1.
- 31.9 (bucket `customer-proposals`, URL assinada, expiração de 60s): `api/customer-proposals.ts:134` — `body: JSON.stringify({ expiresIn: 60 })`.
- 31.10 (`noindex` e sem e-mail/protocolo nos eventos analíticos): `src/pages/CustomerAccountPage.tsx:79`, `SetPasswordPage.tsx:40`, `CustomerQuotePage.tsx:239`, `AuthConfirmPage.tsx:29,32,35,37` — todas com `<Seo ... noIndex />`; os eventos de analytics da Área do Cliente (`src/lib/analytics.ts:25-28` — `customer_access_requested`, `customer_history_viewed`, `customer_quote_repeated`, `customer_adjustment_requested`, `customer_proposal_opened`) só carregam `method`/`result_count`/`item_count`/`version`, nunca e-mail ou protocolo.
- 31.1/31.2/31.7/31.8: são ações de teste manual (enviar contato/orçamento real, criar 2 contas, etc.) — não há como executá-las nesta sessão somente-leitura; NÃO VERIFICADO quanto à execução, mas os mecanismos que elas testam (RPC, RLS por `auth.uid()`, `email_confirmed_at`) estão implementados (itens 7, 13, 29).

### 32. Secret keys modernas bypassam RLS e ficam só nas Functions; `site_private` fora da Data API
**Estado:** IMPLEMENTADO.
**Evidência:** `site-supabase/supabase/config.toml:6` — `schemas = ["public", "graphql_public"]` (a Data API exposta não inclui `site_private`); as credenciais `sb_secret_...`/JWT só são lidas em `api/_lib/siteDatabase.ts` (código server-side, nunca em `src/`).

### 33. Dois regimes de RPC (servidor vs. Área do Cliente) com os exemplos e linhas citados
**Estado:** IMPLEMENTADO — citações de linha conferem exatamente.
**Evidência:**
- `purge_site_admin_audit_logs`: `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql:603-604` — `revoke all ... from public, anon, authenticated` (603) / `grant execute ... to site_api, service_role` (604). Confere com o documento.
- `claim_my_quote_requests`, `get_my_quote_requests`, `get_my_quote_request`, `get_my_proposal_document`: `20260909180000_create_customer_quote_portal.sql:389-392` — as 4 linhas de `grant execute ... to authenticated, service_role`. Confere exatamente.
- `request_my_quote_adjustment`: `20260910130000_customer_adjustments_and_preferences.sql:110` — `grant execute ... to authenticated, service_role`. Confere.

## Divergências

- **Item 18** — "O repositório tem hoje 69 migrations" está desatualizado: hoje são 77 (local e remoto, snapshot no mesmo HEAD `3a436b1`). O próprio texto já se qualifica como "registro de 16/09/2026", mas a frase, lida fora desse contexto, afirma um número que não é mais verdade.

## Não verificado (e por quê)

- Itens 16, 17, 21, 23, 24 (ensaio pontual), 25 (dry-run pontual) — eventos datados do passado (normalização de ID, reconciliação, validações remotas, limpeza de dados sintéticos, ensaios transacionais específicos) sem log de auditoria do Supabase acessível nesta sessão para reabrir.
- Item 20 — variáveis efetivamente setadas na Vercel: Vercel management não está acessível nesta sessão (NÃO VERIFICADO — estado remoto).
- Itens 22, 28, 29 — configuração do painel Supabase Auth (senha mínima do servidor, allowlist de redirects, exigência de confirmação de e-mail no cadastro): Supabase management não está acessível nesta sessão para o projeto isolado além do que o snapshot `origin/contexto` publica; o snapshot não cobre política de senha nem allowlist de redirect do Auth.
- Item 31.1/31.2/31.7/31.8 — passos do checklist de validação pós-deploy que exigem uma execução real (enviar contato/orçamento de teste, criar duas contas) — não executados nesta sessão somente-leitura.

## PRs abertas no momento da auditoria (não contam como implementado)

`gh`/MCP GitHub (leitura) em 29/11/2026: apenas **#259** (`feat: alerta comercial também para ajuste pedido pelo titular (PF-01)`, Regra 8 — DDL em banco isolado, aguardando aval do dono) e **#260** (`feat(ficha): limites reais do item na ficha do produto`) estão abertas. Nenhuma das duas toca `docs/SITE_SUPABASE_SETUP.md` nem altera o fluxo descrito nesta auditoria. #212 e #213 não aparecem na listagem de PRs abertas — já fechadas/mergeadas (fazem parte do intervalo `a9dab6d..HEAD`).
