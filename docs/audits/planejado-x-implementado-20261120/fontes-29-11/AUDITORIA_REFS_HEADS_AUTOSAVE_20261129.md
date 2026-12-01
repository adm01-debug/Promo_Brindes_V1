# Auditoria "trabalho pronto que nunca entrou na main" — 29/11/2026

Reverificação de `refs/heads/*` e `refs/autosave/*` contra `origin/main` (HEAD `3a436b1`, 28/11/2026),
cruzada com `docs/AUDITORIA_REFS_AUTOSAVE_20261118.md` e `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`.
`refs/pull/*` fica fora do escopo (é somente leitura e já é citada via PR). Não conta como prova: só código/API lida nesta sessão.

## Método

- `git ls-remote origin` filtrado para excluir `refs/pull/*`.
- Para cada ref, `git rev-list --count origin/main..<ref>` (commits à frente) e `..origin/main` (atrás).
- `refs/autosave/*`: `node scripts/check-orphan-refs.mjs` (guarda criada na PR #203 após a auditoria de 18/11) — compara blobs de cada ref com os objetos alcançáveis de `origin/main` e com a linha de base já triada em `scripts/orphan-refs-baseline.json`.
- `refs/heads/*` com commits à frente: `git log --stat` dos commits exclusivos + `github_list_pull_requests(state=open)` via MCP `GITHUB - MCP - FOREVER` para saber se já há PR.

## Resultado — `refs/autosave/*` (49 refs)

`node scripts/check-orphan-refs.mjs` → **"Refs órfãos: 49 refs conferidos, nenhum conteúdo fora da main além do já triado."** (exit 0).

A única correção que a auditoria de 18/11 havia classificado como "trabalho real, nunca mergeado"
(`refs/autosave/claude/fix-contract-401-retry-261114-1605` — repetição de 401 na sonda do contrato)
já está em `main`: commit `e82b4d9` ("fix(contrato): 401 transitório da camada Auth deixa de reprovar
o contrato do catálogo", PR #202). Nenhum blob novo apareceu desde então. **Conclusão: namespace
`refs/autosave/*` não tem, hoje, trabalho esquecido.**

## Resultado — `refs/heads/*` fora de `origin/main`

PRs abertas no momento desta auditoria (via `github_list_pull_requests(state=open)`): **#259–#268**, exatamente uma para cada branch com commits à frente da `main`. Nenhum trabalho em `refs/heads/*` está sem PR.

| Branch | Commits à frente | PR | Conteúdo |
| --- | --- | --- | --- |
| `claude/feat-pf01-alerta-ajuste-261128-1320` | 51 | #259 (aberta) | PF-01 — alerta comercial também para ajuste pedido pelo titular. Inclui migrations `20261128160000_add_commercial_team_adjustment_alert.sql`, `20261129100000`/`20261129110000_log_pii_read_*`, ausentes do ledger do banco isolado em `origin/contexto` (código pronto, não aplicado — regra 4). |
| `claude/feat-ca27-30-32-261129-0025` | 20 | #260 (aberta) | Lote grande: CA 055, CA 061, CA 067, CA 071, CA 075, CA 079, N-145, N-146, N-148, N-149, N-150, N-151, FE 060, FE 065. O nome da branch/PR ("ca27-30-32") não corresponde ao conteúdo real — nenhum commit cita "CA 27", "CA 30" ou "CA 32" (ver Divergências). |
| `claude/chore-auditoria-api-rotas-261129-1339` | 1 | #266 (aberta) | Auditoria de superfície de API e rotas (29/11) — mesma leva de auditorias desta sessão. |
| `claude/chore-auditoria-cobertura-testes-261129-1600` | 2 | #267 (aberta) | Auditoria de cobertura de testes por camada (29/11) — idem. |
| `claude/chore-auditoria-flags-env-261129-1332` | 1 | #263 (aberta) | Auditoria de feature flags e variáveis de ambiente (29/11) — idem. |
| `claude/chore-auditoria-site-supabase-setup-261129-1328` | 2 | #262 (aberta) | Auditoria planejado×implementado de `docs/SITE_SUPABASE_SETUP.md` — idem. |
| `claude/chore-reverif-div-005-261129-1338` | 13 | #265 (aberta) | Reverificação cética do lote div-005 (PF-01 e contagem de migrations/pgTAP) — idem. |
| `claude/chore-reverificacao-anexo-tecnico-261129-1333` | 1 | #264 (aberta) | Reverifica o anexo técnico dos planos (23/09) contra a main de 28/11 — idem. |
| `claude/docs-auditoria-agents-261129-1328` | 1 | #261 (aberta) | Auditoria planejado×implementado do `AGENTS.md` (29/11) — idem. |
| `claude/docs-auditoria-seguranca-operacional-261129-1359` | — | #268 (aberta) | Auditoria de segurança operacional no código (29/11) — idem (branch criada durante esta sessão). |
| `claude/youthful-bohr-umgta9` | 0 | — | Idêntica a `origin/main`; sem trabalho. |
| `contexto` | 326 (462 atrás) | — | Branch de automação regenerada a cada 10 min (`contexto.yml`); histórico próprio, não é trabalho de agente parado — exclusão prevista no próprio `AGENTS.md`. |

As 8 branches datadas de 29/11 (exceto PF-01, de 28/11) são a própria leva de auditorias desta sessão
rodando em paralelo — não são trabalho esquecido de sessão anterior, e cada uma já tem PR aberta.

## PRs citadas na auditoria de 20/11 — status atual

| PR | Item | 20/11 | Agora |
| --- | --- | --- | --- |
| #211 | PF-38 — caminho "ainda não sei o que escolher" | aberta | **mergeada** 2026-11-20 11:21 (`01b873c`) |
| #212 | PF-39 — limpar contexto da campanha | aberta | **mergeada** 2026-11-20 13:55 (`1bb2a90`) |
| #213 | PF-41 — contexto editável no orçamento | aberta | **mergeada** 2026-11-20 16:34 (`5ad589f`) |

Nenhuma das três está mais na lista de PRs abertas; as branches de origem já foram apagadas no squash-merge.

## Divergências

- Branch/PR #260 chamada `feat-ca27-30-32`, mas o conteúdo real é CA 055/061/067/071/075/079, N-145/146/148/149/150/151 e FE 060/065 — quem procura "CA 27", "CA 30" ou "CA 32" pelo nome não encontra nada no `git log` desses commits.

## Não verificado

- Estado de deploy/produção dos itens ainda em PR aberta (#259, #260): depende de merge + `release.yml` (ledger → build → promoção → smoke); Vercel management não foi consultado nesta sessão.
- CI individual das PRs #259–#268 (checks `validate`/`cross-browser`/migrations/graphify) não foi conferida aqui — fora do escopo deste recorte (refs × main).
