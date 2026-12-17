-- Z-203: medir abertura da revista por link. open_count e cumulativo (desde a
-- criacao) e last_open_at so diz a ultima abertura, entao nenhum dos dois
-- responde "quantas aberturas nos ultimos 7 dias" - o criterio da linha de base.
-- open_days guarda, por dia (America/Sao_Paulo), quantas aberturas o link teve:
-- a serie fica pronta sem tabela nova, sem evento por abertura e sem dado
-- pessoal (o token da revista nao identifica quem abriu).
--
-- Regras:
--   * so increment_magazine_open escreve;
--   * mesmo dia incrementa o contador do dia (open_count segue igual ao total);
--   * revista arquivada continua sem contar, igual a open_count;
--   * funcao mantem assinatura, security definer e permissoes anteriores.

alter table site_private.customer_magazines
  add column if not exists open_days jsonb not null default '{}'::jsonb;

comment on column site_private.customer_magazines.open_days is
  'Aberturas do link por dia (YYYY-MM-DD, America/Sao_Paulo), para medir uso recente; escrito so por increment_magazine_open.';

create or replace function public.increment_magazine_open(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day text := to_char(timezone('America/Sao_Paulo', now()), 'YYYY-MM-DD');
begin
  if length(coalesce(p_token, '')) not between 10 and 160 then
    raise exception using errcode = '22023', message = 'invalid_magazine_token';
  end if;

  update site_private.customer_magazines
  set open_count = open_count + 1,
      last_open_at = now(),
      open_days = jsonb_set(
        coalesce(open_days, '{}'::jsonb),
        array[v_day],
        to_jsonb(coalesce((open_days ->> v_day)::int, 0) + 1),
        true
      ),
      updated_at = now()
  where selection_token = p_token
    and not archived;
end;
$$;

revoke all on function public.increment_magazine_open(text) from public, anon, authenticated;
grant execute on function public.increment_magazine_open(text) to service_role, site_api, anon, authenticated;

comment on function public.increment_magazine_open(text) is
  'Contador de aberturas do link da revista: total (open_count), ultima abertura (last_open_at) '
  'e aberturas por dia em open_days (America/Sao_Paulo), para a linha de base de 7 dias.';
