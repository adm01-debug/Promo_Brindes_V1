-- COD-4: os três gatilhos que apagam em cascata os dados do titular quando o
-- perfil é anonimizado nunca tiveram nenhuma asserção pgTAP.
--
-- O que está em jogo: `public.erase_customer_data` anonimiza
-- `customer_profiles.verified_email` para `titular-<hash>@erased.invalid`, e é
-- ESSA transição que dispara a exclusão das seleções salvas, dos favoritos de
-- data comemorativa e dos anexos de briefing do titular. Se um dos três
-- gatilhos parar de existir — removido numa migration, ou com a expressão do
-- e-mail alterada — o apagamento a pedido do titular passa a deixar esses dados
-- no banco, e nada reprova: as três tabelas não aparecem no retorno da função,
-- e nenhum teste olhava para elas.
--
-- Arquivo separado de customer_data_erasure.test.sql de propósito: aquele cobre
-- o corpo da função de apagamento, este cobre os gatilhos das três tabelas que
-- a função não toca diretamente.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(14);

-- 1. Os três gatilhos existem, na tabela e na coluna certas.
select has_trigger('site_private', 'customer_profiles', 'customer_profile_selection_erasure',
  'anonimizar o perfil dispara a exclusão das seleções salvas');
select has_trigger('site_private', 'customer_profiles', 'customer_profile_asset_erasure',
  'anonimizar o perfil dispara a exclusão dos anexos de briefing');
select has_trigger('site_private', 'customer_profiles', 'customer_profile_occasion_favorite_erasure',
  'anonimizar o perfil dispara a exclusão dos favoritos de data');

-- Os três têm de continuar declarados como AFTER UPDATE OF verified_email. A
-- guarda contra apagar dado por engano está dentro da função (a expressão do
-- e-mail apagado), mas manter o gatilho estreito é o que evita rodá-lo em toda
-- correção de nome ou empresa do perfil. Validado contra Postgres 16: este
-- predicado aceita só AFTER UPDATE OF <coluna> por linha, e recusa BEFORE, por
-- comando, e UPDATE sem lista de coluna.
select is(
  (select count(*) from pg_catalog.pg_trigger trigger
   where trigger.tgrelid = 'site_private.customer_profiles'::regclass
     and trigger.tgname in ('customer_profile_selection_erasure', 'customer_profile_asset_erasure', 'customer_profile_occasion_favorite_erasure')
     and not trigger.tgisinternal
     -- 16 = AFTER ROW UPDATE no tgtype do Postgres (ROW | UPDATE | AFTER)
     and (trigger.tgtype & 1) = 1      -- ROW, não STATEMENT
     and (trigger.tgtype & 2) = 0      -- AFTER, não BEFORE
     and (trigger.tgtype & 16) = 16    -- UPDATE
     and (trigger.tgtype & 64) = 0     -- não INSTEAD OF
     and trigger.tgattr::int2[] @> array[
       (select attnum from pg_catalog.pg_attribute
        where attrelid = 'site_private.customer_profiles'::regclass and attname = 'verified_email')
     ]::int2[]),
  3::bigint,
  'os três são AFTER UPDATE OF verified_email, por linha');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', 'dadadada-dada-4ada-8ada-dadadadadada',
   'authenticated', 'authenticated', 'cascata-apaga@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb',
   'authenticated', 'authenticated', 'cascata-fica@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

insert into site_private.customer_profiles (user_id, verified_email, display_name) values
  ('dadadada-dada-4ada-8ada-dadadadadada', 'cascata-apaga@example.test', 'Titular que apaga'),
  ('cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb', 'cascata-fica@example.test', 'Titular que fica');

-- Dados dos DOIS titulares: o teste precisa provar que o gatilho apaga só os do
-- titular anonimizado, não os do vizinho.
insert into site_private.customer_selections (customer_user_id, title, product_references) values
  ('dadadada-dada-4ada-8ada-dadadadadada', 'Campanha de fim de ano', '[]'::jsonb),
  ('cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb', 'Seleção do vizinho', '[]'::jsonb);

insert into site_private.customer_occasion_favorites (customer_user_id, occasion_id) values
  ('dadadada-dada-4ada-8ada-dadadadadada', 'natal'),
  ('cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb', 'dia-das-maes');

insert into site_private.customer_briefing_assets (
  customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
) values
  ('dadadada-dada-4ada-8ada-dadadadadada', 'logo', 'logo.png',
   'dadadada-dada-4ada-8ada-dadadadadada/11111111-1111-4111-8111-111111111111-logo.png', 'image/png', 2048),
  ('cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb', 'logo', 'logo-vizinho.png',
   'cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb/22222222-2222-4222-8222-222222222222-logo.png', 'image/png', 2048);

-- 2. Troca de e-mail que NÃO é anonimização não apaga nada. Sem esta asserção,
-- um gatilho que ignorasse a expressão passaria e apagaria dado a cada
-- correção de e-mail.
update site_private.customer_profiles
set verified_email = 'cascata-apaga-novo@example.test'
where user_id = 'dadadada-dada-4ada-8ada-dadadadadada';

select is((select count(*) from site_private.customer_selections
  where customer_user_id = 'dadadada-dada-4ada-8ada-dadadadadada'), 1::bigint,
  'trocar o e-mail por outro válido não apaga a seleção salva');
select is((select count(*) from site_private.customer_occasion_favorites
  where customer_user_id = 'dadadada-dada-4ada-8ada-dadadadadada'), 1::bigint,
  'trocar o e-mail por outro válido não apaga o favorito');
select is((select count(*) from site_private.customer_briefing_assets
  where customer_user_id = 'dadadada-dada-4ada-8ada-dadadadadada'), 1::bigint,
  'trocar o e-mail por outro válido não apaga o anexo');

-- 3. A anonimização apaga os três, do titular certo.
update site_private.customer_profiles
set verified_email = 'titular-aaaabbbbccccdddd@erased.invalid'
where user_id = 'dadadada-dada-4ada-8ada-dadadadadada';

select is((select count(*) from site_private.customer_selections
  where customer_user_id = 'dadadada-dada-4ada-8ada-dadadadadada'), 0::bigint,
  'anonimizar o perfil apaga as seleções salvas do titular');
select is((select count(*) from site_private.customer_occasion_favorites
  where customer_user_id = 'dadadada-dada-4ada-8ada-dadadadadada'), 0::bigint,
  'anonimizar o perfil apaga os favoritos de data do titular');
select is((select count(*) from site_private.customer_briefing_assets
  where customer_user_id = 'dadadada-dada-4ada-8ada-dadadadadada'), 0::bigint,
  'anonimizar o perfil apaga os anexos de briefing do titular');

-- 4. O vizinho não perde nada.
select is((select count(*) from site_private.customer_selections
  where customer_user_id = 'cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb'), 1::bigint,
  'a seleção de outro titular sobrevive ao apagamento do primeiro');
select is((select count(*) from site_private.customer_occasion_favorites
  where customer_user_id = 'cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb'), 1::bigint,
  'o favorito de outro titular sobrevive');
select is((select count(*) from site_private.customer_briefing_assets
  where customer_user_id = 'cbcbcbcb-cbcb-4bcb-8bcb-cbcbcbcbcbcb'), 1::bigint,
  'o anexo de outro titular sobrevive');

-- 5. Idempotência: anonimizar de novo (o e-mail já está no formato apagado) não
-- estoura e não mexe no vizinho.
select lives_ok(
  $$update site_private.customer_profiles
    set verified_email = 'titular-aaaabbbbccccdddd@erased.invalid'
    where user_id = 'dadadada-dada-4ada-8ada-dadadadadada'$$,
  'reanonimizar o mesmo perfil não falha');

select * from finish();
rollback;
