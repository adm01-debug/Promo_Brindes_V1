-- E-188: o recibo de consentimento passa a aparecer no "Baixar meus dados".
-- A coluna site_private.consent_receipts.server_recorded_at e o indice
-- consent_receipts_server_recorded_at_idx existem desde 20260908230000 e nada
-- os lia: a decisao (a) registrada em
-- docs/audits/planejado-x-implementado-20261120/11-plano-correcoes-190-etapas.md:201
-- pedia o instante do servidor "em consulta e exportacao"; so a metade da
-- validacao (api/_lib/contracts.ts) tinha sido feita.
-- Aditiva: so reemite public.export_my_data() com um bloco a mais e com os tres
-- campos de kit da 20261226211000. Nenhuma tabela, coluna, grant ou politica muda.
-- O caminho ja existe (Area do Cliente, "Baixar meus dados") e cada pessoa so
-- recebe o que e dela. Voltar: reaplicar o corpo de export_my_data() que esta em
-- 20261212000000_add_brand_studio_tables.sql.
-- PROIBIDO aplicar no projeto canonico do catalogo: doufsxqlfjyuvxuezpln.

create or replace function public.export_my_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_display_name text;
  v_company text;
  v_quotes jsonb;
  v_selections jsonb;
  v_favorites jsonb;
  v_contacts jsonb;
  v_consents jsonb;
  v_adjustments jsonb;
  v_rights jsonb;
  v_brand_kits jsonb;
  v_kits jsonb;
  v_magazines jsonb;
  v_mockups jsonb;
  v_moments jsonb;
begin
  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'export');

  select profile.display_name, profile.company
    into v_display_name, v_company
  from site_private.customer_profiles profile
  where profile.user_id = v_user_id;

  select coalesce(jsonb_agg(payload order by created_at desc), '[]'::jsonb) into v_quotes
  from (
    select request.created_at, jsonb_build_object(
      'id', request.id, 'protocol', request.protocol,
      'status', request.status, 'createdAt', request.created_at,
      'submittedAt', request.client_submitted_at, 'company', request.company,
      'contactName', request.contact_name, 'email', request.email, 'phone', request.phone,
      'city', request.city, 'desiredDeadline', request.desired_deadline, 'notes', request.notes,
      'retentionUntil', request.retention_until,
      'campaign', request.request_metadata -> 'campaign',
      'briefing', request.request_metadata -> 'briefing',
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'key', item.item_key, 'productId', item.source_product_id, 'slug', item.product_slug,
          'name', item.product_name_snapshot, 'sku', item.sku_snapshot,
          'imageUrl', item.image_url_snapshot, 'quantity', item.quantity,
          'minQuantity', item.minimum_quantity_snapshot, 'variantId', item.variant_id_snapshot,
          'colorName', item.color_name_snapshot, 'colorHex', item.color_hex_snapshot,
          'decisionGroup', item.decision_group_snapshot, 'kitGroupId', item.kit_group_id,
          'kitName', item.kit_name_snapshot, 'kitQuantity', item.kit_quantity_snapshot,
          'unitsPerKit', item.units_per_kit_snapshot,
          -- Z-174: o recado da caixa e texto do titular; vem junto, como `notes`.
          'kitBoxName', item.kit_box_name_snapshot, 'kitMessage', item.kit_message_snapshot,
          'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
        ) order by item.position)
        from site_private.quote_items item
        where item.quote_request_id = request.id
      ), '[]'::jsonb),
      'events', coalesce((
        select jsonb_agg(jsonb_build_object(
          'type', event.event_type, 'status', event.status, 'title', event.title,
          -- O texto da mensagem e dado pessoal vinculado ao titular (F-05): o
          -- botao "Baixar meus dados" precisa entregar o que a linha do tempo
          -- mostra, nao so o titulo generico. Eventos internos continuam fora
          -- pelo filtro de audiencia abaixo.
          'description', event.description,
          'createdAt', event.created_at
        ) order by event.created_at desc)
        from site_private.quote_request_events event
        where event.quote_request_id = request.id and event.audience = 'customer'
      ), '[]'::jsonb),
      'proposals', coalesce((
        select jsonb_agg(jsonb_build_object(
          'version', proposal.version, 'title', proposal.title,
          'validUntil', proposal.valid_until, 'publishedAt', proposal.published_at,
          'isCurrent', proposal.superseded_at is null
        ) order by proposal.version desc)
        from site_private.proposal_documents proposal
        where proposal.quote_request_id = request.id and proposal.published_at is not null
      ), '[]'::jsonb)
    ) as payload
    from site_private.quote_requests request
    where request.customer_user_id = v_user_id and request.status <> 'spam'
  ) quote_payload;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', selection.id, 'title', selection.title, 'references', selection.product_references,
      'campaign', selection.campaign, 'version', selection.version,
      'archivedAt', selection.archived_at, 'createdAt', selection.created_at,
      'updatedAt', selection.updated_at
    ) order by selection.updated_at desc), '[]'::jsonb)
  into v_selections
  from site_private.customer_selections selection
  where selection.customer_user_id = v_user_id;

  select coalesce(jsonb_agg(occasion_id), '[]'::jsonb)
  into v_favorites
  from site_private.customer_occasion_favorites favorite
  where favorite.customer_user_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', contact.id, 'clientRequestId', contact.client_request_id,
      'name', contact.contact_name, 'email', contact.email, 'phone', contact.phone,
      'message', contact.message, 'pageUrl', contact.page_url, 'source', contact.source
    ) order by contact.created_at desc), '[]'::jsonb)
  into v_contacts
  from site_private.contact_requests contact
  where contact.email = v_email and contact.status <> 'spam';

  -- E-188: o recibo de consentimento e dado pessoal do titular e nunca era
  -- entregue a ele. O instante oficial e `server_recorded_at`, o relogio do
  -- servidor: `client_accepted_at` vem do navegador e so e aceito quando
  -- coerente (api/_lib/contracts.ts), entao vai junto apenas como declarado.
  -- A ordem desc em server_recorded_at usa consent_receipts_server_recorded_at_idx.
  select coalesce(jsonb_agg(jsonb_build_object(
      'requestKind', receipt.request_kind, 'purpose', receipt.purpose,
      'noticeVersion', receipt.notice_version, 'accepted', receipt.accepted,
      'recordedAt', receipt.server_recorded_at,
      'declaredAt', receipt.client_accepted_at,
      'quoteRequestId', receipt.quote_request_id,
      'contactRequestId', receipt.contact_request_id
    ) order by receipt.server_recorded_at desc), '[]'::jsonb)
  into v_consents
  from site_private.consent_receipts receipt
  where exists (
      select 1 from site_private.quote_requests request
      where request.id = receipt.quote_request_id
        and request.customer_user_id = v_user_id and request.status <> 'spam'
    )
    or exists (
      select 1 from site_private.contact_requests contact
      where contact.id = receipt.contact_request_id
        and contact.email = v_email and contact.status <> 'spam'
    );

  select coalesce(jsonb_agg(jsonb_build_object(
      'requestId', adjustment.quote_request_id, 'clientRequestId', adjustment.client_request_id,
      'message', adjustment.message, 'createdAt', adjustment.created_at, 'status', adjustment.status
    ) order by adjustment.created_at desc), '[]'::jsonb)
  into v_adjustments
  from site_private.quote_adjustment_requests adjustment
  where adjustment.requested_by = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'rightType', right_request.right_type, 'requestedAt', right_request.requested_at
    ) order by right_request.requested_at desc), '[]'::jsonb)
  into v_rights
  from site_private.subject_right_requests right_request
  where right_request.subject_user_id = v_user_id;

  -- Z-253: o que o titular guardou no estudio tambem e dado dele.
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', kit.id, 'nome', kit.nome, 'cores', kit.cores,
      'logoAssetId', kit.logo_asset_id, 'consentAt', kit.consent_at,
      'createdAt', kit.created_at, 'updatedAt', kit.updated_at
    ) order by kit.created_at desc), '[]'::jsonb)
  into v_brand_kits
  from site_private.customer_brand_kits kit
  where kit.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', kit.id, 'nome', kit.nome, 'identity', kit.identity, 'items', kit.items,
      'box', kit.box, 'mensagem', kit.mensagem, 'archived', kit.archived,
      'createdAt', kit.created_at, 'updatedAt', kit.updated_at
    ) order by kit.created_at desc), '[]'::jsonb)
  into v_kits
  from site_private.customer_kits kit
  where kit.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', magazine.id, 'nome', magazine.nome, 'modelo', magazine.modelo,
      'branding', magazine.branding, 'itemsSnapshot', magazine.items_snapshot,
      'openCount', magazine.open_count, 'archived', magazine.archived,
      'createdAt', magazine.created_at, 'updatedAt', magazine.updated_at
    ) order by magazine.created_at desc), '[]'::jsonb)
  into v_magazines
  from site_private.customer_magazines magazine
  where magazine.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', mockup.id, 'sku', mockup.sku, 'area', mockup.area,
      'logoAssetId', mockup.logo_asset_id, 'imageAssetId', mockup.image_asset_id,
      'createdAt', mockup.created_at
    ) order by mockup.created_at desc), '[]'::jsonb)
  into v_mockups
  from site_private.customer_mockups mockup
  where mockup.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', moment.id, 'titulo', moment.titulo, 'data', moment.data,
      'remindAt', moment.remind_at, 'origem', moment.origem,
      'createdAt', moment.created_at, 'updatedAt', moment.updated_at
    ) order by moment.data asc), '[]'::jsonb)
  into v_moments
  from site_private.customer_moments moment
  where moment.owner_id = v_user_id;

  perform site_private.log_pii_read('quote_requests', v_user_id, jsonb_array_length(v_quotes));
  perform site_private.log_pii_read('contact_requests', v_user_id, jsonb_array_length(v_contacts));
  perform site_private.log_pii_read('consent_receipts', v_user_id, jsonb_array_length(v_consents));
  perform site_private.log_pii_read('subject_right_requests', v_user_id, jsonb_array_length(v_rights));
  perform site_private.log_pii_read('customer_kits', v_user_id, jsonb_array_length(v_kits));
  perform site_private.log_pii_read('customer_brand_kits', v_user_id, jsonb_array_length(v_brand_kits));

  return jsonb_build_object(
    'exportedAt', now(), 'email', v_email,
    'profile', jsonb_build_object('displayName', v_display_name, 'company', v_company),
    'quotes', v_quotes, 'selections', v_selections, 'favorites', v_favorites,
    'contacts', v_contacts, 'adjustments', v_adjustments, 'rights', v_rights,
    'consent', v_consents,
    'brandStudio', jsonb_build_object(
      'brandKits', v_brand_kits, 'kits', v_kits, 'magazines', v_magazines,
      'mockups', v_mockups, 'moments', v_moments
    )
  );
end;
$$;

comment on function public.export_my_data() is
  'Dossie completo do titular (F-30): perfil, orcamentos com itens e eventos, selecoes, favoritos, '
  'contatos, ajustes, direitos exercidos, estudio de marca (Z-253) e, desde E-188, os recibos de '
  'consentimento datados pelo relogio do servidor (server_recorded_at), com o declarado pelo '
  'navegador ao lado. Identidade pelo e-mail confirmado; registra a leitura em log_pii_read.';
