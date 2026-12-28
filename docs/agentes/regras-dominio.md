# Regras de domínio que o código não deixa óbvio — referência para agentes

Ler quando mexer em orçamento/lead, fila de notificação, webhook de provedor, seleção compartilhada ou
retenção de dado.

## O que o site é

Catálogo B2B + pedido de orçamento. **Não** exibe preço, **não** cobra e **não** cria pedido
(`README.md`). O visitante monta uma seleção, descreve o briefing e envia; o comercial responde fora do
site. Qualquer tela que sugira preço, carrinho ou checkout está fora do produto.

## Lead e orçamento

- Entrada: `api/quote-requests.ts` e `api/contact-requests.ts`, com a regra em `api/_lib/leadHandler.ts`.
- Contrato de erro versionado (`X-Contract-Version`): v1 congelada em `tests/fixtures/api/v1/`, v2 com
  `fields[]` e 422. Política e envelope em `docs/CONTRATOS_API.md`; mudar resposta de erro = atualizar os dois testes de contrato.
- Rate limit de preflight no banco: migration `20261001130320_preflight_lead_rate_limit.sql`, teste
  `site-supabase/supabase/tests/database/lead_preflight_rate_limit.test.sql`.
- Protocolo e estados do orçamento são contrato de banco verificado por pgTAP (`quote_protocol`,
  `status_state_machine`, `admin_write_audit`); mudar o fluxo = mudar migration + pgTAP juntos.

## Fila de notificação (a parte que mais morde)

- Outbox no banco isolado: `notification_deliveries`, status `pending` · `processing` · `failed` ·
  `sent` · `cancelled`. Job em `processing` há mais de **10 minutos** volta a ser elegível (lease);
  backoff e política em `20260916110000_add_notification_queue_policy_lease_and_backoff.sql`.
- Consumidor: `api/notifications.ts`, chamado pelo cron da Vercel a cada 15 min (`vercel.json`).
  `BATCH_SIZE = 10`; `OVERALL_TIME_BUDGET_MS = 25_000` + `QUEUE_HEALTH_TIMEOUT_MS = 3_000` +
  alerta operacional precisam caber no `maxDuration: 30` declarado em `vercel.json` — isso é cobrado por
  `tests/api/maxDuration.test.ts`. **Mudar um dos números sem o outro quebra o teste de propósito.**
- Limite de **5 tentativas** antes de `exhausted`, definido e aplicado **no banco**
  (`site_private.notification_policy()`, migration
  `20260916110000_add_notification_queue_policy_lease_and_backoff.sql:50`), não em `api/notifications.ts`;
  sinal de saúde da fila e
  alerta quando há job elegível velho. Calibração registrada em
  `docs/RELATORIO_SOAK_TEST_FILA_20260916.md`; concorrência em `npm run test:queue-concurrency`.
- As rotas de cron (`/api/notifications`, `/api/retention`) só respondem com
  `Authorization: Bearer $CRON_SECRET`, comparado em tempo constante e com **mínimo de 32 caracteres**
  (`api/notifications.ts`). Secret curto = rota recusando tudo.

## Aviso para os outros sistemas (`lead.captado`)

- Todo pedido e todo contato (menos spam) publica `lead.captado@1`, do kit promo-tarefas 0.23.0, na mesma
  transação (`20261226215500_publicar_lead_captado.sql`). Destino: Singu, dono do cadastro de clientes. Falha
  no aviso nunca recusa o pedido.
- O aviso leva só o que reconhece a pessoa. Itens, verba, prazo e observação ficam no site; quem atende abre
  `/admin/orcamentos?pedido=<lead_captado_id>`.
- Só sai enquanto o pedido vale: consentimento de contato retirado, spam ou apagamento do titular encerram o
  aviso guardado, na fila ou em nova tentativa, e nenhum reenvio o reabre
  (`20261227013000_lead_captado_respeita_retirada.sql`). Não desfaça os gatilhos `*_segurar_lead`,
  `*_lead_apagado` e `outbox_entregas_barrar_lead`, nem numa volta. Na fila, `entrega_morta` com motivo de
  retirada é o esperado, não defeito.
- Sem destino ativo nada sai: a tentativa espera em `public.evento_publicacao_falha`. Para ligar: guardar a
  senha do par no cofre do banco como `promo_eventos_hmac_singu` (ou na variável `PROMO_EVENTOS_HMAC_SINGU`),
  `eventos_destino_salvar(...)` e depois `select site_private.lead_captado_republicar()`, que também refaz o
  que falhou ao publicar (`erro_ao_publicar` em `evento_fila_motivos`). Para desligar:
  `eventos_destino_ativar('singu', false)`.
- Quem entrega é `api/_lib/eventosDespachante.ts`, de carona no cron de `/api/commercial-alerts` (5 min). O
  arquivo `20261226215000_promo_eventos.sql` é cópia do kit: não edite, suba de versão.
- Fila: `public.evento_fila_saude` e `public.evento_fila_motivos`.

## Webhooks de provedor

- E-mail: Resend (`api/notification-events-resend.ts`), assinatura Svix verificada com
  `RESEND_WEBHOOK_SECRET`.
- WhatsApp: Cloud API da Meta (`api/notification-events-whatsapp.ts`), `X-Hub-Signature-256` com
  `WHATSAPP_APP_SECRET` e handshake de verificação com `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
- Toda verificação passa por `api/_lib/webhookSignature.ts` (HMAC-SHA256 + `timingSafeEqual`). Comparação
  de segredo fora desse módulo é regressão: o guard `npm run test:timing-safe-secrets` existe para isso.
- Evento de provedor atualiza o outbox só pelos estados permitidos (`sent`, `failed`, `cancelled`) —
  pgTAP `notification_provider_events` e `notification_delivery_status_machine`.

## Seleção compartilhada e retenção

- Link de seleção é **revogável** e expira (`20260911170000_add_revocable_shared_selections.sql`,
  `20260911180000_expand_shared_selection_retention.sql`); prioridade e integridade de anexo em
  `shared_selection_priorities` / `selection_asset_integrity`.
- Retenção **em pausa** (regra do dono: nada é apagado por rotina). O cron diário `/api/retention` às 03:00 UTC
  roda e bate ponto, mas só apaga o arquivo que a própria pessoa excluiu. A trava é
  `site_private.apagamento_automatico_ligado()` (`20261226230000_pausar_apagamento_automatico.sql`); o código da
  limpeza (`20260911130000_add_site_data_retention.sql` e seguintes) continua inteiro e testado. Link vencido
  deixa de abrir pela data, não por ser apagado. Apagar dado por fora disso é item de "chame o dono".
- Direito de exclusão do cliente é contrato de banco (`customer_data_erasure`), não rotina manual.

## Catálogo

O site lê o catálogo canônico somente por view pública; nada de escrita, nada de cópia de tabela do
sistema interno. Detalhe e runbook: `docs/agentes/banco.md`.

## Retorno e navegação de saída

Três regras fechadas (N-028). Tela nova que não as seguir está errada, não é preferência de estilo.

1. **O destino é explícito.** Todo retorno carrega o endereço para onde leva — nunca "uma posição
   atrás" sozinho. Qualquer página pode ser o primeiro acesso do visitante, vindo de busca, de link
   compartilhado ou de anúncio. `src/components/BackLink.tsx` é o único ponto de retorno.
2. **A origem é preservada quando enriquece a volta.** Se o visitante veio de uma lista com busca,
   filtro ou página, o retorno leva ao mesmo estado, não à raiz do catálogo. `src/lib/catalogReturn.ts`
   faz isso; o componente de detalhe recebe o destino via estado da navegação.
3. **"Voltar uma posição" só existe nas telas de erro.** `src/components/ReturnActions.tsx` mostra o
   botão do histórico apenas quando há entrada anterior dentro do site (`location.key !== 'default'`),
   e o esconde quando o visitante entrou direto — sair do site não é saída válida.

A seta à esquerda significa **voltar**; seta à direita significa **avançar ou abrir**. A seta vem antes
do texto no retorno e depois do texto no avanço. O alvo de toque é de 44 px (regra `.back-link`).
Uso do retorno é medido pelo evento `navigation_return_used` em `src/lib/analytics.ts`.
