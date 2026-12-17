-- Issue #703: o Security Advisor acusa increment_magazine_open como SECURITY DEFINER
-- executavel por anon. O alerta e verdadeiro e a concessao e desnecessaria.
--
-- Quem grava a abertura e api/_lib/sharedSelections.ts, dentro da funcao serverless,
-- com a chave de servidor (service_role). Nenhum navegador chama o RPC direto:
-- src/lib/magazineOpenDays.ts so formata as datas que list_my_magazines devolve.
-- Com o EXECUTE de anon/authenticated retirado, o alerta zera e o caminho que grava
-- a abertura continua funcionando. A funcao e o grant para service_role/site_api
-- ficam como estao; nada mais e alterado.

revoke execute on function public.increment_magazine_open(text) from public, anon, authenticated;

comment on function public.increment_magazine_open(text) is
  'Incrementa open_count e grava last_open_at na revista via selection_token. '
  'So service_role/site_api (api/_lib/sharedSelections.ts); anon e authenticated nao chamam (issue #703).';