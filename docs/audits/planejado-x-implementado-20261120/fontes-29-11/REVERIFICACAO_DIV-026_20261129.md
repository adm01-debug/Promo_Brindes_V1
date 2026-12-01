# Reverificação cética — lote div-026 (29/11/2026)

> Papel: CÉTICO. Tenta refutar a conclusão de outro agente para os itens abaixo, lida contra o
> código de hoje (`main`, HEAD `3a436b1` conforme o brief; a pasta de trabalho desta sessão já
> estava adiante — várias reverificações céticas de lotes anteriores, nenhuma tocando
> `docs/MATRIZ_RISCO_CAMADA_TESTE.md`, `package.json` ou os arquivos de alerta discutidos aqui).
> Base da auditoria anterior: `a9dab6d` (20/11). As quatro conclusões do outro agente se
> confirmaram: nenhuma foi corrigida.

## DV-252 — MATRIZ_RISCO_CAMADA_TESTE conta 23 testes node; o repo tem mais

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** tentei achar uma forma de contagem que desse 23 (ex.: excluindo
fixtures, contando só `*.test.mjs`) e tentei achar um commit que tivesse atualizado a tabela
depois de `aff11ee`. Não encontrei nenhuma das duas coisas.

- `git log --oneline -- docs/MATRIZ_RISCO_CAMADA_TESTE.md` = só `aff11ee` (#205, 18/11); nenhum
  commit depois tocou o arquivo.
- Contagem por dois métodos (`ls tests/*.node.mjs | wc -l` e `find tests -maxdepth 1 -name
  '*.node.mjs' | wc -l`) = **27**, não 23. `find src -name '*.test.ts*' | wc -l` = **59**, não 53.
  `ls tests/api/*.test.ts | wc -l` = **23**, não 20. `ls site-supabase/supabase/tests/database/*.sql
  | wc -l` = **38**, não 29.
- `git diff --stat a9dab6d HEAD -- 'tests/*.node.mjs'` mostra exatamente 3 arquivos novos
  (`validate-commercial-claims.node.mjs`, `validate-persuasion-limits.node.mjs`,
  `validate-visual-approvals.node.mjs`), o que fecha a conta 24→27 citada como base pelo outro
  agente.
- Os números corrigidos do outro agente (27/59/23/38) batem exatamente com a contagem desta
  sessão, com dois métodos de contagem diferentes. Não há divergência a corrigir na correção.

## DV-254 — MATRIZ_RISCO_CAMADA_TESTE conta 26 scripts test:*; o package.json tem mais

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** tentei achar scripts `test:*` duplicados ou um método de contagem que
desse 26.

- `grep -cE '"test:' package.json` = **30**; `grep -oE '"test:[a-zA-Z0-9:_-]+"' package.json |
  sort -u | wc -l` = **30** também (sem duplicata).
- `git diff a9dab6d HEAD -- package.json` acrescenta líquido 3 scripts (`test:approvals-visual`,
  `test:claims`, `test:persuasion` — a linha de `test:inventario:banco-sql` só perde a vírgula
  final por reordenação, não é adição). 27 (base) + 3 = 30, confirma o número do outro agente.
- Número corrigido do outro agente (30) confirmado; nada a corrigir.

## DV-257 — Os "Três vazios" da MATRIZ_RISCO_CAMADA_TESTE estão defasados

**Conclusão do outro agente:** DIVERGÊNCIA — mantida, nos quatro pontos listados.

**Tentativa de refutação:** para cada vazio, tentei achar evidência de que ele continua aberto
(vazio 1) ou de que o alerta de fila/watchdog já tem fallback por e-mail (vazio 3), e tentei achar
spec dedicada para `/montar-kit` e `/minha-conta` com outros termos de busca.

- Vazio 1 (anexo sem teste em navegador): `e2e/briefing-upload.spec.ts` existe, com o próprio
  comentário do arquivo citando "PF-103 e vazio nº 1 de
  docs/MATRIZ_RISCO_CAMADA_TESTE.md" e dois testes cobrindo reserva → transferência →
  verificação → arquivo selecionável no briefing (teste da linha 96) e o caminho de recusa de
  conteúdo (teste da linha 117). Vazio fechado, confirmado.
- Vazio 3 (alerta sem destino): `api/_lib/commercialTeamAlerts.ts:28-30`
  (`commercialAlertChannel`) retorna `'email'` quando `RESEND_API_KEY` e `SITE_EMAIL_FROM` estão
  configurados, mesmo sem `COMMERCIAL_TEAM_WEBHOOK_URL` — alerta comercial (PF-01) tem fallback
  por e-mail. Já `api/_lib/operationalAlerts.ts` (`sendOperationalAlert`/`alertEndpoint`) só lê
  `OPERATIONS_ALERT_WEBHOOK_URL`, sem nenhum caminho de e-mail; `api/cron-watchdog.ts:70,77`
  usam só essa função e só reagem a `OPERATIONS_ALERT_WEBHOOK_URL` ausente. Confirma a distinção
  exata do outro agente: alerta comercial tem fallback, alerta de fila/watchdog não.
- Vazios menores: `grep -lniE 'montar-kit|minha-conta' e2e/*.ts` = só `smoke.spec.ts`. Tentei
  mais 2 termos (`kit`, `account|conta|login|auth`) contra todos os specs — aparecem em
  `concurrency.spec.ts`, `journey.spec.ts`, `product-detail.spec.ts`, `favorites.spec.ts`, mas
  nenhum deles visita a rota `/montar-kit` (`grep -n 'montar-kit|KitBuilder' e2e/*.ts` só acha
  `smoke.spec.ts:178,205`) nem testa `/minha-conta` fora do smoke. Confirma: sem spec dedicada
  para as duas rotas.
- Estado das variáveis na Vercel: sem MCP de gestão da Vercel nesta sessão, permanece NÃO
  VERIFICADO (estado remoto), como o outro agente já registrou.

## DV-259 — Anotação "HEAD real = a9dab6d" perdeu validade

**Conclusão do outro agente:** OBSOLETO — mantida.

**Tentativa de refutação:** tentei achar alguma referência a commit dentro de
`docs/MATRIZ_RISCO_CAMADA_TESTE.md` que justificasse a anotação permanecer válida.

- `grep -n '40f6420|a9dab6d' docs/MATRIZ_RISCO_CAMADA_TESTE.md` = vazio; o documento não cita
  commit nenhum, confirmando que a anotação era sobre a base da auditoria anterior, não sobre o
  conteúdo do documento em si.
- `git log --oneline a9dab6d..HEAD` já tem 69 commits nesta sessão (o brief citava 46; o número
  só cresce — cada subagente desta rodada de reverificação também commita direto em `main`).
  `git diff --shortstat a9dab6d HEAD -- api/notifications.ts` = `+33 -2`; `-- e2e/smoke.spec.ts`
  = `+83` — confirma mudança de código real nos dois arquivos citados pelo outro agente (a
  pequena diferença nos números de `notifications.ts`, 33/35, é só o avanço natural do HEAD
  durante a sessão, não uma falha da evidência original).
- Nada reverte a conclusão: a anotação de HEAD idêntico a `40f6420` está obsoleta.

## Resumo

| ID | Estado hoje | Veredito |
| --- | --- | --- |
| DV-252 | DIVERGÊNCIA | MANTIDO |
| DV-254 | DIVERGÊNCIA | MANTIDO |
| DV-257 | DIVERGÊNCIA | MANTIDO |
| DV-259 | OBSOLETO | MANTIDO |
