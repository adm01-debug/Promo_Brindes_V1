CREATE OR REPLACE FUNCTION public.lookup_site_notification_suppression(p_email_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_result jsonb;
begin
  -- Operador primeiro: quem não é operador recebe 42501 antes de qualquer validação,
  -- então a função não serve de oráculo de formato nem de existência.
  perform site_private.assert_site_operator();

  -- Reaproveita a consulta original (mesmo jsonb, mesmo 22023
  -- invalid_notification_suppression_input para hash fora de sha256 hex de 64 dígitos).
  v_result := public.get_site_notification_suppression(p_email_hash);

  -- Mesmo padrão das filas do back-office (list_site_contact_requests): uma linha por
  -- consulta, actor_kind 'operador', volume de entregas e filtro sem o hash consultado.
  perform site_private.log_pii_read(
    'notification_deliveries', null, (v_result ->> 'matchedDeliveries')::integer,
    'suppression_lookup', 'operador'
  );

  return v_result;
end;
$function$
