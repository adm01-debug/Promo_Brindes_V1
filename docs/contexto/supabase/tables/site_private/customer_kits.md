# site_private.customer_kits

> Kit de brindes montado pelo titular. Limite 20/conta. Retencao: ate apagamento. Apagamento: cascade.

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `owner_id` | `uuid` | não |  |  |  |
| 3 | `nome` | `text` | não |  |  |  |
| 4 | `identity` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 5 | `items` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 6 | `box` | `text` | sim |  |  |  |
| 7 | `mensagem` | `text` | sim |  |  |  |
| 8 | `archived` | `boolean` | não | `false` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| customer_kits_box_check | CHECK | `CHECK (length(box) <= 80)` |  |  | sim |
| customer_kits_identity_check | CHECK | `CHECK (jsonb_typeof(identity) = 'object'::text)` |  |  | sim |
| customer_kits_items_check | CHECK | `CHECK (jsonb_typeof(items) = 'array'::text)` |  |  | sim |
| customer_kits_mensagem_check | CHECK | `CHECK (length(mensagem) <= 500)` |  |  | sim |
| customer_kits_nome_check | CHECK | `CHECK (length(nome) >= 1 AND length(nome) <= 100)` |  |  | sim |
| customer_kits_owner_id_fkey | FOREIGN KEY | `FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| customer_kits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| customer_kits_owner_active_idx | btree | owner_id, created_at, id | não | sim | `(NOT archived)` | `CREATE INDEX customer_kits_owner_active_idx ON site_private.customer_kits USING btree (owner_id, created_at DESC, id) WHERE (NOT archived)` |
| customer_kits_owner_archived_idx | btree | owner_id, created_at | não | sim | `archived` | `CREATE INDEX customer_kits_owner_archived_idx ON site_private.customer_kits USING btree (owner_id, created_at DESC) WHERE archived` |
| customer_kits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX customer_kits_pkey ON site_private.customer_kits USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| customer_kits_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| customer_kits_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
