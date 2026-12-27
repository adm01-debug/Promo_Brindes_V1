CREATE OR REPLACE FUNCTION site_private.publicar_lead_captado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
  v_chave text := 'lead:' || new.id::text || ':captado';
  v_dados jsonb;
begin
  begin
    v_dados := site_private.lead_captado_montar(new.id);
    if v_dados is null then
      return null;
    end if;
    perform public.eventos_publicar('lead.captado', 'site', v_dados, v_ids, v_chave, 1);
  exception when others then
    -- O pedido do cliente nunca pode falhar por causa do aviso. A falha fica registrada com o
    -- id do pedido, que basta para site_private.lead_captado_republicar() refazer o aviso.
    raise warning 'lead_captado_nao_publicado: %', sqlstate;
    insert into public.evento_publicacao_falha (tipo, versao, chave_negocio, origem, motivo, dados, ids)
    values ('lead.captado', 1, v_chave, 'site', 'erro_ao_publicar:' || sqlstate, v_dados, v_ids);
  end;
  return null;
end;
$function$
