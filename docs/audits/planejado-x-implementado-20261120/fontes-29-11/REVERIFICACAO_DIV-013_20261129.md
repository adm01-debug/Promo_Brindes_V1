# Reverificação cética — lote div-013 (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os itens abaixo, lidas
> contra o código de hoje (`main`, HEAD `4222fc4`, origin/main 28–29/11/2026 — a pasta de
> trabalho estava em `3a436b1` no início da sessão; 1 commit `docs:` entrou nesse meio
> tempo, sem relação com os itens revisados aqui). Base da auditoria anterior: `a9dab6d`
> (20/11). Uma das quatro conclusões de fundo foi refutada (DV-128); as outras três se
> sustentam, com uma correção de contagem em DV-122.

## DV-121 — Nota de auditoria: HEAD do checkout era `a9dab6d` e não `40f6420` do BRIEF de 20/11

**Conclusão do outro agente:** OBSOLETO — mantida.

**Tentativa de refutação:** se a nota ainda tivesse efeito prático, o esperado seria achar o
documento de 20/11 hoje usando `a9dab6d` como se fosse "o código que foi lido" (confundindo o
commit do próprio registro da auditoria com o commit do código auditado).

- `git cat-file -t 40f6420` e `git cat-file -t a9dab6d` confirmam que ambos existem no histórico.
- `git log --oneline -1 a9dab6d` = `chore(docs): auditoria planejado × implementado em
  40f6420 — 128 itens reverificados, 108 novos (#214)` — ou seja, `a9dab6d` é o commit que
  **adiciona** o documento da auditoria de 20/11, e sua própria mensagem já declara que o
  código lido foi `40f6420`.
- `git merge-base --is-ancestor 40f6420 a9dab6d` confirma `40f6420` é o commit imediatamente
  anterior (o pai direto, pois a mensagem de `a9dab6d` o cita como base). Não há dois SHAs
  concorrentes disputando "qual é o HEAD real": são o commit do código (`40f6420`) e o commit
  do documento que o descreve (`a9dab6d`), sempre foi assim.
- `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7` já registra corretamente "Base
  auditada | `main` = `40f6420`"; nenhuma linha do documento afirma que o código lido foi
  `a9dab6d`. O uso de `a9dab6d` no `BRIEF2.md` e nos lotes de reverificação é apenas a
  convenção prática para `git log a9dab6d..HEAD` (o que entrou depois do documento existir),
  não uma alegação sobre qual era o código auditado.
- `git rev-parse --short HEAD` nesta sessão = `4222fc4` (um commit `docs:` adiante de
  `3a436b1`, que não toca nenhum dos itens deste lote) — não há nenhuma leitura em que a
  distinção `a9dab6d`/`40f6420` ainda produza um resultado errado hoje.

**Veredito:** MANTIDO. Estado correto: OBSOLETO — era uma nota de método (qual SHA citar ao
descrever "o commit da auditoria" vs. "o commit do código auditado"), nunca uma divergência
documento × código, e não há mais nenhuma ambiguidade prática no repositório de hoje.

## DV-122 — `DATABASE_SCHEMA.md` (ERD) × migrations: sem divergência material, só a ressalva cosmética de `users`/FKs

**Conclusão do outro agente:** IMPLEMENTADO — mantida, com a contagem de relações a corrigir.

**Tentativa de refutação:** recontei as 26 tabelas e as relações do ERD à mão, em vez de
confiar na contagem do outro agente, para achar uma divergência real por trás da ressalva
cosmética.

- `grep -hoiE "create table[^(]*site_private\.[a-z_]+" site-supabase/supabase/migrations/*.sql
  | sort -u` = exatamente as 26 tabelas listadas em `docs/DATABASE_SCHEMA.md:7-32`
  (`admin_audit_log` … `subject_right_requests`), uma a uma — confirma a contagem de 26
  entidades do outro agente.
- Relações: `grep -c '}o--||' docs/DATABASE_SCHEMA.md` = **19**, não 21. Contei também à mão as
  linhas 33-51 do arquivo: 19 linhas de relação (`commercial_audit_log`→`users`,
  `commercial_audit_log`→`quote_requests`, `commercial_operators`→`users`,
  `consent_receipts`→`contact_requests`, `consent_receipts`→`quote_requests`,
  `customer_briefing_assets`→`users`, `customer_briefing_assets`→`quote_requests`,
  `customer_occasion_favorites`→`users`, `customer_profiles`→`users`,
  `customer_selections`→`users`, `notification_deliveries`↔`notification_provider_events` (2
  linhas, uma em cada sentido), `proposal_documents`→`quote_requests`,
  `quote_adjustment_requests`→`users`, `quote_adjustment_requests`→`quote_requests`,
  `quote_items`→`quote_requests`, `quote_request_events`→`quote_requests`,
  `quote_requests`→`users`, `subject_right_requests`→`users`). A afirmação "Há 21 relações" da
  evidência original está errada; o número real é 19. Isso não muda o veredito (ainda não há
  divergência material: o ERD é gerado e comparado pelo CI, não escrito à mão), mas corrige a
  contagem citada.
- `.github/workflows/database.yml:67-70` confirma: `npm run db:site:schema-doc` roda e
  `git diff --exit-code -- docs/DATABASE_SCHEMA.md` falha o job se o arquivo gerado diferir do
  commitado — torna estruturalmente impossível o ERD divergir do schema reconstruído a partir
  das migrations.
- Ressalva cosmética: `scripts/generate-database-schema-doc.mjs:45` restringe a consulta de
  tabelas a `n.nspname = 'site_private'`, então `users` (que é `auth.users`, fora do schema)
  nunca entra na lista de entidades, só aparece como alvo de FK nas linhas de relação — confirma
  que é comportamento esperado do gerador, não um bug.
- `docs/DATABASE_SCHEMA.md:3` cita "2026-11-22"; a migration mais recente no diretório é
  `20261122110000_add_pii_read_audit.sql` (`ls -la site-supabase/supabase/migrations | tail -1`)
  — a data do cabeçalho confere com a migration mais recente, sem divergência de data.

**Veredito:** CORRIGIDO (contagem de relações). Estado correto: IMPLEMENTADO — nenhuma
divergência material entre `DATABASE_SCHEMA.md` e as migrations; a ressalva cosmética sobre
`users`/FKs sem coluna/`ON DELETE` continua válida. Correção: o ERD tem **19** relações, não
21 como citado na evidência original (as 26 entidades e a data do cabeçalho estavam certas).

## DV-125 — `EXECUCAO_COMPLEMENTAR` traz contagens defasadas (Graphify 11, ledger 5, pgTAP 23)

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** refiz as quatro contagens eu mesmo e procurei alguma atualização
do documento desde `a9dab6d` que pudesse ter corrigido os números sem o outro agente notar.

- `grep -c "test(" tests/graphify-tools.node.mjs` = **36** (doc diz 11 contratos Node de
  Graphify, `docs/EXECUCAO_COMPLEMENTAR_20260922.md:25`).
- `grep -c "test(" tests/closure-ledger.node.mjs` = **16** (doc diz 5 testes do ledger, `:26`).
- `ls site-supabase/supabase/tests/database | wc -l` = **38** arquivos (doc diz 458 asserções
  em 23 arquivos, `:35-36`).
- `git log --oneline a9dab6d..HEAD -- docs/EXECUCAO_COMPLEMENTAR_20260922.md` = **vazio** — o
  arquivo não foi tocado desde 20/11, então não há correção perdida depois da base da auditoria
  anterior; a defasagem já existia e persiste.
- O cabeçalho do documento (`:1,4`) só data o próprio relatório ("22/09/2026") e cita os SHAs
  `91653ab…`/`ef97fc7…` da rodada; não há nenhuma frase do tipo "não usar estes números como
  estado atual" na seção "Validação executada" onde as contagens aparecem — confirma que falta
  exatamente o aviso que o outro agente apontou como pendência.
- `grep -rl "EXECUCAO_COMPLEMENTAR_20260922"` encontra só referências cruzadas em
  `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`, `docs/MATRIZ_INDEX.md` e
  `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md` — nenhuma delas trata as contagens
  como vivas; nenhum CI compara este arquivo com o código (diferente do que ocorre com
  `DATABASE_SCHEMA.md`), então nada impede a defasagem de continuar.

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA — as quatro contagens citadas estão
defasadas (hoje: 36/16/38 testes, não 11/5/23 arquivos); sem impacto funcional, falta apenas
rotular a seção como fotografia de 22/09 ou atualizar os números.

## DV-128 — E-mail sem provedor aparecia como "Registrado para envio", contra a promessa de não afirmar entrega (PF-14)

**Conclusão do outro agente:** IMPLEMENTADO — refutada.

**Tentativa de refutação:** o item fecha PF-14 como totalmente resolvido citando só o caminho
"normal" de confirmação. Testei especificamente o caminho do atalho idempotente, que o próprio
lote div-008 (reverificado hoje, antes deste) já tinha apontado como ainda quebrado — se o
código tivesse sido corrigido depois, a divergência teria desaparecido e a conclusão estaria
certa.

- Confirmo a parte que o outro agente cita: `api/notifications.ts:621` declara
  `email: 'sent' | 'pending' | 'unavailable'` e `:633` tem exatamente
  `if (!configured.includes('email')) result.email = 'unavailable';` (não 620-634/633 como
  escrito, mas a linha certa, 633, bate). `src/lib/quoteConfirmation.ts:15` mostra
  `'Indisponível no momento'` só para `'unavailable'`, distinto de `'pending'` (`:12`,
  `'Registrado para envio'`). Exibição em `src/pages/QuotePage.tsx:465-466`. Teste em
  `src/lib/quoteConfirmation.test.ts:15,23-25`. `git show 804efbc --stat` confirma que o commit
  `804efbc` (#215, PF-14/19/20/21) tocou `api/notifications.ts` e adicionou essa checagem.
- **Mas** `api/_lib/leadHandler.ts:131-138` tem um segundo caminho que gera a mesma estrutura
  `QuoteConfirmationResult` sem passar por `deliverQuoteConfirmationsNow`: quando
  `result.duplicate` (reenvio idempotente) ou o tempo restante é menor que
  `MIN_CONFIRMATION_WINDOW_MS`, a linha 137 monta
  `{ email: 'pending' as const, whatsapp: ... (whatsappChannelConfigured() ? 'pending' as const
  : 'unavailable' as const) : ... }` — `email` continua **literal `'pending'`**, sem nenhuma
  chamada equivalente a `configuredChannels()`/`whatsappChannelConfigured()` para o e-mail. O
  comentário nas linhas 132-135 do próprio arquivo admite a lacuna ("O atalho não chama
  deliverQuoteConfirmationsNow, então repete aqui a única pergunta... existe provedor de
  WhatsApp...": só repete a pergunta para WhatsApp, não para e-mail).
- Esse é exatamente o código já lido e confirmado nesta mesma sessão no lote div-008 (item
  DV-072, veredito MANTIDO/PARCIAL) — não houve nenhum commit entre a reverificação daquele
  lote e esta que tocasse `api/_lib/leadHandler.ts`.
- Logo, quando uma submissão de orçamento é uma repetição idempotente (ex.: o visitante clica
  "Enviar" duas vezes, ou o cliente reenvia o mesmo `clientRequestId` por timeout de rede) **ou**
  chega perto do fim do orçamento de tempo da requisição, o visitante continua vendo "Registrado
  para envio" para o e-mail mesmo sem `RESEND_API_KEY`/`SITE_EMAIL_FROM` configurados — a falha
  original do PF-14 persiste nesse caminho, que é um caminho real de produção, não um caso de
  borda teórico sem uso.

**Veredito:** CORRIGIDO. Estado correto: PARCIAL (não IMPLEMENTADO) — o caminho normal de
confirmação (`api/notifications.ts`) foi corrigido pelo commit `804efbc`/#215, mas o atalho de
repetição idempotente/pouco-tempo-restante em `api/_lib/leadHandler.ts:137` ainda devolve
`email: 'pending'` sem checar o provedor, deixando a promessa de PF-14 quebrada nesse caminho —
o mesmo gap que o lote div-008 (DV-072) já havia confirmado hoje.

## DV-129 — Números de aceite de `EXECUCAO_CORRECOES` (15 migrations, 118 pgTAP, 180 Vitest, 818 KiB) são fotografia de 12/09

**Conclusão do outro agente:** DIVERGÊNCIA — mantida.

**Tentativa de refutação:** procurei se o cabeçalho do documento (linhas 4-6, que fala de uma
*outra* revisão como "fotografia") também cobre a seção "Evidências locais de aceite" mais
abaixo, o que invalidaria a pendência apontada.

- `docs/EXECUCAO_CORRECOES_20260912.md:1` tem o título com a data "12/09/2026"; `:4-6` diz
  textualmente "A revisão anterior [`REVISAO_POS_MIGRATIONS_20260912.md`] permanece preservada
  como fotografia do commit `b789e45…`; este arquivo não reescreve o resultado histórico" — é
  sobre o documento **anterior**, não uma declaração de que os próprios números de
  `EXECUCAO_CORRECOES` (mais abaixo, na seção "Evidências locais de aceite", `:52-57`) também
  são só fotografia. Nenhuma frase na seção de evidências avisa o leitor para não usar os
  números como estado atual.
- Contagens de hoje: `ls site-supabase/supabase/migrations | wc -l` = **77** (doc diz 15);
  `ls site-supabase/supabase/tests/database | wc -l` = **38** (doc diz 118 pgTAP — aqui o doc
  conta asserções/testes, não arquivos, mas mesmo o número de arquivos pgTAP já multiplicou por
  2,5×, confirmando o tempo passado). `git log --oneline a9dab6d..HEAD --
  docs/EXECUCAO_CORRECOES_20260912.md` = vazio — o arquivo não foi tocado desde 20/11, a
  defasagem já existia e persiste.
- Não há impacto funcional: nenhuma rotina de CI ou script lê este documento para decidir algo
  (`grep -rl "EXECUCAO_CORRECOES_20260912"` não aparece em `.github/workflows/`, `scripts/` nem
  `package.json`).

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA — a seção "Evidências locais de aceite" não
está rotulada como fotografia (só o documento anterior citado nas linhas 4-6 está); os números
(15/118/180/818 KiB) estão defasados (hoje: 77 migrations, 38 arquivos pgTAP); sem impacto
funcional.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-121 | MANTIDO | OBSOLETO |
| DV-122 | CORRIGIDO (contagem de relações: 19, não 21) | IMPLEMENTADO |
| DV-125 | MANTIDO | DIVERGÊNCIA |
| DV-128 | CORRIGIDO | PARCIAL (não IMPLEMENTADO) |
| DV-129 | MANTIDO | DIVERGÊNCIA |

A refutação de fundo deste lote é o DV-128: o caminho normal de confirmação foi corrigido
(`804efbc`/#215), mas o atalho idempotente em `api/_lib/leadHandler.ts:137` continua devolvendo
`email: 'pending'` sem checar provedor — o mesmo gap que o lote div-008 (DV-072) já havia
confirmado na mesma sessão, hoje. DV-122 teve só uma contagem corrigida (19 relações, não 21),
sem mudar o veredito. DV-121, DV-125 e DV-129 se sustentam sem alteração.
