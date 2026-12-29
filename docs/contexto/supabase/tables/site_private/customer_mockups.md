# site_private.customer_mockups

> Mockup "ver com minha marca" salvo. Limite 50/conta. Produto fora de linha: imagem mantida, SKU indisponivel na tela. Retencao: ate apagamento. Apagamento: cascade.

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
| 3 | `sku` | `text` | não |  |  |  |
| 4 | `area` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 5 | `logo_asset_id` | `uuid` | sim |  |  |  |
| 6 | `image_asset_id` | `uuid` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| customer_mockups_area_check | CHECK | `CHECK (jsonb_typeof(area) = 'object'::text)` |  |  | sim |
| customer_mockups_image_asset_id_fkey | FOREIGN KEY | `FOREIGN KEY (image_asset_id) REFERENCES site_private.customer_briefing_assets(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| customer_mockups_logo_asset_id_fkey | FOREIGN KEY | `FOREIGN KEY (logo_asset_id) REFERENCES site_private.customer_briefing_assets(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| customer_mockups_owner_id_fkey | FOREIGN KEY | `FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| customer_mockups_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| customer_mockups_sku_check | CHECK | `CHECK (length(sku) >= 1 AND length(sku) <= 80)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| customer_mockups_owner_idx | btree | owner_id, created_at, id | não | sim |  | `CREATE INDEX customer_mockups_owner_idx ON site_private.customer_mockups USING btree (owner_id, created_at DESC, id)` |
| customer_mockups_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX customer_mockups_pkey ON site_private.customer_mockups USING btree (id)` |
| customer_mockups_sku_idx | btree | sku | não | sim |  | `CREATE INDEX customer_mockups_sku_idx ON site_private.customer_mockups USING btree (sku)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| customer_mockups_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| customer_mockups_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
