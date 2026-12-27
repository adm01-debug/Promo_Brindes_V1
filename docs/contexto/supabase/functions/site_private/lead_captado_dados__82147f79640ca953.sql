CREATE OR REPLACE FUNCTION site_private.lead_captado_dados(p_captado_em timestamp with time zone, p_nome text, p_empresa text, p_telefone text, p_email text, p_cidade text, p_pagina text, p_campanha text)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  with limpo as (
    -- so digitos com DDD; o 55 do pais sai quando sobra numero brasileiro inteiro.
    select case when d ~ '^55[0-9]{10,11}$' then substr(d, 3) else d end as telefone
    from (select regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g') as d) bruto
  )
  select jsonb_strip_nulls(jsonb_build_object(
    'captado_em', to_char(p_captado_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'origem_sistema', 'site',
    'canal', 'formulario',
    'nome', nullif(btrim(coalesce(p_nome, '')), ''),
    'empresa', nullif(btrim(coalesce(p_empresa, '')), ''),
    'telefone', case when length(limpo.telefone) between 10 and 15 then limpo.telefone end,
    'email', case when length(btrim(coalesce(p_email, ''))) >= 5 then lower(btrim(p_email)) end,
    'cidade', nullif(btrim(coalesce(p_cidade, '')), ''),
    -- So o primeiro pedaco do caminho: o resto pode ter codigo de link compartilhado.
    'campanha', coalesce(
      nullif(btrim(coalesce(p_campanha, '')), ''),
      substring(coalesce(p_pagina, '') from '^(?:https?://[^/?#]+)?(/[a-zA-Z0-9_-]+)')
    )
  ))
  from limpo;
$function$
