-- MG8 (decisões delegadas de 01/12/2026): o detalhe do orçamento no portal passa
-- a devolver os anexos (logo e referência) que o próprio titular enviou naquele
-- pedido, para ele rever o que mandou.
--
-- Corpo de get_my_quote_request copiado da definição viva (20261122110000),
-- inclusive o perform site_private.log_pii_read('quote_requests', v_user_id);
-- só acrescenta v_assets e a chave 'assets'.
--
-- Filtros da lista:
--   * quote_request_id = pedido resolvido e customer_user_id = auth.uid():
--     só o dono, só aquele pedido;
--   * expires_at > now(): ao vincular, o anexo herda retention_until do pedido
--     (20261006134751), então o filtro segue a retenção;
--   * verified_at is not null (objeção ao MG8): reserva que nunca terminou o
--     upload, ou linha anterior à inspeção (20260922220000), não pode virar um
--     botão de download para um objeto que talvez nem exista no Storage.
--
-- 'path' é o mesmo que list_my_briefing_assets já entrega ao dono; o download usa
-- signed URL no bucket privado, que a policy customer_briefing_assets_select_own
-- restringe ao dono. Sem URL pública e sem dado do operador.
create or replace function public.get_my_quote_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_request site_private.quote_requests%rowtype;
  v_items jsonb;
  v_events jsonb;
  v_proposals jsonb;
  v_assets jsonb;
begin
  if v_user_id is null then raise exception using errcode = '42501', message = 'authentication_required'; end if;
  select * into v_request from site_private.quote_requests request
  where request.id = p_request_id and request.customer_user_id = v_user_id and request.status <> 'spam';
  if not found then return null; end if;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'key', item.item_key, 'productId', item.source_product_id, 'slug', item.product_slug,
    'name', item.product_name_snapshot, 'sku', item.sku_snapshot, 'imageUrl', item.image_url_snapshot,
    'quantity', item.quantity, 'minQuantity', item.minimum_quantity_snapshot, 'variantId', item.variant_id_snapshot,
    'colorName', item.color_name_snapshot, 'colorHex', item.color_hex_snapshot,
    'decisionGroup', item.decision_group_snapshot, 'kitGroupId', item.kit_group_id,
    'kitName', item.kit_name_snapshot, 'kitQuantity', item.kit_quantity_snapshot,
    'unitsPerKit', item.units_per_kit_snapshot
  )) order by item.position), '[]'::jsonb) into v_items
  from site_private.quote_items item where item.quote_request_id = v_request.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', event.id, 'type', event.event_type, 'status', event.status, 'title', event.title,
    'description', event.description, 'createdAt', event.created_at
  ) order by event.sequence desc), '[]'::jsonb) into v_events
  from site_private.quote_request_events event where event.quote_request_id = v_request.id and event.audience = 'customer';

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', proposal.id, 'version', proposal.version, 'title', proposal.title, 'validUntil', proposal.valid_until,
    'publishedAt', proposal.published_at, 'isCurrent', proposal.superseded_at is null
  ) order by proposal.version desc), '[]'::jsonb) into v_proposals
  from site_private.proposal_documents proposal where proposal.quote_request_id = v_request.id and proposal.published_at is not null;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', asset.id, 'kind', asset.kind, 'name', asset.original_name,
    'mimeType', asset.mime_type, 'sizeBytes', asset.size_bytes,
    'createdAt', asset.created_at, 'expiresAt', asset.expires_at, 'path', asset.storage_path
  ) order by asset.created_at, asset.id), '[]'::jsonb) into v_assets
  from site_private.customer_briefing_assets asset
  where asset.quote_request_id = v_request.id
    and asset.customer_user_id = v_user_id
    and asset.expires_at > now()
    and asset.verified_at is not null;

  perform site_private.log_pii_read('quote_requests', v_user_id);

  return jsonb_build_object(
    'id', v_request.id, 'protocol', v_request.protocol, 'status', v_request.status,
    'createdAt', v_request.created_at, 'submittedAt', v_request.client_submitted_at, 'company', v_request.company,
    'contactName', v_request.contact_name, 'email', v_request.email, 'phone', v_request.phone, 'city', v_request.city,
    'desiredDeadline', v_request.desired_deadline, 'notes', v_request.notes,
    'campaign', v_request.request_metadata -> 'campaign', 'briefing', v_request.request_metadata -> 'briefing',
    'items', v_items, 'events', v_events, 'proposals', v_proposals, 'assets', v_assets
  );
end;
$$;

revoke all on function public.get_my_quote_request(uuid) from public, anon;
grant execute on function public.get_my_quote_request(uuid) to authenticated, service_role;
