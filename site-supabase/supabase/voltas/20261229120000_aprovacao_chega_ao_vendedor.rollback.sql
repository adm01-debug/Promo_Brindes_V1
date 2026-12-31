-- Desfazer da migration 20261229120000_aprovacao_chega_ao_vendedor.sql (Z-218).
-- Nao fica em migrations/: o `supabase db push` e o `db reset` nao a aplicam.
-- Conteudo de partida: o que o proprio cabecalho da migration prescreve.
\set ON_ERROR_STOP on
BEGIN;
revoke all on function public.approval_activity_for_email_hash(text) from authenticated, service_role;
drop function if exists public.approval_activity_for_email_hash(text);
COMMIT;
