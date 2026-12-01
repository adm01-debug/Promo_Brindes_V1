# Anexo 10 — Reverificação de 29/11/2026 contra o HEAD `3a436b1`

Reverificação item a item de tudo que a leva de 20/11 (e a varredura complementar que a sucedeu) tinha catalogado como pendente, divergente ou não verificado, lida de novo contra o código do dia 29/11/2026. Cada item com contraprova cética passou por um segundo agente tentando refutar a conclusão; quando a contraprova mudou o veredito, o estado abaixo é o da contraprova. Itens que **não constam** aqui (ver lista de exclusão no fim de cada seção) não foram reverificados nesta rodada — mantêm o estado de 20/11 e precisam de uma nova passada.

## A. Itens PF-xx que mudaram de estado

| PF | Estado em 20/11 | Estado em 29/11 | Mudou desde 20/11 (resumo) |
| --- | --- | --- | --- |
| PF-2 | BLOQUEADO | **PARCIAL** | **CORREÇÃO DE RÓTULO (não houve mudança de código):** o estado BLOQUEADO atribuído em 11/10/20/11 estava errado — já existia status operacional parcial (`new/triaged/in_progress/quoted/closed/spam`), então o estado correto sempre foi PARCIAL, não BLOQUEADO. |
| PF-3 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | **CORREÇÃO (fatia 14 de 29/11, contradiz a seção "Reverificação de 28/11/2026" abaixo, linha PF-03 → IMPLEMENTADO):** as RPCs existem e estão aplicadas no banco isolado, mas `site_private.commercial_operators` está vazia em produção (confirmado no snapshot da branch `contexto`) e toda RPC comercial exige um operador cadastrado nessa tabela — nenhuma funciona de fato até o dono indicar quem é o operador. Estado correto: PARCIAL-VALIDAÇÃO, não IMPLEMENTADO. Dupla verificação (primeira passada e contraprova) confirmaram o mesmo achado de forma independente. |
| PF-4 | COMPLETO | **BLOQUEADO** | sim: fc29771(#225) criou commercial_operators e o back-office; e249b52(#230) é a correção da mensagem de limite de 3 ajustes (F-04); a6cd533(#235), 53252ed(#242) e 971d8d1 são docs/reconciliação posteriores. Mesmo bloqueio do PF-03 (allowlist vazia): o rótulo correto é BLOQUEADO (decisão/pessoas), não PARCIAL-VALIDAÇÃO. |
| PF-5 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | **CORREÇÃO (fatia 14 de 29/11, contradiz a seção "Reverificação de 28/11/2026" abaixo, linha PF-05 → IMPLEMENTADO):** o produtor do evento `proposal_published`/"Proposta disponível" existe, mas está atrás da mesma allowlist vazia do PF-03 — nenhuma mensagem real foi publicada ainda. Estado correto: PARCIAL-VALIDAÇÃO, não IMPLEMENTADO. |
| PF-6 | PARCIAL-VALIDAÇÃO | **NÃO VERIFICADO** | sim: api/_lib/commercialTeamAlerts.ts ganhou o canal de e-mail (commercialAlertChannel, deliverCommercialAlertByEmail) após a9dab6d; tests/api/commercial-team-alerts.test.ts cresceu com o bloco 'canal de e-mail (sem webhook do time)' (linha 205). O levantamento de código está correto, mas o rótulo depende de env var só lida na Vercel (inacessível) — correto é NÃO VERIFICADO, não PARCIAL-VALIDAÇÃO. |
| PF-19 | DIVERGÊNCIA | **IMPLEMENTADO** | sim: commit 804efbc (PR #215, "promessas honestas…") já condicionou o fallback por `allowsPersonalization` em `ProductCard.tsx:57` antes de 20/11, mas o item nunca tinha sido reverificado — fecha agora. |
| PF-109 | COMPLETO | **PARCIAL** | **CORREÇÃO DE RÓTULO (não houve mudança de código entre 22/11 e 29/11):** a tabela de 20/11 marcava este item como COMPLETO após a reconciliação de 17 das 230 linhas em 22/11 (#231), mas restam 213 linhas da matriz sem reconciliação linha a linha — o estado correto é PARCIAL, não COMPLETO. |
| PF-125 | NÃO INICIADO | **PARCIAL** | **CORREÇÃO (fatia 14 de 29/11, contradiz a seção "Reverificação de 28/11/2026" abaixo, linha PF-125 → IMPLEMENTADO):** perfil, exportação e exclusão de conta estão prontos, mas "preferências" (canal de contato, opt-in/opt-out, frequência) continua sem UI, RPC ou coluna dedicada — estado correto: PARCIAL, não IMPLEMENTADO. |
| PF-11 | PARCIAL | **IMPLEMENTADO** | sim: c93830f (#234, 'corte de backlog da fila de notificações (F-11)'), migration 20261122060000_add_notification_backlog_age_cutoff.sql (nova; ausente em a9dab |
| PF-12 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 883ff95 (#233, 'supressão de bounce e reprocessamento auditado da fila (F-12)'), migration 20261122050000_add_notification_suppression_and_reprocessing.sql |
| PF-20 | DIVERGÊNCIA | **IMPLEMENTADO** | sim: 804efbc (PR #215, 'promessas honestas… PF-20') trocou o sufixo do chip; arquivos depois tocados por 5ad589f (#213), 64e1dcc (#223) e 50e5cf4 (#238), sem re |
| PF-21 | DIVERGÊNCIA | **IMPLEMENTADO** | sim: 804efbc (PR #215) passou a retornar boolean e a condicionar o aviso; QuotePage.tsx tocado depois por #213, #223 e #238, que mantiveram a lógica |
| PF-24 | PARCIAL | **IMPLEMENTADO** | sim: 66ed450 (#220, 21/11, F-30 LGPD) criou get_my_data_access, correct_my_data e a seção 'Seus dados' com o formulário de perfil. Migration 20261121110000 já e |
| PF-30 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 66ed450 (#220, 21/11) criou RPCs, a trilha site_private.subject_right_requests, a UI e o texto do §9; a6cd533 (#235) redefiniu export_my_data para incluir  |
| PF-34 | NÃO INICIADO | **PARCIAL** | sim: 53252ed (#242, 23/11) criou a migration 20261122110000_add_pii_read_audit.sql, o teste pgTAP pii_read_audit.test.sql e os tipos em src/types/site-database. |
| PF-37 | PARCIAL | **PARCIAL-VALIDAÇÃO** | sim: d7f09b6 (PR #226, mergeada em 22/11) mudou src/components/CampaignFinder.tsx e CampaignFinder.test.tsx. Também 01b873c (#211) e 50e5cf4 (#238) tocaram o ar |
| PF-38 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 01b873c (PR #211, mergeada em 20/11 às 11:21Z, depois da base a9dab6d) mudou src/components/CampaignFinder.tsx (+13), CampaignFinder.test.tsx (+37) e src/l |
| PF-39 | NÃO INICIADO | **PARCIAL** | sim: 1bb2a90 (PR #212, 20/11) limpa o contexto do carrinho quando o recorte de campanha passa de ativo a inativo (src/lib/useCatalogPageState.ts e .test.tsx). 5 |
| PF-40 | PARCIAL | **PARCIAL-VALIDAÇÃO** | sim: 64e1dcc (#223, 21/11). Também tocaram os mesmos arquivos a3e9e21 (#221, SKU exato), d7f09b6 (#226), 1bb2a90 (#212) e 01b873c (#211) |
| PF-41 | NÃO INICIADO | **PARCIAL** | sim: 5ad589f (#213, mergeada em 20/11 13:34, depois da base a9dab6d das 07:56), com 50e5cf4 (#238) adicionando eventos campaign_context_adjusted |
| PF-42 | PARCIAL | **BLOQUEADO** | não: ConversationForm.tsx recebeu só eventos de funil (ec7e478, #228), sem tocar a regra; api/_lib/contracts.ts não teve commit em a9dab6d..HEAD; QuotePage.tsx  |
| PF-45 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 28a86e8 (#236, "feat: por que este produto e ideias de uso (F-45)"), que cria src/lib/productApplications.ts, src/components/ProductApplications.tsx, src/l |
| PF-47 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 957fa44 (#222, 21/11) criou src/lib/whatsappContact.ts e o teste, colocou o CTA em ContactPage/Layout (barra de atendimento e rodapé), o evento whatsapp_op |
| PF-54 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 50e5cf4 (PR #238, 22/11) adicionou o feedback e os quatro eventos. Arquivos: src/pages/QuotePage.tsx (+66), src/lib/analytics.ts (+13), src/styles.css, src |
| PF-55 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | sim: 9900f5a (PR #240, 23/11) criou docs/inventario-afirmacoes/{afirmacoes.json,INVENTARIO.md,CHECKLIST-PERSUASAO.md}, scripts/validate-commercial-claims.mjs, s |
| PF-56 | PARCIAL | **PARCIAL-VALIDAÇÃO** | sim: a771c02 (PR #239, mergeada 23/11) criou docs/aprovacoes-visuais/registro.json + REGISTRO.md, scripts/validate-visual-approvals.mjs (196 linhas) e tests/val |
| PF-60 | PARCIAL | **PARCIAL-VALIDAÇÃO** | sim: eca586e (#252, capa por coleção) e ca4937e (#256, capa por data). `git diff --stat a9dab6d HEAD` mostra +43 PNG em public/images/og/, além de mudanças em a |
| PF-75 | DIVERGÊNCIA | **IMPLEMENTADO** | sim: 20f6600 (#237) criou `api/health.ts`, `tests/api/health.test.ts` e o check de /api/health no smoke. Depois, 87bf876 (#257) passou a chamar /api/health ante |
| PF-81 | DIVERGÊNCIA | **NÃO INICIADO** | não: `git log a9dab6d..HEAD -S'finalize_briefing_asset_retention'` e `-S'finalize_site_storage_retention'` = vazios. api/retention.ts mudou em 8543dac (#232) e  |
| PF-82 | NÃO INICIADO | **IMPLEMENTADO** | sim: abcd725 (#227, 22/11) adicionou site-supabase/supabase/tests/database/storage_authenticated_rls.test.sql (+432 linhas, plan(43)) |
| PF-87 | NÃO INICIADO | **PARCIAL** | sim: 8543dac (#232, 22/11) criou site_private.cron_heartbeats, as RPCs record_cron_heartbeat/check_cron_heartbeats, /api/cron-watchdog (cron */30) e o heartbeat |
| PF-90 | NÃO INICIADO | **PARCIAL** | sim: 180c09a (#229, 22/11) mudou docs/RUNBOOK_REVISAO_MENSAL_BANCO.md (+105/-?). O commit registra a primeira execução com dados de produção, corrige a coluna d |
| PF-92 | PARCIAL-VALIDAÇÃO | **PARCIAL** | sim: ec7e478 (#228) colocou contact_submitted, contact_draft_opened e briefing_asset_uploaded no contrato e nos componentes, com testes. Também tocaram analytic |
| PF-93 | NÃO INICIADO | **PARCIAL-VALIDAÇÃO** | não no bloco de rollback. Mexeram no release.yml e no runbook sem tocar nele: aff8698 (#251) só acrescentou --include-all ao supabase db push (release.yml:106-1 |
| PF-95 | NÃO INICIADO | **PARCIAL** | sim: 71d41c6 (#241, 'chore: CI mais barata e rapida (F-95)'), que adicionou o composite e o cache de navegadores no quality.yml. git diff --stat a9dab6d HEAD -- |
| PF-120 | NÃO INICIADO | **PARCIAL** | sim: ec7e478 (#228, selection_item_removed, shared_selection_opened, has_query em catalog_result_viewed, contact_*, briefing_asset_uploaded) e 957fa44 (#222, wh |

Evidência completa de cada mudança:

### PF-11 — Corte de idade e cancelamento do backlog da fila; não enviar a pedido em spam nem a titular apagado
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: c93830f (#234, 'corte de backlog da fila de notificações (F-11)'), migration 20261122060000_add_notification_backlog_age_cutoff.sql (nova; ausente em a9dab6d). Também 883ff95 (#233), que deixou os claims respeitando supressão e titular apagado.
- **Quem destrava:** —
- **O que falta:** No automático, nada. A ressalva operacional é o corte manual pelo back-office (/admin/orcamentos → cancel_site_notification_backlog), que exige operador ativo em site_private.commercial_operators. O snapshot mostra cerca de 0 linhas nessa tabela (origin/contexto:docs/contexto/supabase/stats.md:41), então o botão hoje responde 42501 not_a_site_operator até um operador ser cadastrado. Isso pertence ao back-office (F-03/PF-03), não ao corte em si.
- **Evidência:** Tentei refutar e não consegui. A migration está no ledger do snapshot (origin/contexto:docs/contexto/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql). As funções em produção batem com o repo. origin/contexto:docs/contexto/supabase/functions/site_private/notification_delivery_is_eligible__688010bcb360649f.sql:7-21 exige created_at >= now()-max_age, status <> 'spam' e e-mail que não seja '%@erased.invalid'. notification_policy() devolve max_age de 30 dias (repo 20261122060000:40-55). Os 4 claims publicados usam o critério: claim_site_notification_deliveries__11c619f28ccc4b6d.sql:48,85, claim_site_quote_notification__f6ec65ff8c71cfc9.sql:44-50, claim_site_commercial_team_alert__4e5baeb66e28f689.sql:36-40 e claim_site_commercial_team_alerts__67cd87fada5f4e01.sql:35,67. Ao entrar em spam, update_site_quote_status__a39ea2c9c91cc9cf.sql:60-64 chama cancel_ineligible_notification_backlog. Titular apagado: erase_customer_data__cf38ec4b06ca4409.sql:56 atualiza notification_deliveries e :65,93 grava 'titular-…@erased.invalid'; delete_my_data:19 chama erase_customer_data. Nenhuma migration posterior (20261122070000/080000/110000) redefine os claims nem o critério (grep vazio). Entradas: vercel.json:8 (/api/notifications a cada 15 min) e :9 (/api/commercial-alerts a cada 5 min). api/notifications.ts:720 e :645, api/commercial-alerts.ts:44 e api/_lib/commercialTeamAlerts.ts:358 chamam os claims. Manual: src/App.tsx:128, src/pages/BackofficePage.tsx:807 e src/lib/commercialBackoffice.ts:74 (cancel_site_notification_backlog). Teste: site-supabase/supabase/tests/database/notification_backlog_cutoff.test.sql. Ressalva fora do item: o corte manual depende de operador cadastrado. commercial_operators tem heap 0 B e 0 linhas (origin/contexto:docs/contexto/supabase/stats.md). O corte automático pelos claims não depende disso.

### PF-12 — Supressão por bounce/complaint, reprocessamento exhausted→pending, re-vínculo de evento precoce e purga de eventos órfãos
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 883ff95 (#233, 'supressão de bounce e reprocessamento auditado da fila (F-12)'), migration 20261122050000_add_notification_suppression_and_reprocessing.sql (nova; ausente em a9dab6d), api/retention.ts (+32) e o back-office. Ajustada por c93830f (#234).
- **Quem destrava:** DONO
- **O que falta:** (1) Cadastrar ao menos um operador ativo em site_private.commercial_operators. A tabela está vazia (heap 0 B, 0 linhas, origin/contexto:docs/contexto/supabase/stats.md). Não há script nem RPC no repo para isso: o grep por 'insert into site_private.commercial_operators' em migrations/scripts veio vazio. Sem operador, o reprocessamento e o relatório respondem 42501. O dono indica a conta e a engenharia insere com service_role. (2) Ensaiar um reprocessamento real pela aba do /admin/orcamentos e conferir a linha em admin_audit_log. (3) Confirmar nos logs da Vercel, ou no heartbeat 'retention', que o cron /api/retention roda o reconcile e a purga sem erro. Está NÃO VERIFICADO: não há acesso à Vercel, e o snapshot traz só a contagem de cron_heartbeats (3), não o conteúdo. notification_provider_events tem 0 linhas.
- **Evidência:** Tentei refutar e não consegui: não existe reprocessamento automático. O grep por 'reprocess' em api/*.ts e api/_lib/*.ts acha só comentários sobre exhausted. O núcleo reprocess_notification_deliveries_core (20261122050000:433-516) só é chamado pela porta pública com assert_site_operator (:518-542). Banco: migration no ledger do snapshot (origin/contexto:docs/contexto/supabase/migrations/20261122050000_add_notification_suppression_and_reprocessing.sql). Supressão: notification_request_suppressed (:200-233) usa delivery_state='bounced' ou complained_at e compara por email_hash (:33). O claim publicado aplica a supressão: claim_site_notification_deliveries__11c619f28ccc4b6d.sql:24,34,50,67,88 (suppress_notification_delivery/notification_delivery_is_claimable). Re-vínculo: reconcile_site_notification_provider_events (:327-421). Purga: purge_site_notification_provider_events__230c8f480b0f9d3f.sql:22-31 só apaga eventos com delivery_id null. Entrada automática: vercel.json:7 (/api/retention às 03:00); api/retention.ts:207-220 roda o reconcile antes da purga, e :315,319 gravam o heartbeat. Entrada manual: src/App.tsx:128, src/pages/BackofficePage.tsx:287-368,693,715-736 e src/lib/commercialBackoffice.ts:118-142. Testes: site-supabase/supabase/tests/database/notification_suppression.test.sql (plan 82) e tests/api/retention.test.ts. Termos buscados: reprocess, exhausted, commercial_operators, insert into site_private.commercial_operators, recordCronHeartbeat.

### PF-20 — Chip de escala da campanha falar em pessoas (não "un."), igual ao e-mail comercial
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 804efbc (PR #215, 'promessas honestas… PF-20') trocou o sufixo do chip; arquivos depois tocados por 5ad589f (#213), 64e1dcc (#223) e 50e5cf4 (#238), sem regressão
- **Quem destrava:** —
- **Evidência:** Fluxo positivo: o chip aparece em src/pages/CatalogPage.tsx:67 (`selectedCampaignLabels.map(... item.label ...)`), que vem de src/lib/useCatalogPageState.ts:148 `campaignLabels(campaignSelection)`. Essa função está em src/lib/campaignPresets.ts:98 e monta `Escala: ${optionLabel(CAMPAIGN_SCALES, selection.scale)} pessoas`, com rótulos em :41-44 ('Até 50', '51–200', '201–500', '500+'). Fica igual ao e-mail comercial (api/notifications.ts:251) e ao resumo do orçamento (src/lib/campaignBrief.ts:12): '51–200 pessoas'. O teste src/lib/campaignPresets.test.ts:30 espera 'Escala: Até 50 pessoas'. Tentei refutar procurando 'un.' em src/lib/campaign*.ts, src/components/CampaignFinder.tsx e api/notifications.ts. Só sobra 'un.' em campaignPresets.ts:255, no destino da explicação ('Mínimo até N un.', quantidade mínima do produto). A origem dessa linha diz 'Escala: <faixa>' sem 'un.', então não é a faixa de público. Em api/notifications.ts:284/289 o 'un.' é quantidade de itens. CampaignFinder.tsx:18 pergunta 'Quantas pessoas, aproximadamente?'. Ressalva menor fora do escopo: o resumo do CampaignFinder (:67) e a origem da explicação (:255) mostram a faixa sem a palavra 'pessoas', mas também sem 'un.'. Comandos: `git log --oneline a9dab6d..HEAD -- src/lib/campaignPresets.ts` (804efbc, 64e1dcc), grep 'campaignLabels(' e 'selectedCampaignLabels'. Teste não executado.

### PF-21 — Aviso de rascunho salvo só aparecer quando o navegador de fato salvou (saveQuoteDraft devolve sucesso/falha)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 804efbc (PR #215) passou a retornar boolean e a condicionar o aviso; QuotePage.tsx tocado depois por #213, #223 e #238, que mantiveram a lógica
- **Quem destrava:** —
- **O que falta:** Nada que bloqueie. Lacuna de teste opcional: nenhum teste força o sessionStorage.setItem a lançar erro para checar o retorno false e o aviso 'Não foi possível salvar o rascunho'.
- **Evidência:** Em src/lib/quoteDraft.ts:62 está `saveQuoteDraft(...): boolean`. Retorna false sem window (:63), true após removeItem (:73) e após setItem (:79), e false no catch (:80-85). Só há uma chamada no código (grep 'saveQuoteDraft' fora de testes): src/pages/QuotePage.tsx:202 `const saved = saveQuoteDraft({ contact, briefing })`. Se salvou, :205 limpa só o aviso que começa com 'Não foi possível', o que preserva o aviso de rascunho apagado de :266. Se falhou, :207 faz setDraftNotice('Não foi possível salvar o rascunho nesta aba…'). Em :559 aparece `{draftNotice || 'Seus dados deste formulário ficam salvos por …'}`, então a promessa de 'salvo' só aparece quando o último salvamento não falhou. Tentei refutar procurando outros pontos que prometem salvamento (grep setDraftNotice: :86, :205, :207, :266) e não achei promessa incondicional. O teste src/lib/quoteDraft.test.ts:18-22 cobre o retorno true; não há teste do caminho false. Comando: `git log --oneline a9dab6d..HEAD -- src/lib/quoteDraft.ts src/pages/QuotePage.tsx` (804efbc e outros). Testes não executados.

### PF-24 — Perfil do cliente editável (nome e empresa) no portal
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 66ed450 (#220, 21/11, F-30 LGPD) criou get_my_data_access, correct_my_data e a seção 'Seus dados' com o formulário de perfil. Migration 20261121110000 já está no ledger de produção.
- **Quem destrava:** —
- **Evidência:** Caminho completo conferido. Rota /minha-conta (src/App.tsx) abre CustomerAccountPage.tsx:84, que monta <CustomerDataSection>, sem feature flag. A carga está em :117-126 (fetchMyDataAccess, customerAccount.ts:159, rpc get_my_data_access) e preenche nome e empresa. O formulário 'Corrigir perfil' (:204-209) chama correctMyData (customerAccount.ts:199-207), que valida 2-100 e 2-150 e chama rpc correct_my_data. A RPC está em 20261121110000:261-293: valida, faz upsert em customer_profiles com coalesce em display_name e company e registra o pedido em subject_right_requests. O grant para authenticated está em :508. Nenhuma migration posterior redefine a função (grep 'function public.correct_my_data' só acha 20261121110000). Produção: migrations.md:76 lista 20261121110000, e o arquivo functions/public/correct_my_data__c2f8ee5e14c1cea4.sql no snapshot é igual ao do repo (linhas 23-27). Teste: titular_lgpd_rights.test.sql. Ressalvas que não bloqueiam: um campo em branco preserva o valor anterior, então não dá para limpar o campo; e não há e2e da seção (`grep customer-data-name|Corrigir perfil e2e` = 0).

### PF-30 — Direitos do titular LGPD art. 18 na Área do Cliente: acesso, exportação, correção, autoexclusão e registro dos pedidos
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 66ed450 (#220, 21/11) criou RPCs, a trilha site_private.subject_right_requests, a UI e o texto do §9; a6cd533 (#235) redefiniu export_my_data para incluir o texto das mensagens (20261122080000)
- **Quem destrava:** ENG
- **O que falta:** (1) Não há teste de UI nem e2e do bloco 'Meus dados e direitos': nenhum spec em e2e/ nem *.test em src/ chama exportMyData/correctMyData/deleteMyData ou o texto 'Exportar meus dados'/'Excluir minha conta'. Hoje só existe o pgTAP titular_lgpd_rights.test.sql, plan(68). (2) O §9 da PrivacyPage.tsx:21 cita 'retirar consentimentos', mas não há RPC nem UI de revogação. right_type só aceita access/export/correct/delete (migration :27). Hoje a única via é o contato do §10 (e-mail/telefone). (3) correct_my_data(p_display_name, p_company) só corrige nome e empresa do perfil. E-mail e telefone gravados nos orçamentos não podem ser corrigidos pelo titular. (4) PrivacyPage.tsx:10 ainda diz 'Última atualização: setembro de 2026', apesar de o texto ter mudado depois. (5) Falta o aceite jurídico do texto e do fluxo (ENG + jurídico).
- **Evidência:** Rota /minha-conta → src/pages/CustomerAccountPage.tsx: :8 importa as funções, :198 Exportar, :205 correctMyData, :150 e :220 excluir. Funções em src/lib/customerAccount.ts. Migration 20261121110000_add_titular_lgpd_rights_rpcs.sql: :24-29 tabela com o check, :262 correct_my_data só com nome e empresa. Das migrations posteriores, só 20261122080000 toca o export. O snapshot origin/contexto tem as migrations e as funções export/get_my_data_access/correct/delete_my_data em docs/contexto/supabase/functions/public/, ou seja, estão aplicadas. Buscas por teste: grep -rniE 'exportar meus|excluir minha conta|my_data' em e2e e src *.test/*.spec deu vazio. src/lib/customerAccount.rpc.test.ts só testa get_my_quote_requests. PrivacyPage.test.tsx só testa o §8. Buscas por revogação: grep -rniE 'revog|revoke|retirar consent|withdraw' em src, api, shared e migrations só achou a revogação de seleção compartilhada. ConversationForm.tsx:135 tem só o checkbox de aceite, sem retirada.

### PF-34 — Auditoria de leitura (SELECT em PII) via pgaudit ou RPC com log
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 53252ed (#242, 23/11) criou a migration 20261122110000_add_pii_read_audit.sql, o teste pgTAP pii_read_audit.test.sql e os tipos em src/types/site-database.types.ts
- **Quem destrava:** ENG-REGRA8
- **O que falta:** (1) A limpeza da trilha não roda. A função public.purge_site_pii_read_audit_log existe (migration :81-112) e está no banco (snapshot functions/public/purge_site_pii_read_audit_log__230c8f480b0f9d3f.sql), mas ninguém a chama. api/retention.ts:197-220 chama só purge_site_admin_audit_logs e purge_site_notification_provider_events, e o snapshot docs/contexto/supabase/cron.md não tem job para ela. Resultado: site_private.pii_read_audit_log cresce sem limite. Correção sem migration: chamar a RPC em api/retention.ts e incluir 'pii_read_audit_logs' no backlogSaturated (ENG). (2) Várias leituras de PII ficam fora da trilha: export_my_data (src/lib/customerAccount.ts:175), get_my_data_access (:159), get_my_quote_requests (:113) e as leituras com service_role em api/. Nenhuma das funções do snapshot além das 3 RPCs de orçamento chama log_pii_read. Cobri-las exige migration nova, que pela regra 8 precisa de aval do dono (ENG-REGRA8). (3) Não existe tela, RPC nem relatório que leia a trilha para o dono ou o operador: nada em api/ ou src/ consulta pii_read_audit_log.
- **Evidência:** Caminho positivo confirmado. Portal: src/lib/customerAccount.ts:129 rpc('get_my_quote_request'). Back-office: src/lib/commercialBackoffice.ts:44 (list_site_quote_requests) e :56 (get_site_quote_request). As três fazem log_pii_read no snapshot: functions/public/get_my_quote_request__4e5baeb66e28f689.sql, get_site_quote_request__4e5baeb66e28f689.sql e list_site_quote_requests__aa304d0702f0ba9a.sql. A tabela está em tables/site_private/pii_read_audit_log.md (RLS forçado, 0 policies) e a função em functions/site_private/log_pii_read__e635f595ef751f08.sql. Migration :16-71 (tabela, grants e função de log) e :81-112 (purge). Teste: site-supabase/supabase/tests/database/pii_read_audit.test.sql. Tentei refutar as ausências. Laço em todos os .sql/.md do snapshot origin/contexto docs/contexto/supabase buscando 'log_pii_read|purge_site_pii_read': só as 3 RPCs, a própria função de purge, log_pii_read, functions.md, CHANGELOG e a migration; nenhum hit em cron.md. Grep em site-supabase/ por 'purge_site_pii_read_audit_log|pii_read_audit_log|log_pii_read': só a migration e o teste pgTAP, nenhuma migration posterior. Grep em src, api, shared, scripts, tests, e2e, .github, vercel.json e package.json (exceto database.types) pelos termos 'pii_read|log_pii|pii_audit|read_audit|purge_site|readsDeleted|auditoria de leitura|leitura de (pii|dados)': só api/retention.ts:197/:214 e tests/api/retention.test.ts (admin_audit e provider_events), nenhum de pii. A última migration do repo é 20261122110000. A trilha não aparece em nenhuma RPC de commercialBackoffice.ts:44-136.

### PF-37 — Resumo "O que entendemos" editável, com resumo parcial, cancelar edição e foco devolvido
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: d7f09b6 (PR #226, mergeada em 22/11) mudou src/components/CampaignFinder.tsx e CampaignFinder.test.tsx. Também 01b873c (#211) e 50e5cf4 (#238) tocaram o arquivo. O registro de aprovação visual entrou depois em a771c02 (#239, 23/11).
- **Quem destrava:** DONO
- **O que falta:** (1) O dono precisa aprovar visualmente os controles novos 'Revisar N escolhas' e 'Cancelar edição', em desktop e celular. No #226, o Devin abriu a thread 'Aprovação visual dos novos controles não confirmada'. Quem respondeu, pela conta adm01-debug, foi o agente: disse que os botões reaproveitam a classe já aprovada `brief-finder__skip` e prometeu 'registrar a evidência de layout no corpo da PR'. Isso não foi feito: o corpo da PR não cita mockup nem aprovação, e o registro de aprovações não tem entrada para o #226. (2) Desvio pequeno em relação ao aceite da Etapa 035 ('foco no controle acionado'): cancelEdit leva o foco ao título do resumo, e não ao X nem a 'Ajustar respostas', que foram os controles usados. O dono decide se aceita assim ou se a engenharia ajusta. (3) O deploy em produção não foi verificado, porque a Vercel está inacessível.
- **Evidência:** HEAD 3a436b1, src/components/CampaignFinder.tsx. Resumo parcial: o botão 'Revisar N escolhas' (:257-261) chama showSummary (:127-130) e depois openSummary (:43-49). Basta selectedCount ≥ 1. 'Cancelar edição' (:252-256) só aparece com returnToSummary e restaura editSnapshotRef (:35-39, :117-125). editStep preserva returnToSummary (:99). removeSelection guarda o snapshot (:132-140). O foco usa focusBlock (:57-60), e cancelEdit chama focusBlock('summary') (:124), que vai para o h3 do resumo (:202). Se a última resposta for removida, a tela volta para a pergunta com selectedCount 0 e aparece 'Ainda não sei' (:262-266). Testes em src/components/CampaignFinder.test.tsx:62,77,86,101,107,118,131,144,161,175,190,225. Plano: docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md:318-323 (Etapa 035). Aprovação: docs/aprovacoes-visuais/registro.json, approvals = PRs 92, 91, 94 e 103. A entrada AV-2026-10-27-briefing-confirmacao (#94) cobre só o 'resumo editável e confirmação' original. No GitHub (GraphQL, leitura): PR #226 MERGED, corpo sem mockup; reviewThreads[4] traz o achado de aprovação visual e a resposta prometendo registrar no corpo, o que não aconteceu. Busquei aprovação pelos termos '226', 'Cancelar edição' e 'Revisar' em docs/aprovacoes-visuais e nas pastas de mockups: só aparecem os arquivos de 05/10, anteriores ao #226.

### PF-38 — Caminho "Ainda não sei o que escolher" / saída para o catálogo com 0 respostas
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 01b873c (PR #211, mergeada em 20/11 às 11:21Z, depois da base a9dab6d) mudou src/components/CampaignFinder.tsx (+13), CampaignFinder.test.tsx (+37) e src/lib/analytics.ts (+2).
- **Quem destrava:** DONO
- **O que falta:** Falta o aceite visual do dono. A Etapa 023 pede o 'caminho aprovado', e o AGENTS.md exige mockup aprovado para mudança visual. Não há entrada para o #211 em registro.json, e o corpo da PR (que inclui CSS novo, `brief-finder__explore`) não cita mockup. Ponto opcional: a Etapa 023 previa levar 'ao briefing opcional ou contato existente', e hoje o link só vai para /catalogo. Isso atende o aceite da Etapa 032 ('saída explícita para o catálogo completo'), mas a decisão de conteúdo é do dono. O deploy em produção não foi verificado (Vercel inacessível).
- **Evidência:** HEAD: src/components/CampaignFinder.tsx:262-266 tem o botão 'Ainda não sei o que escolher', visível só com selectedCount === 0. Ele chama exploreCatalogWithoutBriefing (:167-170), que dispara trackFunnelEvent('campaign_finder_skipped') e navigate('/catalogo'). O evento está tipado em src/lib/analytics.ts:7,61. O CTA 'Ver minha curadoria' continua exigindo 1 ou mais respostas (:153, :267). Testes em src/components/CampaignFinder.test.tsx:239, :247 e :255. O commit 01b873c está no intervalo a9dab6d..HEAD. Plano: docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md:232-237 (Etapa 023). No GitHub (GraphQL, leitura): PR #211 MERGED; o corpo cita mudança de styles.css e nenhuma aprovação visual; os comentários do dono são só sobre o CI ('close/reopen redispga CI'). registro.json: approvals = PRs 92, 91, 94 e 103.

### PF-39 — Troca de campanha consciente (manter/substituir/cancelar) e limpeza do contexto descartado
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 1bb2a90 (PR #212, 20/11) limpa o contexto do carrinho quando o recorte de campanha passa de ativo a inativo (src/lib/useCatalogPageState.ts e .test.tsx). 5ad589f (PR #213) permite editar ou remover o contexto no orçamento (src/pages/QuotePage.tsx, +54, e QuotePage.context.test.tsx). 50e5cf4 (#238) acrescenta o evento campaign_context_adjusted.
- **Quem destrava:** DONO
- **O que falta:** O núcleo da Etapa 038 continua faltando. Quando uma intenção nova encontra uma seleção já preenchida, o contexto é sobrescrito em silêncio, sem a opção de manter, substituir ou cancelar. Ordem: (1) o dono decide a regra e aprova o mockup do diálogo, desktop e celular; (2) a engenharia implementa a confirmação no efeito de src/lib/useCatalogPageState.ts:159-172, ou antes do navigate em CampaignFinder.showResults (src/components/CampaignFinder.tsx:152-162), com teste. Correção de caminho: o reducer fica em src/context/quoteCartReducer.ts, e não em src/lib.
- **Evidência:** HEAD: src/lib/useCatalogPageState.ts:164 `if (brief) cart.setCampaign(brief)`. src/context/quoteCartReducer.ts:111-113 ('campaign') substitui sem perguntar, e o 'clear' (:91) mantém a campanha. A limpeza só acontece na transição ativo → inativo (useCatalogPageState.ts:158-169, via clearAll em src/pages/CatalogPage.tsx:49,58). O orçamento edita e remove o contexto (QuotePage, PR #213). Tentei refutar com os termos window.confirm, confirm(, role="alertdialog", <dialog, campaign.*(conflict|replace|keep|mismatch|differ), 'contexto anterior/atual', 'outra campanha', 'nova intenção', 'substituir contexto', 'manter contexto', 'trocar contexto' e 'campanha diferente', em src, shared, e2e e tests. Os únicos diálogos achados são de outros fluxos: SharedSelectionPage.tsx:204 ('Substituir sua seleção atual?', link compartilhado), SavedSelections.tsx:209 ('Trocar a seleção atual?', retomar seleção salva), SavedSelections.tsx:217 (conflito de versão entre dispositivos), QuoteDrawer.tsx:276 (limpar carrinho) e ProductGallery.tsx:86 (zoom). Nenhum trata um briefing novo diante de uma seleção existente. Plano: docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md:339-344. Corpos das PRs #212 e #213 lidos via GraphQL (ambas MERGED): cobrem limpeza e edição, não o diálogo.

### PF-40 — Separar intenção do briefing dos filtros efetivos; explicar seleção e ordenação (Curadoria Promo, ranking local × global)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 64e1dcc (#223, 21/11). Também tocaram os mesmos arquivos a3e9e21 (#221, SKU exato), d7f09b6 (#226), 1bb2a90 (#212) e 01b873c (#211)
- **Quem destrava:** DONO
- **O que falta:** O código da parte de engenharia está pronto e confirmado. Faltam dois aceites do DONO, e por isso o item não fecha como IMPLEMENTADO. (1) A decisão 'ranking local × global' faz parte do próprio plano: AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md:147 diz 'decidir ranking local × global', a decisão D7 em :296 tem as opções 'assumir local e explicar na tela' ou 'mover para o servidor', e PC-07/FE043 pede uma 'decisão formal'. Ela não ficou fora do escopo, como o outro agente afirmou. O #223 adotou a opção 'local + explicar' por conta própria, sem registro de decisão do dono: não há documento de decisão e o corpo do PR #223 não cita aval. (2) Pela Onda 4 (AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md:316) e pelo AGENTS.md, essa mudança visual precisava de mockup aprovado. O registro docs/aprovacoes-visuais/REGISTRO.md e o registro.json têm só 4 aprovações (#91, #92, #103 e #94), nenhuma para o catálogo/#223, e o corpo do PR #223 não menciona mockup. Para fechar: o dono registra a decisão D7, local como está hoje ou global, e aprova a mudança visual a posteriori; uma entrada AV no registro resolve. Se escolher global, vira trabalho de ENG no banco canônico. A observação sobre os chips é cosmética, não lacuna: os chips mostram a resposta, e a ligação resposta → filtro está na lista .campaign-signals, que cumpre 'mostrar qual resposta virou qual filtro'. NÃO VERIFICADO: se o #223 está no deploy de produção (Vercel inacessível).
- **Evidência:** Confirmei a presença no HEAD 3a436b1. Em src/lib/campaignPresets.ts:161 estão a interface CampaignSignalExplanation e, na :217, campaignSignalExplanations(). src/lib/useCatalogPageState.ts:102 a chama com effectiveProfile, selectedCategoryIds, query e exactSku. src/pages/CatalogPage.tsx:44 renderiza <ul className="campaign-signals"> com 'origem → alvo'. CatalogPage.tsx:64 tem o select com aria-describedby="catalog-sort-hint" e o texto 'Curadoria equilibra relevância e variedade na página carregada, sem usar preço ou estoque.' O ranking continua local: em useCatalogPageState.ts:135, rankCatalogProducts roda sobre catalog.data.products só quando sort==='curadoria'. Testes: src/lib/campaignPresets.test.ts:87+ e e2e/smoke.spec.ts:498 e :522 (PF-40). Na base a9dab6d, git show mostra o select sem o hint e sem a lista de sinais, o que prova que mudou no #223. Sobre a decisão e o aceite: grep -rniE 'ranking (local|global)|decis.*ranking' em docs, excluindo as auditorias, devolve 0 documentos de decisão; só aparecem itens de auditoria em docs/audits/pending-features-20261011/02-plano-fechamento-100.md:85 e 06-planos-correcoes-50.md:31, ambos 'NÃO INICIADA (aceite de Produto)'. docs/aprovacoes-visuais/REGISTRO.md lista AV apenas para #91, #92, #103 e #94. No GitHub (MCP get_pull_request #223), o corpo cita só typecheck, lint, vitest e build, sem mockup nem decisão do dono. Termos tentados: ranking local, ranking global, decisão, D7, PC-07, mockup, aprovação, AV-.

### PF-41 — Contexto da campanha editável no orçamento e ordem da conversa (contexto antes dos dados pessoais)
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 5ad589f (#213, mergeada em 20/11 13:34, depois da base a9dab6d das 07:56), com 50e5cf4 (#238) adicionando eventos campaign_context_adjusted
- **Quem destrava:** ENG
- **O que falta:** A parte 'contexto editável' está pronta. A parte 'ordem da conversa' não foi feita: dentro do <form> (QuotePage.tsx:587), o form-grid (L590) começa por Seu nome * (L591), Empresa * (L592), Seu e-mail * (L593) e Telefone/WhatsApp * (L594). Só depois vêm cidade, prazo, nome da ação, data do evento, recebimento, investimento, canal, identidade visual, anexos e ideia da ação (L595-605). Nenhum commit desde a9dab6d alterou essa ordem: git log -S'form-grid' sem resultado. Para fechar: mockup (desktop e celular) aprovado pelo dono, depois reordenar o form-grid, com os campos de briefing (L596-605) antes dos dados pessoais ou em dois blocos, e ajustar os testes. A mudança visual do editor no #213 também não tem aprovação registrada: o corpo do PR não cita mockup e REGISTRO.md não tem AV para ela. Os inline styles em L567, 576 e 580 seguem lá.
- **Evidência:** HEAD 3a436b1. O editor de contexto está em src/pages/QuotePage.tsx:561 (aside quote-campaign-context, antes do form): L567 é o editor, L577 o botão 'Remover contexto' (setActiveCampaign(undefined)) e L582 o 'Ajustar contexto' (setCampaignContextOpen(true)). Isso confirma a edição. Para a ordem, li L587-605: o form começa pelos 4 campos de dados pessoais obrigatórios. O aside de contexto já ficava antes do form na base, como a auditoria de 20/11 registrou em QuotePage.tsx:469-488, então não houve reordenação. No GitHub (MCP get_pull_request #213), o PR foi mergeado em 2026-11-20T16:34Z (merge 5ad589f). Pelo corpo, a mudança foi só o editor com 4 selects mais 'Remover contexto', sem reordenar o formulário e sem mockup. git log --oneline a9dab6d..HEAD -- src/pages/QuotePage.tsx devolve 50e5cf4, 804efbc e 5ad589f, e nenhum deles reordena. Termos tentados para achar uma reordenação: form-grid, ordem, contexto antes, Seu briefing, fieldset, legend, step e etapa. A seção '02 Seu briefing' (L558) é um título que contém o contexto e o form, não uma separação dos campos de briefing dos dados pessoais.

### PF-42 — Regra de telefone coerente entre formulário de orçamento e de contato
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não: ConversationForm.tsx recebeu só eventos de funil (ec7e478, #228), sem tocar a regra; api/_lib/contracts.ts não teve commit em a9dab6d..HEAD; QuotePage.tsx mudou (#213/#215/#238), mas não a validação de telefone
- **Quem destrava:** DONO
- **O que falta:** O dono precisa decidir uma regra única: telefone obrigatório nos dois formulários, opcional nos dois, ou obrigatório só quando o canal de resposta for WhatsApp ou telefone. Depois disso, a engenharia alinha quatro pontos: src/pages/QuotePage.tsx:45 e :594 (frontend do orçamento), src/components/ConversationForm.tsx:30 e :116 (frontend do contato) e api/_lib/contracts.ts:359 e :406 (backend), e ajusta os testes de contrato.
- **Evidência:** HEAD: o orçamento exige telefone em src/pages/QuotePage.tsx:45 ('Informe um telefone com DDD.', mínimo de 10 dígitos) e marca o campo como 'Telefone / WhatsApp *' na L594. O contato trata como opcional: src/components/ConversationForm.tsx:30 só valida se preenchido e a L116 traz o rótulo 'opcional'; validate() (L26-33) não exige telefone nem quando responseChannel é WhatsApp. Backend: api/_lib/contracts.ts:359 chama phone(contact.phone, false) no contato e a :406 chama phone(contact.phone, true) no orçamento. git diff a9dab6d HEAD -- src/components/ConversationForm.tsx tem 6 linhas, só trackFunnelEvent. git log a9dab6d..HEAD -- api/_lib/contracts.ts vem vazio, e git log -S'PF-42' a9dab6d..HEAD também. Termos buscados: 'telefone obrigat|opcional', phoneRequired, phone_required. Nenhuma regra registrada em origin/contexto docs/contexto/regras/manual (só README e TEMPLATE).

### PF-45 — "Por que este produto" e "Ideias de uso" na ficha do produto
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 28a86e8 (#236, "feat: por que este produto e ideias de uso (F-45)"), que cria src/lib/productApplications.ts, src/components/ProductApplications.tsx, src/lib/productApplications.test.ts e a ligação em ProductPage.tsx (+3 linhas)
- **Quem destrava:** DONO
- **O que falta:** (1) Aprovação visual do painel pelo dono, registrada em docs/aprovacoes-visuais/registro.json e REGISTRO.md. Hoje não existe entrada para isso, e o corpo da PR #236 não cita mockup nem aprovação. (2) Revisão editorial, pelo CONTEÚDO, dos textos fixos de ideias em src/lib/productApplications.ts: CAMPAIGN_MOMENT_IDEAS (:155), CAMPAIGN_AUDIENCE_IDEAS (:163) e as ideias por atributo dentro de productApplicationIdeas (:171-215). (3) Opcional, só se o escopo incluir a listagem: o ProductCard não usa nada disso, e productHasApplications (:222) só é chamada no teste (productApplications.test.ts:59,63), em nenhum lugar de produção.
- **Evidência:** Não consegui refutar a conclusão do outro agente. O caminho de ponta a ponta existe: a rota /produto/:identifier (src/App.tsx:116) leva a ProductPage, que importa o componente (src/pages/ProductPage.tsx:18) e o monta na linha 215 com `<ProductApplications product={product} campaign={cart.campaign} />`. O componente src/components/ProductApplications.tsx tem o h2 "Por que este produto", o bloco "Ideias de uso" e a nota "Sugestões editoriais...", e devolve null quando não há conteúdo. A regra está em src/lib/productApplications.ts: productReasons (:73) e productApplicationIdeas (:171). Testes: src/lib/productApplications.test.ts tem 13 casos `it(`, e e2e/smoke.spec.ts:627-634 confere os títulos, o material declarado e o axe sem violação. Para a aprovação, busquei 'F-45|PF-45|applications|por que este|ideias de uso|ProductApplications' em docs/aprovacoes-visuais/ e não achei nada. A única entrada da ficha no registro é AV-2026-10-06-ficha-produto (PR #91, de 06/10), anterior ao painel. O corpo da PR #236, lido via MCP GitHub, não fala em mockup nem em aprovação visual, e os 4 comentários são só de bots. Não há pasta docs/mockups-* para a ficha: só existem mockups-carnegie-20261005 e mockups-gift-lovers-20261005. No git log desde a9dab6d, o único commit que toca o painel é 28a86e8, e o de aprovação visual (a771c02, PF-56) não inclui o F-45. A linha analise-prs/funcionalidades.csv:46 diz textualmente "aprovacao visual do painel pendente com o dono". Pequena correção de linhas: as constantes começam em :155 e :163, não em :160.

### PF-47 — Link de WhatsApp (wa.me) para o visitante iniciar a conversa, com número comercial validado
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 957fa44 (#222, 21/11) criou src/lib/whatsappContact.ts e o teste, colocou o CTA em ContactPage/Layout (barra de atendimento e rodapé), o evento whatsapp_opened, VITE_CONTACT_WHATSAPP no .env.example e o e2e. Não é CORRIGIDO: em a9dab6d, git grep 'wa\.me' -- src api e2e tests dá 0 linhas, e 957fa44 não é ancestral de a9dab6d. A afirmação da seção de reverificação de que 20/11 errou está errada.
- **Quem destrava:** DONO
- **O que falta:** (1) DONO: confirmar que 551146375517 atende no WhatsApp (Business). É o mesmo fixo do tel: (11) 4637-5517 e é o padrão de DEFAULT_WHATSAPP_NUMBER (src/lib/whatsappContact.ts:8). Se não atender, informar o número comercial certo para VITE_CONTACT_WHATSAPP na Vercel. O valor em produção está NÃO VERIFICADO porque a Vercel não está acessível. A matriz docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:145 (LK44) mantém o critério validacao_operacao em P, e nenhum registro de aceite foi achado. (2) ENG, opcional, para o escopo 'contextual': a mensagem é sempre a mesma (buildDefaultWhatsAppHref, whatsappContact.ts:22-29). Nenhum CTA de WhatsApp em ficha de produto, catálogo ou orçamento leva o produto ou a campanha na mensagem. O placement 'catalog' (src/lib/analytics.ts:31) nunca é emitido.
- **Evidência:** Tentei refutar e não consegui. Caminho positivo confirmado: src/App.tsx:121 (rota /contato) → src/pages/ContactPage.tsx:21 (href=buildDefaultWhatsAppHref(), trackFunnelEvent('whatsapp_opened',{placement:'contact'})). Também src/components/Layout.tsx:147 (placement 'utility') e :241 ('footer'). src/lib/whatsappContact.ts:8 (número padrão), :10-13 (env VITE_CONTACT_WHATSAPP), :19 (monta https://wa.me/<n>?text=). Testes: src/lib/whatsappContact.test.ts:5-22 e e2e/smoke.spec.ts:1117-1123. .env.example:21-23. Base: git merge-base --is-ancestor 957fa44 a9dab6d = NOT, e 957fa44 está no HEAD. Busquei 'contextual' e validação do número com outros termos: wa.me, api.whatsapp.com, whatsapp://, buildWhatsAppHref(, VITE_CONTACT_WHATSAPP, 551146375517, 4637 e whatsapp/WhatsApp em src api shared scripts tests e2e .github vercel.json .env.example. Resultado: buildWhatsAppHref só é chamado por buildDefaultWhatsAppHref e pelos testes; zero ocorrências de whatsapp em src/pages/Product*, Catalog* e src/components/Product*; nenhum uso de placement 'catalog'. As outras ocorrências de 'whatsapp' são o canal de resposta do briefing ou a confirmação pela Cloud API, que não são o item. O commit 5b24b40 registra 'numero nao e validado contra fonte oficial'. Na grep de 'whatsapp.*(valid|confirm)' e 'número comercial' em docs/contexto e docs/agentes não há aceite do dono.

### PF-54 — Feedback opcional de clareza no envio, eventos Carnegie (summary_edited, ajuste de contexto de campanha) e linha de base dos indicadores
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 50e5cf4 (PR #238, 22/11) adicionou o feedback e os quatro eventos. Arquivos: src/pages/QuotePage.tsx (+66), src/lib/analytics.ts (+13), src/styles.css, src/lib/analytics.test.ts, src/pages/QuotePage.context.test.tsx e e2e/journey.spec.ts. Na base a9dab6d, `git show a9dab6d:src/lib/analytics.ts | grep -c 'feedback_|summary_edited'` = 0, então o NÃO INICIADO de 20/11 estava certo.
- **Quem destrava:** DONO
- **O que falta:** (1) Medir e versionar a linha de base CA 010: data, versão, amostra e método, com os números de feedback_answered, feedback_declined, summary_edited e campaign_context_adjusted. Como a mudança já está em produção desde 22/11, não há mais como medir o 'antes' de verdade: a baseline agora só pode ser o primeiro período depois da mudança, e isso tem que ficar dito no registro. (2) NÃO VERIFICADO (estado remoto: Vercel inacessível): se o plano do projeto juca1/promo-brindes-v1 recebe eventos customizados de track(). (3) O dono define as metas a partir dessa baseline.
- **Evidência:** Caminho positivo: tela de sucesso em src/pages/QuotePage.tsx:478-498 (.sp-feedback, que só aparece com endpointSuccess, mais os 4 botões e o role=status com foco). Disparos em QuotePage.tsx:413 (feedback_answered), :419 (feedback_declined), :224 (summary_edited), :120 e :133 (campaign_context_adjusted). Envio por trackFunnelEvent → track() em src/lib/analytics.ts:153-162, com safeProperties em :105-115. @vercel/analytics ^2.0.1 em package.json:115. Teste e2e em e2e/journey.spec.ts:169-188 (heading 'O envio ficou claro?' e axe sem violações). Commit 50e5cf4 (#238). Refutação da ausência: busquei 'CA ?010|CA-010', 'linha de base', 'baseline' e 'feedback_answered' em docs/, scripts/ e .github/, e rodei git log -S'linha de base' e -S'feedback_answered' em a9dab6d..HEAD. O único 'linha de base' novo é docs/pendencias/_linha-de-base.md (#216), que é o baseline de gates de qualidade (lint, testes, budget) e não traz métrica de funil. Nenhum script, cron ou workflow lê os eventos. Os docs de auditoria seguem dizendo 'CA010 PF-54 PARCIAL (linha de base não registrada)'.

### PF-55 — Inventário das afirmações comerciais do site, cada uma com fonte/prova e dono, validado pelo negócio/marketing
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 9900f5a (PR #240, 23/11) criou docs/inventario-afirmacoes/{afirmacoes.json,INVENTARIO.md,CHECKLIST-PERSUASAO.md}, scripts/validate-commercial-claims.mjs, scripts/validate-persuasion-limits.mjs, os testes em tests/*.node.mjs e as entradas no package.json. Na base, `git show a9dab6d:docs/inventario-afirmacoes/afirmacoes.json` dá "exists on disk, but not in a9dab6d", então o NÃO INICIADO de 20/11 estava certo.
- **Quem destrava:** DONO
- **O que falta:** (1) AC-05 está em ajustar-texto: o dono escolhe entre declarar um SLA (quem responde e em quanto tempo) e suavizar o texto, e a engenharia aplica depois. (2) Não existe aceite versionado do dono ou do marketing para os 10 itens 'confirmada'. Quem gravou owner 'adm01-debug (dono do negocio)' e checkedAt 2026-11-22 foi a própria PR, cujos commits são coautorados pelo Copilot. Não há registro equivalente ao de docs/aprovacoes-visuais/registro.json. (3) O inventário não cobre todas as ocorrências da promessa do AC-05. Faltam no where: HomePage.tsx:210 'Chame a curadoria' (e não :209), ContextualFaq.tsx:13 e :20, ContactPage.tsx:20 e :28, ProductCard.tsx:57, CatalogComparisonTray.tsx:53, ConversationForm.tsx:83, whatsappContact.ts:26 e quoteRequest.ts:55/contactRequest.ts:26, todos com 'time de especialistas'. (4) Correção de documentação: INVENTARIO.md:8 diz que claims:check roda dentro de npm run check, mas o check (package.json:29) roda test:claims, o teste node do validador.
- **Evidência:** O inventário docs/inventario-afirmacoes/afirmacoes.json tem 11 claims, AC-01 a AC-11, todas com owner 'adm01-debug (dono do negocio)' e checkedAt 2026-11-22. São 10 confirmadas e o AC-05 em ajustar-texto, cuja nota diz 'Promessa operacional sem prova no repositorio... Decisao do dono'. O guard scripts/validate-commercial-claims.mjs rodou no HEAD 3a436b1 com a saída 'aprovado: 11 afirmacoes, 10 confirmadas contra o codigo (1 provadas por ausencia de código)'. No gate: package.json:29 roda test:claims, test:persuasion e persuasion:check, e os aliases ficam em package.json:106-109. Para conferir o que falta, busquei 'curadoria' e 'especialista' em src/ e procurei 'aceite', 'validad' e 'aprovad' em INVENTARIO.md, sem nenhum resultado. git log a9dab6d..HEAD -- docs/inventario-afirmacoes só mostra 9900f5a, e a mensagem desse commit não fala em aceite do dono ou do marketing.

### PF-56 — Registro rastreável de aprovação visual (quem aprovou, quando, qual versão do mockup)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: a771c02 (PR #239, mergeada 23/11) criou docs/aprovacoes-visuais/registro.json + REGISTRO.md, scripts/validate-visual-approvals.mjs (196 linhas) e tests/validate-visual-approvals.node.mjs (244 linhas). Nenhum commit posterior tocou esses arquivos nem as pastas de mockup (git log a771c02..HEAD vazio).
- **Quem destrava:** DONO
- **O que falta:** 1) O dono precisa confirmar as aprovações, que foram reconstruídas depois do fato. O registro.json grava approvedBy=adm01-debug e approvedAt=data do merge para #91, #92, #94 e #103. Os corpos dessas PRs só dizem 'proposta visual aprovada', 'assinatura visual aprovada' e 'quatro mockups aprovados', sem dizer quem aprovou nem quando. Autor e quem fez o merge foram a mesma conta adm01-debug, que também é a conta usada pelos agentes, e nenhuma PR tem review APPROVED (só COMMENTED). 2) A entrada AV-2026-10-20-importacao-ativos (#103) não tem nenhum asset vinculado: os 9 PNGs de proposta apontam só para gift-lovers (5) e briefing-confirmacao (4). Essa entrada registra como aprovação de design o que foi apenas a cópia dos arquivos para o repo, e o dono deve confirmar se ela fica ou sai. 3) O mockup da ficha (#91) nunca foi versionado; o próprio REGISTRO.md o lista em 'Lacunas conhecidas'. 4) Evolução, fora do escopo estrito e decisão da ENG: o guard só cobre PNGs em docs/mockups-*. Uma PR que muda visual em src/ sem mockup passa sem vincular aprovação, e .github/pull_request_template.md não tem campo de aprovação visual.
- **Evidência:** HEAD 3a436b1. Gate: package.json:104 approvals:visual:check, package.json:105 test:approvals-visual e package.json:29 'check' com os dois; .github/workflows/quality.yml:88-90 roda 'npm run check' (check obrigatório validate). Rodei `node scripts/validate-visual-approvals.mjs` agora: 'Registro de aprovacao visual aprovado: 16 PNGs, 9 propostas, 4 aprovacoes com dono e data.' exit=0. O que o validador checa: scripts/validate-visual-approvals.mjs:41 exige os campos id/approvedBy/approvedAt/screen/decision/evidence, mais hash, dimensões e roots (há testes em tests/validate-visual-approvals.node.mjs). Contagem do registro.json: base/null=7, proposta→AV-...-gift-lovers=5, proposta→AV-...-briefing-confirmacao=4, nenhum asset para AV-2026-10-20-importacao-ativos. `git log a9dab6d..HEAD` nos caminhos retorna só a771c02 (#239). GitHub GraphQL (leitura) sobre #91/#92/#94/#103: author e mergedBy são adm01-debug em todas; reviews só COMMENTED (greptile-apps, devin-ai-integration e adm01-debug em #94). Trechos dos corpos: #91 'Implementa a proposta visual aprovada', #92 'assinatura visual aprovada', #94 'Implementa os quatro mockups aprovados', #103 só cópia de 16 PNGs. Nenhum dos corpos nomeia aprovador nem data. .github/pull_request_template.md tem checklist sem item de aprovação visual. Termos buscados em .github, scripts, tests, api, src, shared e e2e para outro mecanismo de aprovação: 'aprovacao visual', 'visual approv', 'mockup', 'approvedBy'. Só aparecem o validador, o teste e scripts/automation.config.json:9,28-29,349-354.

### PF-60 — Imagem social (og:image) própria por coleção de /catalogos e por data de /datas-comemorativas
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: eca586e (#252, capa por coleção) e ca4937e (#256, capa por data). `git diff --stat a9dab6d HEAD` mostra +43 PNG em public/images/og/, além de mudanças em api/site-page.ts, shared/socialImages.ts, src/pages/CatalogsPage.tsx, src/pages/CommemorativeDatesPage.tsx e tests/api/site-page.test.ts
- **Quem destrava:** DONO
- **O que falta:** O código está pronto de ponta a ponta. Falta: (a) aceite visual dos 43 cards 1200x630 pelo dono. A PR #252 afirma no corpo que os cards 'não são mudança de design de interface e por isso não entram no registro de aprovação visual'. Essa é uma decisão do autor, não do dono, e nem docs/aprovacoes-visuais/registro.json nem REGISTRO.md têm entrada para os cards. As revisões de adm01-debug em #252/#256 estão vazias (COMMENTED sem texto). (b) Confirmar em produção que /catalogos?colecao=X e /datas-comemorativas?data=Y devolvem og:image /images/og/.... NÃO VERIFICADO, porque a Vercel não está acessível. (c) Testar a prévia num compartilhamento real no WhatsApp/Instagram. Risco citado na própria #252: com o cache de 1 ano em /images/, trocar a arte exige versionar a URL.
- **Evidência:** Entrada: vercel.json:34 e :36 reescrevem /catalogos para /api/site-page?page=catalogos e /datas-comemorativas para ?page=datas. SSR: api/site-page.ts pageFrom(): ramo catalogos usa `image: catalogSocialImage(collectionId)` e ramo datas usa `image: occasionSocialImage(occasionId)`. Em metadata(), `imageUrl: page.image ? origin+page.image : heroImage()`, e o índice cai em heroImage(). Injeção no HTML: api/_lib/pageShell.ts:51 troca <meta property="og:image">. Mapa: shared/socialImages.ts tem Record<CatalogEditorialId,string> exaustivo com 10 entradas e occasionSocialImage() → /images/og/data-<id>.png. Cliente: src/pages/CatalogsPage.tsx:198 e src/pages/CommemorativeDatesPage.tsx:284 passam image ao Seo, que grava og:image em src/components/Seo.tsx:38,46. `git ls-files public/images/og | wc -l` = 43. Testes: tests/api/site-page.test.ts e tests/ui/seo-catalog-parity.test.tsx; o corpo da #252 diz 12 passed e cita teste de mutação. Aprovação: grep -i 'social|capa|og|1200' em docs/aprovacoes-visuais/registro.json e REGISTRO.md só encontra 'cards alinhados' (ficha de produto, #91) e um campo bytes, nenhuma entrada de og. Corpo da #256: 'A paleta reaproveita por kind as cores já aprovadas das coleções'. Corpo da #252 (lido via GraphQL): 'não entra no registro de aprovação visual'. Comentários e revisões de #252/#256 (GraphQL) não trazem aprovação explícita do dono.

### PF-75 — Verificação da configuração do banco do site antes de ir ao ar (pre-flight no boot/deploy)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 20f6600 (#237) criou `api/health.ts`, `tests/api/health.test.ts` e o check de /api/health no smoke. Depois, 87bf876 (#257) passou a chamar /api/health antes das páginas e a devolver o código do erro no 503. Na base, `git show a9dab6d:api/health.ts` dá 'exists on disk, but not in a9dab6d', o que confirma que a DIVERGÊNCIA de 20/11 estava correta naquela data.
- **Quem destrava:** —
- **O que falta:** Nada para o escopo pedido. Ressalvas que não reabrem o item: (1) o /api/health valida só a configuração (URL, projeto esperado, credencial e salt via getSiteDatabaseConfig) e não abre conexão com o banco, então credencial revogada ou banco fora do ar não fazem o health falhar. O próprio commit 87bf876 admite isso. (2) A checagem roda no release e a cada requisição. Não há checagem no boot do processo nem monitor periódico do /api/health: não existe cron em vercel.json para isso.
- **Evidência:** Tentei refutar e não consegui. Caminho de ponta a ponta confirmado no HEAD 3a436b1:
- api/health.ts:17-31: aceita GET/HEAD (405 nos demais). Chama getSiteDatabaseConfig() e devolve 200 {ok:true}, ou 503 {ok:false,code} só com o código do erro.
- api/_lib/siteDatabase.ts (getSiteDatabaseConfig, ~57-90): devolve backend_not_configured, backend_misconfigured ou unsafe_database_target. Exige https, host <ref>.supabase.co igual ao projeto esperado e, em preview, um ref próprio diferente do canônico e do interno. Exige também `url.port !== ''`, credencial JWT/sb_secret_ e salt com 32 caracteres ou mais.
- vercel.json: api/health.ts com maxDuration 10. A rewrite catch-all exclui api/, então /api/health chega à função.
- scripts/smoke-deployment.mjs:84-92: fetchWithRetry('/api/health',{readBody:true}). Exige status 200 e JSON com ok===true, e isso roda antes de htmlRoutes.
- .github/workflows/release.yml:199-226: vercel pull --environment=production e vercel deploy --prod --skip-domain. O candidato usa então o env de produção, e o smoke roda nele antes do promote. O smoke roda de novo em produção (284) e no alias git-main (291). Rollback em 300-321.
- Testes: tests/api/health.test.ts e tests/smoke-deployment.node.mjs. O segundo entra no gate via package.json:41 (test:smoke-deployment), incluído em `check` (package.json:29).
- git log a9dab6d..HEAD nos três arquivos: 20f6600 e 87bf876. api/health.ts não existia na base.
- Leitura remota pelo MCP GitHub (list_runs_for_workflow release.yml): run 198 (3a436b1, 28/11) e run 197 (87bf876, 24/11) terminaram com conclusion=success. Logo, o candidato e a produção responderam {ok:true}.

### PF-81 — Remover a função legada finalize_briefing_asset_retention e cobrir com pgTAP a vigente finalize_site_storage_retention
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não: `git log a9dab6d..HEAD -S'finalize_briefing_asset_retention'` e `-S'finalize_site_storage_retention'` = vazios. api/retention.ts mudou em 8543dac (#232) e 883ff95 (#233), mas só no heartbeat e na supressão; continua chamando a vigente.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** (1) Migration aditiva nova em site-supabase/supabase/migrations com `revoke execute on function public.finalize_briefing_asset_retention(text[], integer) from site_api, service_role` ou `drop function`. É DDL em produção, então exige aval do dono (regra 8). (2) Teste pgTAP da `public.finalize_site_storage_retention(jsonb, integer)` em site-supabase/supabase/tests/database/, substituindo a asserção da legada em briefing_assets.test.sql:170. Esse item é ENG direto, sem regra 8.
- **Evidência:** A legada continua no repo: site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql:259 (create), :319 (revoke de public/anon/authenticated) e :327 (grant execute para site_api, service_role). `grep -rn finalize_briefing_asset_retention site-supabase/supabase/migrations` traz só esse arquivo, sem DROP nem REVOKE posterior. Continua também no banco remoto pelo snapshot: origin/contexto:docs/contexto/supabase/functions.md:42 e functions/public/finalize_briefing_asset_retention__5aba33a45bce5878.sql. Teste: site-supabase/supabase/tests/database/briefing_assets.test.sql:170 testa a legada; `grep -rln finalize_site_storage_retention site-supabase/supabase/tests` = 0 arquivos. Chamador: api/retention.ts:190-193 usa só a vigente; `grep finalize_briefing_asset_retention api src shared scripts` = 0.

### PF-82 — Testes pgTAP exercitando policies de Storage como authenticated, registro real de DDL e bloqueio por rate limit de seleção compartilhada
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: abcd725 (#227, 22/11) adicionou site-supabase/supabase/tests/database/storage_authenticated_rls.test.sql (+432 linhas, plan(43))
- **Quem destrava:** —
- **Evidência:** No HEAD 3a436b1 os 3 critérios do anexo (03-pf-57-85:28) estão cobertos em site-supabase/supabase/tests/database/storage_authenticated_rls.test.sql. (1) Storage com RLS real: `set local role authenticated` na :133, com claims de dois titulares; caminho feliz de upload na :135-156; throws_ok de bloqueio nas :157-196; isolamento entre titulares (B não lê nem apaga o objeto de A) nas :214-260; reset role na :299. (2) DDL real: o event trigger log_admin_ddl é exercitado nas :96-123 com `create table public.ddl_probe_table` e `drop table`, comparando a contagem de site_private.admin_ddl_log antes e depois (delta = 1). authenticated não consegue fazer DDL (throws_ok :276-297). (3) Rate limit: consume_rate_limit é exercitado como site_api nas :301-360. get_site_shared_selection é chamada 125 vezes e captura `shared_selection_rate_limit_exceeded` (:363-425); as asserções exigem 120 leituras permitidas, 120 itens devolvidos e o bloqueio do 121º acesso. O CI roda o arquivo: .github/workflows/database.yml:44 (`supabase test db`), no check obrigatório 'Migrations and pgTAP', e a PR #227 foi mergeada com esse check. Busca: `grep -rniE "set (local )?role|role authenticated"` em tests/database → storage_authenticated_rls.test.sql:133; `grep shared_selection_rate_limit_exceeded site-supabase/supabase/tests` → :402. `git log a9dab6d..HEAD -- site-supabase/supabase/tests/database` → abcd725. O estado de 20/11 estava certo na base: na a9dab6d o arquivo não existia (`git diff --stat a9dab6d HEAD` mostra o arquivo como novo).

### PF-87 — Vigia independente dos crons: registro de última execução por cron (heartbeat/lastRunAt) e verificador externo
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 8543dac (#232, 22/11) criou site_private.cron_heartbeats, as RPCs record_cron_heartbeat/check_cron_heartbeats, /api/cron-watchdog (cron */30) e o heartbeat nos 3 crons; 18 arquivos, +771/−46
- **Quem destrava:** ENG
- **O que falta:** (1) O verificador não é externo. /api/cron-watchdog é mais um cron da própria Vercel (vercel.json:10). Se o agendador de crons do projeto parar, se o CRON_SECRET quebrar (cron-watchdog.ts:42 devolve 401) ou se o próprio watchdog deixar de rodar, nada avisa: o watchdog não grava heartbeat próprio (a constraint cron_heartbeats_name_check só aceita retention, notifications e commercial-alerts) e nenhum workflow nem pinger de uptime o chama (`grep -rn cron-watchdog .github scripts` = 0). Falta um verificador fora da Vercel, por exemplo um workflow agendado ou um monitor de uptime que consulte o estado dos heartbeats e falhe ou alerte, e que vigie também o próprio watchdog. (2) O alerta só sai se OPERATIONS_ALERT_WEBHOOK_URL estiver configurado na Vercel (operationalAlerts.ts:8-9 retorna false sem ele). Isso é estado remoto NÃO VERIFICADO, a cargo do dono. (3) Falta homologar em produção: provar que site_private.cron_heartbeats tem as 3 linhas com last_ok_at recente e que um 503 do watchdog chega ao canal. O snapshot mostra a tabela, mas não as linhas.
- **Evidência:** Entrada: vercel.json:10 ({path:/api/cron-watchdog, schedule:*/30 * * * *}) e :25 (maxDuration). Função: api/cron-watchdog.ts:41-45 (CRON_SECRET), :50 readCronHeartbeats, :28-30 isUnhealthy (late/failing), :70 e :77 sendOperationalAlert('cron_watchdog_unhealthy'/'cron_watchdog_failed'), :74 503. Lib: api/_lib/cronHeartbeats.ts:5 (CronName com 3 crons), :26 (RPC record_cron_heartbeat), :65 (RPC check_cron_heartbeats). Produtores: api/retention.ts:315,319; api/notifications.ts:698,744,749; api/commercial-alerts.ts:89,140,144. Banco: site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql:19-24 (tabela), :95-100 (intervalo e tolerância por cron). Aplicada em produção: origin/contexto:docs/contexto/supabase/migrations.md:78 (20261122040000), mais origin/contexto:docs/contexto/supabase/tables/site_private/cron_heartbeats.md e functions/public/check_cron_heartbeats__*.sql e record_cron_heartbeat__*.sql. Testes: tests/api/cron-watchdog.test.ts e site-supabase/supabase/tests/database/cron_heartbeat.test.sql (não executados). A migration (:16) e o PR chamam o /api/cron-watchdog de 'verificador externo', mas ele roda na mesma plataforma; o anexo 04:4 pedia 'verificador externo'. Busca do externo: `grep -rn 'cron-watchdog|heartbeat' .github scripts package.json` só acha scripts/supabase_snapshot/test_snapshot.py (outro assunto); `git log --oneline a9dab6d..HEAD -- .github/workflows` = #241, #246, #247, #251, nenhum sobre cron.

### PF-90 — Revisão mensal do banco isolado (índices, consultas, bloat, saúde da fila) executada e recorrente
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 180c09a (#229, 22/11) mudou docs/RUNBOOK_REVISAO_MENSAL_BANCO.md (+105/-?). O commit registra a primeira execução com dados de produção, corrige a coluna duplicada e cobre a seção 4 com consulta direta em notification_deliveries.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** (1) Lembrete recorrente: não existe. O próprio Histórico admite: "Lembrete recorrente: não criado". O único workflow de lembrete, .github/workflows/secrets-rotation-reminder.yml:6 (`0 9 1 1,4,7,10 *`), é trimestral e só trata de segredos. Falta um agendamento mensal, por exemplo um workflow que abra uma issue, o que é regra 8 por ser workflow. (2) Segunda medição, por volta de 22/12/2026, para tirar o delta de tráfego e decidir sobre os 29 índices com idx_scan=0, que o runbook exige antes de remover qualquer um. (3) Opcional: o snapshot horário não coleta a saúde da fila nem as contagens de notification_deliveries por audience/status: `grep queue_health\|notification_deliveries scripts/supabase_snapshot/snapshot.py` = 0. Hoje a seção 4 precisa ser rodada à mão.
- **Evidência:** docs/RUNBOOK_REVISAO_MENSAL_BANCO.md: a consulta de bloat da seção 3 agora traz `last_vacuum, last_autovacuum` (antes `last_autovacuum, last_autovacuum` em a9dab6d:51). A seção 4 cita public.site_notification_queue_health() e traz uma consulta direta em site_private.notification_deliveries. O Histórico tem uma linha de 22/11/2026 com a execução real (69 índices, sendo 29 com idx_scan=0; pg_stat_statements ativo; bloat; 4 entregas exhausted do commercial_team) e uma linha da correção da coluna. A coleta automática continua: .github/workflows/contexto.yml:49 (cron '7 * * * *'), :176-247 (snapshot.py); o snapshot existe em origin/contexto:docs/contexto/supabase/ (stats.md, indexes.md), o que indica que o secret SITE_SUPABASE_DB_URL está ativo. Busca por agendamento: `grep -rniE 'revis[aã]o.?mensal|REVISAO_MENSAL|monthly.?review' .github scripts api package.json vercel.json` = 0. Os números de produção do Histórico estão só no documento; não os reconferi no banco.

### PF-92 — Funil homologado (eventos de contato e upload), coletor de erros de front tipado e baseline de CWV p75
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: ec7e478 (#228) colocou contact_submitted, contact_draft_opened e briefing_asset_uploaded no contrato e nos componentes, com testes. Também tocaram analytics.ts os commits 50e5cf4 (#238, eventos do PF-54), 957fa44 (#222, whatsapp_opened na página de contato), fc29771 (#225) e 01b873c (#211). `git log -S'frontend_error' a9dab6d..HEAD` não retorna nada: o coletor de erros não mudou.
- **Quem destrava:** ENG
- **O que falta:** (1) Pôr frontend_error no contrato tipado: hoje src/lib/clientObservability.ts:12 chama track('frontend_error', …) direto, sem passar por trackFunnelEvent, e não existe chave frontend_error em FunnelEventMap nem em ALLOWED_PROPERTIES (src/lib/analytics.ts). (2) Homologar a recepção dos eventos novos no painel da Vercel Analytics e tirar o baseline de CWV p75 no Speed Insights. Isso é estado remoto, NÃO VERIFICADO (sem acesso à Vercel).
- **Evidência:** No HEAD 3a436b1, as chaves estão em src/lib/analytics.ts:40-42 (contact_submitted, contact_draft_opened, briefing_asset_uploaded) e :94,:96 (ALLOWED_PROPERTIES); a faixa de tamanho vem de briefingAssetSizeBand em :147. Os disparos estão em src/components/ConversationForm.tsx:76 (contact_draft_opened, no modo e-mail) e :80 (contact_submitted, quando a API aceita), e em src/components/BriefingAssetUploader.tsx:87 (briefing_asset_uploaded). Testes: src/components/ConversationForm.test.tsx:40-66 e src/components/BriefingAssetUploader.test.tsx:47-57. O coletor de erros segue com track cru em src/lib/clientObservability.ts:12 (teste em src/lib/clientObservability.test.ts:16-32); reportClientError é chamado em src/components/AppErrorBoundary.tsx:24 e src/context/CustomerAuthContext.tsx:27. A coleta de CWV está instalada em src/App.tsx:3,105 (SpeedInsights com beforeSend). Diff a9dab6d..HEAD: analytics.ts +39, ConversationForm.tsx +6, BriefingAssetUploader.tsx +2, ContactPage.tsx +3. Termos buscados: frontend_error, contact_submitted, briefing_asset_uploaded, trackFunnelEvent, reportClientError, SpeedInsights.

### PF-93 — Ensaio do rollback automático do release (smoke falha após a promoção, volta ao deployment anterior)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não no bloco de rollback. Mexeram no release.yml e no runbook sem tocar nele: aff8698 (#251) só acrescentou --include-all ao supabase db push (release.yml:106-107) e 20f6600 (#237) acrescentou /api/health ao smoke, citado em RUNBOOK_RELEASE.md:17-21. O passo de rollback continua idêntico, apenas deslocado de 289-319 para 293-323.
- **Quem destrava:** ENG
- **O que falta:** (1) Fazer um ensaio controlado: disparar release.yml por workflow_dispatch (linha 6) com um smoke pós-promoção forçado a falhar e guardar o run e os artefatos rollback.log, branch-alias-rollback.log, rolled-back-deployment.json e rolled-back-branch-alias-deployment.json. (2) Registrar o procedimento e o resultado do ensaio em docs/RUNBOOK_RELEASE.md. (3) Corrigir a divergência do runbook: docs/RUNBOOK_RELEASE.md:39-41 ainda manda "faça rollback instantâneo na Vercel" à mão, mas o rollback já é automático (release.yml:293-323). Não há prova de que algum release real tenha disparado o rollback: no único run com falha que inspecionei, o problema foi na migration e o deploy foi pulado.
- **Evidência:** Em .github/workflows/release.yml:293-294, o passo "Roll back when post-promotion validation fails" roda com `if: failure() && steps.promote.outputs.attempted == 'true'`; ele chama vercel promote no PREVIOUS_DEPLOYMENT_ID, refaz o alias git-main e confirma os dois aliases por jq na API v13 (293-323). O workflow aceita workflow_dispatch na linha 6. Na base: `git show a9dab6d:.github/workflows/release.yml` mostra o mesmo bloco em :289-290 e workflow_dispatch em :6. tests/scripts/release-workflow.test.ts só confere a estrutura do workflow, sem executar nada: o teste do rollback é "restaura também o alias git-main", e #251 acrescentou o de --include-all. `grep -niE 'ensaio|drill' docs/RUNBOOK_RELEASE.md` retorna 0 linhas. `git log a9dab6d..HEAD -i --grep='rollback|ensaio|drill'` retorna 0. Estado remoto, via MCP GitHub em leitura: release.yml tem 43 runs com failure. Inspecionei só um, o 45290616100 de 23/11: falhou em "Apply versioned migrations", e o job de deploy ficou skipped, ou seja, o rollback não rodou. Os outros 42 ficaram NÃO VERIFICADOS.

### PF-95 — Pipeline de CI sem duplicação: Vitest e build rodando uma vez só, cache dos navegadores do Playwright, uso do composite de setup e saída antecipada em PR só de docs
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 71d41c6 (#241, 'chore: CI mais barata e rapida (F-95)'), que adicionou o composite e o cache de navegadores no quality.yml. git diff --stat a9dab6d HEAD -- .github/workflows/quality.yml = 28 linhas. Em a9dab6d o quality.yml não tinha actions/cache nem 'uses: ./' (git show a9dab6d:.github/workflows/quality.yml | grep = 0), então o estado de 20/11 estava certo.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** (1) O Vitest ainda roda 2 vezes: o `npm run check` chama `npm run test` (package.json, script check) e logo depois vem `npm run test:coverage` (quality.yml:93 = vitest run --coverage). É preciso juntar os dois, por exemplo trocando `test` por `test:coverage` dentro do check usado na CI, ou tirando o passo :93. (2) O build ainda roda 3 vezes: `npm run build` dentro do check, o webServer do Playwright (playwright.config.ts:21 `... npm run build && npm run preview`) e o passo de orçamento de performance (quality.yml:109, um rebuild de pior caso com flags ligadas). Para cortar é preciso reaproveitar o dist, com reuseExistingServer ou preview sem build no e2e, e medir o pior caso no build do e2e, que já usa as mesmas flags. (3) Não há saída antecipada para PR só de docs: quality.yml:3-6 não tem paths-ignore nem paths-filter. O cuidado é que validate e cross-browser são checks obrigatórios, então um job pulado precisa dar sucesso (regra 8, mexe em workflow). (4) O composite `.github/actions/setup-node-project` é usado só no quality.yml (:32 e :162). database.yml, graphify.yml, contexto.yml, inventario-estado-semanal.yml, release.yml, automation-local.yml e catalog-contract.yml ainda chamam actions/setup-node direto.
- **Evidência:** No HEAD 3a436b1: quality.yml:32 e :162 `uses: ./.github/actions/setup-node-project` (feito); :59-65 e :166-172 actions/cache em ~/.cache/ms-playwright com chave por job (feito); :90 `npm run check`; :93 `npm run test:coverage`; :109 `npm run build` (passo de performance); package.json script check contém `npm run test` ... `npm run build` ... `npm run test:e2e`; playwright.config.ts:21 webServer faz `npm run build`. Busca `grep -rnE 'paths-ignore|paths:|dorny/paths-filter|changed-files' .github/workflows`: só aparece em contexto.yml:34, workflows-lint.yml:5 e codeql.yml:50, nada no quality.yml. `grep -rlE 'actions/setup-node@' .github/workflows` devolve os 7 workflows sem o composite. `git log a9dab6d..HEAD -- quality.yml package.json playwright.config.ts`: só 71d41c6 mexe em CI; os outros commits são bump de dependência e scripts novos no check.

### PF-120 — Métricas de funil prometidas sem evento: remoção/limpeza da seleção, abertura de seleção compartilhada, abandono por campo, tempo até a 1ª seleção, abertura de WhatsApp, has_query na busca e dashboards de funil
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: ec7e478 (#228, selection_item_removed, shared_selection_opened, has_query em catalog_result_viewed, contact_*, briefing_asset_uploaded) e 957fa44 (#222, whatsapp_opened). O contrato passou de 33 para 44 eventos (50e5cf4 #238 somou feedback_*, summary_edited e campaign_context_adjusted).
- **Quem destrava:** ENG
- **O que falta:** (1) Evento de abandono por campo no formulário de orçamento ou de contato. Hoje só existe summary_edited (QuotePage.tsx:224), que mede edição e não abandono. Não há listener de pagehide, visibilitychange, beforeunload nem sendBeacon. (2) Tempo até a primeira seleção: product_saved (analytics.ts:10, QuoteCartContext.tsx:108) não carrega tempo nem faixa de tempo. (3) whatsapp_opened declara placement 'catalog' (analytics.ts:31), mas o catálogo não tem nenhum link de WhatsApp. buildDefaultWhatsAppHref só é usado em Layout.tsx:147/241 e ContactPage.tsx:21, então ou o catálogo ganha o botão, ou o valor sai do contrato. (4) Dashboards de funil: não há nada no código. Configurar o Vercel Analytics é NÃO VERIFICADO, porque o estado remoto da Vercel está inacessível.
- **Evidência:** Contrato em src/lib/analytics.ts:4-54 (FunnelEventMap). Pontos que disparam: QuoteCartContext.tsx:131 e :145 (selection_item_removed), SharedSelectionPage.tsx:114, useCatalogPageState.ts:238 (has_query), Layout.tsx:147/241 e ContactPage.tsx:21 (whatsapp_opened). Termos buscados sem achar a parte que falta, em src, api e shared: abandon, desist, first_selection, primeira_sele, time_to, elapsed, duration_ms, ms_since, tempo_ate, dwell, pagehide, visibilitychange, beforeunload, sendBeacon, field_left. Os únicos 'blur' encontrados são commits de quantidade (QuoteDrawer.tsx:248, QuotePage.tsx:548, ProductPage.tsx:179), e 'elapsed' aparece só em productBadges.ts:14. Termos funnel, funil, dashboard, métricas, conversão, kpi e relatório em api, scripts, .github, vercel.json e package.json: só aparece o smoke do script de Analytics (scripts/smoke-deployment.mjs:114). Migrations do banco isolado: nenhuma tabela de evento de funil. `grep buildDefaultWhatsAppHref|wa.me src` → só Layout, ContactPage e whatsappContact.ts. `git log -S'trackFunnelEvent' a9dab6d..HEAD` = 01b873c, 5ad589f, a3e9e21, 957fa44, ec7e478, 50e5cf4, 9ff35a3, e nenhum deles trata de abandono ou de tempo.

### PF-2 — Responsável, estados operacionais e prazo (SLA) por pedido
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** **CORREÇÃO DE RÓTULO (não houve mudança de código):** o estado BLOQUEADO atribuído em 11/10/20/11 estava errado — já existia status operacional parcial (`new/triaged/in_progress/quoted/closed/spam`), então o estado correto sempre foi PARCIAL, não BLOQUEADO. não: `grep -rnEi "assigned_to|assignee|\bsla\b|due_at|deadline_at" site-supabase/supabase/migrations/*.sql api/ shared/ src/` continua 0 linhas (único hit encontrado foi dentro do próprio commit de documentação 971d8d1, que cita os termos em prosa, não em código); `git log --oneline a9dab6d..HEAD -S'assigned_to'` e `-S'due_at'` só retornam esse commit de docs. src/pages/QuotePage.tsx mudou 127 linhas desde a9dab6d (PR não identificada a partir do diff isolado, mas o conteúdo é PF-54: edição de contexto de campanha, formulário de feedback de clareza, tratamento de erro ao salvar rascunho) — nada relacionado a responsável/SLA. A frase 'Nosso time de especialistas vai analisar suas referências e confirmar as possibilidades de personalização e prazo.' só mudou de linha (376→446), texto idêntico.
- **Quem destrava:** DONO
- **O que falta:** (1) coluna de responsável/atribuição do pedido (assigned_to) em site_private.quote_requests; (2) coluna e cálculo de SLA/prazo operacional (due_at, primeira resposta) — hoje só existe desired_deadline, que é o prazo desejado pelo cliente, não um SLA interno; (3) exibir esse prazo ao cliente e na tela de sucesso do orçamento. Decisão de dono: quem é responsável e qual o SLA.
- **Evidência:** `grep -rnEi "assigned_to|assignee|\bsla\b|due_at|deadline_at" site-supabase/supabase/migrations/*.sql api/ shared/ src/` = 0; src/pages/QuotePage.tsx:446 (antes :376, texto 'confirmar as possibilidades de personalização e prazo' sem prazo real); src/types/site-database.types.ts:1123 (desired_deadline, prazo do cliente, não SLA); site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql:16,56 (status operacional já existe: new/triaged/in_progress/quoted/closed/spam, mas nenhuma coluna de responsável/prazo); git diff --stat a9dab6d HEAD -- src/pages/QuotePage.tsx (127 inserções, nenhuma tocando responsável/SLA).

### PF-3 — Back-office mínimo: mudar status, triar ajustes, publicar proposta (PF-03/F-23)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** **CORREÇÃO (contradiz a seção 'Reverificação de 28/11/2026' deste documento, linha PF-03 → IMPLEMENTADO):** as RPCs existem e estão aplicadas no banco isolado, mas `site_private.commercial_operators` está vazia em produção (confirmado no snapshot da branch `contexto`) e toda RPC comercial exige um operador cadastrado nessa tabela — nenhuma funciona de fato até o dono indicar quem é o operador. O estado correto é PARCIAL-VALIDAÇÃO, não IMPLEMENTADO. sim: site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql (fora do intervalo a9dab6d..HEAD na auditoria de 20/11; fecha o item só depois do baseline)
- **Quem destrava:** DONO
- **O que falta:** Confirmado: falta (1) DONO indicar o(s) e-mail(s) do operador comercial; (2) ENG inserir a linha em site_private.commercial_operators via service_role (não há script/RPC/tela que faça isso — grep em package.json, scripts/ e .env.example = 0); (3) ensaiar o ciclo real (mudar status, publicar proposta) e conferir commercial_audit_log. Nenhuma correção necessária.
- **Evidência:** Refutação tentada e falhou. Lido site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql: linhas 137,250,355,427,518 confirmadas como 'v_operator site_private.commercial_operators := site_private.assert_site_operator();' em TODAS as 5 RPCs de escrita (list/get/update_status/reply_adjustment/publish_proposal). Termos buscados por outro caminho de bootstrap de operador: 'commercial_operators', 'assert_site_operator', 'is_site_operator', 'COMMERCIAL_OPERATOR' em scripts/ e .env.example = 0 ocorrências; package.json não tem script db:site:* que insira operador. git show origin/contexto:docs/contexto/supabase/stats.md (fetch 29/11) confirma site_private.commercial_operators=0 linhas, quote_request_events=0, proposal_documents=0, commercial_audit_log=0, quote_requests=4 — mesmos valores citados pelo outro agente. git show origin/contexto:docs/contexto/supabase/functions.md linhas 55,60,64,74,84 confirma as 5 RPCs e assert_site_operator aplicados no banco real (não só no repo). Conclusão do outro agente se sustenta integralmente.

### PF-4 — Cliente bloqueado após 3 ajustes pendentes (bug latente)
- **Estado:** BLOQUEADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** sim: fc29771(#225) criou commercial_operators e o back-office; e249b52(#230) é a correção da mensagem de limite de 3 ajustes (F-04); a6cd533(#235), 53252ed(#242) e 971d8d1 são docs/reconciliação posteriores.
- **Quem destrava:** DONO
- **O que falta:** Toda a parte técnica do outro agente está correta e eu não consegui refutá-la: `site_private.commercial_operators` nasce vazia (grant só para service_role em 20261122030000:50; nenhum insert fora de pgTAP — confirmei 7 ocorrências de 'insert into site_private.commercial_operators', todas em site-supabase/supabase/tests/database/*.test.sql: commercial_backoffice_flow, pii_read_audit, customer_message_events, notification_backlog_cutoff, notification_suppression); `assert_site_operator()` (20261122030000:89-112) recusa com 42501/'not_a_site_operator' quando o user não está na allowlist ativa; BackofficePage.tsx:821-830 mostra exatamente a tela de bloqueio citada ('Peça a um administrador para incluir seu usuário em commercial_operators'), sem nenhum formulário de autoatendimento. Confirmei também no snapshot do banco isolado (origin/contexto:docs/contexto/supabase/stats.md, regerado a cada 10 min): site_private.commercial_operators = 0 linhas em produção agora. Onde eu corrijo: o rótulo. 'Decidir quem é o operador comercial' é uma decisão de pessoas que só o dono pode tomar (não é 'falta homologar/ensaiar' — é falta de uma decisão/pessoa, sem a qual nenhuma RPC comercial funciona, nem para ensaio). Isso bate com a definição de BLOQUEADO do brief ('decisão/pessoas — diga de quem'), não com PARCIAL-VALIDAÇÃO ('código pronto; falta homologar/aplicar/ensaiar/aceite'), que pressupõe que só falta testar algo já operável. Aqui nada é operável até o dono indicar o usuário. Depois que o dono decidir e a engenharia inserir a linha (1 insert via service_role, trivial), aí sim o estado correto passa a PARCIAL-VALIDAÇÃO (falta ensaiar o fluxo real). Nota: os próprios documentos já commitados neste branch (docs/audits/.../10-reverificacao-29-11-pf-novo.md:1442 e 13-varreduras-codigo-29-11.md:497,935,2039,2705) oscilam entre os dois rótulos para o mesmo fato — reforça que a classificação, não a evidência, era o ponto fraco.
- **Evidência:** site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql:35-58 (tabela sem seed, grant só service_role), :89-112 (assert_site_operator, 42501/not_a_site_operator); src/pages/BackofficePage.tsx:762 (replySiteQuoteAdjustment) e :821-830 (tela de bloqueio); src/App.tsx:128 (/admin/orcamentos ativo); grep -rn 'commercial_operators' no repo inteiro (exceto node_modules): só migrations/tipos/docs/tests, 0 script de seed de produção; grep -rn 'insert into site_private.commercial_operators' site-supabase/ = 5 arquivos de teste pgTAP, 0 em produção; origin/contexto:docs/contexto/supabase/stats.md linha 'site_private.commercial_operators | 0' (snapshot de produção, 10 min); docs/audits/planejado-x-implementado-20261120/10-reverificacao-29-11-pf-novo.md:1442 e 13-varreduras-codigo-29-11.md:497,2039,2705 (mesmos fatos, rótulo BLOQUEADO em paralelo).

### PF-5 — Mensagens da equipe ao cliente e evento 'proposta publicada' na linha do tempo
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** **CORREÇÃO (contradiz a seção 'Reverificação de 28/11/2026' deste documento, linha PF-05 → IMPLEMENTADO):** o produtor do evento existe, mas está atrás da mesma allowlist vazia do PF-03 — nenhuma mensagem real foi publicada ainda. O estado correto é PARCIAL-VALIDAÇÃO, não IMPLEMENTADO. sim: site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql e 20261122030000_add_commercial_backoffice_rpcs.sql (ambas após a9dab6d)
- **Quem destrava:** DONO
- **O que falta:** Confirmado, com uma precisão a mais que não muda o veredito: o evento 'proposta publicada' visível ao CLIENTE não é o 'proposal_published' interno (audience 'internal', linha 575-585 de 20261122030000) — é o evento 'Proposta disponível' do trigger quote_requests_record_customer_event, já existente desde 20260909180000:104,122, que dispara quando publish_site_quote_proposal move o pedido para 'quoted'. Isso não resolve o bloqueio: ambas as RPCs (reply_site_quote_adjustment e publish_site_quote_proposal) continuam atrás da mesma allowlist vazia do PF-03, então nenhuma mensagem real nem proposta real foi publicada ainda. Falta: (1) cadastrar operador (mesmo bloqueio do PF-03); (2) responder um ajuste real e publicar uma proposta real.
- **Evidência:** Lido site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql linhas 1-20 (comentário de origem), 83-90 (insert do evento 'message'/audience 'customer' dentro de reply_site_quote_adjustment); 20261122030000_add_commercial_backoffice_rpcs.sql linhas 567 (comentário citando o trigger existente), 575-585 (insert de 'proposal_published', audience 'internal'); 20260909180000_create_customer_quote_portal.sql linhas 104,122 (trigger quote_requests_record_customer_event, 'Proposta disponível', anterior a 20/11). git show origin/contexto:docs/contexto/supabase/stats.md (fetch 29/11): quote_request_events=0, commercial_operators=0. functions.md linha 74 confirma reply_site_quote_adjustment aplicada no banco real citando as duas migrations de origem. A allowlist vazia bloqueia os dois produtores igualmente; conclusão do outro agente correta.

### PF-6 — "Fale conosco" com destino real do alerta comercial
- **Estado:** NÃO VERIFICADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** sim: api/_lib/commercialTeamAlerts.ts ganhou o canal de e-mail (commercialAlertChannel, deliverCommercialAlertByEmail) após a9dab6d; tests/api/commercial-team-alerts.test.ts cresceu com o bloco 'canal de e-mail (sem webhook do time)' (linha 205)
- **Quem destrava:** ENG
- **O que falta:** O levantamento de código do outro agente está certo em cada detalhe (dois canais, cron de 5 min, env vars envolvidas), mas o rótulo está errado: isto não é PARCIAL-VALIDAÇÃO, é NÃO VERIFICADO. Diferença chave com PF-03/PF-05: ali o bloqueio foi comprovado por uma fonte legível (snapshot do banco isolado mostrando commercial_operators=0) — rule 4 do brief. Aqui o fator decisivo é se COMMERCIAL_TEAM_WEBHOOK_URL OU (RESEND_API_KEY+SITE_EMAIL_FROM) estão configuradas na Vercel, e isso é estado remoto que este agente não pode ler (rule 5 do brief: 'Vercel... não está acessível → NÃO VERIFICADO'). Não há nenhum arquivo no repo ou na branch contexto que reflita variáveis de ambiente da Vercel — .env.example só tem placeholders, não valores reais. Então não se pode nem confirmar que falta configuração, nem que já está configurada e funcionando hoje; é desconhecido, não 'parcialmente pronto confirmado'. Falta: ENG ler o painel de env vars da Vercel (ou MCP de Vercel, fora desta sessão de leitura) para saber se o canal já está ativo.
- **Evidência:** Lido api/_lib/commercialTeamAlerts.ts linhas 1-46 (commercialAlertChannel, commercialAlertEmailDestination, commercialAlertsEnabled — confirmados exatamente como descritos) e 205-270 (deliverCommercialAlertByEmail faz POST real a https://api.resend.com/emails com Idempotency-Key; deliverCommercialAlertJob escolhe o canal). vercel.json linha 9: cron '/api/commercial-alerts' com '*/5 * * * *' confirmado. .env.example linhas 62-63 (RESEND_API_KEY, SITE_EMAIL_FROM), 93-94 (COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN), 99 (COMMERCIAL_TEAM_ALERT_EMAIL) — todos só placeholder, nenhum valor real. tests/api/commercial-team-alerts.test.ts: wc -l = 380 linhas confirmado; describe 'alerta comercial de orçamento (PF-01)' linha 72, bloco 'canal de e-mail (sem webhook do time)' linha 205 — ambos confirmados. git ls-tree origin/contexto docs/contexto não traz nenhum arquivo com variáveis da Vercel — não há como ler o estado remoto desta sessão, exatamente a situação que a rule 5 do brief resolve com o rótulo NÃO VERIFICADO em vez de PARCIAL-VALIDAÇÃO.

### PF-19 — Descrição padrão "Personalize este produto…" sem checar allowsPersonalization
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** sim: commit 804efbc (PR #215) introduziu a condição
- **Quem destrava:** —
- **Evidência:** src/components/ProductCard.tsx:57 — `{product.shortDescription || (product.allowsPersonalization ? 'Personalize este produto...' : 'Consulte nosso time de especialistas...')}`: fallback já condicionado, confirmado lendo a linha diretamente. src/lib/catalog.ts:232 `allowsPersonalization: Boolean(row.allows_personalization)`. src/lib/catalog.test.ts:66-67 testa `allows_personalization: null` → `allowsPersonalization` false. `git log --oneline --all | grep 804efbc` confirma o commit 'fix: promessas honestas em orçamento e catálogo (PF-14, PF-19, PF-20, PF-21) (#215)' presente no histórico. Nenhum indício de regressão no HEAD atual.

### PF-109 — Matriz dos 230 requisitos reconciliada linha a linha
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** **CORREÇÃO DE RÓTULO (não houve mudança de código entre 22/11 e 29/11):** a tabela de 20/11 marcava este item como COMPLETO após a reconciliação de 17 linhas em 22/11 (#231), mas restam 213 das 230 linhas da matriz sem reconciliação linha a linha — o estado correto é PARCIAL, não COMPLETO. não (caf7e42/#231, 22/11, é anterior à base de 20/11 do lote anterior mas a conclusão da rodada anterior já estava desatualizada; nada mudou entre 22/11 e HEAD 3a436b1)
- **Quem destrava:** ENG
- **O que falta:** Reconciliação linha a linha das 213 linhas restantes do CSV (230-17); não há script que automatize isso (verificado: nenhum arquivo em scripts/ trata de MATRIZ_FECHAMENTO além do validador de ledger, que não faz reconciliação de conteúdo).
- **Evidência:** git log --oneline -- docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv → topo caf7e42 (22/11), confirmado, não dafd3d9. python3 -I + csv.DictReader(utf-8-sig): 230 linhas, Counter(I:119,P:100,E:11) — bate exatamente com docs/MATRIZ_INDEX.md:19. docs/MATRIZ_INDEX.md:15,19,21-34 confirmados linha por linha (tabela 'Reconciliação de 22/11/2026' tem exatamente 17 ids: LK10,UX35,UX49,UX88 + UX12,UX14,UX19,UX83,LK15 + GR03,GR06,GR11,GR38 + GR25,GR31,GR34,GR37). Busca negativa (regra 2): grep -rliE 'reconcili' scripts/ só acha scripts/inventario/gerar-banco.mjs e README (não reconciliam a matriz); grep -rln MATRIZ_FECHAMENTO scripts/ package.json só acha validate-closure-ledger.mjs (valida estrutura, não conteúdo).

### PF-125 — Preferências e exclusão dentro da conta
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** **CORREÇÃO (contradiz a seção 'Reverificação de 28/11/2026' deste documento, linha com PF-125 → IMPLEMENTADO):** perfil, exportação e exclusão de conta estão prontos, mas 'preferências' (canal de contato, opt-in/opt-out, frequência) continua sem UI, RPC ou coluna dedicada — o estado correto é PARCIAL, não IMPLEMENTADO. não
- **Quem destrava:** ENG
- **O que falta:** Exclusão (delete_my_data) e correção de perfil (correct_my_data) estão prontas e integradas em src/pages/CustomerAccountPage.tsx:197-220 → src/lib/customerAccount.ts:159-226. 'Preferências' no sentido de canal de contato / opt-in-opt-out / frequência continua ausente da Área do Cliente: não há UI nem RPC para isso em CustomerAccountPage.tsx ou customerAccount.ts, nem coluna/RPC dedicada nas migrations do site-supabase. Os campos preferredChannel/responseChannel/notificationPreferences que existem no repo (api/_lib/contracts.ts:57-105, api/_lib/commercialTeamAlerts.ts:67-118, migrations 20260910120000 e 20261106150448) pertencem ao payload de envio de orçamento/contato, não a uma preferência editável depois pelo titular. Quem destrava: ENG (front + RPC/migration aditiva); decisão de quais preferências oferecer pode envolver o DONO.
- **Evidência:** Tentei refutar com busca negativa ampliada (regra 2 do brief), rodada em src/ api/ shared/ site-supabase/ (migrations e tests): termos 'prefer|contact_preference|opt_out|opt-out|opt_in|opt-in' (só hits em preferredChannel/responseChannel/notificationPreferences do fluxo de orçamento/contato, nenhum em CustomerAccountPage.tsx ou customerAccount.ts); 'notification.*settings|unsubscribe|descadastr|frequência' (zero, exceto unsubscribe de subscription do Supabase Auth, sem relação); 'update_my_|my_preference|set_contact|contact_channel|canal_de_contato' em site-supabase (zero). ls src/pages/ não mostra nenhuma página de settings/preferências. Confirmei também a parte 'pronta' lendo src/pages/CustomerAccountPage.tsx:103-226 (CustomerDataSection com acesso/export/corrigir perfil/excluir conta) e src/lib/customerAccount.ts:99-226 (lista completa de RPCs chamadas: claim_my_quote_requests, get_my_quote_requests, get_my_quote_request, request_my_quote_adjustment, get_my_data_access, export_my_data, correct_my_data, delete_my_data — nenhuma de preferências). HEAD real no momento da verificação é 971d8d1 (um commit docs-only acima do 3a436b1 citado no brief); git show --stat 971d8d1 confirma que é só o próprio documento de reverificação, sem tocar código.

## B. Itens PF-xx reverificados e CONFIRMADOS sem mudança de estado

| PF | Estado | Quem destrava | Nota |
| --- | --- | --- | --- |
| PF-1 | PARCIAL | DONO | Pedido de ajuste ainda não enfileira alerta (PR #259 aberta resolveria, aguarda aval do dono); destino do alerta de orçamento/contato agora tem 2 caminhos possíveis (webhook ou e-mail via Resend), ambos dependentes de env var em produção — NÃO VERIFICADO (sem acesso à Vercel). |
| PF-7 | BLOQUEADO | DONO | Caminho ponta a ponta já existe; falta `RESEND_API_KEY` e `SITE_EMAIL_FROM` com domínio remetente verificado em Production na Vercel — estado remoto, não verificável por leitura de repositório. |
| PF-8 | BLOQUEADO | DONO | 4 vars `WHATSAPP_*` e template Meta — mesma situação do PF-07, estado remoto. |
| PF-9 | BLOQUEADO | DONO + ENG | Secrets/URLs remotos dos webhooks de entrega continuam pendentes; o residual de 20/11 (erro 22023 virando 500 em vez de 400 no handler) também continua: nenhum commit desde a9dab6d tocou `api/notification-events-resend.ts`/`-whatsapp.ts`. |
| PF-14 | PARCIAL | ENG + DONO | E-mail sempre fica `pending` → "Registrado para envio"; falta o estado `unavailable` como já existe para WhatsApp desde #181. Nenhum commit desde a9dab6d mudou esse comportamento. |
| PF-15 | PARCIAL | ENG + DONO | Checkbox de WhatsApp continua aparecendo sempre, independente de o canal estar configurado. |
| PF-16 | PARCIAL | DONO + ENG | O back-office comercial (migration 20261122030000, `BackofficePage.tsx`) é código novo desde a9dab6d, mas resolve a lacuna só parcialmente — é caminho passivo de resposta, não um alerta automático: `deliverCommercialTeamAlertNow` só é chamado no envio do orçamento/lead, nunca no pedido de ajuste. |
| PF-17 | IMPLEMENTADO | — | Confirmado sem regressão: Política de Privacidade continua alinhada aos 3 estados reais de entrega e às 4 RPCs do titular (#220, #243). |
| PF-18 | DIVERGÊNCIA | DONO + ENG | O ranking "Curadoria Promo"/"curadoria humana" continua rodando no navegador só sobre os 24 itens da página carregada, sem qualquer sinal de curadoria humana por briefing no código — decisão D7 do dono (manter o texto e instituir curadoria operacional, ou suavizar a redação) continua pendente. |
| PF-106 | PARCIAL | ENG | `doctor` continua sem Python/`tree_sitter_sql`; hashes não aplicados (decisão). Sem commits relevantes desde a9dab6d. |
| PF-107 | NÃO INICIADO | ENG + DONO | Conhecimento técnico no grafo (`code-only`) continua ausente — depende de decisão de escopo do dono. |
| PF-108 | PARCIAL | ENG | Benchmark continua só de acerto; comunidades sem nome. |
| PF-109 | PARCIAL | ENG | Reconciliação linha a linha das 213 linhas restantes do CSV (230-17); não há script que automatize isso. Nenhuma mudança entre 22/11 (#231) e HEAD 3a436b1 — ver correção de rótulo na seção A (o estado anterior "COMPLETO" estava errado). |
| PF-110 | NÃO INICIADO | DONO + ENG | Validador continua só UX/LK/GR/AC; planos novos (190 e 200 etapas) não têm donos nomeados nem entraram no validador. |
| PF-111 | PARCIAL | ENG (se o dono pedir) | 5 frases obsoletas persistem em planos datados por decisão deliberada ("histórico não se reescreve"); confirmadas byte a byte contra o código atual — nenhuma é uma divergência real, só texto histórico desatualizado. |
| PF-124 | NÃO INICIADO | ENG-REGRA8 | Anexos no detalhe do orçamento no portal exigem DDL em produção — regra 8. |
| PF-127 | BLOQUEADO | CONTEÚDO | Hero fotográfico real continua bloqueado por falta de conteúdo (fotos próprias). |
| PF-13 | BLOQUEADO | DONO | O dono precisa registrar a decisão D6 (manter 'resumo + protocolo', que é o que o código já faz, ou exigir cópia integral). Hoje não há regi |
| PF-22 | BLOQUEADO | CONTEÚDO | Conteúdo: arquivos PDF ou links de revista digital reais por coleção. Depois, a engenharia troca `format: 'online'` por 'pdf'/'digital' e pr |
| PF-23 | PARCIAL | ENG | (1) Upload do PDF pelo operador. Hoje o formulário só aceita um caminho de um arquivo que já esteja no bucket customer-proposals (Backoffice |
| PF-25 | PARCIAL | DONO | (1) A flag VITE_CUSTOMER_ADJUSTMENTS_ENABLED vem desligada por padrão (.env.example:33). Ela só fica ligada no CI de performance (quality.ym |
| PF-26 | PARCIAL-VALIDAÇÃO | PESSOAS | 1) Fazer o ensaio humano com caixa de e-mail real em produção ou preview: código OTP (verifyOtp), link mágico (signInWithOtp com emailRedire |
| PF-28 | PARCIAL | ENG | No formulário de src/pages/QuotePage.tsx, antes do botão de envio (perto do bloco de contato ou do consentimento), falta um aviso curto de q |
| PF-29 | PARCIAL | ENG | 1) Criar em src/lib/customerAccount.ts (ao lado de customerStatusOptions/customerStatusLabel, :64-76) um mapa status→próximo passo para new, |
| PF-32 | PARCIAL | ENG-REGRA8 | (1) site_private.customer_profiles: não há prazo por inatividade, só cascade de auth.users ou erasure. (2) site_private.customer_occasion_fa |
| PF-33 | BLOQUEADO | DONO | Falta a decisão do dono: registrar um evento 'erased' em quote_request_events ou dispensá-lo formalmente. Se a resposta for registrar, ENG-R |
| PF-35 | PARCIAL | ENG | (1) Reencodar a imagem no servidor e remover metadados EXIF/XMP (com GPS e autor) antes de marcar o anexo como verificado: em api/briefing-a |
| PF-36 | BLOQUEADO | DONO | Três entregas, todas dependentes de decisão do DONO (custo, arquitetura e infraestrutura de produção). (a) Criptografia de coluna da PII (e- |
| PF-43 | PARCIAL | ENG | Marcar a quantidade ajustada. Em src/lib/quoteItems.ts:174, `reconcileHistoricalQuoteItems` precisa guardar a quantidade original e uma marc |
| PF-44 | PARCIAL | ENG | Na página de orçamento: (1) o botão "Limpar seleção" (src/pages/QuotePage.tsx:541, `onClick={cart.clear}`) deve abrir uma confirmação igual  |
| PF-46 | BLOQUEADO | CONTEÚDO | O catálogo canônico (doufsxqlfjyuvxuezpln, somente leitura daqui) precisa publicar na view pública duas colunas: (1) múltiplo/incremento de  |
| PF-48 | PARCIAL | DONO | Cabeçalho desktop (Layout.tsx:155-158) e menu móvel (Layout.tsx:193-197) só renderizam navItems em texto (Layout.tsx:13-21), sem menu ou meg |
| PF-50 | PARCIAL | ENG | 1) Home: src/pages/HomePage.tsx:105 continua com useCatalog({ pageSize: 8, profile: 'featured', sort: 'curated' }) e não chama rankCatalogPr |
| PF-51 | PARCIAL-VALIDAÇÃO | DONO | O código está pronto e as migrations estão aplicadas no isolado: o snapshot contexto (053aea5, 28/11 17:14) lista 20260910140000_preserve_it |
| PF-52 | BLOQUEADO | DONO | Falta uma decisão de produto do DONO: sincronizar sozinho ou manter o salvar/retomar explícito, e qual regra de merge usar em caso de confli |
| PF-53 | PARCIAL | ENG | (1) Falta um e2e e um teste unitário do limite de 100 na promoção do cache anônimo para a conta. Hoje, se a promoção estoura o limite, ela c |
| PF-57 | BLOQUEADO | CONTEÚDO | CONTEÚDO: entregar os arquivos reais (PDF e/ou link de revista digital) e confirmar os direitos de uso. Depois disso a ENG só precisa coloca |
| PF-58 | BLOQUEADO | CONTEÚDO | CONTEÚDO: acervo real de cases (cliente, brinde, resultado), depoimentos com autorização, fotos próprias de produtos/bastidores e logos de c |
| PF-59 | BLOQUEADO | DONO | DONO: decidir o domínio (o código não registra nenhum; www.promobrindes.com.br só aparece como fixture de teste em tests/api/product-page.te |
| PF-61 | DIVERGÊNCIA | CONTEÚDO | Hoje as 10 coleções herdam o mesmo `commonGovernance` fictício: owner 'Marketing Promo Brindes', publishedAt 2026-09-09, reviewedAt 2026-09- |
| PF-62 | PARCIAL | DONO | (1) O dono decide se 'Gift Lovers by Promo' entra em docs/GUIA_DE_VOZ.md, onde hoje aparece 0 vezes, ou sai do rodapé. (2) Botão final do or |
| PF-63 | PARCIAL | DONO | 1) O dono (comercial) precisa julgar, para cada intenção, quais SKUs devem aparecer no topo. 2) A engenharia precisa acrescentar `expectedSk |
| PF-64 | BLOQUEADO | DONO | O dono precisa confirmar a oferta comercial de projeto especial: escopo, público, CTA e se ela entra no fluxo de orçamento. Com isso, a enge |
| PF-65 | PARCIAL-VALIDAÇÃO | DONO | 1) O site não mostra horário de atendimento em lugar nenhum. O dono precisa informá-lo (é conteúdo). Depois disso, a engenharia o inclui em  |
| PF-68 | NÃO INICIADO | ENG-REGRA8 | 1) Mover os secrets de produção (SITE_SUPABASE_DB_URL, SUPABASE_ACCESS_TOKEN, VERCEL_TOKEN, RESEND_API_KEY) do nível do repo para o Environm |
| PF-69 | BLOQUEADO | PESSOAS | O DONO precisa indicar uma 2ª pessoa com acesso de escrita e incluí-la no .github/CODEOWNERS. Depois disso, ativar na branch protection de m |
| PF-70 | PARCIAL | ENG-REGRA8 | 1) Incluir os checks do CodeQL (job de codeql.yml) e do dependency-review entre os required_status_checks do main, ou criar um ruleset que o |
| PF-71 | PARCIAL | ENG-REGRA8 | 1) Trocar o passo 'Wait for the isolated Supabase migration ledger' (.github/workflows/release.yml:108-125) para ler `supabase_migrations.sc |
| PF-72 | PARCIAL | DONO | 1) Ampliar o checklist de .github/workflows/secrets-rotation-reminder.yml:36-40, que hoje cita só VERCEL_TOKEN e SUPABASE_ACCESS_TOKEN. Falt |
| PF-73 | PARCIAL | ENG-REGRA8 | 1) Fazer o cutover na Vercel: configurar SITE_SUPABASE_SERVICE_JWT (role site_api) em produção e retirar o uso de service_role para o tráfeg |
| PF-74 | PARCIAL | ENG-REGRA8 | (1) Pôr `step-security/harden-runner`, com SHA fixado, como primeiro passo dos jobs. Hoje está em 0 de 15 workflows. (2) Rodar o zizmor de f |
| PF-76 | BLOQUEADO | DONO | O dono, ou quem administra o projeto canônico doufsxqlfjyuvxuezpln (Promo_Gifts_V4), precisa executar docs/sql/canonical-principal/URGENTE_r |
| PF-78 | PARCIAL | ENG-REGRA8 | (1) Diff remoto do schema e das ACLs do projeto isolado contra as migrations do repo: hoje existe só o CHANGELOG semântico entre coletas do  |
| PF-79 | PARCIAL | ENG | (1) Tipar pelo catálogo (SiteRpcName/SiteRpcArgs de api/_lib/siteRpcContract.ts) os helpers `rpc<T>(name: string, ...)` de api/_lib/commerci |
| PF-83 | BLOQUEADO | DONO | Na parte do banco canônico (fora deste repo, Promo_Gifts_V4, decisão do DONO): fazer a fase B. Primeiro trocar a origem de v_site_products_p |
| PF-84 | NÃO INICIADO | DONO | Antes de tudo, o DONO precisa decidir quais preferências a área do cliente deve guardar (por exemplo canal de retorno padrão, consentimento  |
| PF-86 | BLOQUEADO | DONO | (1) Dono decidir e registrar RPO/RTO-alvo, responsável, janela e custo do projeto de destino (Restore to a New Project) e se ativa PITR; (2) |
| PF-88 | PARCIAL | ENG | (1) Dono configurar na Vercel OPERATIONS_ALERT_WEBHOOK_URL (HTTPS) e, se houver, OPERATIONS_ALERT_WEBHOOK_TOKEN. Sem isso sendOperationalAle |
| PF-89 | BLOQUEADO | DONO | O dono precisa decidir custo, retenção e quem é dono do projeto ou branch Supabase de preview (docs/RUNBOOK_PREVIEW_ISOLADO.md:18). Depois d |
| PF-91 | DIVERGÊNCIA | ENG | (1) docs/RUNBOOK_RELEASE.md:11 ainda diz que "A integração Supabase aplica as migrations". Quem aplica é o release.yml:79-107 (`supabase db  |
| PF-94 | PARCIAL | ENG | (1) Ler DB_URL de uma variável de ambiente: hoje está fixo no localhost em scripts/soak-test-notification-queue.mjs:23, e parseSoakConfig (: |
| PF-96 | PARCIAL | ENG-REGRA8 | (1) Trocar o disparo por push+polling por um evento, ou seja, `workflow_run` dos 4 gates: release.yml:3-6 só tem push em main e workflow_dis |
| PF-97 | PARCIAL | ENG-REGRA8 | (1) p50/p95: ci-health.yml:37 projeta só name, status, conclusion e created_at. É preciso incluir run_started_at e updated_at (ou chamar /ti |
| PF-98 | NÃO INICIADO | ENG-REGRA8 | (1) Criar o script `ci:local` em package.json, igual ao `check` mais o que só o quality.yml roda: npm audit --omit=dev, ledger:check, test:c |
| PF-99 | NÃO INICIADO | ENG-REGRA8 | Falta um passo no fim do job de promoção de .github/workflows/release.yml, depois do smoke verde: criar a tag anotada `release-<AAAAMMDD-HHM |
| PF-100 | PARCIAL | ENG | Continuam faltando 8 jornadas e meia. (2) Troca e esqueci senha. (3) Criação de conta e login real: smoke.spec.ts:1249 só confere a acessibi |
| PF-101 | PARCIAL | ENG-REGRA8 | (1) Criar em playwright.config.ts um projeto ou webServer que faça o build com VITE_CUSTOMER_ADJUSTMENTS_ENABLED, VITE_QUOTE_DECISION_GROUPS |
| PF-104 | BLOQUEADO | PESSOAS | Fazer de verdade uma sessão com NVDA/VoiceOver/TalkBack, zoom de 200 a 400% e pelo menos 1 celular Android e 1 iPhone físicos, cobrindo catá |
| PF-105 | BLOQUEADO | PESSOAS | Definir o roteiro de entrevista, recrutar de 5 a 8 compradores B2B (cliente atual e prospect), colher consentimento LGPD, fazer as sessões e |
| PF-113 | NÃO INICIADO | ENG | (1) Criar src/styles/ e dividir src/styles.css (6874 linhas, nenhum @import) em arquivos base, componentes e por rota, importados por src/ma |
| PF-114 | PARCIAL | ENG | No ramo !product (src/pages/ProductPage.tsx:134), trocar CatalogError por um estado próprio de "não encontrado". Hoje ele herda role="alert" |
| PF-115 | DIVERGÊNCIA | DONO | 1) O dono decide entre duas saídas: renomear o chip para refletir curadoria (ex.: "Destaques") ou alimentar "Em alta" com um sinal real de d |
| PF-116 | PARCIAL | ENG | Primeiro, o dono aprova um mockup para desktop e para celular (é mudança visual). Depois, subir para pelo menos 0,75rem os textos de apoio d |
| PF-118 | PARCIAL | ENG | (1) Em src/pages/PrivacyPage.tsx (seções 3 e 4, :15-16), dizer que as ocasiões favoritas de "Minhas datas" ficam no armazenamento local do n |
| PF-119 | PARCIAL | ENG | Ainda NÃO INICIADO: (a) JSON-LD BreadcrumbList. ProductPage.tsx:141 tem só a nav visual, e api/_lib/publicProductPage.ts:140 emite só Produc |
| PF-121 | NÃO INICIADO | ENG | Falta um mockup aprovado pelo dono (desktop e celular). Depois, na bandeja: (1) uma ação 'Adicionar as N à minha seleção' que leve os itens  |
| PF-122 | PARCIAL | ENG | Falta uma frase curta no drawer 'Minha seleção' (src/components/QuoteDrawer.tsx, perto do título em :190) e no resumo da seleção em src/page |
| PF-123 | PARCIAL | ENG | Falta um mockup aprovado. Depois, em src/pages/CustomerLoginPage.tsx: (1) quando mode==='email' && codeSent, um botão 'Reenviar código' que  |
| PF-126 | BLOQUEADO | DONO | Bloqueio do DONO: definir o e-mail dedicado e o horário de atendimento. Feito isso, a ENG precisa: (1) trocar o mailto fixo nos 3 pontos de  |

## C. Itens PF-xx NÃO reverificados nesta rodada (falha de agente não retentada a tempo)

**Vazia.** Todos os 22 itens antes listados aqui (PF-1, PF-2, PF-3, PF-5, PF-6, PF-7, PF-8, PF-9, PF-14, PF-15, PF-16, PF-17, PF-18, PF-19, PF-106, PF-107, PF-108, PF-110, PF-111, PF-124, PF-125, PF-127) foram reverificados na fatia 14 de 29/11/2026 (mais PF-02, PF-04 e PF-109, que vieram no mesmo lote). Ver seção A (8 itens que mudaram de estado, 3 deles corrigindo a seção "Reverificação de 28/11/2026" abaixo) e seção B (16 itens confirmados sem mudança). Nenhum PF-xx catalogado em 11/10 continua sem reverificação nesta data.

## D. Itens NOVO-xx (catalogados em 20/11) reverificados

**3 itens resolvidos** (ficaram IMPLEMENTADO ou OBSOLETO) de 93 reverificados:

### NOVO-CA-21 — Compatibilidade e descarte do contexto da campanha: descarte explícito pela UI e teste do formato antigo do carrinho (CA040)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 5ad589f (#213, 20/11) 'permite ajustar o contexto da campanha no orçamento' (QuotePage.tsx +54, QuotePage.context.test.tsx novo) e 1bb2a90 (#212, 20/11) 'limpa contexto da campanha quando o recorte sai do catálogo' (useCatalogPageState.ts +12, com teste). Os dois estão na ancestralidade de HEAD e fora de a9dab6d (git merge-base --is-ancestor), então as PRs #212/#213 foram mergeadas.
- **Quem destrava:** —
- **O que falta:** (1) Teste do formato antigo do carrinho: um array salvo em 'promo-brindes:quote-selection:v1' é lido por loadInitialQuoteCartState (quoteCartReducer.ts:35), mas nenhum teste chama loadInitialQuoteCartState nem grava array nessa chave. Falta um caso em src/context/QuoteCartContext.test.ts que grave `JSON.stringify([item])` e espere os items normalizados com campaign undefined. (2) Opcional, fora do essencial do plano: o drawer (QuoteDrawer.tsx) e 'Limpar produtos' (case 'clear' em quoteCartReducer.ts:91) continuam mantendo campaign/selectionTitle. Hoje o descarte só existe na página /orcamento e na transição do catálogo.
- **Evidência:** Refutado o item (1) do outro agente: o formato antigo (array) já tem teste, em e2e e não em src. e2e/smoke.spec.ts:1337 grava JSON.stringify([{...}]) em 'promo-brindes:quote-selection:v1'. O teste depende de esse array ser carregado: o diálogo 'Trocar sua seleção atual?' só abre com cart.itemCount > 0 (src/pages/CustomerQuotePage.tsx:154-156), e o teste confere esse diálogo (smoke.spec.ts:1350). O teste existe desde 004a3d1, anterior à base a9dab6d. A busca do outro agente ficou restrita a `src --include=*.test.*`. Ressalva: o teste não verifica campaign undefined, que sai direto da linha quoteCartReducer.ts:35 (array → só items). Cobertura dos itens da Etapa 040 (docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md:353-358): persistência e versão antiga em src/context/quoteCartReducer.ts:31-50 + e2e/smoke.spec.ts:1337; dados corrompidos em src/context/QuoteCartContext.test.ts:73; storage bloqueado em e2e/journey.spec.ts:145-166; descarte explícito em src/pages/QuotePage.tsx:115-125 e :575-583 (Remover/Ajustar contexto) → cart.setCampaign(undefined), testado em src/pages/QuotePage.context.test.tsx:109-127; descarte no catálogo em src/lib/useCatalogPageState.ts:158-168 (testes em useCatalogPageState.test.tsx:73,124-135); reset de dado pessoal em src/lib/personalDataReset.ts:21-25 (src/lib/quoteRepeat.test.ts:21). O drawer e o 'clear' mantêm a campanha de propósito, coberto pelo teste QuoteCartContext.test.ts:41 ('limpa a seleção sem perder a direção de campanha'). Não é lacuna do plano.

### NOVO-PC-02 — RUNBOOK_REVISAO_MENSAL_BANCO.md: consulta de bloat com coluna duplicada `last_autovacuum, last_autovacuum`; corrigir para incluir last_vacuum/last_autoanalyze
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 180c09a (#229, 22/11) 'docs: executa a revisao mensal do banco e corrige a coluna duplicada (F-90)'
- **Quem destrava:** —
- **Evidência:** Tentei refutar e não consegui. Base: `git show a9dab6d:docs/RUNBOOK_REVISAO_MENSAL_BANCO.md` mostra a duplicata em :51 (`last_autovacuum, last_autovacuum`). Hoje (HEAD 3a436b1) a seção 3, em docs/RUNBOOK_REVISAO_MENSAL_BANCO.md:120-127, traz `select relname, n_dead_tup, n_live_tup, dead_pct, last_vacuum, last_autovacuum from pg_stat_user_tables where schemaname = 'site_private'`. As duas colunas existem em pg_stat_user_tables e a duplicata saiu. A linha :161 registra a correção em 22/11/2026, e a execução real de :160 usa o resultado ('last_vacuum nulo em todas'). `git log --oneline a9dab6d..HEAD -- docs/RUNBOOK_REVISAO_MENSAL_BANCO.md` mostra só 180c09a (#229). A consulta de índices em :47 usa só `t.last_autovacuum`, sem duplicata. O ponto discutível é `last_autoanalyze`: ele não entrou na consulta. Mas na origem do item (docs/audits/planejado-x-implementado-20261120/07-workflows-100-correcoes-5x50-graphify-50.md:274) a ação é 'Corrigir query', e last_vacuum/last_autoanalyze aparece entre parênteses como sugestão. O defeito, a coluna duplicada, está corrigido. Para uma seção de bloat/autovacuum, last_autoanalyze não é necessário. Por isso não rebaixei para PARCIAL. Busquei 'last_autoanalyze', 'autoanalyze', 'last_vacuum' e 'last_autovacuum, last_autovacuum' em docs/. O único outro uso de last_autoanalyze no código é scripts/supabase_snapshot/snapshot.py:1001, que não tem o bug.

### NOVO-UX-08 — Adotar Prettier com --check bloqueante no CI (plano-50 etapa #06)
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (`git log a9dab6d..HEAD -i -S'prettier'` sem commits; sem diff em .prettierrc*, prettier.config*, .editorconfig ou .gitattributes)
- **Quem destrava:** DONO
- **O que falta:** Nada a implementar enquanto valer a decisão registrada. Reabrir é decisão de estilo do dono e da equipe. O descarte foi decidido e documentado pelo agente executor em 13/09, e não há aval explícito do dono registrado. Se reabrir, o custo conhecido é: reformatar cerca de 99 arquivos, adicionar prettier e um script de --check em package.json, adicionar o passo em .github/workflows/quality.yml (CI, regra 8) e trocar scripts/maintenance/config.json:36 para true se a manutenção também tiver de aplicar o Prettier.
- **Evidência:** A refutação falhou. Decisão registrada na base: `git show a9dab6d:docs/PLANO_CORRECOES_50_ETAPAS_20260913.md`. Nessa base, o 'Desvio registrado em 13/09' diz que o Prettier foi testado com printWidth 999, que 99 de ~150 arquivos divergiram e que ele foi desinstalado. Diz também que adotar um formatador 'é decisão de estilo da equipe'. A Etapa 7 do mesmo arquivo diz 'Sem prettier --check — revertido na Etapa 6'. A revisão de 23/09 confirma em a9dab6d:docs/REVISAO_PLANOS_20260923_ANEXO_TECNICO.md (T13-06, 'decisão de não adotar Prettier documentada'). Código em HEAD 3a436b1: `ls -a | grep -iE 'prettier|biome|dprint'` não acha nenhum arquivo de configuração (só existe .editorconfig). Em `grep -niE 'prettier|biome|dprint|"format' package.json .github/workflows/*.yml` o único acerto é contexto.yml:222 (format_version, sem relação com formatador). `git log a9dab6d..HEAD -S` com os termos prettier, biome e format:check deu 0 commits. Única presença de Prettier no código: scripts/maintenance/run.mjs:287-322 e :414-417 executam o Prettier só se config.fix.prettier for verdadeiro. Esse é um corretor opcional de manutenção, não um --check bloqueante no CI, e está desligado em scripts/maintenance/config.json:36 (`"prettier": false`, igual em a9dab6d; último commit do run.mjs é 52aa025, anterior à base). Nenhum workflow chama o Prettier. As referências em scripts/ai-context/gerar.mjs:93/703 e scripts/regras_negocio/generate.py:653 só reconhecem nomes de arquivo. Termos tentados: prettier, .prettierrc, format:check, "format, biome, dprint, formatter.

**90 itens confirmados sem resolução** — tabela compacta (evidência completa estava já no documento de 20/11, aqui só o que mudou de redação):

| NOVO | Estado | Quem destrava | Nota de 29/11 |
| --- | --- | --- | --- |
| NOVO-CA-01 | PARCIAL | ENG | Uma seção datada no próprio plano Carnegie (ou num documento de execução Carnegie), substituindo o retrato de 05/10 de :30 e :42-43, com: (a) o SHA atual da mai |
| NOVO-CA-02 | PARCIAL | ENG | Uma tabela por etapa Carnegie (CA001–CA100) com: componente ou arquivo, requisito anterior (PF/UX/LK da matriz de 230), teste existente e classificação (reaprov |
| NOVO-CA-03 | BLOQUEADO | DONO | 1) O dono aprova por escrito o texto da promessa da etapa 003 (o texto proposto ou outro). O registro de decisão é docs/contexto/regras/manual/; hoje só existem |
| NOVO-CA-04 | PARCIAL | CONTEÚDO | Escrever o documento de perfis da etapa 004 com três perfis: profissional de marketing, organizador de evento e pessoa que aprova a seleção. Cada perfil precisa |
| NOVO-CA-05 | PARCIAL | ENG | Falta escrever o documento do mapa de jornada (por exemplo docs/JORNADA_CARNEGIE.md). Ele precisa registrar, para cada um dos 7 momentos (chegada, briefing, exp |
| NOVO-CA-06 | BLOQUEADO | DONO | 1) O dono ou o Atendimento confirmam por escrito: canais realmente atendidos (e-mail, WhatsApp 551146375517 e formulário), horário de atendimento, prazo de resp |
| NOVO-CA-07 | PARCIAL | ENG | Falta a proposta de uso contextual: um documento com mockup aprovado [AV] que diga em quais momentos entram as quatro frases do manifesto e a assinatura. Os mom |
| NOVO-CA-08 | NÃO INICIADO | ENG | Falta escrever a especificação, por exemplo docs/ESPEC_HIERARQUIA_LEITURA.md. Ela deve trazer: escala de títulos por tipo de página; largura máxima de leitura e |
| NOVO-CA-09 | PARCIAL | CONTEÚDO | 1) Documento de regra (ex.: seção em docs/agentes/aprovacao-visual-design.md ou docs/contexto/regras/manual/) que diga: só foto real de produto/case autorizado, |
| NOVO-CA-10 | NÃO INICIADO | DONO | 1) Proposta em imagem da home por intenções (objetivos de campanha, busca direta, acesso ao briefing, próximo passo principal), desktop e celular, em nova pasta |
| NOVO-CA-11 | NÃO INICIADO | DONO | 1) Propostas em imagem (desktop e celular) para catálogo/listagem, bandeja e tela de comparação (CatalogComparisonTray), seleção/QuoteDrawer e estados sem dados |
| NOVO-CA-12 | PARCIAL | DONO | (1) Mockup [AV] dos estados de espera, falha, e-mail apenas preparado e timeout, em desktop e celular, aprovado pelo dono. docs/mockups-carnegie-20261005/ conti |
| NOVO-CA-13 | NÃO INICIADO | DONO | (1) Criar o mockup do hero centrado na campanha, em desktop e celular. Hoje só existem base-home-*.png e base-home-top-*.png em docs/mockups-carnegie-20261005/, |
| NOVO-CA-14 | PARCIAL | ENG | (1) Traduzir os rótulos em inglês '01 / PEOPLE', '02 / LIVE', '03 / RECOGNITION' e '04 / COMMUNITY' (src/pages/HomePage.tsx:354-357) e os eyebrows das landings  |
| NOVO-CA-15 | PARCIAL | DONO | (1) Mockup [AV] do briefing em desktop e celular, com "Entender para atender" no momento de escuta, aprovado pelo dono. Em docs/mockups-carnegie-20261005 só há  |
| NOVO-CA-16 | NÃO INICIADO | DONO | (1) Mockup de navegação e rodapé por tarefa, para desktop e celular, aprovado explicitamente pelo dono (regra [AV]). (2) Aplicar em src/components/Layout.tsx:13 |
| NOVO-CA-17 | PARCIAL | ENG | A validade já existe e não é lacuna. Faltam: (1) Orientação na UI para PDF desatualizado, arquivo ausente e link externo. Os 10 itens continuam com format 'onli |
| NOVO-CA-18 | PARCIAL | ENG | 1) occasionCatalogUrl (src/lib/campaignBrief.ts:58-62) aceitar público e momento e gravar `publico=` e `momento=sazonal` na URL. 2) Em CommemorativeDatesPage.ts |
| NOVO-CA-19 | NÃO INICIADO | CONTEÚDO | 1) CONTEÚDO/DONO aprovar textos novos para as opções de CAMPAIGN_MOMENTS, AUDIENCES, SCALES e MOODS (src/lib/campaignPresets.ts:25-52). 2) Liderança (:35, "Acab |
| NOVO-CA-20 | PARCIAL | DONO | 1) Mockup [AV] do avanço aprovado pelo dono. O registro só tem AV-2026-10-27-briefing-confirmacao (#94), que cobre o resumo e não o avanço. 2) Decidir entre ava |
| NOVO-CA-22 | PARCIAL | ENG | (1) Quando a busca por SKU exato (?sku=) também volta vazia, a tela não diz nada específico. O título muda para 'SKU “X”' (CatalogPage.tsx:62), mas o texto do v |
| NOVO-CA-23 | PARCIAL | ENG | (1) Trocar o `disabled` nativo do botão Comparar (ProductCard.tsx:72) por aria-disabled, mantendo o foco, e ligar a explicação do limite por aria-describedby ou |
| NOVO-CA-30 | PARCIAL | DONO | 1) Mostrar no QuoteDrawer o contexto da campanha recuperado por campaignBriefLabels(cart.campaign) (ocasião, momento, público, escala e tom), com um atalho para |
| NOVO-CA-31 | PARCIAL | ENG | 1) Imprimir o objetivo e o restante do briefing que não tem dado pessoal: data do evento, flexibilidade, orçamento e status da marca. Hoje src/styles.css:6859 o |
| NOVO-CA-32 | PARCIAL | ENG | 1) Aviso na tela /montar-kit (KitBuilderPage.tsx, no aside kit-builder-summary entre :120-126) dizendo que a embalagem do kit é opcional e que a equipe confirma |
| NOVO-CA-36 | PARCIAL | ENG | 1) Reescrever as mensagens de src/pages/QuotePage.tsx:42-47 para dizer como corrigir, por exemplo "Inclua o @ e o domínio, como nome@empresa.com.br" e "Inclua o |
| NOVO-CA-37 | PARCIAL | DONO | 1) Criar uma classificação de avisos, por exemplo tone 'info' \| 'warning' \| 'blocking', com estilo e role próprios (status para aviso, alert para bloqueio) e ap |
| NOVO-CA-38 | PARCIAL | ENG | 1) Separar o erro de timeout (por exemplo com uma classe ou código próprio em src/lib/http.ts:87 e :106) do erro de rede genérico. 2) Em QuotePage.tsx:388-396,  |
| NOVO-CA-41 | PARCIAL | ENG | (1) Teste de precedência ocasião×briefing. src/lib/useCatalogPageState.ts:160 faz `occasionCampaign \|\| campaignBriefFromSelection(...)`, mas nenhum teste unitár |
| NOVO-CA-43 | BLOQUEADO | DONO | (1) Autorização do DONO para criar solicitações sintéticas em produção ou no preview e para a política de remoção das evidências. (2) Atendimento disponível par |
| NOVO-CA-44 | PARCIAL | ENG-REGRA8 | (1) Nenhuma flag cobre lote Carnegie. src/lib/siteFeatureFlags.ts:5-7 só tem quoteDecisionGroups, customerAdjustments e persistentSharedSelections, usadas em Qu |
| NOVO-CA-45 | NÃO INICIADO | DONO | Criar docs/EXECUCAO_CARNEGIE_UX_<data>.md (ou seção na matriz) com uma linha por etapa CA001-CA100: estado explícito entre implementada/adiada/dispensada/retira |
| NOVO-DB-01 | NÃO INICIADO | ENG-REGRA8 | Mergear a PR #259 depois do aval do dono (regra 8: ela traz a migration 20261128160000_add_commercial_team_adjustment_alert.sql, 428 linhas). Essa migration: (1 |
| NOVO-DB-02 | PARCIAL | ENG-REGRA8 | (1) Uma migration nova (aval do dono, regra 8) que, dentro de public.erase_customer_data, cancele as entregas com request_kind='contact' em pending, failed ou p |
| NOVO-DB-03 | NÃO INICIADO | ENG | Criar um bloco pgTAP em site-supabase/supabase/tests/database/, por exemplo no fim de lead_storage.test.sql, ao lado de finalize_site_data_retention (:233-237), |
| NOVO-DB-04 | PARCIAL | ENG | Criar tests/api/site-origin.test.ts que importe `allowedSiteOrigins` de api/_lib/siteOrigin.ts e cubra os ramos de recusa, que hoje não têm teste: (a) produção  |
| NOVO-DOC-01 | DIVERGÊNCIA | ENG | Trocar "10 min" por "1x/hora (minuto 7)" em todos os pontos, que hoje são mais do que os 4 citados em 20/11: AGENTS.md:15 e :74; docs/agentes/contexto-agentes.m |
| NOVO-DOC-02 | DIVERGÊNCIA | ENG | Atualizar docs/agentes/vercel-deploy.md:12 com os 4 crons de vercel.json:7-10: `/api/retention 0 3 * * *` · `/api/notifications */15 * * * *` · `/api/commercial |
| NOVO-DOC-03 | DIVERGÊNCIA | ENG | 1) Atualizar docs/MATRIZ_RISCO_CAMADA_TESTE.md. A linha :17 diz '3 arquivos', mas hoje há 6 specs. A linha :32 afirma que o grep dá zero para upload/anexo, mas  |
| NOVO-DOC-05 | DIVERGÊNCIA | DONO | O DONO precisa decidir qual é o domínio canônico (www.promobrindes.com.br ou vercel.app). Depois a ENG troca: public/robots.txt:4 (Sitemap); index.html:14-17 (o |
| NOVO-DOC-06 | DIVERGÊNCIA | ENG | Trocar '66 migrations' por '77 migrations' em docs/prod-readiness.md:58. Os workflows não precisam de ajuste. Fora do escopo do item, mas na mesma linha de defa |
| NOVO-DOC-07 | BLOQUEADO | DONO | O dono precisa fazer na máquina dele: (1) rodar `npm run automation:install-hooks` no clone; (2) instalar e ativar o timer systemd do usuário `repo-maintenance` |
| NOVO-DOC-08 | PARCIAL | ENG | A conclusão se confirma e tem uma lacuna a mais. (1) :7 F-06 ainda diz `contact_requests gravado sem consumidor,PARCIAL,50`. Já existe trigger que enfileira o a |
| NOVO-DOC-09 | DIVERGÊNCIA | ENG | O estado DIVERGÊNCIA está certo, e as 7 RNs citadas foram confirmadas. A correção é que a lista está incompleta: há pelo menos mais 7 RNs vencidas no mesmo arqu |
| NOVO-DOC-10 | DIVERGÊNCIA | ENG | Atualizar PENDENCIAS.md (ENG). (1) Remover ou marcar como resolvida a seção do #99 (:5). O fix e7ebf1b é ancestral da HEAD. (2) A seção do Copilot 402 (:7-22) a |
| NOVO-DOC-12 | BLOQUEADO | DONO | A-022: restringir o alcance da chave pública na view legada v_products_public do banco canônico doufsxqlfjyuvxuezpln. Depende de aprovação do PO/DONO (AUDITORIA |
| NOVO-FE-01 | PARCIAL | ENG | A parte automática continua igual: SHA, data e snapshot do banco ao vivo são publicados no 00-INDEX da branch contexto. Ainda falta, por exemplo num coletor nov |
| NOVO-FE-02 | PARCIAL | DONO | Criar um registro único e versionado, por exemplo em docs/contexto/regras/manual/ (hoje só tem README.md e o TEMPLATE) ou em docs/GOVERNANCA_FECHAMENTO.md. Ele  |
| NOVO-FE-04 | PARCIAL-VALIDAÇÃO | PESSOAS | Ensaio humano no Supabase isolado real (xlzmclcjdncjfdrjxclt) com 2 contas controladas e 2 dispositivos/navegadores. Roteiro: (1) salvar a seleção com campanha  |
| NOVO-FE-05 | PARCIAL | ENG | (1) Em e2e/smoke.spec.ts, um teste de impressão que carregue 50 itens com pelo menos um kit (kitId/composição) em /orcamento, rode emulateMedia print e page.pdf |
| NOVO-FE-06 | PARCIAL | DONO | (1) DONO: aprovar metas numéricas, por exemplo leads por minuto, jobs por minuto na fila, p95 do tempo de fila e p95 de latência das rotas api/*.ts. (2) ENG: tr |
| NOVO-FE-07 | PARCIAL-VALIDAÇÃO | CONTEÚDO | (1) DONO/CONTEÚDO: Produto e Marketing precisam dar o aceite humano sobre a pertinência e a diversidade das intenções, das coleções e dos relacionados, e sobre  |
| NOVO-FE-08 | PARCIAL | CONTEÚDO | 1) Amostra estratificada por família e fornecedor cobrindo descrição, imagem, unidade, variante e mínimo, com origem e data. Pode ser um script em scripts/ lend |
| NOVO-FE-09 | BLOQUEADO | DONO | 1) O DONO e a área Comercial/Produto aprovarem modelos de kit por intenção, as substituições permitidas, as regras de embalagem e o critério de viabilidade (pla |
| NOVO-FE-10 | PARCIAL | ENG | Faltam 4 testes e2e do kit: (1) kit em /minha-conta, com a lista do histórico mostrando o kit; (2) kit em /minha-conta/orcamentos/:id; (3) envio do briefing com |
| NOVO-FE-11 | PARCIAL-VALIDAÇÃO | PESSOAS | 1) Homologar em aparelho físico, no mínimo um Android e um iPhone/Safari iOS, cobrindo latência, zero resultados, voltar/recarregar, fechar sem aplicar, teclado |
| NOVO-FE-12 | PARCIAL | ENG | (1) Teste unitário de escapeIcs em occasionCalendarFile, com título ou descrição contendo `\`, quebra de linha, `,` e `;`. (2) Teste de ano bissexto (occasionsF |
| NOVO-FE-13 | PARCIAL | ENG | (1) Um hook ou contexto que ouça os eventos `online` e `offline` e leia navigator.onLine (por exemplo src/lib/useOnlineStatus.ts). (2) Um aviso global no Layout |
| NOVO-FE-14 | PARCIAL | ENG | (a) Assert estático das 21 rewrites do vercel.json:30-51. Hoje só /montar-kit e a exclusão de _vercel/ têm assert (tests/api/site-page.test.ts:108-109). /admin/ |
| NOVO-FE-15 | PARCIAL | ENG | (a) Declarar um SHA candidato final e rodar contra ele a bateria completa: npm run check, cross-browser, pgTAP e smoke. O último registro é o de docs/prod-readi |
| NOVO-FE-16 | BLOQUEADO | PESSOAS | Produto, Marketing e QA precisam revisar cada página, módulo e estado com checklist editorial, comercial e assistivo, e registrar aprovações explícitas datadas  |
| NOVO-FE-17 | BLOQUEADO | DONO | 1) Fazer a reunião de prontidão da etapa 095 (docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:817-823). 2) Registrar um checklist assinado pelo responsável de Prod |
| NOVO-FE-18 | NÃO INICIADO | ENG-REGRA8 | 1) Depende de 093, 094, 095 e 097: bateria final no SHA candidato, aceite editorial, prontidão assinada e ensaio de rollback. 2) Criar a tag anotada e o GitHub  |
| NOVO-FE-19 | NÃO INICIADO | DONO | 1) Fazer antes a publicação 096 (NOVO-FE-18), que não ocorreu porque não há tag. 2) O DONO (Operação/Produto) precisa aprovar a janela (no mínimo 7 dias) e a am |
| NOVO-FE-20 | NÃO INICIADO | DONO | (1) Fechar a etapa 099 por inteiro: revisar as 580 referências e as 100 etapas com SHA, testes e aceites. Hoje só a matriz de 230 linhas foi reconciliada (17 li |
| NOVO-GR-01 | BLOQUEADO | DONO | O dono precisa decidir se adota o lock com hashes. Se sim, em uma única PR (regra 8, porque muda o que a CI instala): (1) gerar requirements-graphify.txt com `u |
| NOVO-GR-02 | PARCIAL | ENG | Em doctor() (scripts/graphify.mjs:890-902) falta incluir o smoke Python que importa tree_sitter_sql e testa `tree_sitter_sql.language() is not None`, o mesmo de |
| NOVO-PC-01 | DIVERGÊNCIA | ENG | Em scripts/soak-test-notification-queue.mjs:216, trocar o nome fixo 'RELATORIO_SOAK_TEST_FILA_20260916.md' por um nome com a data da execução (ex.: RELATORIO_SO |
| NOVO-PC-03 | PARCIAL | ENG-REGRA8 | (1) Destino ausente em produção ainda falha em silêncio. Hoje commercialAlertChannel() só devolve null quando faltam COMMERCIAL_TEAM_WEBHOOK_URL e também RESEND |
| NOVO-RB-01 | DIVERGÊNCIA | ENG | Corrigir docs/RUNBOOK_RELEASE.md. (1) :11 deve dizer que o step "Apply versioned migrations to the isolated database" do release.yml aplica as migrations com `s |
| NOVO-RB-02 | DIVERGÊNCIA | ENG | Atualizar docs/RUNBOOK_INCIDENTES.md. (1) :27-28 deve dizer que, sem provedor, o worker não reivindica jobs, mas antes do 503 chama `reportQueueHealth()`, que m |
| NOVO-RB-03 | DIVERGÊNCIA | ENG | Em docs/RUNBOOK_VERIFICACAO_DB.md:91-96, trocar "17 tabelas" por 26 e incluir na lista as 9 tabelas que faltam. As de 20/11: customer_briefing_assets e storage_ |
| NOVO-RB-04 | DIVERGÊNCIA | ENG | Em docs/RUNBOOK_PEDIDO_TITULAR.md:
(1) Linhas 24-25: trocar a migration de referência de `20260923120000` pela vigente, `20261122070000_add_customer_message_eve |
| NOVO-RB-05 | DIVERGÊNCIA | ENG | Em docs/RUNBOOK_ROTACAO_SEGREDOS.md:
(1) Linhas 19-22: trocar "não precisa de redeploy" por: configurar na Vercel, forçar o redeploy (como diz docs/RUNBOOK_SITE |
| NOVO-RB-06 | PARCIAL | ENG-REGRA8 | (1) Não existe lembrete nem gatilho mensal. O próprio runbook registra "Lembrete recorrente: não criado" (:160). Nenhum workflow tem cron mensal: os crons são d |
| NOVO-TODO-01 | BLOQUEADO | DONO | Antes, o DONO precisa aceitar que a view v_site_products_public está estável no banco canônico doufsxqlfjyuvxuezpln (estado remoto não verificável daqui). Depoi |
| NOVO-UX-01 | PARCIAL | ENG | Na tela de sucesso (src/pages/QuotePage.tsx:436-500) faltam 3 coisas. (1) A lista dos itens enviados, com nome, SKU, cor e quantidade. Hoje só aparece itemCount |
| NOVO-UX-02 | PARCIAL | ENG | (1) Extrair a trilha para um componente src/components/Breadcrumbs.tsx, como o próprio plano do #245 propõe em docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md:42 |
| NOVO-UX-03 | PARCIAL | ENG | Um teste Playwright, por exemplo em e2e/smoke.spec.ts ao lado do bloco :892-990, que na mesma aba: (1) entra como titular A (customerAuthUser com id A e sessão  |
| NOVO-UX-04 | PARCIAL | ENG | Instrumentar com reportClientError ou trackFunnelEvent (front) e logServerWarning (api) os catches que hoje só têm comentário ou return. Ficam de fora os canais |
| NOVO-UX-05 | PARCIAL | DONO | Desvio de produto, que precisa de decisão do dono e de mockup antes do código. (1) O limite é 3, e o plano pedia até 4: MAX_COMPARISON_ITEMS = 3 em src/lib/cata |
| NOVO-UX-06 | PARCIAL | ENG | Gravar de onde o visitante veio quando a busca ou o save nasce de uma peça editorial. Na entrada do catálogo e da página de produto vinda de coleção, ocasião ou |
| NOVO-UX-07 | BLOQUEADO | DONO | Decisão do dono: existe demanda para comentários na seleção compartilhada? Se sim, a engenharia precisa de: (1) uma migration aditiva em site-supabase/supabase/ |
| NOVO-UX-09 | BLOQUEADO | DONO | 1) Corrigir os dados na origem, ou seja, nas variantes do Promo Gifts que a view v_site_products_public/color_swatches usa: dar nome às cores sem nome e unifica |
| NOVO-WF-01 | PARCIAL | ENG-REGRA8 | Em .github/workflows/automation-local.yml: 1) linha 25, trocar `runs-on: ubuntu-latest` por `ubuntu-24.04`; 2) adicionar o bloco `defaults: run: shell: bash` no |
| NOVO-WF-02 | PARCIAL | ENG-REGRA8 | 1) Em .github/workflows/secrets-rotation-reminder.yml:37-40, incluir no checklist a linha `SITE_SUPABASE_DB_URL` (rotacionar a senha do banco isolado xlzmclcjdn |
| NOVO-WF-03 | PARCIAL | ENG-REGRA8 | 1) Em .github/dependabot.yml:17-18 (github-actions com `directory: /`), trocar para `directories: ["/", "/.github/actions/*"]`. Sem isso o Dependabot não atuali |
| NOVO-WF-04 | PARCIAL | DONO | 1) DONO decide se `Contratos da automação local` (automation-local.yml:23-24) e `Analyze JavaScript and TypeScript` (codeql.yml) passam a ser obrigatórios. 2) S |
| NOVO-WF-05 | DIVERGÊNCIA | ENG | ENG troca a linha 1 de `.github/CODEOWNERS`, que hoje diz '# Toda PR aberta neste repositório requer aprovação de @adm01-debug.', por um texto que diga que o re |
| NOVO-WF-06 | DIVERGÊNCIA | ENG | ENG fixa `supabase@2.115.0` nos pontos que ainda usam @latest: `package.json:61` (script db:site:dry-run), `scripts/validate-site-supabase-target.mjs:6` (RELINK |

`NOVO-PC-02` apareceu na verificação adversarial de 20/11 como item referenciado mas **ausente das tabelas do §3** do documento principal — continua faltando tabular, independente do estado de código.

## E. Etapas de planos antigos (50/100 passos, pré-11/10) sem ID `NOVO-xx` formal

Códigos brutos (`CA`, `FE`, `GR`, `WF` + número) citados nos anexos 06/07 da auditoria de 20/11, nunca convertidos num `NOVO-xx`. O dono decide se formaliza cada um como `NOVO-xx` ou se os planos de origem foram superados pelos planos novos de 190/200 etapas (seção G/H abaixo) e podem ser arquivados.

| Código | Estado | Quem destrava | O que falta |
| --- | --- | --- | --- |
| CA 024 | PARCIAL | ENG | (1) A busca continua ignorando produtos com nome acentuado. normalizeSearchText remove os acentos (src/lib/search.ts:59-67) e o ILIKE da view é sensível a acento (src/lib/catalog.ts:385-391). Correção |
| CA 053 | PARCIAL | ENG | (1) Tags HTML do fornecedor (<br>, <p>, <img>) e links markdown [x](y) devem ser removidos ou normalizados, sem renderizar HTML. Hoje aparecem como texto literal, e o teste exige isso (src/components/ |
| CA 078 | PARCIAL | ENG | 1) Trava compartilhada entre abas em QuotePage.tsx/http.ts (BroadcastChannel, navigator.locks ou chave em localStorage com TTL), ou então deduplicação no servidor pelo conteúdo (hash de e-mail + itens |
| CA 092 | PARCIAL | ENG | 1) Uma jornada em e2e/journey.spec.ts que comece por 'Ache pelo briefing'. Hoje walkDiscoveryToSelection (journey.spec.ts:89-105) entra por 'Catálogos por campanha'. O finder tem teste isolado em smok |
| CA042 | PARCIAL | DONO | (1) No painel lateral, distinguir o sinal derivado do briefing da escolha do usuário. Hoje src/lib/useCatalogPageState.ts:95-96 calcula effectiveColors e effectiveMaterials (a união das duas origens)  |
| CA044 | PARCIAL-VALIDAÇÃO | ENG | Criar um teste de página (e2e em e2e/smoke.spec.ts ou Vitest de CatalogPage) em /catalogo com filtros na URL. O teste deve fazer products_public responder 503 ou estourar o timeout e verificar três co |
| FE 013 | PARCIAL | ENG | Adicionar em src/lib/useOccasionFavorites.test.tsx um teste de logout puro: renderHook com userId 'conta-a', deixar escrita remota pendente (rpc.save não resolvido), rerender para userId undefined, e  |
| FE 077 | PARCIAL | ENG | (1) e2e de dois dispositivos reais alterando a MESMA campanha salva: usar browser.newContext() duas vezes (contextos isolados, não context.newPage()) com cliente autenticado e provocar selection_versi |
| FE 091 | PARCIAL | ENG-REGRA8 | (1) Teste de contrato do job authorize-main: que ele exija refs/heads/main e falhe com outro ref (release.yml:22-35). (2) Teste do preflight de credencial: `vercel project inspect` e a mensagem 'VERCE |
| FE010 | PARCIAL | ENG-REGRA8 | (1) Separar as conclusões em scripts/ci-health-metrics.mjs. Hoje timed_out entra no conjunto de falha (:4-10), e cancelled, skipped, neutral, null e pendente caem todos no mesmo balde 'inconclusive' ( |
| FE011 | PARCIAL | ENG | (1) NAT compartilhado: o limite continua só por hash de IP, 8 orçamentos ou 12 contatos a cada 15 min (migration 20261001130320:69-74). Falta uma mitigação, por exemplo uma chave composta IP + client_ |
| FE032 | PARCIAL | ENG-REGRA8 | O estado PARCIAL se mantém, mas dois pontos da conclusão anterior estavam errados. (a) A reconciliação existe para o caso 'o provedor aceitou mas a finalização falhou': commercialTeamAlerts.ts:261-266 |
| FE033 | PARCIAL | ENG | (1) Separar no webhook (api/_lib/commercialTeamAlerts.ts:314-316) e no e-mail (:238-240) a rejeição definitiva (400/401/403/404/410, sem nova tentativa) da indisponibilidade (429/5xx, com nova tentati |
| GR05 | PARCIAL | ENG | Registrar a decisão GR05 como seção própria na tabela §3 de docs/GOVERNANCA_FECHAMENTO.md ou num ADR em docs/. A decisão deve classificar cada capacidade em três grupos: (a) nativa do graphify, como e |
| GR07 | PARCIAL | ENG | Em scripts/graphify.mjs, dentro de readProjectConfig (:96-113):
(1) Envolver o JSON.parse de :97 em try/catch e devolver 'Configuração Graphify inválida: JSON malformado'.
(2) Validar queryTokenBudget |
| GR09 | PARCIAL-VALIDAÇÃO | ENG | Adicionar em tests/graphify-tools.node.mjs um teste com makeProjectFixture que crie src/.env, src/segredo.key e src/link.ts. O link.ts deve ser um symlink apontando para fora da raiz. Os três arquivos |
| GR17 | PARCIAL | ENG | (1) Medir as perdas por colapso de multigrafo: comparar as arestas extraídas com as que sobram no graph.json (por exemplo, arestas paralelas source/target/relation que viram uma só) e registrar a dife |
| GR19 | PARCIAL | ENG | (1) Pôr no GRAPH_REPORT.md (principal e database/) e no graph.html/GRAPH_TREE.html um cabeçalho com generatedAt, graphifyVersion e commit. Esses dados já existem em writeProjectMeta (graphify.mjs:487- |
| GR22 | PARCIAL | ENG | (1) Em query() (scripts/graphify.mjs:753-759), tratar o código 4 do CLI ("No matching nodes found.") como resultado válido: imprimir em PT-BR "Sem evidência no grafo para: <termos>" e sair com 0 (ou c |
| GR23 | PARCIAL | ENG | (1) Colocar em .graphify.project.json a profundidade (hoje `--depth '2'` fixo em scripts/graphify.mjs:769 e `distance >= 2` em :792) e as quantidades de resultados (5 sementes em :781, 25 nós por níve |
| GR28 | PARCIAL | ENG | (1) Registrar o estado da árvore de trabalho em project-meta.json: writeProjectMeta grava só `commit: git rev-parse HEAD` (scripts/graphify.mjs:488). Falta, por exemplo, `dirty: git status --porcelain |
| GR42 | PARCIAL | ENG-REGRA8 | (1) Varrer graphify-out/ inteiro logo antes do upload em .github/workflows/graphify.yml:73-80, por exemplo um passo `node scripts/graphify.mjs scan graphify-out` que chame findSensitiveArtifacts. Hoje |
| WF01 | PARCIAL | DONO | (a) Token funcional: resolvido na prática. O release no HEAD passou pelos passos vercel project inspect/pull/build/promote com conclusion=success, então o segredo está aceito pela Vercel hoje. A ident |
| WF09 | IMPLEMENTADO | — |  |
| WF15 | PARCIAL | ENG-REGRA8 | No passo "Wait for the isolated Supabase migration ledger" (.github/workflows/release.yml:108-137) faltam duas coisas. (1) Hoje a linha 119 usa `curl --silent --show-error --fail`, que descarta o corp |
| WF31 | IMPLEMENTADO | — |  |
| WF33 | IMPLEMENTADO | — |  |
| WF82 | PARCIAL | ENG | Em .github/pull_request_template.md: (1) acrescentar ao Checklist o item 'Evidência de verificação real (log/query/request) no corpo da PR' (regra 6 do Fluxo Git); (2) acrescentar a pergunta 'Toca mig |
| WF96 | PARCIAL | ENG | No ramo pre-commit de scripts/automation.mjs:1077-1104: (1) rodar node scripts/validate-migration-names.mjs quando o stage tiver site-supabase/supabase/migrations/**; (2) rodar node scripts/validate-e |

## F. Lacunas apontadas pelos críticos de completude (verificação adversarial de 20/11), reverificadas em 29/11

São achados que os lotes normais de auditoria tinham deixado escapar; aqui com o estado medido em 29/11.

### CRIT-1-1 — Promessa de "nosso time de especialistas" espalhada pela interface sem PF/NOVO que a cubra
- **Estado:** BLOQUEADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 9900f5a (#240, PF-55) criou docs/inventario-afirmacoes/afirmacoes.json com AC-05 "Curadoria humana / time de especialistas" (status ajustar-texto, dono adm01-debug) + validador scripts/validate-commercial-claims.mjs no gate. O texto das telas não mudou; 957fa44 (#222) acrescentou nova ocorrência em src/lib/whatsappContact.ts:26 e 28a86e8 (#236) "time de curadoria" em src/components/ProductApplications.tsx:38
- **Quem destrava:** DONO
- **O que falta:** 1) DONO decidir AC-05: assumir por escrito quem responde e em quanto tempo (SLA) ou trocar por "análise da sua solicitação" sem prometer equipe. Não há decisão registrada: docs/contexto/regras/manual/ em origin/contexto só tem README.md e TEMPLATE-regras-de-negocio.md; docs/inventario-afirmacoes/INVENTARIO.md:73 confirma que não existe SLA. 2) ENG: ampliar AC-05.where. Hoje ele cobre só CatalogPage.tsx:30, ContactPage.tsx:15 e ProductPage.tsx:158. A lista do outro agente está quase certa, com estes ajustes. Tirar CommemorativeDatesPage.tsx:343 (essa linha fala de "curadoria própria", não de especialista). Acrescentar: ContactPage.tsx:20 e :28, QuotePage.tsx:597, ContextualFaq.tsx:15 e :20, CatalogsPage.tsx:281 ("Falar com especialistas"), api/notifications.ts:311 (versão HTML do e-mail; a :306 é a versão texto) e src/lib/productApplications.ts:131 ("revisada pelo nosso time comercial", afirmação nova do 28a86e8 #236). Não entra: commemorativeDates.ts:218 ("cocriada com especialistas" é conselho, não promessa). 3) Aplicar a decisão em todos os pontos de uma vez e atualizar os testes que fixam o texto (src/lib/contactRequest.test.ts:31, src/lib/quoteRequest.test.ts:55).
- **Evidência:** `grep -rnoiE '.{0,60}especialista.{0,40}' src shared api` em 3a436b1. Achou, além da lista do outro agente: ContactPage.tsx:20,28; QuotePage.tsx:597; ContextualFaq.tsx:15,20; CatalogsPage.tsx:281; api/notifications.ts:311. CommemorativeDatesPage.tsx:343 não contém "especialista". Busca por SLA ou prazo: `grep -rniE 'SLA|horas úteis|dia útil|prazo de resposta|responde em|em até N h'` em src, api e shared = 0 compromissos (só falsos positivos tipo nullslast e dismiss). scripts/validate-commercial-claims.mjs:18 aceita 'ajustar-texto' e as linhas 40-55 só conferem os snippets listados em where, então o gate não pega nem as ocorrências novas nem a pendência. `git log a9dab6d..HEAD -- src/components/ContextualFaq.tsx` vazio. Termos tentados: especialista, time comercial, SLA, prazo de resposta, horas úteis, responde em.

### CRIT-3-3 — Sem acesso alternativo ao banco canônico quando o gateway MCP cai (lacuna declarada 'real' no runbook)
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git log a9dab6d..HEAD -- docs/RUNBOOK_BANCO_PRINCIPAL.md` = 0. Nenhuma variável nova de conexão ao canônico em .env.example ou nos workflows
- **Quem destrava:** DONO
- **O que falta:** 1) O DONO precisa fornecer um canal administrativo de leitura para doufsxqlfjyuvxuezpln independente do gateway MCP: connection string read-only, PAT da Management API com escopo de leitura ou um segundo conector. O canal cobre as etapas de saúde e advisors (runbook seções 1 e 3+). 2) A engenharia então documenta esse canal no runbook, como secret de serviço e nunca em VITE_*. 3) Já hoje (ENG), o runbook nas linhas 14-19 deveria citar o fallback parcial que existe: `npm run check:catalog-contract` (scripts/check-catalog-public-contract.mjs) e o workflow catalog-contract.yml, que verificam o contrato público (seção 2) via REST com chave anon sem MCP. Esse fallback não cobre contagem de tabelas nem advisors.
- **Evidência:** Runbook hoje: docs/RUNBOOK_BANCO_PRINCIPAL.md:14-19 ainda diz 'não há fallback de acesso documentado. Isso é uma lacuna real'. Termos buscados em .github, .env.example, scripts, api, shared, vercel.json e package.json: 'MAIN_DB_CONNECTION_STRING', 'CANONICAL_DB', 'CATALOG_DB_URL' e 'doufsxqlfjyuvxuezpln'. Nenhuma credencial administrativa do canônico. O ref aparece apenas como guarda de recusa (release.yml:92, contexto.yml:235, scripts/validate-site-supabase-target.mjs:3, scripts/inventario/gerar-banco.mjs:44) ou como origem pública anon (.env.example:2 VITE_SUPABASE_URL, api/_lib/catalogValidation.ts:3, api/sitemap.ts:4, vercel.json:93 CSP). Fallback parcial que o runbook omite, já presente na base a9dab6d: scripts/check-catalog-public-contract.mjs:4 (verificado com `git show a9dab6d:` = existia), package.json:51 'check:catalog-contract', .github/workflows/catalog-contract.yml:4-5 cron '30 7 * * *' e :50. Ele cobre só o contrato público das views, não a saúde nem os advisors, então o bloqueio por credencial continua de pé.

### CRIT-3-7 — Próximos efeitos de movimento previstos (Count Up para métricas, Stroke Text e Masked Heading)
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (git log a9dab6d..HEAD -S'CountUp' e -S'StrokeText' vazios; docs/REACT_BITS_MOTION_AUDIT.md sem commit no intervalo)
- **Quem destrava:** CONTEÚDO
- **O que falta:** Nada para a engenharia fazer enquanto não houver conteúdo. O plano é condicional: docs/REACT_BITS_MOTION_AUDIT.md:12 diz 'apenas quando houver conteúdo real que os justifique' e 'Não entram na home atual'. Para destravar, o dono/conteúdo precisa entregar (a) métricas públicas auditáveis, com fonte, para o Count Up (a linha do Count Up na tabela de avaliação veta inventar números), (b) uma landing de campanha para o Stroke Text e (c) uma história visual sazonal para o Masked Heading. Depois disso, cada efeito precisa de mockup aprovado (AGENTS.md, mudança visual) e de um componente no padrão de src/components/FoldText.tsx e GlitchText.tsx, com prefers-reduced-motion.
- **Evidência:** Plano: docs/REACT_BITS_MOTION_AUDIT.md:12 e a tabela de avaliação (Count Up: 'usar apenas com número auditável… o site hoje não possui métricas públicas verificadas'). Hoje existem só os 2 efeitos aprovados: src/components/FoldText.tsx, src/components/GlitchText.tsx (e os .css), usados em src/pages/HomePage.tsx. Busca negativa em src shared tests e2e com 'CountUp|count-up|count_up|useCountUp|animateNumber|StrokeText|stroke-text|MaskedHeading|masked-heading|text-stroke', mais 'webkit-text-stroke|countup|NumberTicker|animated-number|mask-image.*heading': 0 ocorrências.

### CRIT-1-3 — FAQ promete protocolo e retorno "pelo e-mail ou WhatsApp informado" sem condição
- **Estado:** DIVERGÊNCIA (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 9900f5a (#240) registrou o texto como AC-08 com status "confirmada", mas a prova é só o pattern "responseChannel" em QuotePage.tsx (prova que o canal é coletado, não que há protocolo nem retorno por WhatsApp). 957fa44 (#222, F-47) acrescentou WhatsApp iniciado pelo visitante (ContactPage + whatsappContact.ts). src/components/ContextualFaq.tsx:18 é idêntico a a9dab6d
- **Quem destrava:** ENG
- **O que falta:** 1) ENG: condicionar a resposta 'next' de src/components/ContextualFaq.tsx:18 ao modo endpoint, ou reescrever ("Quando enviada pelo site, a solicitação recebe um protocolo..."). Sem VITE_QUOTE_REQUEST_ENDPOINT o envio vira mailto, sem protocolo (src/lib/quoteRequest.ts:93-96; QuotePage.tsx:384 e :447). Não há fallback para mailto quando o endpoint falha (QuotePage.tsx:387 em diante é catch de erro). Em produção a divergência provavelmente fica latente: o snapshot mostra 4 linhas em site_private.quote_requests, o que só o endpoint grava. Isso indica que o modo endpoint já esteve ativo em produção, mas não prova a configuração atual. 2) Corrigir AC-08 em docs/inventario-afirmacoes/afirmacoes.json. Falta o trecho "recebe um protocolo", e a prova 'responseChannel' em QuotePage só mostra que o canal é coletado. O retorno por WhatsApp é manual: o back-office mostra o telefone (BackofficePage.tsx:438) e o e-mail comercial leva "Contato por WhatsApp" (api/notifications.ts:259), mas não há ação nem registro de que o retorno aconteceu. A promessa é operacional, da mesma família de AC-05, e depende da decisão do DONO. 3) NÃO VERIFICADO: o valor atual de VITE_QUOTE_REQUEST_ENDPOINT na Vercel de produção. A Vercel está inacessível; .env.example:17 e quality.yml:102 só cobrem exemplo e CI, e scripts/smoke-deployment.mjs não checa o bundle.
- **Evidência:** `sed -n 18p src/components/ContextualFaq.tsx` igual ao de a9dab6d (`git log a9dab6d..HEAD -- src/components/ContextualFaq.tsx` vazio). quoteRequest.ts:93-96: sem endpoint retorna { mode: 'email', href }. QuotePage.tsx:447 mostra o protocolo só com requestId; QuotePage.tsx:446 traz o texto de e-mail pronto. Snapshot origin/contexto:docs/contexto/supabase/stats.md:18 = `site_private.quote_requests | 4`. O back-office não renderiza detail.briefing (`grep '\.briefing' src/pages/BackofficePage.tsx` = 0), mas mostra detail.phone (:438). api/notifications.ts:259 rotula o responseChannel no alerta comercial. Na Vercel/CI, `grep VITE_QUOTE_REQUEST_ENDPOINT .github/workflows/release.yml` = 0. Termos tentados: protocolo, requestId, mode: 'email', fallback, whatsapp, wa.me, phone, responseChannel, Contato por.

### CRIT-2-3 — VITE_SITE_DEPLOYMENT_ENV é sobrescrito no build a partir de VERCEL_ENV; um valor definido na Vercel é ignorado e não está registrado em .env.example
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não (git diff --stat a9dab6d HEAD -- vite.config.ts src/lib/siteSupabaseConfig.ts src/vite-env.d.ts = vazio; git log a9dab6d..HEAD -S'VITE_SITE_DEPLOYMENT_ENV' = 0 commits; .env.example só ganhou VITE_CONTACT_WHATSAPP e COMMERCIAL_TEAM_ALERT_EMAIL)
- **Quem destrava:** ENG
- **O que falta:** 1) Registrar em .env.example, perto da linha 31 (VITE_SITE_PREVIEW_PROJECT_REF), um comentário dizendo que VITE_SITE_DEPLOYMENT_ENV é gerada pelo vite.config.ts:9 a partir de VERCEL_ENV e que definir essa variável na Vercel ou no .env não faz efeito. 2) Corrigir docs/PLANO_WORKFLOWS_100_ETAPAS_20260927.md:433, que manda 'Usar VITE_SITE_DEPLOYMENT_ENV=preview'. Hoje esse valor é descartado: fora da Vercel, VERCEL_ENV vazio vira 'production'. 3) Opcional, decisão de ENG: aceitar um override explícito (process.env.VITE_SITE_DEPLOYMENT_ENV) no define, para um build local de preview.
- **Evidência:** vite.config.ts:9 `'import.meta.env.VITE_SITE_DEPLOYMENT_ENV': JSON.stringify(process.env.VERCEL_ENV === 'preview' ? 'preview' : 'production')`. Consumida em src/lib/siteSupabaseConfig.ts:7 e tipada em src/vite-env.d.ts:17. Teste da resolução com o parâmetro explícito: src/lib/siteSupabase.test.ts:21-26. O release faz `vercel pull --environment=production` e `vercel build --prod` (.github/workflows/release.yml:199-200), então produção resolve certo. grep 'VITE_SITE_DEPLOYMENT_ENV|DEPLOYMENT' em .env.example = 0. docs/RUNBOOK_PREVIEW_ISOLADO.md:8 não cita a variável. A instrução contrária ao código está em docs/PLANO_WORKFLOWS_100_ETAPAS_20260927.md:433. Termos buscados: VITE_SITE_DEPLOYMENT_ENV, SITE_DEPLOYMENT_ENV, DEPLOYMENT, VERCEL_ENV.

### CRIT-3-1 — contexto-agentes.md diz que falta o secret SITE_SUPABASE_DB_URL, mas o release depende dele e o snapshot do banco é publicado
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git diff --stat a9dab6d HEAD -- docs/agentes/contexto-agentes.md scripts/supabase_snapshot .github/workflows/contexto.yml` está vazio. release.yml mudou (8 linhas), mas o bloco do secret continua igual
- **Quem destrava:** ENG
- **O que falta:** Em docs/agentes/contexto-agentes.md:49, trocar '**falta**. Sem ele o job sai verde com aviso e docs/contexto/supabase/ fica como está' por '**já existe** (o release.yml:81-98 também exige)'. O aviso de job pulado pode ficar como nota condicional. Depois rodar `npm run agents:instructions:check`.
- **Evidência:** Doc hoje: docs/agentes/contexto-agentes.md:49 ainda marca SITE_SUPABASE_DB_URL como '**falta**'. Código: .github/workflows/release.yml:81-98 lê secrets.SITE_SUPABASE_DB_URL e aborta com ::error se o secret estiver vazio (linhas 84-85). Também recusa ref canônico (92-93) e ref divergente (98). release.yml:106-107 roda o db push. contexto.yml:236 consome o secret e :242 só avisa quando ele não existe. Estado remoto: `git log -1 origin/contexto -- docs/contexto/supabase` = 053aea5, 2026-11-28T17:14Z. A pasta docs/contexto/supabase/ na branch contexto está completa (CHANGELOG, README, auth, cron, functions/*.sql etc.). O manifest.json traz gerado_em 2026-11-28T17:13:07Z, projeto xlzmclcjdncjfdrjxclt, erros [], carried []. Sem o secret, o snapshot não seria regerado. O 00-INDEX.md de origin/contexto marca 'banco real' como 'ok · 1 min atrás'. Portanto o secret existe e o documento está errado.

### CRIT-4-1 — Documento de auditoria defasado: PR #211 (PF-38 'Ainda não sei o que escolher') mergeada, mas o PF-38 segue como NÃO INICIADO/PR aberta
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** sim: 01b873c (#211) entrou na main depois de a9dab6d (git merge-base --is-ancestor 01b873c a9dab6d = falso; é o primeiro commit de a9dab6d..HEAD). 3a436b1 (#258) editou o documento, mas manteve o PF-38 como pendente.
- **Quem destrava:** ENG
- **O que falta:** No código, o PF-38 está implementado: botão 'Ainda não sei o que escolher' que leva a /catalogo e registra o evento campaign_finder_skipped, com teste. Falta corrigir o documento docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md, que ainda contradiz o código em quatro pontos: linha 8 ('PRs abertas consideradas #211…'), linha 48 (PF-38 '(PR #211)' em NÃO INICIADO, fora da lista dos 7 já implementados), linha 143 (PF-38 NÃO INICIADO, 'PR #211 aberta') e linha 458, na própria reverificação de 28/11 ('PRs #211, #212, #213 abertas | Aguardam decisão visual do DONO'). O mesmo vale para docs/audits/planejado-x-implementado-20261120/02-pf-23-56-portal-lgpd-experiencia.md:18 e 06-plano-fechamento-100-e-carnegie-100.md (CA023/CA032). Também falta registrar a aprovação visual: docs/aprovacoes-visuais/REGISTRO.md e registro.json não mencionam #211, campaign ou 'Ainda não sei'.
- **Evidência:** Código na HEAD 3a436b1: src/components/CampaignFinder.tsx:262-266 (botão 'Ainda não sei o que escolher', exibido quando nenhuma resposta foi dada); :167-170 exploreCatalogWithoutBriefing() → trackFunnelEvent('campaign_finder_skipped', {choices}) + navigate('/catalogo'); src/lib/analytics.ts:7,61 (evento e campos permitidos); teste em src/components/CampaignFinder.test.tsx:242,252,265. Commit: git show --stat 01b873c (CampaignFinder.tsx +13, .test.tsx +37, analytics.ts +2). Documento: grep -n 'PF-38\|#211' docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md → linhas 8, 48, 143, 458. Registro visual: grep -iE '211|campaign|contexto|ainda' docs/aprovacoes-visuais/REGISTRO.md = 0.

### CRIT-4-4 — Atualizar docs/AUDITORIA_REFS_AUTOSAVE_20261118.md: tags backup/* e branch computador_local já não existem, a cadência da contexto está errada e falta fix/pr-102-merge
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não. O doc não mudou (`git log a9dab6d..HEAD -- docs/AUDITORIA_REFS_AUTOSAVE_20261118.md` vazio), nem contexto.yml (diff --stat vazio). No remoto, as branches claude/* trocaram: hoje são só claude/feat-pf01-alerta-ajuste-261128-1320 (PR aberta #259) e claude/youthful-bohr-umgta9.
- **Quem destrava:** ENG
- **O que falta:** Reescrever a seção 'Branches e tags' (linhas 59-76): 1) tirar `computador_local` e os comandos `origin/computador_local` das linhas 73-75, que hoje quebram. 2) Dizer que as três tags backup/* foram apagadas e que a rede de segurança passou a ser os 49 refs/autosave/* mais refs/pull/*. 3) Corrigir 'a cada 10 minutos' (linha 62) para horária, de acordo com contexto.yml:49 `cron: '7 * * * *'`. 4) Acrescentar à tabela `autosave/branches/fix/pr-102-merge` (3 entradas em scripts/orphan-refs-baseline.json:96-108) com o veredito 'superado pelo pr-102-latest'. Fora do escopo: AGENTS.md também diz 'regerado a cada 10 min', o que contradiz contexto.yml:49.
- **Evidência:** Linhas 59-76 do doc em HEAD estão iguais às de 18/11: 'computador_local está em 2a09509', 'As três tags backup/* ... são a rede de segurança', 'regenerada pela automação a cada 10 minutos'. Remoto em 28/11: `git ls-remote --tags origin` = 0 linhas. As heads são main, contexto e as duas claude/* acima, sem computador_local. Há 49 refs/autosave/*, e entre eles está refs/autosave/branches/fix/pr-102-merge. `grep -n pr-102-merge docs/AUDITORIA_REFS_AUTOSAVE_20261118.md` = 0, contra 3 entradas na linha de base. contexto.yml:49 `- cron: '7 * * * *'`.

### CRIT-4-5 — inventario-estado-semanal.yml deve abrir de fato a PR automation/inventario-estado e liberar os checks obrigatórios (o cabeçalho promete, o corpo contradiz)
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não. O workflow está byte a byte igual ao de a9dab6d (`git show a9dab6d:.github/workflows/inventario-estado-semanal.yml | diff -` = IGUAL). Fato remoto que a análise de 20/11 não registrou: o workflow está `state: disabled_manually` desde 16/11/2026 18:33 (BRT), por isso não houve run em 16/11 nem em 23/11.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** 1) Decisão do dono: reativar o workflow (hoje disabled_manually) ou dá-lo por abandonado e tirar a promessa do AGENTS.md ('PR automation/inventario-estado (semanal)'). 2) Se reativar: abrir a PR com um token/App que dispare workflows (PAT ou GitHub App em secret, na linha do PF-71), ou disparar validate/cross-browser/Migrations and pgTAP por workflow_dispatch/repository_dispatch. A estratégia atual não serve: o passo das linhas 110-135 só procura runs `action_required`, e esses runs não chegam a existir com GITHUB_TOKEN. 3) Alinhar o cabeçalho (linha 8) com o comentário da linha 109. 4) Rodar um workflow_dispatch e mergear uma PR real como aceite. Mexer em workflow ou segredo exige aval do dono (regra 8).
- **Evidência:** .github/workflows/inventario-estado-semanal.yml:5 'avisa: PR automation/inventario-estado'. Linha 8 'checks-action-required: ... o passo seguinte os libera', contra a linha 109 'PR aberto com GITHUB_TOKEN não dispara workflows'. As linhas 110-135 filtram `status: 'action_required'`. Pelo MCP GitHub (leitura): get_workflow 411748156 dá `state: disabled_manually`, `updated_at 2026-11-16T18:33:52-03:00`. list_runs_for_workflow dá total_count 1, só o run 42600808513 de 09/11. list_pull_requests head=adm01-debug:automation/inventario-estado state=all = []. O cron '23 10 * * 1' (linha 27) não roda porque o workflow está desativado.

### CRIT-4-6 — contexto.yml diz no nome e no cabeçalho que roda a cada 10 min, mas o agendamento é de hora em hora
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git diff --quiet a9dab6d HEAD -- .github/workflows/contexto.yml` não acusa diferença e `git log a9dab6d..HEAD -- .github/workflows/contexto.yml` volta vazio. A divergência começou antes da base, no commit 15d0af6 'chore: contexto agendado de 10 min para 1x/hora (#140)': esse commit trocou a cron e deixou os textos antigos.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** Alinhar os textos do .github/workflows/contexto.yml com a cron `'7 * * * *'` (linha 49): (1) a linha 2, 'a cada 10 min (minuto 7)', passa a ser 'de hora em hora (minuto 7)'; (2) a linha 11 passa a ser `name: Contexto para agentes de IA (1x/hora)`, nome que aparece em todos os runs e no ci-health; (3) corrigir também as linhas 10 e 23 e o texto do índice publicado na linha 386 ('10 min pelo workflow'); (4) mudar AGENTS.md:15 ('regerado a cada 10 min') e AGENTS.md:74 ('contexto.yml, 10 min'), além de docs/agentes/contexto-agentes.md:21 e :38. Se a decisão for voltar para 10 min, trocar a cron, não os textos, mas isso tem custo de minutos de Actions. Mexer no workflow e em AGENTS.md exige `npm run agents:instructions:check`. Mudança em workflow cai na regra 8 (aval do dono). Nenhuma PR aberta toca esses arquivos: só a #259 está aberta e ela não mexe neles.
- **Evidência:** HEAD 3a436b1, .github/workflows/contexto.yml. A linha 2 diz '#   gatilho: ... a cada 10 min (minuto 7); dispatch'. A linha 10 diz '(npm ci + pip a cada 10 min não se paga)'. A linha 11 diz `name: Contexto para agentes de IA (10 min)`. A linha 23 diz 'um PR a cada 10 min'. A linha 49 diz `- cron: '7 * * * *'`, ou seja, de hora em hora. `git show a9dab6d:.github/workflows/contexto.yml` traz as mesmas linhas 2, 10, 11, 23 e 49. AGENTS.md:15 e :74 e docs/agentes/contexto-agentes.md:21 e :38 ainda dizem 10 min. Estado remoto, lido com github_list_workflow_runs (branch=main, per_page=50) via MCP FOREVER: 40 de 50 runs são 'Contexto para agentes de IA (10 min)' com event=schedule, entre 2026-11-27T02:19Z e 2026-11-28T17:10Z (cerca de 39 h). Isso dá cerca de 1 run por hora e confirma a cadência horária com o nome errado. Busca: git log -S"'7 * * * *'" (só #140 e a8000ad, anteriores à base) e git log a9dab6d..HEAD | grep -i 'context|cron' (só #232, #212 e #213, nenhum deles no contexto.yml).

### CRIT-4-7 — O ci-health mede a 'saúde do CI' numa amostra dominada pelo contexto horário e não enxerga falhas em PR
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git diff --quiet a9dab6d HEAD -- .github/workflows/ci-health.yml` não acusa diferença e `git log a9dab6d..HEAD -- .github/workflows/ci-health.yml scripts/ci-health-metrics.mjs` volta vazio.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** Em .github/workflows/ci-health.yml: (1) trocar a consulta única `actions/runs?per_page=50&branch=main` (linha 36) por uma consulta por workflow obrigatório (quality.yml, database.yml, graphify.yml e release.yml, via `actions/workflows/<arquivo>/runs`), ou então excluir os runs com event=schedule do contexto.yml, drift e contrato canônico antes de calcular a taxa; (2) incluir os runs com event=pull_request (sem `branch=main`) numa métrica à parte, contando startup_failure e failure das PRs, que scripts/ci-health-metrics.mjs:4-10 já classifica como falha; (3) quebrar a taxa por workflow no resumo (linhas 67-81) e na issue (linhas 108-114), para que 30% de falha de um gate não fique escondido pela média. Opcional: p50/p95 de duração (itens WF70, WF94 e WF99 do anexo 07). Mudança em workflow exige o aval do dono (regra 8).
- **Evidência:** HEAD 3a436b1, .github/workflows/ci-health.yml. A linha 36 diz `"https://api.github.com/repos/${{ github.repository }}/actions/runs?per_page=50&branch=main"` e não filtra por workflow nem por evento. A linha 44 passa todos os runs para scripts/ci-health-metrics.mjs, que soma tudo sem agrupar (linhas 12-38). A linha 96 aplica o limite `failed * 100 > terminal * 30` sobre a amostra misturada. A linha 70 informa 'Branch: main | Últimas 50 execuções'. Igual ao que estava em a9dab6d (diff vazio). Amostra remota de hoje, lida com github_list_workflow_runs (branch=main, per_page=50, MCP FOREVER): 40 'Contexto para agentes de IA (10 min)' agendados, 2 'Canonical catalog public contract', 2 'Production drift detector' e só 1 run de cada gate (Quality gate, Isolated site database, Graphify structural map, Release). Ou seja, 44 de 50 runs são agendados: a diluição piorou em relação aos 24 de 50 de 20/11. O filtro branch=main continua deixando de fora todos os runs de PR. Busca: git log -S'branch=main' em ci-health.yml (só a8000ad, anterior à base); termos 'per_page', 'pull_request' e 'workflow_id' no ci-health.yml e em scripts/ci-health-metrics.mjs, sem nada novo. A única PR aberta é a #259, que não toca esses arquivos.

### CRIT-2-5 — Eventos de quote_request_events com audience='internal' são gravados e nunca lidos
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: fc29771 (#225, back-office F-03) criou get_site_quote_request, que lê as duas audiências, e a tela /admin/orcamentos que mostra os eventos internos
- **Quem destrava:** —
- **Evidência:** Não consegui refutar. Caminho de ponta a ponta: rota src/App.tsx:128 (/admin/orcamentos → BackofficePage) → src/lib/commercialBackoffice.ts:56 rpc('get_site_quote_request') → contrato src/lib/commercialBackofficeContract.ts:75 e :297 (parseEvent preserva 'internal') → UI src/pages/BackofficePage.tsx:573-582 (seção 'Linha do tempo', sufixo ' (interno)'). Detalhe que corrige a evidência anterior: a definição vigente da RPC é a mais recente, em site-supabase/supabase/migrations/20261122110000_add_pii_read_audit.sql:297-339. Ela continua sem filtro de audience (:339). O filtro audience='customer' na linha :150 do mesmo arquivo pertence a get_my_quote_request, a RPC do cliente, como deve ser. As duas migrations estão no ledger aplicado: origin/contexto docs/contexto/supabase/migrations.md:77 (20261122030000) e :83 (20261122110000). O snapshot docs/contexto/supabase/functions/public/get_site_quote_request__4e5baeb66e28f689.sql:37-42 lê os eventos sem filtro. Gravações internas: 20260910130000:92, 20260923120000:216 (pedido de ajuste) e 20261122030000:569-578 (proposta publicada). Testes: src/lib/commercialBackofficeContract.test.ts:67 e :114. Na base não havia leitor: `git cat-file -e a9dab6d:src/pages/BackofficePage.tsx` → não existe; 'admin' em a9dab6d:src/App.tsx = 0 ocorrências. Ressalvas, nenhuma muda o estado: a UI mostra só o título do evento interno, sem a description; o pgTAP commercial_backoffice_flow.test.sql:294 cobre só audience='customer'; o uso real depende de um operador cadastrado em site_private.commercial_operators (NÃO VERIFICADO no remoto, sem acesso ao banco isolado).

### CRIT-4-2 — PRs #212 (limpar contexto da campanha) e #213 (contexto editável no orçamento) paradas sem os checks obrigatórios e sem entrar na main
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 1bb2a90 (#212) e 5ad589f (#213), as duas mergeadas na main em 20/11, depois de a9dab6d
- **Quem destrava:** —
- **Evidência:** GitHub GraphQL (leitura): pullRequest 212 com state MERGED e mergeCommit 1bb2a9051887; pullRequest 213 com state MERGED e mergeCommit 5ad589f89225. Os dois mergeCommits estão em git log a9dab6d..HEAD. Os refs refs/pull/212/head (351ac51) e refs/pull/213/head (98e382d) continuam no ls-remote, mas esses objetos não são ancestrais locais: foi squash-merge, o que é normal. #212 na HEAD: src/lib/useCatalogPageState.ts:158-171 usa campaignActiveRef e `else if (wasActive && !nowActive) cart.setCampaign(undefined)`; o teste fica em src/lib/useCatalogPageState.test.tsx (+32 no commit). #213 na HEAD: src/pages/QuotePage.tsx:115-125 define setActiveCampaign → cart.setCampaign(campaign), dispara trackFunnelEvent('campaign_context_adjusted') e limpa a tentativa de envio. Ainda em QuotePage.tsx: :567 tem o editor 'Editor do contexto da campanha', :577 o botão 'Remover contexto' e :582 o botão 'Ajustar contexto'. O teste fica em src/pages/QuotePage.context.test.tsx (+136). git show --stat confirma os 4 arquivos. Não consultei o resultado do release/deploy pós-merge (Vercel inacessível). O documento docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md ainda chama as PRs de abertas: essa inconsistência é só do documento.

### CRIT-1-4 — "Briefing urgente?" na barra fixa de todas as páginas, sem horário, sem fluxo de urgência e com telefone fixo no código
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** sim, mas sem fechar o item: 957fa44 (#222, F-47) acrescentou um link de WhatsApp ao lado do texto "Briefing urgente?" (Layout.tsx:147), no rodapé (Layout.tsx:241) e no contato (ContactPage.tsx:21). O número do WhatsApp agora vem de VITE_CONTACT_WHATSAPP (.env.example:23), com padrão fixo no código. O texto "Briefing urgente?" e o tel: continuam iguais.
- **Quem destrava:** DONO
- **O que falta:** (1) DONO decide o que "urgente" promete: horário de atendimento e prazo de retorno, ou retirar a palavra. (2) Mostrar o horário na barra (Layout.tsx:147), no rodapé (Layout.tsx:239) e no contato (ContactPage.tsx:20). Hoje nenhum horário aparece no site: a busca por horário, segunda a sexta e openingHours não acha nada. (3) Se a urgência ficar, criar um fluxo de verdade: marcar o pedido como urgente no orçamento/contato, gravar em quote_requests/contact_requests (migration nova = ENG-REGRA8) e destacar no back-office/alerta comercial. Hoje só existem as datas opcionais deadline e eventDate (QuotePage.tsx:596,598), sem prioridade. (4) Juntar o telefone numa constante ou env única. Hoje está repetido em Layout.tsx:147 e :239, ContactPage.tsx:20, HomePage.tsx:126 (JSON-LD), PrivacyPage.tsx:22 e whatsappContact.ts:8 (DEFAULT_WHATSAPP_NUMBER). A mudança de texto na barra exige mockup aprovado.
- **Evidência:** `grep -rnEi 'urgente|urgência|urgent' src api shared` → só Layout.tsx:147. `grep -rnE '4637|551146375517' src api shared` → Layout.tsx:147,239; ContactPage.tsx:20; HomePage.tsx:126; PrivacyPage.tsx:22; whatsappContact.ts:8. `grep -rnEi 'horário|segunda a sexta|business hours|openingHours'` em src/shared/api → nenhuma ocorrência de horário de atendimento. `grep -rn 'urgent|priority' site-supabase/supabase/migrations` → 0. Telefone em .env.example → só VITE_CONTACT_WHATSAPP (linha 23, nova) e as WHATSAPP_* do servidor. `git diff a9dab6d HEAD -- src/components/Layout.tsx` → só o link de WhatsApp (#222). O back-office só mostra desired_deadline (BackofficePage.tsx:44) e não ordena nem marca urgência. Na base, PrivacyPage já tinha o telefone (`git show a9dab6d:src/pages/PrivacyPage.tsx | grep -c 4637` = 1), e o levantamento de 20/11 não citou isso.

### CRIT-1-5 — "Traga a referência. A gente encontra o caminho." leva a formulário de contato sem anexo
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não para o item. CatalogsPage.tsx mudou só no SEO e na capa social (eca586e, #252). ConversationForm.tsx ganhou só eventos de funil (ec7e478, #228). BriefingAssetUploader.tsx teve +2 linhas de analytics (#228). O evento catalog_briefing_started já existia na base.
- **Quem destrava:** DONO
- **O que falta:** Hoje a chamada promete enviar uma referência, mas leva para /contato, onde não dá para anexar nada. O DONO precisa escolher uma de três saídas. (a) Trocar o texto ou o destino. Exemplo: levar ao /orcamento, que tem anexo, mas exige pelo menos 1 produto (QuotePage.tsx:511) e conta logada (BriefingAssetUploader.tsx:27,49-56, useCustomerAuth). (b) Pôr anexo no formulário de contato (ConversationForm.tsx + api/contact-requests.ts + src/lib/contactRequest.ts), aceitando também visitante sem login. Isso pede storage, RLS e retenção novas no banco isolado = ENG-REGRA8. (c) Aceitar um link de referência num campo de texto. Também há o "Falar com especialistas" (CatalogsPage.tsx:281), que leva ao mesmo /contato. Qualquer mudança visual exige mockup aprovado.
- **Evidência:** Os links estão em CatalogsPage.tsx:300-301: "Traga a referência" → Link to="/contato". O "Falar com especialistas" está em CatalogsPage.tsx:281. Uma busca por type="file", upload, anexo, attach e arquivo em ConversationForm.tsx, ContactPage.tsx, contactRequest.ts e api/contact-requests.ts dá 0 resultados. `grep -rln 'type="file"' src` → só BriefingAssetUploader.tsx. `grep -rn BriefingAssetUploader src` → usado só em QuotePage.tsx:604. O anexo exige login: o componente zera os anexos e para quando !auth.user (BriefingAssetUploader.tsx:49-56). `git diff --stat a9dab6d HEAD -- api/contact-requests.ts api/briefing-assets.ts` → nada mudou. Na base, `git show a9dab6d:src/pages/CatalogsPage.tsx` já tinha o mesmo CTA (linha 298).

### CRIT-1-6 — Janelas de antecedência ("Janela sugerida: X a Y semanas antes") para 34 datas sem validação operacional e sem a ressalva no painel/ICS
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não. src/lib/commemorativeDates.ts está igual (`git diff --stat a9dab6d HEAD -- src/lib/commemorativeDates.ts` vazio). CommemorativeDatesPage.tsx ganhou só a capa social (ca4937e, #256), por isso as linhas andaram: a ressalva agora está na :345 e o painel na :349.
- **Quem destrava:** DONO
- **O que falta:** (1) DONO/comercial valida ou corrige as 34 faixas de semanas em src/lib/commemorativeDates.ts. Não há registro de aval no código nem nas regras. (2) Levar a ressalva "Prazo, personalização e disponibilidade são confirmados na proposta" para o painel de detalhe (CommemorativeDatesPage.tsx:349, ao lado de "Janela sugerida"). Também para os cards, que mostram "Comece até <data>" (planningLabel, :48-54, usado em :106). E para a DESCRIPTION do .ics (commemorativeDates.ts:328). O .ics hoje diz só "Antecedência editorial: X a Y semanas", sem dizer que o prazo é confirmado na proposta. O ajuste de texto no painel exige mockup aprovado.
- **Evidência:** `grep -cE 'leadWeeks: \[' src/lib/commemorativeDates.ts` = 34. Painel: CommemorativeDatesPage.tsx:349 "Janela sugerida: {leadWeeks[0]} a {leadWeeks[1]} semanas antes.", sem ressalva. A ressalva só aparece na seção de método, CommemorativeDatesPage.tsx:345. No .ics, commemorativeDates.ts:328 diz "Janela sugerida… Antecedência editorial: X a Y semanas.". Esse texto já estava assim na base (`git show a9dab6d:src/lib/commemorativeDates.ts | sed -n 328p` é idêntico): a palavra "editorial" existe, mas falta a confirmação na proposta. Um aval do comercial foi procurado em src, tests, e2e, scripts e .github com leadWeeks, "janela sugerida" e "semanas antes": só o e2e/smoke.spec.ts e docs de 09/09 (RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md, PLANO_UX_100_ETAPAS_20260909.md), que não registram aval.

### CRIT-1-7 — Campo "Quando você precisa receber?" aceita hoje como data, sem aviso de prazo mínimo de produção
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não. QuotePage.tsx mudou (+137/-19 em a9dab6d..HEAD), mas nada no campo de prazo: `git log a9dab6d..HEAD -S'minimumDeadline'` = vazio; o diff não tem nenhuma linha +/- com deadline/prazo/minimum. api/_lib/contracts.ts deadline() também não mudou.
- **Quem destrava:** DONO
- **O que falta:** 1) Decisão do DONO: qual prazo mínimo de produção avisar (ex.: N dias úteis) e se ele só avisa ou também bloqueia. 2) ENG: em src/pages/QuotePage.tsx:139/596, mostrar um aviso abaixo do input #deadline quando a data cair antes de hoje + N dias úteis (pode ficar em src/lib/quoteBriefing.ts, com teste), por exemplo "prazo curto: o time confirma a viabilidade", com o mesmo tratamento para #eventDate (linha 598). 3) Se a regra for bloquear, replicar no servidor em api/_lib/contracts.ts:163-175, que hoje só rejeita data passada. 4) Opcional: marcar o lead como urgente para o time comercial. O aviso visível exige mockup aprovado (aprovacao-visual-design.md).
- **Evidência:** HEAD 3a436b1: src/pages/QuotePage.tsx:139 `const minimumDeadline = localDateInputValue();` (é hoje); :46 a validação só rejeita `contact.deadline < localDateInputValue()` ("Escolha uma data a partir de hoje."); :596 `<input id="deadline" type="date" min={minimumDeadline} ...>` sem nenhum texto de ajuda sobre prazo de produção; :598 #eventDate com o mesmo min. Servidor: api/_lib/contracts.ts:171-173 só bloqueia `normalized < businessCalendarDate()` ("O prazo não pode estar no passado."). As promessas de que o time confirma o prazo continuam em src/pages/ProductPage.tsx:158 e QuotePage.tsx:446/454. A base a9dab6d já tinha o mesmo código (QuotePage.tsx:99 minimumDeadline e :479 input), então o estado de 20/11 estava correto. Busca negativa em src/ api/ shared/ (*.ts/*.tsx) por 'prazo mínimo', 'dias úteis', 'lead time', 'minimumLead', 'productionDays', 'prazo de produ', 'urgente/urgência', 'prazo curto', 'deadlineWarning', 'deadlineHint' e 'antecedência': só aparecem textos editoriais (src/lib/productApplications.ts:197 "prazo de produção a confirmar no orçamento", src/pages/CommemorativeDatesPage.tsx:345, src/lib/commemorativeDates.ts:328) e o link "Briefing urgente?" em src/components/Layout.tsx:147. Nenhum desses é aviso no campo de data.

### CRIT-2-1 — Guarda env:example:check só valida process.env de api/; VITE_* lidos em src/ (import.meta.env) e vite.config.ts não são checados
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git log a9dab6d..HEAD -- scripts/validate-env-example.mjs tests/validate-env-example.node.mjs vite.config.ts` = vazio. A lacuna foi exercitada no período: a nova VITE_CONTACT_WHATSAPP (F-47) entrou em src/ e foi documentada à mão no .env.example (diff de .env.example +8), sem nenhum gate exigindo isso.
- **Quem destrava:** ENG
- **O que falta:** ENG: estender scripts/validate-env-example.mjs para varrer também src/ (*.ts, *.tsx), com o padrão `import\.meta\.env\.(VITE_[A-Z0-9_]+)`, e vite.config.ts (process.env). Pôr numa allowlist as derivadas por `define` (VITE_SITE_DEPLOYMENT_ENV, vite.config.ts:9) e as flags de build (ver CRIT-2-2). Cobrir com um caso em tests/validate-env-example.node.mjs. O check `validate` já roda test:env-example (package.json:29), então nenhum workflow muda (não é regra 8).
- **Evidência:** HEAD 3a436b1: scripts/validate-env-example.mjs:16 `const API_DIR = path.join(ROOT, 'api')`; :26 `ENV_REFERENCE_PATTERN = /process\.env\.([A-Z][A-Z0-9_]*)/g` (não casa import.meta.env); :36-41 só lista arquivos .ts; :45-53 varre apenas apiDir. package.json:29 `check` roda `test:env-example`, e package.json:34 `env:example:check` só existe como script avulso. src/ lê 15 VITE_* via import.meta.env (`grep -rhoE 'import\.meta\.env\.VITE_[A-Z_]+' src | sort -u`). Hoje 14 constam no .env.example; falta só VITE_SITE_DEPLOYMENT_ENV, que é derivada por define em vite.config.ts:9. Nenhum outro script em scripts/ tests/ .github/ checa .env.example contra import.meta.env: as ocorrências de import.meta.env em scripts/ai-context/* e scripts/regras_negocio/generate.py são de geração de contexto. Termos buscados: 'import.meta.env', 'env-example', 'env:example:check', 'API_DIR'. Base a9dab6d idêntica (o arquivo não mudou), então o estado de 20/11 estava correto.

### CRIT-2-2 — ANALYZE e VITE_BUILD_SOURCEMAP lidos no build sem entrada em .env.example nem no documento
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não. vite.config.ts não mudou entre a9dab6d e HEAD (`git log a9dab6d..HEAD -- vite.config.ts` = vazio). O diff de .env.example (+8) só acrescentou VITE_CONTACT_WHATSAPP e COMMERCIAL_TEAM_ALERT_EMAIL.
- **Quem destrava:** ENG
- **O que falta:** ENG: acrescentar ao .env.example um bloco comentado de flags de build, sem valor ativo: `# ANALYZE=1` gera o relatório do bundle (vite.config.ts:14-15) e `# VITE_BUILD_SOURCEMAP=true` publica sourcemaps (vite.config.ts:29); o segundo leva o alerta de não ligar em produção. Se CRIT-2-1 for feito, o guard passa a exigir isso automaticamente.
- **Evidência:** HEAD 3a436b1: vite.config.ts:15 `process.env.ANALYZE === '1' &&` e vite.config.ts:29 `sourcemap: process.env.VITE_BUILD_SOURCEMAP === 'true'`. `grep -n 'ANALYZE\|SOURCEMAP' .env.example` não retorna nada. `git diff a9dab6d HEAD -- .env.example` mostra só as adições de VITE_CONTACT_WHATSAPP (linhas 21-23) e COMMERCIAL_TEAM_ALERT_EMAIL (linhas 95-99). O guard atual não detectaria a ausência, porque varre só api/ (scripts/validate-env-example.mjs:16). Base a9dab6d com o mesmo conteúdo, então o estado de 20/11 estava correto.

### CRIT-2-4 — Máquina de estados de contact_requests (new/triaged/in_progress/closed/spam) sem nenhum produtor de transição
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não para contact_requests. O back-office fc29771 (#225) e a6cd533 (#235) entraram, mas cobrem só quote_requests.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** Criar uma RPC operadora (ex.: public.update_site_contact_status(p_request_id, p_status)) que use site_private.assert_site_operator(), valide contra site_private.status_transitions com entity='contact_requests' e grave em commercial_backoffice_audit (ação nova no CHECK action de 20261122030000:67). Também uma RPC de listagem de contatos (ex.: list_site_contact_requests) e a tela no back-office (rota irmã de /admin/orcamentos em src/App.tsx:128, página em src/pages/BackofficePage.tsx, cliente em src/lib/commercialBackoffice.ts). Por fim, pgTAP em site-supabase/supabase/tests/database/. A migration é DDL em produção, por isso ENG-REGRA8.
- **Evidência:** As transições existem só no banco: 20260916100000_add_quote_event_sequence_and_status_state_machine.sql:117-124, com o trigger enforce_status_transition ligado a contact_requests (snapshot origin/contexto docs/contexto/supabase/functions.md, linha enforce_status_transition). Os únicos UPDATE em contact_requests são de anonimização/LGPD e não mexem em status: 20261121110000:416, 20261122070000:195, 20261117030000:237, 20260923120000:299, 20260916200000:75. O back-office filtra entity='quote_requests' (20261122030000_add_commercial_backoffice_rpcs.sql:303 e :378) e só atualiza quote_requests (:393). Em src/lib/commercialBackoffice.ts, commercialBackofficeContract.ts e api/*.ts não há referência a contact request. No snapshot de produção, a única função public de contato é create_site_contact_request. Termos buscados: triaged, 'in_progress', contact_requests, 'update site_private.contact_requests', 'contact_requests set', list_site_contact, update_site_contact, contact_request_status, contactRequestStatus, contato, contact.?request.

### CRIT-3-2 — Gerador docs/ci/README.md (render-workflow-docs) não portado; blocos '# docs:' só em 3 de 15 workflows
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git log -S'render-workflow' a9dab6d..HEAD` = 0 e `git log -S'# docs:' a9dab6d..HEAD -- .github` = 0. quality.yml mudou só no 71d41c6 (#241, F-95, CI mais barata), sem bloco '# docs:'
- **Quem destrava:** ENG-REGRA8
- **O que falta:** 1) Portar scripts/ci/render-workflow-docs.mjs do Zapp Web V2 e criar o script npm correspondente em package.json. 2) Adicionar bloco '# docs:' nos 12 workflows que não têm: catalog-contract, ci-health, codeql, database, dependency-review, graphify, production-drift, quality, release, secrets-rotation-reminder, stale-branches, workflows-lint. 3) Gerar e commitar docs/ci/README.md, de preferência com check de frescor no gate. 4) Remover ou atualizar a linha 90 de docs/agentes/contexto-agentes.md, cuja justificativa já venceu. Mexe em workflows, então cai na regra 8: PR fica aberta para o dono.
- **Evidência:** Termos buscados: 'render-workflow', 'workflow-docs', 'docs/ci' em scripts/, package.json e .github/: 0 resultados. `ls docs/ci`: não existe. Contagem de '^# docs:' por workflow: 1 em automation-local.yml, contexto.yml e inventario-estado-semanal.yml, 0 nos outros 12 (15 workflows no total). Trava citada em docs/agentes/contexto-agentes.md:90 ('quality.yml está numa PR aberta de outro agente'): a consulta GraphQL de PRs abertas (MCP GitHub, 28/11) devolve só a #259, que não toca .github/workflows. As #211-#213 não estão mais abertas. A justificativa do documento está vencida e nada impede a portabilidade, exceto a regra 8 (workflows).

### CRIT-1-2 — Selo "Curadoria humana" em toda ficha de produto e "curadoria" como serviço ativado pelo cliente fora das linhas de PF-18
- **Estado:** PARCIAL (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 9900f5a (#240) inventariou o conceito em AC-05, mas só com CatalogPage.tsx:30 ("curadoria humana"); as localizações deste item não entraram. Texto das telas idêntico a a9dab6d (selo só deslocou de :187 para :188 por import novo de ProductApplications)
- **Quem destrava:** ENG
- **O que falta:** 1) ENG: incluir em AC-05.where (ou numa claim própria) os pontos que tratam a curadoria como trabalho humano. Os do outro agente: ProductPage.tsx:188 (incondicional), HomePage.tsx:174 e :210, QuoteDrawer.tsx:264, QuotePage.tsx:611, CatalogsPage.tsx:212, ProductApplications.tsx:38. Mais estes, que ele não listou: src/lib/productApplications.ts:130-131, ContextualFaq.tsx:10, :20 e :26, AboutPage.tsx:27, CommemorativeDatesPage.tsx:343 e :345, ConversationForm.tsx:99, src/lib/ideaLandings.ts:26, :40 e :44. Separar no inventário o uso em que "curadoria" é só o nome do ranking automático (useCatalogPageState.ts:36-37, sort 'curadoria'; catalogRanking.ts:18, "camada determinística"; CatalogPage.tsx:64, "Curadoria Promo"), que não promete pessoa. 2) Depois da decisão do DONO sobre AC-05/D7, reescrever ou condicionar esses textos junto com CatalogPage.tsx:30.
- **Evidência:** `sed -n 184,190p src/pages/ProductPage.tsx`: :187 só aparece quando allowsPersonalization; :188 `<li><Check /> Curadoria humana</li>` sem condição. `git show a9dab6d:src/pages/ProductPage.tsx | sed -n 184,189p` tem o mesmo bloco. `git show a9dab6d:src/lib/productApplications.ts` = arquivo inexistente, ou seja, novo. `grep -rnoiE '.{0,60}curadoria.{0,40}' src shared api` lista todas as ocorrências citadas. AC-05.where em docs/inventario-afirmacoes/afirmacoes.json só tem CatalogPage.tsx:30, ContactPage.tsx:15 e ProductPage.tsx:158. `git log a9dab6d..HEAD -S'curadoria'` = 9900f5a, 1435f51, 28a86e8, fc29771, caf7e42, d7f09b6, 64e1dcc, 01b873c; nenhum mexeu nos selos citados. Termos tentados: curadoria, Curadoria humana, time de curadoria, time comercial, Selecionado pela curadoria, ativar a curadoria, curadoria viva.

### CRIT-4-3 — Guarda de refs órfãos (#203) rodando sozinha (CI/cron) e um workflow que olhe refs/autosave/*, em vez de só execução manual
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não. `git diff --stat a9dab6d HEAD -- scripts/check-orphan-refs.mjs tests/orphan-refs.node.mjs scripts/orphan-refs-baseline.json .github/workflows/stale-branches.yml` volta vazio. O scripts/automation.config.json e o package.json mudaram (PF-55, PF-56, persuasão, #239/#240), mas nada nesses commits toca a guarda de refs órfãos.
- **Quem destrava:** ENG-REGRA8
- **O que falta:** 1) Rodar `node scripts/check-orphan-refs.mjs` num workflow agendado ou no `validate`. Esse job precisa buscar `+refs/autosave/*:refs/autosave/*`, porque o checkout padrão não traz esse namespace, e tem de falhar ou abrir aviso quando aparecer blob fora da main e fora da linha de base. 2) Trocar `triggers:['manual']` em scripts/automation.config.json:335-337 pelo gatilho real. 3) Opcional: incluir `npm run test:orphan-refs` no `check` (package.json:29). Mexer em workflow exige aval do dono (regra 8).
- **Evidência:** HEAD 3a436b1: scripts/automation.config.json:326-337 `legacy-check-orphan-refs`, triggers ['manual'], mesma nota 'O dispatcher não executa'. package.json:49-50 tem `test:orphan-refs` e `refs:orfaos`, e os dois ficam fora do `check` (package.json:29, onde entraram só approvals/claims/persuasion). `grep -rn -i 'orphan|orfaos|autosave' .github/workflows/` = 0 resultados. stale-branches.yml:29-33 continua listando só `refs/remotes/origin/`. Busquei também em .claude/, .codex/, scripts/maintenance/ e vercel.json: só aparecem a própria config e a linha de base. scripts/check-orphan-refs.mjs:19 vigia `refs/autosave`. Rodei à mão hoje e saiu 'Refs órfãos: 49 refs conferidos, nenhum conteúdo fora da main além do já triado.' `git ls-remote origin 'refs/autosave/*' | wc -l` = 49. Termos buscados: orphan, órf/orfaos, autosave, refs:orfaos, check-orphan-refs.

### CRIT-3-4 — Ciclo real criar → abrir → revogar do link de seleção compartilhada no deploy (matriz UX57/LK37)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não: `git log --oneline a9dab6d..HEAD -- api/_lib/sharedSelections.ts api/shared-selections.ts src/lib/sharedSelection.ts src/pages/SharedSelectionPage.tsx src/components/QuoteDrawer.tsx` vazio para o fluxo de link; o diff de e2e/smoke.spec.ts (+83) só traz testes PF-40, ordenação e WhatsApp
- **Quem destrava:** ENG-REGRA8
- **O que falta:** 1) Confirmar se VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED=true está no env de produção da Vercel. O padrão é false (.env.example:38, src/lib/siteFeatureFlags.ts:7), e com false o QuoteDrawer não cria link persistente nem mostra 'Revogar link'. 2) Fazer um ciclo real no deploy: criar o link pelo QuoteDrawer, abrir /selecoes/compartilhada?s=<token> em outra sessão, clicar 'Revogar link' e ver o link virar 404. 3) Opcional, para virar regressão: rodar scripts/sql/verify-shared-selection-contract.sql no banco isolado (depois de db:site:guard) e registrar a linha shared_selection_roundtrip_and_revocation_verified = t. Hoje o teste em CI só confere a aridade (tests/verify-shared-selection-contract.node.mjs). 4) Registrar o aceite.
- **Evidência:** O código está presente e igual à base. Limite de 50 em api/_lib/sharedSelections.ts:8,40. Revogação em api/_lib/sharedSelections.ts:143-153 (RPC revoke_site_shared_selection). Endpoint em api/shared-selections.ts:73-75 (ação revoke, 200/404). UI em src/components/QuoteDrawer.tsx:141-144,216 (botão 'Revogar link'). Rota em src/App.tsx:118. A UI depende da flag src/lib/siteFeatureFlags.ts:7, que vem false em .env.example:38; só CI e Playwright ligam a flag (.github/workflows/quality.yml:101, playwright.config.ts:21), e release.yml não a define. A evidência de 20/11 dizia 'não há teste de revogar', o que estava incompleto já na base. `git show a9dab6d:tests/api/shared-selections.test.ts` tem, na linha 128, o teste unitário 'revoga apenas com a chave de gestão…'. `git show a9dab6d:scripts/sql/verify-shared-selection-contract.sql` (linhas 20-29) ensaia criar→ler→revogar dentro de uma transação, mas o check só valida estaticamente (package.json:47). O estado PARCIAL-VALIDAÇÃO continua certo, porque nada disso é ciclo no deploy. O E2E usa API mockada (e2e/smoke.spec.ts:372, page.route '**/api/shared-selections') e não tem 'Revogar' (grep 'Revogar|shared-selections|Compartilhar' em e2e/). Banco, pelo snapshot origin/contexto:docs/contexto/supabase/stats.md:31: site_private.shared_selections tem 0 linhas e ~10 mortas, sem prova de ciclo real. As RPCs create/get/revoke existem em docs/contexto/supabase/functions/public/*shared_selection*. Env de produção da Vercel: NÃO VERIFICADO (sem acesso; o curl à produção não retornou nada).

### CRIT-3-5 — Guias /ideias/*: falta autoria, revisão e data editorial (matriz LK39)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não: `git diff --stat a9dab6d HEAD -- src/lib/ideaLandings.ts src/pages/IdeaLandingPage.tsx shared/ideaLandingPages.ts` vazio. Só api/site-page.ts (+13, capas sociais UX58, #252/#256) e shared/socialImages.ts mudaram, sem campo editorial
- **Quem destrava:** CONTEÚDO
- **O que falta:** 1) Definir dono, revisor e datas (publishedAt, reviewedAt, reviewDueAt) de cada guia em shared/ideaLandingPages.ts ou src/lib/ideaLandings.ts, seguindo o padrão que já existe para as coleções em shared/catalogEditorial.ts:3-20 (owner, reviewedAt, reviewDueAt). 2) Mostrar autoria e data de revisão em src/pages/IdeaLandingPage.tsx e, se for o caso, no JSON-LD e no shell de api/site-page.ts:59. 3) Conteúdo: aprofundar o lado prático. A etapa 39 do plano pede guias como briefing de evento, seleção de materiais e planejamento de personalização; hoje são só 4 landings temáticas (onboarding, eventos, clientes-vip, sustentaveis) com 3 checkpoints curtos cada. 4) Aceite editorial do dono/conteúdo.
- **Evidência:** `grep -nEi 'author|autor|reviewed|revis|updatedAt|atualizad|dateModified|datePublished|editorial' src/lib/ideaLandings.ts src/pages/IdeaLandingPage.tsx` não acha nenhum campo de autoria ou data. Só aparece a palavra 'curadoria' no texto (ideaLandings.ts:20,26,40,44). A mesma busca na base dá 0 (`git show a9dab6d:src/lib/ideaLandings.ts | grep -cEi ...`). shared/ideaLandingPages.ts:10-13 define só title e description. Também busquei 'reviewedBy|lastReviewed|publishedAt' em api/site-page.ts, shared/ e src/lib/seo*: o único lugar com governança editorial é shared/catalogEditorial.ts:3-20, que vale para as coleções de /catalogos e não para /ideias (commit 617a5ef, ancestral de a9dab6d). Rota em src/App.tsx:119. Plano: docs/LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md:209, cujo aceite é 'autoria e revisão definidas'.

### CRIT-3-6 — Aceite comercial de 'Como funciona' (arte → produção → entrega) e da taxonomia de campanhas (matriz UX27/UX31)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** sim, sem fechar o item: 804efbc (#215, PF-20) trocou o rótulo de escala de 'un.' para 'pessoas' em src/lib/campaignPresets.ts; 64e1dcc (#223, PF-40) acrescentou explicações dos sinais do briefing (campaignPresets.ts +100). AboutPage.tsx e HomePage.tsx não mudaram (`git diff --stat a9dab6d HEAD` vazio). 9900f5a (#240, PF-55) criou docs/inventario-afirmacoes/, que não cobre nenhum dos dois
- **Quem destrava:** DONO
- **O que falta:** 1) UX27: o comercial precisa validar o texto da página 'Como funciona'. O menu aponta para /sobre (src/components/Layout.tsx:19,233), mas src/pages/AboutPage.tsx:24-29 mostra só Descoberta → Briefing → Curadoria → Personalização e para na proposta; não há etapas de arte, produção e entrega. A única menção está no FAQ (src/components/ContextualFaq.tsx:14: 'arte e prova digital validadas antes da produção'). Decidir se as etapas pós-proposta entram (conteúdo + mockup aprovado) ou se o escopo vira só 'até a proposta'. Também falta resolver a frase 'Nosso time de especialistas' (AboutPage.tsx:27), que o inventário AC-05 já marca como ajustar-texto. 2) UX31: o comercial precisa revisar os rótulos de CAMPAIGN_MOMENTS, MOODS, AUDIENCES e SCALES em src/lib/campaignPresets.ts e registrar o aceite, por exemplo com entradas em docs/inventario-afirmacoes/afirmacoes.json ou num registro próprio. Hoje só AC-10 ('menor impacto', campaignPresets.ts:50) está registrado.
- **Evidência:** Na base, `git show a9dab6d:src/pages/AboutPage.tsx` (linhas 24-29) tem as mesmas 4 etapas de hoje. A HomePage (src/pages/HomePage.tsx:362-371) tem 3 movimentos: 'Salve referências', 'Dê o contexto', 'Converse com quem entende'. Busquei 'como funciona|aprovação da arte|prova de arte|mockup|produção|entrega' em src/ e só achei o rótulo do menu em Layout.tsx:19,233 e o FAQ em ContextualFaq.tsx:14; nenhuma etapa de produção ou entrega no processo. Registro de aceite: o inventário em docs/inventario-afirmacoes/INVENTARIO.md:24-36 (AC-01..AC-11) não tem entrada para as etapas do processo nem para a taxonomia, só AC-10. docs/aprovacoes-visuais/registro.json tem 4 aprovações visuais (assinatura, ficha de produto, briefing-confirmação, importação de ativos), nenhuma de /sobre nem da taxonomia. Busquei 'aceite|approvedBy|aprovadoPor' em campaignPresets.ts e não há nada. As mudanças de 804efbc e 64e1dcc são correções de honestidade e explicação (PF-20/PF-40) sem registro de aceite comercial.

## G. Divergências documento × código (389 catalogadas em 20/11, todas reverificadas)

**74 resolvidas** desde 20/11 (ficaram implementadas corretamente ou o documento-fonte ficou obsoleto):

### DV-002 — Nota da auditoria de 20/11 sobre descompasso entre o HEAD local de autoria (7814939) e o commit-base citado como auditado (40f6420)
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — nenhum arquivo é afetado; a questão é só sobre qual hash nomear como base
- **Quem destrava:** —
- **Evidência:** 7814939 e 40f6420 são ambos pré-main: o PR que levou o documento para main foi squash-mergeado como a9dab6d (`git log --oneline --follow -- docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` | tail -1 = a9dab6d, mesmo título "128 itens reverificados, 108 novos" de 7814939); `git merge-base --is-ancestor 40f6420 HEAD` confirma ancestralidade, mas 7814939 nunca entrou em main (não é ancestor de HEAD) por ter sido squash. HEAD real hoje é 3a436b1, 46 commits adiante de qualquer um dos dois hashes citados. A própria nota de 20/11 já concluía que os arquivos verificados não mudaram entre 7814939 e 40f6420, ou seja, nunca foi uma divergência de conteúdo — era só uma observação de qual commit nomear, superada pelo squash-merge e pelos 46 commits desde então.

### DV-006 — AUDITORIA.md (A-002) cita release.yml com Node 22.13.1 e package.json com "22.x"; hoje ambos usam 24.x
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (a divergência já era histórica em 20/11; a troca de Node para 24.x é anterior à base a9dab6d e ao próprio AUDITORIA.md)
- **Quem destrava:** —
- **Evidência:** AUDITORIA.md:115 ("release.yml:79 fixa Node 22.13.1 ... package.json:8 declara 22.x", datado 24/09/2026); hoje package.json:8 ("node": ">=24.15.0 <25") e .github/workflows/release.yml:166 (node-version: 24.15.0)

### DV-007 — AUDITORIA.md (A-019) cita http.ts com limite de 15s; hoje o limite do cliente é 28s e o servidor tem orçamento único de 24s
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificado no intervalo exato, mas os números atuais (28s/24s) já eram os vigentes na base a9dab6d — a divergência é só o documento AUDITORIA.md (datado 24/09) ter ficado para trás
- **Quem destrava:** —
- **Evidência:** AUDITORIA.md:215 ("src/lib/http.ts:1 limita envio a 15s ... aproximadamente 22s"); hoje src/lib/http.ts:3 (REQUEST_TIMEOUT_MS = 28_000) e api/_lib/leadHandler.ts:9-10 (LEAD_TOTAL_TIME_BUDGET_MS = 24_000, comentário "o servidor encerra o fluxo de orçamento em 24s")

### DV-008 — O mapa de conexões (§2) de AUDITORIA.md omite a rota /api/commercial-alerts e o cron correspondente
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — o alerta comercial (F-01, commit 05855d6) e o lote em paralelo (b68f5cc) entraram depois da base a9dab6d, mas a rota/cron já existiam como feature antes disso também; de qualquer forma AUDITORIA.md (24/09) é anterior a todo o recurso
- **Quem destrava:** —
- **Evidência:** AUDITORIA.md:20-64 (diagrama mermaid do §2, sem nó "Alerts"/"commercial-alerts" para o terceiro cron); vercel.json:9 (`{ "path": "/api/commercial-alerts", "schedule": "*/5 * * * *" }`); api/commercial-alerts.ts existente

### DV-011 — PENDENCIAS.md:11 afirma que o PR #106 foi mesclado com checks verdes — depende de estado remoto do GitHub
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (PENDENCIAS.md sem commits desde a9dab6d; PR mesclado em 27/10/2026, antes da baseline)
- **Quem destrava:** —
- **O que falta:** Nada a alinhar: a afirmação do documento está correta. Verificado agora via leitura remota (antes marcado como 'não provável só pelo código').
- **Evidência:** PENDENCIAS.md:11 ("...o PR #106 já foi mesclado com esses checks verdes"); mcp__GITHUB_-_MCP_-_FOREVER__github_get_pull_request(adm01-debug/Promo_Brindes_V1,106) → merged:true, merged_at:2026-10-27T19:40:47Z, merge_commit_sha:dea319ee2ebebbf57f31435e89c8ca4875e43829, head.sha:43198e4e5e0357d43d37101160d828bc7122939b; mcp__GITHUB_-_MCP_-_FOREVER__github_list_check_runs(ref=43198e4e...) → validate/cross-browser/Migrations and pgTAP/Build structural Graphify map = conclusion:success (os 4 checks obrigatórios do main); único failure foi copilot-pull-request-reviewer (HTTP 402 quota, já documentado no próprio PENDENCIAS.md como limite externo opcional, não obrigatório); Vercel Agent Review = neutral (skipped por billing)

### DV-013 — PLANO_100.md (E-008) manda fixar Node 22.x; o código adotou 24.15.0
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (package.json, .nvmrc e PLANO_100.md sem commits entre a9dab6d..HEAD)
- **Quem destrava:** ENG
- **O que falta:** Nada no código; o plano de 24/09 foi substituído por decisão registrada em AGENTS.md:70 (Node 24.15.0/npm 11.17.0). Bastaria anotar em PLANO_100.md que E-008 foi superado por essa decisão, em vez de seguir pendente na letra do texto.
- **Evidência:** PLANO_100.md:90 ('escolher uma versão 22.x'); package.json:7-8 (`"node": ">=24.15.0 <25"`); .nvmrc (`24.15.0`); AGENTS.md:70 ('Node 24.15.0 / npm 11.17.0'); workflows quality.yml/database.yml/graphify.yml/release.yml todos com node-version 24.15.0

### DV-051 — Nota de ambiente da auditoria de 20/11: BRIEF citava HEAD 40f6420, mas a verificação foi feita em 836bb6b
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: a base agora é 3a436b1 (46 commits, #211–#258); 836bb6b nunca entrou em main
- **Quem destrava:** —
- **Evidência:** Refutação tentada e falhou: `git branch -a --contains 836bb6b` = vazio (confirmado nesta sessão, commit órfão fora de qualquer branch); `git merge-base --is-ancestor 40f6420 HEAD` = sim (confirmado); `git cat-file -t 836bb6b` e `40f6420` = 'commit' (ambos existem localmente, não são SHA inventado); `grep -n '40f6420|836bb6b' analise-prs/decisoes.md` = 0 ocorrências (confirmado). As citações seguem só em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7 (`Base auditada | main = 40f6420`) e docs/pendencias/_linha-de-base.md:25 ('reverificação em 40f6420'), ambas como registro histórico, não como pendência ativa. Reverificado sobre HEAD 3a436b1 (`git rev-parse --short HEAD`). Nenhuma formulação alternativa muda a conclusão: não há divergência documento×código aqui, é nota de ambiente de auditoria passada.

### DV-053 — F-110 marcado COMPLETA, mas F-37 (resumo editável, mesmo PR #94) seguia PARCIAL no código
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: d7f09b6 (#226) resumo abre antes das 4 respostas e permite cancelar a edição
- **Quem destrava:** —
- **Evidência:** Linhas exatas confirmadas: src/components/CampaignFinder.tsx:117-125 (cancelEdit() restaura editSnapshotRef.current via setSelection(snapshot)); linha 254 ('Cancelar edição'); linhas 259 ('Revisar {selectedCount === 1 ? "1 escolha" : ...}') com guarda selectedCount > 0 na linha 257. CSV: F-37 linha 38 = COMPLETA, PRs '#94,#226'; F-110 linha 111 = COMPLETA, achado fala de useOccasionFavorites/CommemorativeDatesPage (tema distinto, sem relação com o resumo). Testes confirmados linha a linha em src/components/CampaignFinder.test.tsx: 69 ('oferece o resumo parcial a partir de uma unica escolha' → 'Revisar 1 escolha'), 81-95 (resumo com 2 escolhas → 'Revisar 2 escolhas'), 85-97 ('cancela a edicao devolvendo o resumo com as escolhas originais' → clica 'Cancelar edição' e confere que os valores originais voltam), 99-103 ('nao oferece cancelar edicao em quem nunca viu o resumo'), 105-113 ('devolve o foco ao titulo do resumo ao cancelar a edicao'). Nenhuma lacuna encontrada; a conclusão do outro agente resiste à tentativa de refutação.

### DV-055 — F-75 propunha chamar assertSafeSiteDatabaseConfiguration no boot, mas a função não existia e não havia verificação da config do banco
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 20f6600 (#237) endpoint de health confere a configuração do banco
- **Quem destrava:** —
- **Evidência:** Busca negativa com múltiplos termos confirmada: `grep -rn assertSafeSiteDatabaseConfiguration api src shared scripts tests` = 0 ocorrências (função antiga de fato nunca existiu). Caminho positivo ponta a ponta confirmado por leitura direta: api/health.ts:17 (comentário cita PF-75 explicitamente) e linha 25 chama getSiteDatabaseConfig(); linhas 26-29 respondem 200 {ok:true} ou 503 {ok:false, code} via SiteDatabaseError. api/_lib/siteDatabase.ts:57 (getSiteDatabaseConfig) até linha ~86 valida URL https, projeto esperado via regex, preview≠canônico/interno, porta vazia, path/query/hash vazios e credenciais válidas, lançando SiteDatabaseError com código em cada caso. scripts/smoke-deployment.mjs:84-92 confirmado: exige status 200 e healthPayload.ok===true, com comentário citando 'motivo em código'. .github/workflows/release.yml:224-227 confirmado: step 'Smoke the unpromoted production candidate' roda `npm run smoke:deployment` antes do step 'Promote only the candidate that passed smoke'. Testes confirmados: tests/api/health.test.ts existe; tests/smoke-deployment.node.mjs:124 cobre o caso 'unsafe_database_target' e corpo não-JSON. CSV F-75 confere com essa implementação.

### DV-057 — Política de Privacidade promete acesso, correção e eliminação, mas não havia RPC nem UI de autoatendimento
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 66ed450 (#220) direitos do titular; 18eebb5 (#243) ajustou a seção 8
- **Quem destrava:** —
- **Evidência:** Caminho completo confirmado linha a linha: src/pages/PrivacyPage.tsx:21 (seção 9, texto exato: 'consultar o resumo... baixar seus dados em formato aberto (JSON), corrigir nome e empresa... encerrar a conta') → src/pages/CustomerAccountPage.tsx:185 ('Meus dados e direitos'), 196 (botão 'Baixar meus dados' → downloadMyData), 203-208 (form correctMyData com displayName/company), confirmado import na linha 8 (correctMyData, deleteMyData, downloadMyData, fetchMyDataAccess) e deleteMyData usado na linha 150 → src/lib/customerAccount.ts:159 (rpc get_my_data_access), 175 (export_my_data), 205 (correct_my_data), 217 (delete_my_data) → site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql: funções criadas nas linhas 84, 136, 261, 301; grants de execute para authenticated/service_role nas linhas 506-509 (revoke de public/anon nas 502-505). Aplicação em produção confirmada via snapshot: origin/contexto:docs/contexto/00-INDEX.md (gerado 2026-11-28 17:14 UTC, HEAD 3a436b1b2f) e origin/contexto:docs/contexto/supabase/migrations.md:76 lista '20261121110000 | add_titular_lgpd_rights_rpcs'; existe docs/contexto/supabase/functions/public/correct_my_data__c2f8ee5e14c1cea4.sql na árvore de origin/contexto. Nenhuma lacuna encontrada na tentativa de refutação.

### DV-073 — Auditoria (NOVO-DOC-09) dava RN-NOT-04 como resolvida, mas o claim não tinha corte de idade nem excluía spam
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: c93830f (#234, F-11, corte de backlog da fila de notificações)
- **Quem destrava:** CONTEÚDO
- **O que falta:** Só documento: analise-prs/regras-de-negocio.md:81 ainda marca RN-NOT-04 como VIGENTE, citando a migration antiga 20260923200000 em vez de 20261122060000.
- **Evidência:** Migration 20261122060000: notification_policy():40-55 (max_age 30 dias, :54); notification_delivery_is_eligible:68-97 (idade :79, spam :85/:92, '@erased.invalid' :86/:93); claim_site_notification_deliveries:256 usa is_eligible em :307-308 e :344-345; mesmos padrões em claim_site_quote_notification (:396,412,960), claim_site_commercial_team_alert (:449,465,1019), claim_site_commercial_team_alerts (:521,553). Teste site-supabase/supabase/tests/database/notification_backlog_cutoff.test.sql (590 linhas, plan(53)). Produção: origin/contexto docs/contexto/supabase/functions/public/claim_site_notification_deliveries__11c619f28ccc4b6d.sql:48-49,85-86 e migration listada em docs/contexto/supabase/migrations/. Documento desatualizado: analise-prs/regras-de-negocio.md:81

### DV-082 — O BRIEF da auditoria de refs fixava HEAD=40f6420, mas o HEAD local era 836bb6b
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** grep -in 'HEAD|commit|sha|fixava|fixo|ambiente' docs/AUDITORIA_REFS_AUTOSAVE_20261118.md não encontra nenhuma fixação de HEAD/SHA nem os termos '40f6420'/'836bb6b'/'BRIEF'; as únicas ocorrências de 'commit'/'local' (linhas 64 e 66) tratam de refs/heads e squash-merge, sem relação com a premissa. Documento inalterado desde a9dab6d (git diff --stat vazio). O documento não fixa HEAD em lugar nenhum; a divergência citada não existe no texto.

### DV-091 — Nota de procedência: o AUDIT_REPORT teria sido verificado no HEAD 836bb6b, não no 40f6420
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Não é divergência documento × código: grep '836bb6b|40f6420' em docs/AUDIT_REPORT_20260908.md = 0 ocorrências. Os SHAs só aparecem em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7,93 ('Base auditada main = 40f6420'). `git log -1 836bb6b` = 'docs(auditoria): registra restauração de allowed_actions=all…', descendente de 40f6420 (#210) e ancestral de HEAD. Hoje o HEAD é 3a436b1, e a base da reverificação é a9dab6d.

### DV-096 — Falso positivo: '14 workflows' no AUTOMACAO_LOCAL.md conta só os workflows anteriores; com automation-local.yml são 15
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** ls .github/workflows/ = 15 arquivos (automation-local.yml + 14 outros). docs/AUTOMACAO_LOCAL.md:87-100 lista exatamente os 14 que não são automation-local.yml (o workflow novo descrito pelo próprio documento, não um 'anterior preservado'); comparação item a item com o ls não encontrou arquivo faltando nem sobrando. Nenhuma leitura alternativa (contar automation-local.yml como 'anterior', ou achar 16º arquivo) reproduz divergência.

### DV-097 — Nota de procedência: o clone da auditoria estava em 836bb6b, não em 40f6420 como dizia o BRIEF
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** É uma nota sobre o ambiente da auditoria de 20/11, não uma divergência entre docs/AUTOMACAO_LOCAL.md e o código: grep '836bb6b|40f6420' em docs/AUTOMACAO_LOCAL.md = 0. 836bb6b descende de 40f6420 e é ancestral de HEAD 3a436b1. Hoje a base é a9dab6d..3a436b1.

### DV-101 — Relatório do portal de 09/09 diz 'pgTAP: 42 asserções', mas customer_portal.test.sql tem plan(41)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Confirmado por reexecução direta: no commit 30ea978 (09/09, que gravou o relatório docs/CUSTOMER_PORTAL_IMPLEMENTATION_20260909.md), `git show 30ea978:site-supabase/supabase/tests/database/customer_portal.test.sql` tem plan(26) e `git show 30ea978:site-supabase/supabase/tests/database/lead_storage.test.sql` tem plan(16); 26+16=42, batendo com o relatório. `git ls-tree -r --name-only 30ea978 -- site-supabase/supabase/tests/database/` mostra que só existiam esses 2 arquivos pgTAP na época — não há terceiro arquivo que mude a soma. O plan(41) de hoje é posterior: `git log --oneline 30ea978..3a436b1 -- .../customer_portal.test.sql` mostra a sequência de commits (2cd7b98→9cea6e1→84847d5→3bac17e→fbdd2db→73db8b2) que levou 26→41. Não é divergência, é registro histórico correto.

### DV-104 — Dicionário descreve proposal_documents/get_my_proposal_document como entrega de propostas, mas não havia código que publicasse proposta
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: fc29771 (#225) — back-office de orçamentos (F-03) e produtor de propostas versionadas (F-23)
- **Quem destrava:** —
- **O que falta:** Ressalva confirmada: o PDF precisa ser enviado ao bucket privado customer-proposals fora do site. src/pages/BackofficePage.tsx:521-522 exibe literalmente 'O PDF precisa já estar no bucket privado customer-proposals. O caminho é relativo à raiz do bucket.' — o formulário só grava o caminho, não faz upload.
- **Evidência:** Cadeia reconferida linha a linha: src/App.tsx:128 rota /admin/orcamentos → src/pages/BackofficePage.tsx:773 handlePublish chama publishSiteQuoteProposal → src/lib/commercialBackoffice.ts:95-111 (rpc 'publish_site_quote_proposal', params p_request_id/p_title/p_storage_path/p_valid_until, idêntico ao citado) → site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql:506 define a função, :560 insert into site_private.proposal_documents, :556 marca versão anterior superseded. Aplicada: `git ls-tree origin/contexto docs/contexto/supabase/functions/public` lista publish_site_quote_proposal__36ee18f8993aba94.sql. Cliente lê por api/customer-proposals.ts:103 (rpc get_my_proposal_document), confirmado. Testes existem: site-supabase/supabase/tests/database/commercial_backoffice.test.sql e commercial_backoffice_flow.test.sql (listados no repo). docs/DATABASE_DICTIONARY.md:461 tem a entrada exata da RPC com a mesma descrição citada.

### DV-105 — Nota de processo: HEAD real 836bb6b, não o 40f6420 do brief de 20/11
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Confirmado: docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7 registra 'Base auditada | main = 40f6420 (19/11/2026...)' e :88 nota que o run de 40f6420 promoveu produção; 836bb6b é um commit posterior e documental ('docs(auditoria): registra restauração de allowed_actions=all...'), com `git merge-base --is-ancestor 40f6420 836bb6b` confirmando que 40f6420 é ancestral. É mesmo uma observação de processo sobre o brief de 20/11, sem contrapartida pendente em docs/DATABASE_DICTIONARY.md hoje — perdeu efeito com o brief atual (HEAD 3a436b1). Não achei nenhum item do dicionário ou de código ainda amarrado a essa nota.

### DV-115 — DATABASE_INVENTORY_PRINCIPAL.md afirma que o inventário do canônico não é regenerável por script (confere com o código)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (git log a9dab6d..HEAD -- scripts/inventario/gerar-banco.mjs .github/workflows/contexto.yml docs/DATABASE_INVENTORY_PRINCIPAL.md = vazio)
- **Quem destrava:** ENG
- **Evidência:** Lido docs/DATABASE_INVENTORY_PRINCIPAL.md:3 ('Não é regenerável por script neste repositório'). Lido scripts/inventario/gerar-banco.mjs:44 (PROJETO_CATALOGO_CANONICO='doufsxqlfjyuvxuezpln') e :410-413 (lança erro se SUPABASE_PROJECT_REF for o ref canônico). Lido package.json:91 (inventario:banco → node scripts/inventario/gerar-banco.mjs, que por padrão usa PROJETO_SITE, não o canônico). Lido .github/workflows/contexto.yml:233-239 (usa só secrets.SITE_SUPABASE_DB_URL). git log a9dab6d..HEAD para os 3 arquivos = vazio (sem mudança). Conclusão do outro agente não refutada: nenhum script no repo regenera o inventário do banco canônico.

### DV-121 — Nota de auditoria: HEAD do checkout era a9dab6d e não 40f6420 do BRIEF de 20/11
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD agora é 3a436b1 (46 commits, PRs #211–#258); a observação era sobre o checkout da auditoria de 20/11, não sobre o docs/DATABASE_SCHEMA.md
- **Quem destrava:** —
- **Evidência:** git log --oneline -1 a9dab6d = 'chore(docs): auditoria planejado × implementado em 40f6420 — ...' (a9dab6d é o commit que ADICIONA o doc, e já cita 40f6420 como código lido); git merge-base --is-ancestor 40f6420 a9dab6d confirma a ordem; docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7 já diz 'Base auditada = 40f6420', nenhuma linha afirma a9dab6d como código auditado. git rev-parse --short HEAD = 4222fc4 nesta sessão. Era nota de método, não divergência; permanece assim hoje. Doc: docs/REVERIFICACAO_DIV-013_20261129.md (commit 2a50083).

### DV-122 — DATABASE_SCHEMA.md (ERD) × migrations: sem divergência material, só a ressalva cosmética de users/FKs
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: o documento foi regerado por #220 (66ed450), #225 (fc29771), #232 (8543dac) e #242 (53252ed); a data passou de 2026-11-17 para 2026-11-22 e entraram commercial_audit_log, commercial_operators, cron_heartbeats, pii_read_audit_log e subject_right_requests
- **Quem destrava:** —
- **Evidência:** grep -hoiE 'create table...site_private\.[a-z_]+' site-supabase/supabase/migrations/*.sql | sort -u = exatamente as 26 tabelas de docs/DATABASE_SCHEMA.md:7-32 (confirma 26). Correção: grep -c '}o--||' docs/DATABASE_SCHEMA.md = 19, não 21 como citado na evidência original (recontagem manual das linhas 33-51 confirma 19). .github/workflows/database.yml:67-70 roda npm run db:site:schema-doc e falha em git diff se o arquivo divergir — impede drift estrutural. scripts/generate-database-schema-doc.mjs:45 restringe a nspname='site_private', por isso users (auth.users) só aparece em relações, não na lista de entidades (ressalva cosmética confirmada). docs/DATABASE_SCHEMA.md:3 data 2026-11-22 bate com a migration mais recente (20261122110000_add_pii_read_audit.sql). Doc: docs/REVERIFICACAO_DIV-013_20261129.md (commit 2a50083).

### DV-134 — Nota de auditoria: HEAD avaliado era a9dab6d (só docs), código equivalente a 40f6420
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD agora 3a436b1 (46 commits, PRs #211–#258)
- **Quem destrava:** —
- **Evidência:** HEAD atual desta sessão é 4222fc4 (ainda mais adiante do que o 3a436b1 citado na tarefa); `git merge-base --is-ancestor 3a436b1 HEAD` = true. A anotação original (registrada em docs/EXECUCAO_FECHAMENTO_TECNICO_20260922.md pelo lote div-014) descreve apenas qual commit uma rodada de auditoria usou como base — não é afirmação do documento sobre comportamento do código, então não é divergência doc×código; foi superada pelas reverificações seguintes no HEAD atual.

### DV-135 — Nota de auditoria: HEAD real do clone era a9dab6d, não 40f6420 como dizia o BRIEF
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD agora 3a436b1
- **Quem destrava:** —
- **Evidência:** Mesmo caso de DV-134: anotação sobre a base de commit de uma verificação anterior (docs/EXECUCAO_LOTE_FAVORITOS_20260924.md), não sobre o que o código faz ou deixa de fazer. `git rev-parse --short HEAD` nesta sessão = 4222fc4, confirmando que o próprio ponto de referência já mudou de novo — reforça que a nota é histórica/metodológica, sem efeito sobre o documento ou o código de hoje.

### DV-147 — UI afirmava 'ficam salvos' mesmo quando a gravação do rascunho falhava (PF-21)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 804efbc (#215, 'promessas honestas em orcamento e catalogo PF-14, PF-19, PF-20, PF-21')
- **Quem destrava:** —
- **Evidência:** src/lib/quoteDraft.ts:62 'export function saveQuoteDraft(draft, now): boolean'; :80 'return true;' no caminho feliz; :81-86 'catch { ... return false; }' no caminho de erro. src/pages/QuotePage.tsx:202 'const saved = saveQuoteDraft({ contact, briefing });' e :207 'setDraftNotice("Não foi possível salvar o rascunho nesta aba. Os campos continuam visíveis até você sair da página.")' quando saved é false; :559 renderiza '{draftNotice || `Seus dados... ficam salvos por ${QUOTE_DRAFT_RETENTION_LABEL}...`}', ou seja, a promessa fixa só aparece quando não houve falha. Confirmei ausência de teste do caminho de falha com grep (termos tentados: 'toBe(false)', 'QuotaExceeded', 'setItem.*throw', 'draftNotice', 'Não foi possível salvar o rascunho') em src/**/*.test.{ts,tsx}: src/lib/quoteDraft.test.ts:18-21 só testa o retorno true; src/pages/QuotePage.context.test.tsx:64-69 faz 'vi.mock("../lib/quoteDraft", ...) saveQuoteDraft: vi.fn()' (mock vazio, não injeta falha nem lê draftNotice) — nenhum teste cobre sessionStorage lançando erro. Isso é lacuna de teste, não de funcionalidade: o código do item (mensagem condicional ao resultado de saveQuoteDraft) está implementado ponta a ponta como descrito pelo outro agente; não encontrei formulação alternativa que mude essa conclusão.

### DV-176 — Nota de processo da auditoria de 20/11 (HEAD a9dab6d, e não o 40f6420 do brief), não uma divergência documento × código
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD agora é 3a436b1 (46 commits, a9dab6d..HEAD)
- **Quem destrava:** —
- **Evidência:** grep -n "a9dab6d|40f6420" docs/GRAPHIFY_09105_EVALUATION_20261117.md = vazio (43 linhas, nenhum dos dois SHAs aparece; o documento só fala de versões 0.9.94→0.9.105, PRs #123/#126/#147 e wrappers graph:doctor/build/benchmark/compare). A mesma confusão commit-do-documento × commit-do-código já foi investigada a fundo no lote div-013 (DV-121, MANTIDO): a9dab6d é o commit que adiciona o relatório de 20/11 e cita 40f6420 como o código lido; 40f6420 é pai direto de a9dab6d. git rev-parse --short HEAD nesta sessão = cd7beb9 (depois dbe0bef/3a436b1), sem nenhum commit tocando o arquivo nesse meio tempo.

### DV-177 — GRAPHIFY_09105_EVALUATION: o que o documento dá como feito existe no código (registro de ausência de divergência)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Confirmado ponto a ponto: requirements-graphify.txt:17 = 'graphifyy[sql]==0.9.105'; .graphify.project.json tem graphifyVersion '0.9.105'; scripts/graphify.mjs:894 tem a string 'Versão incompatível' exata; docs/graphify-benchmark.json tem a chave 'cases' com 10 entradas; scripts/graphify.mjs:915-916,929-930 tem case 'doctor'/'build'/'benchmark'/'compare' (compare cai em 930, 1 linha fora do intervalo 905-929 citado — sem efeito no veredito). CORREÇÃO: a migration citada para erased_customer_identities, site-supabase/supabase/migrations/20261117030000_complete_customer_data_erasure.sql, só USA a tabela (insert na linha 250); quem CRIA é site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql:224 — que é exatamente o source_file citado pelo próprio docs/GRAPHIFY_09105_EVALUATION_20261117.md:9. A citação original apontava para o arquivo de uso, não o de criação; o objeto existe nos dois.

### DV-179 — Nota de processo da auditoria de 20/11 (HEAD a9dab6d, e não 40f6420), não uma divergência documento × código
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD agora é 3a436b1 (a9dab6d..HEAD)
- **Quem destrava:** —
- **Evidência:** grep -n "a9dab6d|40f6420" docs/GRAPHIFY_0968_EVALUATION_20261005.md = vazio (64 linhas, nenhum dos dois SHAs; trata só do método de comparação 0.9.48×0.9.68, isolated nodes, modo --directed, critérios de reavaliação). A decisão registrada no próprio documento ('pin graphifyy[sql]==0.9.48 permanece') é histórica e coerente: o pin atual é 0.9.105 (requirements-graphify.txt:17), fixado por avaliações posteriores (0994, 09105 — já reverificada no DV-177), sem promessa quebrada. Mesma nota de método do DV-176.

### DV-182 — Avaliação 0.9.94 descreve o pin 0.9.94, mas o pin atual é 0.9.105
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** requirements-graphify.in:4 e requirements-graphify.txt:17 fixam 'graphifyy[sql]==0.9.105'; .graphify.project.json graphifyVersion='0.9.105' (confirmado nesta sessão). docs/GRAPHIFY.md:12-13 declara 0.9.105 homologado e diz que as avaliações 0.9.94/0.9.68 'permanecem documentadas' como histórico — nenhum arquivo graphify mudou desde a9dab6d (git log a9dab6d..HEAD -- docs/GRAPHIFY* .graphify.project.json requirements-graphify* = vazio, confirmado nesta sessão).

### DV-184 — Nota meta da auditoria: HEAD local era a9dab6d, não 40f6420 como dizia o brief
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD avançou 46 commits (#211-#258), hoje 3a436b1
- **Quem destrava:** —
- **Evidência:** git rev-parse --short HEAD nesta sessão = adf74a4 (avançou por reverificações paralelas de outros lotes; irrelevante aqui). '40f6420' aparece em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7,88,93 e :270 como o SHA base daquela auditoria anterior — não em docs/GRAPHIFY_0994_EVALUATION_20261027.md nem em código do Graphify. Não há código ou doc de Graphify para alinhar.

### DV-185 — Doc de implementação do Graphify (11/09) cita a versão 0.9.48; o pin atual é 0.9.105
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** docs/GRAPHIFY_IMPLEMENTATION_20260911.md:27 ('O comando headless de Graphify 0.9.48...') é registro datado de simulação. docs/GRAPHIFY.md:12-13 e :82 (confirmados nesta sessão) e requirements-graphify.txt:17 usam 0.9.105. git log a9dab6d..HEAD -- docs/GRAPHIFY_IMPLEMENTATION_20260911.md docs/GRAPHIFY.md = vazio (confirmado nesta sessão): nenhum dos dois mudou desde a base, logo já estava alinhado em 20/11.

### DV-186 — Doc de implementação diz 'cinco testes automatizados'; hoje são 36
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** docs/GRAPHIFY_IMPLEMENTATION_20260911.md:21 'cinco testes automatizados cobrem...' é a simulação de 11/09. grep -cE '^\s*(test|it)\(' tests/graphify-tools.node.mjs = 36 (confirmado nesta sessão). docs/GRAPHIFY.md:43/82 só remete a 'npm run test:graphify' sem fixar contagem, então o runbook vigente não diverge do código.

### DV-187 — Escopo atual (grafo SQL, compare base/head na CI, referências TS) não está no doc de implementação de 11/09
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Escopo atual descrito em docs/GRAPHIFY.md: corpus SQL separado em :20 e :37-40 (graph:db:*); comparação base/head em :42 e :82-84; enriquecimento type_reference em :56-60 (linhas confirmadas nesta sessão). Código: .github/workflows/graphify.yml:59-71 (step 'Compare pull request base and head maps', graph:compare para graph.json e database/graph.json), confirmado nesta sessão. docs/GRAPHIFY_IMPLEMENTATION_20260911.md:15-32 é laudo de simulação de 11/09, anterior a esse escopo; não mudou desde a9dab6d.

### DV-202 — Matriz marcava LK10 (categorias fotográficas) como N/entrega_ausente, mas o card fotográfico já existia
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231) corrigiu a linha do CSV para I
- **Quem destrava:** —
- **Evidência:** src/pages/HomePage.tsx:60 `CategoryPhotoCard`, :84 `category-card--photo`, :322 uso em `homepageCategories.map`; e2e/smoke.spec.ts:164-169 confere `.category-card--photo` e `img.category-card__photo`. docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:111 hoje diz LK10 'N','I' citando `HomePage.tsx:73-88`. `git log -S'CategoryPhotoCard' -- src/pages/HomePage.tsx` → abd74e6 (PR #33, 23/09). Conclusão do outro agente confere: código IMPLEMENTADO, nada falta.

### DV-203 — Matriz dizia que UX35 não tinha ranking por intenção nem diversidade, mas catalogRanking pontua por campanha e aplica diversify
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231) reescreveu a conclusão do UX35 no CSV
- **Quem destrava:** —
- **Evidência:** src/lib/catalogRanking.ts:37-49 `campaignScore` (pontua por audience/scale/mood da campanha), :70-93 `diversify` (penaliza repetição de categoria/material), :100-112 `rankCatalogProducts`→`rankProducts`→`diversify`. Chamada real em src/lib/useCatalogPageState.ts:135 `rankCatalogProducts(catalog.data.products, { query, campaign: campaignSelection })`. CSV:36 hoje já descreve 'afinidade e diversidade na mesma passada'. `git log -S'function campaignScore'` → PR #33. Conclusão do outro agente confere.

### DV-204 — Matriz não reconhecia a diversidade em rankRelatedProducts (UX49); faltava só o contexto de campanha
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231) atualizou a linha do UX49 no CSV
- **Quem destrava:** ENG
- **O que falta:** Item de produto, não divergência de doc/código: ProductCard.tsx:29 ainda linka para `/produto/${product.slug}` sem querystring de campanha, então `rankRelatedProducts` nunca recebe `context.campaign` vindo da navegação. Confirmado que esse 'falta' é real (busquei `campaign=` e `?campaign` em ProductCard.tsx e ProductPage.tsx: nenhuma ocorrência).
- **Evidência:** src/lib/catalogRanking.ts:116-126 `rankRelatedProducts` (exclui o próprio produto, prioriza categoria/material âncora, passa por `diversify`); src/pages/ProductPage.tsx:31-36 `RelatedProducts` chama `rankRelatedProducts(related.data.products, product)` sem campanha; src/components/ProductCard.tsx:29 `to={`/produto/${product.slug}`}` sem query. CSV:50 já registra isso corretamente. Conclusão do outro agente confere: doc e código batem, pendência é funcional (carregar campanha), não divergência.

### DV-205 — Matriz dizia que os favoritos por ocasião (UX88) não sincronizavam por conta, mas já havia RPCs por conta e pgTAP
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231) corrigiu a conclusão do UX88 no CSV
- **Quem destrava:** —
- **Evidência:** src/lib/customerOccasionFavorites.ts:31-42 `listMyOccasionFavorites`/`setMyOccasionFavorite` chamando RPCs `list_my_occasion_favorites`/`set_my_occasion_favorite`; src/App.tsx:115 rota `/datas-comemorativas`→`CommemorativeDatesPage`; migrations em site-supabase/supabase/migrations (3 arquivos); pgTAP em site-supabase/supabase/tests/database/customer_occasion_favorites.test.sql. Snapshot `origin/contexto` confirma aplicação: `docs/contexto/supabase/migrations/20260923130000_*.sql` e `docs/contexto/supabase/tables/site_private/customer_occasion_favorites.md` existem via `git ls-tree origin/contexto`. Conclusão do outro agente confere.

### DV-206 — Matriz afirmava que LK44 (WhatsApp iniciado pelo visitante) existia, mas não havia link wa.me no código
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 957fa44 (#222) 'feat: contato via WhatsApp iniciado pelo visitante (F-47)'
- **Quem destrava:** —
- **Evidência:** src/lib/whatsappContact.ts:8 `DEFAULT_WHATSAPP_NUMBER`, :19 `https://wa.me/${number}?text=...`; usado em src/components/Layout.tsx:147 (barra utilitária) e :241 (rodapé), e em src/pages/ContactPage.tsx:21, todos com `trackFunnelEvent('whatsapp_opened', ...)`; teste em src/lib/whatsappContact.test.ts; `VITE_CONTACT_WHATSAPP` opcional em .env.example. `git log --follow -- src/lib/whatsappContact.ts` → PR #222. CSV:145 hoje mantém P só pela validação do número oficial. Conclusão do outro agente confere.

### DV-210 — Matriz dizia que GR06 fixava o Graphify 0.9.48; o projeto fixa 0.9.105
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231) atualizou o GR06 no CSV para 0.9.105
- **Quem destrava:** —
- **Evidência:** .graphify.project.json:1 `"graphifyVersion":"0.9.105"`. docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:157 hoje já diz 'graphifyVersion 0.9.105'. `git log -S'"graphifyVersion":"0.9.105"' -- .graphify.project.json` → e08af2a (PR #147, 16/11). Conclusão do outro agente confere.

### DV-215 — A matriz dizia que as entradas fotográficas de categoria (LK10) não tinham sido entregues, mas a home já mostra os cards com foto
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231, reconciliação de 22/11) passou LK10 de N para I
- **Quem destrava:** —
- **Evidência:** src/pages/HomePage.tsx:60-96 (função CategoryPhotoCard) e :82-88 confirmam `category-card--photo`, `<img className="category-card__photo" ...>` com foto de produto publicado da própria categoria (useCatalog com categoryIds), exatamente como citado. docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:111 LK10 estado_revisado=I, fonte HomePage.tsx:73-88. docs/MATRIZ_INDEX.md:19 ("119 I / 100 P / 0 N / 11 E"), :27 (tabela de reconciliação, linha LK10 N→I) e :53 ("Conteúdo visual e cases | LK10 ... precisam de acervo identificado, direitos...") — pendência restante é só acervo/direitos próprios (decisão editorial), não o mecanismo de código. git log --oneline a9dab6d..HEAD -- docs/MATRIZ_INDEX.md mostra caf7e42 (#231) como o commit que reconciliou a matriz nessa janela.

### DV-217 — A MATRIZ_INDEX dizia '190 commits em 93 PRs desde dafd3d9', número que não batia com o histórico
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: caf7e42 (#231) trocou o texto por 'congelada por 219 commits', reconciliada contra abcd725
- **Quem destrava:** —
- **Evidência:** docs/MATRIZ_INDEX.md:15: "A revisão de conteúdo de 22/09/2026 (`dafd3d9`) ficou congelada por 219 commits; em 22/11/2026 ela foi reconciliada linha por linha contra `abcd725`". Rodei `git rev-list --count dafd3d9..abcd725` = 219 (confere exatamente). `git cat-file -t abcd725` = commit, existe no histórico (abcd725 = PR #227). Não há afirmação de contagem até HEAD (270, calculado com `git rev-list --count dafd3d9..HEAD`) no texto — o documento é preciso ao fixar a contagem no commit abcd725, não em HEAD.

### DV-220 — A página de privacidade prometia envio de confirmação e cópia, contra a regra de não afirmar envio em produção
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 18eebb5 (#243, 'politica de privacidade declara os estados reais de entrega')
- **Quem destrava:** —
- **Evidência:** src/pages/PrivacyPage.tsx:20 (seção "8. Confirmações por e-mail e WhatsApp") explica que a tela informa a situação de cada canal: "Enviada" / "Registrado para envio" / "Indisponível no momento" (mensagem não será enviada), e que o protocolo é o comprovante. Rótulos em src/lib/quoteConfirmation.ts:10-17 (confirmationDeliveryLabel), consumidos em src/pages/QuotePage.tsx:28,465-466 (confirmationDeliveryLabel(success.confirmations.email/whatsapp)). Mecanismo real em api/notifications.ts:620-664 (deliverQuoteConfirmationsNow): se o canal de e-mail não está configurado (sem RESEND_API_KEY), result.email='unavailable' — nunca é forçado para 'sent'; só reporta 'sent' quando deliverChannel() de fato recebe outcome='delivered'. Testes: src/lib/quoteConfirmation.test.ts:12-26 ("não promete envio quando o canal não tem provedor configurado") e src/pages/PrivacyPage.test.tsx:33 (expect texto conter 'Indisponível no momento'). Ressalva confirmada como não-bloqueante: o texto "geramos uma confirmação transacional por e-mail" (geramos, não 'enviamos') é seguido no mesmo item pela explicação honesta por canal, então não configura promessa de envio. docs/MATRIZ_INDEX.md:51 confirma separadamente que Resend/WhatsApp foram adiados por decisão do dono e que a regra é "não afirmar envio de cópias em produção" — consistente com o código.

### DV-221 — Brief de 20/11 citava HEAD 40f6420, mas o clone estava em a9dab6d
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (HEAD hoje = 3a436b1, mas isso não reabre o item)
- **Quem destrava:** —
- **Evidência:** git log --oneline 40f6420..a9dab6d = 1 commit só (a9dab6d, 'auditoria planejado × implementado em 40f6420 #214'); git diff --stat 40f6420 a9dab6d = 10 arquivos, 963 inserções, todos em docs/ (AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md + docs/audits/planejado-x-implementado-20261120/*), zero fora de docs/. docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:7 confirma 'Base auditada | main = 40f6420' — correto. Confere: a9dab6d é o próprio commit de auditoria sobre 40f6420, mesmo código; não houve divergência doc×código em 20/11, só uma leitura equivocada de HEAD no brief anterior. Hoje a base é 3a436b1 (verificado: 3a436b1 é ancestral do HEAD local atual, 22 commits antes).

### DV-222 — LK44/UX69 do CSV de 12/09 dizem 'WhatsApp iniciado pelo visitante existe', mas o código não tinha link wa.me
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 957fa44 (#222, F-47)
- **Quem destrava:** —
- **O que falta:** Confirmado igual ao relatado: (1) validar com a operação o número oficial — padrão 551146375517 em src/lib/whatsappContact.ts:8, sobrescrito por VITE_CONTACT_WHATSAPP em .env.example:23 (comentário F-47 em .env.example:21-22); (2) UX69 ('WhatsApp opcional automático') é requisito distinto de automação/opt-in/provedor, não coberto por este link manual wa.me — confirmado em docs/MATRIZ_REVISAO_ATUAL_20260911.csv:70 e docs/REVISAO_INTEGRAL_PLANOS_20260911.md:362, que tratam UX69 como item separado exigindo worker/provedor/opt-in.
- **Evidência:** src/lib/whatsappContact.ts:8 (DEFAULT_WHATSAPP_NUMBER='551146375517'), :10-13 (resolveWhatsAppNumber lê VITE_CONTACT_WHATSAPP), :15-20 (buildWhatsAppHref monta https://wa.me/<n>?text=...), :22-29 (buildDefaultWhatsAppHref). Usado em src/components/Layout.tsx:11,147,241 (barra de atendimento e rodapé) e src/pages/ContactPage.tsx:6,21 ('Chamar no WhatsApp'). Evento whatsapp_opened em src/lib/analytics.ts:31,85, disparado nos 3 pontos de uso. Teste src/lib/whatsappContact.test.ts:1-20 (4 casos). .env.example:21-23 documenta VITE_CONTACT_WHATSAPP. git log --diff-filter=A -- src/lib/whatsappContact.ts = só commit 957fa44 (PR #222), confirmando código novo desde a9dab6d. Corroborado por auditoria independente docs/AUDITORIA_REVERIFICACAO_UX_BENCHMARKS_20261129.md:16 e :144, mesma conclusão (LK44 RESOLVIDO — IMPLEMENTADO), mesmos arquivos.

### DV-233 — Nota de contexto da auditoria de 20/11 (checkout em a9dab6d equivale ao brief), não uma divergência documento × código
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (a base agora é 3a436b1, com 46 commits a mais)
- **Quem destrava:** —
- **Evidência:** git rev-parse --short HEAD = 3a436b1. O texto só descreve o checkout usado pela auditoria de 20/11. Não diz nada do que o código faz e não há o que alinhar.

### DV-242 — Matriz (LK44) diz que existem links contextuais de WhatsApp; em 20/11 o src não tinha nenhum link wa.me
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 957fa44 (#222, F-47, contato via WhatsApp iniciado pelo visitante)
- **Quem destrava:** —
- **Evidência:** src/lib/whatsappContact.ts:19 monta https://wa.me/${número}?text=...; confirmado 'git show a9dab6d:src/lib/whatsappContact.ts' → fatal (arquivo não existia em 20/11). Usado em src/components/Layout.tsx:11 (import) e chamado nas linhas 147 (utility bar) e 241 (footer), e em src/pages/ContactPage.tsx:6/21 (buildDefaultWhatsAppHref). Teste src/lib/whatsappContact.test.ts:1-21 cobre montagem do link, encode de espaço/acento e o número padrão. .env.example:23 define VITE_CONTACT_WHATSAPP=551146375517 (mesmo valor de DEFAULT_WHATSAPP_NUMBER). docs/MATRIZ_REVISAO_ATUAL_20260912.csv:145 (LK44) já registra 'Links contextuais existem; número oficial... precisam validação operacional' — a própria matriz trata a validação do número como pendência operacional, não de código, então não há divergência a corrigir.

### DV-259 — A anotação de que o HEAD real é a9dab6d, com código idêntico ao alvo 40f6420, perdeu a validade
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: o HEAD agora é 3a436b1, com 46 commits (#211–#258) depois de a9dab6d, e o código mudou
- **Quem destrava:** ENG
- **Evidência:** `grep -n '40f6420|a9dab6d' docs/MATRIZ_RISCO_CAMADA_TESTE.md` = vazio: o documento não cita commit nenhum, confirmando que a anotação era sobre a base da auditoria anterior, não sobre o documento. `git log --oneline a9dab6d..HEAD` já soma 69 commits nesta sessão (o brief citava 46 e sobe a cada subagente que comita). `git diff --shortstat a9dab6d HEAD -- api/notifications.ts` = +33/-2; `-- e2e/smoke.spec.ts` = +83, confirmando mudança real de código nos arquivos citados (a pequena diferença de 33 vs 35 em notifications.ts é só avanço do HEAD durante a sessão).

### DV-262 — QuotePage afirmava sempre 'Seus dados ficam salvos' enquanto saveQuoteDraft engolia a falha do sessionStorage
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 804efbc (#215, PF-21)
- **Quem destrava:** —
- **Evidência:** src/lib/quoteDraft.ts:62-86 — saveQuoteDraft(draft, now): boolean devolve true no sucesso/remoção (linhas 73,80) e false no catch (linha 85). src/pages/QuotePage.tsx:202-209 — lê o retorno (`const saved = saveQuoteDraft(...)`), limpa só o aviso de falha quando saved=true (205), senão seta 'Não foi possível salvar o rascunho nesta aba...' (207). QuotePage.tsx:559 — a frase otimista 'ficam salvos' só aparece quando draftNotice está vazio, e draftNotice só vira não-vazio no else acima ou nunca é resetado fora do caminho de sucesso. Tentativa de refutação: busquei outro ponto de chamada de saveQuoteDraft que ignorasse o retorno — grep 'saveQuoteDraft(' em src/**/*.ts* só retorna a definição e esta única chamada. Teste src/lib/quoteDraft.test.ts:18 confirma o nome citado.

### DV-263 — Chip do briefing mostrava a faixa de público como quantidade ('Escala: … un.')
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 804efbc (#215, PF-20)
- **Quem destrava:** —
- **Evidência:** src/lib/campaignPresets.ts:98 — `Escala: ${optionLabel(...)} pessoas` dentro de campaignLabels() (chip do briefing). Teste src/lib/campaignPresets.test.ts:30 confirma string exata 'Escala: Até 50 pessoas'. Tentativa de refutação: verifiquei se campaignPresets.ts:255 ('Mínimo até X un.') reintroduz o bug — não: é alvo diferente, dentro de resolvedCampaignFilterLabels/trace de filtro efetivo, referente a filters.maxMinQuantity (quantidade mínima de pedido, não escala de público), função separada de campaignLabels (linhas 94-101). grep de 'un.' no arquivo só retorna essa linha 255, que é de fato sobre quantidade.

### DV-266 — ProductCard mostrava 'Personalize este produto' sem checar allowsPersonalization
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 804efbc (#215, PF-19)
- **Quem destrava:** —
- **Evidência:** src/components/ProductCard.tsx:57 — `{product.shortDescription || (product.allowsPersonalization ? 'Personalize este produto para sua próxima ação de marca.' : 'Consulte nosso time de especialistas para escolher este produto.')}`: fallback só usa a frase de personalização quando allowsPersonalization é true. Tentativa de refutação: grep 'Personalize este produto' em src/**/*.ts* só retorna esta linha — nenhum outro componente/tela duplica a frase sem a checagem; o selo visual 'badge personalizable' (linha 48) é caminho distinto (resolveProductBadge) e fora do escopo deste item.

### DV-291 — Etapa 13 (plano 16/09): índice notification_deliveries_claim_idx descartado de propósito; pending_idx mantido
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (o diff a9dab6d..HEAD do plano 16/09 só toca a Etapa 18/revisão mensal, #229; a migration não mudou)
- **Quem destrava:** —
- **O que falta:** Nada no código. Opcional: nota no corpo da Etapa 13 (docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:447-456, checklist ainda desmarcado) apontando para o cabeçalho da migration, como já faz o sumário em :1338
- **Evidência:** site-supabase/supabase/migrations/20260916120000_add_notification_deliveries_processing_lease_idx.sql:16-29 registra a medição (120k linhas) e o descarte; notification_deliveries_pending_idx segue criado em 20260908230000_create_site_lead_storage.sql:117; grep 'notification_deliveries_claim_idx' em site-supabase/ = 0 ocorrências; o plano registra a decisão no sumário (PLANO_..._20260916.md:1338 'etapa 13 medida e descartada — ver o próprio migration'); git diff --stat a9dab6d HEAD do plano = só a seção da Etapa 18

### DV-301 — Plano 50 etapas (24/09) e EXECUCAO_LOTE dão favoritos 06–10 como feitos; código confirma, sem divergência
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (git log a9dab6d..HEAD em src/lib/useOccasionFavorites.ts, .test.tsx e nos dois docs = vazio)
- **Quem destrava:** —
- **Evidência:** src/lib/useOccasionFavorites.ts (415 linhas): fila serializada por titular/data em enqueueRemoteWrite :211-224; promoção do cache anônimo :274-307; listener de storage entre abas :319-344; limite de 100 datas na mensagem de erro :401. src/lib/useOccasionFavorites.test.tsx: grep -cE '^\s*(it|test)\(' = 24, sem it.each/test.each — nota de 25 blocos em 20/11 não se sustenta e não parece ter sido it.each; divergência de contagem do documento antigo, não do código.

### DV-306 — Etapa 043: 'Curadoria Promo' parecia prometer ordenação global, mas o ranking só reordena a página carregada
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 64e1dcc (#223, 21/11) incluiu na UI o aviso de que a curadoria vale para a página carregada
- **Quem destrava:** —
- **Evidência:** src/pages/CatalogPage.tsx:64 select com aria-describedby='catalog-sort-hint' casando com o span do mesmo id ('Curadoria equilibra relevância e variedade na página carregada, sem usar preço ou estoque.'); git log -S'página carregada' a9dab6d..HEAD -- CatalogPage.tsx → só 64e1dcc, confirmando que é novo desde a baseline. src/lib/catalog.ts:418-426 ordem global no servidor para sort curado (is_featured.desc, is_bestseller.desc, name, id). src/lib/useCatalogPageState.ts:125-137 rankCatalogProducts só roda quando sort==='curadoria', com comentário sobre por que reordenar 'recentes'/'nome' quebraria o contrato. e2e/smoke.spec.ts:548-553 confirma toHaveAccessibleDescription(/...página carregada/) + check de Axe. docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:397 (critério de aceite da Etapa 043) atendido.

### DV-316 — GR26 (atualização incremental): auditoria diz 'IMPLEMENTADO por decisão', código faz rebuild completo
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nenhuma mudança de código; só corrigir o rótulo em docs/audits/planejado-x-implementado-20261120/07-workflows-100-correcoes-5x50-graphify-50.md:233 de 'IMPLEMENTADO por decisão' para 'OBSOLETO (substituído por decisão de 15/09, GOVERNANCA_FECHAMENTO.md:31)'
- **Evidência:** docs/GOVERNANCA_FECHAMENTO.md:31 (decisão datada 15/09/2026, seção 'Decisões Graphify — 15/09/2026', anterior a 20/11); scripts/graphify.mjs:917 `case 'update': return build();`; package.json:69 `graph:update`; docs/PLANO_GRAPHIFY_50_ETAPAS_20260911.md:135-137 (etapa 26 original pedia atualização incremental com fixture comparando incremental×completa — nunca existiu); busca negativa com 3 termos: `grep -n "incremental" scripts/graphify.mjs scripts/graphify-local.mjs` = 0; `fingerprint`/`contentHash` (graphify.mjs:245,270,491) só detectam defasagem (status/check), não fazem extração incremental; git diff --stat a9dab6d HEAD para esses arquivos = vazio

### DV-319 — Ordenação 'Curadoria Promo' sugeria relevância global, mas o ranking vale só para a página carregada
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 64e1dcc (#223) adicionou ao seletor o hint acessível 'Curadoria equilibra relevância e variedade na página carregada, sem usar preço ou estoque.'
- **Quem destrava:** —
- **Evidência:** src/pages/CatalogPage.tsx:64 (select#catalog-sort aria-describedby='catalog-sort-hint'; span 'Curadoria equilibra relevância e variedade na página carregada, sem usar preço ou estoque.'); src/lib/useCatalogPageState.ts:134-141 (rankCatalogProducts aplicado só a catalog.data.products quando sort==='curadoria', comentário :128-133 explica a decisão de não reordenar globalmente); e2e/smoke.spec.ts:551 (toHaveAccessibleDescription cobre o texto do hint); git log --oneline a9dab6d..HEAD -S'catalog-sort-hint' -- src/pages/CatalogPage.tsx = 64e1dcc (PR #223); docs/audits/pending-features-20261011/06-planos-correcoes-50.md:31 confirma que a outra metade do aceite da Etapa 13 (decisão formal de escopo/paginação/custo, docs/PLANO_MELHORIAS_CORRECOES_50_ETAPAS_20260923.md:203) é item separado e continua NÃO INICIADA

### DV-335 — Composite setup-node-project não era usado por nenhum workflow e seu pin de setup-node (v7.0.0) divergia do v7.1.0 usado nos demais workflows
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 71d41c6 (#241, 22/11/2026, 'chore: CI mais barata e rapida (F-95)')
- **Quem destrava:** —
- **O que falta:** Nada quanto à divergência registrada (já corrigida). Fica fora do escopo: database.yml, graphify.yml, contexto.yml, automation-local.yml, catalog-contract.yml, release.yml e inventario-estado-semanal.yml continuam usando actions/setup-node direto em vez da composite — isso é escopo não concluído da etapa 51 (5 blocos), não a divergência DV-335 em si.
- **Evidência:** .github/workflows/quality.yml:32,162 (uses: ./.github/actions/setup-node-project nos jobs validate e cross-browser); .github/actions/setup-node-project/action.yml:15 (actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0); git show 71d41c6 -- .github/actions/setup-node-project/action.yml .github/workflows/quality.yml (troca de v7.0.0 para v7.1.0 e adoção da composite em quality.yml)

### DV-339 — Relatório de 09/09 dizia não haver disparador de cópia ao cliente; hoje api/notifications.ts envia por Resend/WhatsApp com cron de 15 min
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (o envio já existia na baseline de 20/11; a lacuna é do relatório de 09/09, nunca atualizado)
- **Quem destrava:** DONO
- **O que falta:** Nada no código quanto à divergência textual — o relatório já se declara restrito 'à versão examinada' (código 049f7f5, 09/09) e não afirma que isso valeria para hoje. Resta NÃO VERIFICADO (estado remoto): se RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID etc. estão de fato configuradas na Vercel de produção — sem elas sendEmail/sendWhatsApp lançam email_provider_not_configured/whatsapp_provider_not_configured e nada é entregue.
- **Evidência:** docs/RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md:258 ('esta auditoria não comprovou entregas reais... Não encontrei nesse fluxo... um disparador completo'); api/notifications.ts:294-313 (sendEmail via Resend), :319-375 (sendWhatsApp via Graph API); vercel.json:8 (cron '/api/notifications', '*/15 * * * *'); git log a9dab6d..HEAD -- api/notifications.ts vercel.json não altera essas funções/entrada de cron

### DV-351 — Doc (REVISAO_50_ETAPAS T24-36) diz outbox/adaptador comercial 'não localizado'; existe desde a PR #116
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — api/commercial-alerts.ts já existia em a9dab6d (20/11), criado pela PR #116 (0840b55); no intervalo a9dab6d..HEAD só foi evoluído (#232 vigia, #254 alerta por e-mail, #255 paralelismo), sem alterar a divergência em si
- **Quem destrava:** —
- **O que falta:** Nada no código. Se quiser, atualizar docs/REVISAO_50_ETAPAS_20260928.md para citar api/commercial-alerts.ts e a migration 20261117010000
- **Evidência:** api/commercial-alerts.ts (153 linhas; handler cron, claimCommercialAlerts/claim_site_commercial_team_alerts); site-supabase/supabase/migrations/20261117010000_add_commercial_team_contact_alert.sql; RPCs claim_site_commercial_team_alert(s) em 20261122060000_add_notification_backlog_age_cutoff.sql:430-582; git show a9dab6d:api/commercial-alerts.ts existe

### DV-352 — Doc (T24-48) diz 'sem rollback automático'; release.yml já faz rollback automático
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — o step 'Roll back when post-promotion validation fails' já existia idêntico em a9dab6d; o único commit no intervalo que tocou o arquivo (aff8698 #251) trata de ordem de migration, não do mecanismo de rollback
- **Quem destrava:** —
- **O que falta:** Nada no código; atualizar o documento histórico se necessário
- **Evidência:** .github/workflows/release.yml:289-317 (step 'Roll back when post-promotion validation fails': vercel promote $PREVIOUS_DEPLOYMENT_ID, vercel alias set do alias git-main, confirmação de readyState via Vercel API); git show a9dab6d:.github/workflows/release.yml linhas 164/289 têm o mesmo step

### DV-355 — Doc de 12/09 classifica R01–R04 e R08 como falhas abertas; correções já presentes desde antes de 20/11
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — CustomerAuthContext.tsx não tem nenhum commit no intervalo a9dab6d..HEAD; a migration 20260916130000 é anterior à baseline; api/notifications.ts foi tocado por #215/#232/#234 no intervalo, mas as linhas 397-434 (R01/R02/R21) permanecem idênticas
- **Quem destrava:** —
- **O que falta:** Nada de código pendente. Ressalva: busca pelos rótulos literais 'R04' e 'R08' em api/*.ts e api/_lib/*.ts não encontrou ocorrência (só aparecem R01, R02, R03, R07, R21 comentados) — a correção funcional parece coberta por finalize()/recordProviderAcceptance()/CustomerAuthContext, mas sem o doc original de 12/09 não é possível confirmar 1:1 o que R04 e R08 descreviam
- **Evidência:** api/notifications.ts:397-434 (R01,R02,R21 em finalize/tryFinalize/recordProviderAcceptance); src/context/CustomerAuthContext.tsx:37-39,94-100 (clearPersonalQuoteStorage ao trocar titular); termos buscados: 'R01','R02','R03','R04','R08' em api/*.ts e api/_lib/*.ts

### DV-356 — Doc R05 (12/09) afirma cron diário com lote único de 10 sem drenagem; hoje cron roda a cada 15 min e drena lotes até o deadline
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — vercel.json:8 ('*/15 * * * *') e o laço de drenagem em api/notifications.ts:679-712 já existiam idênticos em a9dab6d, mesmo com o arquivo tendo sido tocado por #215/#232/#234 em outros trechos
- **Quem destrava:** —
- **O que falta:** Nada no código; atualizar o documento histórico
- **Evidência:** vercel.json:8 '*/15 * * * *'; api/notifications.ts:679-712 (comentário 'Drena lotes sucessivos enquanto houver orçamento e backlog (Etapa 28)', laço 'while (Date.now() < deadline - MIN_TIME_PER_JOB_MS)'); git show a9dab6d dos dois arquivos tem o mesmo conteúdo nessas linhas

### DV-357 — Doc R07 (12/09) afirma ausência de webhooks de entrega/bounce; já existem desde antes de 20/11
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — api/notification-events-resend.ts, api/notification-events-whatsapp.ts e a migration 20260915150000 já existiam em a9dab6d; nenhum commit no intervalo a9dab6d..HEAD toca esses dois arquivos
- **Quem destrava:** —
- **O que falta:** Nada no código; atualizar o documento histórico
- **Evidência:** api/notification-events-resend.ts:13,69 (verifySvixSignature); api/notification-events-whatsapp.ts:9,79-140 (verifyMetaSignature, hub.verify_token); site-supabase/supabase/migrations/20260915150000_add_notification_delivery_events.sql; git log --oneline a9dab6d..HEAD -- api/notification-events-resend.ts api/notification-events-whatsapp.ts = vazio

### DV-358 — Lista de 'ausentes' do doc de 12/09 está defasada: UX59/60, UX65/LK43, LK10, LK28/29 e GR44 já tinham código antes de 20/11
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — nenhum dos arquivos citados (customerSelections.ts, briefing-assets.ts, HomePage.tsx trecho do card, kitBuilder.ts, App.tsx rota /montar-kit, .github/workflows/graphify.yml) aparece em git log a9dab6d..HEAD; já existiam em a9dab6d
- **Quem destrava:** —
- **O que falta:** Nada no código; atualizar/remover a lista de pendências do documento de 12/09
- **Evidência:** src/lib/customerSelections.ts:133-137 (setMySelectionArchived) + migration 20260922130000_add_customer_selections.sql; api/briefing-assets.ts; src/pages/HomePage.tsx:84-90 (card com <img src={product.imageUrl}>); src/lib/kitBuilder.ts + src/App.tsx:113 (/montar-kit); .github/workflows/graphify.yml:67,69 (npm run graph:compare)

### DV-360 — Doc lista wrappers graph:path/graph:explain como pendentes; já existem com testes dedicados
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — package.json (linhas dos wrappers graph:*) e tests/graphify-tools.node.mjs não aparecem no git log a9dab6d..HEAD; já existiam em a9dab6d
- **Quem destrava:** —
- **O que falta:** Nada no código; atualizar o documento histórico
- **Evidência:** package.json:73-74 ('graph:path', 'graph:explain') e 77-78 ('graph:db:query','graph:db:path'); tests/graphify-tools.node.mjs:47 (test 'path encontra menor caminho...') e :54 (test 'explain preserva fonte e confiança...')

### DV-364 — Doc (§4 R09) refere coleção onboarding com 'perfil=kits'; no código o parâmetro já é momento=onboarding&publico=colaboradores
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — src/lib/catalogLibrary.ts sem commits em a9dab6d..HEAD
- **Quem destrava:** —
- **O que falta:** Nada no código; a nota de 20/11 já registrava a remoção como fato ('removido'). Falta apenas que o documento-fonte de 11/09 pare de ser citado como estado atual (é histórico).
- **Evidência:** src/lib/catalogLibrary.ts:44 (href: '/catalogo?momento=onboarding&publico=colaboradores'); grep -rn 'perfil=kits' src/ = 0 ocorrências.

### DV-368 — Doc (§6) lista construtor de kits, anexos e múltiplas seleções por conta como ausentes; existem no código
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — src/pages/KitBuilderPage.tsx, api/briefing-assets.ts e as migrations citadas não mudaram em a9dab6d..HEAD (já existiam antes da baseline de 20/11)
- **Quem destrava:** —
- **O que falta:** Nada no código; a lista do §6 do documento de 11/09/2026 é histórica e deve deixar de ser citada como pendência atual.
- **Evidência:** src/App.tsx:33,114 (rota /montar-kit → KitBuilderPage); api/briefing-assets.ts:10 (bucket customer-briefing-assets); site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql e 20260922150000_add_private_briefing_assets.sql presentes no repo.

### DV-369 — Doc (§Lote A01) diz que o shell vem 'da origem pública canônica' (busca em rede); hoje é lido de arquivo gerado no build, sem rede
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — api/_lib/publicProductPage.ts e scripts/stage-app-shell.mjs sem commits em a9dab6d..HEAD
- **Quem destrava:** —
- **O que falta:** Nada no código; o próprio achado original já classifica como 'descrição desatualizada; defeito continua corrigido' — só o texto do documento precisa ser atualizado.
- **Evidência:** api/_lib/publicProductPage.ts:111-126 (loadAppShell lê api/_lib/app-shell.generated.html via readFile, sem fetch de rede); scripts/stage-app-shell.mjs:5 (grava esse arquivo no build).

### DV-370 — Doc (§2 A06) diz que ideaLandings.ts/catalogLibrary.ts ainda encaminham onboarding com perfil=kits; hoje usam momento=onboarding&publico=colaboradores
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — src/lib/ideaLandings.ts e src/lib/catalogLibrary.ts sem commits em a9dab6d..HEAD
- **Quem destrava:** —
- **O que falta:** Nada no código; o achado original já classifica a afirmação do documento como 'Falso hoje' — só corrigir o texto do documento de 11/09/2026.
- **Evidência:** src/lib/ideaLandings.ts:25 e src/lib/catalogLibrary.ts:44 (ambos '/catalogo?momento=onboarding&publico=colaboradores'); grep -rn 'perfil=kits' src/ = 0 ocorrências.

### DV-372 — Doc de 12/09 chamava a biblioteca de seleções salvas de 'seleção local'; hoje é biblioteca por conta com versionamento no backend
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: o código (src/lib/customerSelections.ts, src/components/SavedSelections.tsx) já existía antes de a9dab6d (ex.: commit 203a4a7 'seleções privadas e isolamento de Preview', anterior à base); a classificação de 'divergência aberta' já estava errada em 20/11
- **Quem destrava:** —
- **Evidência:** src/lib/customerSelections.ts:103-150 (saveMySelection/setMySelectionArchived/deleteMySelection via RPCs save_my_selection/set_my_selection_archived/delete_my_selection, com p_expected_version); src/components/SavedSelections.tsx:94,144,200-206 (salvar/cópia preservando versões/arquivar/excluir); consumido em src/pages/CustomerAccountPage.tsx:5,83; `git log --oneline a9dab6d -- src/lib/customerSelections.ts` mostra histórico anterior à base de 20/11

### DV-373 — Doc de 12/09 dizia que kits eram só 'SKU identificado como kit e coleção'; hoje existe configurador /montar-kit com composição versionada no banco
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: rota, src/lib/kitBuilder.ts e a migration já existiam antes de a9dab6d; a divergência já não valia em 20/11
- **Quem destrava:** —
- **Evidência:** src/App.tsx:33,114 (rota /montar-kit); src/lib/kitBuilder.ts (82 linhas); src/pages/KitBuilderPage.tsx:90-108; migration site-supabase/supabase/migrations/20260922160000_preserve_kit_composition.sql:5-17 (kit_group_id/kit_name_snapshot/kit_quantity_snapshot/units_per_kit_snapshot + check de aritmética); `git log --oneline a9dab6d -- src/lib/kitBuilder.ts` mostra histórico anterior à base

### DV-374 — Doc de 12/09 dizia que o logo do cliente só tinha 'campo sobre estado da identidade'; hoje há upload privado com validação de assinatura e remoção
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: src/lib/briefingAssets.ts e api/briefing-assets.ts já existiam antes de a9dab6d; a divergência já não valia em 20/11
- **Quem destrava:** —
- **Evidência:** src/lib/briefingAssets.ts:68,76-85,131-136 (upload/delete via RPCs create_my_briefing_asset/delete_my_briefing_asset); api/briefing-assets.ts:67-85 (validateStoredAsset: PDF em quarentena, assinatura de bytes checada); `git log --oneline a9dab6d -- api/briefing-assets.ts` mostra histórico anterior à base

### DV-377 — clearPersonalQuoteStorage não limpava quote-repeat — já corrigido (fe6a85e)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (a correção já estava presente em 20/11; sem alteração no lote a9dab6d..HEAD)
- **Quem destrava:** —
- **Evidência:** src/lib/personalDataReset.ts:3,24 (import { clearQuoteRepeat } from './quoteRepeat' e chamada clearQuoteRepeat() dentro de clearPersonalQuoteStorage)

### DV-378 — Rota com ID privado vazando em analytics — já corrigido com redactAnalyticsPathname
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (já presente em 20/11; sem alteração no lote)
- **Quem destrava:** —
- **Evidência:** src/lib/clientObservability.ts:2,14 (import { redactAnalyticsPathname } from './analytics' e route: redactAnalyticsPathname(window.location.pathname) dentro de reportClientError)

### DV-379 — Tipos gerados do Supabase não eram importados — já corrigido
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (já presente em 20/11; sem alteração no lote)
- **Quem destrava:** —
- **Evidência:** src/lib/siteSupabase.ts:9 (export const siteSupabase: SupabaseClient<Database> | null = ...); api/_lib/siteRpcContract.ts:1,3 (import type { Database } from '../../src/types/site-database.types.js' e type SiteFunctions = Database['public']['Functions'])

### DV-380 — Cobertura de EXPLAIN limitada a um plano — já corrigido, hoje são cinco planos testados
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (já presente em 20/11; sem alteração no lote)
- **Quem destrava:** —
- **Evidência:** site-supabase/supabase/tests/database/query_plans.test.sql:85-90 (função utilitária pg_temp.explain_plan_json) com chamadas em :96, :114, :125, :135 e :147 — cinco planos distintos testados

**299 confirmadas, ainda abertas** — tabela compacta (id, documento-fonte da divergência original, nota de 29/11):

| DV | O que falta | Quem |
| --- | --- | --- |
| DV-001 | Alinhar o documento: trocar o item do checklist (.github/pull_request_template.md:13) para citar o escopo real que bloqueia ("--omit=dev"), já que travar o escopo complet | ENG |
| DV-003 | Adicionar ao checklist (.github/pull_request_template.md:11-15) os dois itens que já são obrigatórios no CI: "agents:instructions:check quando a PR mexe em instrução de a | ENG |
| DV-004 | Corrigir docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:319 (linha NOVO-DOC-12): remover A-018 da lista de achados ainda abertos de AUDITORIA.md, já que o shell hoje | ENG |
| DV-005 | Migration aditiva que revogue (ou conceda deliberadamente, com comentário) o EXECUTE default do service_role em novas funções do schema public, e um caso em default_privi | ENG-REGRA8 |
| DV-010 | Reescrever PENDENCIAS.md:5 em tempo presente/passado definitivo ("já foi corrigido e mergeado em e7ebf1b; sem pendência"), em vez da fórmula condicional ("deixa de ser pe | ENG |
| DV-012 | Atualizar PLANO_100.md:5 para refletir que etapas já foram implementadas, ou marcar o documento como histórico/substituído (ele é de 24/09 e nunca foi revisado). | ENG |
| DV-014 | Corrigir a linha 319 do documento: A-018/E-019 está implementado (loadAppShell() lê o HTML do artefato empacotado no build, api/_lib/publicProductPage.ts:111-122 e vercel | ENG |
| DV-015 | Mover o `clearTimeout(timeout)` de api/sitemap.ts para depois de `await catalogResponse.json()` (como já é feito em publicProductPage.ts), igualando ao padrão que E-016 e | ENG |
| DV-016 | Restaurar ou reescrever as seções removidas (Verificações, Mapa técnico Graphify, Integração de dados, Entrega de solicitações — rotas /api/quote-requests e /api/contact- | ENG |
| DV-018 | Atualizar RELATORIO_CI.md para refletir que o npm audit --audit-level=high em escopo completo (com devDependencies) roda com continue-on-error e é só informativo; apenas  | ENG |
| DV-019 | Atualizar RELATORIO_CI.md:67 para registrar a faixa/lock atual do vite (evolução de dependência posterior ao relatório; não é entrega falsa). | ENG |
| DV-020 | Anotar em RELATORIO_CI.md que, após o relatório, uma exceção escopada (scripts/ai-context/**) desligou no-useless-assignment e outras regras — não contradiz a afirmação o | ENG |
| DV-021 | Corrigir só o texto do comentário: scripts/check-performance-budget.mjs:166 ainda diz 'O teto de 265 KiB' (o assertBudget em :197-201 aplica rawBytes(WORST_CASE ? 285 : 2 | ENG |
| DV-022 | Atualizar UX_AUDIT_REPORT.md:12, :20, :353-357 e a pendência 1 em :403 para dizer que o F05 foi resolvido pela PR #88, mergeada como 217f785 em 27/10. Ou marcar o relatór | ENG |
| DV-023 | Duas saídas: versionar em e2e/ a matriz 18 rotas × 360/768/1280 com checagem de overflow, h1/main e Axe; ou corrigir UX_AUDIT_REPORT.md:262-277 e :397 para dizer que foi  | ENG |
| DV-025 | Duas saídas: o dono decide ligar VITE_CUSTOMER_ADJUSTMENTS_ENABLED=true em produção na Vercel, depois de confirmar a migration 20260910130000_customer_adjustments_and_pre | DONO |
| DV-026 | Mesmo da conclusão original: marcar o documento como retrato histórico (ele já tem cabeçalho 'Data: 2026-10-05' e 'Base auditada: origin/main em 13c5238', mas o resumo ex | ENG |
| DV-027 | Atualizar analise-prs/RELATORIO_PRS.md:173 (hoje nessa linha, não na :149) para registrar que A-003/A-004/A-007/A-010 estão resolvidos em src/lib/useOccasionFavorites.ts. | ENG |
| DV-028 | Atualizar analise-prs/RELATORIO_PRS.md:163, :170, :180 e :181 (números de hoje). PF-01: código pronto (api/commercial-alerts.ts mais cron). PF-77: recibo db-verify-<sha>  | ENG |
| DV-029 | Corrigir analise-prs/RELATORIO_PRS.md:39, :105 e :153: o bump 7.0.2 (a39b813) foi desfeito depois, e 7bd1520 (#153) subiu de 5.9.3 para 6.0.3 por medição. Pela mensagem d | ENG |
| DV-030 | Ajustar o comentário em .github/CODEOWNERS:1-2 para 'o GitHub pede o review de @adm01-debug automaticamente; o merge não exige aprovação', alinhado ao AGENTS.md:63 e à pr | ENG-REGRA8 |
| DV-031 | Ajustar analise-prs/RELATORIO_PRS.md:14 para 'favoritos por conta com 24 testes Vitest (pgTAP: plan(22))' ou alinhar os números. | CONTEÚDO |
| DV-032 | Atualizar analise-prs/auditorias-anteriores.md:142 para refletir que F-01 foi corrigido em a8000ad, anterior ao próprio SHA auditado (cc133bd). | CONTEÚDO |
| DV-033 | Atualizar o doc:143 para refletir engines fixado em package.json:7-8 desde 211f991, ancestral de cc133bd. | CONTEÚDO |
| DV-034 | Atualizar doc:139 para refletir aria-label (ProductGallery.tsx:68) e role='group' + aria-label (linhas 80-81), presentes desde f7022c4, ancestral de cc133bd. | CONTEÚDO |
| DV-035 | Atualizar doc:141 para refletir a limpeza completa em CustomerAuthContext.tsx (linha 38 no onAuthStateChange e linhas 80-101 no signOut, que limpa ANTES do round-trip de  | CONTEÚDO |
| DV-036 | Atualizar doc:137 (e §4/§5.1/Resumo) para refletir o estado atual de useOccasionFavorites.ts (intents versionados, reconcileConfirmedFavorites, listener de 'storage' entr | CONTEÚDO |
| DV-037 | Atualizar doc:78 e :153 para refletir que `eslint --report-unused-disable-directives` não produz saída nos 3 arquivos citados e que strict=true está confirmado em ambos o | CONTEÚDO |
| DV-038 | Atualizar doc:138 para citar as linhas atuais (App.tsx:104; smoke-deployment.mjs:113-115) e deixar explícito que, se o 404 ainda ocorrer em produção, é configuração remot | CONTEÚDO |
| DV-039 | Corrigir doc:43 e :235 para a contagem real da tabela (27 fontes listadas: 20 com ✅, 7 com ⚠️) ou explicar que '57' é um universo maior não detalhado na tabela. | CONTEÚDO |
| DV-040 | Atualizar doc:237 para distinguir o bloqueador histórico (VERCEL_TOKEN inválido no SHA cc133bd) de 'o código do release está pronto hoje'; confirmar separadamente, via Ve | CONTEÚDO |
| DV-041 | Atualizar analise-prs/auditorias-anteriores.md:126, :144 e o resumo em :238 (segui vendo 'NÃO INICIADO' no HEAD atual). Continua faltando de fato só o alerta de pedido de | ENG |
| DV-042 | Corrigir analise-prs/baseline/ci-checks.md:5 para '12 arquivos no SHA b1931198' ou atualizar o baseline para os 15 de hoje | ENG |
| DV-043 | Corrigir analise-prs/baseline/ci-checks.md:16: o check é o job `cross-browser` de .github/workflows/quality.yml:147 e roda só Firefox e WebKit. O Chromium (desktop e mobi | ENG |
| DV-044 | Corrigir analise-prs/baseline/ci-checks.md:9: release.yml:53 lista os 4 checks que o release espera no commit de main depois do push. O que impede o merge é a proteção de | ENG |
| DV-045 | Reescrever analise-prs/baseline/ci-checks.md:14. O job reconstrói o grafo (graph:build) e valida integridade e metadados (graph:check strict) e o benchmark. Em PR, também | ENG |
| DV-046 | Atualizar analise-prs/baseline/ci-checks.md:15 para 77 migrations e 38 pgTAP, ou remover o número fixo e dizer 'todas as migrations em site-supabase/supabase/migrations'. | ENG |
| DV-047 | Corrigir ci-checks.md:20 para 'lista branches sem commit há mais de 60 dias, sem apagar nem rotular'. Renomear o workflow e o job (e tirar o `contents: write` que não é u | ENG |
| DV-048 | Corrigir ci-checks.md:33 para 'hora em hora'. Renomear contexto.yml:11 é mudança de workflow (regra 8). Os textos de AGENTS.md e docs/agentes/contexto-agentes.md que dize | ENG |
| DV-049 | Atualizar analise-prs/decisoes.md:27: tree_sitter_sql foi para 0.3.13 em e08af2a (#147) e actions/github-script foi para v9.0.0 em todas as ocorrências em 401487f (#152) | ENG |
| DV-050 | Corrigir analise-prs/decisoes.md:54 (D-07) para '12 workflows no SHA b1931198' ou para os 15 atuais | ENG |
| DV-054 | Duas saídas: rebaixar F-103 para PARCIAL no CSV, como F-50; ou implementar diversificação global (no servidor/consulta) e aplicá-la à vitrine da home. | ENG |
| DV-056 | Reescrever docs/RUNBOOK_RELEASE.md:39-41: o workflow promove de volta o deployment anterior e o alias git-main sozinho, e confere READY. Deixar o rollback manual só como  | ENG |
| DV-058 | Atualizar a descrição de F-53 em analise-prs/funcionalidades.csv: o e2e de recarga e multi-aba existe; faltam o limite de 100 e o modo offline. | ENG |
| DV-059 | Código: aplicar em src/pages/QuotePage.tsx:541 a mesma confirmação de QuoteDrawer.tsx:276-280. Documento: corrigir F-44 no CSV, que hoje diz que nenhum dos dois confirma, | ENG |
| DV-060 | Atualizar F-96 em analise-prs/funcionalidades.csv: tirar 'Automacao nao le .graphifyignore' e deixar só o que ainda falta ('mapa banco sem RPCs', se ainda for verdade; nã | ENG |
| DV-061 | Alinhar o documento: o CSV não declara que F-n corresponde a PF-n, mas F-01..F-95 seguem essa convenção. Falta uma nota em analise-prs/ ou na coluna explicando que, de F- | ENG |
| DV-062 | Atualizar analise-prs/regras-de-negocio.md:25: RN-CAT-10 passa a resolvida e cita src/lib/catalog.ts:262,302-323 | ENG |
| DV-063 | Atualizar analise-prs/regras-de-negocio.md:68: RN-AUTH-07 passa a resolvida e cita QuotePage.tsx:165-194 e os e2e | ENG |
| DV-064 | Atualizar analise-prs/regras-de-negocio.md:65: RN-AUTH-04 passa a resolvida (#183) | ENG |
| DV-065 | Atualizar analise-prs/regras-de-negocio.md:79: RN-NOT-02 passa a resolvida e cita api/notifications.ts:688-699 e 745-752 | ENG |
| DV-066 | Atualizar analise-prs/regras-de-negocio.md:91 para refletir MAX_RETENTION_PASSES=5 e TOTAL_TIME_BUDGET_MS=12 s | ENG |
| DV-067 | Atualizar analise-prs/regras-de-negocio.md:93: RN-FIN-04 passa a resolvida e cita release.yml:79-107 (#165, #251) | ENG |
| DV-068 | Atualizar analise-prs/regras-de-negocio.md:70: RN-AUTH-09 passa a resolvida (#161, migrations 20261117030000 e 20261117030100, ambas aplicadas) | ENG |
| DV-069 | Atualizar analise-prs/regras-de-negocio.md:43 para PARCIAL: orçamento e contato cobertos, ajuste pendente. O alerta de pedido de ajuste depende do merge da PR aberta #259 | ENG |
| DV-070 | Atualizar analise-prs/regras-de-negocio.md:39: tirar o vazamento na impressão da RN-ORC-08 (corrigido em fa7365b, #156) e manter só a nota de que grupos e links estão atr | ENG |
| DV-071 | Documento/UI: trocar 'A cópia pelo WhatsApp' por 'A confirmação pelo WhatsApp (nome, protocolo e empresa)' em src/pages/PrivacyPage.tsx:16. Código: ou esconder a caixa qu | ENG |
| DV-074 | Documento: acrescentar as 4 RNs a NOVO-DOC-09 e corrigir analise-prs/regras-de-negocio.md. RN-CAT-10 (:25) está resolvida: há prazo de leitura do catálogo. RN-AUTH-07 (:6 | ENG |
| DV-075 | Documento: corrigir PF-83 em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:193, porque o caminho do variant_id continua morto (RN-CAT-09 SUSPEITA segue válida). Cód | ENG |
| DV-076 | Documento: atualizar as referências em analise-prs/regras-de-negocio.md. A linha 20 cita ProductCard.tsx:43-49, hoje :57. A linha 83 cita QuotePage.tsx:457, hoje :609 (a  | ENG |
| DV-077 | Documento: anotar em docs/AUDITORIA_5_ESPECIALISTAS_20260922.md:36 que aquela foi uma execução pontual e que o gate atual é --audit-level=high --omit=dev, com uma segunda | ENG |
| DV-078 | Só documento: atualizar docs/AUDITORIA_5_ESPECIALISTAS_20260922.md:52 dizendo que a assinatura binária é verificada no servidor (api/briefing-assets.ts com fileSignatures | ENG |
| DV-079 | Conteúdo e código: o guia de voz (docs/GUIA_DE_VOZ.md:17) só admite 'Radar' em títulos editoriais, não em botões. Falta trocar os textos de ação: Layout.tsx:14 'Radar de  | CONTEÚDO |
| DV-080 | Código: incluir no smoke de scripts/smoke-deployment.mjs a rota /montar-kit (src/App.tsx:114), um /produto/:identifier real (src/App.tsx:116) e a API de seleção compartil | ENG |
| DV-081 | Nada no código. Documento é retrato datado de 22/09 (458 asserções em 23 arquivos); hoje são 38 arquivos .sql em site-supabase/supabase/tests/database (flat, sem subpasta | CONTEÚDO |
| DV-083 | Explicar no documento a diferença entre os 14 refs e os 10 da baseline. A diferença provável é o ref do 401, recuperado em #202, mais refs fora de refs/autosave: a guarda | ENG |
| DV-084 | Duas saídas. (a) Ligar `refs:orfaos` a um workflow agendado ou ao gate. O CI precisa buscar refs/autosave, e mexer em workflow exige aval do dono. (b) Corrigir o comentár | ENG-REGRA8 |
| DV-085 | Atualizar ou anotar docs/AUDIT_REPORT_20260908.md:30 com 28 s. O comentário no código explica o porquê: o servidor encerra em 24 s e o navegador espera mais 4 s de margem | ENG |
| DV-086 | Anotar docs/AUDIT_REPORT_20260908.md:41: a decisão foi revertida pela etapa 1 do plano de 17/09, e a home agora usa lazy() como as demais rotas. | ENG |
| DV-087 | Duas saídas. (a) Colocar JSON-LD estático (Organization/WebSite) no index.html ou servir '/' pelo pageShell. (b) Corrigir docs/AUDIT_REPORT_20260908.md:42: na home o JSON | ENG |
| DV-088 | Duas saídas. (a) Registrar no documento que a CSP foi aplicada em modo enforce com img-src https: genérico. (b) Seguir o plano: inventariar os hosts de imagem e adicionar | ENG |
| DV-089 | Nada no código. Relatório é retrato de 08/09. Marcar como histórico ou atualizar números (85 arquivos *.test.* no repo, 6 specs em e2e/). | CONTEÚDO |
| DV-090 | Depende do dono aprovar ou aplicar a view v_site_products_public no canônico. Depois disso, remover LEGACY_PRODUCT_RESOURCE e o recuo em 404, e tirar brand do contrato do | DONO |
| DV-092 | Acrescentar à tabela 'Registro exato dos demais scripts' (docs/AUTOMACAO_LOCAL.md:45-77) as 7 linhas: scripts/check-orphan-refs.mjs, scripts/validate-env-example.mjs, scr | ENG |
| DV-093 | Corrigir no doc (docs/AUTOMACAO_LOCAL.md:48,65,66,71) e nos campos reason de scripts/automation.config.json:107,235,243,299 o chamador real dos quatro scripts. Hoje cenar | ENG |
| DV-094 | Em docs/AUTOMACAO_LOCAL.md:47 e no reason de scripts/automation.config.json:99, trocar 'sem chamador literal' pelos importadores: scripts/generate-database-dictionary.mjs | ENG |
| DV-095 | Em docs/AUTOMACAO_LOCAL.md:73 e no reason de automation.config.json:307, acrescentar .github/workflows/quality.yml como chamador de validate-agent-instructions. Em :76 e  | ENG |
| DV-098 | Corrigir o código: sanitizeCustomerNextPath (src/lib/customerAccount.ts:225-231) precisa aceitar /definir-senha, ou o AuthConfirmPage/contexto de auth precisa tratar o ev | ENG |
| DV-099 | Duas saídas: (a) guarda de build em vite.config.ts ou script no gate que falhe se VITE_SITE_SUPABASE_PUBLISHABLE_KEY começar com sb_secret_ ou for JWT com role diferente  | ENG |
| DV-102 | Duas saídas: (a) erase_customer_data também cancela entregas request_kind='contact' dos contact_requests do titular, em migration aditiva (ENG-REGRA8); ou (b) o comentári | ENG-REGRA8 |
| DV-103 | Marcar a função como legada também no DATABASE_DICTIONARY.md:439 (hoje sem descrição) e, com aval, revogar o GRANT de site_api ou fazer drop dela em migration aditiva (EN | ENG-REGRA8 |
| DV-106 | Reescrever a seção 'Atendimento a pedido de apagamento' de docs/DATABASE_FUNCTION_CONTRACTS.md:126-140. Ela deve dizer que storagePathsToRemove é informativo, que os obje | ENG |
| DV-108 | Acrescentar claim_site_commercial_team_alerts na linha 40 de docs/DATABASE_FUNCTION_CONTRACTS.md. | ENG |
| DV-109 | Nos webhooks, tratar erro permanente da RPC (errcode 22023 invalid_notification_provider_event_input) como 2xx ou 4xx que encerra a reentrega, e manter 500 só para falha  | ENG |
| DV-110 | Trocar a referência em docs/DATABASE_FUNCTION_CONTRACTS.md:251 por site-supabase/supabase/tests/database/function_catalog_hygiene.test.sql. | ENG |
| DV-111 | Doc: em docs/DATABASE_FUNCTION_CONTRACTS.md:47, trocar `api/shared-selections.ts` por `api/_lib/sharedSelections.ts` (validação antes da RPC revoke_site_shared_selection, | ENG |
| DV-112 | Doc: em docs/DATABASE_FUNCTION_CONTRACTS.md:50 e :53, atualizar as referências de linha — finalize_site_storage_retention está hoje em api/retention.ts:190-196 (chamada d | ENG |
| DV-113 | Doc: em docs/DATABASE_FUNCTION_CONTRACTS.md:51, trocar 'n/a' por '503 (retention_unavailable, api/retention.ts:322)' e indicar que é chamada pelo cron api/retention.ts:19 | ENG |
| DV-114 | Doc: reescrever docs/DATABASE_FUNCTION_CONTRACTS.md:26 — as RPCs chamadas por src/lib/customerAccount.ts (get_my_quote_request(s), claim_my_quote_requests, request_my_quo | ENG |
| DV-116 | Doc: regenerar docs/DATABASE_INVENTORY_PRINCIPAL.md com list_tables do MCP SUPABASE - GESTÃO DE PRODUTOS (o canônico hoje tem 419 tabelas em public, o doc registra 397) e | ENG |
| DV-117 | Doc: em docs/DATABASE_PUBLIC_CONTRACT.md:7 e :45, incluir o 3º consumidor com recuo, api/_lib/publicProductPage.ts:52-53,96 (página de produto renderizada no servidor), p | ENG |
| DV-118 | Doc: em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:193 (PF-83), trocar `catalogValidation.ts:38-39,114-120` por `api/_lib/publicProductPage.ts:52-53,96`. | ENG |
| DV-119 | Código ou doc: ou retirar a leitura de variant_id dos swatches em api/_lib/catalogValidation.ts:38-40,114-115 (o caminho nunca casa com o contrato) e conciliar só por col | ENG |
| DV-120 | Hoje o estado está correto, mas nada no repo o vigia. Para alinhar: ou incluir no monitor diário uma checagem de reloptions e GRANTs de v_site_products_public no canônico | ENG-REGRA8 |
| DV-123 | Alinhar o documento: anotar que o gate obrigatório é `npm audit --audit-level=high --omit=dev`, mais um audit high informativo no escopo completo, e que vulnerabilidades  | ENG |
| DV-124 | Atualizar o documento (ou anotá-lo como histórico, superado por EXECUCAO_FECHAMENTO_TECNICO_20260922): a inspeção por assinatura e o diálogo de conflito estão implementad | ENG |
| DV-125 | Marcar a seção 'Validação executada' de docs/EXECUCAO_COMPLEMENTAR_20260922.md como fotografia de 22/09 ou atualizar as contagens (hoje: 36 testes Graphify, 16 testes do  | CONTEÚDO |
| DV-126 | Corrigir o documento para 'worker a cada 15 min (vercel.json)' ou anotar que 'diário' era o estado de 12/09. | ENG |
| DV-127 | Anotar no documento que 22.13.1 era o runtime de 12/09 e que o contrato atual é >=24.15.0 <25 (.nvmrc 24.15.0). | ENG |
| DV-129 | Rotular a seção 'Evidências locais de aceite' (docs/EXECUCAO_CORRECOES_20260912.md:52-57) como fotografia de 12/09 e apontar para o snapshot atual em docs/contexto; hoje  | CONTEÚDO |
| DV-130 | Corrigir docs/EXECUCAO_FECHAMENTO_TECNICO_20260922.md:13 para PNG/JPEG/WebP verificados por assinatura, PDF bloqueado até existir CDR/antimalware (migration 2026092716124 | ENG |
| DV-131 | Código: fazer occasionPreviews (api/_lib/curatedPagePreviews.ts) derivar título/descrição de uma fonte compartilhada com src/lib/commemorativeDates.ts (como já ocorre com | ENG |
| DV-132 | Doc: anotar em docs/EXECUCAO_FECHAMENTO_TECNICO_20260922.md:35 que o gate atual é high com --omit=dev (bloqueante) mais high no escopo completo (informativo), ou mudar a  | ENG |
| DV-133 | Decidir: incluir supportedCampaignYears() no sitemap (api/sitemap.ts:167-172) para indexar o ano seguinte, ou registrar no doc que o ano seguinte fica fora do sitemap de  | ENG |
| DV-136 | Doc: marcar docs/EXECUCAO_LOTE_FAVORITOS_20260924.md:15,43 como histórico (o teto de 261 KiB valia em 24/09). Teto atual confirmado em scripts/check-performance-budget.mj | ENG |
| DV-137 | Doc: atualizar docs/EXECUCAO_LOTE_FAVORITOS_20260924.md:57 citando .github/workflows/catalog-contract.yml e scripts/check-catalog-public-contract.mjs. Se ele está verde n | ENG |
| DV-138 | Doc: registrar em docs/EXECUCAO_LOTE_FAVORITOS_20260924.md:53 que a política vigente é rejeitar PDF até existir parser estrutural/CDR isolado. Aceitar PDF sanitizado cont | ENG |
| DV-139 | Doc: anotar em docs/EXECUCAO_PLANO_FECHAMENTO_20261001.md:65-66 que o código existe e que o bloqueio restante é ativar as variáveis/segredos na Vercel (RESEND_API_KEY, SI | DONO |
| DV-140 | Doc: atualizar docs/EXECUCAO_PLANO_FECHAMENTO_20261001.md:17,27 para dizer que a sonda varre o catálogo inteiro com cursor por id (páginas de 1000). Só falta ajustar o do | ENG |
| DV-141 | Atualizar a contagem no documento (linhas 13 e 24) para 11 testes ou marcar como registro histórico de 01/10; nenhuma mudança de código necessária. | ENG |
| DV-142 | Atualizar o documento (linha ~58, 'Dependências') para registrar que #81, #82 e #83 foram mergeados; a dependência em si está resolvida. | ENG |
| DV-143 | Ou publicar conteúdo de bastidores (material bloqueado por direitos, doc linhas 66-68) ou trocar a frase do rodapé para não prometer bastidores (texto de UI; decisão do d | CONTEÚDO |
| DV-144 | Atualizar docs/EXECUCAO_UX_20260910.md:54 dizendo que o envio existe no código e depende só das env remotas (RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_*); se estão config | ENG |
| DV-145 | Reusar a confirmação acessível da gaveta (QuoteDrawer) no botão de /orcamento, ou corrigir o documento para dizer que só a gaveta confirma. | ENG |
| DV-146 | Trocar 'carrinho' por 'Minha seleção'/'seleção deste navegador' no texto visível de SavedSelections.tsx:211. | ENG |
| DV-148 | Não renomear a migration (quebraria o ledger do release.yml); registrar no doc/em comentário de migration nova que 'preferences' não foi implementado, ou criar a funciona | ENG |
| DV-149 | Atualizar docs/EXECUCAO_UX_20260910.md:7 para 'Tendências' (novas-tendencias), mencionando o alias legado; código não precisa mudar. | ENG |
| DV-150 | Atualizar docs/EXECUCAO_VALIDACOES_UX_EDITORIAL_20260922.md:39 registrando a entrega de abd74e6 (#33) e que fica pendente só o menu fotográfico do cabeçalho (PF-48). | ENG |
| DV-151 | Ou o Marketing define dono e datas de revisão por coleção e engenharia substitui o spread de commonGovernance por valores por entrada em shared/catalogEditorial.ts, ou o  | CONTEÚDO |
| DV-152 | Corrigir o doc (ou anotar que é histórico): o gate bloqueante é high só no escopo de produção, e o escopo completo é informativo. Outra saída é baixar o gate para moderat | ENG |
| DV-153 | Atualizar o doc: o código existe e a migration site_api está aplicada. O que segue pendente é ativação remota (secrets e credenciais dos provedores na Vercel, entrega rea | ENG |
| DV-154 | Ou o teste sobe a seleção para um volume extenso real (por exemplo, perto do limite de 50 de MAX_SHARED_SELECTION_ITEMS) em e2e/smoke.spec.ts, ou o doc troca 'extensa' po | ENG |
| DV-155 | Busca insensível a acento de verdade: coluna ou view normalizada com unaccent no banco canônico (fora do escopo deste repo) ou gerar também a variante acentuada do termo. | ENG |
| DV-156 | Ou api/site-page.ts passa a enviar metadata.jsonLd para a página datas, já que pageShell.ts:54 suporta, ou o ItemList sai do componente para cumprir o guardrail. | ENG |
| DV-157 | Trocar o rótulo por 'Destaques' ou 'Sugestões' (o título do resultado já diz 'Destaques da curadoria' em CatalogPage.tsx:62) ou alimentar o perfil com uma janela real de  | ENG |
| DV-158 | Registrar no doc a decisão (3 itens, bandeja do catálogo) ou levar o comparador para a seleção/moodboard com limite de 4. Mudança visual pede mockup aprovado pelo dono. | DONO |
| DV-159 | Decidir se entram as opções imprensa/influenciadores e creator kit em CAMPAIGN_MOMENTS/CAMPAIGN_AUDIENCES e se o CampaignFinder vai para o topo de /catalogo, ou atualizar | DONO |
| DV-160 | Só alinhar o documento ao limite real de 1 a 50 itens. Divergência sem impacto funcional. | ENG |
| DV-161 | Uma de duas: corrigir o §12 do doc listando o que ficou de fora do P0, ou implementar: (1) sugestão de produto no autocomplete; (2) histórico recente salvo só no disposit | ENG |
| DV-162 | Dar a cada coleção seu próprio dono e suas datas de publicação, revisão e expiração (status, owner, publishedAt, reviewedAt, reviewDueAt), ou registrar no doc que a gover | CONTEÚDO |
| DV-163 | Em api/_lib/publicProductPage.ts:148, usar a marca do produto quando ela existir (o campo brand já está em src/types.ts:19) e omitir o campo quando não houver marca, em v | ENG |
| DV-164 | Atualizar docs/GEN_Z_RESEARCH.md (linhas 100, 107 e hipótese 1 na linha 138) para 'Minha seleção', ou trocar o rótulo na UI (troca de texto visível exige mockup aprovado  | ENG |
| DV-165 | Corrigir docs/GEN_Z_RESEARCH.md:130 para system-ui no corpo, ou carregar Inter de fato no corpo (mudança visual: exige mockup aprovado) | ENG |
| DV-166 | Atualizar docs/GEN_Z_RESEARCH.md (linhas 42 e 140) para os atalhos reais (Ideias de onboarding, Wearables, Tech útil, Menor impacto), ou restaurar o atalho de kits | ENG |
| DV-167 | Uma de duas: renomear os rótulos para refletir curadoria e novidade (sem prometer sinal de uso), ou alimentar esses rótulos com dado real de uso (analytics). Troca de tex | ENG |
| DV-168 | Atualizar docs/GEN_Z_RESEARCH.md §11 (linhas 144-156) dizendo que o analytics já existe (src/lib/analytics.ts com ALLOWED_PROPERTIES). O código está certo | ENG |
| DV-169 | Alinhar GOVERNANCA_FECHAMENTO.md:5,18 com a prática real: ou o CSV incorpora as reconciliações da auditoria de 24/11 (UX58 → PARCIAL-VALIDAÇÃO, LK44 → resolvida, docs/aud | ENG |
| DV-170 | Uma de duas: (1) pôr no .github/pull_request_template.md um item 'linha do ledger atualizada / npm run ledger:check' e validar natureza_pendencia contra um conjunto fecha | ENG-REGRA8 |
| DV-171 | Uma de duas saídas. (a) Código: em scripts/validate-closure-ledger.mjs, quando estado_revisado === 'I', exigir que fontes inclua um teste (tests/** ou *.test.*) e que con | ENG |
| DV-172 | Documento: atualizar a linha GR30 em docs/GOVERNANCA_FECHAMENTO.md:32 e a linha GR30 da matriz (docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:181) para registrar a exceção:  | DONO |
| DV-173 | Documento: em docs/GRAPHIFY.md:80, deixar claro que o corpus SQL entrou só na avaliação manual da 0.9.105 e não no comando npm run graph:benchmark. Alternativa no código: | ENG |
| DV-174 | Uma de duas saídas. (a) Documento: em docs/GRAPHIFY.md:27, trocar 'ambiente' por 'versão do CLI, raiz e hooks nativos'. (b) Código: fazer doctor() checar import tree_sitt | ENG |
| DV-175 | Documento: em docs/GRAPHIFY.md:76, citar .claude/hooks/session-start.sh, que instala o Graphify e roda o build de forma assíncrona quando CLAUDE_CODE_REMOTE=true. É omiss | ENG |
| DV-178 | Uma de duas saídas. (a) Documento: em docs/GRAPHIFY_09105_EVALUATION_20261117.md, dizer que a garantia vem do --code-only, e que as flags automation.* de .graphify.projec | ENG |
| DV-180 | Documento: pôr no topo de docs/GRAPHIFY_0968_EVALUATION_20261005.md um aviso de que o documento é histórico e de que o pin vigente (0.9.105) vem de docs/GRAPHIFY_09105_EV | ENG |
| DV-181 | Registrar formalmente em docs/GRAPHIFY.md ou ao fim de docs/GRAPHIFY_0968_EVALUATION_20261005.md que o critério 1 foi dispensado pelas avaliações 0.9.94/0.9.105, já que o | ENG |
| DV-183 | Atualizar o JSDoc de scripts/graphify-quality.mjs:196 para não citar a versão 0.9.48 (por exemplo, 'missed by the native Graphify extractor'). Só comentário, sem efeito f | ENG |
| DV-188 | Escolher uma única fonte de verdade: remover ciArtifactRetentionDays de .graphify.project.json (ENG) ou fazer .github/workflows/graphify.yml ler a chave (mexe em workflow | ENG |
| DV-189 | Duas saídas: trocar o rótulo do menu para 'Catálogo' em src/components/Layout.tsx:14 e :216 (rótulo visível, pede aval do dono), ou o dono atualizar docs/GUIA_DE_VOZ.md:9 | DONO |
| DV-190 | Duas saídas: trocar os rótulos em src/pages/QuotePage.tsx:611 e src/components/QuoteDrawer.tsx:267 para 'Solicitar orçamento' e ajustar src/pages/QuotePage.context.test.t | DONO |
| DV-191 | Trocar o texto dos botões e ações pela ação que acontece (ex.: 'Abrir catálogo', 'Filtrar produtos'), ou registrar no guia que 'radar' é permitido em CTA. Afeta HomePage. | CONTEÚDO |
| DV-192 | Restaurar a frase exata com '!' em commemorativeDates.ts:167, e revisar os conceitos que modificam frases aprovadas: :87 'Entender para atender — e surpreender no detalhe | CONTEÚDO |
| DV-193 | Registrar 'Gift Lovers by Promo' em docs/GUIA_DE_VOZ.md (frases e assinaturas da marca), com quem aprovou e onde usar, ou remover a assinatura do site. | CONTEÚDO |
| DV-194 | Duas opções. (a) Mostrar o estado 'entregue' vindo dos webhooks no histórico do cliente (Meus orçamentos), já que a tela de sucesso é síncrona e não pode saber da entrega | ENG |
| DV-196 | Renomear o rótulo de curadoria para algo que não indique popularidade (ex.: 'Destaques da curadoria', já usado em CatalogPage.tsx:62) em src/lib/catalogFilters.ts:10 e sr | ENG |
| DV-197 | Duas opções. (a) Subir .brand-manifesto para logo após o hero e ajustar o e2e para exigir essa posição; é mudança visual e precisa de mockup aprovado. (b) O dono aceitar  | DONO |
| DV-198 | Unificar as três explicações da jornada (signal-strip, campaign-lab e process-section) em uma só e dar a cada seção uma dúvida distinta. É mudança visual e de conteúdo: p | DONO |
| DV-199 | Adicionar ao navItems do cabeçalho uma entrada de soluções e campanhas que leve a /ideias/* (ou a /#solucoes). Mudança visual de navegação: precisa de mockup aprovado. | DONO |
| DV-200 | Atualizar docs/LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md:72. O código está pronto (outbox + cron + webhooks); a ativação em produção depende das chaves RESEND/WHATSAPP  | ENG |
| DV-201 | Curar e cadastrar modelos por intenção (onboarding, evento etc.) com produtos reais e substituíveis em src/lib/kitBuilder.ts, ou registrar no plano que a etapa 27 ficou r | CONTEÚDO |
| DV-207 | O Marketing precisa revisar cada coleção e registrar owner, reviewedAt e reviewDueAt reais por entrada em shared/catalogEditorial.ts. Até lá, rebaixar UX83 e LK15 no CSV  | CONTEÚDO |
| DV-208 | 1) Reescrever docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:71 (UX70): remover 'não gera notificação ao comercial' — o alerta existe (webhook ou e-mail, cron de 5 min). 2) A | ENG-REGRA8 |
| DV-209 | Trocar no CSV:35 '20 julgamentos' por 'pelo menos 30 (hoje 33)'; o estado P continua, pela homologação comercial. | ENG |
| DV-211 | Corrigir no CSV a linha GR23 para 1600 tokens (valor de queryTokenBudget) e atualizar commit_auditado; rodar npm run ledger:check. | ENG |
| DV-212 | Remover o número absoluto ou marcá-lo como instantâneo datado com o commit, nas linhas GR13 e GR08 do CSV; ou trocar por referência a graph:status. | ENG |
| DV-213 | Duas saídas: (a) rebaixar UX12, UX14 e UX19 para P no CSV, citando PF-62, PF-116 e PF-114; (b) corrigir o código: separar a mensagem de produto não encontrado (sem 'O cat | ENG |
| DV-214 | Rebaixar GR03, GR11 e GR38 para P, ou implementar: verificação de Python/tree_sitter_sql no doctor(), métricas do benchmark além do acerto (custo em tokens e latência), e | ENG |
| DV-216 | Em docs/MATRIZ_INDEX.md:72, registrar que os dois defeitos foram corrigidos em f6afbd0/8b9afc0, com testes em src/lib/useOccasionFavorites.test.tsx. A própria linha 11 já | ENG |
| DV-218 | Corrigir docs/MATRIZ_INDEX.md:66 para dizer que só as fontes do CSV são validadas (npm run ledger:check), ou fazer o validate-closure-ledger.mjs também checar os links e  | ENG |
| DV-219 | Renomear o teste e as variáveis dispositivoA/B para 'aba' em e2e/concurrency.spec.ts:69-73. O próprio comentário das linhas 74-76 já admite que é entre abas. | ENG |
| DV-223 | Atualizar o CSV ou marcá-lo no topo como superado pela matriz de fechamento reconciliada (docs/MATRIZ_INDEX.md, reconciliação de 22/11). Hoje ele continua com UX53/UX88/L | ENG |
| DV-224 | Atualizar as linhas UX06/07/45/46/63/64/67/76/78/79, LK23/42 e AC10/22/23/29 do CSV, ou declará-lo histórico no topo. | ENG |
| DV-225 | Corrigir no CSV GR06 (0.9.105), GR23 (1600), GR13 (2219/6331, número que muda a cada rebuild) e UX98 (77 migrations), ou marcar o CSV como histórico. | ENG |
| DV-226 | Duas saídas: (a) o Marketing define dono, data de revisão e validade por coleção, e a engenharia troca o spread comum por valores próprios em shared/catalogEditorial.ts;  | CONTEÚDO |
| DV-227 | Em src/pages/CustomerQuotePage.tsx, no efeito de repeatConfirmationOpen (linhas 96-121), salvar e restaurar document.body.style.overflow = 'hidden', como já fazem QuoteDr | ENG |
| DV-228 | Marcar o CSV de 11/09 como histórico e superado, ou atualizá-lo. Ele continua com LK10=N (a matriz de fechamento já passou para I em 22/11), UX63 'não compara com data at | ENG |
| DV-229 | Atualizar UX57/LK37 no CSV de 11/09 (limite 50) ou marcá-lo como histórico. | ENG |
| DV-230 | O mesmo do DV-226: o Marketing define dono, revisão e validade por coleção, aplicados em shared/catalogEditorial.ts, ou os documentos assumem que a governança é coletiva. | CONTEÚDO |
| DV-231 | Código: levar os inputs de kit para o modelo rascunho + commit no blur, como já é na ficha e no item avulso (KitBuilderPage 'Quantidade de kits' e 'Un. por kit'; input de | ENG |
| DV-232 | Documento: atualizar GR06 na matriz para 0.9.105, ou marcar a matriz como histórica. | ENG |
| DV-234 | Documento: atualizar UX46/LK23 na matriz 0912. A ficha está corrigida e o resíduo está só nos kits (ver DV-231). | ENG |
| DV-235 | Documento: reclassificar UX45 na matriz 0912 (o motivo A03 já não vale). | ENG |
| DV-236 | Documento: tirar o motivo 'impõem perfil=kits' de UX24/UX32/UX83/LK14/LK20/LK36. O restante do motivo (relevância comercial julgada) continua pendente. | ENG |
| DV-237 | Documento: reclassificar LK27/LK28/LK29 na matriz 0912 com evidência de código. | ENG |
| DV-238 | Documento: reclassificar LK26/LK30 na matriz 0912 com base no contrato e no pgTAP. Antes, conferir se a palavra 'versionada' pede mais que a composição persistida e valid | ENG |
| DV-239 | Documento: reclassificar UX65/LK43 na matriz 0912. | ENG |
| DV-240 | Documento: reclassificar UX53/UX59/UX60 na matriz 0912. Antes, confirmar se a sincronização após login (UX59) vai além de salvar e listar por conta. | ENG |
| DV-241 | Atualizar as linhas UX68/LK45/UX69 da matriz (ou marcá-la como histórica) para dizer que o worker existe e que o que falta é configuração remota (RESEND_API_KEY, número/t | ENG |
| DV-243 | Trocar 'limite de oito' / 'oito itens' por 50 na coluna evidencia_documental_anterior das linhas UX57 e LK37, ou marcar a coluna como histórica. A observação de 12/09 já  | ENG |
| DV-244 | Atualizar a evidência anterior de UX62 na matriz: o escopo passou a ser obrigatório quando há faixa diferente de 'a-definir', e a faixa passou a ser obrigatória quando há | ENG |
| DV-245 | Corrigir a evidência anterior de UX99 na matriz: o webServer do Playwright já faz o build com VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED=true e outras flags. | ENG |
| DV-246 | Atualizar as evidências anteriores de AC28 e UX92 na matriz para dizer que o pathname é redigido. A observação de 12/09 em UX92 já menciona a redação. | ENG |
| DV-247 | Reclassificar LK10 na matriz: os cards têm foto de produto da própria categoria, com o ícone como selo. O estado deve ser revisto para P ou I depois da validação visual. | ENG |
| DV-248 | Reclassificar GR21, GR40 e GR44 na matriz: os comandos graph:path, explain, benchmark e compare existem e o workflow gera BASE_HEAD_REPORT. Se ainda faltar o critério de  | ENG |
| DV-249 | Atualizar a versão citada em GR06 na matriz para 0.9.105, ou apontar para .graphify.project.json como fonte da versão. | ENG |
| DV-251 | Duas correções possíveis. (1) Conteúdo: o Marketing define responsável, data de revisão e validade de cada coleção, e esses valores substituem o spread de commonGovernanc | CONTEÚDO |
| DV-252 | Atualizar docs/MATRIZ_RISCO_CAMADA_TESTE.md:13-18 para node 27, unitário 59, serverless 23, pgTAP 38 — ou trocar os números fixos por comando que os conta. | ENG |
| DV-253 | Corrigir docs/MATRIZ_RISCO_CAMADA_TESTE.md:17 e o parágrafo da :5 para 6 arquivos: briefing-upload, concurrency, favorites, journey, product-detail e smoke. | ENG |
| DV-254 | Corrigir docs/MATRIZ_RISCO_CAMADA_TESTE.md:18 para 30 scripts test:*, ou remover o número fixo. | ENG |
| DV-255 | Em docs/MATRIZ_RISCO_CAMADA_TESTE.md:34, trocar 'nenhum e2e' por e2e/briefing-upload.spec.ts e marcar o vazio como '—'. Remover o vazio nº 1 de :47-51. | ENG |
| DV-256 | Remover as ressalvas 'até #199 entrar…' e 'até #201 entrar…' da coluna Vazio em docs/MATRIZ_RISCO_CAMADA_TESTE.md:36-37 e marcar '—'. | ENG |
| DV-257 | Reescrever docs/MATRIZ_RISCO_CAMADA_TESTE.md:44-60: (1) remover o vazio do anexo, coberto por e2e/briefing-upload.spec.ts; (2) manter cross-browser só no CI; (3) distingu | ENG |
| DV-258 | Ajustar docs/MATRIZ_RISCO_CAMADA_TESTE.md:59-60 para descrever o comportamento real. Sem OPERATIONS_ALERT_WEBHOOK_URL, sendOperationalAlert retorna false sem logar. O úni | ENG |
| DV-260 | Reclassificar CA026/NOVO-CA-15 em docs/audits/planejado-x-implementado-20261120/06-plano-fechamento-100-e-carnegie-100.md:9. Remover o 'grep = 0' e registrar que a frase  | ENG |
| DV-261 | Atualizar o documento: trocar o estado da linha 5 por um estado real (etapas já entregues x pendentes) e a linha 43 (PR 92 'aberto na consulta'), apontando para o código  | ENG |
| DV-264 | Decidir e aprovar um mockup de feedback não modal (toast ou contador) para a adição; depois trocar o setDrawerOpen(true) do addProduct. Outra saída é registrar no plano q | DONO |
| DV-265 | Definir a regra da quantidade inicial (mínimo do produto, campo vazio ou estimativa a partir da escala do briefing). Depois ajustar defaultQuoteQuantity e o useState(100) | DONO |
| DV-267 | Aprovar um texto qualificado (por exemplo, explicar que a proposta depende da confirmação do time comercial) e trocar as duas frases. | CONTEÚDO |
| DV-268 | O dono decide se o telefone é obrigatório ou opcional nos dois fluxos; depois alinhar QuotePage (validação e rótulo '*') ou ConversationForm, além do plano. | DONO |
| DV-269 | Trocar a mensagem de timeout em src/lib/http.ts (linhas 87, 106 e 107, onde a string é comparada) por um texto de recebimento incerto, por exemplo 'Não conseguimos confir | ENG |
| DV-270 | Atualizar docs/PLANO_CORRECOES_50_ETAPAS_20260913.md:100-102 para registrar que a flag foi aplicada (tsconfig.app.json:11, tsconfig.node.json:6) e que o aceite foi cumpri | ENG |
| DV-271 | Documento: trocar a frase de :769 por um status real (Fases 1-3 executadas em 14-15/09; Fases 4-7 conforme o caso) ou marcá-la como texto original do plano. | ENG |
| DV-272 | Código (texto de UI): em src/pages/PrivacyPage.tsx:20, trocar 'A cópia pelo WhatsApp' por 'A confirmação pelo WhatsApp (nome, protocolo e empresa)', alinhando com o formu | ENG |
| DV-273 | Documento: na Etapa 9, registrar que o contrato ficou dividido (storage em personalDataReset.ts; estado React no efeito de identityEpoch do QuotePage). Ou código: criar u | ENG |
| DV-274 | Documento: na Etapa 24 (:392), registrar que a relação está codificada em tests/api/maxDuration.test.ts, já que vercel.json não aceita comentário. | ENG |
| DV-275 | Documento: atualizar a Etapa 2 (:44) para ESLint 10 e eslint-plugin-jsx-a11y-x, com o motivo da troca. A função é equivalente. | ENG |
| DV-276 | Código ou documento: fazer a onda (c), TypeScript 7 isolado em PR próprio depois da Etapa 4, ou registrar no plano que a onda (c) segue pendente ou adiada. | ENG |
| DV-277 | Documento: atualizar a evidência da Etapa 36 (:552) para a faixa atual, ou trocar a versão fixa por uma referência ao package.json. | ENG |
| DV-278 | Código: criar o E2E (b), troca direta de titular A→B sem logout, em e2e/smoke.spec.ts perto de :865-998. Ou documento: tirar 'concluída' do cabeçalho da Fase 1 (:148) enq | ENG |
| DV-279 | Código: create_site_quote_request passa a devolver o 'protocol' (migration aditiva, regra 8). parseLeadPersistenceResponse (api/_lib/siteDatabase.ts:112-118) e api/quote- | ENG-REGRA8 |
| DV-280 | Código (texto de UI): em src/pages/CustomerAccountPage.tsx:89, trocar o exemplo do placeholder para um formato que casa (ex.: 'PB26' ou 'PB260000123'). Opcional: ignorar  | ENG |
| DV-281 | Corrigir o documento: a Etapa 25 (linha 737) e o checklist mestre (linha 1340) devem dizer que site_api foi criada com BYPASSRLS e grants diretos de tabela, como decisão  | ENG |
| DV-282 | Duas saídas: corrigir a linha 858 do doc para 'buckets com updated_at > 30 dias purgados pela retenção diária', ou criar uma migration aditiva com o intervalo de 24 h, qu | ENG |
| DV-283 | Corrigir o doc nas linhas 1133-1140 para limiar de 45 min (2700 s), leitura única, com exhaustedCount e uncertainCount como gatilhos. A alternativa é implementar as duas  | ENG |
| DV-285 | Corrigir a linha 1340 do checklist mestre, tirando a 28 de 'implementadas' e marcando-a como 'formalmente adiada / risco aceito'. Isso já consta no próprio resumo (:1348- | ENG |
| DV-286 | Corrigir o checklist mestre (:1341) para '32 parcial: evento erased não implementado', como já diz a própria etapa (:915). A alternativa é implementar 'erased' no check d | ENG |
| DV-287 | Ajustar docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1334 de '(execução na branch fix/supabase-ledger-ordering, PR #11)' para 'PRs #11–#14 (branch fix/supabase-le | CONTEÚDO |
| DV-288 | Atualizar a Etapa 49 no doc: a linha 1299 deve trocar 'docs/runbooks/' por 'docs/RUNBOOK_*.md', e as linhas 1309-1310 devem marcar o restore como coberto por docs/RUNBOOK | ENG |
| DV-289 | Acrescentar nota no doc (:1392 e :1471) de que o pin 9.39.5 foi superado: eslint ^10.15.0, @eslint/js 10.0.1 e troca de eslint-plugin-jsx-a11y por eslint-plugin-jsx-a11y- | ENG |
| DV-290 | Antes de executar a Etapa 43, trocar o baseline da sonda (scripts/check-catalog-public-contract.mjs:378,381) para v_site_products_public ou outra fonte que continue acess | ENG |
| DV-292 | Documento: desmarcar/corrigir o item de PLANO_..._20260917.md:430-431 (README não tem a seção sobre o audit) e registrar que só o escopo --omit=dev bloqueia. Ou então rec | ENG |
| DV-293 | Documento: atualizar o sumário (PLANO_..._20260917.md:118) e o diagnóstico da Etapa 7 (:374) para ESLint 10 / @eslint/js 10.0.1 / eslint-plugin-jsx-a11y-x, e marcar a eta | ENG |
| DV-294 | Documento: atualizar PLANO_..._20260917.md:119 e :398 para typescript ^6.0.3. A avaliação do TypeScript 7 continua sem existir (pendência real da etapa) | ENG |
| DV-295 | Documento: atualizar PLANO_..._20260917.md:119-120 ('37 ... nenhum artefato') para citar catalog-contract.yml + scripts/check-catalog-public-contract.mjs + tests/catalog- | ENG |
| DV-296 | Decidir e alinhar: ou o código passa a apagar arquivos do Storage com outra credencial (ex.: JWT com papel que tenha permissão no Storage), ou o checklist de PLANO_..._20 | ENG-REGRA8 |
| DV-297 | Documento: atualizar PLANO_..._20260917.md:90 para citar o lembrete trimestral. Código (workflow, regra 8): incluir no checklist os segredos do site (SITE_SUPABASE_SECRET | ENG-REGRA8 |
| DV-300 | Só cosmético no documento: trocar 'as 14 tabelas' em PLANO_..._20260917.md:591 por 'todas as tabelas de site_private (varredura dinâmica)'. Não afeta o código | ENG |
| DV-302 | Atualizar o texto da Etapa 03 (docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260924.md:68-69) para Node 24.15.0 / npm 11.17.0, ou marcar como histórico | ENG |
| DV-303 | No catch da promoção (src/lib/useOccasionFavorites.ts:291-299), detectar o erro 'occasion_favorite_limit_reached' vindo de enqueueRemoteWrite/setMyOccasionFavorite e most | ENG |
| DV-304 | Atualizar docs/EXECUCAO_LOTE_FAVORITOS_20260924.md:57 com nota de que o contrato foi entregue depois (catalog-contract.yml + check-catalog-public-contract.mjs, PR #83) | ENG |
| DV-305 | Corrigir 'etapa 40' para 'etapa 21' em docs/EXECUCAO_LOTE_FAVORITOS_20260924.md:57 | ENG |
| DV-307 | Trocar 'npx supabase@latest' por 'npx supabase@2.115.0' em package.json:61 (db:site:dry-run). O mesmo padrão '@latest' aparece no AGENTS.md (db push), que também pode ser | ENG |
| DV-309 | Registrar a decisão de liberação dos alertas comercial e operacional, ou atualizar a seção 'Limites' (docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:29) e a etapa 005 (:84- | DONO |
| DV-310 | Atualizar docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:11 dizendo que 'limitação antes de consultas ao catálogo' e 'classificação de sucesso do CI' foram atendidas (o cód | ENG |
| DV-311 | Ou o dono/conteúdo troca a frase do rodapé (por ex. 'Ideias e tendências nas nossas redes'), ou publica conteúdo de bastidores. A divergência é fraca: o bloco é um convit | CONTEÚDO |
| DV-312 | Ajustar o cabeçalho (linha 3) do docs/PLANO_GRAPHIFY_50_ETAPAS_20260911.md para 'concluída com exceções' e listar as abertas: GR18 (comunidades sem nome), GR06 (hashes e  | ENG |
| DV-313 | Duas saídas: subir graphify.local.json "pin" para 0.9.105 (e o fixture em scripts/graphify-local.unit.mjs:58,61,78,387), ou corrigir a auditoria 07:213 e docs/GRAPHIFY.md | ENG |
| DV-314 | Duas partes. (1) Fazer normalizeGraphReport incluir no topo do relatório generatedAt, graphifyVersion, commit e o aviso de defasagem, que já existem no project-meta. Tamb | ENG |
| DV-315 | Duas partes. (1) Classificar os selfLoops em recursão legítima ou erro de extração e medir a perda por colapso de nós em validateGraph ou no relatório. (2) Ou rebaixar GR | ENG |
| DV-317 | Marcar como diagnóstico histórico de 11/09 as linhas 17 e 25 do docs/PLANO_GRAPHIFY_50_ETAPAS_20260911.md, ou acrescentar uma nota de que os comandos existem hoje (packag | ENG |
| DV-318 | Duas saídas: remover a chave ciArtifactRetentionDays do .graphify.project.json, ou fazer graphify.yml ler o valor (ou um check validar que os dois batem). Mexer no workfl | ENG-REGRA8 |
| DV-320 | Criar julgamentos de relevância por SKU real, com resultados esperados e ordenados, e calcular P@5 e nDCG@10 contra o catálogo (views públicas), com baseline e limiares a | ENG |
| DV-321 | Alinhar o código ao real: remover 'pdf'\|'digital' do tipo CatalogCollectionFormat (nenhuma coleção usa) ou, se o plano era de produto, criar de fato uma coleção não-onlin | ENG |
| DV-322 | Atualizar a linha 3 do documento (ou nota por etapa) para refletir que parte do plano já foi implementada antes mesmo da publicação, no mesmo dia. | CONTEÚDO |
| DV-323 | Sanitizar a mensagem de erro do PostgREST antes de exibir ao usuário (não repassar detail?.message cru) em src/lib/catalog.ts, função rest(). | ENG |
| DV-324 | Definir e aplicar uma mensagem de confirmação única (sem o condicional 'quando disponível') para o envio do link/código de acesso. | ENG |
| DV-325 | Trocar a comparação por string literal por uma construção/helper (ex.: montar o valor esperado programaticamente) em src/lib/catalog.test.ts:187. | ENG |
| DV-326 | Atribuir responsável individual por coleção/entrada editorial em vez do owner genérico compartilhado (commonGovernance). | CONTEÚDO |
| DV-327 | Decidir e aplicar o rótulo final do item de menu, ou confirmar que 'Radar de produtos' é definitivo e encerrar o item no plano de UX. | CONTEÚDO |
| DV-328 | Atualizar o cabeçalho do documento (linhas 3-6) para refletir os 15 workflows e marcar as etapas já concluídas (o consolidado na linha 375 já registra isso, mas o cabeçal | CONTEÚDO |
| DV-329 | Remover ou marcar formalmente como rejeitada/obsoleta a etapa 32 no documento, para que nenhum agente a execute por engano (estado remoto hoje está correto: allowed_actio | CONTEÚDO |
| DV-330 | Implementar de fato a aplicação de label (ou abertura de issue) para as branches obsoletas listadas, ou, se a intenção é só relatório, renomear o job e remover as permiss | ENG-REGRA8 |
| DV-331 | Alinhar o documento à realidade do workflow (ele só lê check-runs já existentes via API e abre issue se a falha passar de 30%; não dispara nenhum outro workflow) ou imple | ENG-REGRA8 |
| DV-332 | No pre-commit (scripts/automation.mjs), chamar validate-migration-names.mjs e validate-error-catalog.mjs e avisar sobre site-supabase/** sem docs/DATABASE_*; no .github/p | ENG |
| DV-333 | Atualizar docs/RUNBOOK_RELEASE.md para descrever o passo automático 'Roll back when post-promotion validation fails' em vez de instruir uma ação manual do dono. | ENG |
| DV-334 | Reescrever o comentário do CODEOWNERS (hoje diz 'requer aprovação') para refletir que é só revisão solicitada automaticamente, sem bloqueio; ou, por decisão do dono, ativ | ENG-REGRA8 |
| DV-336 | Decidir: atualizar a etapa 11 do plano para os números atuais (documentados como intencionais no próprio comentário do workflow) ou substituir o loop de polling por workf | ENG-REGRA8 |
| DV-337 | Ajustar o documento para refletir a faixa real (150–420ms) ou reduzir as transições de imagem do produto, hover de categoria e consentimento de conversa para caber em 160 | CONTEÚDO |
| DV-338 | Risco não confirmado com leitor de tela real (NVDA/VoiceOver) sobre h2#featured-title em src/pages/HomePage.tsx:221. Para eliminar a divergência: ou confirmar por teste q | ENG |
| DV-340 | Acrescentar nota/addendum ao relatório indicando que vários itens (UX-01, 02, 03, 06, 08, 12, 14, 15, 16, 20, 25, 26, 27, 28) já foram endereçados em 2cd7b98/9cea6e1 (10/ | CONTEÚDO |
| DV-341 | Sanitizar a mensagem em src/lib/catalog.ts:311 (hoje `detail?.message \|\| ...`) antes de propagar para hooks.ts/CatalogError, em vez de repassar o texto técnico do PostgRE | ENG |
| DV-342 | Decisão do dono: manter os rótulos atuais e atualizar o relatório de UX, ou renomear para 'Novidades' em src/lib/catalogFilters.ts:11 e src/components/Layout.tsx:13,17 (m | DONO |
| DV-343 | scripts/soak-test-notification-queue.mjs precisa filtrar audience='customer' na contagem de seed (:95-108) e nas consultas finais (:168-178), pois o trigger agora insere  | ENG |
| DV-344 | Atualizar o fake psql em tests/soak-test-notification-queue.node.mjs (bloco que simula o insert em quote_requests, por volta das linhas 19-35) para gerar as 2-3 entregas  | ENG |
| DV-345 | scripts/soak-test-notification-queue.mjs:226-257 regenera docs/RELATORIO_SOAK_TEST_FILA_20260916.md inteiro via writeFileSync a cada execução; precisa preservar/anexar a  | ENG |
| DV-346 | Renomear o rótulo/contador em scripts/soak-test-notification-queue.mjs (linha de template '\| Esgotados (`failed`, 5 tentativas) \|', função isTerminalDelivery :85-90) para | ENG |
| DV-347 | Estender site_notification_queue_health() (ou criar função irmã) para cobrir audience='commercial_team' (requer migration — regra 8) e adicionar o alerta correspondente e | ENG-REGRA8 |
| DV-348 | Nenhuma ação de código: é inerente a qualquer commit de docs que descreve 'a base auditada' — o doc não pode citar seu próprio SHA antes de existir, então cita o pai. O m | — |
| DV-349 | Atualizar as linhas T24-06/T24-15 de docs/REVISAO_50_ETAPAS_20260928.md: o modelo já cancela o despacho de ação enfileirada após troca de conta (useOccasionFavorites.ts:2 | ENG |
| DV-350 | Atualizar a linha T24-21 de docs/REVISAO_50_ETAPAS_20260928.md (hoje 'N — workflows não contêm teste remoto cross-projeto'): .github/workflows/catalog-contract.yml roda d | ENG |
| DV-353 | Atualizar a contagem no documento ou, se o objetivo é conter o tamanho do arquivo, extrair componentes de src/pages/QuotePage.tsx (hoje 619 linhas, contra os 412 citados  | ENG |
| DV-354 | Unificar o nome do perfil 'destaques' entre src/lib/catalogFilters.ts:10 ('Em alta') e o título mostrado em src/pages/CatalogPage.tsx:62 ('Destaques da curadoria'), e dec | CONTEÚDO |
| DV-359 | Alinhar o texto da política (explicar que a mensagem de WhatsApp traz nome+protocolo+empresa, não o conteúdo do orçamento) ou expandir o template do WhatsApp para incluir | CONTEÚDO |
| DV-361 | Alinhar: ou ligar VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED (hoje=false em .env.example:38) por padrão, ou tratar o erro 'legacy_link_too_large' com mensagem específica e | ENG |
| DV-362 | Alinhar o documento (docs/REVISAO_IMPLEMENTACAO_ATUAL_20260911.md §4 R08): o bloqueio de rolagem existe e é o comportamento correto para o diálogo modal de duplicata; não | CONTEÚDO |
| DV-363 | Alinhar o documento: atualizar a citação de Node 22.x/22.13.1 para >=24.15.0 <25 (package.json:7-8) e 24.15.0 (quality.yml:34,164). Não há ação de código. | CONTEÚDO |
| DV-365 | Alinhar o documento: o comportamento atual (onChange grava rascunho; onBlur/Enter chama commitQuantityDraft) é intencional (evita re-render agressivo); não há ação de cód | — |
| DV-366 | Alinhar o documento: os campos extras (d=alternativa, c=cor legada, k/kn/kq/ku=composição de kit) são necessários para hidratar corretamente seleções com variante/kit e j | — |
| DV-367 | Alinhar o documento: a configuração atual (max-age=3600, must-revalidate) é deliberada para permitir atualização do script de preload sem esperar 1 ano de cache; confirma | DONO |
| DV-371 | Alinhar o documento: docs/REVISAO_IMPLEMENTACAO_ATUAL_20260912.md:130 continua escrito '14 arquivos de migration' e não tem data de atualização; quem corrige é CONTEÚDO/E | CONTEÚDO |
| DV-375 | Trocar o clamp síncrono por rascunho com validação em blur/Enter (padrão já usado na ficha pela correção A02), nos dois campos: 'Quantidade de kits' e 'Un. por kit' em sr | ENG |
| DV-376 | Para cada rota em htmlRoutes (scripts/smoke-deployment.mjs:94-101), ler o corpo (fetchWithRetry com readBody:true) e checar um marcador real da aplicação (ex.: `<div id=" | ENG |
| DV-381 | Pôr no topo do documento uma nota de que ele é histórico: hoje são ESLint ^10.15.0, @eslint/js 10.0.1 e TypeScript ^6.0.3. As linhas 7 e 8 da tabela (avaliação de ESLint  | ENG |
| DV-382 | Documento: trocar 'limpeza manual' por 'fila site_private.storage_deletion_queue'. O evento 'erased' na linha do tempo continua sem implementação e sem dispensa formal (P | DONO |
| DV-383 | Marcar no documento que a tabela das linhas 379-386 foi superada: o código existe e a matriz CSV já traz LK28/LK29/UX60/UX65 como I e LK27/UX59 como P. Faltam o aceite op | ENG |
| DV-384 | Ou ajustar o comentário e o runbook dizendo que o privilégio mínimo vale só para PostgREST e que o Storage segue com service_role, ou criar uma credencial de Storage rest | ENG-REGRA8 |
| DV-386 | Pôr no §3 e no parecer uma nota de estado: A01-A05 corrigidos em 7732232 (23/09) e 87fca6d (24/09), com testes de regressão. A linha 211 ('Nada foi corrigido automaticame | ENG |
| DV-387 | Atualizar a linha 'Integração de contratos' do §5 para citar .github/workflows/catalog-contract.yml. | ENG |
| DV-388 | Documento §5 (linhas 139 e 145) e linha LK43 do CSV: registrar que PDF fica em quarentena e é recusado antes de qualquer leitura (api/briefing-assets.ts:78-80), até exist | ENG |

**16 com outro estado** (PARCIAL/NÃO VERIFICADO/PARCIAL-VALIDAÇÃO):

| DV | Estado | O que falta | Quem |
| --- | --- | --- | --- |
| DV-009 | NÃO VERIFICADO | Checar no runbook de release/Vercel (MCP de produção, fora do alcance desta sessão) se os últimos smokes de release passaram no passo que valida /_vercel/insigh | — |
| DV-017 | PARCIAL | Não há erro factual a corrigir no código. Para remover a ambiguidade, o README poderia esclarecer que a persistência padrão é local ao navegador e que a versão  | ENG |
| DV-024 | PARCIAL | Mesmo da conclusão original: exportar/usar a checagem de canal de e-mail (configuredChannels, api/notifications.ts:386, hoje não exportada — só whatsappChannelC | ENG |
| DV-052 | PARCIAL | Atualizar a linha F-01 do CSV (analise-prs/funcionalidades.csv:2): hoje diz BLOQUEADA 90, 'falta somente COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN em producao'. Confir | ENG |
| DV-072 | PARCIAL | Código: aplicar em api/_lib/leadHandler.ts:137 a mesma checagem que whatsappChannelConfigured() já faz ali, mas para e-mail (não existe hoje emailChannelConfigu | ENG |
| DV-100 | PARCIAL-VALIDAÇÃO | Cadastrar ao menos um operador em site_private.commercial_operators (tabela nasce vazia; toda RPC comercial recusa com 42501 via site_private.assert_site_operat | DONO |
| DV-107 | PARCIAL | Confirmado como ainda faltante: quote_not_found (42501), invalid_client_request_id (22023) e authentication_required (42501), vindos de request_my_quote_adjustm | ENG |
| DV-128 | PARCIAL | O caminho normal de confirmação está corrigido, mas o atalho idempotente/pouco-tempo-restante em api/_lib/leadHandler.ts:137 continua devolvendo email: 'pending | ENG |
| DV-195 | NÃO VERIFICADO | Identificar onde de fato existe uma nota afirmando 'o HEAD real era a9dab6d' antes de rotular o item. A evidência dada pelo outro agente não aponta para essa no | — |
| DV-250 | NÃO VERIFICADO | Confirmar em produção (GET em / e numa rota editorial inválida) que vem o root React e não 'Log in to Vercel'. Se vier o root React, atualizar UX19/UX58/UX97/LK | ENG |
| DV-284 | PARCIAL | Incluir a política vigente (max_attempts, lease_timeout, batch_max, max_age) no payload de public.site_notification_queue_health() (site-supabase/supabase/migra | ENG-REGRA8 |
| DV-298 | PARCIAL | Documento: corrigir PLANO_..._20260917.md:120-121. O CSV docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv segue sem nota no topo (a 1a linha é o cabeçalho de colunas) | ENG |
| DV-299 | PARCIAL | Documento: atualizar PLANO_..._20260917.md:100-102, :1255-1284 (PR #14 mergeada em 57dbfda). Pendência real: criar a tag de release (decisão do dono sobre versi | DONO |
| DV-308 | PARCIAL | Migrar os outros 7 workflows que ainda chamam actions/setup-node@ direto para ./.github/actions/setup-node-project: automation-local, catalog-contract, contexto | ENG-REGRA8 |
| DV-385 | PARCIAL | Já corrigido no CSV: UX88 cita a sync por conta, LK10 está I com HomePage:73-88, UX35/UX49 citam catalogRanking.ts e explicam o aceite que falta. Ainda falta: U | ENG |
| DV-389 | PARCIAL | Documento: corrigir 'Fila é audience=customer'. Código: o alerta comercial de ajuste só entra com a PR #259 (aberta). Responsável por orçamento e acompanhamento | ENG |

## H. Itens NÃO VERIFICADO de 20/11, reverificados (319 de 319 — cobertura completa a partir de 29/11/2026, fatia 14)

**86 resolvidos** (deixaram de ser NÃO VERIFICADO):

### NV-001 — Branch protection da main exige validate, cross-browser, 'Migrations and pgTAP' e 'Build structural Graphify map'
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (configuração remota; nada indica mudança, o estado só não tinha sido lido em 20/11)
- **Quem destrava:** —
- **Evidência:** MCP GITHUB FOREVER github_get_branch_protection(main), lido em 28/11: required_status_checks.strict=true, contexts=['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser'] (app_id 15368 = GitHub Actions); enforce_admins=true; required_approving_review_count=0; require_code_owner_reviews=false; required_conversation_resolution=true; allow_force_pushes=false. github_get_branch_rules(main)=[] (nenhum ruleset, a proteção é a clássica). O checklist em .github/pull_request_template.md:11 ('Quality gate + Isolated site database + Graphify structural map') bate com os workflows que produzem esses 4 checks (validate/cross-browser = Quality gate).

### NV-002 — Workflows citados no template verdes hoje na main (risco de allowed_actions=selected / startup_failure)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: no próprio a9dab6d (20/11) todos já estavam SUCCESS; a permissão de Actions hoje é 'all'
- **Quem destrava:** —
- **Evidência:** github_get_actions_permissions: {enabled:true, allowed_actions:'all', sha_pinning_required:true}. GraphQL checkSuites do HEAD 3a436b1 (28/11): Quality gate run 46167981500 validate=SUCCESS e cross-browser=SUCCESS; Isolated site database run 46167981433 'Migrations and pgTAP'=SUCCESS; Graphify run 46167981498=SUCCESS; Release run 46167981573 (3 jobs)=SUCCESS; CodeQL=SUCCESS. Mesma consulta em a9dab6d (20/11 10:56Z) também todos SUCCESS, então o startup_failure de 19/11 já tinha sido superado na base da auditoria. Suites QUEUED sem workflowRun são apps externos (não obrigatórios).

### NV-003 — A-001 (release para no vercel pull) e A-013 (Web Analytics 404 em produção) — estado remoto
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: o release já passava em a9dab6d (20/11); o smoke que exige Analytics 200 existe desde 73db8b2 (27/09)
- **Quem destrava:** —
- **O que falta:** Só a confirmação no painel Vercel de que o Web Analytics está ligado no plano (o 200 do script prova que ele é servido, não o volume de eventos recebidos). Quem lê: dono, no painel Vercel juca1/promo-brindes-v1 > Analytics.
- **Evidência:** A-001: job 'Build and deploy to Vercel production' (job 141053214501, run 46167981573, HEAD 3a436b1) SUCCESS; o log contém o passo 'vercel pull --yes --environment=production --scope "$VERCEL_SCOPE" --project "$VERCEL_PROJECT_ID"' sem erro de Project Settings, seguido de deploy e smoke. A-013: scripts/smoke-deployment.mjs:114-116 faz assert de status 200 e content-type javascript em /_vercel/insights/script.js; o mesmo job registra às 17:12:49Z 'Smoke aprovado em https://promo-brindes-v1.vercel.app: ... Analytics 200 ...' (e também no candidato e no alias git-main). src/App.tsx:104-105 monta <Analytics beforeSend={redactAnalyticsUrl}> e <SpeedInsights beforeSend={redactTelemetryUrl}>. curl direto da sessão para promo-brindes-v1.vercel.app foi bloqueado pelo proxy (403), por isso a prova vem do log do release.

### NV-008 — HEAD local da auditoria de 20/11 era 7814939, só docs acima de 40f6420
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (afirmação histórica; hoje a base é 3a436b1)
- **Quem destrava:** —
- **Evidência:** git show 7814939: pai 40f642030aee, data 2026-11-20, 'chore(docs): auditoria planejado × implementado em 40f6420...'. git diff --stat 40f6420 7814939 = 10 arquivos, todos em docs/ (AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md e anexos 01..09), 962 inserções, nenhum código. 40f6420 é ancestral do HEAD 3a436b1; 7814939 não é (entrou por squash). A afirmação está confirmada, mas não tem mais efeito: as evidências de hoje valem para 3a436b1, 46 commits à frente da base a9dab6d.

### NV-009 — Quota do Copilot e se o check 'copilot-pull-request-reviewer' ainda falha
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: a última execução, de 01/11, é anterior a 20/11
- **Quem destrava:** —
- **O que falta:** O check não falha mais e não é obrigatório. A quota/cobrança do Copilot em si não é legível por MCP. Se o dono quiser revisão automática do Copilot em toda PR, precisa conferir em github.com/settings/copilot; não bloqueia merge.
- **Evidência:** github_list_runs_for_workflow(398403300 = 'Running Copilot Code Review', dynamic/agents/copilot-pull-request-reviewer): total_count=18; a mais recente é 41305695909 em 2026-11-01T12:16Z, conclusion=success. As anteriores 41234029029 (31/10), 41231991084 (31/10), 40673759511 (28/10) e 40621337165 (28/10) deram failure. Não houve execução entre 01/11 e 28/11. github_get_branch_protection: o check não está entre os 4 required_status_checks, então não bloqueia PR.

### NV-010 — Runs 40577026144 e 40621337165 e o commit b49f7fc citados em PENDENCIAS.md
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada no código. A seção de PENDENCIAS.md:7-22 descreve uma falha superada (a revisão do Copilot passou em 01/11) e pode ser marcada como resolvida num PR de docs.
- **Evidência:** github_get_workflow_run 40577026144: 'Running Copilot Code Review', branch feat/carnegie-briefing-confirmation, sha 428ff7e, 2026-10-27, conclusion=failure (bate com PENDENCIAS.md:9, check do PR #94). github_get_workflow_run 40621337165: mesmo workflow, branch main, head_sha b49f7fcfd2a2 ('chore: alinha documentos do contrato do catálogo ao ledger canônico (#108)'), 2026-10-28, conclusion=failure (bate com PENDENCIAS.md:16-18). Os dois existem e falharam como descrito, mas foram superados pela run 41305695909 (01/11, success) do mesmo workflow. Não há registro formal de abandono; o rótulo OBSOLETO aqui quer dizer que a pendência foi superada por execução posterior.

### NV-011 — 'npm run lint' passa no HEAD
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: o validate também estava SUCCESS em a9dab6d
- **Quem destrava:** —
- **Evidência:** Job 'validate' (job 141049712674, Quality gate run 46167981500, HEAD 3a436b1, 28/11) com conclusion=SUCCESS. O log mostra o gate encadeado com && começando por 'npm run lint' -> 'eslint .' (17:01:28Z), seguido de typecheck, test e o resto; o job verde implica lint verde. Em a9dab6d (20/11) o validate também era SUCCESS (GraphQL checkSuites). 40f6420 é ancestral de 3a436b1. Lint não foi rodado localmente, por regra do brief.

### NV-012 — E-007: validade/escopo do secret VERCEL_TOKEN e sucesso de vercel pull no runner
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: o secret foi atualizado em 2026-09-28 e o release já passava em a9dab6d
- **Quem destrava:** —
- **O que falta:** Só o escopo mínimo do token (se é restrito ao time juca1/projeto), que não é legível pelo GitHub. Quem confere: o dono, no painel Vercel > Account Settings > Tokens. Validade e permissão de pull/build/deploy estão comprovadas.
- **Evidência:** github_list_actions_secrets: VERCEL_TOKEN created 2026-09-23, updated_at 2026-09-28T12:03:13Z, depois da auditoria de 24/09 que registrou a falha. Job 'Build and deploy to Vercel production' (141053214501, run 46167981573, 28/11) SUCCESS, com o passo 'vercel pull --yes --environment=production --scope "$VERCEL_SCOPE" --project "$VERCEL_PROJECT_ID" --token "$VERCEL_TOKEN"' e smoke aprovado no candidato, em produção e no alias git-main. Ambientes GitHub: Production/Preview sem protection_rules.

### NV-014 — E-013: ACL explícita das RPCs de favoritos (list_my_occasion_favorites / set_my_occasion_favorite) aplicada no projeto remoto isolado
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não — migration site-supabase/supabase/migrations/20260927103000_harden_occasion_favorites_rpc_acl.sql é anterior a a9dab6d (nenhum commit em a9dab6d..HEAD toca esse arquivo)
- **Quem destrava:** —
- **Evidência:** Snapshot remoto origin/contexto:docs/contexto/supabase/functions.md linhas 58 e 80: coluna de grants mostra `authenticated` (apenas) para public.list_my_occasion_favorites e public.set_my_occasion_favorite — igual ao REVOKE ALL + GRANT authenticated da migration local 20260927103000_harden_occasion_favorites_rpc_acl.sql. O arquivo também consta no ledger em docs/contexto/supabase/migrations/20260927103000_harden_occasion_favorites_rpc_acl.sql, confirmando que foi aplicado no projeto xlzmclcjdncjfdrjxclt.

### NV-017 — README.md:11 — contrato público mínimo aplicado no Supabase canônico (sem colunas proibidas na view pública)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não — nenhuma alteração observada nesta sessão; a view foi lida diretamente hoje
- **Quem destrava:** —
- **Evidência:** Consulta SQL direta via MCP SUPABASE - GESTÃO DE PRODUTOS (confirmado get_project_url = https://doufsxqlfjyuvxuezpln.supabase.co, o canônico) a information_schema.columns para v_site_products_public: nenhuma das colunas presentes corresponde aos FORBIDDEN_COLUMN_PATTERNS de scripts/check-catalog-public-contract.mjs:45-52 (cost/price/stock/supplier/provider/variant_id/integration); v_products_public (view interna mais ampla) tem cost_price/sale_price/stock_quantity/supplier_id, mas essas colunas NÃO aparecem em v_site_products_public, que é a view consumida pelo site. O script npm `check:catalog-contract` propriamente não foi executado (sem credencial VITE_SUPABASE_* local), mas a verificação direta no schema remoto é evidência equivalente ou mais forte.

### NV-018 — README.md — status verde dos 5 badges de workflow (Quality gate, Database, Release, Graphify, CodeQL)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim — último run de cada um dos 5 workflows na main é do commit 3a436b1 (28/11/2026, push do PR #258), todos com conclusion=success
- **Quem destrava:** —
- **Evidência:** GitHub MCP FOREVER, list_runs_for_workflow(branch=main) para cada workflow: quality.yml run 46167981500 success; database.yml run 46167981433 success; release.yml run 46167981573 success; graphify.yml run 46167981498 success; codeql.yml run 46167981474 success — todos head_sha=3a436b1b2f159300d6d07242b1627e42dec16ef1 (HEAD atual).

### NV-020 — Observação de sessão anterior: HEAD local divergia do HEAD citado no brief (55733ac vs 40f6420)
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não — questão de consistência de sessão, não de código
- **Quem destrava:** —
- **Evidência:** git log --oneline -1 nesta sessão = 3a436b1, idêntico ao HEAD declarado em BRIEF2.md (3a436b1). Não há divergência observável hoje; a observação referia-se a outra sessão/estado de checkout que não se repete aqui. Último commit a tocar README.md continua sendo a8000ad (git log --oneline -1 -- README.md), bem anterior a HEAD.

### NV-023 — RELATORIO_CI.md — zero vulnerabilidades high na árvore de dependências
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim — package.json/package-lock.json mudaram em a9dab6d..HEAD (ex.: 0d78534 "bump npm-minor-and-patch group", d41c1a2 "bump @testing-library/jest-dom")
- **Quem destrava:** —
- **Evidência:** Executado agora, HEAD 3a436b1: `npm audit --omit=dev --audit-level=high` → "found 0 vulnerabilities". Rede/registro npm estavam acessíveis nesta sessão (proxy padrão libera registries).

### NV-024 — RELATORIO_CI.md — medições de bundle de produção (264,9 / 265,1 KiB Brotli, build com flags de produção)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim — scripts/check-performance-budget.mjs teve seus tetos recalibrados por vários commits em a9dab6d..HEAD (ex.: fc29771 back-office F-03/F-23, 883ff95 F-12, c93830f F-11), elevando o teto de JS Brotli de ~265 KiB para 283/285 KiB conforme comentários do próprio script (linhas ~178-201)
- **Quem destrava:** —
- **Evidência:** Executado agora, HEAD 3a436b1, build de produção padrão (flags desligadas): `npm run build` + `npm run check:performance-budget` → "Orçamento de assets aprovado: ... JS 999.5 KiB / 282.0 KiB Brotli; entrada 287.3 KiB / 77.8 KiB Brotli ... inicial 95.6 KiB Brotli". Teto atual em scripts/check-performance-budget.mjs:159-204: JS total Brotli 283 KiB (produção) / 285 KiB (pior caso), bundle de entrada 90 KiB, inicial 150 KiB — todos dentro da margem. Os valores antigos de 264,9/265,1 KiB em RELATORIO_CI.md eram medições pontuais de PRs específicas (#106, #99) sob o teto de então, não o estado atual.

### NV-031 — UX_AUDIT_REPORT.md: rejeição explícita de 'spam' no parser público do front
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** src/lib/customerQuoteContract.ts:6 (STATUS_VALUES sem 'spam'), :8 (tipo CustomerQuoteStatus sem 'spam'), :107 (validação lança invalid_customer_quote_response); confirmado por src/lib/customerQuoteContract.test.ts:52

### NV-032 — analise-prs/RELATORIO_PRS.md: A-001 validade do VERCEL_TOKEN e sucesso dos runs do release
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** github_list_actions_secrets (VERCEL_TOKEN presente); github_list_runs_for_workflow('release.yml') run 46167981573, 2026-11-28T16:58Z, HEAD 3a436b1, 3 jobs success incluindo 'Build and deploy to Vercel production' (build/smoke/promote/verify alias todos success)

### NV-033 — analise-prs/RELATORIO_PRS.md: A-013 Analytics 200 em produção — smoke exige 200, nenhum request real feito
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** github_get_job_logs do job 141053214501 (run 46167981573): 'Smoke aprovado em https://promo-brindes-v1.vercel.app: ... Analytics 200 ...' em 2026-11-28T17:12:49Z; scripts/smoke-deployment.mjs:114-116 (fetch real de /_vercel/insights/script.js)

### NV-034 — analise-prs/RELATORIO_PRS.md: PF-66/PF-67/PF-70 (secret scanning, push protection, Dependabot security, strict, delete_branch_on_merge)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** github_get_repo.security_and_analysis (secret_scanning=enabled, secret_scanning_push_protection=enabled, dependabot_security_updates=enabled, delete_branch_on_merge=true); github_get_automated_security_fixes={enabled:true}; github_get_vulnerability_alerts_status=204; github_get_branch_protection('main').required_status_checks.strict=true com os 4 checks obrigatórios

### NV-039 — VERCEL_TOKEN válido e release automatizado funcionando ponta a ponta (A-001)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** github_list_actions_secrets(adm01-debug/Promo_Brindes_V1) → VERCEL_TOKEN presente, updated_at 2026-09-28T12:03:13Z; github_list_runs_for_workflow('release.yml') → últimos 10 runs completed/success, incluindo run 46167981573 no head_sha 3a436b1b (2026-11-28T16:58:40Z, o próprio HEAD desta auditoria); .github/workflows/release.yml:204-228 usa VERCEL_TOKEN para build/deploy/promote do candidato. analise-prs/RELATORIO_PRS.md:172 ('token segue pendente', 01/11) estava desatualizado frente a essa evidência de execução real.

### NV-040 — Vercel Web Analytics ativo em produção (A-013)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** scripts/smoke-deployment.mjs:108-112 faz GET /_vercel/insights/script.js e exige 200 + content-type javascript (prova real de ativação, não só o componente React importado); .github/workflows/release.yml:226,284,291 roda esse smoke no candidato, na produção promovida e no alias git-main; github_list_runs_for_workflow('release.yml') confirma sucesso nesses steps até o HEAD 3a436b1 (28/11). docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:319 ainda listava A-013 como 'remoto' em 20/11 — a evidência de CI já disponível resolve isso.

### NV-041 — Secret scanning e push protection ativos no repositório GitHub (PF-66)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** github_get_repo(adm01-debug/Promo_Brindes_V1).security_and_analysis (consultado 29/11) → secret_scanning: enabled; secret_scanning_push_protection: enabled; dependabot_security_updates: enabled. Já confirmado via API em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:176-177 em 20/11 — estado idêntico hoje.

### NV-043 — SITE_SUPABASE_SERVICE_JWT (ou fallback SECRET_KEY) presente e válido em produção (B-03)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** api/_lib/siteDatabase.ts:59 (serviceCredential = SITE_SUPABASE_SERVICE_JWT || SITE_SUPABASE_SECRET_KEY); api/health.ts:20-29 chama getSiteDatabaseConfig() e devolve 503/backend_not_configured se faltar qualquer uma; scripts/smoke-deployment.mjs:84-91 chama GET /api/health e falha o smoke do deploy se ok!==true; os runs de release.yml (candidato e produção) passaram com sucesso até o HEAD 3a436b1 (28/11) — confirma indiretamente que uma das duas credenciais está presente e válida em produção hoje. Não dá para saber, por esta via, qual das duas está de fato configurada, nem ler o painel Vercel direto (confiança média por isso).

### NV-044 — Migration 20261117030000 (apagamento completo de dados do cliente) aplicada no banco isolado (PF-31)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** site-supabase/supabase/migrations/20261117030000_complete_customer_data_erasure.sql existe no repo; git show origin/contexto:docs/contexto/supabase/migrations.md:73-74 lista 20261117010000 e 20261117030000 no ledger remoto do banco isolado; docs/audits/planejado-x-implementado-20261120/09-estado-remoto-github-vercel-supabase.md:12 já confirmava a aplicação em snapshot de 19/11 15:08 — antes mesmo do baseline de 20/11. A nota de auditorias-anteriores.md (01/11) estava desatualizada.

### NV-046 — Índices de lease, FK/filtros do portal do cliente e revisão mensal do banco (revisão 16/09) aplicados
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: commit 180c09a (PR #229) 'docs: executa a revisao mensal do banco e corrige a coluna duplicada (F-90)'
- **Quem destrava:** —
- **Evidência:** docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:47-55 detalha as etapas (10: lease_expires_at/claimed_at; 14: índice de recuperação de lease; 16: índices de FK/filtros do portal do cliente; 18: revisão mensal) — ausentes do resumo criticado. git show origin/contexto:docs/contexto/supabase/indexes.md:43 confirma notification_deliveries_processing_lease_idx (etapa 14); linhas 71-72 confirmam quote_requests_customer_owner_idx/customer_created_idx e proposal_documents_published_idx:55 (etapa 16); commit 180c09a (#229, entre a9dab6d e 3a436b1) confirma a execução da etapa 18 após o baseline de 20/11.

### NV-049 — Histórico de runs do baseline de CI (PR #116, PR #131, 6 runs de contexto verdes em 10/11)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** MCP GitHub list_workflow_runs created=2026-11-09..2026-11-10. Os números batem um a um, todos success, em 10/11 20:45:14 no branch claude/fix-alerta-lead-20261106-1504 (head do PR #116, conferido via graphql headRefName), sha ee6271f: Quality gate 9m50s, Isolated site database 2m43s, Graphify structural map 1m27s, CodeQL security 1m13s, Dependency review 0m8s. 'Automação local' 0m28s success em claude/chore-manutencao-local-261110-0831 (head do PR #131), sha dbc9797. 6 runs 'Contexto para agentes de IA (10 min)' (schedule) success no sha d312cad entre 20:49 e 21:39 de 10/11. Erro de rótulo no doc: analise-prs/baseline/ci-checks.md:41 dá ao PR #116 o branch 'claude/feat-alerta-comercial-pf01', mas o branch real é claude/fix-alerta-lead-20261106-1504. Hoje o padrão se mantém: contexto.yml tem 10 runs schedule success em 28/11 e todos os checks do HEAD 3a436b1 estão SUCCESS.

### NV-050 — Os 4 checks são obrigatórios na proteção de main e CodeQL/dependency-review ficam fora dela
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** MCP get_branch_protection(main): required_status_checks.strict=true; contexts=['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser'] (app_id 15368 = GitHub Actions). CodeQL e 'Review dependency changes' não aparecem na lista. Outros campos: enforce_admins=true, required_conversation_resolution=true, required_approving_review_count=0, require_code_owner_reviews=false, required_linear_history=false. list_rulesets=[]. A mesma lista é exigida em .github/workflows/release.yml:53 (required=('validate' 'cross-browser' 'Migrations and pgTAP' 'Build structural Graphify map')).

### NV-052 — /_vercel/insights/script.js responde 200 em produção hoje
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: smoke reorganizado em 87bf876 (#257) e 20f6600 (#237); a asserção passou de :92-94 para scripts/smoke-deployment.mjs:114-116
- **Quem destrava:** —
- **Evidência:** scripts/smoke-deployment.mjs:114-116 faz fetch de '/_vercel/insights/script.js' e exige status 200 e content-type javascript. .github/workflows/release.yml:279-285 roda esse smoke com SMOKE_BASE_URL=https://promo-brindes-v1.vercel.app depois da promoção, sem continue-on-error. Run 46167981573 do release no HEAD 3a436b1, job 'Build and deploy to Vercel production': o step 11 'Smoke the public production domain after promotion' terminou success às 2026-11-28T17:12:49Z, o step 6 (smoke do candidato) também success, e o rollback ficou skipped. Fica comprovado o 200 em produção em 28/11 17:12 UTC.

### NV-056 — Histórico de runs do CI citado na atualização de 2026-11-10 (D-07)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** MCP list_workflow_runs created=2026-11-09..2026-11-10, filtrando head_sha d312cad, todos success: 6 'Contexto para agentes de IA (10 min)' schedule (20:49 a 21:39) e, no push de 20:43:56, CodeQL security, Isolated site database, Graphify structural map, Quality gate e Release isolated database then Vercel. A afirmação de analise-prs/decisoes.md (D-07, '10 runs success em 2026-11-10, SHA d312cad') confere: 6 de contexto + 4 gates de push + release. Os runs do PR #116 e do PR #131 citados no ci-checks também conferem (ver NV-049).

### NV-062 — F-117 (#96), F-121 (#106), F-122 (#107): PRs de documentação dados como mergeados
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Lido via GraphQL do MCP GitHub em 28/11. #96 MERGED em 2026-10-27, mergeCommit b62ca89 ('docs(auditoria): incorpora inventário de funcionalidades pendentes'). #106 MERGED, dea319e. #107 MERGED, 153192c. git merge-base --is-ancestor <sha> origin/main → os 3 são ancestrais da main. O 'git log --grep' dava 0 porque as mensagens desses commits não trazem '#n'. Os arquivos entregues existem na main: docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md (#96), RELATORIO_CI.md e PENDENCIAS.md (#106/#107). Na mesma consulta: #212 e #213 MERGED, #259 OPEN.

### NV-063 — F-96: mapa de banco do graphify inclui RPCs/funções
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (scripts/graphify.mjs sem commits em a9dab6d..HEAD)
- **Quem destrava:** —
- **O que falta:** Fora deste item: o grafo de banco não liga quem chama a RPC em api/*.ts (é um mapa separado, só de SQL). A outra metade do F-96, sobre a automação não ler .graphifyignore, não foi reavaliada aqui.
- **Evidência:** Configuração: .graphify.project.json, databaseSourceRoots = scripts/sql, site-supabase/supabase/migrations, site-supabase/supabase/tests. Extração: scripts/graphify.mjs:31 inclui '.sql' nas extensões e :582 roda 'graphify extract <corpus-database> --code-only'. Resultado: graphify-out/database/graph.json (artefato local de 20/11) tem 367 nós e 78 funções distintas como nós, p.ex. 'public.create_site_quote_request()', 'public.finalize_site_storage_retention()', 'public.list_my_occasion_favorites()', 'public.claim_site_commercial_team_alert()'. O grep 'rpc' em scripts/graphify.mjs dava 0 porque a extração é genérica por AST de SQL, não por nome 'rpc'.

### NV-069 — RN-AUTH-09/RN-FIN-04: migrations 20261117030000/030100 (apagamento completo do titular) aplicadas no remoto
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não para essas migrations. release.yml mudou em aff8698 (#251), com '--include-all' no db push
- **Quem destrava:** —
- **Evidência:** Snapshot origin/contexto docs/contexto/supabase/migrations.md:74-75 (manifest gerado_em 2026-11-28T17:13:07Z, projeto xlzmclcjdncjfdrjxclt) traz '20261117030000 complete_customer_data_erasure' e '20261117030100 repair_incomplete_customer_data_erasure'. O corpo remoto functions/public/erase_customer_data__cf38ec4b06ca4409.sql:56-60 cancela entregas pending/failed/processing, :67 limpa request_metadata via site_private.erase_titular_request_metadata e :73-76 sobrescreve kit_name_snapshot. RN-FIN-04: a aplicação é versionada em .github/workflows/release.yml:106-107 (db push --dry-run e depois --yes) seguido de espera do ledger (:108+).

### NV-070 — RN-CAT-07: sonda diária do contrato do catálogo (catalog-contract.yml) executando de verdade
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** MCP GitHub, list_runs_for_workflow catalog-contract.yml: 64 runs no total; event=schedule, conclusion=success todos os dias de 17/11 a 28/11, o último é o run 46121569327 de 2026-11-28T07:31Z. Nos jobs desse run, o step 'Verify the live read-only contract' = success e 'Enforce the contract result' = skipped, e esse step só é pulado quando a sonda passa (.github/workflows/catalog-contract.yml:66-70). O workflow usa vars, não secrets (:46-47), e elas existem: list_actions_variables mostra VITE_SUPABASE_URL = doufsxqlfjyuvxuezpln e VITE_SUPABASE_PUBLISHABLE_KEY (atualizada em 2026-11-14). Cron '30 7 * * *' em :5.

### NV-071 — Base da análise analise-prs/regras-de-negocio.md: HEAD local 836bb6b (só docs) × 40f6420
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** sim: a main andou 46 commits (#211–#258) e o HEAD agora é 3a436b1
- **Quem destrava:** —
- **Evidência:** git diff --stat 40f6420 836bb6b → 10 arquivos, todos em docs/ (o diff fora de docs é vazio), então a afirmação era verdadeira. 836bb6b não está em nenhuma branch, e 'git diff 836bb6b a9dab6d' sai vazio: a mesma árvore entrou na main pelo squash a9dab6d (#214). Como referência a nota está obsoleta: a base vigente é 3a436b1, com 85 arquivos de código (src, api, shared, site-supabase) alterados desde 836bb6b.

### NV-072 — Base de docs/AUDITORIA_5_ESPECIALISTAS_20260922.md: verificação feita no checkout 836bb6b, não em 40f6420
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** sim: HEAD agora é 3a436b1 (46 commits depois de a9dab6d)
- **Quem destrava:** —
- **Evidência:** Mesma checagem de NV-071. 40f6420..836bb6b só altera docs/ (git diff --stat fora de docs vazio), logo o código verificado era idêntico ao de 40f6420. A árvore de 836bb6b é idêntica à de a9dab6d (git diff vazio), e esta é ancestral de origin/main. Qualquer conclusão desse documento sobre código precisa ser relida contra 3a436b1.

### NV-073 — Aplicar remotamente a migration 20260922210000, alinhar o ledger, remover as assinaturas antigas de seleção compartilhada e publicar o deploy do PR #26
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (o estado remoto já estava assim; só agora foi lido)
- **Quem destrava:** —
- **Evidência:** Ledger: o snapshot origin/contexto:docs/contexto/supabase/migrations.md:59 lista 20260922210000 close_selection_and_asset_integrity_gaps. As 77 versões de site-supabase/supabase/migrations são idênticas às 77 do snapshot (diff vazio). Assinaturas: a migration (linhas 324-325) faz drop de get_site_shared_selection(uuid) e revoke_site_shared_selection(uuid,text). O snapshot functions.md:56 e :77 mostra só as versões novas, (p_token uuid, p_identifier_hash text) e (p_token, p_management_token_hash, p_identifier_hash), e functions/ tem um único arquivo de cada; manifest.json gerado_em 2026-11-28T17:13Z, projeto xlzmclcjdncjfdrjxclt, sem erros. Deploy: o PR #26 foi superado. O release.yml run 46167981573 (SHA 3a436b1, 28/11) passou em todos os passos: 'Apply versioned migrations', 'Wait for the isolated Supabase migration ledger', smoke do candidato, promoção e smoke do domínio público; o rollback foi pulado (MCP list_workflow_run_jobs).

### NV-074 — Reexecutar e atualizar os números da suíte de 22/09 (296 testes, 86 cenários Chromium, 458 asserções pgTAP, 52,88% de cobertura)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: a suíte cresceu com os 46 commits a9dab6d..3a436b1 (PRs #211–#258)
- **Quem destrava:** —
- **Evidência:** Reexecutado pelo CI no HEAD 3a436b1, em 28/11, e tudo verde. Quality gate run 46167981500, job validate 141049712674: Vitest 85 arquivos e 657 testes passaram; Playwright desktop e mobile Chromium com 153 passaram; cobertura 'All files' de 61,04% statements, 55,68% branches, 54,95% funções e 66,48% linhas. Job cross-browser 141051558149: Firefox e WebKit com 143 passaram. pgTAP: database.yml run 46167981433, passo 'Run database contracts' com sucesso. O log vai para artifacts/database/pgtap.log (database.yml:44), então a contagem vem do código: a soma de plan(N) nos 38 arquivos de site-supabase/supabase/tests/database dá 1031 asserções, e todos os arquivos declaram plan(). Os números de 22/09 estão defasados, não falsos.

### NV-075 — Decidir a branch protection do main: revisão humana e CodeQL/Vercel como checks obrigatórios
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada no plano. Se o dono quiser CodeQL obrigatório, é uma mudança de settings pela regra 8.
- **Evidência:** MCP get_branch_protection(main): required_status_checks strict=true com apenas 4 contextos (Build structural Graphify map, Migrations and pgTAP, validate, cross-browser); required_approving_review_count=0; require_code_owner_reviews=false; dismiss_stale_reviews=true; required_conversation_resolution=true; enforce_admins=true. list_rulesets devolveu []. Não há revisão humana nem CodeQL obrigatórios, e existe decisão registrada para isso: AGENTS.md, regra 7 do Fluxo Git (merge sem aprovação) e a seção Serviços/GitHub ('o merge não exige aprovação', 4 checks obrigatórios), além de docs/agentes/github-ci.md:30-47. Não existe check da Vercel a exigir: o deploy Git da Vercel está desligado e o release.yml faz o deploy (AGENTS.md, Serviços/Vercel).

### NV-076 — Ensaio remoto transacional com ROLLBACK da seleção compartilhada (criar, ler com fallback de cor, revogar, confirmar indisponível)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (o artefato existe desde 2219768, de 22/09; endurecido em 223e655, de 10/11)
- **Quem destrava:** —
- **O que falta:** Só falta reexecutar contra o banco isolado de produção, se alguém quiser prova nova. Isso pede o DATABASE_URL do xlzmclcjdncjfdrjxclt, que não está disponível nesta sessão.
- **Evidência:** A afirmação de 20/11 ('sem artefato versionado') estava errada. scripts/sql/verify-shared-selection-contract.sql:1-32 abre com begin, chama create_site_shared_selection, compara get_site_shared_selection, chama revoke_site_shared_selection, confirma o null e termina em rollback. O uso documentado está nas linhas 3-5 (psql -v ON_ERROR_STOP=1). Há teste estrutural em tests/verify-shared-selection-contract.node.mjs, ligado em package.json:47 (test:shared-selection-sql) e no npm run check. O snapshot functions.md:56/:77 cita esse script como consumidor das RPCs. Termos buscados: rollback, ensaio, transacional em scripts/ .github/ package.json.

### NV-078 — Verificar se o ref autosave claude/fix-contract-401-retry-261114-1605 ainda tem blobs fora do main depois de #202
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** git fetch origin refs/autosave/claude/fix-contract-401-retry-261114-1605 trouxe 9893385 (autosave de 14/11). Dos 694 blobs da árvore desse ref, nenhum fica fora do conjunto de 4302 blobs alcançáveis de origin/main (git rev-list --objects origin/main, depois comm -23 = 0). O trabalho foi todo absorvido pelo main via e82b4d9 (#202, 18/11). O ref continua existindo no remoto, mas sem conteúdo exclusivo.

### NV-079 — Sonda catalog-contract.yml rodando de verdade em produção e tolerando 401 transitório
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (o código é de e82b4d9 #202, de 18/11)
- **Quem destrava:** —
- **O que falta:** Não dá para provar que um 401 aconteceu e foi absorvido: request() em scripts/check-catalog-public-contract.mjs:234-252 repete a chamada sem registrar nada no log. Só se quiserem essa evidência: registrar as tentativas (ENG).
- **Evidência:** Código: isTransientStatus com retryOnAuth401 em scripts/check-catalog-public-contract.mjs:217-223 e uso em :289 e :349; teste em tests/catalog-public-contract.node.mjs (npm run test:catalog-contract dentro do check). Execuções (MCP list_runs_for_workflow catalog-contract.yml): antes do fix, falhas em 13/11 e 14/11 (run 43571471934: 'contrato público vivo ... divergiu ou ficou indisponível'). Depois do merge de #202 (18/11 18:43Z), as 10 execuções agendadas de 19/11 a 28/11 deram todas success. Última: run 46121569327, 28/11, com 'Contrato público aprovado: 36 colunas, 7972 produtos inspecionados, nenhuma coluna proibida'.

### NV-083 — Corrigir os 'cinco contrastes' de acessibilidade citados em 08/09
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Não dá para saber quais eram os cinco: o código inicial entrou num commit único (e4e1c9b) e só bce3ad8 ('aumenta contraste dos índices de categorias', src/styles.css e e2e/smoke.spec.ts) é rastreável. O objetivo, porém, está coberto e verde no CI.
- **Evidência:** e2e/smoke.spec.ts:184-188 roda AxeBuilder com wcag2a, wcag2aa, wcag21a, wcag21aa e wcag22aa (inclui color-contrast) em todas as rotas principais e exige violations == []. Há Axe também em e2e/journey.spec.ts:187, e2e/product-detail.spec.ts:76/:155 e e2e/smoke.spec.ts:474. Rodou verde no HEAD 3a436b1: Chromium com 153 passaram (job 141049712674) e Firefox/WebKit com 143 passaram (job 141051558149). Busca: git log --grep=contrast e -S'contrast' até 09/09.

### NV-085 — Workflow automation-local.yml executa remotamente e (não) é check obrigatório
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (workflow só teve bump de setup-node em f54efb6 #247; o estado remoto já era legível em 20/11)
- **Quem destrava:** —
- **Evidência:** MCP GitHub (leitura): list_runs_for_workflow automation-local.yml tem total_count=634; o run 46167981481 (push main 3a436b1, 28/11 16:58Z) terminou completed/success, e os runs de PR 46172406356 e outros da branch claude/feat-pf01-alerta-ajuste-261128-1320 também deram success. Gatilhos em .github/workflows/automation-local.yml:8-11 (pull_request e push); o job 'Contratos da automação local' (:24) roda `doctor --static` (:37) e `test` (:39). get_branch_protection main: required_status_checks.contexts=['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser'], strict=true. Conclusão: o workflow roda e passa no main, mas NÃO é check obrigatório.

### NV-088 — Hooks encadeados preservam stdin e argumentos (incl. commit-msg)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (o teste automatizado já existia em a9dab6d)
- **Quem destrava:** —
- **Evidência:** Código: scripts/automation.mjs:1056-1066 chama o hook original com `[original, ...args.slice(1)]`, e execute() em scripts/automation.mjs:330-342 faz spawn com stdio 'inherit' (o stdin passa adiante, sem shell). Teste automatizado: scripts/automation.unit.mjs:361-385 ('ponte preserva argumentos e stdin completos do pre-push') manda stdin de pre-push e os args ['origin','remote fixture'] e confere fixture-stdin.log e fixture-args.log; :349 cobre o commit-msg original. Os dois testes já estavam em a9dab6d (git show a9dab6d:scripts/automation.unit.mjs, linhas 349 e 361). A suíte está em testSuites (scripts/automation.config.json:6) e passou no CI: run 46167981481 de automation-local.yml no main 3a436b1 = success. O 'sem teste manual' de 20/11 ignorava esse teste automatizado.

### NV-092 — HEAD 836bb6b difere de 40f6420 só por docs (o código auditado é o mesmo)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** `git diff --name-only 40f6420 836bb6b | grep -vc '^docs/'` = 0: os 10 arquivos alterados estão todos em docs/ (AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md e os anexos 01..09). `git log 40f6420..836bb6b` = 7814939, 55733ac, 836bb6b, todos de docs. A afirmação é verdadeira. Hoje é só registro histórico: o HEAD atual é 3a436b1, 46 commits depois de 836bb6b, e o squash entrou no main como a9dab6d (#214).

### NV-093 — Contagens Playwright 44/4 e WCAG automatizado sem violações (09/09)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: a suíte e2e cresceu desde 20/11 (957fa44 #222, 64e1dcc #223, 28a86e8 #236, 50e5cf4 #238), então a contagem 44/4 está superada
- **Quem destrava:** —
- **Evidência:** O número 44/4 de 09/09 não é reproduzível como tal, porque a suíte mudou. O equivalente de hoje foi verificado via MCP GitHub: Quality gate run 46167981500 (main 3a436b1) = success. No job validate 141049712674, o log de `npm run check` mostra Playwright '153 passed (1.7m)' e '7 skipped', além de Vitest 85 arquivos / 657 testes passed. O job cross-browser 141051558149 (`npm run test:e2e:cross-browser`, Firefox e WebKit) = success. O WCAG automatizado (axe) roda dentro da suíte: e2e/smoke.spec.ts:187 e :474, e2e/journey.spec.ts:187, e2e/product-detail.spec.ts:76 e :155 (tags wcag2a/2aa/21a/21aa/22aa). Ambos os jobs são checks obrigatórios (branch protection).

### NV-094 — docs/DATABASE_DICTIONARY.md bate com o banco aplicado em produção (xlzmclcjdncjfdrjxclt)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: o dicionário foi regerado em 66ed450 #220, fc29771 #225, 8543dac #232, 883ff95 #233, c93830f #234, a6cd533 #235 e 53252ed #242 (+96/-8 linhas)
- **Quem destrava:** —
- **Evidência:** Comparação com o snapshot de produção origin/contexto 053aea5 (28/11 17:14Z): (a) tabelas: as 26 site_private.* de docs/DATABASE_DICTIONARY.md batem com as 26 de origin/contexto:docs/contexto/supabase/tables.md, com o mesmo número de colunas por tabela (script de contagem, zero diferenças). (b) funções públicas: a lista da seção 'Funções públicas' (DATABASE_DICTIONARY.md:414+) é idêntica à de origin/contexto:docs/contexto/supabase/functions/public/ (diff vazio). (c) ledger: 77 versões no repo e 77 no remoto. Não comparei tipos nem comentários coluna a coluna.

### NV-095 — Step 'Regenerate data dictionary' de database.yml verde no main
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Via MCP GitHub: run 46167981433 de 'Isolated site database' (push main 3a436b1, 28/11) = success. No job 141049713256 'Migrations and pgTAP', o step 13 'Regenerate data dictionary and fail on drift (Etapa 35)' = success (17:01:16Z-17:01:19Z). Os 5 últimos runs no main deram success (3a436b1, 87bf876, ca4937e, b68f5cc e 05855d6). Definição do step em .github/workflows/database.yml:57-61 (`npm run db:site:dictionary` e falha em drift). 'Migrations and pgTAP' é check obrigatório na branch protection do main.

### NV-097 — Dicionário de dados do banco isolado conferido contra pgTAP executado (não só grep)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** sim: os arquivos pgTAP passaram de 29 para 38 (#220, #225, #227, #232, #233, #234, #235, #242). A execução, porém, já existia na base: a9dab6d:.github/workflows/database.yml já tinha `supabase test db`.
- **Quem destrava:** —
- **Evidência:** Na CI, .github/workflows/database.yml:21 (job 'Migrations and pgTAP') roda o caminho completo: :40 `supabase db reset`, :44 `supabase test db`, depois :57-64 regenera docs/DATABASE_DICTIONARY.md e falha se houver drift. O workflow não tem continue-on-error (só o upload, em :74, usa if: always()). GitHub MCP list_runs_for_workflow(database.yml, main): o run 46167981433 no HEAD 3a436b1 (28/11 16:58Z) terminou com conclusion=success, assim como os runs 45455467342 (87bf876) e 45447178362 (ca4937e). Logo o pgTAP é executado e passa no HEAD. O log do job não foi lido, só a conclusão do run. Com `git ls-tree` contei 29 arquivos em a9dab6d e 38 em HEAD.

### NV-099 — Ação 'Tentar vincular novamente' na UI após falha de attach_my_briefing_assets_to_quote
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não: o retry existe desde df76f67 (anexos privados). As PRs #213/#215/#238 tocaram QuotePage.tsx sem mexer nele.
- **Quem destrava:** —
- **Evidência:** O símbolo procurado em 20/11 estava errado: a função se chama attachMyBriefingAssetsToQuote, não attachBriefingAssetsToQuote. Caminho: src/lib/briefingAssets.ts:139-146 chama a RPC attach_my_briefing_assets_to_quote. src/pages/QuotePage.tsx:369 vincula após o envio; se der erro (:374-380), grava assets.status='pending' sem refazer o orçamento. :419-432 define retryAssetAttachment() e :470 renderiza o botão 'Tentar vincular novamente' com a mensagem 'Orçamento recebido; vínculo dos arquivos pendente'. rpcError (briefingAssets.ts:29-34) não traduz invalid_briefing_asset_attachment nem briefing_asset_attachment_conflict: os dois caem na mensagem genérica, como documentado em DATABASE_FUNCTION_CONTRACTS.md:64-65. pgTAP: briefing_assets.test.sql:159 cobre briefing_asset_attachment_conflict. Nenhum teste de UI exercita o botão: grep 'retryAssetAttachment|Tentar vincular novamente' em src/e2e/tests só acha QuotePage.tsx. `git log -S'retryAssetAttachment'` aponta só df76f67.

### NV-104 — Código do contrato público verificado no SHA certo (brief citava 40f6420, HEAD era 836bb6b)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: a3e9e21 (#221) tocou src/lib/catalog.ts, mas só para adicionar busca por SKU exato. Nada mudou na resolução de recurso nem no recuo para o legado.
- **Quem destrava:** —
- **Evidência:** A ressalva de SHA perdeu o sentido: a auditoria agora é sobre o HEAD 3a436b1. `git log a9dab6d..HEAD` nos arquivos que citam v_site_products_public/VITE_PRODUCT_CATALOG_RESOURCE (src/lib/catalog.ts, src/lib/catalog.test.ts, src/vite-env.d.ts, api/_lib/catalogValidation.ts, api/_lib/publicProductPage.ts, api/sitemap.ts, scripts/check-catalog-public-contract.mjs, .github/workflows/catalog-contract.yml) retorna só a3e9e21. O contrato segue em src/lib/catalog.ts:43-44 (resolveProductResource), :52 (LEGACY_PRODUCT_RESOURCE='v_products_public') e :331-337 (recuo só com 404).

### NV-106 — Runs diárias de catalog-contract.yml verdes e vars VITE_SUPABASE_URL/VITE_SUPABASE_PUBLISHABLE_KEY no GitHub
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** GitHub MCP list_runs_for_workflow(catalog-contract.yml): total_count=64. Os 10 últimos runs (event=schedule, main, diários às ~07:31Z de 19/11 a 28/11, ids 44480245111…46121569327) terminaram todos com conclusion=success. GitHub MCP list_actions_variables mostra VITE_SUPABASE_URL (=https://doufsxqlfjyuvxuezpln.supabase.co) e VITE_SUPABASE_PUBLISHABLE_KEY (atualizada em 2026-11-14); valor não reproduzido aqui. .github/workflows/catalog-contract.yml:46-47 consome vars.VITE_SUPABASE_URL e vars.VITE_SUPABASE_PUBLISHABLE_KEY.

### NV-107 — Recurso legado v_products_public tem as colunas colors e category_id usadas no recuo
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** SELECT somente leitura no canônico (doufsxqlfjyuvxuezpln) em information_schema.columns, tabela v_products_public, colunas in ('colors','category_id'): retornou 'category_id,colors', as duas presentes. O anon tem SELECT em v_products_public (has_table_privilege=true). O recuo fica em src/lib/catalog.ts:52 e :331-337.

### NV-108 — Paridade do ERD docs/DATABASE_SCHEMA.md com o banco remoto xlzmclcjdncjfdrjxclt
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: o ERD foi regenerado com as tabelas novas (subject_right_requests, commercial_operators, commercial_audit_log, cron_heartbeats, pii_read_audit_log) por #220, #225, #232 e #242
- **Quem destrava:** —
- **Evidência:** As 26 tabelas do erDiagram em docs/DATABASE_SCHEMA.md são idênticas às 26 do snapshot remoto (`git ls-tree origin/contexto docs/contexto/supabase/tables/site_private`; o diff deu TABELAS_IGUAIS). As 19 relações do ERD (DATABASE_SCHEMA.md:33-51) batem par a par com as 19 FKs de origin/contexto:docs/contexto/supabase/relationships.md. O ledger remoto tem 77 versões, igual às 77 do repo (migrations.md do snapshot de 28/11 17:13Z). Na CI, database.yml:65-72 regenera o ERD do banco local e falha se houver drift; o run 46167981433 no HEAD passou. Ressalva: mudanças feitas pelo Dashboard não entram no ledger, mas o snapshot lê o catálogo real.

### NV-109 — Último run de database.yml na main com o passo de drift do ERD verde
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: docs/DATABASE_SCHEMA.md regerado em 53252ed (#242), 8543dac (#232), fc29771 (#225), 66ed450 (#220); estado remoto agora lido
- **Quem destrava:** —
- **Evidência:** MCP GitHub (leitura): run 46167981433 de database.yml em main, head_sha 3a436b1 (HEAD), conclusion=success; job 141049713256 'Migrations and pgTAP', passo 14 'Regenerate schema ERD and fail on drift (Etapa 48)' success (17:01:19–17:01:21Z de 28/11). O passo está em .github/workflows/database.yml:65-69 (roda npm run db:site:schema-doc e falha com ::error:: se docs/DATABASE_SCHEMA.md divergir). Os dois runs anteriores na main (45455467342, 45447178362) também deram success.

### NV-110 — Rodar npm run db:site:schema-doc e npm run test:database-docs para conferir DATABASE_SCHEMA.md
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: docs/DATABASE_SCHEMA.md alterado por 53252ed (#242) e outros 3 commits; os dois comandos rodaram verdes no CI de 3a436b1
- **Quem destrava:** —
- **Evidência:** Não rodei nada localmente. O CI de 3a436b1 rodou os dois: (1) db:site:schema-doc em database.yml:67, run 46167981433, passo 14 success, com o banco local reconstruído a partir das migrations no passo 8 (success); (2) test:database-docs faz parte do 'npm run check' (package.json:29 e :45 = node --test tests/generate-database-docs.node.mjs), executado no job validate 141049712674 (run de quality.yml 46167981500, success). O log desse job mostra '> site-promo-brindes@1.0.0 test:database-docs' às 17:02:19Z, e o passo 'Run npm run check' terminou em success.

### NV-111 — Aplicar 20260922200000 e 20260922210000 no Supabase isolado e reconciliar o ledger
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Snapshot origin/contexto (manifest.json: projeto=xlzmclcjdncjfdrjxclt, gerado_em 2026-11-28T17:13:07Z, erros=[]): docs/contexto/supabase/migrations.md:58 tem '20260922200000 preserve_shared_selection_priorities' e :59 tem '20260922210000 close_selection_and_asset_integrity_gaps'. Comparei as versões do ledger do snapshot com ls site-supabase/supabase/migrations: diff vazio, 77 = 77. Release de HEAD (run 46167981573, job 141050002078): passo 6 'Wait for the isolated Supabase migration ledger' success (release.yml:108-133, comm -3 sem drift). Como o release exige ledger idêntico desde antes de 20/11, essas migrations de setembro já estavam aplicadas na base de 20/11.

### NV-112 — Conferir os números de execução de 22/09 (296 Vitest, 86/80 E2E, 458 pgTAP, cobertura 52,88%, 230 refs do ledger)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: 46 commits a9dab6d..3a436b1 acrescentaram testes; quality.yml mudou (+28/-10 linhas)
- **Quem destrava:** —
- **O que falta:** Os números de docs/EXECUCAO_COMPLEMENTAR_20260922.md são histórico de 22/09 e não descrevem o estado atual. A contagem exata de asserções pgTAP executadas fica só no artefato database-validation-3a436b1… (pgtap.log), porque database.yml:44 redireciona a saída para esse arquivo e ela não aparece no log do job.
- **Evidência:** Logs do CI em 3a436b1 lidos via MCP GitHub. Job validate 141049712674: Vitest com 'Test Files 85 passed (85)' e 'Tests 657 passed (657)'; E2E Chromium com '153 passed (1.7m)'; cobertura 'All files | 61.04 | 55.68 | 54.95 | 66.48' (stmts/branch/funcs/lines); passo 'Run npm run ledger:check' success. Job cross-browser 141051558149: '143 passed (3.7m)'. pgTAP: run 46167981433, passo 9 'Run database contracts' success; estaticamente são 38 arquivos em site-supabase/supabase/tests/database com soma de plan() = 1031.

### NV-117 — Aplicar a migration 20260912170000 no projeto remoto xlzmclcjdncjfdrjxclt
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Snapshot origin/contexto docs/contexto/supabase/migrations.md:21 tem '20260912170000 add_quote_notification_outbox' (17 statements); manifest.json indica projeto=xlzmclcjdncjfdrjxclt e erros=[]. O ledger do snapshot e as migrations do repo são idênticos (diff vazio, 77/77). Release de 3a436b1 (job 141050002078), passo 'Wait for the isolated Supabase migration ledger' success. A tabela site_private.notification_deliveries existe no snapshot (stats.md:19).

### NV-118 — Contagens atuais de Vitest/Playwright/pgTAP e resultado atual de npm audit
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: novos testes nos 46 commits a9dab6d..3a436b1; quality.yml alterado
- **Quem destrava:** —
- **O que falta:** A contagem exata de asserções pgTAP executadas está só no artefato pgtap.log do run 46167981433 (database.yml:44 redireciona a saída).
- **Evidência:** Job validate 141049712674 (quality.yml, 3a436b1, success): 'Tests 657 passed (657)', 'Test Files 85 passed (85)', E2E '153 passed (1.7m)'; os passos de npm audit (produção, completo e signatures) deram success, com log 'found 0 vulnerabilities' três vezes (17:00:51Z). Job cross-browser 141051558149: '143 passed (3.7m)'. pgTAP: database.yml, passo 'Run database contracts' success; são 38 arquivos com soma de plan() = 1031.

### NV-121 — Reconferir as contagens das validações de 22/09 (pgTAP, Vitest, e2e, cobertura, graphify)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: os números cresceram com as PRs #211–#258. Medido no CI do próprio HEAD 3a436b1
- **Quem destrava:** —
- **Evidência:** Estes são os runs do GitHub Actions no SHA 3a436b1b2f, todos com success em 28/11. (1) Quality gate run 46167981500, job validate 141049712674: Vitest 'Test Files 85 passed (85) / Tests 657 passed (657)'; e2e dentro do npm run check '153 passed (1.7m)'; cobertura 'All files | 61.04 | 55.68 | 54.95 | 66.48' e 'api | 86.03 | 76.83 | 86.41 | 91.65' (stmts/branch/funcs/lines). (2) Job cross-browser 141051558149: '143 passed (3.7m)'. (3) Isolated site database run 46167981433, artefato 15272223906 (pgtap.log): 'Files=38, Tests=1031 ... Result: PASS'. (4) Graphify run 46167981498: '2483 nodes, 7214 edges' no mapa principal e '464 nodes, 742 edges' no do banco. Os números de 22/09 (474/318/86-80/54,25%-90,93%/1722-3444) estão defasados, mas é documento datado, não divergência. A contagem de '11 contratos' não foi lida

### NV-125 — Reconferir os números da tabela de validação do lote de favoritos (24/09)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: os números cresceram com as PRs #211–#258. Medido no CI de 3a436b1
- **Quem destrava:** —
- **Evidência:** CI do SHA 3a436b1 em 28/11, todos com success: Vitest 85 arquivos/657 testes (job 141049712674); pgTAP 38 arquivos/1031 asserções, 'Result: PASS' (artefato 15272223906, pgtap.log); e2e 153 no chromium e 143 no cross-browser (jobs 141049712674 e 141051558149); graphify 2483 nós/7214 relações (job 141049713455); step 'Run npm run ledger:check' com success (a contagem de referências não aparece no log lido); step 'Record the performance budget evidence' com success (o valor em KiB não foi lido). Os números de 24/09 (58/384, 27/546, 96, 230, 1.912/3.862, 260,8 KiB) estão defasados

### NV-128 — Reproduzir o aviso de pg_cron/pg_net nas fixtures pgTAP locais
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Artefato 15272223906 (pgtap.log) do run 46167981433 em 3a436b1: 'WARNING: no privileges were granted for "grant_pg_cron_access"' e o mesmo para grant_pg_net_access em lead_preflight_rate_limit.test.sql:84, site_api_privileges.test.sql:26 e storage_authenticated_rls.test.sql:57,307. Esses arquivos dão 'ok', e o total é 'All tests successful. Files=38, Tests=1031 ... Result: PASS'. O aviso é esperado e não derruba o gate, como o documento afirmava. O step roda em .github/workflows/database.yml:41-44

### NV-129 — Aplicar a migration 20261001130320 (preflight_lead_rate_limit) no projeto isolado e manter o ledger remoto idêntico
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** No snapshot origin/contexto docs/contexto/supabase/migrations.md:70 aparece a linha '| 20261001130320 | preflight_lead_rate_limit | 7 |' no ledger supabase_migrations.schema_migrations. O ledger do snapshot tem 77 versões e o diff com `ls site-supabase/supabase/migrations | cut -c1-14` não mostrou diferença. O release run 46167981573 (3a436b1, 28/11) tem os steps 'Apply versioned migrations to the isolated database' e 'Wait for the isolated Supabase migration ledger' com success (comm -3 sem drift, .github/workflows/release.yml:127-133). O teste está em site-supabase/supabase/tests/database/lead_preflight_rate_limit.test.sql, com 'ok' no pgtap.log

### NV-131 — Publicar na Vercel o mesmo SHA validado (etapa 012)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não no mecanismo de SHA. O smoke ganhou /api/health em #237 (20f6600) e #257 (87bf876)
- **Quem destrava:** —
- **Evidência:** Release run 46167981573 em 3a436b1 (28/11), job 'Build and deploy to Vercel production' 141053214501: os steps 'Build and create an unpromoted production candidate', 'Smoke the unpromoted production candidate', 'Promote only the candidate that passed smoke', 'Verify the production alias after promotion' e 'Smoke the public production domain after promotion' deram success, e o rollback foi skipped. .github/workflows/release.yml:204 grava meta githubCommitSha=$GITHUB_SHA, e :246-252 consulta api.vercel.com/v13/deployments/promo-brindes-v1.vercel.app e exige readyState READY com meta.githubCommitSha == GITHUB_SHA. O release.yml tem 198 runs. A execução específica de 01/10 não foi aberta, mas o mecanismo está provado no HEAD

### NV-136 — Contagens de testes do EXECUCAO_UX (Vitest 129, Playwright 58, pgTAP 66)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: as suítes cresceram com as PRs #211–#258; os números de 10/09 são históricos
- **Quem destrava:** —
- **Evidência:** Bateria atual no SHA 3a436b1, toda verde (GitHub MCP). Vitest tem 657 aprovados no job validate 141049712674 ('Tests 657 passed (657)'). Playwright tem 153 no Chromium (mesmo job) e 143 em Firefox e WebKit (job cross-browser 141051558149). O pgTAP passou no check 'Migrations and pgTAP' (job 141049713256), com soma estática de plan() = 1031 em 38 arquivos de site-supabase/supabase/tests/database; a contagem executada está no artifact pgtap.log, não no log do job.

### NV-137 — Ressalva de base: HEAD local a9dab6d em vez de 40f6420 (EXECUCAO_UX)
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: o HEAD agora é 3a436b1 (46 commits, PRs #211–#258)
- **Quem destrava:** —
- **Evidência:** 'git rev-parse HEAD' dá 3a436b1b2f159300d6d07242b1627e42dec16ef1, igual a origin/main. O 00-INDEX de origin/contexto também cita o HEAD 3a436b1b2f. A ressalva sobre a9dab6d/40f6420 não se aplica mais: a reverificação de 28/11 lê a árvore de 3a436b1.

### NV-138 — Ressalva de base: HEAD local a9dab6d (#214 só docs) equivalente a 40f6420 (VALIDACOES_UX_EDITORIAL)
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: o HEAD agora é 3a436b1 (46 commits desde a9dab6d, vários com código: #221, #232, #254, #255 etc.)
- **Quem destrava:** —
- **Evidência:** 'git rev-parse HEAD' dá 3a436b1. 'git log --oneline a9dab6d..HEAD' tem 46 commits. A equivalência entre a9dab6d e 40f6420 deixou de ser a base relevante.

### NV-139 — Números de validação de 22/09 (323 Vitest, 90 Chromium, 82 Firefox/WebKit, cobertura 54,20%/90,93%, 474 pgTAP)
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: suítes e cobertura mudaram; os números de 22/09 estão superados
- **Quem destrava:** —
- **Evidência:** No HEAD 3a436b1 (GitHub MCP, logs), o Vitest tem 657 aprovados e o Playwright Chromium 153 (job 141049712674). Firefox e WebKit somam 143 (job 141051558149). A cobertura agregada 'All files' é 61.04 stmts / 55.68 branches / 54.95 funcs / 66.48 lines, e o step 'Enforce unit and API coverage thresholds' passou; o percentual específico das APIs não foi extraído. O pgTAP está verde, com soma de plan() = 1031 em 38 arquivos.

### NV-145 — Nota de base da auditoria: HEAD local era a9dab6d (só docs, #214) e não 40f6420; análise de código vale para os dois
- **Estado:** OBSOLETO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: HEAD agora é 3a436b1 (#258), 45 commits depois de a9dab6d (PRs #211-#258)
- **Quem destrava:** —
- **O que falta:** Nada a implementar: era ressalva de método da auditoria de 20/11. A base agora é 3a436b1, e qualquer conclusão do FREESHOP_BENCHMARK feita sobre 40f6420/a9dab6d precisa ser relida contra 3a436b1.
- **Evidência:** git log -1 40f6420 = 19/11 'infra(ci): verify-db tolera espera...' (#210); git log -1 a9dab6d = 20/11 'chore(docs): auditoria...' (#214); git rev-list --count a9dab6d..HEAD = 45; HEAD = 3a436b1 (#258). Não é item de produto, é anotação sobre qual commit foi analisado.

### NV-148 — Uso real das fontes em produção (Inter aparece só se estiver instalado localmente?)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** O código responde sem precisar de produção. Space Grotesk é self-hosted via @fontsource com @font-face (src/styles.css:2-8, 219-232), então 'Inter' nas pilhas 'Space Grotesk','Inter',sans-serif (src/styles.css:404, 840, 980, 1134, 1296, 1351) só entra se a Space Grotesk falhar e se o aparelho tiver Inter instalado. A única Inter servida pelo site leva outro nome de família, 'Promo Signature Inter' (src/components/GiftLoversSignature.css:2-8, woff2 de @fontsource/inter), usada só na assinatura do rodapé (GiftLoversSignature.css:44; Layout.tsx:212). O corpo usa system-ui (styles.css:236). Nenhum desses arquivos mudou desde a9dab6d (git diff --stat). Termos buscados: fontsource/inter, 'Inter', @font-face, fonts.googleapis. Uma conferência visual em DevTools (Rendered Fonts) só confirmaria o que o CSS já determina.

### NV-151 — Qualidade da imagem do hero (adultos, sem texto, sem logos) conforme o prompt do §13
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Inspeção visual feita hoje de public/images/hero-gen-z-v2-1024.webp (1024x576, convertido para PNG no scratchpad): três adultos jovens em estúdio com garrafa inox, mochila, camiseta e caixa kraft. Não há texto legível, logotipo, marca, preço nem tela com conteúdo, e há espaço livre à esquerda. Isso bate com as restrições do prompt em docs/GEN_Z_RESEARCH.md:162-178. Onde a imagem é usada: src/pages/HomePage.tsx:134-139 (srcset 640/828/1024/1672), src/components/Seo.tsx:30, index.html:15 (og:image), public/hero-preload.js:6. O arquivo não muda desde e4e1c9b (08/09). Só a variante 1024 foi inspecionada; as outras são redimensionamentos dela.

### NV-152 — 'Build structural Graphify map' e o job que roda ledger:check (validate) são obrigatórios na branch protection de main
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (quality.yml mudou em 71d41c6/#241 só no setup e no cache; ledger:check continua no job validate)
- **Quem destrava:** —
- **Evidência:** MCP GitHub get_branch_protection(main) em 28/11: required_status_checks.strict=true, contexts=['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser'], enforce_admins=true, required_conversation_resolution=true, required_approving_review_count=0. get_branch_rules(main)=[] (não há ruleset). ledger:check fica no job validate: .github/workflows/quality.yml:20 (validate:) e :54 (run: npm run ledger:check). O job 'Build structural Graphify map' está em .github/workflows/graphify.yml:21. A última run em main (3a436b1, run 46167981498) terminou com success.

### NV-155 — Homologação do pin Graphify 0.9.105 e ausência de laudo para 0.9.97/0.9.103
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** O pin no código bate com o doc: requirements-graphify.txt:17 graphifyy[sql]==0.9.105 e :18 tree_sitter_sql==0.3.13; .graphify.project.json graphifyVersion='0.9.105'. O wrapper recusa versão divergente, como registrado em docs/GRAPHIFY_09105_EVALUATION_20261117.md:7, e o erro está coberto em tests/graphify-tools.node.mjs:567. O laudo existe (docs/GRAPHIFY_09105_EVALUATION_20261117.md, comparação com 0.9.94) e a ausência de laudo para 0.9.97 e 0.9.103 se confirma por ls docs/GRAPHIFY_0* (só 0968, 0994, 09105), exatamente como diz docs/GRAPHIFY.md:13. O check obrigatório roda pip install -r requirements-graphify.txt e graph:doctor/build/check/benchmark (.github/workflows/graphify.yml:43-57), e a run em main 3a436b1 (46167981498) deu success, então a versão fixada funciona na CI hoje.

### NV-157 — docs/GRAPHIFY.md — se o check obrigatório 'Build structural Graphify map' passa hoje depende do estado remoto do GitHub Actions
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (git log a9dab6d..HEAD vazio para docs/GRAPHIFY.md, .github/workflows/graphify.yml)
- **Quem destrava:** —
- **O que falta:** nada
- **Evidência:** github_list_runs_for_workflow(graphify.yml, branch=main): run 46167981498, head_sha 3a436b1 (= HEAD do brief), conclusion=success, criado 2026-11-28T16:58:40Z. github_list_workflow_run_jobs: job 'Build structural Graphify map' (job_id 141049713455) success, todos os 12 passos success. github_get_branch_protection(main): required_status_checks.contexts inclui 'Build structural Graphify map', strict=true.

### NV-161 — docs/GRAPHIFY_09105_EVALUATION_20261117.md — se a migration 20260923120000 foi aplicada no Supabase isolado
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** nada
- **Evidência:** git show origin/contexto:docs/contexto/supabase/migrations.md linha 62: '| 20260923120000 | audit_security_reliability_hardening | 45 |' no ledger remoto regerado a cada 10min. tables.md:18 confirma a tabela site_private.erased_customer_identities criada por ela existe hoje no banco isolado.

### NV-162 — docs/GRAPHIFY_09105_EVALUATION_20261117.md — se 'Build structural Graphify map' é check obrigatório na branch protection
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** nada
- **Evidência:** github_get_branch_protection(adm01-debug/Promo_Brindes_V1, main): required_status_checks.contexts = ['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser'], strict=true. Consistente com AGENTS.md.

### NV-163 — docs/GRAPHIFY_0968_EVALUATION_20261005.md — resultado real do benchmark 10/10 e das métricas com a 0.9.105
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** nada quanto ao resultado de hoje; as métricas 0.9.48→0.9.68 citadas no corpo do documento são fotografia histórica de 05/10, não precisam bater com hoje.
- **Evidência:** github_get_job_logs(job 141049713455, run 46167981498, HEAD 3a436b1): 'Graphify: benchmark estrutural aprovado (10/10); relatório em graphify-out/BENCHMARK.md.' BENCHMARK.md do artefato baixado: 10 cenários GR40-01..10, todos ok/ok, 'Resultado: 10/10 cenários recuperados nos dois métodos.' project-meta.json: 2483 nós/7324 relações (código), 464/742 (SQL), 735 referências TS, graphifyVersion 'graphify 0.9.105'.

### NV-164 — docs/GRAPHIFY_0968_EVALUATION_20261005.md — se graphify-quality.mjs aplica algum limiar sobre comunidades pequenas (critério 3)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** nada
- **Evidência:** scripts/graphify-quality.mjs:339: 'const thinCommunities = [...communities.entries()].filter(([, nodes]) => nodes.length > 0 && nodes.length < 3);' — comunidades com 1-2 nós são 'thin', contabilizadas separadamente (:367) e omitidas do relatório principal mas mantidas no JSON. project-meta.json do build de hoje confirma: 'thinCommunities': 1.

### NV-167 — docs/GRAPHIFY_0994_EVALUATION_20261027.md — se site_private.admin_audit_log continua presente no grafo SQL com a migration de origem
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** localizar o ID exato dentro de database/graph.json do artefato do run 46167981498 (mesmo limite de ferramenta das demais pendências deste lote); a existência da tabela/migration já está confirmada independentemente do grafo.
- **Evidência:** site-supabase/supabase/migrations/20260916210000_add_admin_write_audit.sql contém 'create table site_private.admin_audit_log'. origin/contexto:docs/contexto/supabase/tables.md:7 lista a tabela como existente hoje no banco isolado. O corpus de banco do build de hoje tem 464 nós (inclui as migrations do diretório completo), sem razão estrutural para a declaração ter sido perdida.

### NV-168 — docs/GRAPHIFY_0994_EVALUATION_20261027.md — benchmark 10/10 na versão atual (0.9.105)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** nada
- **Evidência:** Idêntico a NV-163: .github/workflows/graphify.yml:57 roda graph:benchmark dentro do check obrigatório; log do job 141049713455 (run 46167981498, HEAD 3a436b1) confirma 'Graphify: benchmark estrutural aprovado (10/10)'; BENCHMARK.md do artefato mostra os 10 cenários ok/ok.

### NV-170 — Resultado atual do benchmark Graphify (10/10) e do graph:status na CI
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** GitHub Actions, workflow 'Graphify structural map', run 46167981498 (push main, HEAD 3a436b1, 2026-11-28T16:58:40Z), job 141049713455, step 'Build and validate structural map': log 'Graphify: ATUAL — 2483 nós, 7324 relações; commit de origem 3a436b1b2f159300d6d07242b1627e42dec16ef1.' e 'Graphify: benchmark estrutural aprovado (10/10); relatório em graphify-out/BENCHMARK.md.'

### NV-171 — Documentação de recuperação do Graphify (linha 15) — não é evidência de código por si só
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** docs/GRAPHIFY.md:84-86 (seção Recuperação); scripts/graphify-local.mjs:228-232 (atomic()), :837,846 (rename() do candidato validado sobre o grafo publicado), usado em :869,911,983,1156; teste 'trava de build órfã é recuperada; trava de processo vivo é respeitada' passou no run 46167981498.

### NV-189 — PrivacyPage.tsx:16-17 e QuotePage.tsx:492: citados a partir da auditoria consolidada, não reabertos
- **Estado:** IMPLEMENTADO (veredito: MUDOU)
- **Mudou desde 20/11:** sim: commits 66ed450 (PR #220, F-30, 21/11) e 18eebb5 (PR #243, F-17), ambos após a9dab6d
- **Quem destrava:** —
- **O que falta:** Nada para PF-17 (texto honesto de entrega) e PF-30 (self-service LGPD). PF-15 (checkbox de WhatsApp sempre visível, sem sinal de canal ligado) continua sem correção de código — fora do escopo literal deste item.
- **Evidência:** src/pages/PrivacyPage.tsx hoje, seção 8 (linha 20): estados reais "Enviada"/"Registrado para envio"/"Indisponível no momento" (antes prometia "cópia pelo WhatsApp"). Seção 9 (linha 21): self-service de acesso/exportação/correção/autoexclusão, com src/lib/customerAccount.ts:175,205 chamando RPCs export_my_data/correct_my_data; migrations site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql (34 asserções) e 20261122080000_include_message_text_in_export.sql (2), aplicadas no ledger remoto (origin/contexto:docs/contexto/supabase/migrations.md:76,82). Citação original: docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:381.

### NV-198 — UX01/LK01, GR29/GR38 — itens documentais, sem entregável de código
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** docs/PLANO_UX_100_ETAPAS_20260909.md e docs/RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md existem; AGENTS.md (GR29) orienta consulta às fontes; docs/GRAPHIFY.md (GR38) tem seções Comandos/Operação diária/Benchmark/Recuperação. A observação do item não é lacuna — é a descrição correta do que esses itens sempre foram.

### NV-200 — UX82 — fallback de capa não conferido linha a linha, só existência de coverQuery por coleção
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Teste automatizado dedicado para as duas camadas do fallback (hoje só há garantia por leitura de código).
- **Evidência:** src/pages/CatalogsPage.tsx:26-62 (CatalogCover): sem produto → cartão estilizado sem <img> (sem imagem quebrada); com produto e URL quebrada → onError troca para PRODUCT_PLACEHOLDER (src/lib/images.ts:5-10) com guarda contra loop. Mecanismo reaproveitado em 8+ arquivos. Nenhum teste dedicado encontrado.

### NV-202 — A01 — se o alias público ainda serve a tela de login da Vercel (depende de Deployment Protection remoto)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (resolvido desde 12/09, reconfirmado hoje)
- **Quem destrava:** —
- **Evidência:** run 46167981573 (Release isolated database then Vercel, HEAD 3a436b1, 28/11, conclusion success), job 'Build and deploy to Vercel production', passo 'Smoke the public production domain after promotion' (conclusion success, 17:12:49 UTC) — scripts/smoke-deployment.mjs:94-100 confirmou 200+CSP/X-Frame da app em /, /catalogo, /catalogos, /datas-comemorativas no domínio público real após a promoção de hoje.

**64 continuam NÃO VERIFICADO** (dependem de painel/credencial fora do alcance desta sessão) — lista:

| NV | Por que continua não verificado |
| --- | --- |
| NV-006 | Confirmado indiretamente só o trio do banco. RESEND_API_KEY, SITE_EMAIL_FROM, RESEND_WEBHOOK_SECRET, WHATSAPP_ACCESS_TOKEN/PHONE_NUMBER_ID/QUOTE_TEMPLATE/GRAPH_API_VERSIO |
| NV-013 | Confirmar no painel Vercel (Project `juca1/promo-brindes-v1` → Analytics) que o recurso está habilitado e que um evento sintético sem PII aparece; esta sessão não tem MCP |
| NV-016 | Reexecução completa de Vitest/Node/E2E para confirmar contagens — proibido reexecutar a suíte inteira pela regra 6 do brief desta reverificação. Rodei apenas `npm run bui |
| NV-019 | Checar em Vercel → Project Settings → Environment Variables se VITE_SUPABASE_PUBLISHABLE_KEY existe em Production/Preview. Não há MCP de Vercel nesta sessão (só leitura d |
| NV-022 | Reexecutar Vitest/Node/Playwright completos para contar casos de teste atuais — vedado pela regra 6 do brief desta reverificação (não rodar a suíte inteira). |
| NV-025 | Confirmar ausência de DDL fora do fluxo de migrations (admin_ddl_log/admin_audit_log) e de mudança de env var na Vercel; exige Supabase audit log (service_role) e históri |
| NV-027 | Ler vercel env ls / painel Vercel para as flags e para COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN, RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_*. |
| NV-029 | Rodar suíte Axe/Playwright de acessibilidade (Checkpoint 7) ou QA visual manual; sem navegador/axe disponível nesta sessão somente-leitura. |
| NV-030 | Rerodar npm run check/test:e2e para confirmar contagens atuais (fora do escopo somente-leitura desta sessão, regra 6). |
| NV-037 | Ler no painel/API de management da Vercel (Production): COMMERCIAL_TEAM_WEBHOOK_URL, COMMERCIAL_TEAM_WEBHOOK_TOKEN, RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_*; e a confi |
| NV-038 | Não encontrei a frase literal em analise-prs/RELATORIO_PRS.md na revisão de HEAD (git show 3a436b1:analise-prs/RELATORIO_PRS.md, 190 linhas, sem ocorrência de 'HEAD' ou ' |
| NV-042 | Ler as env vars de Production na Vercel: RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_WEBHOOK_VERIFY_TO |
| NV-047 | Ler esses 7 arquivos (ainda existem, intocados por este lote) e cruzar seus achados com o código/banco atuais, se o dono quiser cobertura completa — o item em si só docum |
| NV-048 | Rodar a suíte completa (Vitest + pgTAP) para ter uma contagem real, em vez da aproximação por regex (it/test + soma de plan(N)) — a regra 6 deste lote proíbe rodar a suít |
| NV-051 | Duas das três partes foram confirmadas. Falta só a retenção de 09–11/10: /api/retention é cron da Vercel (vercel.json:7, '0 3 * * *'), não do GitHub Actions, então os log |
| NV-053 | A causa HTTP 402 (cota) e a cota atual não aparecem pela API de leitura usada aqui. Duas formas de confirmar: (a) o dono olha em github.com/settings/copilot (uso e fatura |
| NV-055 | Ler as env vars do ambiente Production do projeto Vercel juca1/promo-brindes-v1, só os nomes: COMMERCIAL_TEAM_WEBHOOK_URL, COMMERCIAL_TEAM_WEBHOOK_TOKEN, e, para o canal  |
| NV-058 | Este item é só um ponteiro: o estado de cada PF (PF-14, 15, 17, 18, 19, 20, 21, 27, 30, 42) deve vir do resultado próprio de cada uma, que não está neste lote. Fiz amostr |
| NV-060 | Ler a linha 'retention' de site_private.cron_heartbeats (last_ok_at, last_failed_at, consecutive_failures, last_failure_detail) no banco isolado xlzmclcjdncjfdrjxclt. Não |
| NV-064 | Estado remoto: env de produção da Vercel, inacessível daqui (a saída para promo-brindes-v1.vercel.app foi recusada pelo proxy, 403). Quem lê: o dono, ou um agente com MCP |
| NV-067 | Estado remoto: env de produção da Vercel. Quem lê: o dono, ou um agente com MCP/CLI Vercel ('vercel env ls production' no projeto juca1/promo-brindes-v1). Alternativa: in |
| NV-068 | Estado remoto: env de produção da Vercel, e o banco não guarda o sinal. Quem lê: o dono ou um agente com acesso Vercel. Dois caminhos: 'vercel env ls production' (procura |
| NV-080 | Ler, no banco isolado de produção (xlzmclcjdncjfdrjxclt), se sobrou algum lead ou orçamento sintético de 08-09/09 (ex.: e-mails de teste em site_private.quote_requests e  |
| NV-086 | O dono precisa ler o estado na própria máquina: `systemctl --user status repo-maintenance.service`, `systemctl --user list-timers \| grep repo-maintenance` (confirma o hor |
| NV-089 | Resolvido hoje: ledger e lint remotos (ATV-01..05). Continua sem leitura: (1) Auth do projeto xlzmclcjdncjfdrjxclt (Site URL, Redirect URLs, senha mínima de 8, MFA, Twili |
| NV-090 | Foi execução humana sem artefato. Para fechar: quem rodou (dono ou QA) precisa anexar o registro de 09/09, ou alguém precisa repetir em produção o login real, a associaçã |
| NV-091 | (1) Remoto: o dono precisa ler as Redirect URLs em Supabase > Authentication > URL Configuration do xlzmclcjdncjfdrjxclt e confirmar que https://promo-brindes-v1.vercel.a |
| NV-096 | Execução dos crons: há indício forte, mas não prova por cron. Credenciais: sem leitura. O dono precisa ler (1) Vercel > juca1/promo-brindes-v1 > Settings > Cron Jobs/Logs |
| NV-098 | Resolvido hoje: (a) todas as migrations estão aplicadas no xlzmclcjdncjfdrjxclt e (b) pg_cron e pg_net seguem não instalados. Continua aberto: (c) se OPERATIONS_ALERT_WEB |
| NV-113 | Estado remoto da Vercel: alguém com acesso ao projeto juca1/promo-brindes-v1 (dono) precisa confirmar que existem no ambiente Production RESEND_API_KEY, SITE_EMAIL_FROM,  |
| NV-114 | Só o dono pode dizer se tem esse material aprovado e entregá-lo. Ele está fora do repositório: não há nenhum PDF em public/ e nenhum case ou depoimento publicado. |
| NV-116 | O dono, ou quem tiver acesso à Vercel, precisa listar as env vars do ambiente Production de juca1/promo-brindes-v1: RESEND_API_KEY, SITE_EMAIL_FROM, RESEND_WEBHOOK_SECRET |
| NV-122 | Alguém precisa ler: (a) na Vercel juca1/promo-brindes-v1, em Settings > Environment Variables (Production), se existem RESEND_API_KEY, WHATSAPP_*, COMMERCIAL_TEAM_WEBHOOK |
| NV-123 | O dono, ou quem tem acesso, precisa ler: o Google Search Console e o Bing Webmaster da propriedade promo-brindes-v1.vercel.app (cobertura, sitemap enviado e lido) e os de |
| NV-126 | A parte das vars do catalog-contract.yml está resolvida. Continua pendente, para o dono ou quem tem acesso à Vercel e aos provedores: (a) as env vars de Production na Ver |
| NV-132 | Ler a lista de env vars (só nomes) de Production na Vercel juca1/promo-brindes-v1: quem tem acesso ao painel ou ao CLI. Alternativa em engenharia: um step no release.yml  |
| NV-134 | Continua sendo estado remoto da Vercel: os valores entram no bundle pelo 'vercel pull --environment=production' (release.yml:199), e nenhum log nem smoke imprime ou checa |
| NV-140 | Hoje existem sinais indiretos. O banco está configurado: o smoke de produção dá 'configuração do banco saudável' e /api/health retorna ok. Os crons estão vivos: a tabela  |
| NV-141 | A instrumentação está ativa e o script responde em produção. Não dá para ver se os eventos chegam ao painel nem se alguém os usa. O dono, ou quem tiver acesso ao projeto  |
| NV-144 | Continua remoto: a Vercel não é acessível e o proxy recusa promo-brindes-v1.vercel.app. O dono, ou quem tiver acesso ao projeto juca1/promo-brindes-v1, precisa abrir Verc |
| NV-146 | É medição externa do site concorrente, não entregável do código. Para confirmar, alguém precisa repetir a medição (Lighthouse/DevTools mobile) no site da Free Shop e comp |
| NV-147 | Depende de estado remoto no Google. Quem tem acesso à propriedade no Search Console (o dono) precisa abrir Melhorias/Rich results de promo-brindes-v1.vercel.app e rodar o |
| NV-150 | Depende do dado do banco canônico doufsxqlfjyuvxuezpln (product.materials) e de alguém do cadastro/comercial atestar a origem de cada material. Não há campo de prova/cert |
| NV-153 | Depende da máquina local do dono. O dono precisa rodar no clone dele 'git config --get core.hooksPath', que deve terminar em .tools/repo-automation/hooks, ou 'npm run aut |
| NV-159 | reexecutar a comparação 0.9.94×0.9.105 de forma independente (instalar as duas versões em ambientes Python separados) para validar os números de forma externa ao próprio  |
| NV-169 | Checkout de 84847d5, npm run graph:build nesse commit e comparar números/hash com o relatório de 11/09. |
| NV-172 | Criar (se o dono quiser) um registro rastreável de aprovação de copy, nos moldes do PF-56 (aprovação visual); hoje não existe equivalente para voz. |
| NV-173 | Agendar e executar pesquisa com usuários reais; não há substituto por leitura de código. |
| NV-174 | Construir lint/checklist de tom e rodar contra todas as strings de usuário em src/ e api/, ou delegar a subagente dedicado. |
| NV-175 | Ler o valor real da env var na Vercel (painel ou API de gestão). |
| NV-176 | Confirmar no painel Resend (domínio autenticado, remetente) e no painel Meta/WhatsApp Cloud API (número, template aprovado). |
| NV-177 | Abrir painel Vercel Analytics (Custom Events) e confirmar nomes de evento e suporte do plano. |
| NV-178 | Abrir painel Vercel Speed Insights e ler LCP/INP/CLS p75 por dispositivo. |
| NV-179 | Nenhum artefato de código a verificar; depende de ata de sessão com compradores, inventário de acervo com direitos e registro de aprovação de protótipo de jornada. |
| NV-184 | Ler o painel da Vercel (ou `vercel env ls`) para confirmar os valores reais de produção dessas variáveis. |
| NV-186 | Abrir o painel de Vercel Analytics (Custom Events) e confirmar que os eventos de src/lib/analytics.ts chegam de fato. |
| NV-187 | Ler o painel/`vercel env ls` de produção para os seis nomes citados. |
| NV-188 | Usar o depurador de prévia de cada canal social (ex.: Facebook Sharing Debugger) e o Google Search Console já indexado. |
| NV-196 | Re-ensaio individual por linha das ~230 entradas da matriz contra seus critérios de aceite originais; fora do escopo deste lote. |
| NV-197 | Painel Vercel (Settings → Environment Variables; Analytics/Speed Insights) e Supabase management (Authentication → URL Configuration) do projeto isolado; X-Robots-Tag não |
| NV-199 | Inspeção visual renderizada (captura de tela desktop e mobile) dos seis critérios estéticos específicos; esta sessão é somente leitura de texto/código, sem navegador. |
| NV-201 | Mesmo de NV-196: re-ensaio retroativo por linha contra os critérios da matriz de 11/09, se exigida certificação histórica completa. |
| NV-203 | Leitura do painel Vercel (Settings → Environment Variables) confirmando presença/valor de RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID |
| NV-204 | Leitura do painel Vercel (Settings → Environment Variables) para os valores reais de produção; flags VITE_* são embutidas em build pela Vercel a partir das suas próprias  |

**54 com outro estado**:

| NV | Estado | Nota | Quem |
| --- | --- | --- | --- |
| NV-004 | PARCIAL | A-017 resolvido e A-016 resolvido para as duas RPCs. Continua o default privilege remoto do schema public (owner postgres) que dá EXECUTE a service_ro | ENG-REGRA8 |
| NV-005 | BLOQUEADO | Exposição confirmada hoje. A correção (E-021) exige alterar privilégios no canônico doufsxqlfjyuvxuezpln, que AGENTS.md trata como somente leitura e P | DONO |
| NV-007 | DIVERGÊNCIA | O documento é de 24/09 e afirma 'Nenhuma etapa foi executada' (PLANO_100.md:5), mas pelo menos E-007 (release/Vercel, ver NV-003/NV-012), E-013 (ACL d | ENG |
| NV-015 | PARCIAL-VALIDAÇÃO | O EXPLAIN real num fixture com registros spam e não-spam, comparando os dois índices, continua sem ser executado — não há MCP com acesso SQL ao projet | ENG |
| NV-021 | PARCIAL-VALIDAÇÃO | RELATORIO_CI.md cita dezenas de run IDs históricos específicos (ex.: 40468755170, 40534110789, 40537938425 etc.) de PRs antigas (#99, #106); não recon | — |
| NV-026 | DIVERGÊNCIA | Confirmar fila site_notification_queue_health eligible/exhausted/uncertain via chamada real à RPC (Supabase management). | ENG-REGRA8 |
| NV-028 | DIVERGÊNCIA | Nada no código deste site; qualidade de dado na origem continua bloqueada no canônico (dono Promo Gifts). | DONO |
| NV-035 | DIVERGÊNCIA | Atualizar as 3 citações de linha em DATABASE_FUNCTION_CONTRACTS.md (api/retention.ts:169→177-180, :182→190-193, :286→322). | ENG |
| NV-036 | DIVERGÊNCIA | Nada de código; é contagem que desatualiza a cada PR nova — releitura viva via MCP é o caminho. | — |
| NV-045 | PARCIAL | A listagem de R01-R04 existe na fonte primária (não no resumo criticado); falta cruzar cada um — e R02/R05-R07 de entrega transacional, e os '3 defeit | ENG |
| NV-054 | PARCIAL | PF-66 e PF-67 estão IMPLEMENTADOS. Falta o PF-70: criar ruleset (hoje []), ligar required_linear_history (hoje false) e tornar CodeQL ('Analyze JavaSc | ENG-REGRA8 |
| NV-057 | DIVERGÊNCIA | As 12 substituições estão confirmadas. O doc analise-prs/decisoes.md (D-03) está defasado ao dizer que #57/#59 'NUNCA aplicados': o conteúdo das duas  | ENG |
| NV-059 | PARCIAL | F-66 e F-67 estão IMPLEMENTADOS. Falta o F-70: ruleset (list_rulesets=[]), linear history (false) e CodeQL/dependency-review como obrigatórios. A desc | ENG-REGRA8 |
| NV-061 | PARCIAL | As 6 divergências de #185 seguem corrigidas, mas sobrou defasagem nova. (1) DATABASE_FUNCTION_CONTRACTS.md:50,53,70 citam api/retention.ts:286 para 50 | ENG |
| NV-065 | PARCIAL | As duas RPCs já convergiram no remoto. A causa raiz de A-016 continua: o default ACL remoto de funções novas em public (owner postgres) ainda dá EXECU | ENG-REGRA8 |
| NV-066 | BLOQUEADO | A exposição continua. Corrigir exige mexer no projeto canônico doufsxqlfjyuvxuezpln (revogar colunas de v_products_public ou trocar o consumidor), o q | DONO |
| NV-077 | DIVERGÊNCIA | Atualizar docs/AUDITORIA_REFS_AUTOSAVE_20261118.md:59-68. O documento diz que nada pode ser apagado e que as 3 tags são a rede de segurança, mas elas  | DONO |
| NV-081 | DIVERGÊNCIA | O repositório está PÚBLICO, ao contrário do que diz docs/AUDIT_REPORT_20260908.md:40 ('GitHub privado'). O dono precisa confirmar se a visibilidade pú | DONO |
| NV-082 | DIVERGÊNCIA | Os números do relatório estão defasados. Faltam duas coisas: (1) a cobertura cores/materiais não mapeados, que não foi recalculada; é preciso rodar a  | ENG |
| NV-084 | BLOQUEADO | O P0 continua aberto. Precisa de: decisão do dono e plano transacional junto com o time do Promo Gifts V4 (AGENTS.md proíbe alterar o Promo Gifts por  | DONO |
| NV-087 | DIVERGÊNCIA | Escolher uma de duas saídas: (a) corrigir docs/AUTOMACAO_LOCAL.md:39 para dizer que tests/validate-commercial-claims.node.mjs, tests/validate-persuasi | ENG |
| NV-100 | PARCIAL | Faltam asserções throws_ok com o nome da mensagem para 42 das 82 mensagens. Hoje nenhum pgTAP cita estas mensagens: adjustment_id_required, adjustment | ENG |
| NV-101 | DIVERGÊNCIA | Hoje o schema public tem 419 tabelas (tipos r/p, incluindo 27 partições), todas as 419 com RLS. Falta regenerar docs/DATABASE_INVENTORY_PRINCIPAL.md c | ENG |
| NV-102 | DIVERGÊNCIA | As estimativas são um retrato de 17/09 e o documento não cobre 22 tabelas que existem hoje. Falta regenerar com reltuples atual (ou list_tables) pelo  | ENG |
| NV-103 | DIVERGÊNCIA | Restam 10 das 11. `_backup_stock_daily_summary_20260618` (202.229 linhas estimadas no documento) não existe mais em nenhum schema, então precisa sair  | ENG |
| NV-105 | PARCIAL | A fase A está correta no remoto. A fase B não foi feita: o anon ainda lê v_products_public, product_variants e v_variant_sale_prices_public. Revogar e | DONO |
| NV-115 | PARCIAL-VALIDAÇÃO | Falta ler os dados de campo (LCP/INP/CLS por rota) no painel Speed Insights do projeto Vercel juca1/promo-brindes-v1 e compará-los com o orçamento de  | DONO |
| NV-119 | BLOQUEADO | Falta o material real: fotos de produtos e entregas e cases de clientes, com autorização de uso. A responsabilidade é do dono e da área de conteúdo. D | CONTEÚDO |
| NV-120 | PARCIAL | Nenhum workflow roda lint contra o banco remoto: só existe 'supabase db lint --local' (database.yml:48, verde em 46167981433). Para fechar o 'lint rem | ENG-REGRA8 |
| NV-124 | PARCIAL | PF-57, BLOQUEADO (CONTEÚDO): faltam os PDFs ou revistas reais e os direitos de uso. PF-58, BLOQUEADO (CONTEÚDO): faltam o acervo de cases e fotos próp | CONTEÚDO |
| NV-127 | BLOQUEADO | PF-02: os estados operacionais já existem via back-office, mas não há responsável por pedido nem SLA ou prazo. O dono precisa decidir a regra (quem at | DONO |
| NV-130 | DIVERGÊNCIA | O ci-health.yml declara cron diário ('0 6 * * *', .github/workflows/ci-health.yml:4-6), mas no GitHub está 'disabled_manually' desde 16/11, sem decisã | ENG-REGRA8 |
| NV-133 | PARCIAL | Os números de 01/10 são históricos e não se reproduzem mais. A bateria de hoje no HEAD 3a436b1 está verde e é maior. Já o SonarCloud não roda mais: nã | DONO |
| NV-135 | PARCIAL-VALIDAÇÃO | A presença das RPCs e a reconciliação do ledger estão confirmadas. Falta ensaiar de novo o ciclo criar → ler → revogar de um link compartilhado em pro | ENG |
| NV-142 | BLOQUEADO | O comercial (dono) precisa definir responsável, atribuição, SLA e feriados. Só então há migration aditiva de colunas de responsável/prazo em quote_req | DONO |
| NV-143 | DIVERGÊNCIA | O bug é real. O cliente tira o acento do termo e manda 'ilike' contra colunas acentuadas no canônico. Resultado: buscar 'térmica' vira '%termica%', qu | ENG |
| NV-149 | PARCIAL | Falta auditoria manual de toque/foco em celular e desktop (PF-104) ou um teste automatizado que meça o bounding box de cada controle interativo e exij | ENG |
| NV-154 | PARCIAL | A integridade estrutural está verde, mas ninguém conferiu de novo as 230 linhas contra 3a436b1. O próprio #253 registra UX58 citando #252 'ainda fora  | ENG |
| NV-156 | PARCIAL | As rodadas em 0.9.48 e 0.9.68 são históricas e não há saída versionada que as prove (graphify-out/BENCHMARK.md é ignorado pelo Git). Só a 0.9.105 tem  | — |
| NV-158 | PARCIAL | localizar CartAction, CustomerQuoteEvent e OccasionIdea individualmente dentro de graph.json (2483 nós, artefato real do run 46167981498) — a ferramen | ENG |
| NV-160 | PARCIAL-VALIDAÇÃO | indexar graph.json/database/graph.json do artefato do run 46167981498 (fora desta sessão, ou com ferramenta que faça grep de conteúdo) para confirmar  | ENG |
| NV-165 | PARCIAL | mesmo de NV-158/NV-160: indexar graph.json do artefato do run 46167981498 para os três símbolos restantes (CartAction, CustomerQuoteEvent, OccasionIde | ENG |
| NV-166 | DIVERGÊNCIA | nada quanto à citação (confirmada correta por leitura direta); rodar graph:build com 0.9.48 e 0.9.94 de novo só seria necessário para reauditar de for | — |
| NV-180 | PARCIAL-VALIDAÇÃO | Ensaio deliberado (forçar smoke pós-promoção a falhar fora de produção) para provar o caminho de rollback de ponta a ponta, ou aguardar/registrar a pr | ENG-REGRA8 |
| NV-181 | PARCIAL | Nomear/criar um teste de regressão dedicado para B07 (sobrescrita tardia de quantidade no WebKit); hoje só há cobertura por suíte ampla + retries=2 ge | ENG |
| NV-182 | PARCIAL | Decidir se scripts/graphify-local.mjs passa a registrar source_location também para type_reference e dynamic_import, ou se o critério de aceite de GR1 | ENG |
| NV-183 | PARCIAL | Nada para AC02/AC12 (resolvidos por código). UX57: novo ciclo real criar-abrir-revogar link compartilhado em produção. UX59: homologação de retomada a | DONO |
| NV-185 | PARCIAL | Decisão do dono sobre manter o repositório público (artefatos de CI baixáveis por qualquer conta do GitHub) e sobre ligar secret_scanning_non_provider | ENG-REGRA8 |
| NV-190 | PARCIAL | Nada de código a reabrir; depende do catálogo (Promo Gifts) fornecer dados de personalização por família e múltiplo de compra. PF-46 continua BLOQUEAD | CONTEÚDO |
| NV-191 | PARCIAL-VALIDAÇÃO | Medição real de taxa de flakiness por teste (não existe hoje) para afirmar B07 estável; ou teste de regressão nomeado e dedicado (ver NV-181). | ENG |
| NV-192 | PARCIAL | Nada de código para AC12. UX54: pesquisa com compradores. UX77/LK37: ciclo real e aceite operacional em produção. Flag VITE_PERSISTENT_SHARED_SELECTIO | DONO |
| NV-193 | PARCIAL | Ampliar e2e para outros pontos de retorno (paginação, filtro, busca); mecanismo e o único cenário testado (produto→catálogo) já funcionam. | ENG |
| NV-194 | BLOQUEADO | Dono definir a regra comercial de múltiplo de compra por produto; sem isso não há o que modelar no contrato/código. | DONO |
| NV-195 | PARCIAL | Releitura linha a linha dos 16 subitens contra scripts/graphify.mjs — volume fora do orçamento deste lote; risco de desvio já é zero porque nenhum arq | ENG |

## H.2 — Lotes `nv-018` a `nv-027` (NV-205 a NV-319, 115 itens), reprocessados na fatia 14 de 29/11/2026

Estes 115 itens não tinham sido reprocessados nas rodadas anteriores por limite de uso (ver nota antiga acima). Reprocessados agora com contraprova cética completa (115 de 115, 0 falhas de contraprova) — fecha a cobertura dos 319 itens "NÃO VERIFICADO" catalogados em 20/11. Resumo: a maioria continua NÃO VERIFICADO de fato (estado remoto da Vercel/Analytics/Search Console, ou decisão/conteúdo/pessoas fora do alcance de leitura de repositório); uma minoria resolveu via GitHub MCP (leitura), grafo ou snapshot do banco isolado.

### NV-205 — UX79/UX98/LK50/UX100 — ledger remoto, dry-run e check Supabase Preview (estado remoto Supabase/GitHub)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Confirmado: as 77 migrations locais (`ls site-supabase/supabase/migrations | wc -l`) e as 77 versões do ledger remoto (`git show origin/contexto:docs/contexto/supabase/migrations.md`) coincidem exatamente — diff de versões vazio. Confirmado via MCP GITHUB-FOREVER que o check 'Supabase Preview' (id 141381076197, ref 971d8d17..., PR #272) está conclusion=skipped com summary 'No changes detected in `supabase` directory' — igual ao citado. Dry-run não executado nesta sessão: não há CLI `supabase` instalado nem credencial Supabase no ambiente (confirmado: `which supabase` vazio, nenhuma env SUPABASE_*). Falta: ENG rodar o dry-run com credencial própria; não há execução do check tocando os caminhos exatos de UX79/UX98/UX100/LK50.
- **Evidência:** ls site-supabase/supabase/migrations | wc -l = 77; git show origin/contexto:docs/contexto/supabase/migrations.md | grep -c '^| [0-9]' = 77; diff de versões normalizadas = vazio (0 divergências); which supabase (vazio) e env sem SUPABASE_* confirmam ausência de CLI/credencial; MCP github_list_check_runs(ref=971d8d174238f60f108717b0ab0a703a92b72044) → check 141381076197 'Supabase Preview' conclusion=skipped, output.summary='No changes detected in `supabase` directory...'

### NV-206 — UX73/AC04/AC06/AC07 — configuração de e-mail de autenticação e allowlist de redirect no Supabase isolado (estado remoto)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Continua impossível verificar o valor remoto real: `git show origin/contexto:docs/contexto/supabase/project-config.md` e `.../auth.md` (snapshot de 28/11) dizem explicitamente 'Configuração indisponível (Management API desabilitada)' e 'Configuração indisponível (Management API desabilitada)' para auth — ou seja, nem o snapshot automatizado consegue ler isso. O repo só tem a versão pretendida em site-supabase/supabase/config.toml (site_url e additional_redirect_urls versionados, linhas 33/36), que é código, não prova do que está ativo no projeto remoto xlzmclcjdncjfdrjxclt. Falta: DONO habilitar a Management API do projeto no painel Supabase (ou abrir o painel Authentication → URL Configuration / Email Templates) e confirmar se o allowlist e o template de e-mail batem com config.toml.
- **Evidência:** git show origin/contexto:docs/contexto/supabase/project-config.md → 'Management API desabilitada'; git show origin/contexto:docs/contexto/supabase/auth.md → 'Configuração indisponível (Management API desabilitada)'; site-supabase/supabase/config.toml:33,36 (site_url/additional_redirect_urls versionados). Nenhum MCP Supabase disponível é do projeto xlzmclcjdncjfdrjxclt (os 3 listados são de outros projetos/contas).

### NV-207 — UX92/LK49 — chegada real dos eventos no Vercel Analytics e deduplicação (painel remoto)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Nenhum MCP de Vercel Analytics está disponível nesta sessão (só GitHub leitura e os MCPs Supabase/Whaticket). O painel de Analytics da Vercel (Project → Analytics) é a única fonte que mostra se os eventos tipados de src/lib/analytics.ts realmente chegam e se há deduplicação — isso não é verificável por git/código. Falta: DONO abrir https://vercel.com/juca1/promo-brindes-v1/analytics e confirmar volume/eventos distintos de um dia real, ou conceder um MCP/token de leitura da Vercel.
- **Evidência:** Busca por MCP Vercel nesta sessão: nenhum presente (ferramentas disponíveis listadas no início da tarefa não incluem Vercel). docs/contexto não cobre Analytics (é dado de produto Vercel, fora do Supabase isolado e do GitHub).

### NV-208 — Itens de conteúdo/pesquisa UX11/12/20/26/28/91, LK02/03/05/31-35 sem artefato em código
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** CONTEÚDO
- **O que falta:** Busca negativa feita com os termos: 'case comercial', 'depoimento', 'testemunho', 'prova social', 'estudo de caso', 'time e bastidores', 'protótipo' (case-insensitive) em src/ — os 22 arquivos encontrados são todos sobre 'aplicação de produto' (productApplications.ts, 'por que este produto e ideias de uso' PF-45/#236), não sobre pesquisa com compradores reais, acervo de prova social autorizada ou fotos de equipe. Revisei as 46 mensagens de commit de a9dab6d..HEAD (git log --oneline): nenhuma cita pesquisa com usuários, recrutamento de compradores, cases publicados ou fotos/consentimento de imagem da equipe — só back-office, LGPD, notificação, WhatsApp, cron, PII, capas sociais (que são artes de calendário, não 'prova social' no sentido de depoimento). Continua exigindo trabalho humano (pesquisa, fotos autorizadas, cases reais) que não é código. Falta: CONTEÚDO/PESSOAS recrutar compradores, fotografar com consentimento e publicar 3 cases reais; DONO decidir se isso entra no roadmap.
- **Evidência:** grep -ril 'case|depoimento|testemunho|prova social|estudo de caso|time e bastidores|protótipo' src/ → 22 arquivos, nenhum sobre pesquisa/prova social real; git log --oneline a9dab6d..origin/main (46 commits, nenhum menciona pesquisa com compradores/cases/fotos de equipe); docs/MATRIZ_REVISAO_ATUAL_20260912.csv linhas 12,13,21,27,29,92,103,104,106,132-136 (reasoning ESCOPO_HERDADO_NAO_RETESTADO_INTEGRALMENTE, inalterado).

### NV-209 — Contagem de 29 pgTAP/69 migrations feita por ls/wc; testes não executados nesta verificação
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Recontei: `find site-supabase/supabase/tests/database -iname '*.sql' | wc -l` = 38 (era 29 em 12/09); `ls site-supabase/supabase/migrations | wc -l` = 77 (era 69) — confirma exatamente os números citados. Suíte pgTAP não foi executada nesta sessão (regra do brief veda rodar suíte completa em auditoria read-only, e não há CLI supabase no ambiente). PR #259 (confirmado aberta, merged=false) traz no próprio corpo "supabase test db: 39 arquivos / 1045 testes — PASS" — texto encontrado literalmente no body da PR via MCP, mas é prova da PR, não desta sessão, e 39≠38 porque #259 ainda não foi mesclada (ela adiciona 1 arquivo pgTAP novo, `adjustment_commercial_alert.test.sql`). Falta: ENG rodar `supabase test db` localmente e registrar resultado desta sessão.
- **Evidência:** find site-supabase/supabase/tests/database -iname '*.sql' | wc -l → 38; ls site-supabase/supabase/migrations | wc -l → 77; MCP github_get_pull_request(259): state=open, merged=false, body contém literalmente 'supabase test db: 39 arquivos / 1045 testes — PASS'.

### NV-210 — OPERATIONS_ALERT_WEBHOOK_URL e COMMERCIAL_TEAM_WEBHOOK_URL na Vercel de produção (estado remoto)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Sem MCP de Vercel nesta sessão, não há como ler as env vars de produção. O código em api/_lib (webhookSignature.ts e afins) e .env.example declaram os nomes, mas não o valor/presença real na Vercel. Falta: DONO abrir Vercel → Project Settings → Environment Variables (Production) e confirmar se OPERATIONS_ALERT_WEBHOOK_URL e COMMERCIAL_TEAM_WEBHOOK_URL estão definidas, ou conceder acesso de leitura via MCP Vercel.
- **Evidência:** grep -r 'OPERATIONS_ALERT_WEBHOOK_URL\|COMMERCIAL_TEAM_WEBHOOK_URL' .env.example api/ (nomes existem no código/template); nenhum MCP Vercel disponível nesta sessão para ler o ambiente de produção.

### NV-211 — Fragilidade atual do check cross-browser (histórico de runs no GitHub) — estado remoto
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Confirmado via MCP: os 10 runs mais recentes de quality.yml em main vão de 46167981500 (sha 3a436b1, 28/11) a 45290615885 (sha c93830f, 23/11), todos completed/success — exatamente a faixa citada. Check 'cross-browser' (id 141382395405, ref 971d8d17..., PR #272) conclusion=success com annotations_count=2, também confirmado via github_list_check_runs. Não li o conteúdo das 2 annotations (github_list_check_run_annotations) nesta rodada — a ressalva permanece válida: não é possível dizer se são flakiness real ou aviso cosmético sem essa leitura adicional.
- **Evidência:** MCP github_list_runs_for_workflow(owner=adm01-debug, repo=Promo_Brindes_V1, workflow_id=quality.yml, branch=main, per_page=10): 10/10 completed+success, do run 46167981500 (sha 3a436b1, 2026-11-28) ao run 45290615885 (sha c93830f, 2026-11-23); github_list_check_runs(ref=971d8d174238f60f108717b0ab0a703a92b72044) → check 'cross-browser' id 141382395405 conclusion=success, output.annotations_count=2.

### NV-212 — Afirmação de que o contêiner de agente só tem Chromium (ambiente, não código)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** PESSOAS
- **O que falta:** Confirma-se que isso é mesmo uma limitação de ambiente, não decidível por leitura de código: playwright.config.ts define 4 projects (desktop-chromium, mobile-chromium, desktop-firefox, desktop-webkit — linhas 28-31), ou seja, o código cobre cross-browser; mas nesta sessão não há cache `~/.cache/ms-playwright` nem qualquer diretório playwright instalado (`find / -iname '*playwright*' -type d` só achou pastas de perfil/artefato temporário, nenhum binário de browser) — então nem eu, nem necessariamente o agente da rodada anterior, teria firefox/webkit instalados localmente para rodar e2e sem CI. Isso é uma característica do contêiner de cada sessão, não do repositório, e pode variar entre agentes/execuções. Falta: PESSOAS/ENG decidir se agentes de auditoria devem ter os 3 browsers pré-instalados na imagem do ambiente de nuvem.
- **Evidência:** grep 'chromium|webkit|firefox' playwright.config.ts → linhas 28-31 (4 projects definidos no código); find / -maxdepth 4 -iname '*playwright*' -type d nesta sessão → nenhum diretório de browsers instalado, só perfis temporários de execução anterior do chromium em /tmp.

### NV-213 — Nenhuma suíte executada nesta verificação — existência de testes confirmada, resultado verde não
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** A ressalva permanece válida também para esta rodada: a tarefa é somente leitura (regra do brief veda rodar suíte completa), então confirmei existência de arquivos de teste (38 pgTAP, suites vitest em src/) mas não executei `npm run test`, `test:e2e` nem `supabase test db` aqui. A única evidência de execução real e recente é a reportada pela PR #259 (ainda aberta, não mesclada: 'supabase test db: 39 arquivos/1045 testes PASS', 'vitest 22/22', 'CI: todos os jobs verdes') e os runs verdes de quality.yml/database.yml no GitHub (NV-211). Isso cobre CI e uma PR específica, não uma execução integral feita por mim. Falta: ENG rodar a suíte completa localmente e reportar, se quiser confirmação independente da CI.
- **Evidência:** Nenhum comando de suíte completa executado nesta sessão (rule do brief: 'Não rode a suíte inteira'); PR #259 (corpo, não verificado por execução própria) cita 1045 testes pgTAP e CI verde; MCP github_list_check_runs confirma 'Migrations and pgTAP' e 'validate' com conclusion=success no run mais recente.

### NV-214 — CA001/CA002/CA004/CA005/CA100 (Plano Carnegie) — entregável é documento/processo, sem artefato em código
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Confirmei linha a linha no documento: linha 5 tem exatamente 'Estado: planejamento para aprovação... O pedido atual autoriza somente elaborar e versionar este documento. Não autoriza implementar telas, gerar migrations, ativar serviços, mesclar PRs ou publicar mudanças no site.' Etapa 001 está na linha 74, Etapa 002 na linha 81, Etapa 004 na linha 95, Etapa 005 na linha 102, Etapa 100 na linha 785, e a frase 'nenhuma etapa é concluída somente por existir código, mockup ou CI verde' está na linha 790 — todas as linhas citadas confirmadas exatamente. A conclusão de que estas 5 etapas são produto/pesquisa/processo por desenho, sem artefato de código esperado, está correta e sustentada pelo próprio texto do plano.
- **Evidência:** grep -n '^### Etapa 00[1245]' e '^### Etapa 100' em docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md confirmam linhas 74, 81, 95, 102, 785; sed -n '1,10p' confirma linha 5 com o texto de autorização citado; grep da frase da linha 790 confirma texto exato.

### NV-215 — Estado das PRs #211, #212 e #213 (CA023/032, CA037/038, CA039/072) — GitHub remoto
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada — confirmado via MCP GitHub (github_get_pull_request) nas 3 PRs: #211 merged=true, merged_at=2026-11-20T11:21:19Z, merge_commit_sha=01b873c17d37fb4069938113efa1a9dd3d3541f7; #212 merged=true, merged_at=2026-11-20T13:55:13Z, merge_commit_sha=1bb2a9051887fe56d8082d6559d551ac251c7f5b; #213 merged=true, merged_at=2026-11-20T16:34:13Z, merge_commit_sha=5ad589f89225b99622f5f3d707190fcd02e49e72. Os 3 SHAs aparecem em `git log --oneline a9dab6d..HEAD` (01b873c, 1bb2a90, 5ad589f) e nenhuma delas aparece na lista de PRs abertas atual (que é #272, #260, #259).
- **Evidência:** MCP github_get_pull_request(211): merged=true, merged_at=2026-11-20T11:21:19Z, merge_commit_sha=01b873c17d37fb4069938113efa1a9dd3d3541f7; (212): merged=true, merged_at=2026-11-20T13:55:13Z, merge_commit_sha=1bb2a9051887fe56d8082d6559d551ac251c7f5b; (213): merged=true, merged_at=2026-11-20T16:34:13Z, merge_commit_sha=5ad589f89225b99622f5f3d707190fcd02e49e72; git log --oneline a9dab6d..HEAD mostra 01b873c, 1bb2a90, 5ad589f entre os 46 commits; MCP github_list_pull_requests(state=open) lista apenas #272, #260, #259.

### NV-216 — Valores em produção das flags VITE_QUOTE_DECISION_GROUPS_ENABLED, VITE_CUSTOMER_ADJUSTMENTS_ENABLED, VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED — Vercel remota
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Confirmado: nenhum MCP Vercel disponível nesta sessão, valor real em Production continua inacessível. Confirmei as 3 migrations-gate citadas em .env.example (linhas 32,34,37: 20260910130000, 20260910140000, 20260911170000) existem localmente em site-supabase/supabase/migrations E aparecem nas 77 linhas do ledger remoto (docs/contexto/supabase/migrations.md) — a parte 'aplicada' da condição está satisfeita. src/lib/siteFeatureFlags.ts linhas 5-7 confirmadas lendo import.meta.env.VITE_QUOTE_DECISION_GROUPS_ENABLED / VITE_CUSTOMER_ADJUSTMENTS_ENABLED / VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED com comparação === 'true'. A parte 'auditada e com valor em produção' continua sem prova nesta sessão.
- **Evidência:** .env.example linhas 32-38 citam as 3 migrations-gate; git show origin/contexto:docs/contexto/supabase/migrations.md confirma as 3 versões (20260910130000, 20260910140000, 20260911170000) entre as 77 linhas; ls site-supabase/supabase/migrations confirma os 3 arquivos locais; src/lib/siteFeatureFlags.ts linhas 5-7 leem as 3 env vars VITE_*; nenhum MCP Vercel disponível nesta sessão para ler Production.

### NV-217 — Registros de aprovação visual rastreável (CA016 home por intenções, CA017 briefing, CA018 catálogo/comparação, CA019 estados falha/espera/teclado, CA094 rastreabilidade byte a byte)
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** CONTEÚDO
- **O que falta:** Produzir e aprovar mockups desktop+mobile para 'home por intenções' (CA016), 'catálogo/comparação' (CA018) e 'estados de falha/espera/teclado' (CA019); versionar em docs/mockups-*-20261005/ e registrar em registro.json com approvedBy/approvedAt/pr/mergeCommit.
- **Evidência:** Refutação tentada e falhou: `python3 -I` sobre docs/aprovacoes-visuais/registro.json confirma exatamente 4 approvals (AV-2026-10-06-assinatura-gift-lovers, AV-2026-10-06-ficha-produto, AV-2026-10-27-briefing-confirmacao, AV-2026-10-20-importacao-ativos); `find docs -maxdepth 1 -iname 'mockups-*'` → só mockups-carnegie-20261005/ e mockups-gift-lovers-20261005/; grep por 'CA016|CA018|CA019|CA094|CA020' em docs/aprovacoes-visuais/ → 0; busca com termos alternativos ('home.por.intenc', 'catalogo.*comparac', 'estado.*falha|espera|teclado', 'keyboard.*state') em docs/ e src/ → só aparece em docs/audits/.../13-varreduras-codigo-29-11.md (o próprio relatório da auditoria, não evidência de implementação); `git log --oneline a9dab6d..3a436b1 -- docs/aprovacoes-visuais/ docs/mockups-*` → só a771c02 (#239, que só formalizou o registro já existente, sem novo mockup).

### NV-218 — CA050 (catálogo com sinais incertos: estoque zero, imagem quebrada, metadados contraditórios) e CA091 (testes de conflito de campanha)
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Criar teste para o fallback de imagem quebrada (replaceBrokenProductImage em src/lib/images.ts:5, usado em ProductCard.tsx:41, QuoteDrawer.tsx:221, CatalogComparisonTray.tsx:39, ProductGallery.tsx, QuotePage.tsx:546, CatalogsPage.tsx:54, KitBuilderPage.tsx — hoje sem nenhum teste) e para metadados contraditórios do catálogo (nenhum cenário desse tipo encontrado em nenhum teste).
- **Evidência:** Refutação tentada e falhou: `Grep 'replaceBrokenProductImage' --glob '*.test.*'` em todo o repo → 0 resultados (confirma a busca negativa do outro agente, agora com glob correto em vez do `src/**/*.test.*` que o shell não expande); `Grep 'CA050|estoque zero|imagem quebrada|metadados contradit|broken.*image|stale.*stock|sinais incertos'` em src/ → 0 arquivos; `Grep 'CA091|conflito de campanha|campaign.*conflict'` em todo o repo → só aparece em docs (planos/auditorias), nunca em código ou teste.

### NV-219 — CA098 — piloto operacional controlado (solicitações sintéticas autorizadas ponta a ponta)
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** PESSOAS
- **O que falta:** Atendimento + Produto + QA definirem e executarem o roteiro de solicitações sintéticas autorizadas (horário sem atendimento, anexo pendente, canal indisponível, ajuste posterior), com logs sanitizados e removidos conforme política; depende de decisão/autorização do dono para contatar canais reais de forma controlada.
- **Evidência:** `git grep -lni 'piloto|sintetic|synthetic|piloto controlado'` em scripts/, e2e/, tests/ → 0 resultados relevantes (só docs/ citando o próprio plano); `ls scripts/` (lista completa, 50 arquivos) não tem nenhum script de piloto

### NV-220 — CA096 — orçamento de desempenho (package.json:19) nunca executado
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Reexecutei eu mesmo, independentemente: `npm run build` (sucesso, gera dist/) seguido de `npm run check:performance-budget` → 'Orçamento de assets aprovado: CSS 183.6 KiB / 28.0 KiB Brotli; JS 999.5 KiB / 282.0 KiB Brotli; entrada 287.3 KiB / 77.8 KiB Brotli; inicial 95.6 KiB Brotli; maior chunk assíncrono 45.8 KiB Brotli' — número idêntico ao relatado pelo outro agente, confirmando que o script roda e aprova de fato (package.json:19, scripts/check-performance-budget.mjs).

### NV-221 — E46 — resolver o check 'Supabase Preview' (integração Supabase↔GitHub)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Chamei eu mesmo `mcp__GITHUB_-_MCP_-_FOREVER__github_list_check_runs` (leitura): ref=3a436b1 (HEAD/main) → check 'Supabase Preview' conclusion:'skipped', output.summary 'This git branch is not associated with any Supabase Branch. You can open a PR to create a new branch.' (comportamento normal de push direto na main, não uma falha); ref=d41c1a27516aba382b95f8bb6c66f10d60907ca7 (head da PR #242, confirmada via github_get_pull_request como a PR que tocou site-supabase/supabase/migrations/20261122110000_add_pii_read_audit.sql) → 'Supabase Preview' conclusion:'success'. Confirma a conclusão do outro agente.

### NV-222 — E24 — maxDuration realmente aplicado no painel da Vercel
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Dono (ou agente com MCP Vercel) confirmar em Project Settings → Functions que o maxDuration efetivamente aplicado bate com vercel.json e qual o teto do plano contratado.
- **Evidência:** Li vercel.json (bloco `functions`, linhas 13-27: 30s para quote-requests/notifications/contact-requests, 15s para 10 rotas, 10s para health.ts) e tests/api/maxDuration.test.ts (confere timeout interno de cada rota < maxDuration declarado via imports diretos das constantes de timeout). `ToolSearch 'vercel'` → nenhum MCP Vercel disponível nesta sessão, confirmando que não há como ler o painel remoto.

### NV-223 — E33 (bundle de entrada) / E34 (medir em bytes comprimidos) / E36 (tree-shaking do lucide-react) — build e check:performance-budget nunca executados
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Reexecutei eu mesmo `npm run build && npm run check:performance-budget` (mesma rodada do NV-220): entrada 287.3 KiB raw / 77.8 KiB Brotli (teto 300 KiB, Etapa 33); script mede raw e Brotli separadamente (Etapa 34); `grep '"lucide-react"' package.json:118` → `^1.76.0` (não mais pin exato); `grep -rn "from 'lucide-react'" src | wc -l` = 33, todas com import nomeado (`} from 'lucide-react';` em HomePage.tsx:22, ProductPage.tsx:14 etc.); `ls dist/assets | grep -iE 'chevron|lucide|createLucideIcon'` → chevron-right-828cc9d3.js e createLucideIcon-dfba0fd7.js como chunks separados, confirmando tree-shaking (Etapa 36).

### NV-224 — E37 (Core Web Vitals reais) e E42 (relato de erros do frontend) — painel da Vercel nunca lido
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Dono abrir o painel Vercel (Analytics/Speed Insights) e confirmar que a série histórica de Web Vitals e os eventos 'frontend_error' estão de fato chegando.
- **Evidência:** Li src/App.tsx:3 (`import { SpeedInsights } from '@vercel/speed-insights/react'`) e linha 105 (`<SpeedInsights beforeSend={redactTelemetryUrl} />`); src/components/AppErrorBoundary.tsx:2,24 (`reportClientError(error)`); src/lib/clientObservability.ts:12 (`track('frontend_error', ...)`); package.json:115-116 (`@vercel/analytics: ^2.0.1`, `@vercel/speed-insights: ^2.1.0`). Nenhum MCP Vercel disponível (mesma verificação do NV-222) — não há como ler o painel remoto desta sessão.

### NV-225 — E30 — configuração dos webhooks e dos secrets RESEND_WEBHOOK_SECRET/WHATSAPP_APP_SECRET nos painéis dos provedores
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — a lacuna já era reconhecida explicitamente no texto da Etapa 30 desde 15/09 ('passo operacional de deploy, não algo que a suíte de testes deste ambiente possa satisfazer')
- **Quem destrava:** DONO
- **O que falta:** Dono confirmar nos painéis do Resend e da Meta (WhatsApp Cloud API) que os webhooks apontam para a URL de callback pública correta e que os secrets configurados batem com os salvos na Vercel. Não verificável por código, GitHub ou snapshot do banco.
- **Evidência:** .env.example:76 (RESEND_WEBHOOK_SECRET) e :79 (WHATSAPP_APP_SECRET); api/_lib/webhookSignature.ts (verificação de assinatura, com testes citados: 234/234 Vitest, 167/167 pgTAP); texto da Etapa 30 em docs/PLANO_CORRECOES_50_ETAPAS_20260913.md

### NV-226 — E44 (ciclo real do Dependabot) e E45 (checks obrigatórios do main)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** Chamei eu mesmo `mcp__GITHUB_-_MCP_-_FOREVER__github_get_branch_protection(main)` → required_status_checks.contexts = ['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser'], strict:true, enforce_admins:true, required_approving_review_count:0 — bate exatamente com AGENTS.md. `github_search_issues 'repo:adm01-debug/Promo_Brindes_V1 is:pr author:app/dependabot'` → total_count:51 confirmado via regex no arquivo de resultado salvo; títulos retornados mostram agrupamento correto ('bump the npm-minor-and-patch group with 7 updates') e major isolado ('bump @testing-library/jest-dom from 7.0.1 to 8.0.0').

### NV-227 — E50 — item de matriz (atualização do ledger no PR) no .github/pull_request_template.md
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada funcionalmente. Opcional: item textual explícito no PR template, mas a exigência técnica já é cumprida por um gate automático.
- **Evidência:** Li .github/pull_request_template.md linha a linha — checklist não cita matriz/ledger, só 'Documentação atualizada (se aplicável)'. Confirmei em .github/workflows/quality.yml que a linha 54 (`run: npm run ledger:check`) está dentro do job `validate` (linha 20, `jobs: validate:`), que é um dos 4 contexts obrigatórios confirmados no NV-226 via github_get_branch_protection — ou seja, o ledger:check é parte do gate que bloqueia merge, mais forte que um checkbox manual no template.

### NV-228 — E25 — teste com 'transporte lento' confirmando orçamento de tempo por job (não por lote)
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Criar teste com fetch mock lento simulando um job que quase esgota o orçamento da invocação, confirmando que o próximo job não é reivindicado/tentado em vez de ser abortado sem chance de execução (comportamento já implementado em código, só falta o teste).
- **Evidência:** api/notifications.ts:702-735 implementa o orçamento por job com comentário explícito '(Etapa 25)' na linha ~712: `const batchSize = Math.max(1, Math.min(BATCH_SIZE, Math.floor(remainingMs / MIN_TIME_PER_JOB_MS)))`, `jobController` por job com timeout derivado de `deadline - Date.now()`, e `if (Date.now() >= deadline - MIN_TIME_PER_JOB_MS) break;` antes de reivindicar; busquei 'deadline', 'remainingMs', 'OVERALL_TIME_BUDGET_MS', 'MIN_TIME_PER_JOB_MS', 'lento', 'transporte', 'cascata' em tests/ → 0 resultados em tests/api/notifications.test.ts; só existem testes rotulados 'Etapa 26' (linha 244, timeout por canal) e 'Etapa 28' (linha 363, drenagem de lote), que é exatamente o que o auditor de 20/11 já tinha encontrado

### NV-229 — Etapa 1 do plano de 50 etapas: ledger remoto de migrations reconciliado (20260908230000/20260909103000 sem o formato antigo)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não — evidência é de 16/09/2026 (commit 5ff75e2, ancestral de a9dab6d), inalterada desde então
- **Quem destrava:** —
- **Evidência:** O outro agente errou o 'o_que_falta': docs/SITE_SUPABASE_SETUP.md:28 JÁ cita data e resultado ('Reconciliação confirmada em 16/09/2026 por... migration list: naquela data as 18 versões então existentes batiam entre local e remoto, nenhuma com formato antigo') desde o commit 5ff75e2 (16/09/2026), que é ancestral de a9dab6d (`git merge-base --is-ancestor 5ff75e2 a9dab6d` = true) — ou seja, já estava publicado antes mesmo da auditoria de 20/11. A quarta caixa do checklist de docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:134 segue com '[ ]' apenas porque o documento do plano nunca foi atualizado (docs/ não tem checkbox tocado), não porque a evidência esteja ausente do SITE_SUPABASE_SETUP.md. Quanto ao ledger em si, confirmei de forma independente: `git show origin/contexto:docs/contexto/supabase/migrations.md` lista as duas versões em formato de 14 dígitos sem sublinhado, `grep -c '^| 2'` = 77 linhas, `ls site-supabase/supabase/migrations | wc -l` = 77 arquivos, e nenhuma linha do snapshot casa com o padrão `NNNNNNNN_NNNNNN` (regex testada, zero ocorrências). Logo IMPLEMENTADO está correto, mas 'o_que_falta' deveria ser vazio, não 'publicar evidência' — ela já existe.

### NV-230 — Etapa 5: tags backup/* publicadas em origin + estado do main local de outra máquina
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não — ausência das tags já valia em 20/11 e continua valendo hoje
- **Quem destrava:** DONO
- **O que falta:** o dono decidir se recria/publica `backup/recovered-eslint-20260914` e `backup/recovered-wip-20260915` em origin ou documenta que foram descartadas; o `main` local de outra máquina física continua fora de alcance de qualquer MCP.
- **Evidência:** Confirmei de forma independente, com uma ferramenta diferente da citada pelo outro agente: `mcp__GITHUB_-_MCP_-_FOREVER__github_list_tags` (owner=adm01-debug, repo=Promo_Brindes_V1, per_page=100) devolveu `[]` — zero tags no repositório remoto, confirmando `git ls-remote --tags origin` (também vazio) e `git tag -l 'backup/*'` local (vazio). Isso contradiz o checklist de docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:211-236 (Etapa 5), que marca `[x]` 'tags já existiam localmente... publicadas em origin' em 16/09/2026.

### NV-231 — Etapa 6/25/41: escopo do SUPABASE_ACCESS_TOKEN, SITE_SUPABASE_SERVICE_JWT na Vercel e rotação da service_role
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não quanto ao que falta verificar; o código/banco em volta já estava assim antes de 20/11 (role site_api e migration 20260916160000 são de setembro)
- **Quem destrava:** DONO
- **O que falta:** (1) escopo real do token `SUPABASE_ACCESS_TOKEN` — só existe como secret do GitHub Actions (usado em release.yml:110 e inventario-estado-semanal.yml:67), e a API de secrets só devolve nome/data, nunca o escopo; exige abrir Supabase → Account → Access Tokens (DONO). (2) se `SITE_SUPABASE_SERVICE_JWT` está de fato configurada na Vercel (o código em api/_lib/siteDatabase.ts:59 já prioriza essa variável e cai para SITE_SUPABASE_SECRET_KEY se ausente — ou seja, o código está pronto para os dois casos, mas qual dos dois está ativo em produção só a Vercel sabe). (3) se a `service_role` já foi rotacionada depois da troca — histórico de rotação só existe no painel Supabase.
- **Evidência:** api/_lib/siteDatabase.ts:21 e :59 (fallback SERVICE_JWT→SECRET_KEY); .env.example:50-54; git show origin/contexto:docs/contexto/supabase/roles.md confirma que a role `site_api` existe hoje no banco com `statement_timeout=8s, lock_timeout=2s, idle_in_transaction_session_timeout=10s` (exatamente os valores da Etapa 41) — ou seja, o lado do banco está pronto, mas isso não prova qual credencial a Vercel está realmente enviando. .github/workflows/release.yml:110-124 e secrets-rotation-reminder.yml:38 confirmam que o token é um GitHub secret, não dão o escopo.

### NV-232 — Etapa 18: resultado real de pg_stat_statements e idx_scan em produção
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** sim — a execução real do runbook (22/11/2026) é posterior à base a9dab6d (20/11); é o item que mudou nesta janela
- **Quem destrava:** ENG
- **O que falta:** lembrete recorrente institucionalizado (checklist [ ] explícito em docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:573-575 — o projeto não tem sistema de tarefas) e reexecutar a revisão depois de 30 dias contínuos de tráfego real sem reset parcial (stats_reset de 15/07/2026 é anterior ao lançamento e invalida a leitura de 'nunca usado' para os 29 índices zerados).
- **Evidência:** docs/RUNBOOK_REVISAO_MENSAL_BANCO.md:160 (linha de 22/11/2026 na seção 'Histórico'): 'Primeira execução real (F-90)... pg_stat_statements instalado e ativo (2.461 entradas), stats_reset em 15/07/2026... site_private tem 69 índices, dos quais 29 com idx_scan=0 e 40 com uso registrado... Nenhuma consulta de runtime no top 10' e decisão 'Nenhum índice removido... stats_reset... é anterior ao lançamento'. Cross-check independente: `git show origin/contexto:docs/contexto/supabase/stats.md` (gerado 28/11) — seção 'Índices nunca usados' = '_nenhum_', coerente com a decisão de manter todos. Checklist em docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:572-575 confirmado '[x][x][ ]'.

### NV-233 — Etapa 31: execução do Security Advisor no painel Supabase (remoto)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** abrir Supabase Dashboard → projeto xlzmclcjdncjfdrjxclt → Advisors → Security, de fato, e anexar a captura/relatório ao PR — isso não é alcançável por nenhuma leitura de código, GitHub ou pelo snapshot da branch contexto, que roda apenas SQL direto (pg_catalog), não a API de Advisors do painel.
- **Evidência:** docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:871-895 (Etapa 31) já registrava isso como '[~] não verificável nesta sessão'. Indício indireto (não substitui o Advisor): git show origin/contexto:docs/contexto/supabase/lints.md mostra apenas 2 achados, ambos severidade BAIXA ('policy_auth_fn_not_wrapped' em storage.objects), gerado por SQL próprio (scripts/supabase_snapshot/snapshot.py:917-918 `get_lints`, consulta direta ao catálogo), não pelo Security Advisor da Supabase. AGENTS.md confirma que não há MCP para o projeto xlzmclcjdncjfdrjxclt.

### NV-234 — Etapa 39: existência de PITR e plano de backup do projeto xlzmclcjdncjfdrjxclt
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** ler Supabase Dashboard → Settings → Database → Backups do projeto xlzmclcjdncjfdrjxclt (plano/retenção/PITR) — informação de billing/Management API, inacessível mesmo à pipeline do contexto. `docs/RUNBOOK_BACKUP_RESTORE.md` continua inexistente (busquei o nome exato, sem resultado), confirmando que a Etapa 39 nunca foi iniciada, não só não verificada.
- **Evidência:** git show origin/contexto:docs/contexto/supabase/project-config.md retorna apenas '# Configuração do projeto\n\n_Management API desabilitada._' — confirmação explícita, datada de hoje, de que nem o snapshot tem esse dado. `find . -iname 'RUNBOOK_BACKUP_RESTORE.md'` sem resultado. docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1068-1083 (Etapa 39, checklist todo [ ]).

### NV-235 — Etapa 40: n_dead_tup estável em produção (notification_deliveries / rate_limit_buckets)
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não (são apenas duas leituras pontuais de estado, não um commit)
- **Quem destrava:** ENG
- **O que falta:** monitoramento contínuo (alerta se dead_pct subir) nunca foi implementado — só há dois pontos manuais no tempo; falta decidir e automatizar o limiar antes de considerar 'estável' demonstrado de forma contínua.
- **Evidência:** Dois pontos no tempo, ambos de volume baixo (dezenas de linhas, por isso % é ruidoso, como o próprio runbook já observa): (1) docs/RUNBOOK_REVISAO_MENSAL_BANCO.md, Histórico 22/11/2026 — notification_deliveries 80% (32 mortas/8 vivas), quote_requests 80% (16/4); (2) git show origin/contexto:docs/contexto/supabase/stats.md (28/11) — notification_deliveries ~50 mortas/8 linhas (~86%), quote_requests ~20 mortas/4 linhas (~83%). Faixa estável (80-86%) nos 6 dias entre as duas leituras, sem crescimento explosivo, mas são só 2 amostras manuais, não monitoramento. docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1084-1111 (Etapa 40, item [ ] 'n_dead_tup estável após uma semana' já marcado como 'inerentemente não verificável numa sessão').

### NV-236 — Etapa 42: recebimento do alerta operacional no canal real (OPERATIONS_ALERT_WEBHOOK_URL de produção)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** confirmar que `OPERATIONS_ALERT_WEBHOOK_URL` está configurada na Vercel (produção) e que o canal real (PagerDuty/e-mail de oncall) recebeu um alerta de teste — a chamada HTTP só é exercitada hoje por mock (`vi.stubEnv`) em tests/api/notifications.test.ts:79-96 e :577-591, nunca contra o endpoint real.
- **Evidência:** grep confirma OPERATIONS_ALERT_WEBHOOK_URL só em api/_lib/operationalAlerts.ts, api/retention.ts, api/product-page.ts, api/commercial-alerts.ts, api/cron-watchdog.ts, api/notifications.ts e .env.example:87 — é variável de ambiente da Vercel, não secret de GitHub Actions (não aparece em nenhum .github/workflows/*.yml), então nem a listagem de secrets do GitHub ajuda. docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1127-1150 (Etapa 42) já registrava isso como item [ ] 'não ensaiado nesta sessão'.

### NV-237 — Etapa 44: TTFB antes/depois do cache de borda (catálogo, página de produto, sitemap)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** consultar o Vercel Web Analytics (ou similar) do projeto para TTFB histórico — não é uma medição recuperável pelo repositório, porque os cabeçalhos de cache já estavam em produção antes de qualquer sessão de auditoria registrada (não existe um 'antes' local).
- **Evidência:** docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1182-1205 (Etapa 44) já documentava isso como item [~] 'não recuperável retroativamente... não verificado nesta sessão por não ser uma ação de banco de dados'. Confirmei que os cabeçalhos (`s-maxage=300`/`s-maxage=3600`/`no-store`) e os testes citados (tests/api/sitemap.test.ts, tests/api/site-page.test.ts, tests/api/product-page.test.ts) seguem presentes no HEAD atual, sem mudança relevante nesse ponto desde 20/11.

### NV-238 — Etapa 49/50: revisão por segundo humano e ensaio ponta a ponta de cada runbook de incidente
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** PESSOAS
- **O que falta:** um segundo humano revisar os runbooks (RUNBOOK_INCIDENTES.md, RUNBOOK_ROTACAO_SEGREDOS.md, RUNBOOK_RECONCILIACAO_LEDGER.md, RUNBOOK_PEDIDO_TITULAR.md) e ensaiar 'fila travada'/'provedor fora'/'rotação de segredo' como cenário completo de incidente (hoje só os comandos foram usados em outros contextos, não como simulação de incidente real). O runbook de restore (Etapa 39) continua sem existir, bloqueado pela mesma falta de acesso ao painel Supabase.
- **Evidência:** docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1294-1319 (Etapa 49, ambos os itens marcados [~] com a ressalva explícita 'não verificável/ensaiado nesta sessão, exige revisor humano'); Etapa 50 (linha 1320) tem o item 'Revisão por pares do documento final' em [ ]. Nenhum dos quatro runbooks citados tem assinatura de segunda pessoa no corpo do arquivo (li os quatro; nenhum tem campo de aprovação preenchido).

### NV-239 — Princípios do plano: explain (analyze, buffers) anexado ao PR para índice/reescrita de consulta, e teste pgTAP/vitest por mudança de banco
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** sim — as PRs que violam o princípio 3 (#234, #242 e outras) foram mergeadas em 22-23/11/2026, depois de a9dab6d
- **Quem destrava:** DONO
- **O que falta:** decidir se o princípio 3 (docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:26-27, 'explain (analyze, buffers) gravado no PR para qualquer índice ou reescrita de consulta') continua valendo ou deve ser revisto/removido do documento, já que não é seguido nas PRs reais.
- **Evidência:** Li o corpo completo das PRs #234 e #242 via `mcp__GITHUB_-_MCP_-_FOREVER__github_get_pull_request` (owner=adm01-debug, repo=Promo_Brindes_V1): nenhuma das duas descrições contém a palavra 'explain' nem 'analyze, buffers' — citam apenas pgTAP, vitest, tsc, eslint, supabase db lint. #234 (merge c93830f, 22-23/11) cria `add_notification_backlog_age_cutoff` com índices implícitos de política; #242 (merge 53252ed, 22-23/11) cria `add_pii_read_audit` com índice `(subject, occurred_at desc, id)`. Princípio 2 (pgTAP/vitest por mudança) por outro lado está confirmado nas mesmas PRs — ambas trazem arquivo `.test.sql` novo no mesmo commit.

### NV-240 — Orçamento de bundle atual (build + check:performance-budget)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** sim — o bundle e o próprio script de orçamento mudaram várias vezes desde a9dab6d (ex. commits c93830f, 883ff95, fc29771, 66ed450 tocam scripts/check-performance-budget.mjs), refletindo as novas features; o resultado aprovado é de hoje
- **Quem destrava:** —
- **Evidência:** Reexecutei de forma independente: `npm run build` (460ms, maior chunk `dist/assets/index-3770f79a.js` 294.24 kB, confirmado em `git status --short` limpo depois — build não suja o repo) seguido de `npm run check:performance-budget`, saída idêntica à citada: 'Orçamento de assets aprovado: CSS 183.6 KiB / 28.0 KiB Brotli; JS 999.5 KiB / 282.0 KiB Brotli; entrada 287.3 KiB / 77.8 KiB Brotli; inicial 95.6 KiB Brotli; maior chunk assíncrono 45.8 KiB Brotli.' `git log --oneline a9dab6d..3a436b1 -- scripts/check-performance-budget.mjs` mostra 9 commits que tocaram o script desde a base de 20/11.

### NV-241 — Nota de alcance do plano 16/09: HEAD a9dab6d é filho de 40f6420 só com mudanças em docs/
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — é uma nota de alcance sobre commits antigos (40f6420→a9dab6d), não um item de código
- **Quem destrava:** —
- **O que falta:** Nada. Reverificado hoje (HEAD real = 971d8d1 em git, 3a436b1 citado na tarefa; ambos muito depois de a9dab6d).
- **Evidência:** git diff --stat 40f6420 a9dab6d = 10 arquivos, 963 inserções, 0 remoções, todos em docs/agentes-planos|docs/ (confirmado byte a byte igual ao relatado); git log --oneline a9dab6d..3a436b1 = 45 commits (relatado como 46, diferença de 1 por contagem inclusive/exclusive, sem impacto na conclusão); git diff --stat a9dab6d 3a436b1 -- api/ src/ site-supabase/ tests/ = 99 arquivos, 13830 inserções — confirma que o HEAD atual toca extensivamente código, não só docs. git log --oneline 3a436b1..HEAD mostra 1 commit adicional (971d8d1, também só docs) depois do HEAD citado na tarefa.

### NV-242 — Plano 17/09, Etapas 3/4/25/35/50: ledger remoto do site, token do GitHub, corte Vercel p/ role site_api, webhook de alerta operacional e dependency graph do GitHub
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não — ledger/token já existiam antes de 20/11 (SUPABASE_ACCESS_TOKEN criado 2026-09-23, confirmado hoje via MCP); dependency graph é configuração de painel GitHub, sem commit associado
- **Quem destrava:** ENG
- **O que falta:** Confirmado hoje, sem divergência: Etapa 3 (77/77 migrations locais = 77/77 no ledger do snapshot origin/contexto, zero divergência). Etapa 4 (SUPABASE_ACCESS_TOKEN existe como secret desde 2026-09-23, listado no secret scanning do repo, usado em release.yml:110 e inventario-estado-semanal.yml:67 — confirmados por grep). Etapa 50 (dependency graph) — get_vulnerability_alerts_status retorna {status:204}, ou seja habilitado, confirmando o relato. Etapas 25 e 35 continuam NÃO VERIFICÁVEIS por este agente: são env vars da Vercel (painel), sem MCP de escrita/leitura do Vercel disponível; o código (api/_lib/siteDatabase.ts:59, .env.example:54-58) já suporta o fallback SITE_SUPABASE_SERVICE_JWT||SITE_SUPABASE_SECRET_KEY, pronto para a troca, mas o valor configurado em produção não é lido por este agente.
- **Evidência:** diff entre `ls site-supabase/supabase/migrations/` (77 arquivos) e IDs extraídos de `git show origin/contexto:docs/contexto/supabase/migrations.md` = idênticos (comando diff executado agora, saída vazia); github_list_actions_secrets(adm01-debug/Promo_Brindes_V1) retorna SUPABASE_ACCESS_TOKEN created_at 2026-09-23T10:50:18Z; grep 'SUPABASE_ACCESS_TOKEN' .github/workflows/release.yml:110,113,120,124 e inventario-estado-semanal.yml:67,69,70; github_get_vulnerability_alerts_status(adm01-debug/Promo_Brindes_V1) = {"ok":true,"status":204}; api/_lib/siteDatabase.ts:21-23,59 (comentário 'Etapa 25 do plano' + fallback), .env.example:54-58.

### NV-243 — Plano 17/09, Fase 8 (Etapas 36/39/40/41/42/43/44): governança do banco canônico doufsxqlfjyuvxuezpln — mcp_kv_get, pg_graphql, FKs sem índice, policy redundante, inventário e CI
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não via commit neste repo — são mudanças aplicadas diretamente no banco canônico via MCP (que não usa migrations deste repositório, conforme AGENTS.md); docs/sql/canonical-principal/ tem mtime 20/11 e ainda rotula como 'pendente_*'/'URGENTE_*', ou seja os docs ficaram desatualizados em relação ao banco real
- **Quem destrava:** ENG
- **O que falta:** Confirmado agora, consulta SQL ao vivo no projeto canônico (confirmei via get_project_url que este MCP aponta para doufsxqlfjyuvxuezpln): Etapa 39 — has_function_privilege para mcp_kv_get/set/try_lock: anon=false, authenticated=false, service_role=true nas 9 combinações, exatamente como relatado. Etapa 41 — pg_indexes em kit_quote_requests/kit_save_requests mostra exatamente idx_kit_quote_requests_quote_id, idx_kit_quote_requests_user_id, idx_kit_save_requests_kit_id, idx_kit_save_requests_user_id (+ pkeys). Etapa 42 — pg_policies para system_settings = 5 policies (system_settings_admin_insert/update/delete para authenticated, system_settings_anon_select, system_settings_authenticated_select), sem ALL redundante. Etapa 40 — list_extensions mostra pg_graphql instalado 1.5.11, confirmando decisão de manter. RESSALVA confirmada: docs/sql/canonical-principal/ ainda tem os 4 arquivos pendente_*/URGENTE_* com mtime 20 nov 02:59, e git merge-base --is-ancestor tanto para 756dd0f quanto 0e52c08 em HEAD = NÃO (ambos só existem em origin/claude/feat-pf01-alerta-ajuste-261128-1320, que é a branch da PR #259, confirmada aberta agora via github_list_pull_requests).
- **Evidência:** execute_sql (MCP SUPABASE-GESTÃO DE PRODUTOS-PROMO GIFTS V4, project_url confirmado = doufsxqlfjyuvxuezpln.supabase.co) has_function_privilege: 9 linhas, só service_role=true; pg_indexes: 6 linhas (4 idx_ + 2 pkey) batendo exatamente; pg_policies tablename='system_settings': 5 policies batendo exatamente; list_extensions: pg_graphql installed_version 1.5.11; ls -la docs/sql/canonical-principal/ = 4 arquivos, mtime 'Nov 20 02:59'; git merge-base --is-ancestor 756dd0f HEAD e 0e52c08 HEAD = ambos 'NOT ancestor'; github_list_pull_requests(open) = PRs #259, #260, #272 abertas (confirma #259 ainda aberta).

### NV-244 — Plano 17/09, Etapa 6: revisar o changelog do react-router-dom antes de mergear o bump de dependências menores
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Continua impossível confirmar pelo código: ler um changelog externo não deixa artefato no repositório. react-router-dom já foi atualizado de novo desde então (7.18.4 → 7.18.6 hoje) sem qualquer menção a revisão de changelog nos commits que fizeram o bump. Precisa: ENG anotar no corpo do próximo PR de bump desta dependência que o changelog foi lido e não há mudança de comportamento de rota relevante.
- **Evidência:** package.json:121 (react-router-dom ^7.18.6); git log --oneline a9dab6d..HEAD -- package.json (vários bumps de dependência, nenhuma mensagem menciona 'changelog' ou 'react-router').

### NV-245 — Plano 17/09, Etapa 9: testar o gate `npm audit --audit-level=high` com uma vulnerabilidade simulada
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Continua não executado, e esta tarefa é somente leitura — não é possível instalar uma devDependency vulnerável de teste para forçar o gate sem alterar package.json/lockfile. O gate em si existe e é obrigatório no CI. Falta: ENG rodar manualmente, uma vez, em branch descartável, instalando um pacote antigo com CVE alta conhecida, e confirmar que o job `validate` falha como esperado.
- **Evidência:** .github/workflows/quality.yml:42-53 (job validate: `npm audit --audit-level=high --omit=dev`, `npm audit --audit-level=high`, `npm audit signatures`, inalterado desde 17/09); tarefa atual restrita a leitura, sem permissão para instalar pacote de teste.

### NV-246 — Plano 17/09, Etapas 33/49: PITR habilitado no plano do Supabase isolado + drill trimestral de restore + runbook de restore
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável — configuração de plano/backup só existe no painel de gestão do Supabase (Settings → Database → Backups) do projeto xlzmclcjdncjfdrjxclt; nenhum MCP desta sessão expõe billing/backup desse projeto
- **Quem destrava:** DONO
- **O que falta:** Confirmar no Supabase Dashboard do projeto xlzmclcjdncjfdrjxclt se PITR está habilitado no plano contratado; agendar e executar (com registro) um drill de restore trimestral; só depois escrever o runbook de restore — hoje existem 5 dos 6 runbooks planejados (fila travada, chave vazada, reconciliação de ledger, pedido de titular) e falta exatamente o de restore.
- **Evidência:** docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md:749-751 e :1230-1250 (diagnóstico original, sem artefato que o contradiga); `ls docs/RUNBOOK_*` não lista runbook de restore; não há MCP de Supabase Management/billing disponível nesta sessão.

### NV-247 — Plano 17/09, Etapa 4: atualizar docs/RUNBOOK_VERIFICACAO_DB.md e docs/SITE_SUPABASE_SETUP.md com a data da execução real contra produção
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não — os dois arquivos continuam com o registro de 16/09/2026, sem nova data
- **Quem destrava:** ENG
- **O que falta:** O fato que o doc deveria registrar já foi reconfirmado hoje por outra via (o snapshot `origin/contexto`, regenerado a cada 10min, não os 5 comandos manuais do RUNBOOK): as mesmas migrations locais batem com o ledger remoto, sem divergência (ver NV-242/Etapa 3). Falta só atualizar os dois arquivos de doc com essa data e esse resultado — edição de texto, não investigação nova.
- **Evidência:** docs/SITE_SUPABASE_SETUP.md:28 ('Reconciliação confirmada em 16/09/2026... para conferir hoje, rode npm run db:site:dry-run'); docs/RUNBOOK_VERIFICACAO_DB.md:114 ('Passo documentado, não executado'); comparação de IDs site-supabase/supabase/migrations/ vs origin/contexto:docs/contexto/supabase/migrations.md = idêntico (77/77), feita hoje.

### NV-248 — Nota de alcance do plano 24/09: HEAD a9dab6d é filho de 40f6420 só com mudanças em docs/
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — mesma nota de alcance da NV-241, sobre commits antigos
- **Quem destrava:** —
- **O que falta:** Nada — mesma evidência e mesma ressalva da NV-241, reconfirmada agora.
- **Evidência:** Idêntico à NV-241: git diff --stat 40f6420 a9dab6d = só docs/ (963 inserções, 0 remoções); git log --oneline a9dab6d..3a436b1 = 45 commits tocando api/ src/ site-supabase/ tests/ (confirmado via git diff --stat a9dab6d 3a436b1 -- api/ src/ site-supabase/ tests/ = 99 arquivos, 13830 inserções).

### NV-249 — Plano 24/09, Etapas 01/02/05/50: baseline reproduzível, reconciliação do ledger semântico dos planos, definição de lotes/responsáveis e encerramento por requisito
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** sim: caf7e42 (PR #231, 22/11/2026) — a reconciliação da matriz de 230 requisitos foi mergeada depois de 20/11, dentro da janela coberta por este lote de reverificação
- **Quem destrava:** DONO
- **O que falta:** Confirmado agora: `node scripts/validate-closure-ledger.mjs` roda e imprime 'Ledger válido: 230 referências, IDs completos, fontes existentes e commits registrados.' seguido da ressalva explícita de que isso não certifica aceite funcional/operacional — exatamente como relatado. Etapa 05 (designar responsáveis) e a parte de aceite humano da Etapa 50 (docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260924.md:446: 'assinatura de encerramento pelo responsável') seguem sendo atos humanos sem artefato de código possível.
- **Evidência:** `node scripts/validate-closure-ledger.mjs` executado agora, saída idêntica à citada; git log --oneline a9dab6d..HEAD -- docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv = caf7e42 (mensagem confirmada: 'docs: reconcilia a matriz de 230 requisitos contra a main (F-97/PF-109) (#231)'); docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260924.md:80-86 (Etapa 05, texto confirmado) e :440-446 (Etapa 50, 'assinatura de encerramento pelo responsável' confirmado linha a linha).

### NV-250 — Plano 24/09, Etapas 13/22/23/36/38/48/49: homologação de auth, preview isolado real, demo de restore, encaminhamento comercial idempotente, canais liberados, publicação com reversão e observação de produção
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** sim, para a parte de teste: 05855d6 (PR #254) modificou tests/api/commercial-team-alerts.test.ts (+128 linhas) e b68f5cc (PR #255) criou tests/api/commercial-alerts-cron.test.ts — ambos depois de a9dab6d. A migration 20261117010000 em si já existia ANTES de 20/11 (de f48af64, PR #158) — pequena imprecisão no relato original, que chamou os dois arquivos de teste de 'novos': commercial-team-alerts.test.ts já existia (252 linhas) e foi estendido para 380; só commercial-alerts-cron.test.ts é de fato novo. A conclusão em si (idempotência via unique constraint + on conflict do nothing) não é afetada.
- **Quem destrava:** DONO
- **O que falta:** Confirmado: a migration 20261117010000_add_commercial_team_contact_alert.sql:28-43 usa `on conflict (request_kind, request_id, channel, audience) do nothing`, reaproveitando a unicidade e o backoff já existentes desde 20260916110000. Etapas 13/22/23/38/48 seguem dependentes de ambiente (billing para Supabase Branching), pessoas (homologação com usuários reais, decisão do dono sobre canais) — confirmado em docs/EXECUCAO_LOTE_FAVORITOS_20260924.md, que lista exatamente 'Deliberadamente não executado... encaminhamento comercial... banco de preview, restore/PITR, operação monitorada' como fora do escopo do lote de favoritos.
- **Evidência:** site-supabase/supabase/migrations/20261117010000_add_commercial_team_contact_alert.sql:34-42 (insert ... on conflict do nothing, lido agora); git log --follow -- esse arquivo = f48af64 (PR #158), ou seja já existia antes de a9dab6d; git diff --stat a9dab6d HEAD -- tests/api/commercial-team-alerts.test.ts tests/api/commercial-alerts-cron.test.ts = 128+202 inserções, 0 remoções; git show a9dab6d:tests/api/commercial-team-alerts.test.ts | wc -l = 252 (arquivo já existia, não é 'novo', foi estendido); docs/EXECUCAO_LOTE_FAVORITOS_20260924.md (grep confirmou a frase citada).

### NV-251 — Plano 24/09, Etapa 20: confirmar em produção que os grants extras de service_role nas RPCs de favoritos foram removidos (migration 20260927103000_harden_occasion_favorites_rpc_acl.sql)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — confirmado hoje pelo mesmo snapshot regenerado a cada 10min (origin/contexto, acabei de fazer git fetch e o branch avançou de 0d83de4 para e0d1993, mas o conteúdo de functions.md para essas duas funções é o mesmo relatado)
- **Quem destrava:** —
- **O que falta:** Nada. Reconfirmado agora: git show origin/contexto:docs/contexto/supabase/functions.md mostra public.list_my_occasion_favorites e public.set_my_occasion_favorite com grantee = 'authenticated' apenas (coluna de permissões), sem service_role nem site_api — igual ao texto da migration (revoke all ... grant execute ... to authenticated).
- **Evidência:** git fetch origin contexto (0d83de4..e0d1993) + git show origin/contexto:docs/contexto/supabase/functions.md | grep occasion_favorite → duas linhas, coluna de permissão = 'authenticated' para list_my_occasion_favorites e set_my_occasion_favorite; site-supabase/supabase/migrations/20260927103000_harden_occasion_favorites_rpc_acl.sql:6-10 (revoke all on function ... from public, anon, authenticated, service_role, site_api; grant execute ... to authenticated) — lido agora, bate linha a linha.

### NV-252 — Plano 24/09, Etapa 39: confirmar no painel do @vercel/analytics que os eventos de instrumentação do funil estão chegando
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável — painel de analytics da Vercel, sem MCP de leitura nesta sessão
- **Quem destrava:** DONO
- **O que falta:** Só é visível no painel Vercel Analytics do projeto (Dashboard → Analytics). A instrumentação existe no código (chamadas de evento em src/lib/analytics.ts, src/lib/clientObservability.ts, src/App.tsx), mas nenhuma ferramenta desta sessão lê o painel. Precisa: DONO (ou ENG com acesso ao painel Vercel) abrir Analytics do projeto promo-brindes-v1 e confirmar que os eventos configurados estão realmente chegando.
- **Evidência:** grep '@vercel/analytics' → src/App.tsx, src/lib/analytics.ts, src/lib/clientObservability.ts (e seus .test.ts) confirmam a instrumentação no código; nenhum MCP desta sessão acessa o painel de Analytics da Vercel.

### NV-253 — 430 testes Vitest aprovados, smoke nos dois domínios e release 36758683827 aprovado (linha-base pré-plano de 100 etapas)
- **Estado:** IMPLEMENTADO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (verificação de evento histórico de 2026-09-30; código/estado remoto consultado hoje via MCP)
- **Quem destrava:** —
- **O que falta:** Nada. A única lacuna que o outro agente deixou aberta ('não recontei a contagem exata de 430 testes Vitest') foi fechada hoje: baixei o log do job 'validate' do mesmo run (job_id 110035352001) e ele imprime literalmente duas vezes 'Tests 430 passed (430)' (um para cada domínio/projeto Vitest da suíte, consistente com 'smoke nos dois domínios'). Também confirmei que o único check não-obrigatório no mesmo SHA, 'SonarCloud Code Analysis', está com conclusion=failure (Quality Gate: 3.8% de duplicação > limite de 3%) — mas esse check NÃO está na lista de contexts da branch protection (só validate/cross-browser/Migrations and pgTAP/Build structural Graphify map), então não invalida 'release aprovado'.
- **Evidência:** github_get_job_logs(job_id=110035352001, grep='Tests') → duas linhas '430 passed (430)'. github_get_workflow_run(run_id=36758683827): status=completed, conclusion=success, head_sha=cfb33e4d.... github_list_check_runs(ref=cfb33e4d...): validate/cross-browser/Migrations and pgTAP/Build structural Graphify map/Authorize production release from main/Build and deploy to Vercel production = success; SonarCloud Code Analysis = failure (não obrigatório). docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:9,11.

### NV-254 — Etapas 006/007/008 do plano de 100: secret scanning, push protection, ruleset, allowed_actions, revisores no GitHub remoto
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada. Reconferi hoje via GitHub MCP (leitura) todos os pontos citados e todos batem exatamente: github_get_repo.security_and_analysis.secret_scanning.status=enabled e secret_scanning_push_protection.status=enabled; github_get_actions_permissions → enabled=true, allowed_actions=all, sha_pinning_required=true; github_list_rulesets=[] (vazio, confirma que a proteção é só via branch protection clássica); github_get_branch_protection(main) → required_status_checks.contexts=[Build structural Graphify map, Migrations and pgTAP, validate, cross-browser], strict=true, enforce_admins.enabled=true; required_pull_request_reviews.required_approving_review_count=0, require_code_owner_reviews=false. .github/CODEOWNERS tem exatamente '* @adm01-debug' com comentário dizendo que o review é solicitado automaticamente mas o merge não exige aprovação — confirma a leitura do outro agente.
- **Evidência:** github_get_repo(adm01-debug/Promo_Brindes_V1).security_and_analysis; github_get_actions_permissions; github_list_rulesets=[]; github_get_branch_protection(main).required_status_checks.contexts e required_pull_request_reviews; .github/CODEOWNERS:1-3 (lido localmente).

### NV-255 — Etapas 031/033/037/038: presença de COMMERCIAL_TEAM_WEBHOOK_URL, RESEND_API_KEY e WHATSAPP_* na Vercel de produção
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Continua impossível a partir deste ambiente: não há MCP da Vercel disponível (só GitHub e Supabase de catálogo/clientes), e os nomes das variáveis só existem documentados em .env.example (linhas 62, 66-69, 79, 82, 93) com placeholders — não há forma de ler o valor/presença real em Vercel → Settings → Environment Variables (Production) a partir daqui. Quem destrava: o DONO precisa abrir o painel da Vercel e confirmar se as chaves estão de fato preenchidas em Production (ou um agente com MCP da Vercel, que este ambiente não tem).
- **Evidência:** .env.example:62 (RESEND_API_KEY), :66-69,79,82 (WHATSAPP_*), :93 (COMMERCIAL_TEAM_WEBHOOK_URL) — só nomes/placeholders no repo. Nenhuma ferramenta MCP de Vercel disponível nesta sessão (apenas GITHUB - MCP - FOREVER e Supabase de catálogo/clientes).

### NV-256 — Etapa 021/092: igualdade entre schema remoto e migrations do repo, e ledger aplicado (banco isolado)
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (mesmo estado do snapshot contexto de hoje; corrijo apenas a contagem relatada pelo outro agente)
- **Quem destrava:** ENG
- **O que falta:** A conclusão de fundo do outro agente está certa, mas a contagem que ele deu está errada e o texto ficou truncado ('só a metadata do ledger ('). Reconferi com números exatos: docs/contexto/supabase/migrations.md (origin/contexto) tem 77 linhas de dados (não 76), e site-supabase/supabase/migrations/ tem 77 arquivos locais — um diff dos 77 números de versão de ambos os lados não mostra NENHUMA diferença de conjunto (todas as 77 versões existem nos dois lados). A única anomalia real é de conteúdo, não de contagem: a linha do ledger para 20261106150448 vem com nome vazio e 0 statements ('| 20261106150448 | [](migrations/20261106150448.sql) | 0 |'), enquanto o arquivo local 20261106150448_add_commercial_team_quote_alert.sql tem 198 linhas e redefine site_private.enqueue_quote_confirmations para enfileirar o alerta 'commercial_team'. Confirmei que o efeito já está em produção: docs/contexto/supabase/functions.md linha 98 descreve a função viva como 'Enefileira confirmacoes do cliente (customer) e o alerta comercial (commercial_team)' — ou seja, o conteúdo da migration 20261106150448 está aplicado, só a entrada de metadata desse um ledger (nome/contagem de statements) está quebrada, o que é um bug de geração do ledger, não uma migration pendente de aplicar. Falta: nada bloqueante em produção; só caberia um ajuste cosmético na geração do ledger/metadata para essa versão (e, por cautela, confirmar isso com npm run db:site:dry-run ou o runbook de reconciliação antes do próximo release, já que release.yml exige ledger remoto idêntico às migrations do repo).
- **Evidência:** git show origin/contexto:docs/contexto/supabase/migrations.md → 77 linhas de dados (grep -E '^\| [0-9]{14}' | wc -l = 77); ls site-supabase/supabase/migrations | wc -l = 77; diff de versões extraídas de ambos os lados = vazio (nenhuma divergência de conjunto). Linha da anomalia: '| 20261106150448 | [](migrations/20261106150448.sql) | 0 |'. site-supabase/supabase/migrations/20261106150448_add_commercial_team_quote_alert.sql:1-40 (cria o alerta commercial_team). git show origin/contexto:docs/contexto/supabase/functions.md:98 (descrição da função viva menciona commercial_team).

### NV-257 — Etapa 067/069: recepção real de eventos no Vercel Analytics e Speed Insights
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** A integração de código está pronta e confirmada hoje: src/App.tsx:2-3 monta <Analytics/> e <SpeedInsights/>; src/lib/analytics.ts e src/lib/clientObservability.ts chamam track() de @vercel/analytics; package.json:115-116 fixa @vercel/analytics@^2.0.1 e @vercel/speed-insights@^2.1.0. O que falta é exatamente o que o item diz: confirmar no painel da Vercel (Analytics/Speed Insights do projeto juca1/promo-brindes-v1) que eventos reais estão chegando — isso não é legível por este ambiente (sem MCP de Vercel). Quem destrava: DONO, abrindo o dashboard da Vercel.
- **Evidência:** src/App.tsx:2-3; src/lib/analytics.ts:1-2; src/lib/clientObservability.ts:1; package.json:115-116. Nenhum MCP de Vercel disponível nesta sessão.

### NV-258 — Confirmar que HEAD local a9dab6d (#214, só docs) não difere em código de 40f6420
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada. Reexecutei hoje: `git log --oneline 40f6420..a9dab6d` → só a9dab6d (PR #214); `git diff --stat 40f6420..a9dab6d` → 10 arquivos, todos sob docs/ (963 inserções, 0 em código). Confere exatamente com o relatado. Nota lateral (não afeta este item): o HEAD atual do repo local é 971d8d1, um commit a mais que 3a436b1 citado no brief, mas `git diff --stat 3a436b1..HEAD` mostra que esse commit extra também é só docs/ (arquivos de auditoria), então não altera nenhuma conclusão de código deste lote.
- **Evidência:** git log --oneline 40f6420..a9dab6d → 1 commit (a9dab6d). git diff --stat 40f6420..a9dab6d → 10 arquivos, todos em docs/ (963 inserções, 0 em src/api/shared/site-supabase/scripts). git log --oneline 3a436b1..HEAD → 971d8d1 (docs, reverificação 29/11); git diff --stat 3a436b1..HEAD → só docs/.

### NV-259 — GR39 — Filtro por comunidade e busca no graph.html/GRAPH_TREE.html
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** O HTML não é gerado por código deste repo — é produzido pelo pacote Python fixado graphifyy[sql]==0.9.105 (requirements-graphify.txt, instalado por .github/workflows/graphify.yml:43 e pelo hook de sessão), então li o próprio pacote instalado (acesso local, não remoto): /usr/local/lib/python3.13/site-packages/graphify/exporters/html.py implementa, de fato, busca por texto (searchInput, linhas ~372-399: filtra RAW_NODES por label.toLowerCase().includes(q)) e filtro por comunidade (clique em .legend-item filtra por n.community === c.cid, linha ~446). A lógica existe e é sã pelo código-fonte, mas eu não abri o HTML gerado num navegador real — não há teste automatizado de acessibilidade/usabilidade desse filtro/busca no repo nem no pacote. Falta: abrir graphify-out/graph.html num navegador (ou escrever um teste de UI) e homologar filtro+busca+acessibilidade de fato — item de homologação visual, não de leitura de código.
- **Evidência:** requirements-graphify.txt (graphifyy[sql]==0.9.105, pin igual ao instalado); /usr/local/lib/python3.13/site-packages/graphify/exporters/html.py:48-53 (#search, #search-results), :372-399 (listener de busca), :446 (filtro por community). docs/MATRIZ_REVISAO_ATUAL_20260911.csv:190 (GR39).

### NV-260 — GR45 — Escape de texto hostil na visualização HTML do Graphify
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Mesma fonte (pacote graphifyy==0.9.105 pinado, lido localmente, não é código deste repo): graphify/exporters/html.py importa sanitize_label de graphify/security.py e usa html.escape() explicitamente em título/cabeçalho (:692-693,709,725); labels de nó são inseridas via textContent (não innerHTML) justamente para não serem interpretadas como HTML — há um comentário no próprio código (:290-296) descrevendo um bug histórico corrigido (#1838, injeção de onclick via id com aspas). Isso é evidência real de defesa contra conteúdo hostil, mas segue sem uma matriz de fixtures completa (label com <script>, comentário com instrução, symlink) rodada contra o HTML nativo — os testes do repo (tests/graphify-tools.node.mjs) cobrem symlink no CLI e path traversal no staging, não o HTML em si. Falta: fixtures de hostilidade apontadas especificamente ao HTML gerado (label/comentário/symlink) — ENG pode escrever isso sem depender de nada remoto.
- **Evidência:** /usr/local/lib/python3.13/site-packages/graphify/security.py:1-10 (import html, sanitize); graphify/exporters/html.py:11 (import sanitize_label), :290-296 (comentário sobre XSS #1838 corrigido), :692-725 (_html.escape em título/cabeçalho). tests/graphify-tools.node.mjs (symlink no CLI, path traversal no staging — não cobre HTML). docs/MATRIZ_REVISAO_ATUAL_20260911.csv:196 (GR45).

### NV-261 — Estado remoto GitHub: obrigatoriedade do check 'Build structural Graphify map' na branch protection e retenção real dos artefatos
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada essencial. Reconferi hoje via MCP: github_get_branch_protection(main).required_status_checks.contexts inclui 'Build structural Graphify map' entre os 4 obrigatórios, com strict=true e enforce_admins.enabled=true. .github/workflows/graphify.yml:80 define retention-days: 14 no step de upload do artefato 'graphify-structural-map-${{ github.sha }}'. Confirmei adicionalmente, lendo o check run real do release 36758683827 (check_run_id 110035354279, run 36758684284), que o job 'Build structural Graphify map' nesse SHA está completed/success — ou seja, o check não só está marcado como obrigatório na configuração, como de fato rodou e passou nesse release. Segue valendo que não há tool de leitura do MCP para confirmar o teto de retenção do repositório/organização (não é um dado exposto por get_repo/get_actions_permissions); isso é mesmo um detalhe secundário, o requisito central está 100% confirmado.
- **Evidência:** github_get_branch_protection(main).required_status_checks.contexts (inclui 'Build structural Graphify map', strict=true). .github/workflows/graphify.yml:77-80 (retention-days: 14). github_list_check_runs(ref=cfb33e4d...) → check_run id 110035354279 'Build structural Graphify map' status=completed conclusion=success (run 36758684284).

### NV-262 — GR12 — Comportamento sem rede da extração estrutural do Graphify
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada. Reli hoje scripts/graphify.mjs: linha 101-102 recusa rodar se .graphify.project.json tiver mode !== 'code-only'; linha ~503 fixa safety.usesNetwork:false e usesAiProvider:false; linhas ~567 e ~582 chamam sempre `graphifyCommand() ['extract', ..., '--code-only', ...]`. Ampliei a busca negativa para os 4 scripts do Graphify (graphify.mjs, graphify-local.mjs, graphify-quality.mjs, graphify-local.unit.mjs): grep por fetch(/axios/http.request/https.request/ANTHROPIC_API_KEY/OPENAI_API_KEY = 0 ocorrências em todos. .github/workflows/graphify.yml não referencia nenhum `secrets.*`. A garantia é estrutural (o código recusa rodar fora de code-only e não existe nenhum caminho de código que chame rede), então dispensa mesmo um teste dinâmico com rede cortada.
- **Evidência:** scripts/graphify.mjs:101-102 (guard mode==='code-only'), linha com usesNetwork:false/usesAiProvider:false no project-meta.json, chamadas 'extract ... --code-only' (2x). grep -niE 'fetch\(|axios|http\.request|https\.request|ANTHROPIC_API_KEY|OPENAI_API_KEY' scripts/graphify.mjs scripts/graphify-local.mjs scripts/graphify-quality.mjs scripts/graphify-local.unit.mjs = 0 ocorrências. .github/workflows/graphify.yml sem `secrets.`.

### NV-263 — Confirmar que o último commit de código do Graphify antes de a9dab6d é 6d13174 (#198), validando evidências citadas para 40f6420
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Nada. Reexecutei `git log --oneline a9dab6d -- '*graphify*' '*graph*'`: primeira linha a9dab6d (só docs, confirmado em NV-258), segunda 6d13174 '#198' — exatamente o citado. Como a9dab6d não toca código (NV-258), as evidências de código levantadas sobre 40f6420 continuam válidas identicamente em a9dab6d/HEAD atual (971d8d1) para tudo relacionado a Graphify.
- **Evidência:** git log --oneline a9dab6d -- '*graphify*' '*graph*' → a9dab6d, 6d13174 (#198), ab6ea69 (#197), dbc6479 (#196), b06b1e5 (#194)…

### NV-264 — Etapas 19, 31, 32 e 38 do plano de melhorias (prazo/responsabilidade comercial; acessibilidade com usuários reais; teste com compradores reais; ensaio de backup/restauração)
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Lido o conteúdo completo das 4 etapas em docs/PLANO_MELHORIAS_CORRECOES_50_ETAPAS_20260923.md e confirmado que a afirmação do item está correta, item por item: Etapa 19 (linha 254) pede aprovação de negócio para estados/prazo de atendimento publicado — decisão do DONO/Operação, não código. Etapa 31 (linha 368) exige auditoria manual de acessibilidade por Design/QA com pessoas reais (leitor de tela, zoom, teclado) — PESSOAS. Etapa 32 (linha 377) exige rodada formativa com 5-8 compradores reais, incluindo dispositivos físicos iOS/Android — PESSOAS, com custo/recrutamento que passa pelo DONO. Etapa 38 (linha 433) exige restaurar backup real em ambiente descartável autorizado, nunca sobre produção, com RPO/RTO definidos por responsável — depende de acesso de infraestrutura ao Supabase isolado que este ambiente não tem (sem MCP do projeto xlzmclcjdncjfdrjxclt) e de autorização do DONO para criar o ambiente descartável. Nenhuma das 4 é fechável por leitura/escrita de código.
- **Evidência:** docs/PLANO_MELHORIAS_CORRECOES_50_ETAPAS_20260923.md:254-262 (Etapa 19), :368-375 (Etapa 31), :377-385 (Etapa 32), :433-441 (Etapa 38).

### NV-265 — Vercel Analytics recebe os eventos de funil e existe painel (Etapa 34 do plano de 50)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Abrir o painel da Vercel (projeto juca1/promo-brindes-v1) em Analytics → Custom Events e confirmar que os nomes definidos em src/lib/analytics.ts (FunnelEventMap) chegam de fato, e tirar baseline de CWV p75 no Speed Insights. Sem MCP/token de management da Vercel nesta sessão (nenhuma ferramenta Vercel disponível).
- **Evidência:** Sem ferramenta MCP Vercel disponível nesta sessão (só GitHub/Supabase/Whaticket). docs/audits/planejado-x-implementado-20261120/13-varreduras-codigo-29-11.md:220 (rodada de ontem, 29/11) registra a mesma lacuna: 'Homologar a recepção dos eventos novos no painel da Vercel Analytics ... Isso é estado remoto, NÃO VERIFICADO (sem acesso à Vercel)'.

### NV-266 — VITE_SITE_PREVIEW_PROJECT_REF configurado na Vercel (Etapa 37 do plano de 50)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Ler Settings → Environment Variables do projeto juca1/promo-brindes-v1 na Vercel (ambiente Preview) e confirmar VITE_SITE_PREVIEW_PROJECT_REF. Confirmado hoje que NÃO está espelhada no GitHub (único lugar acessível nesta sessão).
- **Evidência:** .env.example:31 só documenta a variável (comentada, exemplo). github_list_actions_variables (adm01-debug/Promo_Brindes_V1) retorna só VERCEL_PROJECT_ID, VERCEL_SCOPE, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_URL — sem VITE_SITE_PREVIEW_PROJECT_REF. github_list_environment_variables(environment_name=Production) retorna total_count:0. Sem acesso à Vercel management API/MCP nesta sessão.

### NV-267 — COMMERCIAL_TEAM_WEBHOOK_URL configurada em produção (Etapa 18 do plano de 50)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Ler Settings → Environment Variables (Production) do projeto na Vercel e confirmar COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN. Confirmado hoje que não está no GitHub (repo secrets/vars nem nos 3 Environments do GitHub, que estão vazios e não referenciados por nenhum job).
- **Evidência:** .env.example:93 documenta a variável só como placeholder. github_list_actions_secrets e github_list_actions_variables (adm01-debug/Promo_Brindes_V1) não a listam. github_list_environment_variables(Production)=total_count:0. grep -rn 'environment:' .github/workflows não encontra nenhum job usando os 3 GitHub Environments. Vercel management inacessível nesta sessão.

### NV-268 — Execução real da consulta de inventário contra o banco remoto (Etapa 36 do plano de 50)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — git log a9dab6d..HEAD -- .github/workflows/inventario-estado-semanal.yml não retorna nenhum commit
- **Quem destrava:** ENG
- **O que falta:** Nada quanto à pergunta original. Confirmado hoje: github_list_runs_for_workflow('inventario-estado-semanal.yml') ainda retorna total_count:1 (só o run 42600808513 de 09/11/2026, schedule, success) — não há execução nova em 16/11, 23/11 nem 30/11 (quarta semana sem disparo). O achado novo do outro agente sobre o cron parado se confirma e permanece aberto.
- **Evidência:** github_list_runs_for_workflow(owner=adm01-debug, repo=Promo_Brindes_V1, workflow_id='inventario-estado-semanal.yml', per_page=50) → total_count:1, único run id 42600808513, event=schedule, created_at=2026-11-09T10:25:47Z, conclusion=success. .github/workflows/inventario-estado-semanal.yml:22 'cron: 23 10 * * 1' (segunda-feira); scripts/inventario/gerar-banco.mjs:8-14,42 confirma leitura real via Management API do projeto xlzmclcjdncjfdrjxclt. Tentei refutar buscando runs de 16/11, 23/11 e 30/11 — nenhum existe.

### NV-269 — Confirmar que a suíte de testes roda de verdade (não só existência dos arquivos)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** sim: 71d41c6 (#241, 'CI mais barata e rapida') tocou .github/workflows/quality.yml desde a9dab6d, mas o job 'validate' continua chamando npm run check
- **Quem destrava:** —
- **O que falta:** Nada. Confirmado hoje: run 46167981500 no head_sha 3a436b1 (HEAD citado no brief), event=push, branch=main, conclusion=success, criado em 2026-11-28T16:58:40Z. package.json:29 'check' encadeia lint, typecheck, 'npm run test' (vitest run, package.json:24) e 'npm run test:inventario' (node --test tests/inventario-estado.node.mjs, package.json:93), entre dezenas de outros checks, antes do build e do e2e — é execução real, não leitura de arquivo.
- **Evidência:** github_list_runs_for_workflow('quality.yml') filtrado por head_sha 3a436b1: run_number 1154, id 46167981500, event=push, status=completed, conclusion=success. package.json:29 (script 'check') e :24 ('test': 'vitest run'), :93 ('test:inventario'). .github/workflows/quality.yml:88-90 roda 'npm run check' no job validate.

### NV-270 — Matriz de cobertura UX (rotas/componentes × 28 achados) do item 01 do plano de 100 etapas de UX
- **Estado:** PARCIAL (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não — docs/PLANO_UX_100_ETAPAS_20260909.md não foi tocado desde a9dab6d (git log vazio)
- **Quem destrava:** CONTEÚDO
- **O que falta:** A matriz relacionando CADA ROTA/componente compartilhado/estado ('navegação direta, retorno, vazio, erro, anônimo e autenticado') às evidências da auditoria, com observação real/simulação/hipótese por célula, continua inexistente como artefato — isso sustenta a parte 'NÃO INICIADO' do outro agente. Mas a metade do critério de aceite referente aos achados já existe: docs/PLANO_UX_100_ETAPAS_20260909.md:706-737 ('Rastreabilidade dos 28 achados da auditoria') já dá destino no backlog (etapas do próprio plano) a cada um dos 28 achados UX-01..UX-28, e docs/RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md:424-453 já prioriza (P1/P2/P3) e descreve cada achado. Falta: (1) a dimensão 'rota' (os 15 tipos citados em RELATORIO...:30 nunca são listados nem ligados a achados/backlog em lugar nenhum do repo — git grep confirma zero ocorrência de uma tabela desse tipo); (2) marcar explicitamente observação real/simulação/hipótese por achado ou por rota (a classificação Observado/Simulado/Código/Percepção existe só como definição narrativa em RELATORIO...:24, não aplicada em tabela). Por isso o estado correto é PARCIAL (achados→backlog prontos; rotas→backlog e a rotulagem real/simulação/hipótese ainda faltam), não NÃO INICIADO.
- **Evidência:** docs/PLANO_UX_100_ETAPAS_20260909.md:39-43 (item 01, critério de aceite) e :706-737 (tabela achado→etapas, já existente). docs/RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md:30 (menção aos '15 tipos de rota', nunca listados em tabela), :24 (definição de Observado/Simulado/Código/Percepção) e :424-453 (tabela de achados com prioridade). Termos tentados para refutar a ausência: 'matriz de cobertura', 'cobertura de rotas', 'mapa de rotas', 'backlog UX', 'coverage matrix', '15 tipos de rota', 'tipo de rota', 'componente compartilhado', 'estado importante' (grep -i em docs/ e src/) — nenhum produz uma tabela rota×componente×evidência; a única estrutura tabular de 'destino no backlog' encontrada é a de achados, não a de rotas.

### NV-271 — Flags VITE_*_ENABLED configuradas em produção na Vercel (plano de UX)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Ler Settings → Environment Variables (Production) do projeto na Vercel para VITE_CUSTOMER_ADJUSTMENTS_ENABLED, VITE_QUOTE_DECISION_GROUPS_ENABLED, VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED (e outras *_ENABLED de .env.example).
- **Evidência:** .env.example:33,35,38 lista as flags com default 'false'. github_list_actions_variables e github_list_environment_variables(Production) do GitHub não as contêm — só existem (se configuradas) na Vercel, inacessível nesta sessão.

### NV-272 — Provedores e webhook de e-mail/WhatsApp realmente entregando (etapas 68-70 do plano de UX)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Enviar e verificar e-mail/WhatsApp de teste autorizado de ponta a ponta (Resend e WhatsApp Cloud API) e confirmar aceitação/entrega nos painéis dos provedores; confirmar RESEND_API_KEY e variáveis WHATSAPP_* ativas em produção na Vercel.
- **Evidência:** docs/PLANO_UX_100_ETAPAS_20260909.md:465-482 (etapas 68 'Comprovar e completar a cópia por e-mail', 69 'Disponibilizar WhatsApp como canal opcional', 70 'Fechar a passagem para o atendimento humano'); critérios de aceite exigem evidência de aceitação pelo provedor e teste operacional real, que dependem do painel Resend/WhatsApp Cloud API e das env vars de produção na Vercel — nenhum dos dois acessível nesta sessão (sem MCP Vercel; RESEND_API_KEY existe como secret do GitHub mas github_list_actions_secrets não expõe valor nem comprova uso em produção).

### NV-273 — Etapas do plano de workflows que dependiam de estado remoto (VERCEL_TOKEN, SHA de produção, Actions/segurança, Environments, branch protection/rulesets, Node da Vercel)
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável via git para as configurações remotas (Actions permissions, security_and_analysis, environments, branch protection e rulesets não são versionadas no repo); nada no histórico de código entre a9dab6d e HEAD altera esses ajustes
- **Quem destrava:** DONO
- **O que falta:** Confirmado hoje item por item, reproduzindo as mesmas chamadas: etapa 31 (allowed_actions:all, sha_pinning_required:true) IMPLEMENTADO; etapas 33/34 (secret_scanning, secret_scanning_push_protection, dependabot_security_updates todos 'enabled') IMPLEMENTADAS; etapa 39 (environments copilot/Preview/Production com deployment_branch_policy:null) NÃO INICIADO; etapa 74 (required_pull_request_reviews presente, enforce_admins:true) IMPLEMENTADO; etapa 75 (required_linear_history:false e allow_squash_merge=allow_merge_commit=allow_rebase_merge=true, não é squash-only) NÃO INICIADO; etapa 76 (delete_branch_on_merge:true) IMPLEMENTADO; etapa 77 (allow_update_branch:true) IMPLEMENTADO; etapa 78 (rulesets=[]) NÃO INICIADO. Para a etapa 9, confirmei que o deployment mais recente do Production é sha 66ed450 em 2026-11-21T20:41:11Z, e que o deployment anterior a esse é de 2026-09-28T11:29:35Z — ou seja, há de fato um buraco de ~54 dias (quase 2 meses) sem nenhum deployment registrado antes do de 21/11, e git log --oneline 66ed450..3a436b1 dá exatamente 37 linhas. Etapas 1 (validade do VERCEL_TOKEN) e 64 (Node version na Vercel) seguem bloqueadas por falta de acesso à Vercel API, como o próprio agente afirmou.
- **Evidência:** github_get_actions_permissions → {enabled:true,allowed_actions:'all',sha_pinning_required:true}. github_get_repo.security_and_analysis → secret_scanning/secret_scanning_push_protection/dependabot_security_updates = enabled. github_list_environments → 3 ambientes (copilot, Preview, Production), todos deployment_branch_policy:null. github_get_branch_protection(main) → required_pull_request_reviews presente, enforce_admins.enabled:true, required_linear_history.enabled:false, allow_force_pushes/allow_deletions:false, delete_branch_on_merge e allow_update_branch:true (do github_get_repo). github_list_rulesets → []. github_list_deployments(environment=Production, per_page=30): entrada mais recente sha=66ed450835b, created_at=2026-11-21T20:41:11Z; entrada seguinte sha=a7f843e823, created_at=2026-09-28T11:29:35Z (gap de 54 dias). git log --oneline 66ed450..3a436b1 | wc -l = 37.

### NV-274 — Confirmar que o diff entre a9dab6d (checkout local da rodada anterior) e 40f6420 (base citada no plano de workflows) é só documentação
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — é uma verificação sobre o próprio histórico git, que não muda
- **Quem destrava:** —
- **O que falta:** Nada — confirmado de novo de forma independente.
- **Evidência:** git merge-base --is-ancestor 40f6420 a9dab6d → confirma ancestralidade. git diff --stat a9dab6d 40f6420 → exatamente 10 arquivos, todos sob docs/ (AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md + 9 arquivos em docs/audits/planejado-x-implementado-20261120/), '10 files changed, 963 deletions(-)', 0 inserções.

### NV-275 — catalog-contract.yml:50 usa '| tee' sem confirmar se o passo tem pipefail
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — git log a9dab6d..HEAD -- .github/workflows/catalog-contract.yml não retorna nenhum commit
- **Quem destrava:** —
- **O que falta:** Nada — o passo tem pipefail, então uma falha em check-catalog-public-contract.mjs não é mascarada pelo tee. Pequena correção de citação: o 'continue-on-error: true' está na linha 44 do arquivo lido agora, não na 41 citada pelo outro agente (deslocamento de 3 linhas, sem efeito na conclusão).
- **Evidência:** .github/workflows/catalog-contract.yml:42-50: step 'Verify the live read-only contract' (linha 42), 'continue-on-error: true' na linha 44, 'run: |' na linha 48, 'set -euo pipefail' na linha 49, 'node scripts/check-catalog-public-contract.mjs 2>&1 | tee catalog-contract.log' na linha 50. Com pipefail ativo o exit code do node se propaga; o job só não falha por causa do continue-on-error (comportamento deliberado, separado da dúvida sobre pipefail).

### NV-276 — Efetividade do paths-ignore do CodeQL (alertas em docs/ deixarem de abrir) — Etapa 29 do plano de workflows
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não — git log a9dab6d..HEAD -- .github/workflows/codeql.yml não retorna nenhum commit; o fix c0f2aeb é anterior a a9dab6d e a 20/11
- **Quem destrava:** ENG
- **O que falta:** Confirmado: dispensar (dismiss) o alerta residual #1 (docs/audits/closure-review-20260912/notifications.mjs:54), que o GitHub não fecha retroativamente só porque paths-ignore excluiu o caminho. github_list_code_scanning_alerts(state=open) retorna hoje exatamente 1 alerta aberto no repositório inteiro (number:1), created_at=updated_at='2026-09-21T04:39:23Z' (nunca atualizado, isto é, nenhuma nova detecção depois do fix). Tentei refutar olhando a listagem completa (state=all, ~17-34 alertas históricos): só 2 ocorrências de "state":"open" no payload inteiro, ambas referentes ao mesmo alerta #1 (campo state de nível superior + most_recent_instance.state) — não há outro alerta aberto escondido.
- **Evidência:** github_list_code_scanning_alerts(state=open) → [{number:1, rule:js/incomplete-url-substring-sanitization, location docs/audits/closure-review-20260912/notifications.mjs:54, created_at=updated_at=2026-09-21T04:39:23Z, state=open}]. github_list_code_scanning_alerts(state=all) → grep '"state":"open"' = 2 ocorrências (mesmo alerta, campo duplicado), grep '"state":"closed"' = 0 (os demais estão como 'fixed'/'dismissed', não contados aqui). .github/workflows/codeql.yml:50-53 'paths-ignore: docs/** / **/*.md / graphify-out/**' sem aspas, sintaxe correta. git log --oneline -1 c0f2aeb → fix(seg) de 16/11/2026, e git merge-base --is-ancestor c0f2aeb a9dab6d confirma que é anterior à base de 20/11.

### NV-277 — Etapa 83 (REVISAO_WORKFLOWS_100_20260928.md/WF83): labels ci/release/priority:high/ci-health/security/maintenance cadastradas no repositório GitHub
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável com certeza (labels do GitHub não são versionadas em git, API não expõe created_at); é o mesmo achado do doc de 28/09 (WF41/WF83), sem commit de código entre a9dab6d..HEAD que altere os templates/workflows citados.
- **Quem destrava:** ENG
- **O que falta:** Nada do lado de código — item resolvido hoje por leitura direta do GitHub (MCP leitura, antes classificado como 'estado remoto'). Falta só a ação operacional: cadastrar as labels 'ci', 'release', 'priority:high' e 'ci-health' no repo (Settings → Labels) para que .github/ISSUE_TEMPLATE/ci-broken.yml, release-blocked.yml e o workflow ci-health.yml de fato apliquem essas labels às issues que abrem (issue forms do GitHub ignoram silenciosamente labels inexistentes).
- **Evidência:** github_list_labels (MCP 'GITHUB - MCP - FOREVER', leitura) no repo adm01-debug/Promo_Brindes_V1 retorna 15 labels: accessibility, bug, dependencies, documentation, duplicate, enhancement, github_actions, good first issue, help wanted, invalid, javascript, maintenance, question, security, wontfix. Ausentes: ci, release, priority:high, ci-health. .github/ISSUE_TEMPLATE/ci-broken.yml:3-5 usa [bug, ci]; release-blocked.yml:3-6 usa [bug, release, priority:high]; .github/workflows/ci-health.yml:105,113 usa 'ci-health' e [bug, ci-health, priority:high]; .github/workflows/secrets-rotation-reminder.yml:44 usa [security, maintenance] (esses dois já existem). docs/REVISAO_WORKFLOWS_100_20260928.md linha 93 (WF83) já apontava isso em 28/09.

### NV-278 — REACT_BITS_MOTION_AUDIT: nome acessível/leitura por screen reader do <h2 id=featured-title> com GlitchText (risco de leitura 3x por ::before/::after)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (nenhum commit a9dab6d..HEAD toca src/components/GlitchText.tsx ou GlitchText.css)
- **Quem destrava:** PESSOAS
- **O que falta:** Inspecionar a árvore de acessibilidade/testar com leitor de tela real (VoiceOver+Safari, NVDA+Chrome/Firefox) no <h2 id=featured-title> em produção — não decidível por leitura de código, pois depende de como cada combinação navegador+AT expõe (ou não) o texto gerado por CSS content:attr().
- **Evidência:** src/components/GlitchText.tsx:62-69: <span data-text={children}>{children}</span> — o texto real existe uma vez no DOM como nó de texto. src/components/GlitchText.css:10-21: .glitch-text::before/::after têm content: attr(data-text), sem aria-hidden (atributos aria não se aplicam a pseudo-elementos) e sem nenhuma outra mitigação. src/pages/HomePage.tsx:221: <h2 id="featured-title"><GlitchText>Tendências da vez.</GlitchText></h2>. O código não impede a leitura tripla SE o par navegador/AT expuser conteúdo gerado por CSS, mas isso não é testável sem o navegador real.

### NV-279 — REACT_BITS_MOTION_AUDIT: duração percebida do Fold com GSAP em produção (estimativa de 1,04s/1,00s pelas props, sem medição no navegador)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificado se o componente do Fold mudou — fora do escopo deste item (duração real só se mede renderizando)
- **Quem destrava:** ENG
- **O que falta:** Medir com DevTools Performance/Lighthouse no navegador real contra a build de produção (tempo de animação percebido pode diferir da prop por easing, GPU, throttling). Não há execução de navegador disponível nesta sessão de auditoria somente leitura.
- **Evidência:** Nenhuma nova evidência de código obtida — item depende exclusivamente de medição em navegador real, que esta sessão (somente leitura, sem Playwright/browser ligado) não executa.

### NV-280 — REACT_BITS_MOTION_AUDIT: teste moderado com usuários reais das animações
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (é procedimento humano, não código; nada no repo indica que esse teste tenha ocorrido)
- **Quem destrava:** PESSOAS
- **O que falta:** Recrutar e conduzir sessões de teste moderado com usuários reais — procedimento humano fora do código, não verificável por leitura de repositório nem por nenhuma ferramenta MCP disponível.
- **Evidência:** Busca em docs/ e tests/e2e/ por 'teste moderado', 'user testing', 'usability test' não retorna procedimento automatizado equivalente; a natureza da tarefa (sessão moderada com pessoas reais) é inerentemente não verificável por código ou API.

### NV-281 — RELATORIO_EXPERIENCIA_MARKETING_GEN_Z: alturas de página medidas visualmente (home 13.361px mobile, catálogo 18.765px, agenda 22.570px, biblioteca 13.380px)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável sem renderizar; as páginas citadas receberam commits entre a9dab6d..HEAD (ex.: ca4937e capa social na agenda, 1435f51 plano de navegação em 200 etapas) que plausivelmente alteram a altura real, mas o valor em px só se obtém renderizando.
- **Quem destrava:** ENG
- **O que falta:** Renderizar cada página (Playwright com viewport mobile) e ler scrollHeight real — medição visual, não decidível por grep.
- **Evidência:** git log --oneline a9dab6d..HEAD -- src/pages/HomePage.tsx src/pages/CommemorativeDatesPage.tsx mostra commits recentes tocando essas páginas (ca4937e, 1435f51, entre outros), mas nenhum deles registra altura em px; medição exige renderização real, indisponível nesta sessão somente leitura.

### NV-282 — RELATORIO_EXPERIENCIA_MARKETING_GEN_Z: largura do calendário móvel (358 de 760px) e se a 'lista compacta' virou padrão no celular
- **Estado:** NÃO INICIADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (git log --oneline a9dab6d..HEAD -- src/pages/CommemorativeDatesPage.tsx mostra só ca4937e, que soma 2 linhas de capa social, não relacionadas a view/layout; a lógica de view é idêntica à de a9dab6d)
- **Quem destrava:** ENG
- **O que falta:** Parte 'largura do calendário móvel 358/760px': só se confirma renderizando (Playwright/viewport mobile) — continua NÃO VERIFICADO. Parte 'lista compacta tornou-se padrão no mobile': resolvida por leitura de código — NÃO existe nenhuma visualização 'compacta' nem lógica responsiva por matchMedia/innerWidth em CommemorativeDatesPage.tsx; existe só um toggle genérico 'Lista'/'Calendário' (view='list' por padrão) que já era o padrão em a9dab6d e vale para qualquer tamanho de tela, não uma resposta à recomendação de UX de 09/09.
- **Evidência:** src/pages/CommemorativeDatesPage.tsx:25,136-137: type CalendarView='list'|'calendar'; const view = params.get('visualizacao')==='calendario' ? 'calendar' : 'list' (padrão 'list', idêntico em a9dab6d:visto via git show a9dab6d:src/pages/CommemorativeDatesPage.tsx). Linha 317: botões 'Lista'/'Calendário', sem terceira opção 'compacta'. Busca negativa (regra 2 do brief) em src/pages/ e src/components/ pelos termos 'compact', 'compacta', 'viewMode', 'modoLista', 'list-view', 'toggleView': nenhum resultado.

### NV-283 — RELATORIO_EXPERIENCIA_MARKETING_GEN_Z: estado de produção das flags VITE_*_ENABLED, RESEND_API_KEY, WHATSAPP_* e COMMERCIAL_TEAM_WEBHOOK_URL na Vercel
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável (estado da Vercel, não versionado em git)
- **Quem destrava:** ENG
- **O que falta:** Ler o painel/Management API da Vercel (projeto juca1/promo-brindes-v1, env Production) para confirmar se RESEND_API_KEY, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_WEBHOOK_VERIFY_TOKEN, COMMERCIAL_TEAM_WEBHOOK_URL e as flags VITE_CUSTOMER_ADJUSTMENTS_ENABLED/VITE_QUOTE_DECISION_GROUPS_ENABLED/VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED estão de fato definidas e com que valor — nenhuma dessas ferramentas está acessível nesta sessão.
- **Evidência:** .env.example:33,35,38,62,66-69,79,82,93 lista exatamente esses nomes como variáveis 'colar só na Vercel'. github_list_actions_secrets (MCP leitura) no repositório retorna apenas: E2E_PADRAO_EMAIL, E2E_PADRAO_PASSWORD, RESEND_API_KEY (criado 2026-11-11), SITE_SUPABASE_DB_URL, SUPABASE_ACCESS_TOKEN, VERCEL_TOKEN — ou seja, RESEND_API_KEY existe como Actions secret (uso em CI/e2e, não prova o valor na Vercel Production); WHATSAPP_*, COMMERCIAL_TEAM_WEBHOOK_URL e as flags VITE_*_ENABLED não aparecem nem como Actions secret nem como Environment secret dos Environments Production/Preview (github_list_environment_secrets retornou 0 para ambos).

### NV-284 — RELATORIO_EXPERIENCIA_MARKETING_GEN_Z: incoerência de dados do produto 02469 (material PU × 'Cartão', cores)
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não (dado de catálogo, não versionado em git; consultado agora e o mesmo texto contraditório ainda está lá)
- **Quem destrava:** CONTEÚDO
- **O que falta:** Nada para reler — resolvido hoje via SELECT de leitura na view pública do banco canônico (MCP 'SUPABASE - GESTÃO DE PRODUTOS', projeto doufsxqlfjyuvxuezpln, confirmado via get_project_url). Falta a correção de conteúdo: o campo estruturado materials ainda diz ["Cartão"] enquanto description e ai_description seguem descrevendo 'capa dura em poliuretano (PU)' para o mesmo SKU. Cores: colors=["PRETO"] com um único color_swatch PRETO, consistentes entre si — nenhuma incoerência de cor encontrada hoje.
- **Evidência:** mcp SUPABASE - GESTÃO DE PRODUTOS (doufsxqlfjyuvxuezpln, confirmado via get_project_url) execute_sql: select sku,name,materials,colors,color_swatches,description,ai_description from v_site_products_public where sku='02469' → materials=["Cartão"], colors=["PRETO"], description='Agenda 2026 com capa dura em poliuretano (pu), marcador de páginas em cetim...', ai_description repete 'capa dura em poliuretano (PU)'.

### NV-285 — RELATORIO_EXPERIENCIA_MARKETING_GEN_Z: renderização real do OG image no WhatsApp/LinkedIn (cache de cada plataforma)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável (depende de cache externo das plataformas, não de código do repo)
- **Quem destrava:** PESSOAS
- **O que falta:** Compartilhar links reais no WhatsApp/LinkedIn (ou usar Facebook Sharing Debugger / LinkedIn Post Inspector) e observar a prévia renderizada — depende do cache de cada plataforma, fora do repositório e de qualquer MCP disponível.
- **Evidência:** Nenhuma evidência de código aplicável; a questão é inteiramente sobre cache/renderização de plataformas de terceiros, não sobre o código que gera as meta tags OG (esse já foi avaliado em itens separados da auditoria).

### NV-286 — RELATORIO_EXPERIENCIA_MARKETING_GEN_Z: encurtamento editorial da home e repetição do discurso
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificado — é julgamento de conteúdo/copy, não uma condição checável por grep ou diff estrutural
- **Quem destrava:** CONTEÚDO
- **O que falta:** Julgamento editorial sobre repetição de discurso/tamanho de texto — decisão humana de conteúdo, não decidível por leitura de código.
- **Evidência:** src/pages/HomePage.tsx contém o texto da home, mas julgar se está 'repetitivo' ou precisa de 'encurtamento editorial' é critério subjetivo de conteúdo, fora do que evidência de arquivo:linha pode resolver.

### NV-287 — RELATORIO_SOAK_TEST_FILA_20260916: valores medidos (p50 129,7s, p95 243,3s, máx 1194s, 1000 enviados; rodada anterior 119,2s/223,2s/405s)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (nenhum commit a9dab6d..HEAD toca scripts/soak-test-notification-queue.mjs nem tests/soak-test-notification-queue.node.mjs)
- **Quem destrava:** ENG
- **O que falta:** Reexecutar scripts/soak-test-notification-queue.mjs contra o stack Supabase local (npm run db:site:reset + psql) para obter números novos — não há artefato versionado dos números antigos. Nesta sessão não há docker ativo ('failed to connect to the docker API... no such file or directory'), logo a reexecução empírica é impossível aqui.
- **Evidência:** docker ps nesta sessão retorna 'failed to connect to the docker API at unix:///var/run/docker.sock ... no such file or directory', confirmando ausência de stack local. Achado relevante novo em NV-288: pela leitura da migration 20261106150448 (posterior ao relatório de 16/09), a pré-condição do próprio script provavelmente aborta hoje antes de medir nada, o que sugere que os números de 16/09 não são reprodutíveis como estão contra o trigger atual.

### NV-288 — RELATORIO_SOAK_TEST_FILA_20260916: confirmação de que o script aborta na pré-condição (conclusão só por leitura de SQL/script, nunca executado)
- **Estado:** DIVERGÊNCIA (veredito: MANTIDO)
- **Mudou desde 20/11:** não (nem a migration 20261106150448_add_commercial_team_quote_alert.sql nem scripts/soak-test-notification-queue.mjs foram tocados entre a9dab6d..HEAD; a migration já é anterior a 20/11)
- **Quem destrava:** ENG
- **O que falta:** Execução empírica continua impossível nesta sessão (sem docker/stack Supabase local). A leitura cruzada do SQL e do script hoje vai além do que o doc original fez e CONFIRMA a lógica do abort, com a causa exata.
- **Evidência:** site_private.enqueue_quote_confirmations() (migration 20261106150448_add_commercial_team_quote_alert.sql:13-39) insere, para cada quote_request, uma linha channel='email'/audience='customer' E outra channel='email'/audience='commercial_team' (duas linhas distintas, sem conflito entre si pois a chave de unicidade inclui audience). scripts/soak-test-notification-queue.mjs:103-108 conta 'where channel='email'' sem filtrar por audience e exige seeded===JOB_COUNT; com a lógica atual isso dá 2×JOB_COUNT, logo o `if (seeded !== JOB_COUNT) throw` dispara sempre — confirma por análise lógica, sem execução, que a pré-condição aborta hoje. Ledger remoto confirma a migration aplicada no projeto isolado: git show origin/contexto:docs/contexto/supabase/migrations.md linha 72 lista 20261106150448 aplicada. Como essa migration (06/11) é posterior ao relatório original (16/09), os números históricos do soak test (NV-287) não refletem o trigger atual.

### NV-289 — Cron */15 de /api/notifications ativo na Vercel de produção
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Confirmar no painel Vercel (Project > Cron Jobs, ou `vercel crons ls` autenticado) que o cron roda e não falha, ou ler last_ok_at/consecutive_failures em site_private.cron_heartbeats (name='notifications') via SQL no projeto isolado xlzmclcjdncjfdrjxclt. Nenhum dos dois é acessível por este agente: não há MCP Vercel disponível, e o snapshot origin/contexto só traz schema (estrutura de tabela), não linhas de dados.
- **Evidência:** vercel.json:6 define { path: '/api/notifications', schedule: '*/15 * * * *' } — código pronto. origin/contexto:docs/contexto/supabase/tables/site_private/cron_heartbeats.md mostra a tabela de heartbeat com CHECK incluindo 'notifications', mas só estrutura, sem dados. origin/contexto:docs/contexto/supabase/cron-runs.md está vazio ('extensão pg_cron não instalada' — os crons reais são do Vercel, não pg_cron).

### NV-290 — Versão de Node do projeto Vercel (22.x) e habilitação do Web Analytics
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Ler Project Settings > General > Node.js Version e Settings > Analytics no painel Vercel (ou CLI `vercel` autenticado). É configuração de projeto no dashboard, não no repositório — package.json engines não é o mesmo campo que o runtime de Functions escolhido no painel.
- **Evidência:** package.json:7-9 define engines node>=24.15<25 (ambiente local/CI). src/App.tsx:2 importa Analytics de @vercel/analytics; src/lib/analytics.ts e clientObservability.ts chamam track(); PrivacyPage.tsx:17 descreve o uso do Vercel Web Analytics. Tudo isso é código pronto, mas não prova qual Node.js Version está selecionada no painel nem se o toggle de Web Analytics está ligado no projeto.

### NV-291 — Branch protection/segundo revisor em main (T24-05)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** mcp__GITHUB_-_MCP_-_FOREVER__github_get_branch_protection(owner=adm01-debug, repo=Promo_Brindes_V1, branch=main) em 29/11/2026 confirma: required_pull_request_reviews.required_approving_review_count=0, require_code_owner_reviews=false; required_status_checks.strict=true contexts=['Build structural Graphify map','Migrations and pgTAP','validate','cross-browser']; required_conversation_resolution.enabled=true; enforce_admins.enabled=true; allow_force_pushes=false; allow_deletions=false. Não há segundo revisor obrigatório bloqueando merge, exatamente como AGENTS.md (Fluxo Git item 7 + nota CODEOWNERS) descreve. Conclusão do outro agente confere.

### NV-292 — Ledger do banco isolado alinhado às migrations do repo (T24-20/48)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** `git show origin/contexto:docs/contexto/supabase/migrations.md` tem exatamente 77 linhas de tabela (`grep -c '^| 202'`), última `20261122110000_add_pii_read_audit`. `ls site-supabase/supabase/migrations | wc -l` no repo (HEAD atual 971d8d1, que já incorpora 3a436b1) também dá 77 arquivos, o último `20261122110000_add_pii_read_audit.sql`. Contagem e versão mais recente idênticas entre ledger remoto (snapshot branch contexto) e repo. Conclusão do outro agente confere.

### NV-293 — Inventário de direitos/localização de acervo (T24-31) e cases reais (T24-33) — varredura agora incluindo public/
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** CONTEÚDO
- **O que falta:** Acervo fotográfico aprovado com rastreio de direitos por ativo, e pelo menos três cases reais verificáveis com autorização de uso de imagem de produção — é material que só o dono/time de conteúdo pode fornecer; nenhum agente pode inventar isso.
- **Evidência:** Busca ampliada agora cobrindo public/ (antes só src/ e scripts/): `find public -type f` lista 52 arquivos — todos imagens (webp/png/svg), hero-preload.js, favicon.svg, robots.txt; nenhum inventário/planilha/JSON de direitos. Grep (case-insensitive) por 'inventário.*direito|acervo', 'direitos de uso', 'case real', 'fotografia de produção', 'licença de imagem' em todo o repo só bate em docs de auditoria (docs/REVISAO_*, docs/audits/*), nunca em src/ api/ public/ scripts/ site-supabase/ tests/ e2e/. `git log --oneline a9dab6d..HEAD -- public/` mostra só os commits ca4937e/eca586e (capas sociais geradas automaticamente, UX58), sem novo material de acervo/cases desde 20/11.

### NV-294 — T24-32: PDFs/revistas publicadas em public/ — busca reexecutada nesta sessão
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** CONTEÚDO
- **O que falta:** Depende do dono/conteúdo fornecer um PDF/revista real para publicar; sem o material-fonte não há o que materializar em código.
- **Evidência:** Reexecutado agora: `find public -iname '*.pdf'` → 0 resultados (saída vazia, exit 0). `find public -type f` (52 arquivos) confirma nenhum PDF em public/. `git log --oneline a9dab6d..HEAD -- public/` não trouxe nenhum PDF nos 46 commits desde 20/11 (só imagens de capa social).

### NV-295 — 230 linhas de docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv não reverificadas linha a linha
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Uma passada item a item das 230 linhas do CSV comparando com o código atual, uma a uma — fora do escopo deste lote (12 itens remotos), que só cobriu os agregados que o próprio REVISAO_FECHAMENTO_PLANOS_20260912.md enumera (R01–R08, B01–B07, 12 ausentes, 14 módulos, Graphify, dependências externas, ordem 1–9).
- **Evidência:** docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv existe com 230 linhas de requisito; não foi aberto linha a linha nesta sessão. É uma limitação de escopo herdada do próprio documento de origem, não um fato remoto novo a verificar.

### NV-296 — Supabase Preview, env vars RESEND/WHATSAPP/OPERATIONS_ALERT na Vercel, ledger remoto de migrations e histórico de execução dos crons
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Supabase Preview (projeto isolado de preview) — exige painel Supabase. Variáveis RESEND_*/WHATSAPP_*/OPERATIONS_ALERT_* — exigem `vercel env ls` autenticado ou painel Vercel. Histórico de execução dos crons (Vercel) — exige painel Vercel > Cron Jobs > Logs. O sub-item 'ledger remoto de migrations' já foi confirmado nesta sessão (ver NV-292): 77 migrations no ledger == 77 no repo, a última 20261122110000.
- **Evidência:** Nenhuma das três pendências restantes tem MCP ou leitura local disponível nesta sessão: não há MCP Vercel; o projeto Supabase isolado xlzmclcjdncjfdrjxclt não tem MCP (AGENTS.md confirma), só o snapshot de schema em origin/contexto, que não traz dados de execução de cron nem segredos de env var.

### NV-297 — GR26: graph:update faz reconstrução atômica completa (não incremental)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** scripts/graphify.mjs:917 `case 'update': return build();` mapeia update direto para build(). build() (linha 545) sempre: fs.mkdtempSync em diretório temporário fora do repo (linha ~552), stageCorpusFiles, run 'extract'/'cluster-only'/'tree' para o grafo principal e para o de banco, monta graph.json novo, roda validateGraph/validateSeparatedCorpora e só então promoteCandidate() faz o rename atômico (staging dir + renameSync) para o destino final. Em nenhum ponto de build() há leitura do graph.json anterior para diff incremental — só promoteCandidate() cuida de arquivos sidecar de sessão ao trocar o diretório antigo pelo novo. Confirma reconstrução completa, não incremental, batendo com a premissa de docs/GOVERNANCA_FECHAMENTO.md (GR26). Conclusão do outro agente confere.

### NV-298 — Impressão longa com imagens ausentes/paginação — antes só CSS inspecionado, sem execução
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** ENG
- **O que falta:** Executar de fato e2e/smoke.spec.ts:1602-1632 ('impressão mantém a seleção legível e gera PDF paginado') — exige Playwright com browsers instalados (sem cache em ~/.cache/ms-playwright nesta sessão, download depende de rede liberada) mais build+preview do site. O teste também não cobre o cenário específico de 'imagem ausente' citado no documento (usa sempre product.primary_image_url válido, nunca uma URL quebrada) — falta esse caso novo.
- **Evidência:** e2e/smoke.spec.ts:1602-1632 já NÃO é só CSS: emula mídia print, lê getComputedStyle (breakInside/gridTemplateColumns, linhas 1622-1627) e gera um PDF real via page.pdf() com 8 itens, conferindo pageObjects.length>=2 (paginação real, linha 1631) — contradiz a premissa de que só o CSS foi inspecionado. Teste introduzido no commit 909b1ef (22/09/2026), antes da baseline de 20/11. Não o executei agora (`npx playwright --version` respondeu 1.65.1, porém sem cache de browsers instalado) — não confirmei se passa no HEAD atual nem encontrei cobertura de imagem ausente.

### NV-299 — Recepção/deduplicação efetiva de eventos no Vercel Analytics
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Olhar o painel Vercel Analytics (Project > Analytics) para confirmar que eventos custom (ex.: funil) chegam deduplicados no backend. Não há API/MCP local para isso.
- **Evidência:** src/lib/analytics.ts e src/lib/clientObservability.ts chamam track() do @vercel/analytics; src/lib/analytics.test.ts mocka track() e testa só a chamada local (vi.mock), não a recepção/dedup no backend da Vercel — impossível confirmar sem o painel.

### NV-300 — Estado remoto geral: migrations 20260911180000/190000 aplicadas, Auth redirects, env vars Vercel, domínio/HSTS, recepção de métricas
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Configuração remota do Supabase Auth (redirect URLs) — painel Supabase. Env vars VITE_*/RESEND/WHATSAPP na Vercel — painel/CLI Vercel. Domínio e HSTS efetivos — checar headers HTTP reais do domínio de produção. Recebimento de métricas — painel Vercel Analytics. O sub-item 'aplicação das migrations 20260911180000/190000 no projeto isolado' já está confirmado (ver NV-292).
- **Evidência:** origin/contexto:docs/contexto/supabase/migrations.md lista '20260911180000 | expand_shared_selection_retention' e '20260911190000 | harden_retention_metadata' como aplicadas (presentes no ledger de 77 entradas). Os demais quatro sub-itens (Auth, env vars, domínio/HSTS, métricas) não têm MCP nem leitura local disponível nesta sessão.

### NV-301 — Percorrer linha a linha a matriz CSV de 230 referências (MATRIZ_REVISAO_ATUAL_20260911.csv)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **O que falta:** Percorrer as 230 referências (231 linhas com header) de docs/MATRIZ_REVISAO_ATUAL_20260911.csv linha a linha contra o código atual. É tarefa de auditoria/processo (comparar CSV x realidade), não um estado de produto isolado verificável por grep único — exigiria um lote dedicado só para isso.
- **Evidência:** docs/MATRIZ_REVISAO_ATUAL_20260911.csv existe hoje (231 linhas); docs/REVISAO_IMPLEMENTACAO_ATUAL_20260911.md:24,29-31 (230 referências citadas, 77 reavaliadas nesta rodada / 153 herdadas da base anterior); nenhum arquivo entre a9dab6d..HEAD percorre as 230 linhas do CSV.

### NV-302 — 'graph:update' (Graphify) reconstrói só o delta, incrementalmente?
- **Estado:** OBSOLETO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não — `git log --oneline a9dab6d..HEAD -- scripts/graphify.mjs` não retorna nada; o arquivo não mudou nesta janela. `case 'update'` já existia em b71d810 (anterior a a9dab6d).
- **Quem destrava:** —
- **O que falta:** Nada a fazer: a etapa 26 do plano de 11/09 ('Adicionar atualização incremental... Comparar atualização incremental com reconstrução limpa') foi explicitamente substituída pela decisão GR26, registrada e implementada como está — reconstrução atômica completa, não incremental.
- **Evidência:** O outro agente leu o código certo mas respondeu a pergunta errada. scripts/graphify.mjs:917 `case 'update': return build();` e scripts/graphify.mjs:545-584 `function build()` sempre faz `extract` do corpus inteiro num diretório temporário novo — confirmado por leitura direta nesta rodada, sem nenhuma lógica de hash/diff/seleção de arquivos alterados. A pergunta do título ('reconstrói só o delta, incrementalmente?') tem resposta NÃO, e isso não é uma lacuna: docs/PLANO_GRAPHIFY_50_ETAPAS_20260911.md:135-137 (etapa 26) pedia exatamente a atualização incremental; docs/GOVERNANCA_FECHAMENTO.md:31 registra a decisão GR26 que a descartou em favor da reconstrução atômica completa ('corpus pequeno, processo reproduzível, evita corrupção incremental silenciosa'). Rotular isso 'IMPLEMENTADO' confunde 'graph:update funciona' com 'graph:update é incremental' — a etapa do plano original foi abandonada por decisão registrada, não cumprida. docs/agentes/graphify-regras-agentes.md:10 e docs/agentes/mapa-repo.md:61 (as referências que valem hoje, por AGENTS.md) já descrevem graph:update como reconstrução atômica, nunca como incremental.

### NV-303 — Qualidade de especificações/variantes/FAQ por família de produto (R09)
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** CONTEÚDO
- **O que falta:** Avaliação de conteúdo por família de produto (specs, variantes, FAQ) com o time comercial/conteúdo — é julgamento editorial sobre dados do catálogo, não código; nenhuma leitura de arquivo resolve isso. O exemplo citado no doc (curadoria enviesada para 'kits') ainda existe hoje.
- **Evidência:** docs/REVISAO_IMPLEMENTACAO_ATUAL_20260911.md:214-218 (seção R09); src/lib/catalogLibrary.ts:141 `coverQuery: { profile: 'kits', pageSize: 1, sort: 'curated' }` ainda presente; sem commits em catalogLibrary.ts entre a9dab6d..HEAD que alterem esse julgamento de qualidade.

### NV-304 — Check 'Supabase Preview' falhando e dry-run administrativo 403 no banco isolado
- **Estado:** PARCIAL-VALIDAÇÃO (veredito: CORRIGIDO)
- **Mudou desde 20/11:** não (é estado do app GitHub×Supabase, não código do repo) — mas mudou desde a varredura de 12/09: o check deixou de ser 'reprovado' e passou a 'skipped', com uma causa diferente da antiga.
- **Quem destrava:** DONO
- **O que falta:** A causa já está totalmente confirmada (ver evidência) e não exige nada do lado do código: o recurso de branching do app Supabase nunca foi associado a este repositório, nem em main nem em PR aberta real — por isso o check sempre 'skipped', e isso não bloqueia merge porque 'Supabase Preview' não está em required_status_checks de main. Só falta, se o dono quiser o recurso: habilitar/vincular o branching no painel do Supabase (projeto isolado xlzmclcjdncjfdrjxclt) — ação e acesso do dono, não de engenharia. O 403 do dry-run administrativo local não foi reexecutado nesta rodada (mesma cautela de somente leitura do brief), então esse ponto específico segue sem reteste direto; mas a reconciliação do ledger (ledger aplicado até 20261122110000) e o job 'Apply versioned migrations to the isolated database' = success no release.yml tornam o 403 histórico de 12/09 ('Remote migration versions not found') obsoleto.
- **Evidência:** REFUTAÇÃO DIRETA da frase 'não são auditáveis por API read-only nem pelo repo': chamei github_list_check_runs (leitura) e o próprio payload do check run #141372167701 (ref=3a436b1) traz output.summary = 'This git branch is not associated with any Supabase Branch. You can open a PR to create a new branch.' — causa exata, lida via MCP em uma chamada. Repeti para o head da PR aberta #259 (sha 50d37e13..., check run #141404347928): status completed/conclusion skipped, MESMA mensagem, apesar de a PR aparecer corretamente associada no campo pull_requests do check — ou seja, mesmo numa PR de verdade o app 'supabase' (id 330661, descrição: 'launches preview databases for new pull requests') não cria uma branch de preview. Isso mostra que o branching nunca foi configurado/vinculado a este repo, em nenhum ref — não é um mistério de causa obscura. Contraste: docs/REVISAO_IMPLEMENTACAO_ATUAL_20260912.md:25,135 registra que em 12/09 o mesmo check era 'reprovado' com mensagem 'Remote migration versions not found in local migrations directory' — sintoma diferente do atual 'skipped'.

### NV-305 — A01 em produção hoje: rotas /entrar, /minha-conta e /produto/<slug> servindo a aplicação
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não sabido — sem acesso de rede ao host para comparar com o estado de 20/11
- **Quem destrava:** ENG
- **O que falta:** GET real a https://promo-brindes-v1.vercel.app/entrar, /minha-conta e /produto/<slug>. Esta sessão bloqueia o host (WebFetch retornou ENOTFOUND — fora da allowlist de rede da sessão). O smoke do release.yml só cobre '/', '/catalogo', '/catalogos', '/datas-comemorativas' — não essas três rotas. Precisa de uma sessão/máquina com esse host liberado na rede, ou o dono abrindo as rotas direto no navegador.
- **Evidência:** scripts/smoke-deployment.mjs:94 `const htmlRoutes = ['/', '/catalogo', '/catalogos', '/datas-comemorativas'];` (não inclui /entrar, /minha-conta, /produto/<slug>); tentativa de WebFetch a promo-brindes-v1.vercel.app = 'getaddrinfo ENOTFOUND' (host fora da rede permitida desta sessão); GitHub Actions run 46167981573, job 141053214501, passo 'Smoke the public production domain after promotion' = success (28/11), mas cobre só as rotas do script citado.

### NV-306 — Ciclo anual dos favoritos de datas comemorativas (A09)
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** não (sem commits em a9dab6d..HEAD nos arquivos envolvidos)
- **Quem destrava:** ENG
- **O que falta:** Teste automatizado que simule a virada de ano (favoritar uma ocasião com `knownOccasionIdsKey` de `occasionsForYear(2026)`, trocar para `occasionsForYear(2027)` e confirmar que o favorito permanece com a data recalculada); hoje só há testes de add/remove com IDs sintéticos, sem cruzar anos. Aceite operacional com usuário real também não foi feito, como o próprio doc de 12/09 já registrava.
- **Evidência:** src/lib/commemorativeDates.ts:66+ (IDs de ocasião são atemporais, ex. 'dia-das-maes', com data recalculada por `resolveOccasionDate(rule, year)`/`occasionsForYear(year)`, linhas 250-268); src/lib/useOccasionFavorites.ts:90-98,244,257,409-411 (favoritos filtrados por `knownOccasionIdsKey` do ano exibido — o mecanismo sustenta o ciclo por construção, mas não é testado assim); src/lib/useOccasionFavorites.test.tsx:342-367 (só testa add/remove de IDs, nunca troca de `knownOccasionIdsKey` entre anos diferentes); buscas por 'favorit', 'ciclo anual|occasion_favorites', 'year|ano|anual|recur|cycle|ciclo' em src/lib/*occasion*.ts e *.test.ts sem achar teste de virada de ano.

### NV-307 — Credenciais RESEND_/WHATSAPP_/COMMERCIAL_TEAM_WEBHOOK_* configuradas na Vercel (produção)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável nesta sessão
- **Quem destrava:** DONO
- **O que falta:** Painel de environment variables da Vercel (produção) — nenhum MCP desta sessão acessa a Vercel. No GitHub (que não é onde a função serverless lê essas chaves em produção, mas foi o único ponto checável): existe o secret de repo RESEND_API_KEY (criado 11/11, provavelmente para CI/e2e); não há WHATSAPP_*, COMMERCIAL_TEAM_WEBHOOK_URL, OPERATIONS_ALERT_WEBHOOK_URL nem SITE_SUPABASE_SERVICE_JWT em repo secrets, nem nos GitHub Environments 'Production'/'Preview' (0 secrets em ambos). Isso não prova nem desmente o estado na Vercel.
- **Evidência:** github_list_actions_secrets: RESEND_API_KEY, SITE_SUPABASE_DB_URL, SUPABASE_ACCESS_TOKEN, VERCEL_TOKEN, E2E_PADRAO_EMAIL, E2E_PADRAO_PASSWORD — sem WHATSAPP_*/COMMERCIAL_TEAM_WEBHOOK_URL/OPERATIONS_ALERT_WEBHOOK_URL/SITE_SUPABASE_SERVICE_JWT; github_list_environment_secrets(environment_name='Production') = 0 secrets; .env.example:62-99 lista os nomes esperados; docs/audits/planejado-x-implementado-20261120/13-varreduras-codigo-29-11.md:424 (PF-01, lote de 29/11) também registra 'faltam credenciais Resend/WhatsApp' como bloqueio ainda aberto.

### NV-308 — README.md:67 'confirmações automáticas desabilitadas' já não existe no texto atual
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** —
- **Evidência:** `grep -i 'confirma' README.md` hoje = 0 ocorrências (exit 1); README.md tem 25 linhas hoje (truncado); sem commits em README.md entre a9dab6d..HEAD — o próprio texto do item já reconhece isso e corretamente não trata README como evidência de código, então não há nada a reclassificar.

### NV-309 — Estado remoto agregado: SHA de produção, envs Vercel, ledger de migrations, PITR/backups, branches Supabase, Dependency graph, enforce_admins
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** sim — enforce_admins e Dependency Graph foram ligados nesta janela (nenhum commit de código associado, é configuração de repositório/app, fora do histórico de a9dab6d..HEAD); ledger avançou via migrations já contidas nos 46 commits.
- **Quem destrava:** DONO
- **O que falta:** Confirmado nesta rodada que permanece igual: envs da Vercel, PITR/backups e branches do projeto Supabase isolado (xlzmclcjdncjfdrjxclt) seguem NÃO VERIFICADO — nenhum dos dois MCPs Supabase desta sessão aponta para esse projeto (ver evidência), então é inacessível por esta via, exatamente como o AGENTS.md declara ('Não há MCP deste projeto'). Resolve-se abrindo o painel Vercel (envs) e o painel Supabase do projeto isolado (PITR/backups/branches) — ação do dono.
- **Evidência:** Reconferido por leitura direta nesta rodada: github_get_branch_protection(main) → enforce_admins.enabled=true; required_status_checks.contexts=["Build structural Graphify map","Migrations and pgTAP","validate","cross-browser"] (idêntico ao citado). github_get_repo → visibility=public, security_and_analysis.dependabot_security_updates.status=enabled (confere). github_list_runs_for_workflow(release.yml, branch=main) → run mais recente: head_sha=3a436b1, conclusion=success, created_at=2026-11-28T16:58:40Z (bate exatamente). origin/contexto:docs/contexto/supabase/migrations.md → última linha 20261122110000 add_pii_read_audit (bate). Testei os dois MCPs Supabase disponíveis nesta sessão via get_project_url: 'SUPABASE - GESTÃO DE CLIENTES' → pgxfvjmuubtbowutlide.supabase.co; 'SUPABASE - GESTÃO DE PRODUTOS - PROMO GIFTS V4' → doufsxqlfjyuvxuezpln.supabase.co (o canônico). Nenhum é xlzmclcjdncjfdrjxclt (o isolado do site) — confirma que PITR/backups/branches do isolado realmente não são alcançáveis por MCP nesta sessão.

### NV-310 — Banco canônico/Promo_Gifts_V4 — A01 mcp_kv_get, etapas 39-44 de REVISAO_INDEPENDENTE_PLANOS_20260922.md
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não verificável a partir deste repositório
- **Quem destrava:** DONO
- **O que falta:** Essas etapas (SECURITY DEFINER/mcp_kv_get, pg_graphql, FKs do módulo de kits interno, policies de system_settings, inventário e advisor de CI) pertencem ao projeto interno Promo Gifts V4, fora deste repositório e vedado pela política deste site. Precisa ser lido no repositório/projeto Promo_Gifts_V4 pela equipe responsável por ele, não por este agente de auditoria do site.
- **Evidência:** docs/REVISAO_INDEPENDENTE_PLANOS_20260922.md:339-343 (linhas 39-44, todas citam explicitamente o banco/projeto Promo Gifts); AGENTS.md, seção Banco: canônico só leitura via views (v_site_products_public/v_products_public), sem MCP de escrita aqui, 'Não altere o projeto interno Promo Gifts (Promo_Gifts_V4) por este site'.

### NV-311 — Etapa 2 (sincronização de branches) e etapa 6 (changelog) do plano de 22/09
- **Estado:** OBSOLETO (veredito: MANTIDO)
- **Mudou desde 20/11:** não (plano de 22/09, fora da janela a9dab6d..HEAD) — mas reconfirmado que o processo seguiu normalmente: bumps de dependência via Dependabot continuam acontecendo como rotina (0d78534, 81ab3f8, f54efb6, d41c1a2, todos dentro de a9dab6d..HEAD), substituindo de fato a necessidade do PR específico de changelog da etapa 6.
- **Quem destrava:** —
- **O que falta:** Nada — ambas as etapas eram amarradas a um momento específico (uma branch de trabalho e um PR de bump pontual de 22/09) que não existem mais como conceito; o fluxo de dependências seguiu via Dependabot normal, sem relação com aquele PR específico.
- **Evidência:** docs/REVISAO_INDEPENDENTE_PLANOS_20260922.md:300 (etapa 2, 'Sincronização de branches', estado P, fala de 'branch atual' e 'main local' específicos de 22/09) e :304 (etapa 6, 'Dependências menores', P, 'changelog/aceite documental e publicação do PR pendentes' — de um PR daquela data). Reconfirmado: github_list_pull_requests(state=open) hoje = só #259, #260, #272, nenhuma relacionada a esse PR antigo; `git log --oneline a9dab6d..HEAD` = 46 commits, incluindo bumps de dependência de rotina via Dependabot (0d78534, 81ab3f8, f54efb6, d41c1a2) que tornam o item de changelog pontual da etapa 6 irrelevante.

### NV-312 — Lista exata de rotas do smoke de produção (tests/smoke-deployment.node.mjs)
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — `git log --oneline a9dab6d..HEAD -- scripts/smoke-deployment.mjs` = 87bf876, 20f6600, ambos já citados pelo outro agente.
- **Quem destrava:** —
- **Evidência:** Reconferido lendo o arquivo nesta rodada: scripts/smoke-deployment.mjs:84 `/api/health` primeiro (com comentário explicando a ordem — é a checagem mais barata e cujo erro traz o motivo em código); :94 `htmlRoutes = ['/', '/catalogo', '/catalogos', '/datas-comemorativas']`; :103-107 `/sitemap.xml`; :114 `/_vercel/insights/script.js`; :118 `/api/retention` e `/api/notifications` esperando 401. tests/smoke-deployment.node.mjs:27-41 (`healthyRoutes()`) replica exatamente a mesma lista e ordem no mock. Nenhuma divergência encontrada.

### NV-313 — Produto UX41/43/47/49 (múltiplos/técnicas comprovadas por família, relacionados por intenção) — revisão de 22/09 não releu linha a linha além do pf_ref PF-46
- **Estado:** BLOQUEADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** CONTEÚDO
- **O que falta:** Dado comercial do catálogo canônico (doufsxqlfjyuvxuezpln): técnica/área de personalização e múltiplo de compra por família. O contrato público só expõe allows_personalization/min_quantity; não há campo nem lógica de 'revisão por família', 'múltiplos' comerciais (distintos de min_quantity) ou 'relacionados por intenção' em nenhum lugar do código.
- **Evidência:** Releitura hoje (não apenas herdada do doc de 22/09): grep -rni 'família|familia|multiplo|múltiplo|tecnica|técnica' em src/ api/ shared/ — nenhum resultado implementa revisão editorial por família, aritmética de múltiplo comercial ou relacionados-por-intenção (catalogRanking.ts:69,115 só diversifica cards por família na exibição, não é 'revisão'). api/_lib/catalogValidation.ts e src/lib/catalog.ts (linhas 76,81,112,117,226,231,396,400) só carregam allows_personalization/min_quantity. git log --oneline a9dab6d..HEAD -S'família' -S'multiplo' sobre src/ api/ shared/: 0 commits. Consistente com PF-46 em docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:153 (BLOQUEADO, CONTEÚDO) e com docs/audits/planejado-x-implementado-20261120/13-varreduras-codigo-29-11.md (UX47/LK22/LK23, mesmas linhas de catalog.ts e ProductPage.tsx:187) — documento auxiliar usado só como ponteiro, não como prova; a conclusão veio da releitura de código acima.

### NV-314 — Diagnóstico docs/audits/plan-review-20260922/reproduce.mjs não executado
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — git log --oneline a9dab6d..HEAD -- src/lib/quoteRepeat.ts src/lib/personalDataReset.ts src/lib/clientObservability.ts tests/queue-concurrency.node.mjs = 0 commits (reconfirmado agora)
- **Quem destrava:** —
- **Evidência:** Reexecutei eu mesmo: `node docs/audits/plan-review-20260922/reproduce.mjs` → exit 0, saída idêntica à citada: {quoteRepeatClearedByPersonalReset:true, privateIdentifierRedactedInErrorTelemetry:true, realQueueConcurrencyTestVersioned:true, networkRequests:0, databaseWrites:0}. Script lido linha a linha (docs/audits/plan-review-20260922/reproduce.mjs:54-75): só transpila/roda em VM em memória src/lib/quoteRepeat.ts, src/lib/personalDataReset.ts, src/lib/clientObservability.ts e faz asserts de regex sobre tests/queue-concurrency.node.mjs — nenhum fetch, nenhuma conexão de banco. Reconfirmei `git log --oneline a9dab6d..HEAD -- <os 4 arquivos>` = vazio. Conclusão do outro agente se sustenta sem ressalvas.

### NV-315 — Estado remoto de envs Vercel (RESEND_API_KEY, WHATSAPP_*, COMMERCIAL_TEAM_WEBHOOK_URL, SITE_SUPABASE_SERVICE_JWT, alertas)
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Confirmar no painel da Vercel (Project Settings → Environment Variables do projeto juca1/promo-brindes-v1) se cada variável está de fato preenchida com valor real em Production (não só declarada em .env.example). Não há MCP de Vercel management nesta sessão nem nas ferramentas disponíveis — só o dono (ou quem tem acesso ao painel Vercel) pode ler isso.
- **Evidência:** Confirmado hoje que os nomes ainda são os usados pelo código/exemplo: SITE_SUPABASE_SERVICE_JWT (.env.example:54), RESEND_API_KEY (.env.example:62), WHATSAPP_ACCESS_TOKEN/PHONE_NUMBER_ID/QUOTE_TEMPLATE/GRAPH_API_VERSION/APP_SECRET/WEBHOOK_VERIFY_TOKEN (.env.example:66-82), COMMERCIAL_TEAM_WEBHOOK_URL (.env.example:93). Nenhuma ferramenta MCP nesta sessão lê painel de env vars da Vercel (só GitHub e Supabase); valor real em produção continua inacessível a este agente.

### NV-316 — Números de §2 da REVISAO_PLANOS_20260923 (348 testes Vitest, 533 asserções pgTAP, 1.825 nós Graphify, dry-run upToDate) históricos de 23/09, não reexecutados
- **Estado:** PARCIAL (veredito: MANTIDO)
- **Mudou desde 20/11:** sim, mas não resolve o item — grafo e suíte cresceram com os 46 commits (#211-#258), continuam sem reexecução formal registrada
- **Quem destrava:** ENG
- **O que falta:** Mesma lacuna apontada: reexecução formal de `npm run test`, `npm run test:db` (pgTAP) e `npm run graph:db:*` para números exatos de hoje; esta passada (como a anterior) não roda a suíte inteira, por regra do brief (item 6).
- **Evidência:** Reexecutei `npm run graph:status` agora: 'ATUAL — 2483 nós, 7324 relações; commit de origem 3a436b1' — bate exatamente com o citado. Reexecutei `find site-supabase/supabase/tests/database -name '*.sql' | wc -l` = 38, bate exatamente. Reexecutei a aproximação por grep `grep -rE '^\s*(it|test)\(' src tests e2e | wc -l` e obtive 1106, não 712 como o outro agente registrou — divergência real na contagem por grep (possível diferença de ambiente/versão do grep ou erro de digitação ao registrar o número), mas o próprio item já rotulava esse número como 'não é o número de testes reportado pelo runner, só uma aproximação' e a conclusão (continua maior que os 348 de 23/09, sem reexecução formal) permanece correta com qualquer um dos dois números. Não encontrei nenhuma reexecução formal registrada em docs/ ou CI recente que mude isso.

### NV-317 — Contagem exata de fetch diretos e RPCs com Json genérico (PF-79) não reverificada nesta passada
- **Estado:** PARCIAL (veredito: CORRIGIDO)
- **Mudou desde 20/11:** sim — 6 commits tocaram src/types/site-database.types.ts desde a9dab6d (`git log --oneline a9dab6d..HEAD -- src/types/site-database.types.ts` = 6 commits), adicionando RPCs novas ao arquivo gerado, como o item já dizia
- **Quem destrava:** ENG
- **O que falta:** Nada bloqueante, confirmado — tipar os retornos Json genéricos das RPCs continua trabalho de ENG sem dependência externa. Só a contagem exata do bloco Functions estava errada; corrigida abaixo.
- **Evidência:** fetch diretos: reconfirmei `grep -rn 'fetch(' api shared src | wc -l` = 33 — bate exatamente com o citado (28 em api/, 5 em src/, 0 em shared/). RPCs com Json genérico: refiz a contagem programaticamente (parser por casamento de chaves nos dois blocos `Functions: {` de src/types/site-database.types.ts, linhas 17-316 do schema public e 1319-1462 do schema site_private) e encontrei 90 entradas de função no total (62 em public + 28 em site_private), das quais 55 retornam `Json` genérico (grep direto `Returns: Json` nas mesmas faixas de linha confirma 55) — não 74/45 como o outro agente registrou. Listei as 90 entradas uma a uma (sem duplicatas, sem falso-positivo de linha aninhada) para validar o parser. A proporção real é ~61% (55/90), muito próxima da proporção que o outro agente citou (~61%, 45/74), então a conclusão qualitativa ('a base cresceu, proporção semelhante à de 20/11') continua válida — só os totais absolutos estavam subcontados em 16 (total) e 10 (genéricas). Também recontei a base histórica em a9dab6d pelo mesmo método: 59 entradas totais / 37 genéricas (não 58/30 como citado no PF-79 original) — mesmo padrão de subcontagem na comparação histórica.

### NV-318 — Indexação real, CWV p75 de campo e prévias em redes sociais — dependem de serviços externos
- **Estado:** NÃO VERIFICADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não
- **Quem destrava:** DONO
- **O que falta:** Indexação real: Google Search Console (ou similar) do domínio promo-brindes-v1.vercel.app. CWV p75 de campo: Vercel Speed Insights / CrUX do domínio. Prévias de redes sociais: abrir os links reais em um depurador de Open Graph/Twitter Card (Facebook Sharing Debugger, etc.) com a URL pública. Nenhum desses é acessível por código do repo, MCP de GitHub ou snapshot da branch contexto — são serviços de terceiros que só quem tem acesso às contas (Search Console, Vercel Analytics) consegue ler.
- **Evidência:** Repetida a varredura de ferramentas disponíveis nesta sessão: GitHub MCP (leitura) e snapshot origin/contexto não expõem dados de Search Console, CrUX ou depuradores de Open Graph. Nenhuma credencial/MCP de Google Search Console, CrUX ou Facebook/LinkedIn debugger está configurada aqui.

### NV-319 — Execução real do workflow catalog-contract (vars VITE_SUPABASE_* no GitHub) não consultada
- **Estado:** IMPLEMENTADO (veredito: MANTIDO)
- **Mudou desde 20/11:** não — workflow .github/workflows/catalog-contract.yml não mudou nesta verificação; só rodou mais 1 vez (run #65 hoje) desde a consulta do outro agente
- **Quem destrava:** —
- **Evidência:** Reconsultei via MCP 'GITHUB - MCP - FOREVER' → github_list_runs_for_workflow(owner=adm01-debug, repo=Promo_Brindes_V1, workflow_id='catalog-contract.yml') → total_count=65, bate exatamente. As 10 runs mais recentes (run_number 65 a 56) têm status=completed, conclusion=success, event=schedule, em 2026-11-20 a 2026-11-29 (07:31 UTC todo dia), incluindo a run #65 de hoje (2026-11-29T07:31:05Z) — tudo bate exatamente com o citado. Reli .github/workflows/catalog-contract.yml: linhas 3-6 confirmam `on: schedule: cron '30 7 * * *'` + `workflow_dispatch`; linhas 46-47 confirmam `VITE_SUPABASE_URL: \${{ vars.VITE_SUPABASE_URL }}` e `VITE_SUPABASE_PUBLISHABLE_KEY: \${{ vars.VITE_SUPABASE_PUBLISHABLE_KEY }}` — exatamente as linhas citadas. A sequência diária de sucessos confirma que as vars do GitHub estão configuradas e corretas, sem precisar listar valores. Conclusão do outro agente se sustenta sem ressalvas.


