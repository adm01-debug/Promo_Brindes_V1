CREATE OR REPLACE FUNCTION public.approval_activity_for_email_hash(p_email_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_links integer;
  v_eventos jsonb;
begin
  -- Operador primeiro: quem nao e operador recebe 42501 antes de qualquer validacao, entao a
  -- funcao nao serve de oraculo de formato nem de existencia (mesmo recorte de
  -- lookup_site_notification_suppression).
  perform site_private.assert_site_operator();

  if coalesce(p_email_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_approval_email_hash';
  end if;

  select count(*) into v_links
  from site_private.shared_selections selection
  where selection.person_email_sha256 = p_email_hash;

  -- Uma linha por evento, da mais recente para a mais antiga. O token identifica a selecao; o
  -- nome da campanha nao fica no banco (vive so na capa assinada do link), entao nao entra aqui.
  select coalesce(jsonb_agg(jsonb_build_object(
    'acao', event.acao,
    'nome', event.nome_opcional,
    'item', event.item_ref,
    'em', event.created_at,
    'selecao', selection.token
  ) order by event.created_at desc), '[]'::jsonb)
  into v_eventos
  from site_private.shared_selections selection
  join site_private.approval_events event on event.token = selection.token
  where selection.person_email_sha256 = p_email_hash;

  -- Mesma trilha de leitura de PII das outras consultas do back-office: uma linha por consulta,
  -- volume de eventos e nenhum dado em claro (o hash consultado nao entra no filtro).
  perform site_private.log_pii_read(
    'approval_events', null, jsonb_array_length(v_eventos),
    'approval_activity_by_person', 'operador'
  );

  return jsonb_build_object('eventos', v_eventos, 'links', v_links);
end;
$function$
