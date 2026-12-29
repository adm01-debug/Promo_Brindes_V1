CREATE OR REPLACE FUNCTION site_private.atualizar_lead_captado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
  v_dados jsonb;
begin
  v_dados := site_private.lead_captado_dados(
    new.created_at, new.contact_name, new.company, new.phone, new.email,
    new.city, new.page_url, new.request_metadata #>> '{campaign,occasion,id}'
  );
  update public.evento_publicacao_falha f
     set dados = v_dados
   where f.tipo = 'lead.captado' and f.ids @> v_ids
     and f.republicado_em is null and f.dados is not null;
  -- So o que ainda nao chegou: o conteudo de um aviso entregue e registro do que foi enviado.
  update public.outbox o
     set dados = v_dados
   where o.tipo = 'lead.captado' and o.ids @> v_ids
     and not exists (
       select 1 from public.outbox_entregas e
        where e.evento_id = o.evento_id and e.status = 'entregue');
  return null;
exception when others then
  -- A correcao que a pessoa fez vale mais que o aviso: nunca falha por causa dele.
  raise warning 'lead_captado_nao_atualizado: %', sqlstate;
  return null;
end;
$function$
