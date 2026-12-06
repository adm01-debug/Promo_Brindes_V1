# Auditoria — Superfície de API e rotas (29/11/2026)

> Reverificação "planejado × implementado" no `main`, modalidade **superfície de API e rotas**.
> Repo `adm01-debug/Promo_Brindes_V1`, HEAD `3a436b1` (origin/main, 28/11/2026). Base da auditoria anterior: `a9dab6d` (20/11),
> ver `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`. Esta auditoria releu o código — o documento de 20/11 e a
> seção "Reverificação de 28/11" não foram tratados como prova.

## Método

- Cruzamento manual: `vercel.json` (`rewrites`, `crons`, `headers`, `functions`) × os 16 arquivos de `api/*.ts`.
- Para cada `api/*.ts`: busca de handler, verificação de método (`405`+`Allow`), autenticação (`CRON_SECRET`/assinatura de webhook), rate limit (`429`) e mapeamento para `tests/api/*.test.ts` (import do handler).
- Rotas de `src/App.tsx` × `page=` de `vercel.json`/`api/site-page.ts` × `api/sitemap.ts` × `api/_lib/curatedPagePreviews.ts` × `api/not-found.ts`.
- RPCs: `grep -rhoE "rpc/[a-z_]+|\.rpc\('[a-z_]+'" api/ src/ shared/` (44 nomes distintos) cruzado com `git show origin/contexto:docs/contexto/supabase/functions.md` (banco real aplicado).
- Códigos HTTP declarados em `docs/DATABASE_FUNCTION_CONTRACTS.md` cruzados com o código real de cada `api/*.ts`.
- PRs abertas: `github_graphql` (MCP `GITHUB - MCP - FOREVER`), estado de #212/#213/#259.

## Achados

### 1. `vercel.json` × `api/*.ts` — rewrites, crons e bloco `functions` cobrem exatamente os 16 arquivos
- **Estado:** IMPLEMENTADO
- **Evidência:** os 16 arquivos de `api/*.ts` (`briefing-assets`, `commercial-alerts`, `contact-requests`, `cron-watchdog`, `customer-proposals`, `health`, `not-found`, `notification-events-resend`, `notification-events-whatsapp`, `notifications`, `product-page`, `quote-requests`, `retention`, `shared-selections`, `site-page`, `sitemap`) aparecem 1:1 no bloco `functions` de `vercel.json:12-29`. Os 4 `crons` (`vercel.json:6-11`) apontam para endpoints existentes (`retention`, `notifications`, `commercial-alerts`, `cron-watchdog`). As 19 entradas de `rewrites` (`vercel.json:30-50`), incluindo as novas `/admin/orcamentos` (`vercel.json:49`) e o catch-all `/:path(...)` → `/api/not-found` (`vercel.json:50`), resolvem para handlers existentes (`api/site-page.ts`, `api/product-page.ts`, `api/sitemap.ts`, `api/not-found.ts`).
- **Quem:** —

### 2. Cada `api/*.ts` tem teste próprio em `tests/api/`, incluindo `not-found.ts`
- **Estado:** IMPLEMENTADO
- **Evidência:** 15 dos 16 handlers são importados diretamente por um `tests/api/*.test.ts` homônimo ou claramente dedicado (`briefing-assets`, `commercial-alerts` via `commercial-alerts-cron.test.ts:2`, `cron-watchdog`, `customer-proposals`, `health`, `notification-events-resend`, `notification-events-whatsapp`, `notifications`, `product-page` (+`product-page-alert`, `product-page-shell-alert`), `retention`, `shared-selections`, `site-page`, `sitemap`). `contact-requests.ts`/`quote-requests.ts` são importados juntos por `tests/api/lead-requests.test.ts:3-4` (ambos usam `handleLeadRequest` de `api/_lib/leadHandler.ts`). `not-found.ts` não tem arquivo próprio, mas é importado e exercitado em `tests/api/product-page.test.ts:3,101`. `tests/api/maxDuration.test.ts` testa adicionalmente, para os 16 arquivos, que o `maxDuration` declarado em `vercel.json` é maior que a soma dos timeouts internos de cada um (`tests/api/maxDuration.test.ts:39-128`).
- **Quem:** —

### 3. Rotas de `src/App.tsx` × `api/site-page.ts` × `api/sitemap.ts` × `api/_lib/curatedPagePreviews.ts` × `api/not-found.ts` — consistentes, incluindo `/admin/orcamentos`
- **Estado:** IMPLEMENTADO
- **Evidência:** as 17 rotas de `<Route>` em `src/App.tsx:111-128` (incluindo `/admin/orcamentos` → `BackofficePage`, `src/App.tsx:128`) têm rewrite correspondente em `vercel.json` para o SSR shell certo. `api/site-page.ts:30-44` declara o mapa `pages` com as 15 chaves usadas pelos `page=` de `vercel.json` (`catalogo`, `catalogos`, `montarKit`, `datas`, `sobre`, `contato`, `privacidade`, `orcamento`, `compartilhada`, `entrar`, `confirmar`, `senha`, `conta`, `detalheOrcamento`, `backoffice`), todas com `noIndex: true` nas que têm o header `X-Robots-Tag` correspondente em `vercel.json:52-84` (`/minha-conta`, `/minha-conta/(.*)`, `/admin/orcamentos`, `/entrar`, `/auth/confirm`, `/definir-senha`, `/orcamento`, `/selecoes/compartilhada`). `api/site-page.ts:72-91` resolve `page=catalogos&colecao=` e `page=datas&data=` usando `api/_lib/curatedPagePreviews.ts:6,10`, a mesma fonte que `api/sitemap.ts:136-137,168-173` usa para gerar as URLs do sitemap — não há duas fontes divergentes de coleções/ocasiões. Página desconhecida: `api/site-page.ts:124-126` retorna `status 404` com `notFoundMetadata()` (`api/site-page.ts:104-111`), e `api/not-found.ts` (rota catch-all de `vercel.json:50`, espelhando o `<Route path="*">` de `src/App.tsx:129`) usa o mesmo shell — verificado em `tests/api/product-page.test.ts:3,101`.
- **Quem:** —

### 4. Todas as RPCs chamadas por `api/`/`src/` existem no banco isolado aplicado (snapshot `origin/contexto`)
- **Estado:** IMPLEMENTADO
- **Evidência:** 44 nomes de RPC distintos encontrados em `api/`, `src/`, `shared/` (chamadas via `supabase.rpc('...')` no cliente e via `fetch(.../rest/v1/rpc/...)` no backend — ex. `api/_lib/siteDatabase.ts:177`, `api/customer-proposals.ts:103`, `api/briefing-assets.ts:157`). Todos os 44 aparecem em `git show origin/contexto:docs/contexto/supabase/functions.md` (coluna "função" da tabela de inventário real do banco, regerada há ~1h no momento desta auditoria). Nenhuma RPC chamada pelo código está ausente do ledger — não há caso de "código pronto, não aplicado" nesta modalidade.
- **Quem:** —

### 5. Códigos HTTP de cada endpoint batem com `docs/DATABASE_FUNCTION_CONTRACTS.md`
- **Estado:** IMPLEMENTADO
- **Evidência:** amostra verificada linha a linha — `rate_limit_exceeded`→429 e `client_request_id_conflict`→409 tratados em `api/_lib/leadHandler.ts`/`siteDatabase.ts` (contrato linha 23-24); `invalid_notification_provider_event_input`→500 `apply_failed` em `api/notification-events-resend.ts:116` e `api/notification-events-whatsapp.ts:158` (contrato linha 44); `invalid_retention_batch_size`/`invalid_site_storage_retention_input`→503 `retention_unavailable` em `api/retention.ts:286` (contrato linhas 50,53,58,70,79,81); `not_a_site_operator`→403 tratado no cliente por `src/lib/commercialBackofficeContract.ts:473-477,501` (contrato linha 82, fluxo de back-office não passa por `api/*.ts`, é RPC direta do navegador). Webhooks: assinatura inválida→401 `invalid_signature`, corpo malformado→400 `invalid_json`/`invalid_payload`, payload grande→413, não configurado→503, falha na RPC→500 `apply_failed` — presentes e testados em `api/notification-events-resend.ts:56-116` e `api/notification-events-whatsapp.ts:80-167` (`tests/api/notification-events-resend.test.ts`, `tests/api/notification-events-whatsapp.test.ts`, `tests/api/webhookSignature.test.ts`).
- **Quem:** —

### 6. Crons (`/api/retention`, `/api/notifications`, `/api/commercial-alerts`, `/api/cron-watchdog`) exigem `CRON_SECRET` e devolvem 401 sem ele
- **Estado:** IMPLEMENTADO
- **Evidência:** os 4 handlers comparam `Authorization: Bearer <CRON_SECRET>` com comparação de buffers (`matchesCronSecret`/`matchesSecret`) antes de qualquer trabalho — `api/retention.ts:33-35,267`, `api/notifications.ts:100-102,680-682`, `api/commercial-alerts.ts:36-38,75-77`, `api/cron-watchdog.ts:15-17,41-43` — todos retornam `401 unauthorized` se o segredo não bate ou tem menos de 32 caracteres.
- **Quem:** —

### 7. `notification-events-resend.ts`/`-whatsapp.ts` respondem 405 sem o header `Allow` — inconsistência com os outros 7 endpoints POST-only
- **Estado:** DIVERGÊNCIA
- **Evidência:** `api/_lib/leadHandler.ts:94-95`, `api/briefing-assets.ts:93-94`, `api/customer-proposals.ts:71-72`, `api/shared-selections.ts:55-56` e os 4 crons (`api/commercial-alerts.ts:68-69`, `api/cron-watchdog.ts:37-38`, `api/retention.ts:260-261`, `api/notifications.ts:676-677`) chamam `response.setHeader('Allow', '<método>')` antes do `405`. `api/notification-events-resend.ts:56` e `api/notification-events-whatsapp.ts:167` retornam `405` via `json(405, { error: 'method_not_allowed' })` sem nenhum `Allow` — a função `json()` local (`notification-events-resend.ts:50`, `notification-events-whatsapp.ts:57`) não aceita esse header. Não quebra nenhum teste existente porque nenhum teste afirma a presença do `Allow` nesses dois arquivos.
- **Falta:** adicionar `Allow: POST` nas duas respostas 405 (ou ao `json()` compartilhado), por consistência com o restante da API.
- **Quem:** ENG

### 8. PR #259 (PF-01) continua aberta e toca 4 arquivos de `api/` — nada nela conta como implementado
- **Estado:** BLOQUEADO (dono — regra 8, DDL em produção)
- **Evidência:** `github_graphql` (state=OPEN) lista a PR #259 "feat: alerta comercial tambem para ajuste pedido pelo titular (PF-01)" tocando `api/commercial-alerts.ts`, `api/notifications.ts`, `api/_lib/leadHandler.ts`, `api/_lib/commercialTeamAlerts.ts` e uma migration (`20261128160000_add_commercial_team_adjustment_alert.sql`). No `main` atual (`a9dab6d..HEAD`), nenhum desses 4 arquivos tem código de alerta para `request_kind = 'adjustment'`; a migration da PR não está em `site-supabase/supabase/migrations/` do `main`. #212 e #213 (citadas no brief) já estão `MERGED` — não há mais nada pendente delas.
- **Ref. anterior:** PF-01
- **Quem:** DONO

## Divergências

1. `api/notification-events-resend.ts` e `api/notification-events-whatsapp.ts` não enviam `Allow` no `405`, diferente dos outros 7 endpoints que checam método (achado 7).

## Não verificado

1. Se os webhooks de produção (Resend, WhatsApp Cloud API) de fato reenviam em `500`/`401` como o código espera — comportamento só observável em logs de produção da Vercel, não acessível nesta sessão.
2. Valor real de `CRON_SECRET` na Vercel e se os 4 crons de produção efetivamente recebem `Authorization` — sem MCP de gestão da Vercel nesta sessão (mesma lacuna já registrada em `docs/AUDITORIA_FLAGS_ENV_20261129.md`, achado 2 "não verificado").

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código; nenhum arquivo do código-fonte foi alterado por esta auditoria.
