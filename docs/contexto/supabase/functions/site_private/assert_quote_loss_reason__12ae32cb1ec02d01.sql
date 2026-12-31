CREATE OR REPLACE FUNCTION site_private.assert_quote_loss_reason()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_reason text;
begin
  if new.event_type <> 'commercial_outcome' or new.title <> 'Pedido perdido' then
    return new;
  end if;

  if new.description is null or btrim(new.description) = '' then
    raise exception using errcode = '22023', message = 'loss_reason_required';
  end if;

  v_reason := lower(btrim(replace(new.description, 'Motivo da perda:', '')));

  if not exists (
    select 1 from site_private.quote_loss_reasons r
    where r.slug = v_reason and r.is_active
  ) then
    raise exception using errcode = '22023', message = 'loss_reason_not_approved';
  end if;

  new.description := 'Motivo da perda: ' || v_reason;
  return new;
end;
$function$
