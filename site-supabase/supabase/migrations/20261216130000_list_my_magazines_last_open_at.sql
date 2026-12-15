-- Z-249: a lista da Area do Cliente mostrava aberturas (open_count) mas nao QUANDO a
-- revista foi aberta. updated_at nao serve: muda ao arquivar, renomear ou duplicar.
-- last_open_at, escrito so por increment_magazine_open, isola o uso real do link.
-- A funcao mantem assinatura, security definer e permissoes anteriores.

create or replace function public.list_my_magazines(p_include_archived boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', revista.id,
        'nome', revista.nome,
        'modelo', revista.modelo,
        'openCount', revista.open_count,
        'lastOpenAt', revista.last_open_at,
        'itemCount', jsonb_array_length(revista.items_snapshot),
        'hasLink', revista.selection_token is not null,
        'linkToken', revista.selection_token,
        'branding', revista.branding,
        'archived', revista.archived,
        'createdAt', revista.created_at,
        'updatedAt', revista.updated_at
      )
      order by revista.created_at desc, revista.id
    )
    from site_private.customer_magazines revista
    where revista.owner_id = v_user_id
      and (p_include_archived or not revista.archived)
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.list_my_magazines(boolean) from public, anon, service_role, site_api;
grant execute on function public.list_my_magazines(boolean) to authenticated;

comment on function public.list_my_magazines(boolean) is
  'Z-249: revistas digitais do auth.uid(), da mais nova para a mais antiga, com aberturas do link, '
  'data da abertura mais recente e contagem de itens. Arquivadas ficam fora por padrao. '
  'Exige e-mail confirmado.';