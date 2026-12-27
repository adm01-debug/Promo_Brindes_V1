CREATE OR REPLACE FUNCTION site_private.lead_captado_republicar(p_limite integer DEFAULT 500)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r record;
  v_dados jsonb;
  v_id text;
  v_n int := 0;
begin
  if p_limite is null or p_limite < 1 then
    raise exception 'limite_invalido' using errcode = '22023';
  end if;
  -- Sem destino ativo cada tentativa so criaria outra linha de falha.
  if not exists (
    select 1 from public.evento_destinos d
     where d.ativo and ('lead.captado' = any (d.tipos) or '*' = any (d.tipos))
  ) then
    return 0;
  end if;
  for r in
    select f.id, f.chave_negocio, (f.ids ->> 'lead_captado_id')::uuid as lead
      from public.evento_publicacao_falha f
     where f.tipo = 'lead.captado' and f.republicado_em is null
       and f.ids ? 'lead_captado_id'
       and (f.motivo = 'sem_destino' or f.motivo like 'erro_ao_publicar:%')
     order by f.id
     limit p_limite
       for update of f skip locked
  loop
    begin
      v_dados := site_private.lead_captado_montar(r.lead);
      if v_dados is null then
        update public.evento_publicacao_falha set motivo = 'retido: aviso nao pode mais sair' where id = r.id;
        continue;
      end if;
      v_id := public.eventos_publicar('lead.captado', 'site', v_dados,
        jsonb_build_object('lead_captado_id', r.lead::text), r.chave_negocio, 1);
      update public.evento_publicacao_falha set republicado_em = now(), evento_id = v_id::uuid where id = r.id;
      v_n := v_n + 1;
    exception when others then
      update public.evento_publicacao_falha set motivo = 'erro_ao_publicar:' || sqlstate where id = r.id;
    end;
  end loop;
  return v_n;
end;
$function$
