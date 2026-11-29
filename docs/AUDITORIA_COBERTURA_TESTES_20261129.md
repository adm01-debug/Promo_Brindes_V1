# Auditoria de cobertura de testes por camada — 29/11/2026

Repo `adm01-debug/Promo_Brindes_V1`, HEAD `3a436b1` (`origin/main`, 28/11/2026). Baseline da
auditoria anterior: `a9dab6d` (20/11/2026), 46 commits depois (PRs #211–#258). Releitura cética
de código, sem usar `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` nem a seção
"Reverificação de 28/11" dele como prova — cada item abaixo cita arquivo:linha do próprio código
ou dos próprios testes.

Modalidade: (a) e2e × rotas/fluxos, (b) `tests/api` × `api/*.ts`/`api/_lib/*.ts`, (c) pgTAP ×
funções SQL, (d) `tests/*.node.mjs` × `scripts/*.mjs`, (e) `src/**/*.test.*` × módulos/componentes
novos desde `a9dab6d`, (f) `docs/MATRIZ_RISCO_CAMADA_TESTE.md`, (g) `playwright.config.ts`.

## Itens

### 1. Back-office comercial (`/admin/orcamentos`) sem teste em nenhuma camada de front-end — PARCIAL
- **Fonte**: `src/pages/BackofficePage.tsx` (901 linhas, novo desde `a9dab6d`), `src/lib/commercialBackoffice.ts` (142 linhas, novo), `src/App.tsx:128` (rota).
- **Evidência**: `git diff --name-status a9dab6d HEAD -- 'src/**'` lista `BackofficePage.tsx` e `commercialBackoffice.ts` como `A` (adicionados), sem nenhum `*.test.*` junto. Busca negativa com 4 termos (`BackofficePage`, `commercialBackoffice`, `admin/orcamentos`, `back-office`) em `src/`, `tests/`, `e2e/` não retorna nenhum arquivo de teste. Nenhum `e2e/*.spec.ts` navega para `/admin/orcamentos` (`grep -n "goto(" e2e/*.spec.ts` não tem a rota). As RPCs que o back-office chama têm pgTAP (`commercial_backoffice.test.sql`, `commercial_backoffice_flow.test.sql`), mas a tela — publicar proposta, mudar status, responder ajuste, paginar a fila — não roda em nenhum teste automatizado.
- **O que falta**: `src/pages/BackofficePage.test.tsx` cobrindo os estados de carregamento/erro/vazio e as ações de escrita (mock de `commercialBackoffice.ts`); um `e2e/backoffice.spec.ts` (ou caso dentro de `smoke.spec.ts`) que abra `/admin/orcamentos`, interceite as RPCs via `page.route` e exercite publicar/alterar status.
- **ref_anterior**: PF-03 (doc anterior marca a *feature* como IMPLEMENTADA; não aponta a lacuna de teste de UI — achado novo desta auditoria).
- **quem**: ENG · **área**: src (unit) + e2e

### 2. `src/components/ProductApplications.tsx` sem teste de componente — PARCIAL
- **Fonte**: `src/components/ProductApplications.tsx` (43 linhas, novo desde `a9dab6d`).
- **Evidência**: `git diff --name-status a9dab6d HEAD` marca o arquivo como `A`; `src/lib/productApplications.ts` (a lógica) tem `productApplications.test.ts`, mas o componente React que renderiza a seção "por que este produto" em `ProductPage.tsx` não tem `ProductApplications.test.tsx` nem é citado em nenhum teste (`grep -rln "ProductApplications" src/ tests/ e2e/` só acha o próprio par `.tsx`/lib).
- **O que falta**: teste de render do componente (props vazias, 1 e N aplicações, rótulo editorial vs. determinístico).
- **ref_anterior**: PF-45 (doc anterior cita os dois arquivos como evidência de IMPLEMENTADO, sem notar que só o lib tem teste — achado novo).
- **quem**: ENG · **área**: src (unit)

### 3. `src/pages/SetPasswordPage.tsx` sem teste em nenhuma camada — NÃO INICIADO
- **Fonte**: `src/pages/SetPasswordPage.tsx`, rota `/definir-senha` (`src/App.tsx`).
- **Evidência**: busca negativa com 4 termos (`SetPasswordPage`, `definir-senha`, `SetPassword`, `set-password`) em `src/`, `tests/`, `e2e/` só acha o próprio `SetPasswordPage.tsx` e a linha de rota em `App.tsx`. Nenhum `e2e/*.spec.ts` navega para `/definir-senha` (confirmado por grep de todos os `goto(...)` dos 6 specs). Não é mudança recente — pré-existe `a9dab6d` — mas nunca foi coberta.
- **O que falta**: `src/pages/SetPasswordPage.test.tsx` (sucesso, senha fraca, token expirado) e um caso e2e no fluxo de primeiro acesso.
- **ref_anterior**: (vazio — não localizado no documento de 20/11).
- **quem**: ENG · **área**: src (unit) + e2e

### 4. `scripts/generate-social-cards.mjs` sem teste próprio; comentário no código superestima a rede de segurança — DIVERGÊNCIA
- **Fonte**: `scripts/generate-social-cards.mjs:1-4` (comentário), `tests/api/site-page.test.ts:140,150,156`.
- **Evidência**: o script é novo desde `a9dab6d` (`git diff --name-status` → `A`) e seu próprio comentário diz "o teste `tests/api/site-page.test.ts` falha se um id ficar sem arquivo em `public/images/og`". Checado: aquele teste só confere que a URL da imagem aparece como string na tag `<meta>` do HTML gerado (`expect(...).toContain('.../images/og/....png')`); não há nenhuma verificação de que o arquivo PNG existe de fato em disco (`grep -rn "images/og" tests/` não acha `existsSync`/`stat` algum fora do próprio script). Não existe `tests/generate-social-cards.node.mjs`. Se o script falhar ou um id mudar sem regenerar a imagem, nenhum teste detecta — ao contrário do que o comentário promete.
- **O que falta**: corrigir o comentário (ou, melhor, criar o teste que ele descreve: checar `existsSync` de cada arquivo esperado em `public/images/og`, ou rodar o script e comparar hash).
- **ref_anterior**: vazio.
- **quem**: ENG · **área**: scripts/tests (ferramenta)

### 5. `api/_lib/observability.ts` e `api/_lib/siteOrigin.ts` sem teste dedicado — PARCIAL
- **Fonte**: `api/_lib/observability.ts` (23 linhas: `createCorrelationId`, `errorClass`, `logServerError`, `logServerWarning`), `api/_lib/siteOrigin.ts` (17 linhas: `allowedSiteOrigins`).
- **Evidência**: busca negativa com os 4 nomes de função exportados de cada arquivo (`createCorrelationId`, `logServerError`, `logServerWarning`, `allowedSiteOrigins`) em `tests/` não acha nenhum teste que os chame diretamente (só `errorClass` aparece, de passagem, como valor de string em `tests/api/operationalAlerts.test.ts:22` e `tests/api/lead-requests.test.ts:723` — não é teste da função). Ambos os módulos são usados por quase todo handler de `api/*.ts`, então o caminho feliz é exercitado indiretamente pelos testes de handler, mas nenhum teste cobre, por exemplo, `allowedSiteOrigins()` com `VERCEL_ENV=preview` e host inválido, ou `errorClass` com um erro que não é `instanceof Error`.
- **O que falta**: `tests/api/observability.test.ts` e um teste direto de `allowedSiteOrigins` com as combinações de `VERCEL_ENV`/`SITE_PUBLIC_ORIGIN`.
- **ref_anterior**: vazio.
- **quem**: ENG · **área**: tests/api

### 6. pgTAP não verifica o conteúdo do texto da mensagem na exportação do titular (F-05) — PARCIAL
- **Fonte**: `site-supabase/supabase/migrations/20261122080000_include_message_text_in_export.sql` (nova desde `a9dab6d`), `site-supabase/supabase/tests/database/titular_lgpd_rights.test.sql:142`.
- **Evidência**: a migration muda `export_my_data()` para incluir o texto da resposta da equipe (campo `description`) nos eventos exportados. O único teste que toca o evento exportado é `titular_lgpd_rights.test.sql:142`: `select is(jsonb_array_length(... -> 'events'), 1, ...)` — confere só a contagem, não o conteúdo do texto. `customer_message_events.test.sql:172` confere `title`/texto, mas na RPC `get_my_quote_request`, não em `export_my_data()`. Nenhum `select is((export_my_data() #>> '{quotes,0,events,0,description}'), ...)` existe.
- **O que falta**: assert de conteúdo do campo de texto do evento dentro de `export_my_data()`.
- **ref_anterior**: vazio.
- **quem**: ENG · **área**: pgTAP

### 7. Alerta operacional (cron/fila) continua sem destino de fallback quando `OPERATIONS_ALERT_WEBHOOK_URL` não está configurada — PARCIAL
- **Fonte**: `api/_lib/operationalAlerts.ts:5-9,17-19` (sem fallback — retorna `false` em silêncio), `api/_lib/commercialTeamAlerts.ts:29-36,210-245` (ganhou fallback por e-mail em F-01/#254).
- **Evidência**: PR #254 (`05855d6`, F-01) deu fallback de e-mail só para o alerta comercial (`commercialTeamAlerts.ts`). `operationalAlerts.ts` — usado por `notification_cron_failed`, `cron_watchdog_unhealthy`, `cron_watchdog_failed`, `public_catalog_unavailable` etc. — não mudou: `sendOperationalAlert()` continua devolvendo `false` sem alternativa quando não há webhook (`tests/api/operationalAlerts.test.ts:7` testa exatamente esse comportamento como esperado). Isso é o vazio nº3 de `docs/MATRIZ_RISCO_CAMADA_TESTE.md` ("alerta de fila sem destino configurado") — fechado só pela metade.
- **O que falta**: decidir se o alerta operacional também recebe fallback por e-mail (ou aceitar o risco e atualizar o doc). Nenhum teste cobre "ninguém é avisado" como cenário de risco, só como comportamento esperado da função isolada.
- **ref_anterior**: PF-103 / NOVO-DOC-03 (vazio nº3 da matriz, já citado no doc de 20/11).
- **quem**: DONO (decidir se vale o mesmo fallback do alerta comercial) · **área**: api/_lib + pgTAP/tests/api

### 8. `docs/MATRIZ_RISCO_CAMADA_TESTE.md` com contagens de arquivos desatualizadas nas 6 linhas da tabela — DIVERGÊNCIA
- **Fonte**: `docs/MATRIZ_RISCO_CAMADA_TESTE.md:13-18`, documento sem nenhum commit desde `aff11ee` (#205, 18/11) — confirmado por `git log --oneline -- docs/MATRIZ_RISCO_CAMADA_TESTE.md`.
- **Evidência** (contagem real em HEAD vs. o que o doc afirma):
  - Unitário (Vitest): doc diz "53 arquivos"; `find src -name "*.test.ts*" | wc -l` = 59.
  - Função serverless: doc diz "20 arquivos"; `find tests/api -name "*.test.ts" | wc -l` = 23.
  - Ferramenta (`node --test`): doc diz "23 arquivos"; `find tests -maxdepth 1 -name "*.node.mjs" | wc -l` = 27.
  - Banco (pgTAP): doc diz "29 arquivos"; `find site-supabase/supabase/tests/database -name "*.test.sql" | wc -l` = 38.
  - Navegador (Playwright): doc diz "3 arquivos"; `find e2e -name "*.spec.ts" | wc -l` = 6.
- **O que falta**: atualizar a tabela (e, idealmente, automatizar a contagem para não repetir o mesmo apodrecimento).
- **ref_anterior**: PF-103 / NOVO-DOC-03 (o doc de 20/11 já apontava "diz 3 specs; são 6" e pediu para realinhar `MATRIZ_RISCO_CAMADA_TESTE.md` — 46 commits depois, o documento continua sem nenhum commit próprio e o mesmo "3 arquivos" permanece na tabela).
- **quem**: ENG · **área**: docs

### 9. `docs/MATRIZ_RISCO_CAMADA_TESTE.md`, vazio nº1 ("anexo do briefing sem e2e") descreve um estado que o próprio código já corrigiu antes do documento existir — DIVERGÊNCIA
- **Fonte**: `docs/MATRIZ_RISCO_CAMADA_TESTE.md:32,45-47` (linha 32: "**nenhum e2e**: ... zero arquivos"), `e2e/briefing-upload.spec.ts`.
- **Evidência**: `git log --oneline -- e2e/briefing-upload.spec.ts` → `a1aeeed` (#206, 18/11/2026), mesmo dia e imediatamente depois do commit que criou o doc (`aff11ee`, #205). `git merge-base --is-ancestor a1aeeed a9dab6d` confirma que o spec já existia antes até da baseline de 20/11. O próprio `e2e/briefing-upload.spec.ts:1-7` se identifica como a correção desse vazio nº1. O doc nunca foi atualizado para refletir isso (mesmo commit único #205, ver item 8).
- **O que falta**: remover/atualizar o vazio nº1 da seção "Leitura honesta dos vazios".
- **ref_anterior**: PF-103 / NOVO-DOC-03 (doc de 20/11 já tinha notado isso — "3 vazios fechados (#199/#201/#206)" — e mesmo assim o arquivo `MATRIZ_RISCO_CAMADA_TESTE.md` continua com o texto antigo 9 dias e 46 commits depois).
- **quem**: ENG · **área**: docs

### 10. `playwright.config.ts` roda a suíte e2e com flags de feature forçadas em `true`, diferentes do padrão declarado em `.env.example` — PARCIAL
- **Fonte**: `playwright.config.ts:21` (`VITE_CUSTOMER_ADJUSTMENTS_ENABLED=true VITE_QUOTE_DECISION_GROUPS_ENABLED=true VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED=true`), `.env.example:33,35,38` (as mesmas três com `=false`).
- **Evidência**: linha a linha, confirmado hoje em HEAD `3a436b1` — o `webServer.command` do Playwright sobrescreve as três flags para `true` antes de buildar o app que o e2e testa; `.env.example` documenta `false` como padrão. Se a Vercel de produção também estiver com essas flags em `false` (não verificável por este agente — sem acesso de gestão à Vercel), todo o e2e está exercitando um app com comportamento que o cliente real nunca vê, e o comportamento com as flags desligadas não roda em navegador em lugar nenhum.
- **O que falta**: decidir e documentar o valor real das flags na Vercel; se forem `false` em produção, o e2e precisa de um projeto/variante que rode com as flags no valor real (ou o time aceita o risco e deixa isso explícito, não implícito).
- **Estado remoto Vercel**: NÃO VERIFICADO (gestão da Vercel não está acessível a este agente; só leitura de código).
- **ref_anterior**: PF-101 (doc de 20/11 já apontava exatamente isso: "Flags off; função serverless real" citando `playwright.config.ts:21`) — mesma linha, sem mudança nos 46 commits.
- **quem**: DONO (decisão de produto/config de ambiente) · **área**: playwright config

## Divergências (resumo)
- Item 4: comentário de `scripts/generate-social-cards.mjs` descreve uma rede de segurança de teste que não existe.
- Item 8: `docs/MATRIZ_RISCO_CAMADA_TESTE.md` com as 6 contagens da tabela desatualizadas.
- Item 9: vazio nº1 da mesma matriz descreve um gap que o código já tinha fechado antes de o próprio documento nascer.

## Não verificado
- Valor real das flags `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`/`VITE_QUOTE_DECISION_GROUPS_ENABLED`/`VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` e de `OPERATIONS_ALERT_WEBHOOK_URL`/`COMMERCIAL_TEAM_WEBHOOK_URL` na Vercel de produção — gestão da Vercel não está acessível a este agente.
- Execução real da suíte `cross-browser` (Firefox/WebKit) neste container — só Chromium está disponível localmente; depende do CI.

---
Gerado por agente de IA (reverificação de cobertura de testes por camada, modalidade do `BRIEF2.md`). PT-BR.
