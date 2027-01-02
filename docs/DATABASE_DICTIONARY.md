# Dicionário de dados — site_private (Etapa 35)

Gerado por `npm run db:site:dictionary` a partir de `pg_description` no banco local, na versão do schema da migration mais recente (2027-01-01). Não editar à mão — a fonte de verdade é o comentário na migration (`comment on table`/`comment on column`); rode o script de novo depois de qualquer mudança de schema.

## Tabelas

### `site_private.admin_audit_log`

Etapa 36: audita escritas em tabelas de negócio feitas por qualquer role além de site_api/service_role — ou seja, fora do caminho normal da API (Studio, SQL manual). Não registra o conteúdo da linha, só que uma escrita aconteceu, quem e quando.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `bigint` | — |
| `table_name` | `text` | — |
| `operation` | `text` | — |
| `row_id` | `text` | — |
| `performed_by` | `text` | — |
| `application_name` | `text` | — |
| `occurred_at` | `timestamp with time zone` | — |

### `site_private.admin_ddl_log`

Etapa 36: DDL (create/alter/drop) fora do fluxo de migrations do CLI. Toda migration legítima também aparece aqui — não é um sinal de problema por si só, é o registro bruto para cruzar com o histórico de migrations quando precisar auditar.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `bigint` | — |
| `command_tag` | `text` | — |
| `object_type` | `text` | — |
| `schema_name` | `text` | — |
| `performed_by` | `text` | — |
| `occurred_at` | `timestamp with time zone` | — |

### `site_private.approval_events`

Z-216: reacoes de quem abriu o link de aprovacao (aprovo, quero-mudar, aprovo-com-ressalva). Sem dado pessoal obrigatorio. O token nao tem chave estrangeira de proposito: a resposta fica mesmo depois que o link vence.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `token` | `uuid` | — |
| `acao` | `text` | — |
| `nome_opcional` | `text` | — |
| `item_ref` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `recado` | `text` | Z-210: o que a pessoa escreveu ao pedir ajuste. Opcional, sem nome e sem conta; aparece no link e na lista do back-office. |

### `site_private.client_errors`

Erros do cliente sem dado pessoal (só classe, rota redigida, motivo técnico e código do incidente). Alimenta o aviso de falha do E140.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `bigint` | — |
| `occurrence` | `uuid` | — |
| `occurred_at` | `timestamp with time zone` | — |
| `incident_id` | `text` | — |
| `error_class` | `text` | — |
| `route` | `text` | — |
| `error_reason` | `text` | — |
| `user_agent_kind` | `text` | — |
| `app_commit` | `text` | — |
| `created_at` | `timestamp with time zone` | — |

### `site_private.commercial_audit_log`

Trilha append-only das escritas feitas pelo back-office (F-03): quem mudou o quê e quando. Não é permanente: a FK (on delete cascade, em quote_request_id e em contact_request_id) apaga a linha junto com o pedido a que pertence, ao vencer a retenção dele. Sem policy para anon/authenticated; leitura só por service_role.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `bigint` | — |
| `actor_user_id` | `uuid` | — |
| `actor_label` | `text` | — |
| `action` | `text` | — |
| `quote_request_id` | `uuid` | — |
| `detail` | `jsonb` | — |
| `created_at` | `timestamp with time zone` | — |
| `contact_request_id` | `uuid` | MG9: pedido de contato alvo da ação. Exatamente um entre quote_request_id e contact_request_id fica preenchido (commercial_audit_log_single_target_check). |

### `site_private.commercial_operators`

Allowlist do back-office comercial (F-03). Só service_role escreve; as RPCs de escrita comercial recusam chamador fora daqui, mesmo com JWT válido.

| Coluna | Tipo | Comentário |
|---|---|---|
| `user_id` | `uuid` | — |
| `display_name` | `text` | — |
| `is_active` | `boolean` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.consent_receipts`

Recibo do aceite do aviso de privacidade no envio do pedido. Sem prazo próprio: a FK (on delete cascade) apaga o recibo junto com o pedido de orçamento ou de contato a que pertence.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `request_kind` | `text` | — |
| `quote_request_id` | `uuid` | — |
| `contact_request_id` | `uuid` | — |
| `purpose` | `text` | — |
| `accepted` | `boolean` | — |
| `notice_version` | `text` | — |
| `client_accepted_at` | `timestamp with time zone` | — |
| `server_recorded_at` | `timestamp with time zone` | — |

### `site_private.contact_requests`

Pedido de contato rápido (LGPD art. 7º V/IX). Guardado por 24 meses a partir do envio (coluna retention_until), no mesmo prazo e pelo mesmo cron do pedido de orçamento.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `client_request_id` | `text` | — |
| `request_hash` | `text` | — |
| `source` | `text` | — |
| `status` | `text` | — |
| `contact_name` | `text` | — |
| `email` | `text` | — |
| `phone` | `text` | — |
| `page_url` | `text` | — |
| `client_submitted_at` | `timestamp with time zone` | — |
| `request_metadata` | `jsonb` | — |
| `retention_until` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |
| `message` | `text` | Contexto opcional da conversa, limitado a 800 caracteres e retido no banco isolado do site. |
| `preferred_channel` | `text` | Preferência opcional de retorno; não representa consentimento para disparo automático. |

### `site_private.cron_heartbeats`

Heartbeat dos crons do site (F-87). Uma linha por cron agendado em vercel.json; escrita so pela RPC record_cron_heartbeat.

| Coluna | Tipo | Comentário |
|---|---|---|
| `name` | `text` | — |
| `installed_at` | `timestamp with time zone` | — |
| `last_ok_at` | `timestamp with time zone` | — |
| `last_failed_at` | `timestamp with time zone` | — |
| `last_failure_detail` | `text` | — |
| `consecutive_failures` | `integer` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_brand_kits`

Identidade visual da empresa do titular: logotipo e cores. Limite 5/conta. Finalidade: personalizacao de revistas, mockups e kits. Retencao: ate apagamento. Base legal: consentimento (consent_at). Apagamento: erase_customer_data + cascade.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `owner_id` | `uuid` | — |
| `nome` | `text` | — |
| `cores` | `jsonb` | — |
| `logo_asset_id` | `uuid` | — |
| `consent_at` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_briefing_assets`

Logos e referências privadas em PNG, JPEG ou WebP. PDFs ficam bloqueados até existir análise estrutural/CDR isolada e antimalware.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `customer_user_id` | `uuid` | — |
| `quote_request_id` | `uuid` | — |
| `kind` | `text` | — |
| `original_name` | `text` | — |
| `storage_bucket` | `text` | — |
| `storage_path` | `text` | — |
| `mime_type` | `text` | — |
| `size_bytes` | `integer` | — |
| `created_at` | `timestamp with time zone` | — |
| `expires_at` | `timestamp with time zone` | — |
| `verified_at` | `timestamp with time zone` | Preenchido somente pela API do site após ler o blob privado e validar sua assinatura binária. |

### `site_private.customer_data_vault`

Cofre: copia integral de cada linha mudada por pedido de apagamento (com protocolo) ou excluida pela pessoa na conta (sem protocolo). Sem acesso por API, painel ou service_role; so o administrador do banco.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `bigint` | — |
| `protocol` | `text` | Protocolo do pedido de apagamento; nulo quando foi exclusao comum na conta. |
| `source_table` | `text` | — |
| `operation` | `text` | — |
| `row_data` | `jsonb` | — |
| `actor_user_id` | `uuid` | — |
| `stored_at` | `timestamp with time zone` | — |

### `site_private.customer_invites`

Pedidos de acesso criados pelo administrador enquanto o cadastro livre esta fechado.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `email` | `text` | — |
| `invited_by` | `uuid` | — |
| `state` | `text` | — |
| `reason` | `text` | — |
| `last_error` | `text` | — |
| `sent_at` | `timestamp with time zone` | — |
| `accepted_at` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_kits`

Kit de brindes montado pelo titular. Limite 20/conta. Retencao: ate apagamento. Apagamento: cascade.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `owner_id` | `uuid` | — |
| `nome` | `text` | — |
| `identity` | `jsonb` | — |
| `items` | `jsonb` | — |
| `box` | `text` | — |
| `mensagem` | `text` | — |
| `archived` | `boolean` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_magazines`

Revista digital gerada pelo titular. Limite 20/conta. open_count incrementado via RPC increment_magazine_open. Retencao: ate apagamento. Apagamento: cascade.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `owner_id` | `uuid` | — |
| `nome` | `text` | — |
| `modelo` | `text` | — |
| `selection_token` | `text` | — |
| `branding` | `jsonb` | — |
| `items_snapshot` | `jsonb` | — |
| `open_count` | `integer` | — |
| `archived` | `boolean` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |
| `last_open_at` | `timestamp with time zone` | Instante da abertura mais recente do link da revista; nulo enquanto ninguem abriu. |
| `open_days` | `jsonb` | Aberturas do link por dia (YYYY-MM-DD, America/Sao_Paulo), para medir uso recente; escrito so por increment_magazine_open. |

### `site_private.customer_mockups`

Mockup "ver com minha marca" salvo. Limite 50/conta. Produto fora de linha: imagem mantida, SKU indisponivel na tela. Retencao: ate apagamento. Apagamento: cascade.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `owner_id` | `uuid` | — |
| `sku` | `text` | — |
| `area` | `jsonb` | — |
| `logo_asset_id` | `uuid` | — |
| `image_asset_id` | `uuid` | — |
| `created_at` | `timestamp with time zone` | — |

### `site_private.customer_moments`

Datas da empresa salvas pelo titular. Limite 50/conta. Lembrete (remind_at) so com consentimento (D7). Retencao: ate apagamento.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `owner_id` | `uuid` | — |
| `titulo` | `text` | — |
| `data` | `date` | — |
| `remind_at` | `timestamp with time zone` | — |
| `origem` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_occasion_favorites`

IDs de datas comemorativas escolhidas pelo titular. A lista editorial fica no frontend; a conta guarda somente o ID e o vínculo é apagado com auth.users.

| Coluna | Tipo | Comentário |
|---|---|---|
| `customer_user_id` | `uuid` | — |
| `occasion_id` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_profiles`

Perfil do titular na Área do Cliente (nome e empresa). Sem purga automática por inatividade hoje; sai quando a conta é excluída (FK on delete cascade de auth.users) ou quando o titular pede o apagamento dos seus dados (public.erase_customer_data).

| Coluna | Tipo | Comentário |
|---|---|---|
| `user_id` | `uuid` | — |
| `verified_email` | `text` | — |
| `display_name` | `text` | — |
| `company` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.customer_selections`

Rascunhos privados do titular, sem preço nem estoque. A FK apaga ao excluir a conta; pedido de apagamento do titular remove via trigger do perfil; arquivados são purgados após 90 dias.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `customer_user_id` | `uuid` | — |
| `title` | `text` | — |
| `product_references` | `jsonb` | IDs públicos, quantidade, variante, decisão e, quando aplicável, grupo/nome/quantidade/unidades por kit. Sem preço nem estoque. |
| `campaign` | `jsonb` | — |
| `version` | `integer` | — |
| `archived_at` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.erased_customer_identities`

Túmulos SHA-256 irreversíveis de identidades apagadas por solicitação LGPD; impedem a reapropriação posterior do histórico sem preservar o e-mail.

| Coluna | Tipo | Comentário |
|---|---|---|
| `email_sha256` | `text` | SHA-256 hexadecimal do e-mail normalizado; nunca armazena o endereço original. |
| `erased_at` | `timestamp with time zone` | — |
| `auth_users_deleted` | `integer` | Maior quantidade de contas Auth removidas nas execuções idempotentes deste apagamento. |
| `protocols` | `text[]` | Todos os protocolos de bloqueio desta identidade, do primeiro ao ultimo; cada um aponta para customer_data_vault. |

### `site_private.notification_deliveries`

Auditoria de entregas futuras. WhatsApp exige consentimento específico antes da criação do registro. Etapa 40: fillfactor 80 deixa espaço para HOT updates nos vários updates por linha (claim, aceite, finalização, webhook); autovacuum mais agressivo que o padrão (20%) evita acúmulo de tuplas mortas.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `request_kind` | `text` | — |
| `request_id` | `uuid` | — |
| `channel` | `text` | — |
| `audience` | `text` | — |
| `provider` | `text` | — |
| `provider_message_id` | `text` | — |
| `status` | `text` | — |
| `attempts` | `smallint` | — |
| `last_error_code` | `text` | — |
| `last_error_at` | `timestamp with time zone` | — |
| `sent_at` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |
| `next_attempt_at` | `timestamp with time zone` | — |
| `lease_token` | `uuid` | Identifica a reivindicação corrente; finalize_site_notification_delivery só aceita o token da reivindicação ativa (R04). |
| `delivery_state` | `text` | Resultado terminal pós-aceite (Etapa 30): delivered ou bounced. Mutuamente exclusivos; só grava se ainda null (primeiro evento vence, sem depender de clock do provedor). |
| `delivery_state_at` | `timestamp with time zone` | — |
| `bounce_reason` | `text` | Categoria curta fornecida pelo provedor (ex. Resend bounce.type, Meta errors[].title) — não é texto livre do usuário. |
| `complained_at` | `timestamp with time zone` | Reclamação de spam (Etapa 30), independente de delivery_state: uma mensagem pode ser entregue e só depois reclamada. |
| `claimed_at` | `timestamp with time zone` | Instante da reivindicação corrente (Etapa 10). Histórico: não é limpo na finalização, só na próxima reivindicação. |
| `lease_expires_at` | `timestamp with time zone` | Prazo da reivindicação corrente (Etapa 10). Substitui a inferência antiga por updated_at, que record_site_notification_provider_acceptance prorrogava sem essa ser uma decisão explícita. Null sempre que status <> processing (Etapa 9). |
| `delivery_state_source_event_id` | `uuid` | Etapa 20: qual evento de webhook determinou o delivery_state atual — rastreabilidade quando um bounced tardio sobrescreve um delivered anterior. |

### `site_private.notification_provider_events`

Deduplicação de eventos de webhook de entrega/devolução (Etapa 30). Sem conteúdo pessoal — apenas ids de correlação do provedor.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `provider` | `text` | — |
| `provider_event_id` | `text` | — |
| `event_type` | `text` | — |
| `delivery_id` | `uuid` | — |
| `received_at` | `timestamp with time zone` | — |
| `provider_message_id` | `text` | F-12: id da mensagem no provedor, preservado no evento para o re-vínculo de evento que chegou antes do aceite. Eventos anteriores a esta migration não têm o valor e só podem ser expurgados. |
| `bounce_reason` | `text` | F-12: motivo do bounce tal como o webhook enviou, preservado no evento para o re-vínculo (antes só existia em notification_deliveries, o que exigia a entrega já vinculada). |

### `site_private.pii_read_audit_log`

PF-34: audita leituras (SELECT) de colunas de contato do titular em tabelas de PII. Não armazena o valor lido, só que uma leitura aconteceu, para quem, quando, quantas linhas e com qual filtro.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `bigint` | — |
| `table_name` | `text` | — |
| `operation` | `text` | — |
| `subject` | `uuid` | Titular cuja PII foi lida. Fica nulo em leitura de operador: a fila comercial pagina muitos titulares de uma vez e só o row_count descreve o volume. |
| `performed_by` | `text` | — |
| `actor_kind` | `text` | titular = o próprio dono leu seus dados; operador = alguém do back-office leu dados de outra pessoa. |
| `filter` | `text` | — |
| `row_count` | `integer` | — |
| `application_name` | `text` | — |
| `occurred_at` | `timestamp with time zone` | — |

### `site_private.privacy_notice_versions`

Versões do aviso de privacidade aceitas em create_site_quote_request/create_site_contact_request (D8). accepted_until nulo = vigente, sem prazo; preenchido = aceita só até essa data.

| Coluna | Tipo | Comentário |
|---|---|---|
| `version` | `text` | — |
| `accepted_until` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |

### `site_private.proposal_documents`

Proposta publicada para o titular baixar. Sem prazo próprio: a FK (on delete cascade) apaga o registro junto com o pedido de orçamento; o arquivo no Storage segue a mesma rotina do cron de retenção.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `quote_request_id` | `uuid` | — |
| `version` | `integer` | — |
| `title` | `text` | — |
| `storage_bucket` | `text` | — |
| `storage_path` | `text` | — |
| `valid_until` | `date` | — |
| `published_at` | `timestamp with time zone` | — |
| `superseded_at` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |

### `site_private.quote_adjustment_requests`

Pedido de ajuste feito pelo titular autenticado sobre um orçamento. Sem prazo próprio: a FK (on delete cascade) apaga o registro junto com o pedido de orçamento.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `quote_request_id` | `uuid` | — |
| `requested_by` | `uuid` | — |
| `client_request_id` | `text` | — |
| `message` | `text` | — |
| `status` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.quote_items`

Snapshot do produto no instante do briefing; sem FK entre projetos Supabase.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `quote_request_id` | `uuid` | — |
| `position` | `smallint` | — |
| `source_product_id` | `text` | — |
| `item_key` | `text` | — |
| `product_slug` | `text` | — |
| `product_name_snapshot` | `text` | — |
| `sku_snapshot` | `text` | — |
| `image_url_snapshot` | `text` | — |
| `quantity` | `integer` | — |
| `minimum_quantity_snapshot` | `integer` | — |
| `color_name_snapshot` | `text` | — |
| `color_hex_snapshot` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `variant_id_snapshot` | `text` | Identificador publicado da variante selecionada, preservado no retrato do briefing. |
| `decision_group_snapshot` | `text` | Indica se a referência foi enviada como principal ou alternativa; preserva a intenção no retrato do briefing. |
| `kit_group_id` | `uuid` | Identificador do kit configurado pelo cliente; agrupa componentes no snapshot do briefing. |
| `kit_name_snapshot` | `text` | — |
| `kit_quantity_snapshot` | `integer` | Quantidade de kits usada na aritmética do componente. |
| `units_per_kit_snapshot` | `integer` | Unidades deste componente por kit; quantity deve ser o produto dos dois campos. |
| `kit_box_name_snapshot` | `text` | Z-174: nome da caixa escolhida no montador de kit, como o catalogo de caixas a publicou. Nulo em item avulso. |
| `kit_message_snapshot` | `text` | Z-174: recado que o cliente escreveu para ir dentro da caixa. Texto livre do titular: o apagamento LGPD o anonimiza. |
| `kit_custom_packaging_snapshot` | `boolean` | Z-174: o cliente pediu embalagem personalizada a combinar com o comercial. |

### `site_private.quote_loss_reasons`

_Sem comment on table — considerar adicionar um na próxima migration que tocar esta tabela._

| Coluna | Tipo | Comentário |
|---|---|---|
| `slug` | `text` | — |
| `label` | `text` | — |
| `position` | `integer` | — |
| `is_active` | `boolean` | — |
| `created_at` | `timestamp with time zone` | — |

### `site_private.quote_request_events`

Linha do tempo do pedido (recebido, mudança de status, mensagem, proposta publicada). Sem prazo próprio: a FK (on delete cascade) apaga os eventos junto com o pedido de orçamento.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `quote_request_id` | `uuid` | — |
| `event_type` | `text` | — |
| `status` | `text` | — |
| `title` | `text` | — |
| `description` | `text` | — |
| `audience` | `text` | — |
| `created_at` | `timestamp with time zone` | — |
| `sequence` | `bigint` | Ordem de inserção monotônica (Etapa 7). Usar em vez de created_at para ordenar eventos do mesmo pedido: created_at é fixo por transação e não desempata eventos inseridos juntos. |

### `site_private.quote_requests`

Pedido de orçamento (LGPD art. 7º V/IX). Guardado por 24 meses a partir do envio (coluna retention_until); depois é apagado pelo cron de retenção (public.finalize_site_data_retention).

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `client_request_id` | `text` | — |
| `request_hash` | `text` | — |
| `source` | `text` | — |
| `status` | `text` | — |
| `contact_name` | `text` | — |
| `company` | `text` | — |
| `email` | `text` | — |
| `phone` | `text` | — |
| `city` | `text` | — |
| `desired_deadline` | `date` | — |
| `notes` | `text` | — |
| `page_url` | `text` | — |
| `client_submitted_at` | `timestamp with time zone` | — |
| `request_metadata` | `jsonb` | — |
| `retention_until` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |
| `customer_user_id` | `uuid` | — |
| `protocol` | `text` | Etapa 19: protocolo público persistido (PB + ano 2 dígitos + sequência 6 dígitos + dígito verificador mod 11). Substitui upper(left(id::text,8)), que não tinha garantia de unicidade nem verificação. |

### `site_private.rate_limit_buckets`

Etapa 30: UNLOGGED de propósito — só hash + contador efêmero, purgado pela retenção diária. Perda em crash reseta uma janela de rate limit, não é um problema de integridade.

| Coluna | Tipo | Comentário |
|---|---|---|
| `request_kind` | `text` | — |
| `identifier_hash` | `text` | — |
| `window_started_at` | `timestamp with time zone` | — |
| `request_count` | `integer` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.shared_selection_rate_limits`

Etapa 30: UNLOGGED de propósito — mesmo racional de rate_limit_buckets.

| Coluna | Tipo | Comentário |
|---|---|---|
| `identifier_hash` | `text` | — |
| `window_started_at` | `timestamp with time zone` | — |
| `request_count` | `integer` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.shared_selections`

Link de seleção compartilhada, opaco e revogável. Expira sozinho em até 30 dias (coluna expires_at) ou antes, se revogado.

| Coluna | Tipo | Comentário |
|---|---|---|
| `token` | `uuid` | — |
| `management_token_hash` | `text` | — |
| `items` | `jsonb` | Referências compartilhadas por link; preserva prioridade, grupo, nome e multiplicadores de kit. Nomes escolhidos pelo cliente também ficam visíveis ao destinatário. |
| `expires_at` | `timestamp with time zone` | — |
| `revoked_at` | `timestamp with time zone` | — |
| `created_at` | `timestamp with time zone` | — |
| `updated_at` | `timestamp with time zone` | — |
| `logo_consent_at` | `timestamp with time zone` | Z-194: instante em que quem compartilhou declarou ter direito de usar o logo na revista publica. Sem este registro o logo nao e exibido. |
| `branding` | `jsonb` | — |
| `person_email_sha256` | `text` | Hash do e-mail de quem criou o link, para o apagamento do titular alcancar o recado e o nome do kit. Nulo enquanto a pessoa nao entrou na conta nem enviou pedido ou contato. |
| `created_with_account` | `boolean` | Z-196: verdadeiro quando quem criou o link estava com a conta aberta. Vai ao navegador como criadoPelaConta para a revista medir a abertura como propria ou link. Nao identifica pessoa. |

### `site_private.site_rate_limits`

Contadores de uso por chave e janela deslizante. Chave = feature:user_id ou feature:global. Sem dados pessoais. Portada de check_edge_rate_limit do Promo Gifts V4.

| Coluna | Tipo | Comentário |
|---|---|---|
| `key` | `text` | — |
| `window_start` | `timestamp with time zone` | — |
| `used` | `integer` | — |
| `updated_at` | `timestamp with time zone` | — |

### `site_private.status_transitions`

Transições administrativas válidas por entidade (Etapa 8). Fonte única de verdade para os triggers enforce_status_transition; qualquer update de status fora desta tabela é rejeitado com 22023.

| Coluna | Tipo | Comentário |
|---|---|---|
| `entity` | `text` | — |
| `from_status` | `text` | — |
| `to_status` | `text` | — |

### `site_private.storage_deletion_queue`

Fila mínima de objetos privados para remoção pela Storage API; não contém conteúdo do arquivo.

| Coluna | Tipo | Comentário |
|---|---|---|
| `bucket` | `text` | — |
| `object_path` | `text` | — |
| `queued_at` | `timestamp with time zone` | — |

### `site_private.subject_right_requests`

Trilha do exercicio dos direitos do titular (LGPD art. 18) na Area do Cliente: access, export, correct, delete e revoke_consent. Vinculada a conta e removida pelo cascade de auth.users; o registo persistente do apagamento e o tombstone irreversivel em erased_customer_identities.

| Coluna | Tipo | Comentário |
|---|---|---|
| `id` | `uuid` | — |
| `subject_user_id` | `uuid` | — |
| `right_type` | `text` | Direito exercido: access (confirmacao de tratamento), export (portabilidade), correct (correcao de perfil ou do telefone de um pedido), delete (autoexclusao) ou revoke_consent (retirada da copia por WhatsApp ou do contato comercial sobre um pedido). |
| `requested_at` | `timestamp with time zone` | — |

## Funções públicas (`public`)

| Função | Argumentos | Comentário |
|---|---|---|
| `admin_invite_customer` | `p_email text, p_reason text` | Administrador registra o pedido de acesso do cliente; endereco com conta recebe 23505. |
| `admin_list_customer_invites` | `p_state text, p_search text, p_limit integer, p_offset integer` | Fila paginada dos pedidos de acesso, com busca por endereco e filtro por estado. |
| `admin_mark_customer_invite` | `p_invite_id uuid, p_state text, p_error text` | Marca o pedido como enviado, aceito, cancelado ou falhou (com o motivo do envio). |
| `apply_site_notification_provider_event` | `p_provider text, p_provider_message_id text, p_event_type text, p_provider_event_id text, p_occurred_at timestamp with time zone, p_bounce_reason text` | Aplica evento de webhook de forma idempotente. delivered só grava se delivery_state ainda for null; bounced grava se null OU se o estado atual for delivered (bounce tardio corrige delivered otimista). complained é independente e idempotente via coalesce. F-12: o evento também guarda provider_message_id e bounce_reason, para o re-vínculo de evento precoce. |
| `approval_activity_for_email_hash` | `p_email_hash text` | Z-218: o que quem recebeu o link de aprovacao respondeu, achado pelo sha256 do e-mail do pedido (42501 nos demais; 22023 para hash invalido). Le site_private.shared_selections por person_email_sha256, devolve {"eventos": [...], "links": n} e registra a leitura em pii_read_audit_log. |
| `approval_events_for_token` | `p_token uuid` | Z-216/Z-210: lista as respostas que o link recebeu, com o recado de cada uma. Token invalido responde unknown_selection. |
| `attach_my_briefing_assets_to_quote` | `p_request_id uuid, p_asset_ids uuid[]` | — |
| `can_delete_my_unverified_briefing_asset_path` | `p_path text` | Permite limpeza direta somente antes da verificação; depois dela a exclusão ocorre pela fila server-side. Guard da policy de DELETE do bucket customer-briefing-assets; concessão a authenticated é intencional (issue #703). |
| `cancel_site_notification_backlog` | `p_reason text` | F-11: porta do back-office para cortar o backlog inelegível da fila de notificações. Exige operador ativo (assert_site_operator) e motivo de 3 a 200 caracteres, que vai para admin_audit_log junto com o nome do operador. Devolve cancelled/scanned/cancelledIds; anon sem EXECUTE desde a issue #703. |
| `check_cron_heartbeats` | `` | Devolve o estado de cada cron do site e se ele esta atrasado segundo o intervalo esperado mais a tolerancia (F-87). Janelas alinhadas ao cron: real dos workflows desde 27/12. |
| `check_site_rate_limit` | `p_key text, p_window interval, p_limit integer` | Verifica e incrementa uso para p_key em p_window. TRUE = dentro do limite; FALSE = limite atingido. Uso: api/_lib/rateLimit.ts. Portada de check_edge_rate_limit V4. |
| `claim_my_quote_requests` | `` | Associa solicitações sem titular somente após confirmação do e-mail da identidade autenticada. Chamada pelo navegador no login (CustomerAuthContext.claimHistory); concessão a authenticated é intencional (issue #703). |
| `claim_site_commercial_team_alert` | `p_request_id uuid` | F-11/F-12: claim pontual do alerta ao comercial (orçamento, contato ou ajuste). Devolve null para pedido apagado (F-30) e para job inelegível por spam, anonimização ou idade acima de max_age. Supressão por bounce/complaint não se aplica: notification_request_suppressed só considera audience = customer. |
| `claim_site_commercial_team_alerts` | `p_batch_size integer` | F-11/F-12: claim em lote dos alertas ao comercial (orçamento, contato e ajuste). Antes de reivindicar, cancela as entregas de pedido apagado (F-12), as inelegíveis por spam/anonimização/idade acima de max_age (F-11) e aposenta as que estouraram as tentativas. |
| `claim_site_notification_deliveries` | `p_channels text[], p_batch_size integer` | F-11/F-12: claim em lote das confirmações ao cliente. Antes de reivindicar, cancela as entregas de destinatário suprimido ou pedido apagado (F-12), as inelegíveis por spam/anonimização/idade acima de max_age (F-11) e aposenta as que estouraram as tentativas. |
| `claim_site_quote_notification` | `p_request_id uuid, p_channel text` | F-11/F-12: claim pontual de uma confirmacao ao cliente. Devolve null quando o destinatario esta suprimido (bounce/complaint) ou o pedido foi apagado — cancela a entrega sem trilha em admin_audit_log (motivo fica em last_error_code). Quando o job e inelegivel por spam, anonimizacao ou idade acima de max_age, cancela COM trilha em admin_audit_log via cancel_ineligible_notification_backlog. A entrega nunca fica pending para sempre. |
| `client_errors_since` | `p_minutes integer` | Erros do cliente agrupados por classe e rota desde N minutos atras (E140). |
| `close_site_quote_with_outcome` | `p_request_id uuid, p_outcome text, p_loss_reason text` | E262: fecha o pedido registrando ganho ou perdido. Perdido exige o motivo entre os sete aprovados (invalid_quote_outcome, loss_reason_required, won_has_no_loss_reason, quote_request_not_open). |
| `confirm_site_briefing_asset_sanitized` | `p_id uuid, p_storage_path text, p_mime_type text, p_sanitized_size_bytes integer` | D11/PF-35: confirma o anexo de briefing DEPOIS da remocao de metadados no servidor. Atualiza size_bytes para o tamanho do arquivo limpo e marca verified_at na mesma transacao, conferindo mimetype e tamanho em storage.objects. Aceita apenas tamanho menor ou igual ao reservado no upload: a limpeza remove bytes, nunca acrescenta. Substitui confirm_site_briefing_asset_verification, que exigia tamanho identico e por isso recusaria todo anexo com metadado. |
| `confirm_site_briefing_asset_verification` | `p_id uuid, p_storage_path text, p_mime_type text, p_size_bytes integer` | LEGADA, SEM EXECUTE PARA NENHUM PAPEL (D11/PF-35, revogação completada aqui). Substituída por public.confirm_site_briefing_asset_sanitized, a única que api/briefing-assets.ts chama. Mantida no catálogo porque dropar seria mudança destrutiva de schema; reverter é um grant execute. Exigia tamanho idêntico ao reservado, sem a remoção de metadados que a D11 passou a exigir antes da confirmação. |
| `correct_my_data` | `p_display_name text, p_company text` | F-30: correcao — atualiza display_name (2 a 100) e/ou company (2 a 150) do perfil do titular autenticado; campos em branco preservam o valor anterior. Pelo menos um campo deve ser fornecido; entradas invalidas levantam invalid_profile_fields. Registra o exercicio do direito na trilha. |
| `correct_my_quote_phone` | `p_request_id uuid, p_phone text` | MG7: o titular corrige o telefone de um pedido seu em aberto (new, triaged, in_progress ou quoted). Mesma validacao de api/_lib/contracts.ts: trim, so + digitos espacos ( ) . -, 10 a 24 caracteres e 10 a 15 digitos. Registra correct na trilha e um evento interno titular_action sem o numero. Erros: invalid_phone, quote_request_not_found, quote_request_not_open. E-mail nao se corrige por autoatendimento (vinculo e apagamento usam o e-mail). |
| `create_my_briefing_asset` | `p_original_name text, p_mime_type text, p_size_bytes integer, p_kind text` | Titular reserva um anexo de briefing (logo ou referencia). Limite por conta: 10 arquivos e 50 MB somando o tamanho que existe no Storage com o que sera enviado nesta tentativa; a confirmacao D11/PF-35 regrava o arquivo limpo e abate size_bytes, e a reserva nao pode voltar a cobrar o original. Caminho, MIME e nome sao normalizados aqui. Erros: invalid_briefing_asset, briefing_asset_limit_reached. |
| `create_site_contact_request` | `p_payload jsonb, p_request_meta jsonb` | — |
| `create_site_quote_request` | `p_payload jsonb, p_request_meta jsonb` | — |
| `create_site_shared_selection` | `p_items jsonb, p_management_token_hash text, p_identifier_hash text, p_branding jsonb, p_logo_consent boolean, p_created_with_account boolean` | Z-194/Z-196: cria o link revogavel de uma selecao (1 a 50 referencias), guarda a marca da revista, registra o consentimento de uso do logo e marca se quem criou estava na conta. Limite de 12 links por hora por solicitante. |
| `delete_my_brand_kit` | `p_id uuid` | Z-243: remove um kit de marca do auth.uid(). Devolve false quando o id nao pertence a conta (ou ja nao existe). O anexo do logo continua na biblioteca do titular. |
| `delete_my_briefing_asset` | `p_id uuid` | — |
| `delete_my_data` | `` | F-30: autoexclusao — entrega o e-mail verificado do titular a erase_customer_data restrita ao auth.uid() (segundo argumento), que anonimiza registros do proprio titular, remove a conta Auth por cascade e grava o tombstone SHA-256 irreversivel. O JSON devolvido e o mesmo de erase_customer_data (contagens e storagePathsToRemove). |
| `delete_my_kit` | `p_id uuid` | Z-248: apaga definitivamente um kit do auth.uid(). Devolve false quando o id nao pertence a conta. |
| `delete_my_magazine` | `p_id uuid` | Z-249: exclui uma revista do auth.uid(). Devolve false quando o id nao pertence a conta. O link compartilhado segue a propria retencao. |
| `delete_my_mockup` | `p_id uuid` | Z-247: apaga um mockup do auth.uid() e enfileira o blob da imagem na storage_deletion_queue. Devolve false quando o id nao pertence a conta. O logo do kit de marca continua na biblioteca. |
| `delete_my_moment` | `p_id uuid` | Z-225: apaga momento do auth.uid(); devolve false quando o momento nao e da conta. |
| `delete_my_selection` | `p_id uuid, p_expected_version integer` | — |
| `duplicate_my_kit` | `p_id uuid` | Z-248: copia um kit do auth.uid() com itens, identidade, caixa e recado, com " (copia)" no nome. Devolve null quando o id nao pertence a conta e respeita o limite de 20 kits ativos. |
| `duplicate_my_magazine` | `p_id uuid` | Z-249: copia uma revista do auth.uid() com o snapshot, modelo e marca, sem o link compartilhado e comecando em zero aberturas. Devolve null quando o id nao pertence a conta e respeita o limite de 20 revistas ativas. |
| `erase_customer_data` | `p_email text, p_user_id uuid` | Pedido de apagamento do titular: BLOQUEIA. Guarda tudo em customer_data_vault com protocolo e tira os dados de uso. Nada e excluido de vez (decisao do dono de 27/12/2026, ate o juridico responder). |
| `evento_inbox_ao_receber` | `` | — |
| `evento_inbox_processar` | `p_evento_id uuid, p_processar text` | — |
| `eventos_cron_valido` | `p_token text` | — |
| `eventos_cuidar` | `` | Rodada de cuidado da fila de avisos: encerra o que nao pode mais sair, refaz o que falhou ao publicar e devolve o que precisa de gente, sem dado de pessoa. |
| `eventos_destino_ativar` | `p_nome text, p_ativo boolean` | — |
| `eventos_destino_salvar` | `p_nome text, p_url text, p_tipos text[], p_segredo_env text, p_ativo boolean, p_max_tentativas integer` | — |
| `eventos_finalizar` | `p_evento_id uuid, p_destino text, p_ok boolean, p_erro text` | — |
| `eventos_publicar` | `p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer` | — |
| `eventos_receber` | `p_evento_id uuid, p_tipo text, p_origem text, p_ocorrido_em timestamp with time zone, p_ids jsonb, p_dados jsonb, p_processar text` | — |
| `eventos_reenfileirar` | `p_evento_id uuid, p_destino text` | — |
| `eventos_reenviar_janela` | `p_destino text, p_de timestamp with time zone, p_ate timestamp with time zone` | — |
| `eventos_reprocessar_entrada` | `p_evento_id uuid` | — |
| `eventos_reprocessar_sem_tratador` | `p_tipo text, p_desde timestamp with time zone, p_limite integer` | — |
| `eventos_republicar_sem_destino` | `p_tipo text, p_limite integer` | — |
| `eventos_reservar_lote` | `p_limite integer` | — |
| `eventos_rota_testar` | `p_origem text, p_destino text` | — |
| `eventos_segredo_destino` | `p_nome text` | — |
| `export_my_data` | `` | Dossie completo do titular (F-30): perfil, orcamentos com itens e eventos, selecoes, favoritos, contatos, ajustes, direitos exercidos, estudio de marca (Z-253) e, desde E-188, os recibos de consentimento datados pelo relogio do servidor (server_recorded_at), com o declarado pelo navegador ao lado. Identidade pelo e-mail confirmado; registra a leitura em log_pii_read. |
| `finalize_briefing_asset_retention` | `p_storage_paths text[], p_batch_size integer` | LEGADA, SEM EXECUTE PARA NENHUM PAPEL (MG4/PF-81). Substituida por public.finalize_site_storage_retention(jsonb, integer), a unica que o cron de retencao chama (api/retention.ts). Mantida no catalogo porque dropar seria mudanca destrutiva de schema; reverter e um grant execute. Apagava a pendencia e a fila de exclusao sem garantir que o arquivo saiu do Storage. |
| `finalize_site_data_retention` | `p_quote_ids uuid[], p_storage_paths text[], p_batch_size integer` | — |
| `finalize_site_notification_delivery` | `p_delivery_id uuid, p_lease_token uuid, p_status text, p_provider text, p_provider_message_id text, p_error_code text, p_retry_after_seconds integer` | Finaliza uma tentativa previamente reivindicada; exige o lease_token da reivindicação ativa (R04). Backoff exponencial com jitter via site_private.next_retry_at (Etapa 11); p_retry_after_seconds é só um piso opcional do provedor. |
| `finalize_site_storage_retention` | `p_objects jsonb, p_batch_size integer` | Finaliza metadados somente depois que a API removeu, por bucket, todos os objetos privados informados. |
| `get_briefing_asset_retention_candidates` | `p_batch_size integer` | — |
| `get_customer_invite` | `` | Diz ao cliente convidado em que pe esta o acesso dele. Nao revela convite de outra pessoa. |
| `get_my_briefing_asset_verification` | `p_id uuid` | — |
| `get_my_data_access` | `` | F-30: confirmacao de tratamento — devolve ao titular autenticado um resumo do que o site guarda sobre ele (perfil e contagens), sem expor registros. Nenhum dado pessoal alem do do proprio titular. |
| `get_my_proposal_document` | `p_proposal_id uuid` | Entrega o local de um documento somente ao cliente proprietário para assinatura server-side. |
| `get_my_quote_request` | `p_request_id uuid` | Retorna detalhe e contexto de curadoria somente ao auth.uid() proprietário, sem metadados operacionais. |
| `get_my_quote_requests` | `p_limit integer, p_offset integer, p_status text, p_search text` | Lista solicitações do auth.uid() com título de ação, miniaturas e última movimentação visível ao cliente. |
| `get_site_data_retention_candidates` | `p_batch_size integer` | — |
| `get_site_loss_reasons` | `` | — |
| `get_site_notification_delivery_report` | `p_limit integer` | F-12/F-11: visão operacional da fila para o back-office — entregas esgotadas com pseudônimo do e-mail (12 hex), se o endereço está suprimido/anonimizado e `reopenable`, que é o mesmo critério do reprocessamento, inclusive ao separar por audiência: a supressão do titular não bloqueia o alerta comercial do mesmo pedido. A lista prioriza o que o operador pode reabrir antes de aplicar o limite. Exige operador ativo; anon sem EXECUTE desde a issue #703. |
| `get_site_notification_suppression` | `p_email_hash text` | F-12: lista de supressão consultável por sha256 do e-mail normalizado. Diz se o endereço já deu bounce ou reclamou de spam, quando, em quais canais e o último motivo — sem devolver o e-mail em claro. |
| `get_site_quote_request` | `p_request_id uuid` | Detalhe interno do orçamento para o back-office (F-03), com itens, eventos de ambas as audiências, propostas, ajustes, status permitidos pela state machine e trilha de auditoria. |
| `get_site_shared_selection` | `p_token uuid, p_identifier_hash text` | — |
| `get_site_shared_selection_logo` | `p_token uuid, p_identifier_hash text` | Z-194: devolve bucket e caminho do logo autorizado de um link, ou nulo quando nao ha consentimento ou o arquivo saiu da retencao. |
| `has_site_customer_session` | `` | Z-196: true quando quem chama tem conta de titular com e-mail confirmado. Marca no link que ele nasceu com a conta aberta; nao devolve dado algum. |
| `increment_magazine_open` | `p_token text` | Incrementa open_count e grava last_open_at na revista via selection_token. So service_role/site_api (api/_lib/sharedSelections.ts); anon e authenticated nao chamam (issue #703). |
| `link_my_shared_selections` | `p_links jsonb` | Liga a conta de quem chama os links que ela prova ter criado (chave de gestao). Serve ao apagamento do titular. |
| `link_site_shared_selections` | `p_request_id uuid, p_client_request_id text, p_identifier_hash text, p_links jsonb` | Liga ao e-mail do pedido ou contato recem-enviado os links que o mesmo navegador prova ter criado. Pedido desconhecido devolve zero. |
| `list_my_brand_kits` | `` | Z-243: kits de marca do auth.uid(), do mais novo para o mais antigo. Devolve [] quando a conta ainda nao guardou nenhum. Exige e-mail confirmado. |
| `list_my_briefing_assets` | `` | — |
| `list_my_kits` | `p_include_archived boolean` | Z-248: kits do auth.uid(), do mais novo para o mais antigo, com itens, identidade, caixa e recado. Arquivados ficam fora por padrao. Exige e-mail confirmado. |
| `list_my_magazines` | `p_include_archived boolean` | Z-249/Z-203: revistas digitais do auth.uid(), da mais nova para a mais antiga, com aberturas do link, data da abertura mais recente, aberturas por dia (openDays) e contagem de itens. Arquivadas ficam fora por padrao. Exige e-mail confirmado. |
| `list_my_mockups` | `` | Z-247: mockups "ver com minha marca" do auth.uid(), do mais novo para o mais antigo, com o caminho da imagem no bucket privado. imageAvailable false quando a imagem saiu na retencao. Limite 50 por conta. |
| `list_my_moments` | `` | Z-225: momentos da empresa do auth.uid(), do mais proximo no ano para o mais distante. Exige e-mail confirmado. |
| `list_my_occasion_favorites` | `` | Lista IDs editoriais do titular autenticado. EXECUTE somente para authenticated. |
| `list_my_selections` | `p_include_archived boolean` | — |
| `list_site_contact_requests` | `p_status text, p_search text, p_limit integer, p_offset integer` | MG9: fila paginada dos pedidos de contato para o back-office. Só operador ativo (42501 nos demais); limite 1..100; filtro de status validado; busca por id, nome, e-mail ou telefone. Registra a leitura de PII em pii_read_audit_log. |
| `list_site_quote_requests` | `p_status text, p_search text, p_limit integer, p_offset integer` | Fila paginada do back-office (F-03): filtro por status e busca por protocolo, empresa, contato, e-mail ou telefone. Só operador ativo. |
| `lookup_site_notification_suppression` | `p_email_hash text` | Back-office: consulta de supressão por sha256 do e-mail normalizado para operador ativo (42501 nos demais; 22023 para hash inválido). Devolve o mesmo jsonb de get_site_notification_suppression, sem o e-mail em claro, e registra a leitura em pii_read_audit_log. |
| `mark_site_commercial_watch_seen` | `p_ids uuid[]` | E262: registra na linha do tempo interna que o comercial ja foi avisado da pendencia do pedido, para o mesmo aviso nao se repetir a cada rodada. |
| `mark_site_quotes_reminded` | `p_ids uuid[]` | Registra na linha do tempo interna que o comercial foi lembrado; o mesmo marco nao volta a ser lembrado. |
| `matches_my_briefing_asset_upload` | `p_path text, p_metadata jsonb` | Autoriza apenas o primeiro upload de uma reserva ainda não verificada; conteúdo validado não pode ser substituído pelo titular. Guard da policy de INSERT do bucket customer-briefing-assets; anon sem EXECUTE desde a issue #703. |
| `owns_my_briefing_asset_path` | `p_path text` | Filtra por auth.uid() o caminho do briefing; guard da policy de SELECT do bucket customer-briefing-assets, chamada pelo Storage com o JWT do cliente. Concessão a authenticated é intencional (issue #703). |
| `preflight_site_lead_request` | `p_request_kind text, p_identifier_hash text, p_client_request_id text` | Primeira camada distribuída de rate limit para leads, executada antes da consulta ao catálogo. Repetições idempotentes também consomem o bucket para impedir bypass por client_request_id conhecido. |
| `publish_site_quote_proposal` | `p_request_id uuid, p_title text, p_storage_path text, p_valid_until date` | Publica uma proposta versionada e move o pedido para quoted (F-03, produtor que faltava para F-23). Exige status in_progress e o PDF no bucket customer-proposals; a versão anterior vira histórica por superseded_at. |
| `purge_archived_customer_selections` | `p_batch_size integer` | — |
| `purge_site_admin_audit_logs` | `p_retention_days integer, p_batch_size integer` | Remove em lotes trilhas administrativas além da janela configurada; padrão 400 dias. |
| `purge_site_notification_provider_events` | `p_retention_days integer, p_batch_size integer` | F-12: expurga eventos de webhook órfãos (delivery_id NULL) mais antigos que a retenção, em lote. Chamada por api/retention.ts depois da reconciliação — órfão recente ainda pode ser religado. |
| `purge_site_pii_read_audit_log` | `p_retention_days integer, p_batch_size integer` | PF-34: purga em lote a trilha de leitura de PII. Mesma janela e mesmo teto de lote que purge_site_admin_audit_logs. |
| `reconcile_site_notification_provider_events` | `p_batch_size integer` | F-12: religa eventos de webhook que chegaram antes do aceite do provedor (delivery_id NULL) e reaplica delivery_state/complained_at com a mesma precedência de apply_site_notification_provider_event. Idempotente: evento já vinculado nunca é reprocessado. |
| `record_approval_event` | `p_token uuid, p_acao text, p_nome_opcional text, p_item_ref text, p_recado text` | Z-216/Z-210: grava a reacao de quem abriu o link de aprovacao, com o recado opcional do ajuste. Token invalido responde unknown_selection. |
| `record_cron_heartbeat` | `p_name text, p_ok boolean, p_detail text` | Grava o desfecho de uma rodada de cron (F-87). Chamada com a credencial de servico no fim de cada execucao. |
| `record_site_client_errors` | `p_events jsonb` | Grava o lote de erros do cliente lendo a chave da coluna (snake_case do coletor) e, por compatibilidade, camelCase; idempotente por occurrence (E140). |
| `record_site_notification_dispatch_started` | `p_delivery_id uuid, p_lease_token uuid` | Persiste intenção WhatsApp antes da chamada externa; sem confirmação do marcador, a Meta não é chamada. Um envio incerto exige reconciliação humana e nunca é reenviado cegamente. |
| `record_site_notification_provider_acceptance` | `p_delivery_id uuid, p_lease_token uuid, p_provider text, p_provider_message_id text` | Registra o aceite do provedor antes da finalização, para reconciliação em caso de falha na etapa seguinte (R01, R02). |
| `reject_site_briefing_asset_verification` | `p_id uuid, p_storage_path text` | Caminho server-side idempotente para remover uma reserva não vinculada cuja verificação de conteúdo falhou; o trigger enfileira a exclusão do blob privado. |
| `reply_site_quote_adjustment` | `p_adjustment_id uuid, p_response text, p_status text` | Responde a um ajuste pedido pelo cliente (F-03, F-05): move o estado, grava o texto integral na trilha interna e publica a mesma resposta integral como mensagem (event_type message, audience customer) na linha do tempo do cliente. Recusa resposta acima de 500 caracteres com response_too_long em vez de cortar o texto. Trava a linha com FOR UPDATE para não sobrescrever uma resposta concorrente. |
| `reprocess_site_notification_deliveries` | `p_delivery_ids uuid[], p_reason text` | F-12: porta do back-office para reprocessar entregas esgotadas. Exige operador ativo (assert_site_operator) e motivo de 3 a 200 caracteres; o motivo vai para admin_audit_log junto com o nome do operador. Só aceita entregas de fato esgotadas — as demais voltam em "skipped" sem abortar o lote; anon sem EXECUTE desde a issue #703. |
| `request_my_quote_adjustment` | `p_request_id uuid, p_message text, p_client_request_id text` | Registra um pedido de ajuste somente para o titular autenticado da solicitação, mantendo o texto no schema privado. |
| `revoke_my_brand_kit_consent` | `` | Retirada de consentimento do estudio (Z-253, MG6/I21): apaga a marca e os mockups do titular, enfileira logo e fotos na storage_deletion_queue e registra revoke_consent em subject_right_requests. Identidade pelo e-mail confirmado, como as demais RPCs do titular (20261121110000). |
| `revoke_site_shared_selection` | `p_token uuid, p_management_token_hash text, p_identifier_hash text` | — |
| `rls_auto_enable` | `` | Guarda DDL do banco isolado: novas tabelas no schema public nascem com RLS habilitada. Sem EXECUTE para roles da API. |
| `save_my_brand_kit` | `p_nome text, p_cores jsonb, p_logo_asset_id uuid` | Z-243: cria ou atualiza o kit de marca do auth.uid() pelo nome (ate 80 caracteres, limite de 5 kits por conta), renovando o consentimento. O logo precisa ser anexo do proprio titular e, quando omitido, o anterior e preservado. |
| `save_my_kit` | `p_nome text, p_items jsonb, p_identity jsonb, p_box text, p_mensagem text` | Z-248: guarda um kit do auth.uid() (nome ate 100, snapshot de 1 a 50 itens, identidade, caixa e recado), ate 20 kits ativos por conta e 30 gravacoes por hora. |
| `save_my_magazine` | `p_nome text, p_modelo text, p_items jsonb, p_branding jsonb, p_selection_token text` | Z-249: guarda uma revista digital do auth.uid() (nome ate 100, um dos quatro modelos, snapshot de 1 a 50 itens, marca aplicada e opcionalmente o token do link compartilhado), ate 20 revistas ativas por conta. |
| `save_my_mockup` | `p_sku text, p_area jsonb, p_image_asset_id uuid, p_logo_asset_id uuid, p_id uuid` | Z-247: cria (p_id nulo) ou regrava um mockup do auth.uid(). A imagem precisa ser anexo verificado do proprio titular; o logo, um anexo kind=logo. Estende expires_at da imagem por 30 dias para o cron de retencao nao apagar. 50 mockups por conta, 60 gravacoes por hora. |
| `save_my_moment` | `p_titulo text, p_data date, p_remind_at timestamp with time zone, p_origem text` | Z-225: grava momento da empresa (titulo 1..100, data de um ano atras a dez a frente, lembrete opcional). Limite 50 por conta, 30 gravacoes por hora. |
| `save_my_selection` | `p_title text, p_references jsonb, p_campaign jsonb, p_id uuid, p_expected_version integer` | — |
| `set_my_kit_archived` | `p_id uuid, p_archived boolean` | Z-248: arquiva ou desarquiva um kit do auth.uid(). Devolve false quando o id nao pertence a conta. |
| `set_my_magazine_archived` | `p_id uuid, p_archived boolean` | Z-249: arquiva ou desarquiva uma revista do auth.uid(). Devolve false quando o id nao pertence a conta. |
| `set_my_occasion_favorite` | `p_occasion_id text, p_saved boolean` | Adiciona ou remove data favorita da conta autenticada; rejeita estado ausente. |
| `set_my_selection_archived` | `p_id uuid, p_expected_version integer, p_archived boolean` | — |
| `site_commercial_watch` | `p_hours integer, p_limit integer` | E262: o que espera uma decisao do comercial, sem dado de pessoa: aguardando_assumir (pedido ou contato novo sem ninguem), titular_retirou_consentimento (retirada sem registro de retorno), marcado_como_spam (virou spam antes de ser respondido) e sem_desfecho (proposta publicada e pedido ainda aberto). |
| `site_funnel` | `p_days integer` | E140: etapas do funil do site (recebidos, com perfil, atendidos, com proposta, fechados) em N dias. So numeros: nao devolve id nem dado de pessoa. |
| `site_notification_queue_health` | `` | F-11: saúde da fila por canal. eligibleCount usa o mesmo critério do claim (status pronto, dentro da janela, pedido não spam e não anonimizado); outOfWindowCount conta o pending/failed que o próximo claim vai cancelar; suppressedCount é o bloqueio ativo de supressão; exhaustedCount conta só a esgotada que o operador consegue reabrir (é o único que dispara alerta) e expiredExhaustedCount a esgotada que o painel desabilita (fora da janela, spam ou pedido apagado). |
| `site_quotes_awaiting_first_reply` | `p_limit integer` | Pedidos sem primeira resposta e nunca lembrados, com a hora de chegada. O site decide pelo prazo de 4 horas uteis. Sem dado de pessoa. |
| `site_quotes_without_progress` | `p_limit integer` | Pedidos abertos que passaram de um marco (24 h sem ninguem assumir, 10 ou 15 dias parados) e ainda nao foram lembrados nele. So protocolo, marco e horas: sem dado de pessoa. |
| `tarefas_processar_evento` | `p_evento_id uuid, p_tipo text, p_origem text, p_dados jsonb` | Kit promo-tarefas: o site nao trata aviso recebido; tudo o que chega fica visivel como sem tratador. |
| `update_site_contact_status` | `p_request_id uuid, p_status text` | MG9: muda o status do pedido de contato respeitando status_transitions (entity contact_requests). Update condicionado ao status lido (40001 em concorrência), trilha contact_status_changed em commercial_audit_log; ao entrar em spam, cancela o alerta comercial pendente. |
| `update_site_quote_status` | `p_request_id uuid, p_status text` | F-03/F-11: muda o status do orçamento respeitando status_transitions. Ao entrar em spam, cancela as entregas pendentes do pedido (o trigger de enfileiramento é AFTER INSERT, então sem isso o job ficaria órfão na fila); anon sem EXECUTE desde a issue #703. |
| `withdraw_my_quote_contact_consent` | `p_request_id uuid` | MG6: o titular retira o consentimento de contato comercial sobre um pedido seu em aberto (new, triaged, in_progress ou quoted). O pedido vai para closed (o gatilho de status publica Solicitação encerrada ao cliente), entra um evento interno titular_action, a fila ainda nao enviada do pedido e dos ajustes dele e cancelada (sem esconder envio incerto), a fila passa a recusar nova tentativa ou reabertura dessas entregas (notification_consent_withdrawn) e revoke_consent vai para a trilha. Erros: quote_request_not_found, quote_request_not_open. A retencao do pedido nao muda; a eliminacao imediata continua em delete_my_data. |
| `withdraw_my_whatsapp_consent` | `p_request_id uuid` | MG6: o titular retira a copia pelo WhatsApp de um pedido seu (p_request_id) ou de todos (null). Grava request_metadata.notificationPreferences.whatsappCopy = false, cancela as entregas whatsapp/customer ainda nao enviadas (sem esconder envio incerto), faz a fila recusar qualquer nova tentativa ou reabertura dessa copia (notification_consent_withdrawn) e registra revoke_consent na trilha. Pedido inexistente ou de outra conta: quote_request_not_found. |
