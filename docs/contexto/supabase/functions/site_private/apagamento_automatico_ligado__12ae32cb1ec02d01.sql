CREATE OR REPLACE FUNCTION site_private.apagamento_automatico_ligado()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ select coalesce(current_setting('site.apagamento_automatico', true), 'off') = 'on' $function$
