-- Volta do convite do cliente (31/12): reverte as duas migrations de convite, na ordem inversa.
-- Acesso por convite (20261231170000) + convite do administrador (20261231180000).
drop function if exists public.get_customer_invite();
drop table if exists site_private.customer_invites;
drop function if exists public.admin_invite_customer(text, text);
drop function if exists public.admin_list_customer_invites(text, text, integer, integer);
drop function if exists public.admin_mark_customer_invite(uuid, text, text);
