-- Volta da mudanca 20261231200000 (retorno ao cliente ao fechar o pedido, E262).
--
-- Desfaz o gatilho e a funcao novos. Nao mexe em dado: os eventos
-- 'Resumo do atendimento' que a mudanca ja tiver gravado na linha do tempo
-- (site_private.quote_request_events) ficam como historico do que o cliente leu.
-- O gatilho anterior (quote_requests_record_customer_event, 20260909180000) nao
-- foi tocado pela mudanca e continua ativo.

begin;

drop trigger if exists quote_requests_resumo_ao_fechar on site_private.quote_requests;
drop function if exists site_private.publicar_resumo_ao_fechar();

commit;
