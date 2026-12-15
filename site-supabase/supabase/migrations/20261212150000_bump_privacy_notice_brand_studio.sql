-- Z-254 (docs/plano-z/05-blocos-I-J-K-L.md): a versao do aviso passa a cobrir
-- o estudio de marca (Z-239) -- finalidade, retencao e como apagar das seis
-- tabelas novas. Mesmo processo D8 da migration 20261209180000: a versao
-- anterior continua aceita por 30 dias depois deste merge, para nao recusar
-- quem ja tinha a pagina antiga aberta.
-- Aditiva e restrita a xlzmclcjdncjfdrjxclt.

-- '2026-12-09' era a versao vigente sem prazo; passa a valer ate 30 dias depois
-- do merge desta migration (2027-01-11). '2026-12-12' e a versao vigente.
update site_private.privacy_notice_versions
   set accepted_until = timestamptz '2027-01-11T00:00:00.000Z'
 where version = '2026-12-09'
   and accepted_until is null;

insert into site_private.privacy_notice_versions (version, accepted_until)
values ('2026-12-12', null)
on conflict (version) do nothing;
