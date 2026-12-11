-- MG1 (docs/decisoes/2026-12-01-decisoes-delegadas.md): comentário de
-- finalidade e retenção nas 8 tabelas listadas na decisão, e a correção de
-- descrição do item 5 do D9 (commercial_audit_log não é permanente).
-- Só `comment on table`: não muda dado nem comportamento. Aditiva.
--
-- D9-1 (apagar spam em 30 dias), D9-2 (excluir conta inativa em 24 meses) e
-- D9-4 (apagar trilha de direitos do titular aos 24 meses) dependem do OK do
-- dono, item por item (seção 2a da decisão) — ainda não dado, então nenhum
-- dos dois saiu desta migration: os comentários abaixo descrevem só a
-- retenção que já está em vigor hoje, nunca a que o D9 proporia.

comment on table site_private.quote_requests is
  'Pedido de orçamento (LGPD art. 7º V/IX). Guardado por 24 meses a partir do envio (coluna retention_until); depois é apagado pelo cron de retenção (public.finalize_site_data_retention).';

comment on table site_private.contact_requests is
  'Pedido de contato rápido (LGPD art. 7º V/IX). Guardado por 24 meses a partir do envio (coluna retention_until), no mesmo prazo e pelo mesmo cron do pedido de orçamento.';

comment on table site_private.consent_receipts is
  'Recibo do aceite do aviso de privacidade no envio do pedido. Sem prazo próprio: a FK (on delete cascade) apaga o recibo junto com o pedido de orçamento ou de contato a que pertence.';

comment on table site_private.customer_profiles is
  'Perfil do titular na Área do Cliente (nome e empresa). Sem purga automática por inatividade hoje; sai quando a conta é excluída (FK on delete cascade de auth.users) ou quando o titular pede o apagamento dos seus dados (public.erase_customer_data).';

comment on table site_private.proposal_documents is
  'Proposta publicada para o titular baixar. Sem prazo próprio: a FK (on delete cascade) apaga o registro junto com o pedido de orçamento; o arquivo no Storage segue a mesma rotina do cron de retenção.';

comment on table site_private.quote_adjustment_requests is
  'Pedido de ajuste feito pelo titular autenticado sobre um orçamento. Sem prazo próprio: a FK (on delete cascade) apaga o registro junto com o pedido de orçamento.';

comment on table site_private.quote_request_events is
  'Linha do tempo do pedido (recebido, mudança de status, mensagem, proposta publicada). Sem prazo próprio: a FK (on delete cascade) apaga os eventos junto com o pedido de orçamento.';

comment on table site_private.shared_selections is
  'Link de seleção compartilhada, opaco e revogável. Expira sozinho em até 30 dias (coluna expires_at) ou antes, se revogado.';

-- D9 item 5: a descrição anterior não mencionava retenção, o que podia ler
-- como "permanente". Corrigida: a trilha segue a retenção do pedido via FK
-- (on delete cascade), tanto para quote_request_id quanto para
-- contact_request_id (20261122030000:63-74; 20261201120719:16-18).
comment on table site_private.commercial_audit_log is
  'Trilha append-only das escritas feitas pelo back-office (F-03): quem mudou o quê e quando. Não é permanente: a FK (on delete cascade, em quote_request_id e em contact_request_id) apaga a linha junto com o pedido a que pertence, ao vencer a retenção dele. Sem policy para anon/authenticated; leitura só por service_role.';
