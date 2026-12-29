# site_private.customer_moments

> Datas da empresa salvas pelo titular. Limite 50/conta. Lembrete (remind_at) so com consentimento (D7). Retencao: ate apagamento.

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
| 3 | `titulo` | `text` | não |  |  |  |
| 4 | `data` | `date` | não |  |  |  |
| 5 | `remind_at` | `timestamp with time zone` | sim |  |  |  |
| 6 | `origem` | `text` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| customer_moments_origem_check | CHECK | `CHECK (length(origem) <= 80)` |  |  | sim |
| customer_moments_owner_id_fkey | FOREIGN KEY | `FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| customer_moments_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| customer_moments_titulo_check | CHECK | `CHECK (length(titulo) >= 1 AND length(titulo) <= 100)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| customer_moments_owner_date_idx | btree | owner_id, data, id | não | sim |  | `CREATE INDEX customer_moments_owner_date_idx ON site_private.customer_moments USING btree (owner_id, data, id)` |
| customer_moments_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX customer_moments_pkey ON site_private.customer_moments USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| customer_moments_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| customer_moments_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
