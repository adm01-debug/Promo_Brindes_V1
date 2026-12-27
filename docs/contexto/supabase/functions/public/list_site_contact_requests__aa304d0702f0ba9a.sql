CREATE OR REPLACE FUNCTION public.list_site_contact_requests(p_status text DEFAULT NULL::text, p_search text DEFAULT NULL::text, p_limit integer DEFAULT 25, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_status text := nullif(btrim(coalesce(p_status, '')), '');
  v_rows jsonb;
  v_total integer;
begin
  if v_status is not null and v_status not in ('new', 'triaged', 'in_progress', 'closed', 'spam') then
    raise exception using errcode = '22023', message = 'invalid_status_filter';
  end if;

  select count(*) into v_total
  from site_private.contact_requests request
  where (v_status is null or request.status = v_status)
    and (
      v_search is null
      or request.id::text = v_search
      or request.contact_name ilike '%' || v_search || '%'
      or request.email ilike '%' || v_search || '%'
      or request.phone ilike '%' || v_search || '%'
    );

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', page.id,
    'status', page.status,
    'contactName', page.contact_name,
    'email', page.email,
    'phone', page.phone,
    'preferredChannel', page.preferred_channel,
    'message', page.message,
    'pageUrl', page.page_url,
    'createdAt', page.created_at
  ) order by page.created_at desc, page.id), '[]'::jsonb) into v_rows
  from (
    select
      request.id,
      request.status,
      request.contact_name,
      request.email,
      request.phone,
      request.preferred_channel,
      request.message,
      request.page_url,
      request.created_at
    from site_private.contact_requests request
    where (v_status is null or request.status = v_status)
      and (
        v_search is null
        or request.id::text = v_search
        or request.contact_name ilike '%' || v_search || '%'
        or request.email ilike '%' || v_search || '%'
        or request.phone ilike '%' || v_search || '%'
      )
    order by request.created_at desc, request.id
    limit v_limit offset v_offset
  ) page;

  -- Mesmo registro da fila de orçamentos (20261122110000:281): uma linha por chamada,
  -- actor_kind 'operador', volume de linhas e filtro sem o termo buscado.
  perform site_private.log_pii_read('contact_requests', null, jsonb_array_length(v_rows),
    concat_ws(' ', v_status, 'offset=' || v_offset::text, case when v_search is null then null else 'search' end),
    'operador');

  return jsonb_build_object(
    'operator', v_operator.display_name,
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset,
    'rows', v_rows
  );
end;
$function$
