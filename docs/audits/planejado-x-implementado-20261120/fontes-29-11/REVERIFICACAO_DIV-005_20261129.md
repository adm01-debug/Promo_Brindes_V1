# Reverificação cética — lote div-005 (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os itens abaixo, lidas
> contra o código de hoje (`main`, HEAD `3a436b1`, origin/main 28/11/2026). Base da auditoria
> anterior: `a9dab6d` (20/11). Nenhuma das duas conclusões foi refutada — ambas se sustentam
> com evidência de arquivo:linha, commit e PR.

## DV-041 — PF-01 (alerta comercial): `analise-prs/auditorias-anteriores.md` desatualizado

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** se a conclusão original (código implementa o alerta) estivesse
errada, o esperado seria não achar o caminho ponta a ponta, ou achar que o rótulo do
documento ainda reflete a realidade.

- `api/_lib/leadHandler.ts:5` importa `deliverCommercialTeamAlertNow` de
  `./commercialTeamAlerts.js`; `api/_lib/leadHandler.ts:149` chama essa função a cada
  submissão de lead não duplicada (comentário `// PF-01: alerta comercial...`).
- `api/_lib/commercialTeamAlerts.ts:4-9` documenta o PF-01 e `:28-31` define
  `commercialAlertChannel()`: webhook (`COMMERCIAL_TEAM_WEBHOOK_URL`) senão e-mail
  (`RESEND_API_KEY` + `SITE_EMAIL_FROM`), senão `null`.
- `vercel.json:9` agenda `/api/commercial-alerts` a cada 5 min; `api/commercial-alerts.ts:85-140`
  implementa o cron que drena a fila em lote (`claimCommercialAlerts`, `Promise.allSettled`).
- Migration `site-supabase/supabase/migrations/20261117010000_add_commercial_team_contact_alert.sql`
  cria o trigger de enfileiramento.
- Testes existem e tocam o caminho: `tests/api/commercial-team-alerts.test.ts`,
  `tests/api/commercial-alerts-cron.test.ts` (ambos presentes no HEAD atual).
- Histórico confirma a cronologia que o documento não registrou:
  `git log --oneline a9dab6d..HEAD` → `0840b55` ("feat: alerta comercial de orçamento
  (PF-01) (#116)") é **anterior** a `a9dab6d`
  (`git merge-base --is-ancestor 0840b55 a9dab6d` = verdadeiro — já estava em produção em
  20/11); depois dele, `05855d6` ("feat: alerta comercial por e-mail quando não há webhook
  do time (F-01) (#254)") e `b68f5cc` ("perf: alerta comercial entrega o lote da rodada em
  paralelo (#255)") chegaram depois de 20/11.
- `analise-prs/auditorias-anteriores.md:126` e `:144` seguem dizendo "NÃO INICIADO"; o
  resumo em `:238` repete "sem alerta ao time comercial" como a lacuna mais custosa —
  confirmado por `grep -n` nas três linhas exatas.
- O que falta de fato: alerta para **pedido de ajuste** (`quote_adjustment_requests`), não
  para orçamento/contato. Busca por "ajuste" em `src/` e `api/` combinada com
  "alert|comercial|notif" não encontra nenhum caminho de alerta de ajuste no HEAD atual —
  confirma a ausência. A implementação existe como PR aberta: `github_get_pull_request`
  (MCP leitura) confirma `#259` com `state: "open"`, `merged: false`, título "feat: alerta
  comercial também para ajuste pedido pelo titular (PF-01)", cabeça
  `claude/feat-pf01-alerta-ajuste-261128-1320` → `865c5d2`, ainda **não mergeada**
  (`mergeable_state: "blocked"`, "Regra 8" no corpo da PR pedindo aval do dono por DDL no
  banco isolado).
- A ressalva "não dá para confirmar se o canal está ligado em produção" também se sustenta:
  `COMMERCIAL_TEAM_WEBHOOK_URL` e `RESEND_API_KEY`/`SITE_EMAIL_FROM` são variáveis de
  ambiente da Vercel, fora do alcance de leitura do repositório/MCP GitHub.

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA (documento desatualizado; código
implementa o alerta de orçamento/contato desde antes de 20/11 e ganhou canal de e-mail e
paralelismo depois; falta só o alerta de ajuste, em PR aberta #259; canal real em produção
não verificável daqui).

## DV-046 — `ci-checks.md:15` cita 65 migrations / 28 pgTAP; hoje são 77 / 38

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** recontei os dois diretórios no HEAD atual e nos dois SHAs
citados como referência.

- HEAD (`3a436b1`): `ls site-supabase/supabase/migrations/*.sql | wc -l` = **77**;
  `ls site-supabase/supabase/tests/database | wc -l` = **38** (todos `.sql`).
- `analise-prs/baseline/ci-checks.md:15` (gerado em 2026-11-01, SHA base `b1931198`) afirma
  "aplica as 65 migrations... roda os 28 arquivos pgTAP".
- `git ls-tree -r --name-only b1931198 -- site-supabase/supabase/migrations | grep '\.sql$' | wc -l`
  = **65**; `... tests/database ...` = **28** — o número era exato no SHA de referência do
  documento, confirmando que ficou estático desde então.
- `git ls-tree -r --name-only a9dab6d -- site-supabase/supabase/migrations | ... wc -l` = **69**;
  `... tests/database ...` = **29** — já tinha mudado em 20/11 e o documento não foi
  atualizado nessa auditoria anterior nem nesta.
- Nenhuma leitura alternativa (ex.: contar só migrations "aditivas", ou excluir algum
  subdiretório) aproxima o número do documento do HEAD atual; a divergência é real e cresceu
  desde a última auditoria (de 4/1 para 12/10 migrations/pgTAP de diferença).

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA (número fixo no documento ficou
desatualizado; hoje são 77 migrations / 38 arquivos pgTAP em
`site-supabase/supabase/migrations` e `site-supabase/supabase/tests/database`).

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-041 | MANTIDO | DIVERGÊNCIA |
| DV-046 | MANTIDO | DIVERGÊNCIA |

Nenhuma refutação encontrada neste lote — as duas conclusões da auditoria anterior se
sustentam com evidência de arquivo:linha, commit e PR lida no código de hoje.
