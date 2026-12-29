CREATE OR REPLACE FUNCTION public.delete_my_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
begin
  perform pg_advisory_xact_lock(hashtextextended('titular_block:' || site_private.email_hash(v_email), 0));
  -- Registra que o direito foi exercido pela propria pessoa. No segundo clique a conta ja saiu.
  insert into site_private.subject_right_requests (subject_user_id, right_type)
  select conta.id, 'delete' from auth.users conta where conta.id = v_user_id;
  return public.erase_customer_data(v_email, v_user_id);
end;
$function$
