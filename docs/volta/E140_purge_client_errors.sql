-- VOLTA EM ARQUIVO - NAO APLICADO
--
-- Guarda o que a E140 tinha e foi retirado por ordem do dono (30/12/2026,
-- mural linha 4030): a tabela `site_private.client_errors` guarda tudo para
-- sempre, nada apaga erro velho. Este arquivo existe para que ninguem perca a
-- funcao que apagava, caso a regra mude.
--
-- Nao esta em `migrations/`, entao `supabase db reset`, `db push` e o ensaio
-- do CI NAO a aplicam. Para voltar a ter a limpeza automatica:
--   1. mover este conteudo para uma migration nova com data posterior;
--   2. decidir a janela de retencao com o dono (o padrao era 90 dias);
--   3. ajustar o pgTAP, que hoje afirma que `purge_client_errors` NAO existe.
--
-- Estado que este arquivo reconstroi (era o da migration
-- 20261229200000_client_errors.sql antes do commit b197e67e7):
--   * funcao `site_private.purge_client_errors(integer default 90)`;
--   * `revoke all` de public/anon/authenticated;
--   * `grant execute` para `site_api` e `service_role`;
--   * chamada `perform site_private.purge_client_errors(90)` no fim de
--     `public.record_site_client_errors(jsonb)`.

begin;

create or replace function site_private.purge_client_errors(dias integer default 90)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, site_private
as $$
declare
  apagados bigint;
begin
  if dias is null or dias < 1 or dias > 3650 then
    raise exception 'janela de retencao invalida: %', dias using errcode = '22023';
  end if;
  delete from site_private.client_errors c
   where c.occurred_at < now() - make_interval(days => dias);
  get diagnostics apagados = row_count;
  return apagados;
end;
$$;

comment on function site_private.purge_client_errors(integer) is
  'Apaga erros do cliente mais antigos que a janela (padrao 90 dias) e devolve quantos sairam.';

revoke all on function site_private.purge_client_errors(integer)
  from public, anon, authenticated;
grant execute on function site_private.purge_client_errors(integer)
  to site_api, service_role;

-- A chamada, como estava no fim de `record_site_client_errors`, logo antes de
-- `return entrada;`:
--
--   perform site_private.purge_client_errors(90);

commit;