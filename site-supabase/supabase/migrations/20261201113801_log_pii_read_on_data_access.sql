-- MG3 (docs/decisoes/2026-12-01-decisoes-delegadas.md): get_my_data_access passa
-- a registrar a leitura do perfil na trilha de PII (LGPD art. 37).
--
-- A função devolve display_name e company do titular (dados pessoais) e era a
-- única leitura desse tipo pelo titular fora da trilha: get_my_quote_request,
-- o histórico e export_my_data já registram (20261122110000:158,
-- 20261129110000:127-129). Um registro por chamada; row_count = 1 se o perfil
-- existe e 0 se não existe. As contagens de pedidos, seleções, favoritos e
-- contatos não entram: devolvem só números.
--
-- Cópia de 20261121110000:84-130 (nunca redefinida depois). Únicas mudanças:
-- a variável v_profile_rows e o perform antes do return. Contrato de retorno,
-- grants e comment iguais.

create or replace function public.get_my_data_access()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_display_name text;
  v_company text;
  v_profile_rows integer;
  v_quotes integer;
  v_selections integer;
  v_favorites integer;
  v_contacts integer;
begin
  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'access');

  select profile.display_name, profile.company
    into v_display_name, v_company
  from site_private.customer_profiles profile
  where profile.user_id = v_user_id;
  v_profile_rows := case when found then 1 else 0 end;

  select count(*) into v_quotes
  from site_private.quote_requests request
  where request.customer_user_id = v_user_id and request.status <> 'spam';
  -- Todas as selecoes, inclusive as arquivadas: a exportacao (abaixo) as inclui,
  -- e o relatorio de acesso deve refletir o que esta armazenado para o titular.
  select count(*) into v_selections
  from site_private.customer_selections selection
  where selection.customer_user_id = v_user_id;
  select count(*) into v_favorites
  from site_private.customer_occasion_favorites favorite
  where favorite.customer_user_id = v_user_id;
  select count(*) into v_contacts
  from site_private.contact_requests contact
  where contact.email = v_email and contact.status <> 'spam';

  perform site_private.log_pii_read('customer_profiles', v_user_id, v_profile_rows);

  return jsonb_build_object(
    'profile', jsonb_build_object('displayName', v_display_name, 'company', v_company),
    'counts', jsonb_build_object(
      'quotes', v_quotes, 'selections', v_selections, 'favorites', v_favorites, 'contacts', v_contacts
    )
  );
end;
$$;

revoke all on function public.get_my_data_access() from public, anon;
grant execute on function public.get_my_data_access() to authenticated, service_role;

comment on function public.get_my_data_access() is
  'F-30: confirmacao de tratamento — devolve ao titular autenticado um resumo do que o site guarda sobre ele (perfil e contagens), sem expor registros. Nenhum dado pessoal alem do do proprio titular.';
