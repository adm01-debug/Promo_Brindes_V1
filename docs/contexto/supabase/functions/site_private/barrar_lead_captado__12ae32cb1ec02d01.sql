CREATE OR REPLACE FUNCTION site_private.barrar_lead_captado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_lead text;
begin
  select o.ids ->> 'lead_captado_id' into v_lead
    from public.outbox o
   where o.evento_id = new.evento_id and o.tipo = 'lead.captado';
  if not found or site_private.lead_captado_pode_sair(v_lead::uuid) then
    return new;
  end if;
  -- Reenfileirar, reenviar e reservar: a linha fica como estava e a funcao devolve zero.
  if tg_op = 'UPDATE' and new.status in ('pendente', 'enviando') then
    return null;
  end if;
  new.status := 'morto';
  new.reservado_em := null;
  new.ultimo_erro := 'aviso nao pode mais sair';
  return new;
end;
$function$
