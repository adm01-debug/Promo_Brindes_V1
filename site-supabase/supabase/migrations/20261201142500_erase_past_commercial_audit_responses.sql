-- MG5 retroativo (aprovado pelo dono em 01/12/2026): apaga a resposta do
-- operador guardada em commercial_audit_log.detail.response dos pedidos que JÁ
-- foram anonimizados por erase_customer_data antes desta correção.
--
-- A partir de 20261201113800 o apagamento limpa essa chave no ato; os pedidos
-- apagados antes disso continuavam com a cópia integral do texto. Mesmo marcador
-- e mesma regra da função: só a chave 'response' muda, as demais chaves do
-- detail (status, ids, datas) ficam. Pedido apagado = e-mail substituído por
-- titular-<hash>@erased.invalid (20261122070000:169). Idempotente: rodar de
-- novo não altera linha já marcada.
update site_private.commercial_audit_log log set
  detail = log.detail || jsonb_build_object('response', '[apagado a pedido do titular]')
from site_private.quote_requests request
where request.id = log.quote_request_id
  and request.email ~ '^titular-[0-9a-f]{16}@erased\.invalid$'
  and log.detail ? 'response'
  and log.detail ->> 'response' is distinct from '[apagado a pedido do titular]';
