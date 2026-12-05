# Reverificação cética — lote div-010 (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os itens abaixo, lidas
> contra o código de hoje (`main`, HEAD `3a436b1`, origin/main 28/11/2026). Base da auditoria
> anterior: `a9dab6d` (20/11). Nenhuma das três conclusões foi refutada — todas se sustentam
> com evidência de arquivo:linha, contagem exata e commit.

## DV-092 — `docs/AUTOMACAO_LOCAL.md` não lista todos os scripts legacy de `automation.config.json`

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** recontei os dois lados e refiz o `git diff` para ver se o
documento tinha sido atualizado além do que a evidência original citava.

- `scripts/automation.config.json`: 38 registros com `"kind": "legacy"` (contagem via
  `python3 -c "import json; ... kind=='legacy'"`).
- `docs/AUTOMACAO_LOCAL.md:45-77` ("Registro exato dos demais scripts"): 31 linhas
  `| \`scripts/...\` |` (`sed -n '45,78p' ... | grep -c '^| \`scripts'` = 31).
- Diferença exata: 7. `grep` por `check-orphan-refs|validate-env-example|test_indice|
  test_publish|validate-visual-approvals|validate-commercial-claims|validate-persuasion-limits`
  no doc inteiro = **0 ocorrências** — nenhum dos 7 aparece sob nenhum nome.
- `git diff a9dab6d HEAD -- docs/AUTOMACAO_LOCAL.md` = `1 file changed, 1 insertion(+)`
  (só a linha de `scripts/generate-social-cards.mjs`). Confirma que o doc não foi tocado
  para incluir os 7 scripts, apesar de `validate-visual-approvals.mjs` (PR #239),
  `validate-commercial-claims.mjs` (#240) e `validate-persuasion-limits.mjs` (#240) terem
  chegado depois de `a9dab6d`, e `test_indice.py`/`test_publish.py`/`check-orphan-refs.mjs`/
  `validate-env-example.mjs` já existirem desde antes (e também ausentes).
- Nenhuma leitura alternativa do doc (seção diferente, nome alternativo, tabela de hooks)
  contém esses 7 arquivos.

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA — faltam exatamente os 7 scripts citados
na tabela `docs/AUTOMACAO_LOCAL.md:45-77`.

## DV-096 — "14 workflows" no `AUTOMACAO_LOCAL.md` é falso positivo (com `automation-local.yml` são 15)

**Conclusão do outro agente:** IMPLEMENTADO — doc e código alinhados.

**Tentativa de refutação:** tentei achar uma leitura em que "14" realmente divergisse do
código, por exemplo contando `automation-local.yml` como "anterior" ou achando um 15º
workflow não listado por engano.

- `ls .github/workflows/` = 15 arquivos: `automation-local.yml`, `catalog-contract.yml`,
  `ci-health.yml`, `codeql.yml`, `contexto.yml`, `database.yml`, `dependency-review.yml`,
  `graphify.yml`, `inventario-estado-semanal.yml`, `production-drift.yml`, `quality.yml`,
  `release.yml`, `secrets-rotation-reminder.yml`, `stale-branches.yml`, `workflows-lint.yml`.
- `docs/AUTOMACAO_LOCAL.md:87-100` diz "Workflows anteriores preservados: 14" e lista as 14
  linhas abaixo — comparei item a item com a saída do `ls`: são exatamente as 14 que **não**
  são `automation-local.yml` (que é o workflow novo do próprio pipeline descrito no
  documento, não um "anterior preservado").
- Não há arquivo faltando nem sobrando na lista; nenhum dos 15 fica de fora da contagem
  14 (anteriores) + 1 (`automation-local.yml`, novo).

**Veredito:** MANTIDO. Estado correto: IMPLEMENTADO — "14" no doc refere-se corretamente aos
workflows anteriores a `automation-local.yml`; não há divergência com o total real de 15
arquivos em `.github/workflows/`.

## DV-100 — Back-office comercial (`/admin/orcamentos`): produtor existe, falta operador/validação

**Conclusão do outro agente:** PARCIAL-VALIDAÇÃO — produtor e migration prontos; falta
cadastrar operador em `site_private.commercial_operators` (tabela nasce vazia, exige
`service_role` + decisão do DONO) e validar em produção; e2e de `/admin/orcamentos`
inexistente.

**Tentativa de refutação:** busquei por caminho que populasse `commercial_operators` sem
`service_role`/DONO (o que refutaria "BLOQUEADO em decisão/credencial"), e busquei por e2e
do fluxo com termos além de "orcamentos" (nome de rota/arquivo/RPC) para não fechar ausência
só com uma formulação.

- Caminho ponta a ponta confirmado: `src/App.tsx:128` rota `/admin/orcamentos` →
  `src/pages/BackofficePage.tsx` → `src/lib/commercialBackoffice.ts:66`
  `rpc('update_site_quote_status')` e `:102` `rpc('publish_site_quote_proposal')` →
  `site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql`.
- `site_private.commercial_operators` (mesma migration, linha 35) é a allowlist; toda RPC de
  escrita comercial chama `site_private.assert_site_operator()` (linha 90), que lança
  `42501` (`authentication_required` ou `not_a_site_operator`) quando o `auth.uid()` não está
  na tabela com `is_active = true` (linhas 102 e 110).
- Busca por seed/insert de operador: `grep -rn "commercial_operators"` em `scripts/` = **0
  arquivos**. Nenhum script, migration de dado (vs. schema) ou rota admin insere uma linha
  em `commercial_operators`; os únicos `INSERT`/uso em `commercial_operators` fora da
  migration de schema estão em pgTAP (`site-supabase/supabase/tests/database/
  commercial_backoffice*.test.sql`), que roda em sandbox de teste, não em produção. Confirma
  que povoar a tabela hoje exige `service_role` direto no banco (fora do alcance de
  `ENG` comum) e a decisão de quem é operador (`DONO`).
- Snapshot `origin/contexto` (`docs/contexto/supabase/tables/site_private/
  commercial_operators.md`, lido via `git show`) documenta apenas schema (colunas,
  constraints, índices, triggers, grants) — **sem contagem de linhas**. Confirma
  "NÃO VERIFICADO" para o número de operadores cadastrados; não há outro arquivo no
  snapshot (`docs/contexto/00-INDEX.md`, `docs/contexto/codigo/banco.json`) com esse dado.
- e2e: `grep -rn` em `e2e/` por `orcamentos|commercial|BackofficePage|
  update_site_quote_status|publish_site_quote_proposal` encontra só `has_commercial_packaging`
  (campo de produto, sem relação com back-office) e rotas de `/minha-conta/orcamentos/:id`
  (página do cliente, não do admin) em `e2e/smoke.spec.ts`. Nenhum teste e2e cobre
  `/admin/orcamentos`, `BackofficePage` ou as RPCs comerciais — confirma a ausência com 3+
  formulações de busca, nenhuma encontrou o fluxo.
- Migration aplicada: snapshot `origin/contexto` lista
  `docs/contexto/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql` e as
  funções `functions/public/update_site_quote_status__a39ea2c9c91cc9cf.sql` e
  `publish_site_quote_proposal__36ee18f8993aba94.sql` — migration e RPCs realmente aplicadas
  no projeto isolado, como já apontado.

**Veredito:** MANTIDO. Estado correto: PARCIAL-VALIDAÇÃO — código e migration prontos;
falta cadastrar operador (`BLOQUEADO`: exige `service_role` + decisão do `DONO` sobre quem
opera, sem caminho de ENG para contornar), validar em produção a troca de status/publicação
de proposta em `/minha-conta`, e não há e2e de `/admin/orcamentos`.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-092 | MANTIDO | DIVERGÊNCIA |
| DV-096 | MANTIDO | IMPLEMENTADO |
| DV-100 | MANTIDO | PARCIAL-VALIDAÇÃO |

Nenhuma refutação encontrada neste lote — as três conclusões da auditoria anterior se
sustentam com evidência de arquivo:linha, contagem exata e snapshot lida no código de hoje.
