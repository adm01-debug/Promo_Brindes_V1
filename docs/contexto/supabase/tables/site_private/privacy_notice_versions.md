# site_private.privacy_notice_versions

> Versões do aviso de privacidade aceitas em create_site_quote_request/create_site_contact_request (D8). accepted_until nulo = vigente, sem prazo; preenchido = aceita só até essa data.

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
| 1 | `version` | `text` | não |  |  |  |
| 2 | `accepted_until` | `timestamp with time zone` | sim |  |  |  |
| 3 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| privacy_notice_versions_pkey | PRIMARY KEY | `PRIMARY KEY (version)` |  |  | sim |
| privacy_notice_versions_version_check | CHECK | `CHECK (version ~ '^\d{4}-\d{2}-\d{2}$'::text)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| privacy_notice_versions_pkey | btree | version | sim | sim |  | `CREATE UNIQUE INDEX privacy_notice_versions_pkey ON site_private.privacy_notice_versions USING btree (version)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
| site_api | SELECT |
