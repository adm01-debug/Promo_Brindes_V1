-- Back-office: consulta de supressão de e-mail pelo operador.
-- Aplicar exclusivamente no Supabase isolado do site: xlzmclcjdncjfdrjxclt.
-- Nunca aplicar no banco canônico de catálogo: doufsxqlfjyuvxuezpln.
--
-- get_site_notification_suppression (20261122050000) só é concedida a site_api e
-- service_role de propósito: o hash do e-mail é calculável por quem conhece o endereço,
-- então liberá-la a qualquer `authenticated` deixaria um cliente logado descobrir
-- devoluções e reclamações de terceiros. O back-office roda no navegador com o JWT do
-- operador (`authenticated`) e não consegue chamá-la. Esta RPC é a porta do operador:
-- a mesma resposta, mas só para quem está na allowlist (assert_site_operator) e com a
-- leitura registrada na trilha de leitura de PII.
--
-- Aditiva: a função existente e os grants dela NÃO mudam.

create or replace function public.lookup_site_notification_suppression(p_email_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_result jsonb;
begin
  -- Operador primeiro: quem não é operador recebe 42501 antes de qualquer validação,
  -- então a função não serve de oráculo de formato nem de existência.
  perform site_private.assert_site_operator();

  -- Reaproveita a consulta original (mesmo jsonb, mesmo 22023
  -- invalid_notification_suppression_input para hash fora de sha256 hex de 64 dígitos).
  v_result := public.get_site_notification_suppression(p_email_hash);

  -- Mesmo padrão das filas do back-office (list_site_contact_requests): uma linha por
  -- consulta, actor_kind 'operador', volume de entregas e filtro sem o hash consultado.
  perform site_private.log_pii_read(
    'notification_deliveries', null, (v_result ->> 'matchedDeliveries')::integer,
    'suppression_lookup', 'operador'
  );

  return v_result;
end;
$fn$;

comment on function public.lookup_site_notification_suppression(text) is
  'Back-office: consulta de supressão por sha256 do e-mail normalizado para operador ativo (42501 nos demais; 22023 para hash inválido). Devolve o mesmo jsonb de get_site_notification_suppression, sem o e-mail em claro, e registra a leitura em pii_read_audit_log.';

revoke all on function public.lookup_site_notification_suppression(text) from public, anon, authenticated;
grant execute on function public.lookup_site_notification_suppression(text) to authenticated, service_role;
