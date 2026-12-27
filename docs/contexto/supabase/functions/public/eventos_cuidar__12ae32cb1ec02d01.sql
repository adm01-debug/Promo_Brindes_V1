CREATE OR REPLACE FUNCTION public.eventos_cuidar()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r record;
  v_retidos integer := 0;
  v_republicados integer;
  v_problemas jsonb;
begin
  for r in
    select distinct (o.ids ->> 'lead_captado_id')::uuid as lead
      from public.outbox_entregas e
      join public.outbox o on o.evento_id = e.evento_id
     where o.tipo = 'lead.captado' and e.status in ('pendente', 'erro', 'enviando')
  loop
    if not site_private.lead_captado_pode_sair(r.lead) then
      perform site_private.segurar_lead_captado(r.lead, 'aviso nao pode mais sair');
      v_retidos := v_retidos + 1;
    end if;
  end loop;

  v_republicados := site_private.lead_captado_republicar(50);

  -- Esperar destino nao e problema: e o estado normal ate o outro sistema ficar pronto. Aviso
  -- encerrado de proposito (retirada, spam, apagamento) tambem nao.
  select coalesce(jsonb_agg(to_jsonb(p) order by p.motivo, p.destino), '[]'::jsonb) into v_problemas
    from (
      select 'erro_ao_publicar' as motivo, null::text as destino, count(*) as quantidade, min(f.criado_em) as mais_antiga
        from public.evento_publicacao_falha f
       where f.motivo like 'erro_ao_publicar:%' and f.republicado_em is null
      having count(*) > 0
      union all
      select case e.status when 'morto' then 'entrega_morta' else 'entrega_atrasada' end, e.destino, count(*), min(o.ocorrido_em)
        from public.outbox_entregas e
        join public.outbox o on o.evento_id = e.evento_id
        join public.evento_destinos d on d.nome = e.destino and d.ativo
       where (e.status = 'morto' or (e.status in ('pendente', 'erro', 'enviando') and o.ocorrido_em < now() - interval '1 hour' and e.tentativas > 0))
         and (o.tipo <> 'lead.captado' or site_private.lead_captado_pode_sair((o.ids ->> 'lead_captado_id')::uuid))
       group by 1, 2
    ) p;

  return jsonb_build_object('retidos', v_retidos, 'republicados', v_republicados, 'problemas', v_problemas);
end;
$function$
