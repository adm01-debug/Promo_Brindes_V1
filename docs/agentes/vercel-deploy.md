# Vercel e deploy — referência para agentes

Ler quando for confirmar um deploy, mexer em env var do Vercel, domínio, cron ou função serverless.

| O que | Valor |
|---|---|
| Projeto | `promo-brindes-v1` (team/scope `promo-brindes-2027`) — IDs reais em `.github/workflows/release.yml` (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) |
| Domínio de produção | https://promo-brindes-v1.vercel.app |
| Alias da `main` | `promo-brindes-v1-git-main-juca1.vercel.app` (sincronizado pelo release) |
| Framework / build / output | Vite + React 19 · `npm run build` (`tsc -b` + `vite build` + `scripts/stage-app-shell.mjs`) · `dist/` · Node 24 |
| Back-end | funções serverless em `api/*.ts`, `maxDuration` declarado por rota em `vercel.json` (teste: `tests/api/maxDuration.test.ts`) |
| Crons da Vercel | `/api/retention` `0 3 * * *` · `/api/notifications` `0 4 * * *` (`vercel.json`; o plano Hobby recusa qualquer cron com mais de uma execução por dia) | 
| Crons de cadência curta (GitHub Actions) | `/api/notifications` `*/15` · `/api/commercial-alerts` `*/5` · `/api/cron-watchdog` `*/30`, invocando a rota com `Authorization: Bearer $CRON_SECRET` — `.github/workflows/cron-*.yml` |
| MCP Vercel | ferramentas `mcp__Vercel__*` — escrita é ação de produção |

## Deploy: quem publica o quê

- **Deploy Git da Vercel está DESLIGADO** (`vercel.json` → `"git": { "deploymentEnabled": false }`). Push
  não publica nada sozinho.
- Quem publica é o **`release.yml`**, no push da `main`, nesta ordem: autoriza (só `main`) → espera todos
  os gates obrigatórios da `main` → confere o **ledger de migrations** do banco isolado → `vercel build` +
  `node scripts/verify-vercel-artifact.mjs` → `vercel deploy --prebuilt --prod --skip-domain` (candidato
  **não promovido**) → `npm run smoke:deployment` no candidato → `vercel promote` → confere que o alias de
  produção aponta para o SHA → sincroniza o alias `git-main` → smoke no domínio público e no alias →
  **rollback automático** para o deployment anterior se qualquer validação pós-promoção falhar.
- Portanto: merge em `main` = produção, mas só depois do smoke. Falha ou rollback →
  `docs/RUNBOOK_RELEASE.md`; incidente → `docs/RUNBOOK_INCIDENTES.md`.
- Nunca rode `vercel deploy`/`vercel promote` à mão para publicar: confirme o run do `release.yml`.

## Como confirmar o deploy depois do merge

1. Run do `release.yml` para o SHA do merge: verde até "Smoke the public production domain after promotion".
2. SHA em produção: `production-drift.yml` compara diariamente (`0 7 * * *`) o deployment de
   `promo-brindes-v1.vercel.app` com o HEAD da `main` e abre alerta na divergência; para checar na hora, use
   `mcp__Vercel__list_deployments` / `get_deployment` no scope `promo-brindes-2027`.
3. Comportamento: `npm run smoke:deployment` com `SMOKE_BASE_URL=https://promo-brindes-v1.vercel.app`, ou
   um request real na rota afetada. "Deveria funcionar" não conta.

## Regras de env var no Vercel

- `VITE_*` vai para o bundle e é **público** — nunca segredo com prefixo `VITE_`.
- Segredo de servidor (`SITE_SUPABASE_SECRET_KEY`, `SITE_SUPABASE_SERVICE_JWT`, `CRON_SECRET`,
  `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `WHATSAPP_*`, `SITE_REQUEST_HASH_SALT`,
  `OPERATIONS_ALERT_WEBHOOK_*`) só como env var de servidor do projeto na Vercel ou secret do GitHub —
  nunca em código, commit, log ou resposta. Nomes esperados: `.env.example`.
- `.env.local` nunca é commitado (`.gitignore`); `gitleaks` roda em toda PR no `quality.yml`.
- Preview usa projeto Supabase próprio — `docs/RUNBOOK_PREVIEW_ISOLADO.md`.
- Rotação de segredo: `docs/RUNBOOK_ROTACAO_SEGREDOS.md` (lembrete trimestral por
  `secrets-rotation-reminder.yml`).

## CSP e origem de mídia

- A CSP vive só em `vercel.json` (não há `public/_headers` neste projeto) e o `npm run smoke:deployment`
  confere três coisas em toda rota HTML: `default-src 'self'`, **`media-src` próprio** e `script-src` sem
  `unsafe-inline`/`unsafe-eval`/curinga.
- `img-src` é amplo (`'self' https: data:`) de propósito: o catálogo renderiza imagem de dezenas de hosts de
  fornecedor e a lista muda sem aviso (mesma decisão do V4, ADR 0010). Restringir quebra fornecedor novo.
- Vídeo do feed sai pelo proxy de mídia já existente, `promo-brindes-images.adm01.workers.dev`, declarado em
  `media-src`. Domínio novo de mídia = mudança de CSP + smoke verde no mesmo PR.

## Flags de experiência: janela de mudança

- Oito flags em `src/lib/featureFlags.ts` (`VITE_FEED_MOBILE`, `VITE_QUIZ_V2`, `VITE_SWIPE`, `VITE_IDEAS_AI`,
  `VITE_MAGAZINE`, `VITE_BRAND_STUDIO`, `VITE_TRENDS_FEED`, `VITE_CATALOGO_CONTINUO`), todas desligadas por padrão; `on`/`true`/`1`/`yes`
  ligam, qualquer outro valor desliga.
- Rota que só existe com flag (`/quiz`, `/escolher`, `/ideia`, `/estudio`) é declarada em `shared/flagRoutes.ts`.
  Desligada, o link some (ou vai ao destino alternativo), sai do sitemap e o servidor responde 404; o smoke
  cobra 404 em `/quiz` quando ela não está no sitemap.
- Flag só muda em produção de **terça a quinta, de manhã**, com o smoke e `/api/health` acompanhados por
  **60 min** (Q13). Mudança de flag é item de "chame o dono" (regra 8 do Fluxo Git).
- Flag ligada que, em 30 dias, não move briefing por visita nem tempo por visita em 10% é desligada e volta
  para "adiada" — regra e tabela em `docs/metricas/linha-de-base-2026-12.md`.

## Limites

- Mexer em env var, domínio ou projeto na Vercel é mudança de produção: item de "chame o dono" (regra 8 do
  Fluxo Git).
- `VERCEL_TOKEN` é secret do GitHub usado pelo `release.yml` e pelo `production-drift.yml`; não o replique
  em outro lugar.
- `VERCEL_ANALYTICS_TOKEN` é outro token, de **leitura** de Web Analytics (vercel.com/account/tokens), lido só
  por `scripts/metrics/weekly.mjs` ao gerar a tabela semanal em `docs/metricas/`. O `VERCEL_TOKEN` do CI não
  serve: é token de CLI e recebe 403 nas rotas de analytics.
