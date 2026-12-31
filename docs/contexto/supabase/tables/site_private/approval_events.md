# site_private.approval_events

> Z-216: reacoes de quem abriu o link de aprovacao (aprovo, quero-mudar, aprovo-com-ressalva). Sem dado pessoal obrigatorio. O token nao tem chave estrangeira de proposito: a resposta fica mesmo depois que o link vence.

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
| 2 | `token` | `uuid` | não |  |  |  |
| 3 | `acao` | `text` | não |  |  |  |
| 4 | `nome_opcional` | `text` | sim |  |  |  |
| 5 | `item_ref` | `text` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `recado` | `text` | sim |  |  | Z-210: o que a pessoa escreveu ao pedir ajuste. Opcional, sem nome e sem conta; aparece no link e na lista do back-office. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| approval_events_acao_check | CHECK | `CHECK (acao = ANY (ARRAY['aprovo'::text, 'quero-mudar'::text, 'aprovo-com-ressalva'::text]))` |  |  | sim |
| approval_events_item_ref_check | CHECK | `CHECK (item_ref IS NULL OR item_ref ~ '^[a-z0-9][a-z0-9:-]{0,63}$'::text)` |  |  | sim |
| approval_events_nome_opcional_check | CHECK | `CHECK (nome_opcional IS NULL OR char_length(nome_opcional) >= 1 AND char_length(nome_opcional) <= 60)` |  |  | sim |
| approval_events_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| approval_events_recado_check | CHECK | `CHECK (recado IS NULL OR char_length(recado) >= 1 AND char_length(recado) <= 280)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| approval_events_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX approval_events_pkey ON site_private.approval_events USING btree (id)` |
| approval_events_token_created_idx | btree | token, created_at | não | sim |  | `CREATE INDEX approval_events_token_created_idx ON site_private.approval_events USING btree (token, created_at DESC)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| approval_events_keep_blocked | AFTER | UPDATE | ROW | enabled | site_private.keep_customer_row |
| approval_events_keep_deleted | AFTER | DELETE | ROW | enabled | site_private.keep_customer_row |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, SELECT, UPDATE |
