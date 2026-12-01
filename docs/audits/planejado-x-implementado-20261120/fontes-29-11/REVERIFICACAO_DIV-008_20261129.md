# Reverificação cética — lote div-008 (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os itens abaixo, lidas
> contra o código de hoje (`main`, HEAD `3a436b1`, origin/main 28/11/2026). Base da auditoria
> anterior: `a9dab6d` (20/11).

## DV-072 — Privacidade promete confirmação por e-mail; atalho idempotente ainda devolve `email: 'pending'` sem checar provedor

**Conclusão do outro agente:** PARCIAL — mantida, com uma correção de citação.

**Tentativa de refutação:** se a conclusão estivesse errada, o esperado seria encontrar que o
atalho também checa o provedor de e-mail (como já checa o de WhatsApp), ou que o parágrafo da
`PrivacyPage` não existe/não cobre o caso "Indisponível".

- `api/_lib/leadHandler.ts:131-138`: quando `result.duplicate` (repetição idempotente) ou o
  tempo restante é menor que `MIN_CONFIRMATION_WINDOW_MS`, o atalho monta o resultado nesta
  linha exata (:137):
  `{ email: 'pending' as const, whatsapp: payload.notificationPreferences.whatsappCopy ? (whatsappChannelConfigured() ? 'pending' as const : 'unavailable' as const) : 'not_requested' as const }`.
  `email` é literal `'pending'`, sem nenhuma chamada equivalente a `whatsappChannelConfigured()`.
  Comentário nas linhas 133-136 confirma a intenção (repetir a pergunta do WhatsApp), mas só a
  implementa para WhatsApp.
- `git show a9dab6d:api/_lib/leadHandler.ts` tem a mesma linha, idêntica — o atalho nunca foi
  tocado desde 20/11 (`git log --oneline a9dab6d..HEAD -- api/_lib/leadHandler.ts` não lista
  nenhum commit).
- O caminho "normal" (sem atalho), `deliverQuoteConfirmationsNow` em `api/notifications.ts:629-634`,
  já faz a checagem simétrica para os dois canais: `configured = configuredChannels()` e, na
  linha 633, `if (!configured.includes('email')) result.email = 'unavailable';`. Essa linha
  **não existia** em `a9dab6d` (`git show a9dab6d:api/notifications.ts` tinha só a checagem do
  WhatsApp, sem a de e-mail) — foi adicionada pelo commit `804efbc` ("fix: promessas honestas em
  orcamento e catalogo (PF-14, PF-19, PF-20, PF-21)", #215), que **não** tocou
  `api/_lib/leadHandler.ts` (`git show 804efbc --stat`). Ou seja: o PF-14 corrigiu o caminho
  principal e deixou o atalho assimétrico — exatamente a lacuna apontada.
- `configuredChannels()` (`api/notifications.ts:386-394`) não é exportada; só
  `whatsappChannelConfigured()` (`:382-384`) é. Não existe hoje uma `emailChannelConfigured()`
  reaproveitável — confirma que a checagem de e-mail realmente falta no atalho, não é só uma
  chamada perdida.
- Não há polling: `src/pages/QuotePage.tsx:359,462-466` grava `confirmations` uma única vez, no
  retorno da submissão, e exibe o rótulo estático (`confirmationDeliveryLabel`); não há nova
  consulta depois. Logo, se o atalho responder, o visitante vê "Registrado para envio" mesmo
  quando `RESEND_API_KEY`/`SITE_EMAIL_FROM` não existem no ambiente — e nunca verá outra coisa
  nessa tela.
- Documento: a frase aparece em `src/pages/PrivacyPage.tsx:20` (seção "8. Confirmações por
  e-mail e WhatsApp"), não na linha 16 citada pelo outro agente — linha 16 é a seção "4. Área
  do Cliente", sobre outro assunto. Corrigindo a citação: "Ao registrar um orçamento, geramos
  uma confirmação transacional por e-mail..." está na mesma linha 20, e o parágrafo seguinte
  (ainda linha 20) já cobre "Indisponível no momento" — confirmado por
  `grep -n "geramos uma confirmação transacional\|Indisponível no momento" src/pages/PrivacyPage.tsx`.
- `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql`
  (corte de backlog, F-11/#234) realmente existe e cancela entregas com mais de 30 dias
  (`notification_policy():54`, `max_age interval '30 days'`), mas isso é limpeza de fila —
  não corrige o texto que o atalho devolve na hora da submissão.

**Veredito:** CORRIGIDO (só a citação). Estado correto: PARCIAL — a conclusão de fundo do outro
agente está certa (o atalho de `api/_lib/leadHandler.ts:137` continua devolvendo `email:
'pending'` fixo, sem a checagem de provedor que o caminho principal ganhou em `804efbc`/#215);
a única imprecisão encontrada foi a linha citada no documento: o parágrafo afirmativo e o
parágrafo de ressalva da `PrivacyPage.tsx` estão ambos na **linha 20** (seção 8), não na
linha 16.

## DV-073 — RN-NOT-04 (corte de idade/spam na fila de notificação): documento desatualizado, código correto

**Conclusão do outro agente:** IMPLEMENTADO — mantida.

**Tentativa de refutação:** se a conclusão estivesse errada, o esperado seria a migration citada
não existir, não cobrir spam/e-mail anonimizado, ou os claims não aplicarem o critério.

- `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql`
  existe. `site_private.notification_policy()` (:40-55) define `max_age interval '30 days'`
  (:54). `site_private.notification_delivery_is_eligible` (:68-97) exige
  `p_created_at >= now() - p_max_age` (:79) e, para `quote`/`contact`, `status <> 'spam'`
  (:85, :92) e `email not like '%@erased.invalid'` (:86, :93) — cobre idade, spam e anonimização
  por direito ao esquecimento, como a conclusão afirma.
- Os quatro claims aplicam o critério: `claim_site_notification_deliveries` (:256) usa
  `not ...is_eligible` para aposentar o que saiu da janela (:307-308) e
  `and ...is_eligible` para só reivindicar o elegível (:344-345); os mesmos padrões aparecem em
  `claim_site_quote_notification` (:396, :412, :960), `claim_site_commercial_team_alert`
  (:449, :465, :1019) e `claim_site_commercial_team_alerts` (:521, :553) — confirmado por
  `grep -n "notification_delivery_is_eligible" <migration>`.
- Teste dedicado: `site-supabase/supabase/tests/database/notification_backlog_cutoff.test.sql`
  (590 linhas, `plan(53)` em `:13`) cria pedidos em `spam`, com e-mail `@erased.invalid` e com
  mais de 40 dias (`:33-43`, `:67,72`) e verifica que `notification_delivery_is_eligible`
  devolve falso para todos (`:94-98` e adiante) — não é teste vazio/trivial.
- Estado em produção: `git show origin/contexto:docs/contexto/00-INDEX.md` (snapshot de
  10/10 min) lista a migration em `docs/contexto/supabase/migrations/` e o snapshot de função
  `docs/contexto/supabase/functions/public/claim_site_notification_deliveries__11c619f28ccc4b6d.sql`
  contém `notification_delivery_is_eligible` nas linhas 48-49 e 85-86 — confirma que o código
  aplicado no banco isolado já usa o critério novo, não apenas o repositório.
- Documento: `analise-prs/regras-de-negocio.md:81` ainda lista
  `RN-NOT-04 | Sem corte de idade/cancelamento: ... | 20260923200000:80-110 + PF-11 | VIGENTE` —
  cita a migration **antiga** (`20260923200000`) e o rótulo `VIGENTE`, sem mencionar a migration
  `20261122060000` que resolveu a lacuna. Nenhuma outra linha do arquivo atualiza RN-NOT-04.

**Veredito:** MANTIDO. Estado correto: IMPLEMENTADO (código e produção); falta só atualizar
`analise-prs/regras-de-negocio.md:81` para "resolvida", citando `20261122060000` em vez de
`20260923200000`.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-072 | CORRIGIDO (citação de linha) | PARCIAL |
| DV-073 | MANTIDO | IMPLEMENTADO |

Nenhuma das duas conclusões de fundo foi refutada. Em DV-072, a única correção foi a linha
citada na `PrivacyPage.tsx` (20, não 16); a lacuna de código no atalho de
`api/_lib/leadHandler.ts:137` se confirma. Em DV-073, código, teste e snapshot de produção
confirmam a implementação; falta apenas atualizar o documento de regras de negócio.
