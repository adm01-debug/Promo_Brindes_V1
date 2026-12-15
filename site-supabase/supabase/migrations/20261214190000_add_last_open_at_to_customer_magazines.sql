-- Z-249: a contagem de aberturas da revista era cumulativa (open_count) e updated_at era
-- reescrito a cada abertura, entao nao havia como responder "quantas revistas foram abertas
-- nos ultimos 7 dias" - a unica data disponivel era a da ultima alteracao, que tambem muda
-- ao arquivar ou renomear. last_open_at guarda o instante da abertura mais recente e isola
-- a metrica de uso do link compartilhado das demais escritas na revista.
--
-- Regras:
--   * a coluna nasce nula (revista nunca aberta) e so increment_magazine_open escreve nela;
--   * revista arquivada continua sem contar abertura, igual a open_count;
--   * a funcao mantem a assinatura e as permissoes anteriores (sem sobrecarga de nome).

alter table site_private.customer_magazines
  add column if not exists last_open_at timestamptz;

comment on column site_private.customer_magazines.last_open_at is
  'Instante da abertura mais recente do link da revista; nulo enquanto ninguem abriu.';

create or replace function public.increment_magazine_open(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if length(coalesce(p_token, '')) not between 10 and 160 then
    raise exception using errcode = '22023', message = 'invalid_magazine_token';
  end if;

  update site_private.customer_magazines
  set open_count = open_count + 1,
      last_open_at = now(),
      updated_at = now()
  where selection_token = p_token
    and not archived;
end;
$$;

revoke all on function public.increment_magazine_open(text) from public, anon, authenticated;
grant execute on function public.increment_magazine_open(text) to service_role, site_api, anon, authenticated;

comment on function public.increment_magazine_open(text) is
  'Incrementa open_count e grava last_open_at na revista via selection_token. '
  'Sem JWT; chamada por api/shared-selections.ts.';
