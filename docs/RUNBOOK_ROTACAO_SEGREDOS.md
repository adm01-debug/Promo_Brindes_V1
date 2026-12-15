# Runbook — rotação de segredos (Etapa 29)

Escopo: variáveis server-side da Vercel do projeto `Promo_Brindes_V1` e os secrets do
GitHub Actions usados pelo release. Frequência
recomendada: 90 dias, ou imediatamente após qualquer suspeita de vazamento (ex.: um
segredo colado num canal não confiável, um log que capturou um header por engano).

## Garantia já em vigor

Toda comparação de segredo neste código usa `crypto.timingSafeEqual` (direto ou via um
dos quatro helpers equivalentes: `matchesSecret`, `matchesCronSecret`,
`timingSafeStringEqual`, `safeCompare`) — confirmado por auditoria de código em
16/09/2026 e travado por `tests/timing-safe-secret-comparisons.node.mjs` (`npm run
test:timing-safe-secrets`), que falha se uma rota nova comparar um segredo com `===`.

## Ordem segura de rotação (nunca ao contrário: gerar → configurar → validar → revogar)

Cada segredo abaixo é independente; rotacionar um não afeta os outros.

**Redeploy é obrigatório para toda variável da Vercel**: a função lê a variável do
deployment, e um valor novo só vale num deployment novo. Como o deploy Git da Vercel está
desligado, "faça redeploy" aqui significa disparar o `release.yml` na `main`
(`workflow_dispatch`) e esperar o smoke verde — nunca `vercel deploy` à mão.

1. **`CRON_SECRET`** — gere um valor novo (≥ 32 caracteres aleatórios). Configure na
   Vercel e faça redeploy: os quatro crons (`/api/retention`, `/api/notifications`,
   `/api/commercial-alerts`, `/api/cron-watchdog`) comparam o header com o valor do
   deployment, e sem redeploy passam a responder 401. Confirme no próximo ciclo
   (`/api/commercial-alerts`, 5 min, é o mais rápido) que não houve 401 nos logs.
2. **`SITE_REQUEST_HASH_SALT`** — gere um valor novo. **Atenção**: isto muda o hash de
   IP usado no rate limit (`site_private.rate_limit_buckets`, que já é `UNLOGGED` desde
   a Etapa 30 — perder o estado na troca é aceitável, só reseta janelas de rate limit
   em andamento). Configure e faça redeploy.
3. **`RESEND_WEBHOOK_SECRET`** — gere um par novo no painel do Resend (Webhooks),
   configure na Vercel, faça redeploy, **então** revogue o segredo antigo no painel do
   Resend. Confirme com um evento de teste (Resend permite reenviar um webhook de
   teste) que `api/notification-events-resend.ts` aceita a assinatura nova.
4. **`WHATSAPP_APP_SECRET`** — gerar um novo exige rotacionar o App Secret da Meta
   (painel do app > Configurações básicas), que também invalida tokens de outras
   integrações que usem o mesmo app — coordenar antes de rotacionar isoladamente.
5. **`WHATSAPP_WEBHOOK_VERIFY_TOKEN`** — gere um valor novo, configure na Vercel e
   faça redeploy **antes** de atualizar no painel da Meta (o handshake de verificação
   do webhook falha se o valor não bater nos dois lados ao mesmo tempo — janela curta
   de sincronização necessária).
6. **Credencial de serviço do Supabase** (`SITE_SUPABASE_SECRET_KEY` ou
   `SITE_SUPABASE_SERVICE_JWT`) — ver `docs/RUNBOOK_SITE_API_CUTOVER.md`, que já cobre
   a rotação como parte do próprio cutover da Etapa 25.
7. **`COMMERCIAL_TEAM_WEBHOOK_URL` / `COMMERCIAL_TEAM_WEBHOOK_TOKEN`** (alerta de
   orçamento novo, `api/commercial-alerts.ts`) — gere o endpoint/token novo no destino
   do time comercial, configure na Vercel e faça redeploy. Valide com uma **entrega
   confirmada**: envie um orçamento de teste pelo site e confira nos logs da Vercel
   `commercial_alert_completed` com `outcome: 'sent'` (envio na hora) ou
   `commercial_alerts_cron_completed` com `delivered` maior que zero (cron de 5 min), ou o
   job `sent` na fila. Ausência de `commercial_alerts_cron_failed` **não** valida nada:
   esse log só sai quando o claim/RPC falha. Se o destino recusar o valor novo (401/403,
   URL inválida ou não HTTPS), o job fica `failed` (`commercial_webhook_401`, por
   exemplo) ou só registra `commercial_alert_webhook_*`, e o cron ainda termina com
   `commercial_alerts_cron_completed` e responde 200 — nesse caso corrija o valor, sem
   revogar o antigo. Sem orçamento novo o cron reivindica 0 jobs e não testa nada. Só
   **depois** da entrega confirmada revogue o antigo no destino.
8. **`SITE_SUPABASE_DB_URL`** (secret do GitHub Actions, não da Vercel) — string de
   conexão Postgres do projeto isolado `xlzmclcjdncjfdrjxclt`, usada pelo `release.yml`
   para aplicar migrations e pelo job `banco` do `contexto.yml`. Trocar a senha do banco
   no painel do Supabase invalida a antiga na hora, então faça fora de uma janela de
   merge: troque a senha, atualize o secret com a URL nova (o ref precisa continuar
   sendo `xlzmclcjdncjfdrjxclt`; o release recusa qualquer outro) e valide disparando o
   `contexto.yml` (`workflow_dispatch`) — o job `banco` precisa terminar sem o aviso
   "snapshot pulado". Merge feito com o secret desatualizado faz o release falhar antes
   do deploy, sem afetar a produção.
9. **`VERCEL_TOKEN`** (secret do GitHub Actions) — token do time que controla o projeto
   da Vercel; o `release.yml` o usa para capturar o deployment ativo, criar o candidato,
   promover, conferir os aliases e fazer o rollback (o `production-drift.yml` também o
   lê, mas com `continue-on-error`, então não serve de validação). Gere um token novo
   em Vercel → Account Settings → Tokens, com escopo no mesmo time, atualize o secret e
   valide disparando o `release.yml` na `main` (`workflow_dispatch`): o run precisa
   terminar verde, smoke incluído. Só então apague o token antigo na Vercel. Token
   inválido faz o release falhar em "Capture the currently active deployment for
   rollback", antes de qualquer deploy — a produção continua servindo a versão atual.
10. **`SUPABASE_ACCESS_TOKEN`** (secret do GitHub Actions) — PAT da conta do Supabase,
    usado pelo `inventario-estado-semanal.yml`, pelo `database-drift.yml` e pelo
    `secrets-rotation-reminder.yml`. O `release.yml` **não** usa mais este token: o
    passo do ledger fala direto com o Postgres pelo `SITE_SUPABASE_DB_URL`, porque o
    `supabase db push` já autentica por esse caminho e o PAT expirado respondia 403,
    derrubando o release com o banco já migrado. Gere um token novo em Supabase →
    Account → Access Tokens, atualize o secret e valide disparando um workflow que o
    use (o `inventario-estado-semanal.yml`, por `workflow_dispatch`). Só então revogue
    o token antigo. Token inválido afeta esses inventários, não o deploy de produção.

## O que este runbook não cobre

- Rotação de `VITE_*` (chaves públicas): não são segredos — não vazam ao rotacionar,
  mas também não precisam de rotação por rotina, só se o projeto Supabase inteiro for
  comprometido.
- `VERCEL_OIDC_TOKEN`: gerenciado automaticamente pela Vercel CLI, não é uma credencial
  de longa duração desta aplicação.
