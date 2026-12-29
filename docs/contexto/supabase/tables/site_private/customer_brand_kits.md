# site_private.customer_brand_kits

> Identidade visual da empresa do titular: logotipo e cores. Limite 5/conta. Finalidade: personalizacao de revistas, mockups e kits. Retencao: ate apagamento. Base legal: consentimento (consent_at). Apagamento: erase_customer_data + cascade.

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
| 4 | `cores` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 5 | `logo_asset_id` | `uuid` | sim |  |  |  |
| 6 | `consent_at` | `timestamp with time zone` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| customer_brand_kits_cores_check | CHECK | `CHECK (jsonb_typeof(cores) = 'object'::text)` |  |  | sim |
| customer_brand_kits_logo_asset_id_fkey | FOREIGN KEY | `FOREIGN KEY (logo_asset_id) REFERENCES site_private.customer_briefing_assets(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| customer_brand_kits_nome_check | CHECK | `CHECK (length(nome) >= 1 AND length(nome) <= 80)` |  |  | sim |
| customer_brand_kits_owner_id_fkey | FOREIGN KEY | `FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| customer_brand_kits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| customer_brand_kits_owner_idx | btree | owner_id, created_at, id | não | sim |  | `CREATE INDEX customer_brand_kits_owner_idx ON site_private.customer_brand_kits USING btree (owner_id, created_at DESC, id)` |
| customer_brand_kits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX customer_brand_kits_pkey ON site_private.customer_brand_kits USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| customer_brand_kits_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| customer_brand_kits_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
