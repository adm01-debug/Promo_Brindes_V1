-- Volta da mudanca 20261230235900 (motivos de perda aprovados).
--
-- GUARD (ordem do coordenador, 31/12): a volta nao derruba a tabela se algum
--        pedido ja registrou perda com motivo aprovado. Apagar a tabela nesse
--        caso deixaria o historico de perda sem a lista que o explica, e o
--        motivo gravado nos eventos viraria texto solto. Nesse caso a volta
--        aborta e pede decisao humana; o operador pode desativar a trava sem
--        apagar nada com o comando indicado na mensagem.

-- Sem transacao, o RAISE abaixo abortaria so o bloco e os DROP do fim
-- derrubariam a tabela mesmo com motivo em uso (mural 9225).
begin;

do $$
declare
  v_em_uso integer;
begin
  if to_regclass('site_private.quote_request_events') is not null
     and to_regclass('site_private.quote_loss_reasons') is not null then
    select count(*) into v_em_uso
      from site_private.quote_request_events e
      join site_private.quote_loss_reasons r
        on lower(btrim(replace(coalesce(e.description, ''), 'Motivo da perda:', ''))) = r.slug
     where e.event_type = 'commercial_outcome';

    if v_em_uso > 0 then
      raise exception
        'quote_loss_reasons_em_uso: % pedido(s) ja registraram perda com motivo aprovado; a volta nao apaga a tabela. Para desligar a trava sem perder o historico, rode: alter table site_private.quote_loss_reasons disable trigger user; -- ou desative o gatilho quote_request_events_loss_reason',
        v_em_uso;
    end if;
  end if;
end
$$;

drop trigger if exists quote_request_events_loss_reason on site_private.quote_request_events;
drop function if exists site_private.assert_quote_loss_reason();
drop policy if exists quote_loss_reasons_read on site_private.quote_loss_reasons;
drop table if exists site_private.quote_loss_reasons;

commit;
