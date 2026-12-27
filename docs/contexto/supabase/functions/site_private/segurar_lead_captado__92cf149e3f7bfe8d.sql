CREATE OR REPLACE FUNCTION site_private.segurar_lead_captado(p_lead uuid, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', p_lead::text);
begin
  update public.evento_publicacao_falha f
     set motivo = 'retido: ' || p_motivo
   where f.tipo = 'lead.captado' and f.ids @> v_ids
     and f.republicado_em is null and f.motivo not like 'retido:%';
  update public.outbox_entregas e
     set status = 'morto',
         -- Reservado: o envio pode ter terminado no mesmo instante. Dizer isso e nao fingir.
         ultimo_erro = p_motivo || case when e.status = 'enviando' then '; envio em curso, pode ter chegado' else '' end,
         reservado_em = null
    from public.outbox o
   where o.evento_id = e.evento_id and o.tipo = 'lead.captado' and o.ids @> v_ids
     and e.status in ('pendente', 'erro', 'enviando');
end;
$function$
