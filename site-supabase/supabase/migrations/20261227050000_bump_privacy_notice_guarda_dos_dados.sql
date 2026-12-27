-- O aviso de privacidade passa a dizer que os dados sao guardados por tempo indeterminado, com
-- acesso restrito, e como pedir exclusao ou bloqueio. Acompanha a pausa da limpeza por prazo
-- (20261226230000): entra depois dela, senao o texto fica adiantado.
-- A versao aceita fica gravada em cada consentimento, por isso texto novo pede versao nova.
-- Mesmo processo D8 da 20261212150000: a anterior continua aceita por 30 dias.
-- Aditiva, reaplicavel e restrita a xlzmclcjdncjfdrjxclt.

update site_private.privacy_notice_versions
   set accepted_until = timestamptz '2027-01-28T00:00:00.000Z'
 where version = '2026-12-12'
   and accepted_until is null;

insert into site_private.privacy_notice_versions (version, accepted_until)
values ('2026-12-27', null)
on conflict (version) do nothing;
