CREATE OR REPLACE FUNCTION public.check_site_rate_limit(p_key text, p_window interval, p_limit integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_now        timestamptz := now();
  v_window_sec numeric     := extract(epoch from p_window);
  v_new_used   integer;
begin
  if length(coalesce(p_key, '')) not between 1 and 200 then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_key';
  end if;
  if p_limit < 1 or v_window_sec < 1 then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_params';
  end if;

  insert into site_private.site_rate_limits (key, window_start, used, updated_at)
  values (p_key, v_now, 1, v_now)
  on conflict (key) do update
    set
      window_start = case
        when v_now - site_private.site_rate_limits.window_start
             >= make_interval(secs => v_window_sec)
        then v_now
        else site_private.site_rate_limits.window_start
      end,
      used = case
        when v_now - site_private.site_rate_limits.window_start
             >= make_interval(secs => v_window_sec)
        then 1
        else site_private.site_rate_limits.used + 1
      end,
      updated_at = v_now
    where
      v_now - site_private.site_rate_limits.window_start
        >= make_interval(secs => v_window_sec)
      or site_private.site_rate_limits.used < p_limit
  returning used into v_new_used;

  if v_new_used is null then
    return false;
  end if;

  return v_new_used <= p_limit;
end;
$function$
