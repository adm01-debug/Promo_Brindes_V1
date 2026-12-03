-- A reserva de anexo de briefing nao pode deixar a conta recusar antes da hora
-- depois que o servidor regrava o arquivo limpo (D11/PF-35).
--
-- O que este arquivo prova:
-- 1. o anexo seguinte continua entrando depois da confirmacao;
-- 2. a reserva de novo upload continua valendo no teto de 10 MB por arquivo;
-- 3. a conta fica exatamente com as reservas que couberam;
-- 4. o limite por conta continua valendo para o que sera enviado, nao so para
--    o que ja esta registrado;
-- 5. o anexo confirmado mantem o tamanho do arquivo limpo.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(5);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'ffffffff-ffff-4fff-8fff-ffffffffffff',
  'authenticated', 'authenticated', 'anexo-reserva@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-ffffffffffff","role":"authenticated"}';

-- Quatro fotos de 10 MB reservadas (40 MB). Com a foto 2 saneada para 1 MB, a
-- quinta de 1 MB cabe e a sexta de 5 MB nao.
do $$
begin
  for v_attempt in 1..4 loop
    perform public.create_my_briefing_asset('foto-' || v_attempt || '.jpg', 'image/jpeg', 10485760, 'reference');
  end loop;
end;
$$;

-- A confirmacao do servidor (D11/PF-35) regrava o blob limpo e abate o
-- tamanho registrado. A lib entao chama a reserva de novo para o novo upload.
update site_private.customer_briefing_assets
set size_bytes = 1048576
where id = (select id from site_private.customer_briefing_assets
  where customer_user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  order by created_at, id limit 1);

-- O servidor saneou a foto 2 (10 MB original, 1 MB limpo). A conta fica em
-- 30932992 bytes e a logo de 1 MB cabe; com o codigo antigo ela cobria de novo
-- os 10 MB originais (40932992) e o anexo era recusado aqui.
create temporary table logo as
select public.create_my_briefing_asset('logo-depois.jpg', 'image/jpeg', 1048576, 'logo') as result;
select ok((select result -> 'id' from logo) is not null,
  'os proximos anexos continuam entrando depois da confirmacao (o codigo antigo recusava aqui)');

-- No teto por arquivo, o limite por conta continua valendo para o que sera
-- enviado, nao so para o que ja esta registrado.
select lives_ok(
  $$select public.create_my_briefing_asset('foto-limpa.jpg', 'image/jpeg', 5242880, 'reference') is not null$$,
  'anexo de novo upload no teto de 10 MB por arquivo continua reservado');

select is(
  (select count(*) from site_private.customer_briefing_assets
   where customer_user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'),
  6::bigint,
  'a conta fica com as quatro fotos, a logo nova e a reserva nova');

select is(
  (select sum(size_bytes) from site_private.customer_briefing_assets
   where customer_user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'),
  38797312::bigint,
  'a conta soma o que existe no Storage mais o que a reserva nova vai enviar');

select is(
  (select size_bytes from site_private.customer_briefing_assets
   where id = ((select result from logo) ->> 'id')::uuid),
  1048576,
  'o anexo confirmado mantem o tamanho do arquivo limpo');

select * from finish();
rollback;
