# Reverificação de docs/REVISAO_PRODUTO_230_20260928.md contra o código de hoje (29/11/2026)

HEAD no momento desta reverificação: `3a436b1` (origin/main, 28/11/2026) + commits locais desta sessão de auditoria. Base da auditoria anterior: `a9dab6d` (20/11/2026). Regras e rótulos: `docs/contexto/` da branch `contexto` e brief interno da sessão (`SOMENTE LEITURA` no código de produto — este documento é o único artefato escrito).

## Escopo e método (leia antes das tabelas)

`docs/REVISAO_PRODUTO_230_20260928.md` é uma tabela de **239 linhas** (UX01–UX100, LK01–LK50, GR01–GR50, AC01–AC29) que o próprio documento já apresenta como **não recertificado individualmente**: a esmagadora maioria das células começa com "Histórico preservado, sem recertificação individual" — ou seja, o documento já se declara herdado de auditorias anteriores (principalmente `REVISAO_PLANOS_20260928.md` e o CSV `MATRIZ_FECHAMENTO_PLANOS_20260912.csv`), não uma reconferência do código em 28/09.

Reconferir as 239 linhas uma a uma com caminho ponta-a-ponta (regra 1 do brief) excede o orçamento desta rodada. Priorizei:

1. **Toda célula com afirmação concreta e datável** (número, nome de arquivo, PR, commit, status de CI/remoto) — essas são as que podem ter ficado desatualizadas nos 46 commits de `a9dab6d..HEAD` e nos ~2 meses desde 28/09. Reconferidas uma a uma abaixo, com evidência.
2. **Os itens citados no brief da sessão** (PF-01/#259, #212, #213, #67) e os que a própria auditoria anterior (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`) já havia tratado, para herdar `ref_anterior` sem tratá-lo como prova.
3. Os **demais ~210 itens** ("Histórico preservado…" sem número/arquivo/PR verificável) ficam listados em bloco no final como **NÃO VERIFICADO nesta rodada** — não porque haja indício de erro, mas porque reconferir qualitativamente cada um exigiria o mesmo esforço de uma auditoria de produto inteira nova, fora do orçamento combinado. Quem decidir investir nisso deve abrir uma rodada dedicada por trilha (UX/LK/GR/AC), como já se fez para os lotes "div-005/008/010" nesta mesma sessão.

## Itens com evidência concreta reconferida hoje

### PRs citadas pelo documento ou pelo brief

| PR | Documento dizia (28/09 ou brief) | Estado real hoje (MCP GitHub, leitura) |
|---|---|---|
| #67 | UX100: "release falha no Analytics e PR67 aberto" | **Merged** em 2026-09-28T18:03:55Z (`f1117b2`), título "fix(ci): detector de drift consulta deployment ativo". Não está aberta. UX100/LK50 citam PR67 como pendência atual — **DIVERGÊNCIA**: a PR já foi mergeada há 2 meses. |
| #212 | Brief: "verifique se #212 ainda está aberta" | **Merged** em 2026-11-20T13:55:13Z (`1bb2a90`), "fix: limpa contexto da campanha quando o recorte sai do catálogo" (PF-39). Fechada. |
| #213 | Brief: "verifique se #213 ainda está aberta" | **Merged** em 2026-11-20T16:34:13Z (`5ad589f`), "feat: permite ajustar o contexto da campanha no orçamento" (PF-41). Fechada. |
| #259 | Brief: PR aberta, código dela não conta como implementado | Confirmado **state: open**, `mergeable_state: blocked`, corpo cita Regra 8 (migration DDL no banco isolado — aguarda aval do dono). Título: "feat: alerta comercial tambem para ajuste pedido pelo titular (PF-01)". |

### UX70 / LK45 / UX68 — aviso ao comercial quando chega orçamento/contato/ajuste

- Doc (28/09): UX70 "Fila de confirmação ao cliente não encaminha ao comercial; adaptador/destino operacional não localizado."
- Código hoje: `api/_lib/commercialTeamAlerts.ts` (webhook `COMMERCIAL_TEAM_WEBHOOK_URL` **ou** e-mail via `RESEND_API_KEY`+`SITE_EMAIL_FROM`, `commercialAlertChannel()`), `api/commercial-alerts.ts` (cron de entrega), `src/pages/BackofficePage.tsx`, `src/lib/commercialBackoffice.ts`. Introduzido por `0840b55` "feat: alerta comercial de orçamento (PF-01) (#116)" em **2026-11-11** — ou seja, **depois** da data do documento (28/09) e **depois** da baseline anterior relevante, mas já incorporado ao `main` há quase 3 semanas. Canal de e-mail como alternativa ao webhook chegou em `05855d6`/`b68f5cc` (24/11).
- **DIVERGÊNCIA** (documento × código de hoje): para orçamento e contato, o adaptador/destino existe e está no `main`. **Mas** para o caso específico "ajuste" citado por UX77/PF-01, o aviso **ainda não dispara** — é exatamente o que a PR #259 (aberta, bloqueada pela Regra 8) está fechando agora. Estado real resumido: PARCIAL — orçamento/contato alertam o comercial em produção (se a env `COMMERCIAL_TEAM_WEBHOOK_URL`/`RESEND_API_KEY` estiver configurada, o que é estado remoto e fica NÃO VERIFICADO); ajuste não alerta ainda.
- `ref_anterior`: linha 69 de `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` — "PARCIAL: orçamento e contato enfileiram e o cron `/api/commercial-alerts` entrega por webhook; ajuste não; destino depende de env remota" (#116, #158) — consistente com o achado de hoje.

### UX92 / LK49 — Web Analytics desabilitado / smoke 404

- Doc: "Web Analytics desabilitado na API Vercel; smoke404."
- Código: `@vercel/analytics/react` está importado e renderizado em `src/App.tsx:2`, com `track()` em `src/lib/analytics.ts` e `src/lib/clientObservability.ts`, e menção ao Vercel Web Analytics em `src/pages/PrivacyPage.tsx:17`. O componente **não** foi adicionado recentemente (não aparece em `a9dab6d..HEAD`), já estava presente em 28/09.
- A afirmação é sobre o **painel/feature remota da Vercel** (habilitar Web Analytics no projeto) e sobre um teste de fumaça que bate 404 — nenhum dos dois é visível no código local. **NÃO VERIFICADO (estado remoto: painel Vercel e execução do smoke test não são acessíveis a este agente — regra 5 do brief).**

### UX98 — "62 migrations; dry-run atual sem pendências"

- Código hoje: `ls site-supabase/supabase/migrations/*.sql | wc -l` → **77** migrations (não 62). Crescimento esperado nos 46 commits recentes (notificação, back-office, LGPD etc.); o próprio documento já data o número a 28/09, então isto não é uma divergência editorial, é uma métrica que desatualizou pelo tempo — sinalizo para quem for atualizar o documento, não como erro do documento à época.
- Dry-run atual: não executado nesta rodada (ferramenta de escrita em banco está fora do escopo somente-leitura); ficha como **NÃO VERIFICADO** quanto ao estado de pendências de hoje.

### UX99 — "399 testes aprovados, mas dois probes F28 falham"

- PR #259 (28/11) cita "**39 arquivos / 1045 testes**" só para a suíte pgTAP do banco isolado, e PR #213 (20/11) cita "Suíte completa: 524/525 passaram" para a suíte vitest do front — ambos números diferentes de "399" e de datas diferentes entre si. Não roda a suíte completa nesta rodada (regra 6 do brief). **NÃO VERIFICADO** o número exato hoje; o que está confirmado é que o número de 399 do documento (28/09) está desatualizado pelos PRs já mergeados depois dessa data.
- Não encontrei commits de `F28` em `a9dab6d..HEAD` (`git log --oneline a9dab6d..HEAD | grep -i f28` vazio): nenhuma correção dos "dois probes F28" aconteceu nessa janela. Sem evidência de mudança — mantenho o estado do documento (PARCIAL/pendente) para UX79/UX88/AC10, que tratam do mesmo F28-01/02 (ver abaixo).

### UX100 / LK50 — "Main 40e05ab publicada; release falha no Analytics e PR67 aberto"

- `40e05ab` existe no histórico (`fix: hardening do release.yml — 5 bugs de robustez corrigidos`), mas **não é o HEAD atual** (`3a436b1`, muitos commits depois). PR #67 está **mergeada**, não aberta (ver tabela acima). **DIVERGÊNCIA**: a frase descreve um estado de `main` e de uma PR que já avançou — hoje faz 46 commits que esse snapshot não cobre.

### GR42 — "Secret scanning/push protection desativados; Actions ainda com permissões amplas"

- `github_get_repo` (leitura, hoje): `security_and_analysis.secret_scanning.status = "enabled"`, `secret_scanning_push_protection.status = "enabled"`, `dependabot_security_updates.status = "enabled"`.
- **DIVERGÊNCIA** (documento × estado real de hoje) — mas já esperada: `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:414` já lista "GR42 (#194)" entre os itens fechados por PR, então o documento de 28/09 só não capturou esse fechamento posterior. `ref_anterior`: linha 414 do AUDITORIA_PLANEJADO (citada, não tratada como prova — o estado foi confirmado agora via API do GitHub, não pelo texto do outro documento).
- Não confirmei nesta chamada o nível de permissões do Actions (`allowed_actions`) — ficaria para uma chamada dedicada de `github_get_actions_permissions`; **NÃO VERIFICADO** essa segunda metade da frase.

### UX79 / UX88 / AC10 — F28-01/02 (favoritos, troca de titular)

- Doc: "F28-01 despacha ação após troca de titular; isolamento global não fechado" (UX79); "F24 corrigidos; F28-01/02 impedem fechamento de concorrência" (UX88); "F28-01 reproduz despacho de favorito após mudança de sessão; refresh real não homologado" (AC10).
- `git log --oneline a9dab6d..HEAD | grep -i "favorit\|f28"` não retornou nenhum commit. Sem evidência de que F28-01/02 tenham sido tocados desde 20/11 (nem desde 28/09, pela ausência de commits de favoritos nessa janela mais larga que cobri). Estado mantém-se **PARCIAL**, consistente com o documento — sem divergência encontrada aqui.

### UX65 — "Guardas presentes; PDF atualmente recusado"

- Busca por três formulações (`pdf`/`attachment`/`anexo`) em `api/_lib/`, `src/lib/`: não localizei um módulo de guarda de anexos dedicado nesta passada (o único resultado relevante foi uma migration de idempotência de anexo de briefing, `20261006134751_make_briefing_asset_attachment_idempotent.sql`, que não decide formato aceito). **NÃO VERIFICADO** com confiança nesta rodada — a busca negativa não fecha o item (regra 2 do brief) e eu não tive orçamento para abrir o handler de upload linha a linha. Fica para reconferência dedicada.

## Itens não verificados nesta rodada (bloco, por escopo)

Os códigos abaixo do documento de 28/09 trazem apenas texto qualitativo "Histórico preservado, sem recertificação individual" (ou equivalente), sem número, arquivo, PR ou commit citável que eu pudesse reconferir objetivamente dentro do orçamento desta tarefa: **UX01–UX64, UX66–UX67, UX71–UX78, UX80–UX91, UX93–UX97; LK01–LK44, LK46–LK48; GR01–GR07, GR09–GR41, GR43–GR50; AC01–AC09, AC11–AC29.** Nenhum deles entra como "IMPLEMENTADO" ou "DIVERGÊNCIA" por esta reconferência — ficam **NÃO VERIFICADO nesta rodada** (o documento já os trata como herdados, não como novo aceite; ver citação da linha 3 do próprio documento: "Este anexo não altera o ledger histórico nem transforma declaração I em novo aceite funcional").

## Divergências confirmadas (resumo)

1. **UX100/LK50**: cita PR #67 como aberta e `40e05ab` como ponta do `main`; hoje a PR está mergeada (28/09) e o `main` está 46 commits adiante (`3a436b1`).
2. **GR42**: cita secret scanning e push protection como desativados; hoje ambos estão `enabled` no repositório (confirmado via API do GitHub), consistente com o fechamento já registrado em `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:414` (GR42 #194).
3. **UX70/UX68/LK45** (parcial): o documento descreve o adaptador comercial como "não localizado"; hoje ele existe no código (`api/_lib/commercialTeamAlerts.ts`, desde `0840b55`/#116, 11/11) para orçamento e contato — mas o caso "ajuste" citado no mesmo bloco de UX77/PF-01 continua sem aviso, pendente da PR #259 (aberta, Regra 8).

## Referências cruzadas com a auditoria anterior (ref_anterior)

- PF-01 (aviso comercial, inclusive ajuste): `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:69` e `:39` — já citava #116/#158 como parcial e o "ajuste" como pendência; PR #259 (aberta hoje) é exatamente essa pendência.
- PF-39/PF-41 (UX... troca/edição de contexto de campanha): `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:144,146,458` — citava PRs #212/#213 como abertas aguardando mockup; hoje ambas estão mergeadas (ver tabela de PRs acima), então esse bloqueio **DONO (mockup)** está resolvido na prática pelo merge, a menos que o mockup tenha sido aprovado fora do que registrei aqui (não verificado).
- UX68/UX69/LK45 (entrega real de e-mail/WhatsApp): `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:471` — "código, outbox, callbacks e recuperação prontos; falta `RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_*` e `COMMERCIAL_TEAM_WEBHOOK_URL`/`_TOKEN` nos ambientes da Vercel" — estado remoto, não reverificável por este agente (NÃO VERIFICADO, mesma razão do brief regra 5).
- GR42: `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:414` (citado acima).

## Limitações desta rodada

- Não executei a suíte de testes completa (regra 6 do brief): números de "399 testes"/"524/525"/"1045 testes" citados em diferentes documentos e PRs não foram reconciliados num único run de hoje.
- Estado remoto de Vercel (Web Analytics habilitado no painel, variáveis de ambiente de notificação, resultado do smoke test) não é acessível a este agente — tudo isso fica **NÃO VERIFICADO (estado remoto)**, nunca inferido do código.
- `docs/contexto/` (branch `contexto`, regerada a cada 10 min) não foi consultada nesta passada para o estado do banco isolado — os números de migration citados vieram de contagem direta do repositório, não do ledger remoto; portanto "77 migrations no repo" não prova que todas foram aplicadas em produção.
