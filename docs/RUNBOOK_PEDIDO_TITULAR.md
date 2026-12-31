# Runbook — pedido de apagamento do titular (LGPD art. 18, Etapa 32)

Escopo: projeto isolado `xlzmclcjdncjfdrjxclt`. Não há painel administrativo neste
projeto — até que exista um, todo pedido de apagamento (chegado por e-mail, WhatsApp ou
qualquer outro canal) é atendido manualmente, seguindo este runbook.

> **Desde 27/12/2026 o pedido de apagamento BLOQUEIA, não apaga** (decisão do dono, provisória até
> o jurídico responder; migration `20261227060000_bloqueio_do_titular.sql`). A função guarda cada
> linha inteira em `site_private.customer_data_vault`, com protocolo e data, e só então tira os
> dados das tabelas em uso. Onde este roteiro diz "anonimiza", "remove" ou "apaga", leia "tira de
> uso": a cópia fica no cofre.

## Pré-condições

- [ ] Identidade do solicitante confirmada como titular dos dados (mesmo e-mail/telefone
      usado na submissão do orçamento/contato) — nunca execute com base só no que o
      solicitante alega, sem confirmar contra o canal original de contato.
- [ ] Acesso ao Studio do projeto `xlzmclcjdncjfdrjxclt` (SQL Editor roda autenticado
      como `service_role` por padrão) ou a uma conexão direta com esse papel.
- [ ] Prazo de resposta combinado com jurídico/atendimento — a LGPD não fixa um prazo
      único para todo pedido de eliminação; trate como urgente e registre a data do
      pedido junto à evidência abaixo para o time de atendimento controlar o prazo.

## 1. Executar o apagamento

```sql
select public.erase_customer_data('email-do-titular@exemplo.com');
```

A função, criada em `20260916200000_add_customer_data_erasure.sql` e redefinida por
último em `20261227060000_bloqueio_do_titular.sql` (passando por
`20261226211000_add_kit_box_and_message_to_quote_items.sql`,
último em `20261218082000_add_kit_box_and_message_to_quote_items.sql` (passando por
`20260923120000_audit_security_reliability_hardening.sql`,
`20261117030000_complete_customer_data_erasure.sql`,
`20261121110000_add_titular_lgpd_rights_rpcs.sql`,
`20261122070000_add_customer_message_events.sql`,
`20261201113800_erasure_audit_cleanup_and_event.sql`,
`20261202140000_erasure_quote_backlog_via_core.sql` e
`20261212000000_add_brand_studio_tables.sql`):

- Devolve `protocol` e `blockedAt`: informe os dois ao titular.
- É idempotente — repetir sem dado novo devolve o mesmo protocolo. Se a pessoa voltou a usar o site
  depois, o dado novo ganha outro protocolo; `erased_customer_identities.protocols` guarda todos.
- Normaliza o e-mail internamente (`site_private.normalize_email`) — não precisa
  garantir maiúsculas/minúsculas ou espaços antes de chamar.
- Anonimiza `quote_requests` e `contact_requests`, inclusive notas e texto livre —
  em `quote_requests`, também o texto livre de `request_metadata` (nome da ação do
  briefing e ocasião da campanha).
- Anonimiza o nome de kit digitado pelo cliente (`quote_items.kit_name_snapshot`), as
  mensagens de ajuste (`quote_adjustment_requests`) e as mensagens que a equipe escreveu
  ao cliente na linha do tempo (`quote_request_events` do tipo `message`).
- Tira da fila, no ato, as entregas de notificação do pedido, do contato e do
  ajuste, sempre pelo núcleo `site_private.cancel_ineligible_notification_backlog`:
  cancela `pending`, `failed` e `processing` **com o lease já vencido**, e grava
  a trilha em `admin_audit_log` com o motivo "apagamento a pedido do titular".
  **Duas entregas ficam de fora de propósito** (envio incerto, para reconciliação):
  a que está em `processing` com lease vivo e a que tem
  `last_error_code = 'whatsapp_dispatch_started'` sem `provider_message_id` — nelas
  a mensagem pode ter saído de verdade, e cancelar apagaria o único rastro disso.
  Nenhuma delas é reenviada: a reivindicação recusa pedido anonimizado.
- Remove a conta de `auth.users`; sessões, perfil, seleções, anexos e pedidos de ajuste
  ligados à conta desaparecem pelas FKs. O protocolo não identificável do pedido é
  preservado como evidência operacional.
- Registra somente o SHA-256 do e-mail em `erased_customer_identities`, impedindo que
  uma nova conta com o mesmo e-mail reivindique novamente o histórico apagado.
- Apaga (`delete`) as linhas de `proposal_documents` associadas.
- **Não remove nenhum arquivo.** Os caminhos entram em `storage_deletion_queue`, que só anda se a
  limpeza automática for ligada (`site_private.apagamento_automatico_ligado()`), e
  `storagePathsToRemove` volta sempre vazio. Não apague arquivo à mão no Storage.

## 2. Abrir ou desfazer um bloqueio (só o administrador do banco)

O cofre não é alcançado pela API, pelo painel nem pela chave de serviço. Abra sempre pela função:
ela exige o seu nome e o motivo, e registra a abertura em `site_private.pii_read_audit_log`.

```sql
select * from site_private.open_customer_vault('Seu nome', 'motivo do acesso', 'BL261227-0A1B2C3D');
-- O que uma conta excluiu por conta própria (revista, kit, arquivo), pelo id dela:
select * from site_private.open_customer_vault('Seu nome', 'motivo do acesso', null, 'id-da-conta');
-- Quem abriu o cofre, quando e por quê:
select occurred_at, performed_by, filter, row_count from site_private.pii_read_audit_log
where table_name = 'customer_data_vault' order by occurred_at desc;
```

Consulta direta à tabela não deixa esse registro; não use. Isso vale também para os papéis de
leitura geral do Supabase (`supabase_read_only_user`, usado pela consulta de leitura, e
`supabase_etl_admin`): eles alcançam a tabela. O cofre não é cifrado de propósito, porque um backup
restaurado sem a chave perderia os dados. A linha de menor `id` de cada registro,
dentro do protocolo, é o estado original. Desfazer é pedido do titular ou ordem do jurídico:
devolva as linhas com um roteiro ensaiado em banco descartável, nunca à mão em produção.

O roteiro de desfazer precisa cumprir:

- Mais de um protocolo da mesma pessoa: do mais novo para o mais antigo.
- Quem já tinha um pedido anterior ao cofre volta a ele, com a data de antes (linha
  `erased_customer_identities` do protocolo). A data decide quais pedidos a pessoa pode reaver.
  Trocar a data dispara `erased_identity_shared_selections`, que revoga os links da pessoa fora do
  cofre: pare só esse gatilho durante a troca e religue em seguida.
- A pessoa já abriu outra conta com o mesmo e-mail: devolva para essa conta só se o e-mail dela
  estiver confirmado, sem trocar o que ela já tem lá. Acesso de operador do painel não se transfere:
  cadastre de novo.
- Tire da `storage_deletion_queue` os arquivos devolvidos. Sem isso, a limpeza, se um dia for
  ligada, apaga arquivo de quem já foi desbloqueado.

## 3. Verificação

```sql
-- Não deve existir conta Auth/perfil com o e-mail original.
select count(*) from auth.users
where lower(email) = site_private.normalize_email('email-do-titular@exemplo.com');
-- Esperado: 0.

select count(*) from site_private.proposal_documents pd
join site_private.quote_requests qr on qr.id = pd.quote_request_id
where qr.email = site_private.normalize_email('email-do-titular@exemplo.com');
-- Esperado: 0.
```

## 4. Comunicação e evidência

A tombstone registra o atendimento sem conservar o e-mail em claro, mas não substitui
o ticket jurídico/operacional. Guarde, fora do banco, como evidência de atendimento:

- Data e canal do pedido original.
- E-mail do titular (o dado, não o pedido em si, para permitir auditoria futura).
- Saída completa do passo 1 (contagens afetadas).
- Protocolo do bloqueio.
- Resposta enviada ao titular confirmando o atendimento.

## O que a redefinição de 01/12/2026 acrescentou (MG5 e D10)

- **Linha do tempo do pedido (D10):** cada pedido anonimizado nesta chamada ganha um
  evento `data_erased`, `audience = 'internal'`, sem autor e sem descrição. Repetir a
  chamada não duplica o evento. O titular não vê: `get_my_quote_request` só devolve
  `audience = 'customer'`.
- **Trilha comercial (MG5):** a resposta do operador ao ajuste já saía da linha do
  tempo, mas a cópia integral sobrevivia em `commercial_audit_log.detail.response`.
  Agora esse valor também vira o marcador; as demais chaves do `detail` continuam.
- **Fila de notificação (MG5):** as entregas de contato e de ajuste saem da fila no
  ato, por `site_private.cancel_ineligible_notification_backlog`. Entregas em
  `processing` com lease vivo e `whatsapp_dispatch_started` ficam para a reconciliação,
  como antes.
- **Pedidos já anonimizados antes de 01/12:** a migration
  `20261201142500_erase_past_commercial_audit_responses.sql` fez a limpeza retroativa
  do `detail.response` uma única vez. Não precisa rodar nada à mão.

## Ensaiado em

Banco local, 23/09/2026, com 28 contratos na época. Hoje
`site-supabase/supabase/tests/database/customer_data_erasure.test.sql` declara
`plan(70)`: idempotência, texto livre (inclusive metadados, nome do kit e o
recado que vai dentro da caixa — Z-174), Auth/perfil,
tombstone, entregas canceladas, dois buckets, bloqueio de nova reivindicação,
evento `data_erased` na linha do tempo e limpeza da resposta do operador na trilha
comercial; o
apagamento das mensagens da linha do tempo fica em `customer_message_events.test.sql`.
Os dois rodam em toda PR no check obrigatório `Migrations and pgTAP` (`database.yml`),
junto com o resto da suíte pgTAP.
