# site_private.site_rate_limits

> Contadores de uso por chave e janela deslizante. Chave = feature:user_id ou feature:global. Sem dados pessoais. Portada de check_edge_rate_limit do Promo Gifts V4.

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
| 1 | `key` | `text` | não |  |  |  |
| 2 | `window_start` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `used` | `integer` | não | `0` |  |  |
| 4 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| site_rate_limits_key_check | CHECK | `CHECK (length(key) >= 1 AND length(key) <= 200)` |  |  | sim |
| site_rate_limits_pkey | PRIMARY KEY | `PRIMARY KEY (key)` |  |  | sim |
| site_rate_limits_used_check | CHECK | `CHECK (used >= 0)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| site_rate_limits_pkey | btree | key | sim | sim |  | `CREATE UNIQUE INDEX site_rate_limits_pkey ON site_private.site_rate_limits USING btree (key)` |
| site_rate_limits_window_idx | btree | window_start | não | sim | `(used > 0)` | `CREATE INDEX site_rate_limits_window_idx ON site_private.site_rate_limits USING btree (window_start) WHERE (used > 0)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
