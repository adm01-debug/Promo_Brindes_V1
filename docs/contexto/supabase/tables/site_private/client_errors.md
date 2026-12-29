# site_private.client_errors

> Erros do cliente sem dado pessoal (só classe, rota redigida, motivo técnico e código do incidente). Alimenta o aviso de falha do E140.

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
| 2 | `occurrence` | `uuid` | não |  |  |  |
| 3 | `occurred_at` | `timestamp with time zone` | não | `now()` |  |  |
| 4 | `incident_id` | `text` | sim |  |  |  |
| 5 | `error_class` | `text` | sim |  |  |  |
| 6 | `route` | `text` | sim |  |  |  |
| 7 | `error_reason` | `text` | sim |  |  |  |
| 8 | `user_agent_kind` | `text` | sim |  |  |  |
| 9 | `app_commit` | `text` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| client_errors_class_len | CHECK | `CHECK (error_class IS NULL OR char_length(error_class) <= 80)` |  |  | sim |
| client_errors_incident_len | CHECK | `CHECK (incident_id IS NULL OR char_length(incident_id) <= 16)` |  |  | sim |
| client_errors_occurrence_key | UNIQUE | `UNIQUE (occurrence)` |  |  | sim |
| client_errors_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| client_errors_reason_len | CHECK | `CHECK (error_reason IS NULL OR char_length(error_reason) <= 120)` |  |  | sim |
| client_errors_route_len | CHECK | `CHECK (route IS NULL OR char_length(route) <= 200)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| client_errors_occurred_at_idx | btree | occurred_at | não | sim |  | `CREATE INDEX client_errors_occurred_at_idx ON site_private.client_errors USING btree (occurred_at DESC)` |
| client_errors_occurrence_key | btree | occurrence | sim | sim |  | `CREATE UNIQUE INDEX client_errors_occurrence_key ON site_private.client_errors USING btree (occurrence)` |
| client_errors_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX client_errors_pkey ON site_private.client_errors USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
| site_api | INSERT, SELECT |
