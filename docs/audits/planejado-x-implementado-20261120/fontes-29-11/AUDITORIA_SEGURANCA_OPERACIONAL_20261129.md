# Auditoria — segurança operacional no código (29/11/2026)

> Reverificação "planejado × implementado" focada em segurança operacional, lida contra o código no
> HEAD atual (base solicitada: `main` `3a436b1`, origin/main 28/11/2026; esta sessão herdou um checkout
> local já avançado por outras reverificações paralelas do mesmo lote — commits locais citados abaixo
> onde relevante). Escopo: CSP/headers em `vercel.json`, rate limit por endpoint, `webhookSignature.ts`,
> comparação timing-safe de `CRON_SECRET` em todos os crons, autorização do back-office `/admin`,
> `api/_lib/siteDatabase.ts` (service_role × site_api), validação de upload, sanitização em
> `pageShell.ts`, `npm audit`. Somente leitura: nenhum arquivo de código, migration, secret ou
> configuração remota foi alterado por esta auditoria — só este documento foi adicionado.
> Vercel e Supabase management não são acessíveis a esta sessão; GitHub lido via MCP
> `GITHUB - MCP - FOREVER` (read-only).

## Resumo

| Estado | Qtde |
|---|---|
| IMPLEMENTADO | 8 |
| PARCIAL | 2 |
| PARCIAL-VALIDAÇÃO | 1 |
| DIVERGÊNCIA | 1 |

## Itens

### 1. Cabeçalhos defensivos e CSP — `vercel.json`

**Estado:** IMPLEMENTADO (com ressalva de allowlist)

**Evidência:** `vercel.json:86-94` aplica em `/(.*)`: `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva,
`X-Frame-Options: DENY`, `Strict-Transport-Security` com `includeSubDomains`, e
`Content-Security-Policy` já em modo **enforcing** (não Report-Only): `default-src 'self'`,
`script-src 'self'` (sem `unsafe-inline`/`unsafe-eval`), `object-src 'none'`,
`frame-ancestors 'none'`, `form-action 'self'`, `connect-src` restrito às 2 origens Supabase do
projeto + Vercel Insights. A CSP foi introduzida no commit `70bf612` (09/09/2026).

**O que falta:** `img-src 'self' https: data:` aceita **qualquer** host HTTPS para imagens, não uma
allowlist dos fornecedores do catálogo. Isso é exatamente o risco que `docs/AUDIT_REPORT_20260908.md:70`
(datado de 08/09/2026, um dia antes da CSP entrar) apontava como motivo para começar em Report-Only
("aplicar uma allowlist incompleta agora poderia esconder produtos de fornecedores"): o código seguiu
direto para enforcing, mas resolveu o problema abrindo `https:` em vez de restringir — reduz a CSP como
mitigação de XSS via `<img>` (não mitiga script, que segue `'self'`). Não é regressão nova, é um
trade-off já tomado; hoje seria possível reduzir o escopo de `img-src` sem quebrar fornecedores,
revisitando a allowlist.

**ref_anterior:** — (não listado por PF-número na auditoria de 20/11; o P2 do `AUDIT_REPORT_20260908.md`
é anterior até à base de 20/11).

**Quem:** ENG.

---

### 2. Rate limit — orçamento e contato (leads)

**Estado:** IMPLEMENTADO

**Evidência:** `api/_lib/siteDatabase.ts:199-200` (preflight) e `:251-252` (persistência) tratam
`rate_limit_exceeded` devolvido pelas RPCs `create_site_quote_request`/`create_site_contact_request`
como HTTP 429; chamado por `api/quote-requests.ts` e `api/contact-requests.ts` via
`api/_lib/leadHandler.ts:persistLead`. Migration de origem:
`site-supabase/supabase/migrations/20261001130320_preflight_lead_rate_limit.sql`.

**O que falta:** nada.

**ref_anterior:** —

**Quem:** —

---

### 3. Rate limit — seleção compartilhada

**Estado:** IMPLEMENTADO

**Evidência:** `api/_lib/sharedSelections.ts:101-102` trata `shared_selection_rate_limit_exceeded` como
429. `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:192` (PF-82) já citava o pgTAP que prova o
bloqueio do 121º acesso (`storage_authenticated_rls.test.sql`, 43 asserções).

**O que falta:** nada.

**ref_anterior:** PF-82 (IMPLEMENTADO em 20/11, confirmado hoje).

**Quem:** —

---

### 4. Rate limit — download de proposta e verificação de briefing asset

**Estado:** IMPLEMENTADO

**Evidência:** `api/customer-proposals.ts:114-119` (30 downloads/15min via
`site_private.consume_rate_limit`, RPC devolve `rate_limit_exceeded` → 429) e
`api/briefing-assets.ts:128-129` (mesmo padrão na verificação de asset).

**O que falta:** nada.

**ref_anterior:** —

**Quem:** —

---

### 5. Rate limit — endpoints sem limite de aplicação

**Estado:** PARCIAL (mitigado por cache, sem bug de segurança comprovado)

**Evidência:** `api/health.ts`, `api/sitemap.ts`, `api/not-found.ts`, `api/product-page.ts` e
`api/site-page.ts` não chamam nenhuma rotina de rate limit. As 3 últimas têm `Cache-Control: public,
s-maxage=...` (`site-page.ts:129`, `product-page.ts:114`, `sitemap.ts:130,191`), que absorve picos na
CDN da Vercel antes de chegar à função. `api/health.ts` não consulta o banco (só valida env), custo
desprezível. Os 2 webhooks de notificação (`api/notification-events-resend.ts`,
`api/notification-events-whatsapp.ts`) também não têm rate limit — dependem só da assinatura
(`webhookSignature.ts`); uma enxurrada de tentativas com assinatura inválida não é limitada por IP, só
rejeitada com 401 por chamada (custo de invocação sem teto).

**O que falta:** considerar rate limit por IP nas tentativas de assinatura inválida dos 2 webhooks, se o
custo de invocação vier a importar; hoje não há teto.

**ref_anterior:** —

**Quem:** ENG.

---

### 6. `webhookSignature.ts` — comparação timing-safe

**Estado:** IMPLEMENTADO

**Evidência:** `api/_lib/webhookSignature.ts:9-11` (`safeCompare`) usa `timingSafeEqual` com checagem de
`length` antes da comparação (evita lançar em buffers de tamanho diferente). Usado por
`verifySvixSignature` (Resend, HMAC-SHA256 sobre `id.timestamp.body`, janela de tolerância de 300s,
aceita rotação de chave com múltiplas assinaturas `v1,...`) e `verifyMetaSignature` (WhatsApp Cloud API,
HMAC-SHA256 hex sobre o corpo bruto).

**O que falta:** nada.

**ref_anterior:** —

**Quem:** —

---

### 7. `CRON_SECRET` — comparação timing-safe em todos os crons

**Estado:** IMPLEMENTADO

**Evidência:** `timingSafeEqual` + checagem de `length` idêntica em **todos os 4 crons** de
`vercel.json:6-11`: `api/notifications.ts:103,680-682`, `api/commercial-alerts.ts:39,75-77`,
`api/cron-watchdog.ts:18,41-43`, `api/retention.ts:36,267-269`. Todos exigem `cronSecret.length >= 32`
antes de comparar o header `authorization`, e devolvem 401 em qualquer falha (segredo ausente, curto ou
não batendo).

**O que falta:** nada — inclusive os 2 crons citados explicitamente no pedido
(`cron-watchdog`, `commercial-alerts`) seguem o mesmo padrão dos outros 2.

**ref_anterior:** —

**Quem:** —

---

### 8. Webhooks de notificação — erro de validação da RPC ainda vira 500 e aciona reentrega (residual de PF-09)

**Estado:** DIVERGÊNCIA (bug residual já registrado em 20/11, ainda não corrigido no código)

**Evidência:** `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:109` (PF-09) já registrava: "payload
malformado já dá 400, mas erro da RPC (`invalid_notification_provider_event_input`) ainda vira 500 e o
provedor reentrega", citando `sim (#185 só doc)` — ou seja, só a documentação foi atualizada, não o
handler. Confirmado hoje: em `api/notification-events-resend.ts` (bloco `catch` ao redor da chamada de
`apply_site_notification_provider_event`), **qualquer** erro da RPC — transitório ou de validação
permanente — cai no mesmo `catch` genérico e devolve 500 com o comentário explícito "aqui persistir o
evento É o trabalho — um 500 propositalmente aciona a reentrega em backoff do Svix". O mesmo padrão
existe em `api/notification-events-whatsapp.ts` (`applyStatus` → `'failed'` → 500 no `handlePost`). Nenhum
dos dois distingue um erro de validação (que nunca vai ter sucesso em retry) de uma falha transitória de
banco (que pode).

**O que falta:** diferenciar, na resposta HTTP, um erro de validação permanente da RPC (4xx, sem retry)
de uma falha transitória (5xx, com retry) — por exemplo, inspecionando o código de erro da RPC antes de
decidir o status.

**ref_anterior:** PF-09 (BLOQUEADO + residual em 20/11; código não mudou desde então).

**Quem:** ENG.

---

### 9. Autorização do back-office `/admin/orcamentos`

**Estado:** IMPLEMENTADO no banco · PARCIAL no front (sem guarda de UI)

**Evidência:** a rota `src/App.tsx:128` (`/admin/orcamentos` → `BackofficePage`) não tem nenhum guard de
autenticação client-side — qualquer visitante abre a casca da tela. A autorização real é 100% no banco:
`site_private.commercial_operators` (allowlist, `site-supabase/supabase/migrations/
20261122030000_add_commercial_backoffice_rpcs.sql:35-50`) tem RLS forçada e **zero** grant para
anon/authenticated (só `service_role` escreve); `site_private.assert_site_operator()` (mesma
migration, linhas 90-120) exige `auth.uid()` presente e `is_active` na allowlist, recusando com `42501`
mesmo com JWT válido de cliente autenticado. Todas as RPCs de escrita/leitura do back-office
(`list_site_quote_requests`, `get_site_quote_request`, `update_site_quote_status`,
`reply_site_quote_adjustment`, `publish_site_quote_proposal` e as de F-11/F-12) chamam
`assert_site_operator()` antes de qualquer acesso (linhas 137, 250, 355, 427, 518 da mesma migration, e
equivalentes em `20261122050000`/`20261122060000`). O client `src/lib/commercialBackoffice.ts:7-8`
documenta a decisão: "Nada aqui decide autorização... O front só reage ao 42501."

**O que falta:** o front não redireciona o visitante não autenticado para `/entrar` — defesa em
profundidade de UX, não falha de dados (nenhum dado comercial é exposto sem passar por
`assert_site_operator()`).

**ref_anterior:** PF-03 (back-office, IMPLEMENTADO em 28/11 segundo a reverificação anterior) — este item
cobre especificamente a camada de autorização, não citada por PF-número próprio.

**Quem:** ENG (opcional, baixa severidade).

---

### 10. `api/_lib/siteDatabase.ts` — cutover `service_role` × `site_api` (privilégio mínimo)

**Estado:** PARCIAL-VALIDAÇÃO (código pronto; estado do ambiente de produção não verificável)

**Evidência:** `siteDatabase.ts:18-27` documenta a prioridade: `SITE_SUPABASE_SERVICE_JWT` (role
`site_api`, privilégio mínimo) tem precedência sobre `SITE_SUPABASE_SECRET_KEY` (service_role legado,
acesso a todas as tabelas) quando presente; `getSiteDatabaseConfig():57-60` implementa o fallback.
`isValidServiceCredential():41-55` aceita `sb_secret_...` ou um JWT de 3 segmentos com header `typ:
"JWT"` — não valida assinatura (delega ao gateway Supabase, que devolve 401 visível em caso de segredo
errado). `docs/RUNBOOK_SITE_API_CUTOVER.md` detalha o processo e deixa explícito que a secret key
continua necessária só para exclusão de blobs na Storage API (`api/retention.ts`, já que `site_api` não
tem acesso ao schema `storage` por design).

**O que falta:** confirmar se `SITE_SUPABASE_SERVICE_JWT` está de fato definida na Vercel em produção
(cutover concluído) — Vercel não é acessível a esta sessão; sem ela, o código cai de volta para a
`SITE_SUPABASE_SECRET_KEY` legada automaticamente, sem erro.

**ref_anterior:** PF-73 (privilégio mínimo, PARCIAL em 20/11 — "sem renovação do JWT"; o código de
fallback/priorização em si está pronto, a lacuna é de ambiente/rotação).

**Quem:** DONO (confirmar/rotacionar a variável na Vercel) + ENG (lembrete de renovação do JWT).

---

### 11. Validação de upload — briefing assets

**Estado:** IMPLEMENTADO

**Evidência:** `api/briefing-assets.ts`: tamanho máximo 10 MB (`MAX_ASSET_BYTES`), caminho restrito a
`^[0-9a-f-]{36}/[0-9a-f-]{36}\.(?:png|jpg|webp|pdf)$` (`SAFE_PATH`), origem checada
(`allowedSiteOrigins()`), e verificação de conteúdo por assinatura binária real
(`api/_lib/fileSignatures.ts:matchesDeclaredFileSignature`) contra os primeiros 1024 bytes do objeto já
armazenado (`readStoredSignature`, `Range: bytes=0-1023`) — não confia no `Content-Type` declarado pelo
cliente. PDF é recusado categoricamente em `validateStoredAsset` (`if (candidate.mimeType ===
'application/pdf') return 'invalid'`), com comentário explícito de que fica em quarentena até existir um
parser estrutural isolado. Asset reprovado é removido do metadado (`reject_site_briefing_asset_
verification`) e do Storage (`removeRejectedAsset`).

**O que falta:** nada.

**ref_anterior:** —

**Quem:** —

---

### 12. Sanitização em `api/_lib/pageShell.ts`

**Estado:** IMPLEMENTADO

**Evidência:** `escapeHtml` (`pageShell.ts:13-17`) escapa `& < > ' "` antes de interpolar
`title`/`description`/`canonicalUrl`/`imageUrl` em atributos e texto HTML (cobre quebra de atributo com
aspas simples e duplas). `jsonForScript` (`:23-30`) escapa `< > &` e os separadores de linha Unicode
`U+2028`/`U+2029` antes de embutir JSON-LD dentro de `<script>`, prevenindo breakout de tag e injeção via
separador de linha no JSON.

**O que falta:** nada.

**ref_anterior:** —

**Quem:** —

---

### 13. `npm audit`

**Estado:** IMPLEMENTADO (limpo)

**Evidência:** `npm audit --omit=dev --json` e `npm audit --json` executados nesta sessão (29/11/2026,
sobre o `package-lock.json` do HEAD local) → `{"info":0,"low":0,"moderate":0,"high":0,"critical":0,
"total":0}` em ambos, cobrindo as 25 dependências de produção e as 324 totais (prod+dev+optional+peer).

**O que falta:** nada no momento desta execução; é um estado, não uma garantia permanente — vale
reexecutar a cada dependência nova relevante.

**ref_anterior:** —

**Quem:** —

---

## Divergências entre documentos e código

1. `docs/AUDIT_REPORT_20260908.md:68-70` recomenda que a CSP comece em modo Report-Only até inventariar
   os hosts de imagem dos fornecedores. O código (commit `70bf612`, do dia seguinte) já foi direto para
   enforcing, com `img-src 'self' https: data:` — abriu `https:` genérico em vez de fazer o inventário
   recomendado. Quem ler só o doc concluiria que a CSP ainda não existe; na prática existe, mas com uma
   lacuna diferente da que o doc previa (ver item 1).
2. PF-09 (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:109`) registra a correção do 500/reentrega
   dos webhooks como tendo PR associado (`#185`), mas o próprio texto já qualifica como "só doc" — o
   código no HEAD de hoje confirma que o comportamento não mudou (ver item 8). Não é uma nova
   divergência, é a mesma, ainda sem fechamento de código.

## Não verificado

1. Se `SITE_SUPABASE_SERVICE_JWT`, `RESEND_WEBHOOK_SECRET`, `WHATSAPP_APP_SECRET`, `CRON_SECRET` (com os
   ≥32 caracteres exigidos pelo próprio código) e `COMMERCIAL_TEAM_WEBHOOK_URL`/`_TOKEN` estão de fato
   definidos (e com que valor/rotação) na Vercel de produção — painel da Vercel fora de alcance desta
   sessão (ver item 10).
2. Se o header `Content-Security-Policy` realmente chega ao navegador em produção idêntico ao
   `vercel.json` (sem reescrita por CDN/proxy) — tentativa de `curl` contra `www.promobrindes.com.br`
   nesta sessão foi bloqueada pelo proxy de rede do ambiente (403, "no rule or network setting allows
   this host"); não há outro acesso de rede de saída disponível.
3. Custo/impacto real de uma enxurrada de tentativas de assinatura inválida contra os 2 webhooks (item
   5) — nenhuma medição ao vivo foi feita, só leitura estática do código.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código; nenhum arquivo de
código-fonte, migration, secret, variável ou configuração remota foi alterado por esta auditoria — só
este documento foi adicionado ao repositório.
