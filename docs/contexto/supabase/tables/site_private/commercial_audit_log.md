# site_private.commercial_audit_log

> Trilha append-only das escritas feitas pelo back-office (F-03): quem mudou o quê e quando. Não é permanente: a FK (on delete cascade, em quote_request_id e em contact_request_id) apaga a linha junto com o pedido a que pertence, ao vencer a retenção dele. Sem policy para anon/authenticated; leitura só por service_role.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | sim |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `bigint` | não |  | a |  |
| 2 | `actor_user_id` | `uuid` | sim |  |  |  |
| 3 | `actor_label` | `text` | não |  |  |  |
| 4 | `action` | `text` | não |  |  |  |
| 5 | `quote_request_id` | `uuid` | sim |  |  |  |
| 6 | `detail` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `contact_request_id` | `uuid` | sim |  |  | MG9: pedido de contato alvo da ação. Exatamente um entre quote_request_id e contact_request_id fica preenchido (commercial_audit_log_single_target_check). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| commercial_audit_log_action_check | CHECK | `CHECK (action = ANY (ARRAY['status_changed'::text, 'adjustment_replied'::text, 'proposal_published'::text, 'contact_status_changed'::text]))` |  |  | sim |
| commercial_audit_log_actor_label_check | CHECK | `CHECK (length(actor_label) >= 2 AND length(actor_label) <= 160)` |  |  | sim |
| commercial_audit_log_actor_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (actor_user_id) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| commercial_audit_log_contact_request_id_fkey | FOREIGN KEY | `FOREIGN KEY (contact_request_id) REFERENCES site_private.contact_requests(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| commercial_audit_log_detail_check | CHECK | `CHECK (jsonb_typeof(detail) = 'object'::text)` |  |  | sim |
| commercial_audit_log_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| commercial_audit_log_quote_request_id_fkey | FOREIGN KEY | `FOREIGN KEY (quote_request_id) REFERENCES site_private.quote_requests(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| commercial_audit_log_single_target_check | CHECK | `CHECK (num_nonnulls(quote_request_id, contact_request_id) = 1)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| commercial_audit_log_actor_user_id_idx | btree | actor_user_id | não | sim |  | `CREATE INDEX commercial_audit_log_actor_user_id_idx ON site_private.commercial_audit_log USING btree (actor_user_id)` |
| commercial_audit_log_contact_created_idx | btree | contact_request_id, created_at | não | sim | `(contact_request_id IS NOT NULL)` | `CREATE INDEX commercial_audit_log_contact_created_idx ON site_private.commercial_audit_log USING btree (contact_request_id, created_at DESC) WHERE (contact_request_id IS NOT NULL)` |
| commercial_audit_log_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX commercial_audit_log_pkey ON site_private.commercial_audit_log USING btree (id)` |
| commercial_audit_log_request_created_idx | btree | quote_request_id, created_at | não | sim |  | `CREATE INDEX commercial_audit_log_request_created_idx ON site_private.commercial_audit_log USING btree (quote_request_id, created_at DESC)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| commercial_audit_log_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| commercial_audit_log_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | INSERT, SELECT |
