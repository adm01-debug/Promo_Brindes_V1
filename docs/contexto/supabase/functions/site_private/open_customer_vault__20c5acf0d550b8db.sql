CREATE OR REPLACE FUNCTION site_private.open_customer_vault(p_who text, p_reason text, p_protocol text DEFAULT NULL::text, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS SETOF site_private.customer_data_vault
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_rows integer;
begin
  if length(btrim(coalesce(p_who, ''))) < 3 or length(btrim(coalesce(p_reason, ''))) < 10
    or (p_protocol is null) = (p_user_id is null) then
    raise exception using errcode = '22023', message = 'vault_access_requires_who_reason_and_target';
  end if;
  select count(*) into v_rows from site_private.customer_data_vault guardado
   where guardado.protocol = p_protocol or guardado.actor_user_id = p_user_id;
  insert into site_private.pii_read_audit_log (table_name, subject, performed_by, actor_kind, filter, row_count, application_name)
  values ('customer_data_vault', p_user_id, btrim(p_who) || ' (' || session_user || ')', 'operador',
    coalesce('protocolo ' || p_protocol, 'conta') || ' | motivo: ' || btrim(p_reason), v_rows, current_setting('application_name', true));
  return query select * from site_private.customer_data_vault guardado
   where guardado.protocol = p_protocol or guardado.actor_user_id = p_user_id order by guardado.id;
end;
$function$
