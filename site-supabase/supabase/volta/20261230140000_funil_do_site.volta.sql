-- Volta de 20261230140000_funil_do_site (E140).
-- A funcao so le: nada e apagado. Se alguem ja estiver usando o retrato do funil,
-- a volta recusa em vez de derrubar a tela de quem le.
begin;

do $$
begin
  if to_regprocedure('public.site_funnel(integer)') is null then
    return;
  end if;
  drop function if exists public.site_funnel(integer);
end
$$;

commit;
