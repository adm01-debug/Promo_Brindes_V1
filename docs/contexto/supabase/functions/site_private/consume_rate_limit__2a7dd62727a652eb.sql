CREATE OR REPLACE FUNCTION site_private.consume_rate_limit(p_request_kind text, p_identifier_hash text, p_limit integer, p_window interval)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare v_count integer;
begin
  if p_request_kind not in (
      'quote', 'contact', 'quote_preflight', 'contact_preflight', 'adjustment',
      'briefing_asset_verification', 'proposal_download', 'approval_event'
    )
    or p_identifier_hash !~ '^[0-9a-f]{64}$'
    or p_limit < 1 or p_window <= interval '0 seconds' then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_input';
  end if;
  insert into site_private.rate_limit_buckets as bucket (
    request_kind, identifier_hash, window_started_at, request_count, updated_at
  ) values (p_request_kind, p_identifier_hash, now(), 1, now())
  on conflict (request_kind, identifier_hash) do update set
    request_count = case when bucket.window_started_at <= now() - p_window then 1 else bucket.request_count + 1 end,
    window_started_at = case when bucket.window_started_at <= now() - p_window then now() else bucket.window_started_at end,
    updated_at = now()
  returning request_count into v_count;
  if v_count > p_limit then
    raise exception using errcode = 'P0001', message = 'rate_limit_exceeded';
  end if;
end;
$function$
