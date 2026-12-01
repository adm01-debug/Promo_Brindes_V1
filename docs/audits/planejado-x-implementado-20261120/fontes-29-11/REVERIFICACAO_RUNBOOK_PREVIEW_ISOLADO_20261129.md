# Reverificação cética — `docs/RUNBOOK_PREVIEW_ISOLADO.md` (29/11/2026)

> Papel: reler integralmente `docs/RUNBOOK_PREVIEW_ISOLADO.md` (18 linhas, 3 seções) e conferir cada
> funcionalidade, variável, guarda e passo citado contra o código de hoje (`main`, HEAD `3a436b1`,
> origin/main 28/11/2026; repo local avançou para `e37fe7d` por outras reverificações desta mesma sessão,
> sem tocar os arquivos aqui citados). Base da auditoria anterior: `a9dab6d` (20/11) /
> `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`. Nenhum documento anterior foi tratado como prova —
> toda afirmação abaixo foi conferida direto no código, com um arquivo de teste isolado executado
> (`npx vitest run tests/api/lead-requests.test.ts` → 38/38 passou).

O runbook inteiro gira em torno de um único commit, `203a4a7` (22/09/2026, "seleções privadas e isolamento de
Preview"): é o único commit que já tocou `docs/RUNBOOK_PREVIEW_ISOLADO.md`, `api/_lib/siteOrigin.ts` e a lógica
de guarda em `api/_lib/siteDatabase.ts`. Isso significa que a promessa do documento não foi "esquecida" nem
"atualizada depois" — ela nasceu junto com o código e não foi alterada desde então.

## Itens verificados

| # | Item do runbook | Estado | Evidência |
|---|---|---|---|
| 1 | Preview não pode ler/escrever o banco de produção do site (`xlzmclcjdncjfdrjxclt`) nem o do Promo Gifts (`doufsxqlfjyuvxuezpln`); build/API falha fechado se receber as variáveis compartilhadas de Production | IMPLEMENTADO | `api/_lib/siteDatabase.ts:60-86` (`getSiteDatabaseConfig`): com `VERCEL_ENV=preview`, `expectedProject` vem só de `SITE_PREVIEW_SUPABASE_PROJECT_REF` e rejeita (`unsafe_database_target`, 503) se o host não bater exatamente ou se o ref informado for um dos dois projetos de produção; `src/lib/siteSupabaseConfig.ts:5-21` replica a mesma regra no client. Teste `tests/api/lead-requests.test.ts:350-361` ("Preview falha fechado quando recebe as variáveis de produção do site") — passou |
| 2 | Preview só aceita o projeto isolado explicitamente nomeado via `VITE_SITE_PREVIEW_PROJECT_REF`/`SITE_PREVIEW_SUPABASE_PROJECT_REF` (ref de 20 caracteres, nunca os dois refs de produção) | IMPLEMENTADO | `api/_lib/siteDatabase.ts:68-78`; `src/lib/siteSupabaseConfig.ts:9-12`; teste `tests/api/lead-requests.test.ts:364-379` ("Preview só aceita projeto isolado explicitamente nomeado") cria o cenário com o ref certo (201, chamada no host certo) e depois sem ele (403) — passou |
| 3 | Não colocar secrets em variáveis `VITE_` (só publishable no client) | IMPLEMENTADO | `src/lib/siteSupabaseConfig.ts:24-31` (`resolveSitePublishableKey`) descarta qualquer valor que comece com `sb_secret_` e só aceita `sb_publishable_...` ou JWT com `role=anon`; `.env.example:28,43` documenta publishable em `VITE_SITE_SUPABASE_PUBLISHABLE_KEY` e secret só em `SITE_SUPABASE_SECRET_KEY` (sem prefixo `VITE_`) |
| 4 | `SITE_REQUEST_HASH_SALT` exclusivo da branch; `RESEND_API_KEY`/Meta não devem disparar mensagens reais em `VERCEL_ENV=preview` mesmo se herdadas | IMPLEMENTADO | `api/_lib/siteDatabase.ts:60,83` exige o salt e `requestHashSalt.length >= 32`; `api/notifications.ts:385-392` (`configuredChannels`): `if (process.env.VERCEL_ENV === 'preview') return [];` com comentário explícito "Deploys de Preview nunca disparam mensagens reais, mesmo que herdem acidentalmente credenciais de produção na Vercel" — função usada tanto pelo worker quanto pelo atalho de envio imediato (`whatsappChannelConfigured`, mesma fonte) |
| 5 | Origem aceita pelas APIs em Preview é **somente** `https://${VERCEL_URL}`; a origem de Production (`SITE_PUBLIC_ORIGIN`) é recusada ali, com `403` | IMPLEMENTADO | `api/_lib/siteOrigin.ts:1-18` (`allowedSiteOrigins`): em preview monta o conjunto só a partir de `VERCEL_URL`, nunca lê `SITE_PUBLIC_ORIGIN`; `api/_lib/leadHandler.ts:74-80` lança `403 origin_not_allowed` quando o header `Origin` não está no conjunto. Teste `tests/api/lead-requests.test.ts:364-379` reproduz exatamente o roteiro do passo 4 (mesma submissão síntética, duas origens) e confirma `403` na origem de produção dentro de Preview — passou |
| 6 | Catálogo público (produtos) continua acessível em Preview, mas é somente leitura do projeto canônico | IMPLEMENTADO | `src/lib/catalog.ts:6,53` fixa `CANONICAL_PROJECT_ID = 'doufsxqlfjyuvxuezpln'` e a view `v_site_products_public` independentemente de `VITE_SITE_DEPLOYMENT_ENV` — a leitura do catálogo não depende das credenciais do site que falham fechado |
| 7 | A guarda de isolamento não foi removida/afrouxada desde a criação ("não remover a guarda para 'fazer o formulário funcionar'") | IMPLEMENTADO | `git log --oneline -- api/_lib/siteOrigin.ts` tem 1 commit (o de criação); o conteúdo lido hoje de `api/_lib/siteDatabase.ts` e `api/_lib/siteOrigin.ts` mantém a checagem estrita descrita nos itens 1, 2 e 5 |
| 8 | Atualizar a política `connect-src` do Preview para o ref específico antes de habilitar Auth no navegador; `vercel.json` hoje tem allowlist estática dos dois bancos de produção para Production, sem ampliar a todos os projetos Supabase | PARCIAL (descrição do estado atual correta; automação do passo, não) | `vercel.json:93` tem exatamente `connect-src 'self' https://doufsxqlfjyuvxuezpln.supabase.co https://xlzmclcjdncjfdrjxclt.supabase.co https://va.vercel-scripts.com` — nenhum projeto extra. `grep -rn "connect-src" api/ src/ scripts/` = 0: não existe código que gere/atualize essa CSP por branch; é edição manual de `vercel.json` por PR, exatamente como o runbook descreve (nenhuma promessa de automação aqui) |
| 9 | Criar/identificar branch Supabase isolada vinculada ao PR, confirmar ref distinto dos dois canônicos e migrations aplicadas (passo 1) | NÃO VERIFICADO (procedimento operacional, sem automação no repo para checar) | busca por `supabase.*branch\|branch.*supabase\|preview` em `.github/workflows/*.yml` só acha `contexto.yml` (publicação do snapshot de contexto, não criação de branch); não há script `npm run` dedicado a isso — é passo manual via painel/CLI Supabase, fora do alcance deste repositório e do MCP disponível nesta sessão |
| 10 | Duas contas sintéticas na branch; uma não lê seleções/pedidos da outra; Preview não mostra dados de Production; nenhum pedido novo em Production após o ensaio | PARCIAL-VALIDAÇÃO | RLS por `auth.uid()` existe nas tabelas de seleção/anexo (`site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql`, `20260922210000_close_selection_and_asset_integrity_gaps.sql:310`), dando a base técnica para o isolamento entre contas — mas não há script/teste que execute esse ensaio específico numa branch Preview real, nem registro de execução; o próprio runbook (linha 16) já avisa para "não marcar isolamento ponta a ponta como validado sem o ensaio autenticado", então a ausência de evidência de execução não é divergência, é o próprio item ainda pendente de homologação |
| 11 | Em 22/09/2026, as 6 variáveis (`SITE_SUPABASE_URL`, `VITE_SITE_SUPABASE_URL`, `SITE_SUPABASE_SECRET_KEY`, `VITE_SITE_SUPABASE_PUBLISHABLE_KEY`, `SITE_REQUEST_HASH_SALT`, `SITE_PUBLIC_ORIGIN`) foram restringidas a Production na Vercel; a mudança de escopo não revoga variáveis já incorporadas a deploys antigos | NÃO VERIFICADO (estado remoto) | Vercel management não está acessível nesta sessão (sem MCP de Vercel na lista de ferramentas) e o snapshot de `origin/contexto` (`docs/contexto/00-INDEX.md`, regenerado a cada 10 min) só documenta o banco Supabase, não variáveis de ambiente da Vercel — nada no repo permite confirmar ou refutar o escopo atual dessas 6 variáveis |
| 12 | Preview permanente exige decidir custo/retenção/dono antes de automatizar rotação de variáveis e CSP específica (sem `preview.yml`) | BLOQUEADO (DONO) | `ls .github/workflows/` não lista `preview.yml` nem qualquer workflow de criação de branch Supabase/injeção de variáveis Vercel por PR; o próprio runbook (linha 18) condiciona a automação a essa decisão explícita — consistente com `PF-89` da auditoria de 20/11 ("Preview isolado — BLOQUEADO — Sem `preview.yml`; custo") |
| 13 | A integração GitHub do Supabase pode criar branches efêmeras por PR, mas não injeta automaticamente URL/chaves/ref no runtime Vercel | NÃO VERIFICADO (comportamento de serviço externo); consistente no que é verificável aqui | o comportamento da integração GitHub↔Supabase não é algo que este repositório ou o MCP disponível possam confirmar; a parte verificável — "não injeta automaticamente no Vercel" — está confirmada por ausência: nenhum workflow do repo faz essa injeção (mesma busca do item 9/12) |

## Divergências

Nenhuma. Todas as 13 afirmações extraídas do runbook descrevem corretamente o estado do código de hoje — as
guardas de isolamento (itens 1-7) estão implementadas e testadas (`tests/api/lead-requests.test.ts`, 38/38); os
itens que o próprio documento já trata como pendentes de decisão/execução humana (CSP por branch, criação de
branch Supabase, ensaio com contas sintéticas, automação de Preview permanente) continuam pendentes, sem
nenhuma promessa do texto contradizendo o código.

## Resumo

13 itens extraídos e verificados: 7 IMPLEMENTADO (guardas de isolamento client+server, origem 403, catálogo
read-only, guarda intacta desde a criação), 1 PARCIAL (CSP estática correta hoje, sem automação por branch —
mas o runbook não promete automação), 1 PARCIAL-VALIDAÇÃO (RLS pronta, ensaio com contas sintéticas não
executado/registrado), 1 BLOQUEADO (`DONO`, decisão de custo para Preview permanente — já era `PF-89` na
auditoria de 20/11), 3 NÃO VERIFICADO (2 por falta de acesso a Vercel management nesta sessão, 1 por depender
de comportamento de serviço externo). Zero DIVERGÊNCIA.
