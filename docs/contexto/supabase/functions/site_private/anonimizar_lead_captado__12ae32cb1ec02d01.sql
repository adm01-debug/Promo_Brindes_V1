CREATE OR REPLACE FUNCTION site_private.anonimizar_lead_captado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
begin
  perform site_private.segurar_lead_captado(new.id, 'apagado a pedido do titular');
  update public.evento_publicacao_falha f
     set dados = null
   where f.tipo = 'lead.captado' and f.ids @> v_ids and f.dados is not null;
  update public.outbox o
     set dados = o.dados - array['nome', 'empresa', 'telefone', 'email', 'cidade']
   where o.tipo = 'lead.captado' and o.ids @> v_ids;
  return null;
end;
$function$
