CREATE OR REPLACE FUNCTION site_private.keep_customer_row()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
  values (nullif(current_setting('site.titular_block_protocol', true), ''),
    case tg_table_schema when 'site_private' then tg_table_name else tg_table_schema || '.' || tg_table_name end,
    tg_op, to_jsonb(old), auth.uid());
  return null;
end;
$function$
