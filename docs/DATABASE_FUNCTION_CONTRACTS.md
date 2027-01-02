# Contratos das funções do banco do site (Etapas 22 e 23)

Escopo: projeto isolado `xlzmclcjdncjfdrjxclt`. Este documento consolida dois artefatos
que antes só existiam espalhados em comentários de migration:

- **Catálogo de erros** (Etapa 22): toda mensagem `invalid_*`/`*_exceeded`/`*_conflict`
  lançada pelas RPCs, de onde vem, e como (se) o TypeScript trata.
- **Convenção de versionamento de RPC** (Etapa 23): como mudar uma função sem deixar
  órfã no catálogo.

Gerado a partir de uma varredura real das migrations em 16/09/2026
(`grep -rhoE "message = '[a-z0-9_]+'" site-supabase/supabase/migrations/*.sql`), não de
memória — mantenha assim: ao adicionar uma mensagem de erro nova, rode a mesma busca e
atualize a tabela abaixo na mesma migration/PR. `npm run db:site:error-catalog:check`
(`scripts/validate-error-catalog.mjs`) faz a conferência e reprova o build; ele casa
`message = '<token>'`, `message = format('<token>...` e a forma curta
`raise exception '<token>'` (usada por `record_cron_heartbeat`).

Linhas de código são citadas pelo símbolo (função, constante, código de erro), não por
número de linha: o número envelhece a cada edição do arquivo e já apontou para o lugar
errado aqui (a chamada de `finalize_site_storage_retention` mudou de linha em `api/retention.ts` e o documento seguiu apontando a antiga).

## Catálogo de erros

Todas usam `errcode = '22023'` (invalid_text_representation, reaproveitado como
"entrada inválida" genérica) exceto onde indicado.

| Mensagem | Função(ões) | Tratamento no TypeScript | HTTP |
|---|---|---|---|
| `rate_limit_exceeded` | `site_private.consume_rate_limit` (via `create_site_quote_request`/`create_site_contact_request`) | `api/_lib/siteDatabase.ts` — `.includes('rate_limit_exceeded')` | 429 |
| `rate_limit_exceeded` | `site_private.consume_rate_limit` via `preflight_site_lead_request` | `api/_lib/siteDatabase.ts` (`enforceLeadPreflightRateLimit`) — `.includes('rate_limit_exceeded')` | 429 |
| `rate_limit_exceeded` | `site_private.consume_rate_limit` via `get_my_proposal_document` (30 downloads por 15 min) | `api/customer-proposals.ts` — vira `proposal_download_rate_limited` | 429 |
| `rate_limit_exceeded` | `site_private.consume_rate_limit` via `get_my_briefing_asset_verification` | `api/briefing-assets.ts` — vira `briefing_asset_rate_limited` | 429 |
| `rate_limit_exceeded` | `site_private.consume_rate_limit` via `request_my_quote_adjustment` (5 por hora) | Chamada direta por supabase-js em `src/lib/customerAccount.ts`; **não traduzida** — a mensagem crua chega à tela do pedido | erro no pedido (sem HTTP próprio) |
| `client_request_id_conflict` | `create_site_quote_request`, `create_site_contact_request` | `api/_lib/siteDatabase.ts` — `.includes('client_request_id_conflict')` | 409 |
| `shared_selection_rate_limit_exceeded` | `create_site_shared_selection` | `api/_lib/sharedSelections.ts` — `.includes(...)` | ver `sharedSelections.ts` |
| `authentication_required` (`errcode 42501`) | `get_my_quote_request(s)`, `get_my_proposal_document`, `claim_my_quote_requests`, `request_my_quote_adjustment` e RPCs F-30 (`get_my_data_access`, `export_my_data`, `correct_my_data`, `delete_my_data`) | Nas Functions, 401 com `authentication_required` (`api/customer-proposals.ts`, `api/briefing-assets.ts`); no navegador, `src/lib/briefingAssets.ts` e `src/lib/commercialBackofficeContract.ts` (`siteOperatorErrorMessage`) traduzem. As demais RPCs do portal vão direto por supabase-js e não passam pelo 503 do site | 401 nas Functions; mensagem de sessão expirada no navegador |
| `invalid_quote_payload`, `invalid_contact_payload` | `create_site_quote_request`, `create_site_contact_request` | **Não mapeada** — a validação de `api/_lib/contracts.ts` já deveria ter barrado isso antes da RPC; chegar aqui é defesa em profundidade, não caminho esperado do usuário | genérico |
| `invalid_client_request_id` | `create_site_quote_request`, `create_site_contact_request` | **Não mapeada** — mesma razão acima | genérico |
| `invalid_item_decision_group` | `create_site_quote_request` | **Não mapeada** | genérico |
| `invalid_status_filter` | `get_my_quote_requests`, `list_site_quote_requests` (back-office) | **Não mapeada** — filtro vem de UI própria, não de input livre do usuário | genérico |
| `adjustment_message_required` | `request_my_quote_adjustment` | **Não mapeada** | genérico |
| `too_many_pending_adjustments` (`errcode P0001`) | `request_my_quote_adjustment` | Limite transacional de solicitações pendentes por pedido; a Área do Cliente apresenta o erro do pedido sem criar uma solicitação duplicada | erro no pedido |
| `verified_email_required` (`errcode 42501`) | `claim_my_quote_requests` e RPCs F-30 (`get_my_data_access`, `export_my_data`, `correct_my_data`, `delete_my_data`) | **Não mapeada** — fluxo interno, não acionável pelo usuário diretamente | genérico |
| `identity_erased` (`errcode 42501`) | ~~`claim_my_quote_requests`~~ | **Removido (F-30 fix BUG 0002).** Uma conta recriada após autoexclusão LGPD não é mais bloqueada por completo: pedidos com `created_at > erased_at` (posteriores ao apagamento) podem ser associados; o histórico anterior permanece inacessível porque o e-mail já foi anonimizado (`titular-…@erased.invalid`). A associação usa `created_at` (server-side, imutável), e não `client_submitted_at` (navegador) — um relógio atrasado no navegador não oculta pedidos legitimamente posteriores ao apagamento. Não expõe o hash-túmulo ao cliente | n/a |
| `quote_not_found` | `request_my_quote_adjustment` | **Não mapeada** | genérico |
| `invalid_rate_limit_input` | `site_private.consume_rate_limit` | Interno — nunca deveria propagar a um chamador HTTP | n/a |
| `invalid_lead_preflight_input` | `preflight_site_lead_request` | Interno — entrada é montada pelo backend após validação | n/a |
| `invalid_mod11_input` | `site_private.mod11_check_digit` (via trigger `site_private.assign_quote_protocol` em `quote_requests`) | Interno — a base do protocolo é montada só com dígitos pela própria trigger; nunca deveria propagar a um chamador HTTP | n/a |
| `invalid_notification_channel` | `claim_site_quote_notification` | Só chamada pelo backend (`api/notifications.ts`, envio imediato do lead): a falha vira confirmação `pending` e o lead segue com 201; o cron tenta de novo | 201 no lead (canal `pending`) |
| `invalid_notification_claim_input` | `claim_site_notification_deliveries` | Cron de `api/notifications.ts`: o catch registra o heartbeat com falha e responde 503 | 503 (`notification_delivery_unavailable`) |
| `invalid_notification_backlog_input` | `cancel_site_notification_backlog` (F-11) | Motivo do corte fora de 3..200 caracteres; a UI do back-office envia texto do operador e mostra o erro no painel | 400 no painel; não alcançável por visitante |
| `invalid_notification_finalize_input` | `finalize_site_notification_delivery` | Cron de `api/notifications.ts` (mesmo catch); em `api/commercial-alerts.ts`, o equivalente responde `commercial_alerts_unavailable` | 503 (`notification_delivery_unavailable` / `commercial_alerts_unavailable`) |
| `invalid_notification_acceptance_input` | `record_site_notification_provider_acceptance` | Idem | 503 (`notification_delivery_unavailable`) |
| `invalid_notification_provider_event_input` | `apply_site_notification_provider_event` | `api/notification-events-resend.ts`/`-whatsapp.ts`; o erro vem da RPC, depois da assinatura já validada | 500 (`apply_failed`, para o provedor reentregar; mesmo tratamento nos dois handlers). O 400 é outra coisa: payload malformado detectado antes da RPC (`invalid_json`, `invalid_payload`, `invalid_event_timestamp`) |
| `invalid_retry_attempts`, `invalid_retry_jitter` | `site_private.next_retry_at` | Interno — só chamado por `finalize_site_notification_delivery`, nunca com input de usuário | n/a |
| `invalid_shared_selection_payload`, `invalid_shared_selection_item`, `duplicate_shared_selection_item` | `create_site_shared_selection` | `api/_lib/sharedSelections.ts` | ver arquivo |
| `invalid_shared_selection_branding` | `site_private.normalize_shared_selection_branding` via `create_site_shared_selection` | Defesa em profundidade: `api/_lib/sharedSelections.ts` normaliza e só envia o contrato fechado da marca; chegar aqui é payload forjado | genérico no link (o link continua válido sem marca) |
| `invalid_shared_selection_management_token` | `revoke_site_shared_selection` | `api/shared-selections.ts` | ver arquivo |
| `invalid_selection_reference_set` | `normalize_selection_references` | fronteira interna; wrappers convertem para o erro público do fluxo | não exposto diretamente |
| `invalid_shared_selection_rate_limit` | `consume_shared_selection_action_limit` | `api/_lib/sharedSelections.ts` | erro de configuração; não expor detalhe |
| `invalid_approval_action`, `invalid_approval_name`, `invalid_approval_note` | `record_approval_event` | Defesa em profundidade: `api/_lib/sharedSelections.ts` recusa a ação fora da lista (422) e corta o nome em 60 antes de chamar | genérico |
| `unknown_selection` | `record_approval_event`, `approval_events_for_token` | `api/_lib/sharedSelections.ts`: vira 404 `shared_selection_not_found`, sem dizer se o link existiu | "Este link já foi revogado ou expirou." |
| `invalid_shared_selection_links` | `link_my_shared_selections`, `link_site_shared_selections` | Defesa em profundidade: `src/lib/linkOwnership.ts` só envia o que está guardado e `api/_lib/sharedSelections.ts` valida antes (422). Melhor esforço: a tela não mostra nada | n/a |
| `janela_invalida`, `limite_invalido`, `nome_obrigatorio`, `origem_obrigatoria`, `parametro_invalido`, `tipos_obrigatorios` | Kit de eventos promo-tarefas 0.23.0 (`eventos_*`, `20261226215000_promo_eventos.sql`) | Só operação administrativa com `service_role`: cadastro de destino, reenvio e teste de rota. Nenhuma tela do site chama | n/a |
| `invalid_retention_batch_size`, `invalid_retention_finalize_input` | `get_site_data_retention_candidates`, `finalize_site_data_retention` | Só chamado por `api/retention.ts` (cron), nunca por input de usuário | 503 (`retention_unavailable`, no catch do handler de `api/retention.ts`) |
| `invalid_audit_retention_input` | `purge_site_admin_audit_logs` | Somente operação de retenção administrativa; valida lote e período mínimo antes de remover auditoria antiga | n/a |
| `invalid_pii_read_retention_input` | `purge_site_pii_read_audit_log` | Somente operação de retenção da trilha de leitura de PII; valida janela (30..3650 dias) e tamanho do lote (1..5000) antes de remover auditoria antiga | n/a |
| `invalid_site_storage_retention_input` | `finalize_site_storage_retention` | Somente `api/retention.ts` (`rpc('finalize_site_storage_retention')`); valida bucket, lote, UUID e resultado do expurgo assíncrono de Storage | 503 (`retention_unavailable`; nova tentativa no cron seguinte) |
| `invalid_profile_fields` (`errcode 22023`) | correct_my_data — os dois campos em branco, ou display_name fora de 2–100 / company fora de 2–150 | Área do Cliente valida antes do envio; a RPC rejeita payload forjado (src/lib/customerAccount.ts + CustomerAccountPage) | erro no perfil |
| `invalid_rate_limit_key` | `check_site_rate_limit` | Interno — chave vazia ou nula; chamadores do backend já validam antes de chamar | n/a |
| `invalid_rate_limit_params` | `check_site_rate_limit` | Interno — janela ou limite fora dos limites válidos; chamadores do backend passam constantes validadas | n/a |
| `invalid_magazine_token` | `increment_magazine_open` | `api/shared-selections.ts` ao servir o token da revista; token inválido ou revogado retorna 404 ao visitante | 404 (`magazine_not_found`) |
| `invalid_phone` (`errcode 22023`), `quote_request_not_open` (`errcode P0001`) | `correct_my_quote_phone` (telefone fora da regra de `api/_lib/contracts.ts`: trim, só `+` dígitos espaços `( ) . -`, 10–24 caracteres, 10–15 dígitos); `withdraw_my_quote_contact_consent` e `correct_my_quote_phone` (pedido fora de `new`/`triaged`/`in_progress`/`quoted`). Pedido inexistente ou de outra conta nessas duas e em `withdraw_my_whatsapp_consent` devolve `quote_request_not_found` (`errcode P0002`) (MG6/MG7) | **Cliente pronto, sem tela ainda** — `correctMyQuotePhone`, `withdrawMyQuoteContactConsent` e `withdrawMyWhatsappConsent` em `src/lib/customerAccount.ts` validam o telefone antes do envio e traduzem os três erros; a tela da Área do Cliente espera mockup aprovado | erro no pedido |
| `invalid_erasure_email` | `erase_customer_data` (Etapa 32) | Só `service_role`, executado manualmente via Studio (`docs/RUNBOOK_PEDIDO_TITULAR.md`) — nunca alcançável pela API pública | n/a |
| `vault_access_requires_who_reason_and_target` | `site_private.open_customer_vault` | Só o administrador do banco, pelo Studio (`docs/RUNBOOK_PEDIDO_TITULAR.md`); nunca alcançável por API nem por `service_role` | n/a |
| `invalid_selection_payload`, `invalid_selection_reference`, `duplicate_selection_reference`, `invalid_selection_version` | `save_my_selection` | Área do Cliente valida antes do envio; a RPC rejeita payload forjado | erro no rascunho |
| `selection_version_conflict`, `selection_limit_reached` (`errcode P0001`) | `save_my_selection`, `set_my_selection_archived`, `delete_my_selection` | Conflito visível com ação para recarregar; limite de 30 seleções, com arquivamento e exclusão | erro no rascunho |
| `invalid_batch_size` | `purge_archived_customer_selections` | Somente cron de retenção; nunca aceita entrada direta do visitante | 503 |
| `invalid_kit_composition` | `create_site_quote_request` | `api/_lib/contracts.ts` valida presença conjunta dos quatro campos e a igualdade `quantity = kitQuantity × unitsPerKit`; a RPC repete a defesa | 400 antes da RPC; genérico se a segunda linha disparar |
| `invalid_kit_reference_set` | `site_private.enforce_valid_kit_reference_set` (triggers de `customer_selections` e `shared_selections`) | A aplicação normaliza a composição antes de persistir; o banco também bloqueia kit unitário, metadados divergentes e colisão do mesmo produto/variante | erro no rascunho ou 400 no link compartilhado |
| `invalid_briefing_asset` | `create_my_briefing_asset` | `src/lib/briefingAssets.ts` valida nome, MIME e tamanho antes do RPC; a RPC impõe os mesmos limites e tipos | erro visível no anexo |
| `briefing_asset_limit_reached` (`errcode P0001`) | `create_my_briefing_asset` | `src/lib/briefingAssets.ts` traduz para o limite combinado de 10 arquivos/50 MB por conta | erro visível no anexo |
| `briefing_asset_not_deletable` (`errcode P0001`) | `delete_my_briefing_asset` | Arquivo já vinculado a pedido não pode ser removido pelo fluxo de rascunho; mensagem específica no frontend | erro visível no anexo |
| `invalid_briefing_asset_attachment` | `attach_my_briefing_assets_to_quote` | O frontend só envia UUIDs retornados pela biblioteca privada; a RPC também exige pedido e lista válidos | erro genérico com opção de tentar vincular novamente |
| `briefing_asset_attachment_conflict` (`errcode P0001`) | `attach_my_briefing_assets_to_quote` | Impede anexar arquivo de outro titular, já vinculado ou incompatível com o e-mail verificado | erro genérico com opção de tentar vincular novamente |
| `briefing_asset_not_verified` (`errcode P0001`) | `site_private.require_verified_briefing_asset_attachment` | O endpoint `api/briefing-assets.ts` precisa validar a assinatura binária antes do vínculo; a interface mantém arquivos não verificados indisponíveis | erro visível no anexo |
| `briefing_asset_verification_conflict` (`errcode P0001`) | `confirm_site_briefing_asset_sanitized` (e a descontinuada `confirm_site_briefing_asset_verification`) | Somente `api/briefing-assets.ts`; indica objeto ausente, expirado, já vinculado, metadado divergente após a inspeção ou tamanho maior que o reservado no upload | 503 sem expor detalhe interno |
| `invalid_briefing_asset_verification` | `confirm_site_briefing_asset_sanitized` (e a descontinuada `confirm_site_briefing_asset_verification`) | Somente `api/briefing-assets.ts`; defesa para metadado de Storage malformado, fora da faixa, ou tamanho saneado nulo/menor que 1 | 503 sem expor detalhe interno |
| `invalid_briefing_asset_retention_input` | `finalize_briefing_asset_retention` | **Legada, sem chamador**: `api/retention.ts` usa `finalize_site_storage_retention` (`rpc('finalize_site_storage_retention')`). A função continua no banco (`20260922150000_add_private_briefing_assets.sql:259`) e só seria alcançada por chamada manual | n/a enquanto não houver chamador |
| `invalid_batch_size` | `get_briefing_asset_retention_candidates` | Somente `api/retention.ts` (`rpc('get_briefing_asset_retention_candidates')`); valida o tamanho do lote antes de listar candidatos | 503 (`retention_unavailable`; nova tentativa no cron seguinte) |
| `invalid_occasion_id` | `set_my_occasion_favorite` | `src/lib/customerOccasionFavorites.ts` normaliza e rejeita IDs fora do formato editorial antes da RPC; resposta remota malformada vira indisponibilidade do recurso | erro na seleção de datas; sem gravar |
| `invalid_favorite_state` | `set_my_occasion_favorite` | O contrato exige booleano explícito; `NULL` é rejeitado no banco em vez de ser interpretado como remoção | erro de contrato; sem gravar |
| `occasion_favorite_limit_reached` (`errcode P0001`) | `set_my_occasion_favorite` | Limite transacional de 100 datas por conta; a interface mantém o estado anterior e informa que a sincronização não foi concluída | erro na seleção de datas |
| `invalid_status_transition: <entity>.<de> -> <para> not allowed for <id>` (`format()`, prefixo fixo) | `site_private.enforce_status_transition` (Etapa 8, reaproveitada por `notification_deliveries` na Etapa 9) e `update_site_quote_status` (back-office, `format('invalid_status_transition: %s -> %s')`) | Pela API pública, inalcançável. Pelo back-office, `src/lib/commercialBackofficeContract.ts` (`siteOperatorErrorMessage`) traduz para "Essa mudança de status não é permitida pela máquina de estados." | n/a na API pública; aviso na tela do back-office |
| `invalid_notification_delivery_transition: ...` (`format()`, prefixo fixo) | `site_private.enforce_notification_delivery_lease_and_attempts` (Etapa 9) | Idem — só update administrativo direto | n/a |
| `invariant_violated: ...` (`format()`, prefixo fixo, `errcode 23505`/`23514`) | Blocos `do $$ ... $$` de pré-checagem em migrations (Etapas 15, 24) | Só roda durante `db push`, nunca em runtime de request | n/a |
| `unknown_cron_name`, `invalid_cron_outcome` (`raise exception '<token>'`) | `record_cron_heartbeat` (nome fora de `retention`/`notifications`/`commercial-alerts`, ou `p_ok` nulo) | `api/_lib/cronHeartbeats.ts` (`recordCronHeartbeat`): resposta não-ok vira `cron_heartbeat_write_failed` no log e o cron segue; o tipo `CronName` impede nome fora da lista | n/a (o cron não muda a resposta) |
| `invalid_notification_suppression_input` | `get_site_notification_suppression` (hash fora do formato sha256 hex) e, por delegação, `lookup_site_notification_suppression` | Back-office: `lookupSiteNotificationSuppression` (`src/lib/commercialBackoffice.ts`) calcula o sha256 hex no navegador, então hash inválido só ocorre fora da UI; `siteOperatorErrorMessage` traduz a recusa. A RPC `get_site_notification_suppression` segue concedida só a `site_api`/`service_role` (nenhum chamador no código); o operador usa `lookup_site_notification_suppression`, que checa `assert_site_operator` antes de validar o hash | genérico |
| `invalid_approval_email_hash` | `approval_activity_for_email_hash` (hash fora do formato sha256 hex ou nulo) | Z-218: o back-office calcula o sha256 do e-mail do pedido com `hashSiteEmail` (`src/lib/commercialBackoffice.ts`) antes de chamar, entao hash invalido so ocorre fora da UI; `siteOperatorErrorMessage` traduz a recusa. A checagem de operador vem antes da validacao, entao quem nao e operador recebe 42501 mesmo com hash invalido | generico |
| `invalid_notification_reprocessing_input` | `reprocess_site_notification_deliveries` (lote vazio/acima de 100, ou motivo fora de 3–200 caracteres) | A UI de back-office exige seleção e motivo antes de habilitar o botão; chegar aqui é defesa em profundidade | 400 na tela de back-office |
| `invalid_notification_reconciliation_input` | `reconcile_site_notification_provider_events` (lote fora de 1–500) | Só `api/retention.ts` — o tamanho do lote é constante no código | 503 (`retention_unavailable`) |
| `invalid_notification_report_input` | `get_site_notification_delivery_report` (limite fora de 1–200) | Só o back-office; o limite é fixo na chamada do cliente | genérico |
| `invalid_notification_event_purge_input` | `purge_site_notification_provider_events` (retenção fora de 7–3650 dias ou lote fora de 1–5000) | Só `api/retention.ts`; constantes fixas (`ORPHAN_EVENT_RETENTION_DAYS`, `ORPHAN_EVENT_BATCH_SIZE`) | 503 (`retention_unavailable`) |
| `not_a_site_operator` (`errcode 42501`) | Todas as 5 RPCs de back-office (`list_site_quote_requests`, `get_site_quote_request`, `update_site_quote_status`, `reply_site_quote_adjustment`, `publish_site_quote_proposal`) via `assert_site_operator()`, mais `get_site_notification_delivery_report` e `reprocess_site_notification_deliveries` (F-12) | `src/lib/commercialBackofficeContract.ts` — `isSiteOperatorError` + `siteOperatorErrorMessage` | 403 (renderizado como aviso na tela) |
| `request_id_required`, `status_required`, `adjustment_id_required`, `response_required`, `title_required`, `storage_path_required` | RPCs de back-office (parâmetro obrigatório ausente) | Defesa em profundidade: a UI já envia tudo preenchido; se chegar aqui, o erro é exibido cru | genérico |
| `quote_request_not_found`, `adjustment_not_found` | `get_site_quote_request`, `update_site_quote_status`, `reply_site_quote_adjustment`, `publish_site_quote_proposal` | `src/lib/commercialBackofficeContract.ts` — `siteOperatorErrorMessage` | genérico |
| `quote_request_changed_concurrently` (`errcode 40001`) | `update_site_quote_status` (o `select ... for update` não encontrou mais o status esperado), `publish_site_quote_proposal` | UI recarrega o detalhe e pede para repetir a ação (`siteOperatorErrorMessage`) | genérico |
| `invalid_adjustment_status` | `reply_site_quote_adjustment` (status fora de `triaged`/`resolved`/`closed`) | Defesa em profundidade: o tipo `SiteAdjustmentReplyStatus` já restringe na UI | genérico |
| `response_too_long` | `reply_site_quote_adjustment` (resposta acima de 500 caracteres, `errcode 22023`) | Defesa em profundidade: `BackofficePage.tsx` já limita com `maxLength={500}` e o `check` de `site_quote_adjustment_events` repete o limite. A RPC recusa em vez de cortar, porque `left()` escondia a condição comercial no fim do texto | genérico |
| `proposal_requires_in_progress` | `publish_site_quote_proposal` (só publica a partir de `in_progress`) | `siteOperatorErrorMessage` orienta mover o pedido para `in_progress` antes de publicar | genérico |
| `proposal_file_not_found` (`errcode P0002`) | `publish_site_quote_proposal` (o PDF informado não existe em `storage.objects` no bucket `customer-proposals`) | `siteOperatorErrorMessage` pede para conferir o caminho e enviar o PDF antes de publicar; `isSiteProposalRejected` mostra no formulário | genérico |
| `quoted_requires_proposal_publication` | `update_site_quote_status` (o estágio `quoted` promete uma proposta no portal) | `allowedStatuses` já omite `quoted`; a RPC recusa como segunda linha de defesa | genérico |
| `invalid_storage_path` | `publish_site_quote_proposal` (caminho fora do padrão `nome.pdf` do bucket `customer-proposals`) | `siteOperatorErrorMessage` explica que o caminho precisa ser `pasta/arquivo.pdf` | genérico |
| `contact_request_not_found` (`errcode P0002`) | `update_site_contact_status` (MG9: id que não existe em `contact_requests`) | `src/lib/contactBackofficeContract.ts` — `siteContactErrorMessage`, usado pela aba Contatos (`src/pages/ContactBackofficePage.tsx`) | genérico |
| `contact_request_changed_concurrently` (`errcode 40001`) | `update_site_contact_status` (o update condicionado ao status lido não encontrou mais o contato nesse status) | `src/lib/contactBackofficeContract.ts` — `isSiteContactConflict`, usado pela aba Contatos (`src/pages/ContactBackofficePage.tsx`), que recarrega a fila e pede para repetir a ação | genérico |
| `brand_kit_name_invalid` | `save_my_brand_kit` (Z-243) | `src/lib/brandKits.ts` ? `brandKitNameError` valida o nome aparado de 1 a 80 caracteres antes do RPC; o est?dio (Z-240) nunca manda nome vazio | erro vis?vel no bloco da marca |
| `brand_kit_colors_invalid` | `save_my_brand_kit` via `site_private.brand_kit_colors_are_valid` | O m?dulo cliente envia o rascunho do est?dio; a RPC rejeita chave fora de `paleta`/`principal`/`secundaria`, mais de 5 hex, hex malformado ou payload acima de 2 kB | erro vis?vel no bloco da marca |
| `brand_kit_logo_not_owned` | `save_my_brand_kit` | `src/lib/brandKits.ts` s? envia `p_logo_asset_id` devolvido por `uploadMyBriefingAsset` (anexo `kind = 'logo'` do pr?prio titular verificado) | erro vis?vel no bloco da marca |
| `brand_kit_id_invalid` | `delete_my_brand_kit` | O bot?o "Apagar" usa o `id` vindo de `list_my_brand_kits`; id alheio ou inexistente devolve `false` e a tela avisa que a marca n?o est? mais na conta | aviso na lista |
| `brand_kit_limit_reached` (`errcode P0001`) | `save_my_brand_kit` (limite de 5 marcas por conta, o mesmo anotado em `customer_brand_kits`) | `MAX_BRAND_KITS` no cliente mostra "Guardadas: N de 5" antes de tentar | erro vis?vel no bloco da marca |
| `brand_kit_rate_limited` (`errcode P0001`) | `save_my_brand_kit` (`public.check_site_rate_limit`, chave `brand-kit-save:<uid>`, 30 grava??es por hora) | `rpcError` em `src/lib/brandKits.ts` traduz para "Muitas grava??es seguidas; tente de novo em alguns minutos." | erro vis?vel no bloco da marca |
| `magazine_name_invalid` | `save_my_magazine` (Z-249) | `magazineNameError` em `src/lib/magazines.ts` valida o nome aparado de 1 a 100 caracteres antes do RPC | erro visível no bloco "Minhas revistas" |
| `magazine_model_invalid` | `save_my_magazine` | O `<select>` de modelo só oferece os 4 modelos de `MAGAZINE_MODELS` (`editorial`, `grade`, `conjunto`, `corporativo`) | erro visível no bloco "Minhas revistas" |
| `magazine_items_invalid` | `save_my_magazine` via `site_private.magazine_items_are_valid` | `magazineItemsFrom` copia só as chaves do contrato de seleção (sem preço/estoque) e corta em 50 itens; a RPC rejeita lista vazia, acima de 50, acima de 16 kB ou chave fora do contrato | erro visível no bloco "Minhas revistas" |
| `magazine_branding_invalid` | `save_my_magazine` via `site_private.magazine_branding_is_valid` | A marca vem do primeiro kit de `list_my_brand_kits`; a RPC rejeita chave fora de `marca`/`paleta`/`principal`/`secundaria` e payload acima de 2 kB | erro visível no bloco "Minhas revistas" |
| `magazine_token_invalid` | `save_my_magazine` | O token vem de `createPersistentSharedSelectionFromReferences`, que já valida UUID antes de gravar; acima de 8 itens o módulo manda `null` de propósito porque o link público estoura o limite da seleção | erro visível no bloco "Minhas revistas" |
| `magazine_limit_reached` (`errcode P0001`) | `save_my_magazine` (limite de 20 revistas ativas, `MAX_MAGAZINES` no cliente) | A tela mostra a contagem antes de tentar e `rpcError` traduz para "Arquive ou exclua uma para criar outra." | erro visível no bloco "Minhas revistas" |
| `magazine_rate_limited` (`errcode P0001`) | `save_my_magazine` (`public.check_site_rate_limit`, chave `magazine-save:<uid>`, 30 gravações por hora) | `rpcError` em `src/lib/magazines.ts` traduz para "Aguarde alguns minutos e tente de novo." | erro visível no bloco "Minhas revistas" |
| `magazine_id_invalid` | `duplicate_my_magazine`, `set_my_magazine_archived`, `delete_my_magazine` | O `id` vem de `list_my_magazines`; revista alheia ou inexistente devolve `false`/`null` e a tela avisa que a ação não completou | aviso na lista |
| `kit_name_invalid` | `save_my_kit` (Z-248) | `kitNameError` em `src/lib/customerKits.ts` valida o nome aparado de 1 a 100 caracteres antes do RPC | erro visível no bloco "Meus kits" |
| `kit_items_invalid` | `save_my_kit` via `site_private.kit_items_are_valid` | `kitItemsFrom` copia só as chaves do contrato de seleção (sem preço/estoque) e corta em 50 itens; a RPC rejeita lista vazia, acima de 50, acima de 16 kB, chave fora do contrato, `u` fora de 1..999 ou `kn`/`km` acima de 100/140 caracteres | erro visível no bloco "Meus kits" |
| `kit_identity_invalid` | `save_my_kit` via `site_private.kit_identity_is_valid` | A identidade vem de `identityFrom` (tag, cor em hex, ícone em kebab-case); a RPC rejeita chave fora de `tag`/`cor`/`icone`, tag acima de 40 caracteres, ícone acima de 40 e payload acima de 1 kB | erro visível no bloco "Meus kits" |
| `kit_box_invalid`, `kit_message_invalid` | `save_my_kit` (caixa acima de 80 e recado acima de 500 caracteres) | O montador já limita com `maxLength` e `KIT_BOX_MAX`/`KIT_MESSAGE_MAX`; a RPC recusa em vez de cortar, porque o texto é do cliente | erro visível no bloco "Meus kits" |
| `kit_limit_reached` (`errcode P0001`) | `save_my_kit`, `duplicate_my_kit` (limite de 20 kits ativos, `MAX_KITS` no cliente) | A tela mostra a contagem antes de tentar e `rpcError` traduz para "Arquive ou exclua um kit para guardar outro." | erro visível no bloco "Meus kits" |
| `kit_rate_limited` (`errcode P0001`) | `save_my_kit` (`public.check_site_rate_limit`, chave `kit-save:<uid>`, 30 gravações por hora) | `rpcError` em `src/lib/customerKits.ts` traduz para "Aguarde alguns minutos e tente de novo." | erro visível no bloco "Meus kits" |
| `kit_id_invalid` | `duplicate_my_kit`, `set_my_kit_archived`, `delete_my_kit` | O `id` vem de `list_my_kits`; kit alheio ou inexistente devolve `false`/`null` (id nulo levanta 22023) e a tela avisa que a ação não completou | aviso na lista |
| `mockup_sku_invalid` | `save_my_mockup` (Z-247) | O SKU vem da ficha aberta em `ProductPage.tsx`; a RPC rejeita vazio ou acima de 80 caracteres | erro visível na galeria de mockups |
| `mockup_area_invalid` | `save_my_mockup` via `site_private.mockup_area_is_valid` | A área é o `LogoArea` de `src/lib/mockup/compose.ts`; a RPC rejeita chave fora de `x`/`y`/`w`/`h`/`rotacao`/`superficie`, valor fora de 0..100, largura/altura zero, rotação fora de ±360 e superficie desconhecida. O `<canvas>` composto já respeita o mesmo recorte | erro visível na galeria de mockups |
| `mockup_image_not_owned` | `save_my_mockup` | A imagem precisa ser anexo verificado do próprio titular (`uploadMyBriefingAsset`); anexo de outra conta ou já expirado é recusado | erro visível na galeria de mockups |
| `mockup_logo_not_owned` | `save_my_mockup` | O logo, quando informado, precisa ser anexo `kind = 'logo'` do próprio titular — o mesmo exigido por `save_my_brand_kit` | erro visível na galeria de mockups |
| `mockup_limit_reached` (`errcode P0001`) | `save_my_mockup` (limite de 50 mockups por conta, o mesmo anotado em `customer_mockups`) | `MOCKUP_LIMIT` em `src/lib/customerMockups.ts` mostra "Guardados: N de 50" antes de tentar | erro visível na galeria de mockups |
| `mockup_rate_limited` (`errcode P0001`) | `save_my_mockup` (`public.check_site_rate_limit`, chave `mockup-save:<uid>`, 60 gravações por hora) | `rpcError` em `src/lib/customerMockups.ts` traduz para "Aguarde alguns minutos e tente de novo." | erro visível na galeria de mockups |
| `mockup_id_invalid` | `save_my_mockup` (id que não é da conta), `delete_my_mockup` (id nulo) | O `id` vem de `list_my_mockups`; `delete_my_mockup` devolve `false` para id alheio e a tela avisa que a ação não completou | aviso na lista |
| `moment_title_invalid` (`errcode 22023`) | `save_my_moment` (`site_private.moment_title_is_valid`: 1..100 caracteres, sem caractere de controle) | `validateMomentDraft` em `src/lib/relationshipMoments.ts` roda com a mesma regra antes de enviar | erro no formulário de momento |
| `moment_date_invalid` (`errcode 22023`) | `save_my_moment` (data de um ano atrás a dez anos à frente, fuso de São Paulo) | `validateMomentDraft` avisa antes; o `input type="date"` já limita o formato | erro no formulário de momento |
| `moment_origin_invalid` (`errcode 22023`) | `save_my_moment` (origem acima de 80 caracteres) | A origem vem da lista `momentOrigins`, então o erro só aparece em chamada manual | erro no formulário de momento |
| `moment_reminder_invalid` (`errcode 22023`) | `save_my_moment` (lembrete no passado) | `validateMomentDraft` recusa antes de enviar (D7: lembrete é opcional e nulo por padrão) | erro no formulário de momento |
| `moment_limit_reached` (`errcode P0001`) | `save_my_moment` (limite de 50 momentos por conta, o mesmo anotado em `customer_moments`) | `MOMENT_LIMIT` em `src/lib/relationshipMoments.ts` mostra "N de 50" na lista antes de tentar | erro visível no bloco "Meus momentos" |
| `moment_rate_limited` (`errcode P0001`) | `save_my_moment` (`public.check_site_rate_limit`, chave `moment-save:<uid>`, 30 gravações por hora) | `rpcError` traduz para "Aguarde alguns minutos e tente de novo." | erro visível no bloco "Meus momentos" |
| `moment_id_invalid` (`errcode 22023`) | `delete_my_moment` (id nulo) | `delete_my_moment` devolve `false` para momento de outra conta e a tela avisa | aviso na lista |
| `invalid_quote_outcome` (`errcode 22023`) | `close_site_quote_with_outcome` (E262) recusa desfecho fora de ganho/perdido | a funcao e chamada pelo backoffice comercial (`src/lib/commercialBackoffice.ts`); valor invalido so chega por chamada manual | erro devolvido ao chamador |
| `loss_reason_required` (`errcode 22023`) | `close_site_quote_with_outcome` (E262) recusa perdido sem motivo | o motivo precisa estar entre os sete aprovados na propria funcao; vazio e recusado antes de gravar | erro devolvido ao chamador |
| `won_has_no_loss_reason` (`errcode 22023`) | `close_site_quote_with_outcome` (E262) recusa ganho com motivo de perda | ganho grava a data de fechamento e nenhum motivo; os dois campos nao se misturam | erro devolvido ao chamador |
| `loss_reason_not_approved` (`errcode 22023`) | `site_private.assert_quote_loss_reason`, o gatilho de `quote_request_events` (E262 e E490), recusa um motivo de perda que nao esta marcado como aprovado na tabela `site_private.quote_loss_reasons` | o vendedor so pode escolher entre os motivos aprovados; um motivo desativado pela retaguarda deixa de ser aceito e a recusa chega ao chamador | erro devolvido ao chamador |

**Leitura honesta desta tabela**: a maioria das mensagens `invalid_*` de `create_site_*`
não tem tratamento HTTP específico porque **não deveriam ser alcançáveis** — a validação
de `api/_lib/contracts.ts` roda antes e é mais estrita. Elas existem como a segunda
linha de defesa (a RPC nunca confia cegamente no chamador), não como contrato de erro
para o frontend. Só `rate_limit_exceeded`, `client_request_id_conflict` e as de
`shared_selections`/`webhook` têm tratamento dedicado porque são cenários que a
validação de entrada não consegue prevenir (dependem de estado do banco, não só do
payload).

## Decisão registrada — retaguarda pg_cron, adiada (Etapa 34)

Avaliado e adiado, não implementado como meia-medida. `pg_cron` + `pg_net` estão
disponíveis no projeto (confirmado em `pg_available_extensions`) mas não instalados.
Implementar isto direito exige, além de agendar os dois jobs:

1. **Lock advisory compartilhado** com o caminho da Vercel, para as duas origens nunca
   rodarem ao mesmo tempo — sem isso, a "retaguarda" pode duplicar entregas em vez de
   só cobrir uma falha real.
2. **Réplica da lógica de negócio em SQL** (o job do `pg_cron` chamaria as mesmas RPCs,
   mas via `pg_net` teria que reautenticar como `site_api`/`service_role` de dentro do
   banco — gerenciar essa credencial dentro de uma configuração de `cron.job` é uma
   superfície nova de exposição de segredo, não trivial).
3. **`site_notification_queue_health` ganhar `lastRunAt` por origem**, para o alerta
   (Etapa 42) saber diferenciar "cron da Vercel silencioso, retaguarda cobrindo" de
   "as duas origens paradas".

Dado o estágio atual do site (volume baixo, Vercel Cron é a origem primária e
confiável), o retorno de implementar isso agora não compensa o risco de uma
implementação apressada de lock/reautenticação — exatamente o tipo de atalho que este
plano evita em outras etapas (ex.: Etapa 27). Fica como item de backlog explícito, não
como um `cron.schedule` silenciosamente incompleto.

## Atendimento a pedido de apagamento do titular (Etapa 32)

Não há painel administrativo neste projeto. O titular logado já se atende sozinho pela
Área do Cliente: `public.delete_my_data()` apaga a conta e os dados, e
`src/lib/customerAccount.ts` (`deleteMyData`) é o botão que a tela chama, com confirmação
pelo e-mail da conta (E-083). A chamada abaixo continua sendo o caminho para o pedido que
chega por canal externo (e-mail, WhatsApp), quando não há sessão do titular:

```sql
select public.erase_customer_data('email-do-titular@exemplo.com');
```

Rodar autenticado como `service_role` (Studio > SQL Editor já roda dessa forma). A
função devolve `storagePathsToRemove` — os PDFs de proposta associados foram apagados do
banco e os objetos correspondentes ficam enfileirados em `site_private.storage_deletion_queue`;
o job de retenção (`api/retention.ts`, via `get_briefing_asset_retention_candidates` e
`finalize_site_storage_retention`) remove os objetos do bucket e limpa a fila. A lista
devolvida serve como evidência imediata e para conferência no caso de o job estar parado.
Guarde a saída da função como evidência de que o pedido foi atendido (data, e-mail,
contagens) — ela não fica registrada em nenhum lugar além do que você salvar.

Desde a Z-239 (`20261212000000_add_brand_studio_tables.sql`) a função também apaga as
tabelas do estúdio de marca (`customer_brand_kits`, `customer_kits`, `customer_magazines`,
`customer_mockups`, `customer_moments`) e as chaves de rate limit do titular, devolvendo a
contagem em `studioRowsDeleted`. A limpeza da fila continua no núcleo
`cancel_ineligible_notification_backlog`, chamado por pedido dentro de `erase_customer_data`:
não foi criada uma função em lote porque ela ignoraria os guardas de envio incerto
(`last_error_code`/`whatsapp_dispatch_started` e `notification_delivery_is_eligible`) que o
núcleo preserva, e porque sobrecarregar o nome é proibido pelo teste
`function_catalog_hygiene`.

A mesma migration reemite `export_my_data()` para incluir `brandStudio` (chaves `brandKits`,
`kits`, `magazines`, `mockups`, `moments`), de modo que o botão "Baixar meus dados" entregue
o que o titular guardou no estúdio. Antes disso a exportação devolvia tudo menos essas
tabelas — exportação incompleta para quem usou o estúdio.

Também na Z-253 a função passou a **enfileirar em `storage_deletion_queue`** as imagens do
estúdio (`customer_brand_kits.logo_asset_id`, `customer_mockups.logo_asset_id|image_asset_id`).
Antes as linhas de `customer_briefing_assets` caíam por `on delete cascade` em `auth.users`,
mas os objetos continuavam no bucket `customer-briefing-assets` para sempre. Os caminhos
saem também em `storagePathsToRemove`, então a operação de limpeza do Storage cobre o estúdio.

A retirada de consentimento (MG6/I21) tem RPC própria:
`public.revoke_my_brand_kit_consent()` — `security definer`, `search_path=''`, identidade por
`site_private.current_titular_verified_email()`. Registra `revoke_consent` em
`subject_right_requests`, enfileira os assets, apaga `customer_mockups` e
`customer_brand_kits` do titular e devolve
`{brandKitsDeleted, mockupsDeleted, storagePathsQueued}`. É granteada apenas a
`authenticated` e `service_role` (revoke de `public` e `anon`); repetir a chamada é seguro
(contagens zeradas), o que a tela da Área do Cliente pode usar como confirmação. Os demais
dados (kits, revistas, datas) continuam até o titular pedir o apagamento da conta.

## Decisão registrada — PII em repouso, adiada (Etapa 27)

O plano original previa "hash para busca + mascaramento nas funções `get_my_*`" como
subconjunto seguro da etapa, deixando criptografia completa (pgsodium) como spike à
parte. Ao detalhar a implementação, essa divisão não sobrevive ao exame:

1. **Mascarar nas funções `get_my_*` não faz sentido** — essas funções retornam os
   dados do próprio titular autenticado (`auth.uid()`); mascarar o e-mail/telefone de
   alguém para ele mesmo não reduz exposição nenhuma, só piora a experiência.
2. **Hash para busca não substitui o valor em claro** — `site_api` (Etapa 25) e o
   worker de notificações (`api/notifications.ts`) **precisam** do e-mail/telefone reais
   para enviar a confirmação; um hash ao lado não impede que a coluna original continue
   em texto puro, então não reduz a exposição num backup/dump.
3. A mitigação real seria criptografia de coluna (pgsodium) com gerenciamento de chave
   — exatamente o que o plano original já qualificava como "spike separado, com revisão
   de design dedicada", não algo para decidir no meio de um lote de 50 etapas.

**Decisão: etapa 27 fica formalmente adiada**, não implementada como meia-medida. Se
isto voltar à pauta, o ponto de partida é pgsodium com chave no Vault do Supabase,
avaliando separadamente: rotação de chave, custo de decriptar em toda leitura do
backend, e se o valor supera o de simplesmente reduzir ainda mais quem tem acesso de
leitura a essas colunas (já bem mais restrito depois da Etapa 25).

## Decisão registrada — exposição do token de seleção compartilhada (Etapa 28)

`site_private.shared_selections.token uuid primary key` é o próprio token de acesso
público ao link (não um identificador interno) — quem lê a tabela (backup, Studio, ou
`site_api`, que precisa de `select` nela para `get_site_shared_selection`) vê todos os
links ativos, ao contrário de `management_token_hash`, que já é armazenado como hash.

**Decisão: aceitar o risco, não implementar `token_hash` como chave.** Razões:

1. O token tem 122 bits de aleatoriedade (UUID v4), expira em até 31 dias
   (`check (expires_at <= created_at + interval '31 days')`) e não carrega PII — o pior
   cenário de exposição é alguém enumerar links de seleção de produtos ainda válidos,
   não dados pessoais.
2. O acesso a essa tabela já está bem mais restrito depois da Etapa 25: só `site_api`
   (via JWT que não chega ao navegador) e `service_role` a alcançam — não é mais
   `service_role` sozinho com acesso a tudo.
3. Migrar para `token_hash` exigiria period de compatibilidade dupla (tokens já emitidos
   continuam existindo por até 31 dias) e mudar `create_site_shared_selection`,
   `get_site_shared_selection` e `revoke_site_shared_selection` simultaneamente — custo
   de implementação e de revisão desproporcional ao ganho, dado o ponto 1.

Reavaliar se algum dia o conteúdo de uma seleção compartilhada passar a incluir dado
pessoal (hoje só tem `id`/`q`/`v` de produto — ver `create_site_shared_selection` em
`docs/DATABASE_FUNCTION_CONTRACTS.md`), ou se o prazo de expiração for estendido.

## Decisão registrada — normalização de telefone, adiada (Etapa 24)

O plano original previa normalização canônica de e-mail **e** telefone (E.164) direto no
banco. Ao implementar (`20260916150000_add_email_normalization.sql`), o escopo foi
revisado: e-mail é seguro de normalizar em SQL puro (`trim` + `lower`, sem ambiguidade);
telefone para E.164 de verdade exige inferir código de país, tratar números já
formatados de jeitos diferentes, e uma biblioteca de parsing decente
(`libphonenumber` ou equivalente) — que não existe hoje nem no TypeScript
(`api/_lib/contracts.ts` guarda o telefone como veio, só valida formato). Implementar
uma versão simplificada em PL/pgSQL sem essa garantia seria pior que não normalizar:
criaria uma falsa sensação de dado limpo, e uma constraint baseada nela poderia
rejeitar números legítimos.

**Decisão: etapa 24 fica formalmente adiada quanto a telefone** (e-mail foi
implementado por completo — `site_private.normalize_email`, constraint aplicada,
`create_site_*` normalizam antes de gravar). Encontrada como gap de documentação numa
auditoria em 16/09/2026: a decisão já estava correta e registrada no cabeçalho da
migration, mas o texto do plano nunca foi atualizado para refletir o descope, dando a
impressão de etapa 100% completa. Se isto voltar à pauta, o ponto de partida é escolher
uma biblioteca de parsing (TypeScript, chamada antes da escrita — não PL/pgSQL) e
decidir a suposição de país padrão para números sem DDI.

## Decisão registrada — rate limit de borda, adiada (Etapa 30)

O plano original previa duas camadas: uma regra de borda (Vercel Firewall/rate limit
por IP/rota) como primeira linha, e a camada de banco (`rate_limit_buckets`) como
segunda. Só a camada de banco foi implementada
(`20260916180000_tune_high_churn_tables.sql`: `unlogged`, autovacuum agressivo; a purga
por retenção já existia). A regra de borda nunca foi configurada nem documentada.

**Decisão: etapa 30 fica formalmente adiada quanto à camada de borda.** Motivo
encontrado numa auditoria em 16/09/2026 (não documentado antes): configurar Vercel
Firewall é uma mudança de infraestrutura de produção (afeta todo o tráfego do domínio,
não só este banco) que não deveria ser feita por uma sessão focada em banco de dados
sem revisão de alguém com visão do tráfego real do site — limiares errados bloqueiam
usuários legítimos, não é um `--dry-run` reversível como as migrations. A camada de
banco sozinha já absorve o custo de um ataque melhor que nada (a tabela é `unlogged`,
efêmera, com autovacuum agressivo), mas não impede que ele chegue ao banco. Também não
implementado: teste de carga (`autocannon` ou equivalente) validando latência estável
sob a camada de banco isolada — o soak test da Etapa 38 mede a fila de notificações,
não o rate limit especificamente. Se isto voltar à pauta, o ponto de partida é a
configuração de Firewall da Vercel com limiares baseados em tráfego real observado, não
um chute.

## Contrato — logo no link público exige consentimento (Z-194)

O link de seleção compartilhada agora pode mostrar o logo do titular, mas só com
consentimento explícito dele. A regra vive em três camadas, todas fechadas por padrão:

1. `site_private.shared_selections.logo_consent_at` (timestamptz, nulo) guarda o momento
   do consentimento. `create_site_shared_selection` só a preenche quando recebe
   `p_logo_consent = true` **e** o `p_branding` traz um `logo` uuid válido — sem logo a
   autorização não é registrada.
2. `public.get_site_shared_selection_logo(p_token uuid, p_rate_limit_key text)` devolve
   `logo_bucket`/`logo_path` apenas se: seleção vive e não expirou, `logo_consent_at`
   não é nulo, o asset é `kind = 'logo'`, o `customer_briefing_assets` está dentro da
   retenção e o kit de marca dono do logo ainda tem `consent_at`. Revogar o kit ou a
   seleção (`revoke_site_shared_selection`, já existente) faz o logo sumir junto.
3. `api/_lib/sharedSelections.ts` assina a URL por 600 s no bucket privado
   `customer-briefing-assets` com a credencial de serviço — `site_api` não assina. Se a
   credencial faltar ou o storage falhar, o link continua válido e sai **sem** logo
   (`shared_selection_logo_credential_missing`, logado no servidor): o consentimento
   nunca vira erro visível para quem abriu o link.

O texto do consentimento (checkbox desmarcado, declaração "tenho direito de usar esta
marca", onde o logo aparece e como apagar) está em
`src/components/magazine/LogoConsentField.tsx`; a revista pública mantém o link
"denunciar uso indevido" que abre e-mail com o token (`src/lib/contactEmail.ts`).

## Convenção de versionamento de RPC

1. **Assinatura igual, comportamento diferente**: `create or replace function`. É o caso
   comum (a maioria das migrations deste plano).
2. **Assinatura diferente** (parâmetro novo, removido, ou tipo mudado):
   `create or replace function` com uma assinatura diferente cria uma **segunda**
   função em vez de substituir a original — a antiga fica órfã no catálogo, ainda
   executável se algum grant sobrevivesse. Sempre precedido de
   `drop function if exists nome_antigo(tipos_antigos);` na mesma migration
   (exemplo real: `20260914120000_fix_notification_outbox_contract.sql`, ao inserir
   `p_lease_token` em `finalize_site_notification_delivery`).
3. **Mudança de semântica incompatível sem mudar assinatura** (raro — evitar): preferir
   criar `nome_v2` e manter a original por um ciclo de deploy, documentando a
   descontinuação, em vez de trocar o comportamento por baixo do mesmo nome/assinatura.
4. Toda função pública (schema `public`) exposta a `anon`/`authenticated`/`service_role`
   termina a migration com `revoke all ... from public, anon, authenticated` seguido do
   `grant execute` explícito só para quem precisa — nunca depender do grant implícito de
   `create function`.
5. Teste automatizado (`site-supabase/supabase/tests/database/function_catalog_hygiene.test.sql`,
   já presente): `select proname, count(*) from pg_proc where pronamespace='public'::regnamespace group by proname having count(*) > 1` deve retornar zero linhas — nenhuma função
   pública pode ter duas assinaturas simultâneas (indicaria um `drop` esquecido).

| `invalid_invite_email` (`errcode 22023`) | `admin_invite_customer` (recusa e-mail vazio ou fora do formato) | `src/lib/customerInvitesContract.ts` (`inviteErrorMessage`) — "Informe um e-mail válido" | erro devolvido ao administrador |
| `invalid_invite_reason` (`errcode 22023`) | `admin_invite_customer` (recusa observação acima de 200 caracteres) | `src/lib/customerInvitesContract.ts` (`inviteErrorMessage`) — limite de 200 caracteres | erro devolvido ao administrador |
| `invite_email_already_has_account` (`errcode 23505`) | `admin_invite_customer` (recusa convite para e-mail que já tem conta) | `src/lib/customerInvitesContract.ts` (`inviteErrorMessage`) — "Esse e-mail já tem conta" | erro devolvido ao administrador |
| `invalid_invite_state` (`errcode 22023`) | `admin_list_customer_invites`, `admin_mark_customer_invite` (estado fora de sent/cancelled/accepted) | `src/lib/customerInvitesContract.ts` (`inviteErrorMessage`) — estado inexistente | erro devolvido ao administrador |
| `invite_not_found` (`errcode P0002`) | `admin_mark_customer_invite` (pedido inexistente) | `src/lib/customerInvitesContract.ts` (`inviteErrorMessage`) — "recarregue a lista" | erro devolvido ao administrador |
