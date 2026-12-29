# site_private.customer_magazines

> Revista digital gerada pelo titular. Limite 20/conta. open_count incrementado via RPC increment_magazine_open. Retencao: ate apagamento. Apagamento: cascade.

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
| 4 | `modelo` | `text` | não |  |  |  |
| 5 | `selection_token` | `text` | sim |  |  |  |
| 6 | `branding` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 7 | `items_snapshot` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 8 | `open_count` | `integer` | não | `0` |  |  |
| 9 | `archived` | `boolean` | não | `false` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `last_open_at` | `timestamp with time zone` | sim |  |  | Instante da abertura mais recente do link da revista; nulo enquanto ninguem abriu. |
| 13 | `open_days` | `jsonb` | não | `'{}'::jsonb` |  | Aberturas do link por dia (YYYY-MM-DD, America/Sao_Paulo), para medir uso recente; escrito so por increment_magazine_open. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| customer_magazines_branding_check | CHECK | `CHECK (jsonb_typeof(branding) = 'object'::text)` |  |  | sim |
| customer_magazines_items_snapshot_check | CHECK | `CHECK (jsonb_typeof(items_snapshot) = 'array'::text)` |  |  | sim |
| customer_magazines_modelo_check | CHECK | `CHECK (length(modelo) >= 1 AND length(modelo) <= 80)` |  |  | sim |
| customer_magazines_nome_check | CHECK | `CHECK (length(nome) >= 1 AND length(nome) <= 100)` |  |  | sim |
| customer_magazines_open_count_check | CHECK | `CHECK (open_count >= 0)` |  |  | sim |
| customer_magazines_owner_id_fkey | FOREIGN KEY | `FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| customer_magazines_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| customer_magazines_selection_token_check | CHECK | `CHECK (length(selection_token) <= 160)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| customer_magazines_owner_active_idx | btree | owner_id, created_at, id | não | sim | `(NOT archived)` | `CREATE INDEX customer_magazines_owner_active_idx ON site_private.customer_magazines USING btree (owner_id, created_at DESC, id) WHERE (NOT archived)` |
| customer_magazines_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX customer_magazines_pkey ON site_private.customer_magazines USING btree (id)` |
| customer_magazines_token_idx | btree | selection_token | não | sim | `(selection_token IS NOT NULL)` | `CREATE INDEX customer_magazines_token_idx ON site_private.customer_magazines USING btree (selection_token) WHERE (selection_token IS NOT NULL)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| customer_magazines_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| customer_magazines_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
