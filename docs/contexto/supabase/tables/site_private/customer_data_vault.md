# site_private.customer_data_vault

> Cofre: copia integral de cada linha mudada por pedido de apagamento (com protocolo) ou excluida pela pessoa na conta (sem protocolo). Sem acesso por API, painel ou service_role; so o administrador do banco.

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
| 2 | `protocol` | `text` | sim |  |  | Protocolo do pedido de apagamento; nulo quando foi exclusao comum na conta. |
| 3 | `source_table` | `text` | não |  |  |  |
| 4 | `operation` | `text` | não |  |  |  |
| 5 | `row_data` | `jsonb` | não |  |  |  |
| 6 | `actor_user_id` | `uuid` | sim |  |  |  |
| 7 | `stored_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| customer_data_vault_operation_check | CHECK | `CHECK (operation = ANY (ARRAY['UPDATE'::text, 'DELETE'::text, 'SNAPSHOT'::text]))` |  |  | sim |
| customer_data_vault_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| customer_data_vault_protocol_check | CHECK | `CHECK (protocol IS NULL OR protocol ~ '^BL[0-9]{6}-[0-9A-F]{8}$'::text)` |  |  | sim |
| customer_data_vault_row_data_check | CHECK | `CHECK (jsonb_typeof(row_data) = 'object'::text)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| customer_data_vault_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX customer_data_vault_pkey ON site_private.customer_data_vault USING btree (id)` |
| customer_data_vault_protocol_idx | btree | protocol, id | não | sim | `(protocol IS NOT NULL)` | `CREATE INDEX customer_data_vault_protocol_idx ON site_private.customer_data_vault USING btree (protocol, id) WHERE (protocol IS NOT NULL)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
