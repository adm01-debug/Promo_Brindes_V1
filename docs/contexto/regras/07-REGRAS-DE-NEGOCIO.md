# 07 · REGRAS DE NEGÓCIO

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `ff618f8199` · branch `main` · 2027-01-02 13:19 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## A. Regras escritas por humanos (`manual/` — prioridade máxima, nunca sobrescrito)

### confirmacoes.md

# Regras de negócio — confirmação do pedido de orçamento (e-mail e WhatsApp)

> Regra humana registrada em 01/12/2026 por delegação escrita do dono (decisão D5,
> `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Só registra o que o código já faz.

## 1. O que o sistema faz e para quem (1 parágrafo)

Depois que o cliente envia um pedido de orçamento, o site manda uma confirmação de recebimento
por e-mail (sempre que houver provedor configurado) e, se o cliente autorizou, por WhatsApp.
A confirmação é um **resumo com protocolo**, não a cópia integral do briefing. A íntegra fica na
Área do Cliente (`/minha-conta`).

## 2. Atores / perfis e o que cada um pode fazer
| Perfil | Pode | Não pode |
|---|---|---|
| Cliente que enviou o pedido | Receber o resumo no e-mail informado; receber o template no WhatsApp se marcou a autorização específica; ver a íntegra na Área do Cliente | Receber observações livres, telefone, e-mail de contato ou anexos no corpo da mensagem |
| Worker da fila (`api/notifications.ts`) | Montar e enviar o resumo pelos provedores configurados | Incluir campo fora da lista do item 5 |

## 3. Entidades principais e o que significam (glossário do negócio)
| Termo | Significa | Tabela/arquivo |
|---|---|---|
| Confirmação | Mensagem de recebimento com protocolo | `api/notifications.ts` (`sendEmail`, `sendWhatsApp`) |
| Protocolo | Identificador curto do pedido mostrado ao cliente | `NotificationJob.protocol` |
| Contexto estruturado | Campos de escolha fechada do briefing, mais **dois textos livres do cliente**: o nome da ação e o nome da data especial | `confirmationContext()` em `api/notifications.ts` |
| Nome da ação | Texto curto informado pelo cliente (até 100 caracteres), sempre escapado no HTML | `briefing.actionName` (`safeText(..., 100)`) |
| Nome da data especial | Texto livre (até 120 caracteres) que chega em `campaign.occasion.name`; o front o preenche a partir do parâmetro de URL `ocasiao_nome` (`src/lib/campaignBrief.ts`, `occasionCatalogUrl`), e a API só valida o tamanho, sem lista fechada (`api/_lib/contracts.ts`, `campaign.occasion.name`, 1–120). Sai no e-mail como "Data especial: …", escapado no HTML | `campaign.occasion.name` (`safeText(..., 120)` em `api/notifications.ts`) |

## 4. Ciclo de vida / estados e transições permitidas

Sem mudança: segue a fila de notificação descrita em `docs/agentes/regras-dominio.md`.

## 5. Regras de cálculo (fórmulas, arredondamento, moeda, impostos, comissões, descontos máximos)

**Corpo do e-mail = só isto:**

- protocolo e empresa;
- itens: nome, quantidade, código, cor e a marcação "alternativa para comparar" (e o kit, quando houver);
- contexto estruturado: recebimento desejado, **data especial** (nome em texto livre do cliente,
  até 120 caracteres, escapado, mais a data), momento, público, escala, estilo,
  **nome da ação** (texto curto do cliente, até 100 caracteres, escapado), faixa de verba,
  data do evento, flexibilidade, canal de retorno e status da marca;
- o link "Acompanhar meus orçamentos" para a Área do Cliente.

**Nunca no corpo:** observações livres (`contact.notes`), telefone, e-mail de contato, anexos.

**WhatsApp:** só com o opt-in específico marcado no pedido; template com exatamente três
parâmetros: nome, protocolo e empresa.

## 6. Prazos, limites e quotas (ex.: expira em 7 dias, máximo 3 tentativas, limite por plano)

- Nome da ação: até 100 caracteres (`safeText(raw.actionName, 100)`).
- Nome da data especial: até 120 caracteres (`api/_lib/contracts.ts` na entrada; `safeText(..., 120)` no worker).

## 7. Integrações: o que entra, o que sai, o que acontece se falhar

- Resend (e-mail) e WhatsApp Cloud API (template). Falha e retentativa seguem a fila; não muda aqui.

## 8. Exceções comerciais e decisões já tomadas (o que NÃO mudar e por quê)

- **Resumo, não cópia integral (D5).** Motivo: minimização de dado (LGPD). E-mail e WhatsApp saem do
  controle do site e podem ser encaminhados; texto livre pode ter dado pessoal de terceiros.
- Evidência: `api/notifications.ts` (`confirmationContext`, `sendEmail` com a frase "As observações
  livres e os dados de contato ficam apenas na área privada"; `sendWhatsApp` com contactName, protocol
  e company); `src/pages/QuotePage.tsx` (tela de sucesso e checkbox do WhatsApp); `src/pages/PrivacyPage.tsx`.
- Os dois textos livres que vão ao corpo (nome da ação e nome da data especial) podem trazer dado
  pessoal digitado pelo cliente. A D5 mantém os dois como estão no código ("fica como está"); a
  minimização vale para observações, telefone, e-mail e anexos. Quem mexer nesses campos trata os
  dois do mesmo jeito: limite de tamanho e escape no HTML.
- Teste de regressão: `tests/api/notifications.test.ts`, caso "D5: confirmação por e-mail nunca leva o
  telefone do contato e escapa os textos livres" (telefone `(11) 98888-7777` fora de `text` e `html`;
  `actionName` `<b>x</b>` sai como `&lt;b&gt;x&lt;/b&gt;`; `campaign.occasion.name` `<i>y</i>` sai
  como `&lt;i&gt;y&lt;/i&gt;`).

## 9. Dúvidas em aberto

- Nenhuma nesta regra.

### encerramento-planos-20261201.md

# Regras de negócio — encerramento de planos por consolidação (01/12/2026)

> Regra humana registrada em 01/12/2026 por delegação escrita do dono (decisão D22,
> `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Espelha a seção
> "Encerramento por consolidação — 01/12/2026" de `docs/GOVERNANCA_FECHAMENTO.md`.

## 1. O que o sistema faz e para quem (1 parágrafo)

Define onde fica o que falta fazer no site depois de 01/12/2026. Os planos Fechamento e Carnegie
ficam encerrados por consolidação: o que não foi feito migrou para o backlog consolidado de
01/12/2026, com os ids de origem preservados. O ledger de 230 linhas não muda.

## 2. Atores / perfis e o que cada um pode fazer
| Perfil | Pode | Não pode |
|---|---|---|
| Dono (`adm01-debug`) | Decidir e aceitar cada etapa | — |
| Agentes de IA | Executar as etapas do backlog consolidado | Reescrever os arquivos dos planos encerrados; acrescentar plano novo ao ledger; inventar outro dono |

## 3. Entidades principais e o que significam (glossário do negócio)
| Termo | Significa | Tabela/arquivo |
|---|---|---|
| Ledger de fechamento | 230 linhas UX/LK/GR/AC com estado auditado | `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`, `scripts/validate-closure-ledger.mjs` |
| Backlog consolidado | Fonte única do que falta desde 01/12/2026, com ids de origem | Decisões em `docs/decisoes/2026-12-01-decisoes-delegadas.md` (PR #330) |
| Janela de observação | 60 min de conferência após cada promoção a produção | Job de workflow separado (lote L41), só reporta |

## 4. Ciclo de vida / estados e transições permitidas

| Plano | Arquivo (não é reescrito) | Estado em 01/12/2026 | Destino do que faltava |
|---|---|---|---|
| Fechamento | `docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md` | Encerrado por consolidação | Backlog consolidado de 01/12/2026 |
| Carnegie | `docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md` | Encerrado por consolidação | Backlog consolidado de 01/12/2026 |

## 5. Regras de cálculo (fórmulas, arredondamento, moeda, impostos, comissões, descontos máximos)

Não se aplica.

## 6. Prazos, limites e quotas (ex.: expira em 7 dias, máximo 3 tentativas, limite por plano)

- Janela de observação: 60 min após cada promoção, consultando `/api/health` a cada 5 min, em job
  separado e fora do grupo de concorrência do release. **Só reporta:** se falhar, marca a run e
  avisa; **sem rollback automático**. Implementação no lote L41 (workflow, regra 8).

## 7. Integrações: o que entra, o que sai, o que acontece se falhar

- **Hoje:** o registro de cada release é o resumo da run do `release.yml` (SHA e URL do candidato,
  passo final do job) e o metadado `githubCommitSha` gravado no deployment da Vercel
  (`vercel deploy ... --meta "githubCommitSha=$GITHUB_SHA"`). Sem tag.
- **Decidido, ainda não implementado (R2, lote `L34-ci-environments-r2`, regra 8):** registrar cada
  release também como deployment do Environment `Production` do GitHub, sem tag. O `release.yml`
  atual não declara `environment:` nem `deployments: write`; até esse lote entrar, não procure o
  registro na aba Environments.

## 8. Exceções comerciais e decisões já tomadas (o que NÃO mudar e por quê)

- O CSV do ledger e o validador não mudam (`npm run ledger:check` continua exigindo os 230 ids
  UX/LK/GR/AC). Estender o ledger duplicaria o backlog e criaria duas fontes de verdade.
- Um passo de 60 min dentro do job de deploy seria morto (`timeout-minutes: 20`) e, dentro do grupo
  de concorrência `production-release`, seguraria qualquer hotfix por uma hora.

## 9. Dúvidas em aberto

- Aceite editorial dos textos de campanha e prontidão assinada dependem de pessoa (D15/D21).

### recusas-infra-20261201.md

# Regras de negócio — recusas de infraestrutura e metas de carga (01/12/2026)

> Regra humana registrada em 01/12/2026 por delegação escrita do dono (decisão D19,
> `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Trava aplicada: sem custo novo.

## 1. O que o sistema faz e para quem (1 parágrafo)

Registra o que foi **recusado com motivo** na infraestrutura do site e as **metas de carga**
aprovadas para a fila de notificação e para os crons. Um agente não reabre uma recusa sem fato
novo (mudança de custo, de volume medido ou pedido explícito do dono).

## 2. Atores / perfis e o que cada um pode fazer
| Perfil | Pode | Não pode |
|---|---|---|
| Dono (`adm01-debug`) | Reabrir qualquer recusa; aprovar custo novo | — |
| Agentes de IA | Citar a recusa e o motivo; propor reabertura com fato novo | Ativar add-on pago, projeto novo cobrado ou serviço recusado aqui |

## 3. Entidades principais e o que significam (glossário do negócio)
| Termo | Significa | Tabela/arquivo |
|---|---|---|
| Fila de notificação | Outbox de e-mail/WhatsApp no banco isolado | `api/notifications.ts`, `site-supabase/supabase/migrations` |
| Teste de concorrência | 2 workers reivindicando 50 jobs | `tests/queue-concurrency.node.mjs` |
| Soak | 1.000 jobs com falha simulada | `scripts/soak-test-notification-queue.mjs` |

## 4. Ciclo de vida / estados e transições permitidas

Recusado → reaberto só com fato novo citado.

## 5. Regras de cálculo (fórmulas, arredondamento, moeda, impostos, comissões, descontos máximos)

**Recusas (D19):**

| Item | Id(s) | Decisão | Motivo |
|---|---|---|---|
| Transformação de imagem do Supabase | E-120 | Recusado | Nenhuma imagem principal está no Supabase (medido em 01/12/2026 no canônico, `v_site_products_public.primary_image_url` por host, 7.990 produtos: 7.202 em imagedelivery.net, 556 em cdn.xbzbrindes.com.br, 75 em cdndeprodutos.azureedge.net, 7 em www.xbzbrindes.com.br, 6 em media.asiaimport.com.br, 1 em .xbzbrindes.com.br, 143 sem imagem; 0 em host do Supabase). O render/image do Supabase não alcança esses hosts; pagar por ele não melhora o catálogo |
| Criptografia de coluna da PII | PF-36 = PC-34/PC-A5-A7 | Recusado | O Supabase já criptografa em repouso; já há RLS, minimização e retenção. Criptografar coluna quebraria busca e dedupe por e-mail e dependeria de pgsodium, que está descontinuado |
| Telefone em E.164 | PF-36 | Já atendido, sem mudança | `api/notifications.ts` (`whatsappRecipient`) converte 10/11 dígitos em 55+DDD no envio |
| Rate limit na borda (Vercel WAF) | PF-36 | Recusado | Já existe limite por IP no banco que devolve 429 nos endpoints de lead (`api/_lib/siteDatabase.ts`, `rate_limit_exceeded`) |
| PITR | PF-86 = PC-24/FE029 | Recusado | Add-on pago. Metas com o que existe: banco (tabelas/Auth) RPO ≤ 24 h se o plano tiver backup diário; RTO ≤ 8 h, NÃO VERIFICADO até o drill. Storage (briefing-assets, PDFs) sem cópia hoje, fora da meta (`docs/RUNBOOK_RESTORE_SITE.md`, item 4) |
| Projeto Supabase de preview | PF-89 = WF86/WF87/WF89/FE028/PC-23 | Recusado | Custo recorrente. A validação de migration continua no stack local da CI (check `Migrations and pgTAP`) |

**Metas de carga aprovadas (FE026):**

1. **Fila:** 50 pedidos, 2 workers concorrentes, conjuntos reivindicados disjuntos, **0 duplicidade**
   (`tests/queue-concurrency.node.mjs`, `QUOTE_COUNT = 50`).
2. **Soak:** 1.000 jobs com 10% de falha simulada, **drenados em ≤ 20 min**, **0 envio duplicado**,
   nenhum job com **mais de 5 tentativas**. Parâmetros já no script
   (`scripts/soak-test-notification-queue.mjs`: `DEFAULT_JOB_COUNT = 1000`, `DEFAULT_FAILURE_RATE = 0.1`,
   `MAX_ATTEMPTS = 5`). **O script ainda não reprova fora das metas:** `HARD_CAP_MS` (20 min) só corta a
   execução, não mede envio duplicado e a saída só é diferente de zero em exceção. Até a PR #337
   ("Soak da fila de notificação reprova fora das metas da D19") entrar, confira as três metas lendo o
   relatório; exit 0 não prova que passaram.
3. **Crons:** cada execução termina dentro do `maxDuration` do `vercel.json`
   (`api/notifications.ts` 30 s; `api/commercial-alerts.ts` 15 s; `api/retention.ts` 15 s;
   `api/cron-watchdog.ts` 15 s).

## 6. Prazos, limites e quotas (ex.: expira em 7 dias, máximo 3 tentativas, limite por plano)

- Máximo de 5 tentativas por job; soak com corte de segurança de 20 min (meta, não reprovação automática, até a #337); `maxDuration` conforme item 5.

## 7. Integrações: o que entra, o que sai, o que acontece se falhar

- Imagens do catálogo vêm de hosts de terceiros (Cloudflare Images e CDNs de fornecedor), fora do Supabase.

## 8. Exceções comerciais e decisões já tomadas (o que NÃO mudar e por quê)

- Nenhum serviço pago novo sem decisão explícita do dono (trava "sem custo novo").
- O drill de restore cria projeto cobrado por hora: só com aprovação do dono.

## 9. Dúvidas em aberto

- Plano do Supabase isolado `xlzmclcjdncjfdrjxclt` (Free ou Pro): define se o RPO de 24 h vale. NÃO VERIFICADO.
- Autorização do drill de restore (custo de algumas horas de um projeto Supabase), com cópia separada do Storage.
- Quem administra a conta Cloudflare Images e se as "flexible variants" estão ligadas. NÃO VERIFICADO.

### roadmap-produto-20261201.md

# Regras de negócio — roadmap de produto (01/12/2026)

> Regra humana registrada em 01/12/2026 por delegação escrita do dono (decisões D17 e D13,
> `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Não há mudança de código nesta regra.

## 1. O que o sistema faz e para quem (1 parágrafo)

Site público B2B de catálogo e orçamento. Esta regra registra o que **fica fora do roadmap** em
01/12/2026 e o que precisa acontecer para cada item voltar à mesa.

## 2. Atores / perfis e o que cada um pode fazer
| Perfil | Pode | Não pode |
|---|---|---|
| Dono (`adm01-debug`) | Reabrir qualquer item por pedido explícito | — |
| Agentes de IA | Reabrir um item só com o critério do item 5 cumprido e citado | Implementar item desta lista sem o critério cumprido |

## 3. Entidades principais e o que significam (glossário do negócio)
| Termo | Significa | Tabela/arquivo |
|---|---|---|
| Seleção salva | Seleção guardada na conta do cliente, usada em vários aparelhos | `src/pages/CustomerAccountPage.tsx` (`SavedSelections`) |
| Comparação | Bandeja de comparação do catálogo, limite de 3 itens | `src/lib/catalogComparison.ts` (`MAX_COMPARISON_ITEMS = 3`) |

## 4. Ciclo de vida / estados e transições permitidas

Item fora do roadmap → reaberto, só pelo critério do item 5.

## 5. Regras de cálculo (fórmulas, arredondamento, moeda, impostos, comissões, descontos máximos)

**Fora do roadmap em 01/12/2026 (D17):**

| Item | Id(s) | Motivo | Critério para reabrir |
|---|---|---|---|
| Sincronização automática da seleção entre aparelhos | PF-52 | As "Seleções salvas" da conta já cobrem o uso em vários aparelhos, sem conflito de merge | Dado de uso medido (`comparison_changed`, `selection_shared`, `shared_selection_opened`) ou pedido explícito do dono |
| Página de projeto especial | PF-64 | Não há definição comercial nem conteúdo (depende de D4/D15) | Dado de uso medido (mesmos eventos) ou pedido explícito do dono |
| Preferências de contato na conta | PF-84 = PF-125 | WhatsApp não está ativo (C2); a única preferência real é a cópia por WhatsApp, escolhida a cada pedido | Dado de uso medido (mesmos eventos) ou pedido explícito do dono |
| Comparar 4 itens | NOVO-UX-05 | Muda o layout da bandeja no celular (exige mockup); o limite de 3 não tem evidência de atrito | **Só pedido explícito do dono**: a tentativa de passar de 3 não gera evento (`src/lib/useCatalogPageState.ts:304`, `if (current.length >= 3) return current;`), então não há dado de uso possível |
| Comentários na seleção compartilhada | NOVO-UX-07 | Comentário de terceiros em link público traz moderação, abuso e dado pessoal de quem não é titular | Dado de uso medido (mesmos eventos) ou pedido explícito do dono |

"Dado de uso medido" = indicadores de `docs/METRICAS_FUNIL.md` com a linha de base já fechada.

## 6. Prazos, limites e quotas (ex.: expira em 7 dias, máximo 3 tentativas, limite por plano)

- Comparação: máximo de 3 itens (`MAX_COMPARISON_ITEMS`).

## 7. Integrações: o que entra, o que sai, o que acontece se falhar

Nenhuma nova.

## 8. Exceções comerciais e decisões já tomadas (o que NÃO mudar e por quê)

- **CRIT-1-5 (D13): sem anexo no formulário de contato.** O texto atual de `/catalogos`
  ("Traga a referência. A gente encontra o caminho." e o botão "Começar uma conversa", em
  `src/pages/CatalogsPage.tsx`) não promete anexo. Anexo só existe no orçamento
  (`BriefingAssetUploader`). **Sem mudança de código.**
- **CRIT-1-6 (D13):** a "janela sugerida" das datas comemorativas continua rotulada como
  "Antecedência editorial" (`src/lib/commemorativeDates.ts`) e não vira validação.

## 9. Dúvidas em aberto

- CRIT-1-7 (D13): aviso de prazo curto depende do número de dias úteis mínimo entre o pedido e o
  recebimento. Aguarda o dono; nenhum valor é inventado.

## B. Quem pode ver/alterar o quê (RLS — conforme migrations do repo; schema real em `docs/contexto/supabase/` (snapshot do banco; se a pasta não existir, só há as migrations do repo))

| Tabela | Política | Comando | Roles | Modo | USING | WITH CHECK |
|---|---|---|---|---|---|---|
| `storage.objects` | customer_briefing_assets_select_own | SELECT | authenticated | permissive | `bucket_id = 'customer-briefing-assets' and public.owns_my_briefing_asset_path(name)` |  |
| `storage.objects` | customer_briefing_assets_insert_own | INSERT | authenticated | permissive |  | `bucket_id = 'customer-briefing-assets' and owner_id = auth.uid()::text and public.matches_my_briefing_asset_upload(name, metadata)` |
| `storage.objects` | customer_briefing_assets_delete_own | DELETE | authenticated | permissive | `bucket_id = 'customer-briefing-assets' and owner_id = auth.uid()::text and public.can_delete_my_unverified_briefing_asset_path(name)` |  |

## C. Restrições de dados (obrigatório / único / default / CHECK / FK / calculada)

| Tabela | Coluna | Regra |
|---|---|---|
| `site_private.quote_requests` | `id` | PK; default gen_random_uuid() |
| `site_private.quote_requests` | `client_request_id` | obrigatório; único; CHECK length(client_request_id) between 8 and 100 |
| `site_private.quote_requests` | `request_hash` | obrigatório; CHECK request_hash ~ '^[0-9a-f]{64}$' |
| `site_private.quote_requests` | `source` | obrigatório; CHECK source = 'site-promo-brindes' |
| `site_private.quote_requests` | `status` | default 'new'; CHECK status in ('new', 'triaged', 'in_progress', 'quoted', 'closed', 'spam') |
| `site_private.quote_requests` | `contact_name` | obrigatório; CHECK length(contact_name) between 2 and 100 |
| `site_private.quote_requests` | `company` | obrigatório; CHECK length(company) between 2 and 150 |
| `site_private.quote_requests` | `email` | obrigatório; CHECK length(email) between 5 and 160 |
| `site_private.quote_requests` | `phone` | obrigatório; CHECK length(phone) between 10 and 24 |
| `site_private.quote_requests` | `notes` | CHECK notes is null or length(notes) <= 800 |
| `site_private.quote_requests` | `page_url` | CHECK page_url is null or length(page_url) <= 500 |
| `site_private.quote_requests` | `client_submitted_at` | obrigatório |
| `site_private.quote_requests` | `request_metadata` | default '{}'::jsonb; CHECK jsonb_typeof(request_metadata) = 'object' |
| `site_private.quote_requests` | `retention_until` | default (now() + interval '24 months') |
| `site_private.quote_requests` | `created_at` | default now() |
| `site_private.quote_requests` | `updated_at` | default now() |
| `site_private.quote_requests` | `customer_user_id` | FK → users.id on delete set null |
| `site_private.quote_requests` | `protocol` | obrigatório |
| `site_private.quote_requests` | `(tabela)` | constraint quote_requests_protocol_key unique (protocol) |
| `site_private.quote_requests` | `(tabela)` | constraint quote_requests_protocol_format_check check (protocol ~ '^PB[0-9]{9}$') |
| `site_private.quote_requests` | `(tabela)` | constraint quote_requests_email_normalized_check check (email = site_private.normalize_email(email)) |
| `site_private.quote_items` | `id` | PK; default gen_random_uuid() |
| `site_private.quote_items` | `quote_request_id` | obrigatório; FK → quote_requests.id on delete cascade |
| `site_private.quote_items` | `position` | obrigatório; CHECK position between 1 and 50 |
| `site_private.quote_items` | `source_product_id` | obrigatório; CHECK length(source_product_id) between 8 and 100 |
| `site_private.quote_items` | `item_key` | obrigatório; CHECK length(item_key) between 1 and 220 |
| `site_private.quote_items` | `product_slug` | obrigatório; CHECK length(product_slug) between 1 and 180 |
| `site_private.quote_items` | `product_name_snapshot` | obrigatório; CHECK length(product_name_snapshot) between 1 and 240 |
| `site_private.quote_items` | `sku_snapshot` | obrigatório; CHECK length(sku_snapshot) between 1 and 120 |
| `site_private.quote_items` | `image_url_snapshot` | CHECK image_url_snapshot is null or length(image_url_snapshot) <= 1000 |
| `site_private.quote_items` | `quantity` | obrigatório; CHECK quantity between 1 and 999999 |
| `site_private.quote_items` | `minimum_quantity_snapshot` | obrigatório; CHECK minimum_quantity_snapshot between 1 and 999999 |
| `site_private.quote_items` | `color_name_snapshot` | CHECK color_name_snapshot is null or length(color_name_snapshot) <= 120 |
| `site_private.quote_items` | `color_hex_snapshot` | CHECK color_hex_snapshot is null or length(color_hex_snapshot) <= 32 |
| `site_private.quote_items` | `created_at` | default now() |
| `site_private.quote_items` | `variant_id_snapshot` | CHECK variant_id_snapshot is null or variant_id_snapshot ~ '^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$' |
| `site_private.quote_items` | `decision_group_snapshot` | default 'primary'; CHECK decision_group_snapshot in ('primary', 'alternative') |
| `site_private.quote_items` | `kit_name_snapshot` | CHECK kit_name_snapshot is null or length(kit_name_snapshot) between 1 and 100 |
| `site_private.quote_items` | `kit_quantity_snapshot` | CHECK kit_quantity_snapshot is null or kit_quantity_snapshot between 1 and 999999 |
| `site_private.quote_items` | `units_per_kit_snapshot` | CHECK units_per_kit_snapshot is null or units_per_kit_snapshot between 1 and 100 |
| `site_private.quote_items` | `kit_custom_packaging_snapshot` | default false |
| `site_private.quote_items` | `(tabela)` | unique (quote_request_id, position) |
| `site_private.quote_items` | `(tabela)` | check (quantity >= minimum_quantity_snapshot) |
| `site_private.quote_items` | `(tabela)` | constraint quote_items_kit_composition_check check ( (kit_group_id is null and kit_name_snapshot is null and kit_quantity_snapshot is null and units_per_kit_snapshot is null) or (kit_group_id is not null and kit_name_snapshot is not null and kit_quantity_snapshot is not null and units_per_kit_snapshot is not null and quantity = kit_quantity_snapshot * units_per_kit_snapshot) ) |
| `site_private.contact_requests` | `id` | PK; default gen_random_uuid() |
| `site_private.contact_requests` | `client_request_id` | obrigatório; único; CHECK length(client_request_id) between 8 and 100 |
| `site_private.contact_requests` | `request_hash` | obrigatório; CHECK request_hash ~ '^[0-9a-f]{64}$' |
| `site_private.contact_requests` | `source` | obrigatório; CHECK source = 'site-promo-brindes-contact' |
| `site_private.contact_requests` | `status` | default 'new'; CHECK status in ('new', 'triaged', 'in_progress', 'closed', 'spam') |
| `site_private.contact_requests` | `contact_name` | obrigatório; CHECK length(contact_name) between 2 and 100 |
| `site_private.contact_requests` | `email` | obrigatório; CHECK length(email) between 5 and 160 |
| `site_private.contact_requests` | `page_url` | CHECK page_url is null or length(page_url) <= 500 |
| `site_private.contact_requests` | `client_submitted_at` | obrigatório |
| `site_private.contact_requests` | `request_metadata` | default '{}'::jsonb; CHECK jsonb_typeof(request_metadata) = 'object' |
| `site_private.contact_requests` | `retention_until` | default (now() + interval '24 months') |
| `site_private.contact_requests` | `created_at` | default now() |
| `site_private.contact_requests` | `updated_at` | default now() |
| `site_private.contact_requests` | `message` | CHECK message is null or length(message) <= 800 |
| `site_private.contact_requests` | `preferred_channel` | CHECK preferred_channel is null or preferred_channel in ('email', 'telefone', 'whatsapp') |
| `site_private.contact_requests` | `(tabela)` | constraint contact_requests_email_normalized_check check (email = site_private.normalize_email(email)) |
| `site_private.consent_receipts` | `id` | PK; default gen_random_uuid() |
| `site_private.consent_receipts` | `request_kind` | obrigatório; CHECK request_kind in ('quote', 'contact') |
| `site_private.consent_receipts` | `quote_request_id` | FK → quote_requests.id on delete cascade |
| `site_private.consent_receipts` | `contact_request_id` | FK → contact_requests.id on delete cascade |
| `site_private.consent_receipts` | `purpose` | default 'commercial_contact'; CHECK purpose = 'commercial_contact' |
| `site_private.consent_receipts` | `accepted` | obrigatório; CHECK accepted is true |
| `site_private.consent_receipts` | `notice_version` | obrigatório; CHECK length(notice_version) between 1 and 40 |
| `site_private.consent_receipts` | `client_accepted_at` | obrigatório |
| `site_private.consent_receipts` | `server_recorded_at` | default now() |
| `site_private.consent_receipts` | `(tabela)` | check ( (request_kind = 'quote' and quote_request_id is not null and contact_request_id is null) or (request_kind = 'contact' and contact_request_id is not null and quote_request_id is null) ) |
| `site_private.notification_deliveries` | `id` | PK; default gen_random_uuid() |
| `site_private.notification_deliveries` | `request_kind` | obrigatório |
| `site_private.notification_deliveries` | `request_id` | obrigatório |
| `site_private.notification_deliveries` | `channel` | obrigatório; CHECK channel in ('email', 'whatsapp') |
| `site_private.notification_deliveries` | `audience` | obrigatório; CHECK audience in ('customer', 'commercial_team') |
| `site_private.notification_deliveries` | `status` | default 'pending' |
| `site_private.notification_deliveries` | `attempts` | default 0; CHECK attempts between 0 and 20 |
| `site_private.notification_deliveries` | `created_at` | default now() |
| `site_private.notification_deliveries` | `updated_at` | default now() |
| `site_private.notification_deliveries` | `next_attempt_at` | default now() |
| `site_private.notification_deliveries` | `delivery_state` | CHECK delivery_state in ('delivered', 'bounced') |
| `site_private.notification_deliveries` | `bounce_reason` | CHECK bounce_reason is null or length(bounce_reason) <= 200 |
| `site_private.notification_deliveries` | `delivery_state_source_event_id` | FK → notification_provider_events.id on delete set null |
| `site_private.notification_deliveries` | `(tabela)` | unique (request_kind, request_id, channel, audience) |
| `site_private.notification_deliveries` | `(tabela)` | constraint notification_deliveries_status_check check (status in ('pending', 'processing', 'sent', 'failed', 'cancelled', 'exhausted')) |
| `site_private.notification_deliveries` | `(tabela)` | constraint notification_deliveries_lease_matches_status check ( (status = 'processing' and lease_token is not null and lease_expires_at is not null) or (status <> 'processing' and lease_token is null and lease_expires_at is null) ) |
| `site_private.notification_deliveries` | `(tabela)` | constraint notification_deliveries_delivery_state_source_event_id_fkey foreign key (delivery_state_source_event_id) references site_private.notification_provider_events(id) on delete set null |
| `site_private.notification_deliveries` | `(tabela)` | constraint notification_deliveries_request_kind_check check (request_kind in ('quote', 'contact', 'adjustment')) |
| `site_private.rate_limit_buckets` | `request_kind` | obrigatório |
| `site_private.rate_limit_buckets` | `identifier_hash` | obrigatório; CHECK identifier_hash ~ '^[0-9a-f]{64}$' |
| `site_private.rate_limit_buckets` | `window_started_at` | obrigatório |
| `site_private.rate_limit_buckets` | `request_count` | obrigatório; CHECK request_count > 0 |
| `site_private.rate_limit_buckets` | `updated_at` | default now() |
| `site_private.rate_limit_buckets` | `(tabela)` | primary key (request_kind, identifier_hash) |
| `site_private.rate_limit_buckets` | `(tabela)` | constraint rate_limit_buckets_request_kind_check check (request_kind in ( 'quote', 'contact', 'quote_preflight', 'contact_preflight', 'adjustment', 'briefing_asset_verification', 'proposal_download', 'approval_event' )) |
| `site_private.customer_profiles` | `user_id` | PK; FK → users.id on delete cascade |
| `site_private.customer_profiles` | `verified_email` | obrigatório; CHECK length(verified_email) between 5 and 160 |
| `site_private.customer_profiles` | `display_name` | CHECK display_name is null or length(display_name) between 2 and 100 |
| `site_private.customer_profiles` | `company` | CHECK company is null or length(company) between 2 and 150 |
| `site_private.customer_profiles` | `created_at` | default now() |
| `site_private.customer_profiles` | `updated_at` | default now() |
| `site_private.customer_profiles` | `(tabela)` | constraint customer_profiles_verified_email_normalized_check check (verified_email = site_private.normalize_email(verified_email)) |
| `site_private.quote_request_events` | `id` | PK; default gen_random_uuid() |
| `site_private.quote_request_events` | `quote_request_id` | obrigatório; FK → quote_requests.id on delete cascade |
| `site_private.quote_request_events` | `event_type` | obrigatório |
| `site_private.quote_request_events` | `status` | CHECK status is null or status in ('new', 'triaged', 'in_progress', 'quoted', 'closed') |
| `site_private.quote_request_events` | `title` | obrigatório; CHECK length(title) between 2 and 120 |
| `site_private.quote_request_events` | `description` | CHECK description is null or length(description) <= 500 |
| `site_private.quote_request_events` | `audience` | default 'customer'; CHECK audience in ('customer', 'internal') |
| `site_private.quote_request_events` | `created_at` | default now() |
| `site_private.quote_request_events` | `(tabela)` | constraint quote_request_events_sequence_key unique (sequence) |
| `site_private.quote_request_events` | `(tabela)` | constraint quote_request_events_event_type_check check (event_type in ('received', 'status_changed', 'message', 'proposal_published', 'adjustment_requested', 'data_erased', 'titular_action', 'followup_reminder', 'commercial_watch_alert', 'commercial_outcome')) |
| `site_private.proposal_documents` | `id` | PK; default gen_random_uuid() |
| `site_private.proposal_documents` | `quote_request_id` | obrigatório; FK → quote_requests.id on delete cascade |
| `site_private.proposal_documents` | `version` | obrigatório; CHECK version between 1 and 999 |
| `site_private.proposal_documents` | `title` | obrigatório; CHECK length(title) between 2 and 160 |
| `site_private.proposal_documents` | `storage_bucket` | default 'customer-proposals'; CHECK storage_bucket = 'customer-proposals' |
| `site_private.proposal_documents` | `storage_path` | obrigatório; CHECK length(storage_path) between 2 and 500 and storage_path !~ '(^\|/)\.\.(/\|$)' |
| `site_private.proposal_documents` | `created_at` | default now() |
| `site_private.proposal_documents` | `(tabela)` | unique (quote_request_id, version) |
| `site_private.proposal_documents` | `(tabela)` | unique (storage_bucket, storage_path) |
| `site_private.quote_adjustment_requests` | `id` | PK; default gen_random_uuid() |
| `site_private.quote_adjustment_requests` | `quote_request_id` | obrigatório; FK → quote_requests.id on delete cascade |
| `site_private.quote_adjustment_requests` | `requested_by` | obrigatório; FK → users.id on delete cascade |
| `site_private.quote_adjustment_requests` | `client_request_id` | obrigatório; CHECK client_request_id ~ '^[a-zA-Z0-9][a-zA-Z0-9:._-]{7,99}$' |
| `site_private.quote_adjustment_requests` | `message` | obrigatório; CHECK length(trim(message)) between 2 and 800 |
| `site_private.quote_adjustment_requests` | `status` | default 'new'; CHECK status in ('new', 'triaged', 'resolved', 'closed') |
| `site_private.quote_adjustment_requests` | `created_at` | default now() |
| `site_private.quote_adjustment_requests` | `updated_at` | default now() |
| `site_private.quote_adjustment_requests` | `(tabela)` | unique (quote_request_id, requested_by, client_request_id) |
| `site_private.shared_selections` | `token` | PK; default gen_random_uuid() |
| `site_private.shared_selections` | `management_token_hash` | obrigatório; CHECK management_token_hash ~ '^[0-9a-f]{64}$' |
| `site_private.shared_selections` | `items` | obrigatório; CHECK jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 8 |
| `site_private.shared_selections` | `expires_at` | default (now() + interval '30 days') |
| `site_private.shared_selections` | `created_at` | default now() |
| `site_private.shared_selections` | `updated_at` | default now() |
| `site_private.shared_selections` | `created_with_account` | default false |
| `site_private.shared_selections` | `(tabela)` | check (expires_at > created_at) |
| `site_private.shared_selections` | `(tabela)` | check (expires_at <= created_at + interval '31 days') |
| `site_private.shared_selections` | `(tabela)` | constraint shared_selections_items_count_check check ( jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50 ) |
| `site_private.shared_selections` | `(tabela)` | constraint shared_selections_branding_shape check (branding is null or (pg_catalog.jsonb_typeof(branding) = 'object' and pg_catalog.pg_column_size(branding) <= 2048)) |
| `site_private.shared_selection_rate_limits` | `identifier_hash` | PK; CHECK identifier_hash ~ '^[0-9a-f]{64}$' |
| `site_private.shared_selection_rate_limits` | `window_started_at` | obrigatório |
| `site_private.shared_selection_rate_limits` | `request_count` | obrigatório; CHECK request_count > 0 |
| `site_private.shared_selection_rate_limits` | `updated_at` | default now() |
| `site_private.notification_provider_events` | `id` | PK; default gen_random_uuid() |
| `site_private.notification_provider_events` | `provider` | obrigatório; CHECK provider in ('resend', 'meta-whatsapp-cloud') |
| `site_private.notification_provider_events` | `provider_event_id` | obrigatório; CHECK length(provider_event_id) between 1 and 240 |
| `site_private.notification_provider_events` | `event_type` | obrigatório; CHECK event_type in ('delivered', 'bounced', 'complained') |
| `site_private.notification_provider_events` | `delivery_id` | FK → notification_deliveries.id on delete cascade |
| `site_private.notification_provider_events` | `received_at` | default now() |
| `site_private.notification_provider_events` | `provider_message_id` | CHECK provider_message_id is null or length(provider_message_id) between 1 and 240 |
| `site_private.notification_provider_events` | `bounce_reason` | CHECK bounce_reason is null or length(bounce_reason) <= 200 |
| `site_private.notification_provider_events` | `(tabela)` | unique (provider, provider_event_id) |
| `site_private.notification_provider_events` | `(tabela)` | constraint notification_provider_events_delivery_id_fkey foreign key (delivery_id) references site_private.notification_deliveries(id) on delete cascade |
| `site_private.status_transitions` | `entity` | obrigatório |
| `site_private.status_transitions` | `from_status` | obrigatório |
| `site_private.status_transitions` | `to_status` | obrigatório |
| `site_private.status_transitions` | `(tabela)` | primary key (entity, from_status, to_status) |
| `site_private.status_transitions` | `(tabela)` | constraint status_transitions_entity_check check (entity in ('quote_requests', 'contact_requests', 'notification_deliveries')) |
| `site_private.admin_audit_log` | `id` | PK |
| `site_private.admin_audit_log` | `table_name` | obrigatório |
| `site_private.admin_audit_log` | `operation` | obrigatório; CHECK operation in ('INSERT', 'UPDATE', 'DELETE') |
| `site_private.admin_audit_log` | `performed_by` | obrigatório |
| `site_private.admin_audit_log` | `occurred_at` | default now() |
| `site_private.admin_ddl_log` | `id` | PK |
| `site_private.admin_ddl_log` | `command_tag` | obrigatório |
| `site_private.admin_ddl_log` | `performed_by` | obrigatório |
| `site_private.admin_ddl_log` | `occurred_at` | default now() |
| `site_private.customer_selections` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_selections` | `customer_user_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_selections` | `title` | obrigatório; CHECK length(title) between 1 and 100 |
| `site_private.customer_selections` | `product_references` | obrigatório; CHECK jsonb_typeof(product_references) = 'array' |
| `site_private.customer_selections` | `version` | default 1; CHECK version > 0 |
| `site_private.customer_selections` | `created_at` | default now() |
| `site_private.customer_selections` | `updated_at` | default now() |
| `site_private.customer_briefing_assets` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_briefing_assets` | `customer_user_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_briefing_assets` | `quote_request_id` | FK → quote_requests.id on delete cascade |
| `site_private.customer_briefing_assets` | `kind` | obrigatório; CHECK kind in ('logo', 'reference') |
| `site_private.customer_briefing_assets` | `original_name` | obrigatório; CHECK length(original_name) between 1 and 160 |
| `site_private.customer_briefing_assets` | `storage_bucket` | default 'customer-briefing-assets'; CHECK storage_bucket = 'customer-briefing-assets' |
| `site_private.customer_briefing_assets` | `storage_path` | obrigatório; único; CHECK length(storage_path) between 40 and 160 and storage_path !~ '(^\|/)\.\.(/\|$)' |
| `site_private.customer_briefing_assets` | `mime_type` | obrigatório |
| `site_private.customer_briefing_assets` | `size_bytes` | obrigatório; CHECK size_bytes between 1 and 10485760 |
| `site_private.customer_briefing_assets` | `created_at` | default now() |
| `site_private.customer_briefing_assets` | `expires_at` | default (now() + interval '30 days') |
| `site_private.customer_briefing_assets` | `(tabela)` | constraint customer_briefing_assets_mime_type_check check (mime_type in ('image/png', 'image/jpeg', 'image/webp')) |
| `site_private.storage_deletion_queue` | `bucket` | obrigatório |
| `site_private.storage_deletion_queue` | `object_path` | obrigatório; CHECK length(object_path) between 2 and 500 and object_path !~ '(^\|/)\.\.(/\|$)' |
| `site_private.storage_deletion_queue` | `queued_at` | default now() |
| `site_private.storage_deletion_queue` | `(tabela)` | primary key (bucket, object_path) |
| `site_private.storage_deletion_queue` | `(tabela)` | constraint storage_deletion_queue_bucket_check check (bucket in ('customer-briefing-assets', 'customer-proposals', 'customer-brand-assets')) |
| `site_private.erased_customer_identities` | `email_sha256` | PK; CHECK email_sha256 ~ '^[0-9a-f]{64}$' |
| `site_private.erased_customer_identities` | `erased_at` | default now() |
| `site_private.erased_customer_identities` | `auth_users_deleted` | default 0; CHECK auth_users_deleted >= 0 |
| `site_private.erased_customer_identities` | `protocols` | default '{}' |
| `site_private.customer_occasion_favorites` | `customer_user_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_occasion_favorites` | `occasion_id` | obrigatório; CHECK occasion_id ~ '^[a-z0-9]+(?:-[a-z0-9]+){0,15}$' and length(occasion_id) <= 80 |
| `site_private.customer_occasion_favorites` | `created_at` | default now() |
| `site_private.customer_occasion_favorites` | `updated_at` | default now() |
| `site_private.customer_occasion_favorites` | `(tabela)` | primary key (customer_user_id, occasion_id) |
| `site_private.subject_right_requests` | `id` | PK; default gen_random_uuid() |
| `site_private.subject_right_requests` | `subject_user_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.subject_right_requests` | `right_type` | obrigatório |
| `site_private.subject_right_requests` | `requested_at` | default now() |
| `site_private.subject_right_requests` | `(tabela)` | constraint subject_right_requests_right_type_check check (right_type in ('access', 'export', 'correct', 'delete', 'revoke_consent')) |
| `site_private.commercial_operators` | `user_id` | PK; FK → users.id on delete cascade |
| `site_private.commercial_operators` | `display_name` | obrigatório; CHECK length(display_name) between 2 and 120 |
| `site_private.commercial_operators` | `is_active` | default true |
| `site_private.commercial_operators` | `created_at` | default now() |
| `site_private.commercial_operators` | `updated_at` | default now() |
| `site_private.commercial_audit_log` | `id` | PK |
| `site_private.commercial_audit_log` | `actor_user_id` | FK → users.id on delete set null |
| `site_private.commercial_audit_log` | `actor_label` | obrigatório; CHECK length(actor_label) between 2 and 160 |
| `site_private.commercial_audit_log` | `action` | obrigatório |
| `site_private.commercial_audit_log` | `quote_request_id` | FK → quote_requests.id on delete cascade |
| `site_private.commercial_audit_log` | `detail` | default '{}'::jsonb; CHECK jsonb_typeof(detail) = 'object' |
| `site_private.commercial_audit_log` | `created_at` | default now() |
| `site_private.commercial_audit_log` | `contact_request_id` | FK → contact_requests.id on delete cascade |
| `site_private.commercial_audit_log` | `(tabela)` | constraint commercial_audit_log_single_target_check check (num_nonnulls(quote_request_id, contact_request_id) = 1) |
| `site_private.commercial_audit_log` | `(tabela)` | constraint commercial_audit_log_action_check check (action in ('status_changed', 'adjustment_replied', 'proposal_published', 'contact_status_changed')) |
| `site_private.cron_heartbeats` | `name` | PK; CHECK name in ('retention', 'notifications', 'commercial-alerts') |
| `site_private.cron_heartbeats` | `installed_at` | default now() |
| `site_private.cron_heartbeats` | `last_failure_detail` | CHECK last_failure_detail is null or length(last_failure_detail) <= 240 |
| `site_private.cron_heartbeats` | `consecutive_failures` | default 0; CHECK consecutive_failures >= 0 |
| `site_private.cron_heartbeats` | `updated_at` | default now() |
| `site_private.pii_read_audit_log` | `id` | PK |
| `site_private.pii_read_audit_log` | `table_name` | obrigatório |
| `site_private.pii_read_audit_log` | `operation` | default 'SELECT'; CHECK operation = 'SELECT' |
| `site_private.pii_read_audit_log` | `performed_by` | obrigatório |
| `site_private.pii_read_audit_log` | `actor_kind` | default 'titular'; CHECK actor_kind in ('titular', 'operador') |
| `site_private.pii_read_audit_log` | `occurred_at` | default now() |
| `site_private.privacy_notice_versions` | `version` | PK; CHECK version ~ '^\d{4}-\d{2}-\d{2}$' |
| `site_private.privacy_notice_versions` | `created_at` | default now() |
| `site_private.customer_brand_kits` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_brand_kits` | `owner_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_brand_kits` | `nome` | obrigatório; CHECK length(nome) between 1 and 80 |
| `site_private.customer_brand_kits` | `cores` | default '{}'; CHECK jsonb_typeof(cores) = 'object' |
| `site_private.customer_brand_kits` | `logo_asset_id` | FK → customer_briefing_assets.id on delete set null |
| `site_private.customer_brand_kits` | `created_at` | default now() |
| `site_private.customer_brand_kits` | `updated_at` | default now() |
| `site_private.customer_kits` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_kits` | `owner_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_kits` | `nome` | obrigatório; CHECK length(nome) between 1 and 100 |
| `site_private.customer_kits` | `identity` | default '{}'; CHECK jsonb_typeof(identity) = 'object' |
| `site_private.customer_kits` | `items` | default '[]'; CHECK jsonb_typeof(items) = 'array' |
| `site_private.customer_kits` | `box` | CHECK length(box) <= 80 |
| `site_private.customer_kits` | `mensagem` | CHECK length(mensagem) <= 500 |
| `site_private.customer_kits` | `archived` | default false |
| `site_private.customer_kits` | `created_at` | default now() |
| `site_private.customer_kits` | `updated_at` | default now() |
| `site_private.customer_magazines` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_magazines` | `owner_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_magazines` | `nome` | obrigatório; CHECK length(nome) between 1 and 100 |
| `site_private.customer_magazines` | `modelo` | obrigatório; CHECK length(modelo) between 1 and 80 |
| `site_private.customer_magazines` | `selection_token` | CHECK length(selection_token) <= 160 |
| `site_private.customer_magazines` | `branding` | default '{}'; CHECK jsonb_typeof(branding) = 'object' |
| `site_private.customer_magazines` | `items_snapshot` | default '[]'; CHECK jsonb_typeof(items_snapshot) = 'array' |
| `site_private.customer_magazines` | `open_count` | default 0; CHECK open_count >= 0 |
| `site_private.customer_magazines` | `archived` | default false |
| `site_private.customer_magazines` | `created_at` | default now() |
| `site_private.customer_magazines` | `updated_at` | default now() |
| `site_private.customer_magazines` | `open_days` | default '{}'::jsonb |
| `site_private.customer_mockups` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_mockups` | `owner_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_mockups` | `sku` | obrigatório; CHECK length(sku) between 1 and 80 |
| `site_private.customer_mockups` | `area` | default '{}'; CHECK jsonb_typeof(area) = 'object' |
| `site_private.customer_mockups` | `logo_asset_id` | FK → customer_briefing_assets.id on delete set null |
| `site_private.customer_mockups` | `image_asset_id` | FK → customer_briefing_assets.id on delete set null |
| `site_private.customer_mockups` | `created_at` | default now() |
| `site_private.site_rate_limits` | `key` | PK; CHECK length(key) between 1 and 200 |
| `site_private.site_rate_limits` | `window_start` | default now() |
| `site_private.site_rate_limits` | `used` | default 0; CHECK used >= 0 |
| `site_private.site_rate_limits` | `updated_at` | default now() |
| `site_private.customer_moments` | `id` | PK; default gen_random_uuid() |
| `site_private.customer_moments` | `owner_id` | obrigatório; FK → users.id on delete cascade |
| `site_private.customer_moments` | `titulo` | obrigatório; CHECK length(titulo) between 1 and 100 |
| `site_private.customer_moments` | `data` | obrigatório |
| `site_private.customer_moments` | `origem` | CHECK length(origem) <= 80 |
| `site_private.customer_moments` | `created_at` | default now() |
| `site_private.customer_moments` | `updated_at` | default now() |
| `site_private.approval_events` | `id` | PK; default gen_random_uuid() |
| `site_private.approval_events` | `token` | obrigatório |
| `site_private.approval_events` | `acao` | obrigatório; CHECK acao in ('aprovo', 'quero-mudar', 'aprovo-com-ressalva') |
| `site_private.approval_events` | `nome_opcional` | CHECK nome_opcional is null or char_length(nome_opcional) between 1 and 60 |
| `site_private.approval_events` | `item_ref` | CHECK item_ref is null or item_ref ~ '^[a-z0-9][a-z0-9:-]{0,63}$' |
| `site_private.approval_events` | `created_at` | default now() |
| `site_private.approval_events` | `recado` | CHECK recado is null or char_length(recado) between 1 and 280 |
| `evento_destinos` | `nome` | PK |
| `evento_destinos` | `url` | obrigatório; CHECK url ~ '^https?://' |
| `evento_destinos` | `tipos` | default '{}' |
| `evento_destinos` | `segredo_env` | obrigatório; CHECK segredo_env ~ '^PROMO_EVENTOS_[A-Z0-9_]+$' |
| `evento_destinos` | `nome_chave` | default 'ativa'; CHECK nome_chave ~ '^[a-z][a-z0-9_]*$' |
| `evento_destinos` | `ativo` | default true |
| `evento_destinos` | `max_tentativas` | default 7; CHECK max_tentativas between 1 and 20 |
| `evento_destinos` | `criado_em` | default now() |
| `outbox` | `evento_id` | PK; default gen_random_uuid() |
| `outbox` | `tipo` | obrigatório; CHECK tipo ~ '^[a-z0-9_]+(\.[a-z0-9_]+)+$' |
| `outbox` | `versao` | default 1 |
| … +50 linhas — lista completa em `context.json` | | |

## D. Automações no banco (triggers e funções — regras que rodam sozinhas)

| Trigger | Quando | Tabela | Executa | Condição |
|---|---|---|---|---|
| quote_requests_set_updated_at | BEFORE UPDATE | `site_private.quote_requests` | `set_updated_at` |  |
| contact_requests_set_updated_at | BEFORE UPDATE | `site_private.contact_requests` | `set_updated_at` |  |
| notification_deliveries_set_updated_at | BEFORE UPDATE | `site_private.notification_deliveries` | `set_updated_at` |  |
| customer_profiles_set_updated_at | BEFORE UPDATE | `site_private.customer_profiles` | `set_updated_at` |  |
| quote_requests_record_customer_event | AFTER INSERT OR UPDATE OF STATUS | `site_private.quote_requests` | `record_quote_status_event` |  |
| quote_adjustment_requests_set_updated_at | BEFORE UPDATE | `site_private.quote_adjustment_requests` | `set_updated_at` |  |
| shared_selections_set_updated_at | BEFORE UPDATE | `site_private.shared_selections` | `set_updated_at` |  |
| shared_selection_rate_limits_set_updated_at | BEFORE UPDATE | `site_private.shared_selection_rate_limits` | `set_updated_at` |  |
| quote_requests_enqueue_confirmations | AFTER INSERT | `site_private.quote_requests` | `enqueue_quote_confirmations` |  |
| quote_requests_enforce_status_transition | BEFORE UPDATE OF STATUS | `site_private.quote_requests` | `enforce_status_transition` |  |
| contact_requests_enforce_status_transition | BEFORE UPDATE OF STATUS | `site_private.contact_requests` | `enforce_status_transition` |  |
| quote_requests_assign_protocol | BEFORE INSERT | `site_private.quote_requests` | `assign_quote_protocol` |  |
| notification_deliveries_enforce_status_transition | BEFORE UPDATE OF STATUS | `site_private.notification_deliveries` | `enforce_status_transition` |  |
| notification_deliveries_enforce_lease_and_attempts | BEFORE UPDATE OF STATUS, ATTEMPTS | `site_private.notification_deliveries` | `enforce_notification_delivery_lease_and_attempts` |  |
| customer_profile_selection_erasure | AFTER UPDATE OF VERIFIED_EMAIL | `site_private.customer_profiles` | `erase_customer_selections_on_profile_change` |  |
| customer_briefing_assets_queue_deletion | BEFORE DELETE | `site_private.customer_briefing_assets` | `queue_briefing_asset_deletion` |  |
| customer_profile_asset_erasure | AFTER UPDATE OF VERIFIED_EMAIL | `site_private.customer_profiles` | `erase_customer_assets_on_profile_change` |  |
| customer_selections_validate_kit_insert | BEFORE INSERT | `site_private.customer_selections` | `enforce_valid_kit_reference_set` |  |
| customer_selections_validate_kit_update | BEFORE UPDATE OF PRODUCT_REFERENCES | `site_private.customer_selections` | `enforce_valid_kit_reference_set` |  |
| shared_selections_validate_kit_insert | BEFORE INSERT | `site_private.shared_selections` | `enforce_valid_kit_reference_set` |  |
| shared_selections_validate_kit_update | BEFORE UPDATE OF ITEMS | `site_private.shared_selections` | `enforce_valid_kit_reference_set` |  |
| customer_briefing_assets_require_verification | BEFORE UPDATE OF QUOTE_REQUEST_ID | `site_private.customer_briefing_assets` | `require_verified_briefing_asset_attachment` |  |
| customer_briefing_assets_require_verification_on_insert | BEFORE INSERT | `site_private.customer_briefing_assets` | `require_verified_briefing_asset_attachment` |  |
| customer_profile_occasion_favorite_erasure | AFTER UPDATE OF VERIFIED_EMAIL | `site_private.customer_profiles` | `erase_customer_occasion_favorites_on_profile_change` |  |
| contact_requests_enqueue_commercial_alert | AFTER INSERT | `site_private.contact_requests` | `enqueue_contact_commercial_alert` |  |
| commercial_operators_set_updated_at | BEFORE UPDATE | `site_private.commercial_operators` | `set_updated_at` |  |
| quote_adjustment_requests_enqueue_commercial_alert | AFTER INSERT | `site_private.quote_adjustment_requests` | `enqueue_adjustment_commercial_alert` |  |
| trg_evento_inbox_processar | AFTER INSERT | `evento_inbox` | `evento_inbox_ao_receber` |  |
| quote_requests_publicar_lead | AFTER INSERT | `site_private.quote_requests` | `publicar_lead_captado` |  |
| contact_requests_publicar_lead | AFTER INSERT | `site_private.contact_requests` | `publicar_lead_captado` |  |
| quote_requests_lead_apagado | AFTER UPDATE OF CONTACT_NAME | `site_private.quote_requests` | `anonimizar_lead_captado` | `new.contact_name = '[apagado a pedido do titular]' and old.contact_name is distinct from new.contact_name` |
| contact_requests_lead_apagado | AFTER UPDATE OF CONTACT_NAME | `site_private.contact_requests` | `anonimizar_lead_captado` | `new.contact_name = '[apagado a pedido do titular]' and old.contact_name is distinct from new.contact_name` |
| quote_request_events_segurar_lead | AFTER INSERT | `site_private.quote_request_events` | `lead_captado_retido` | `new.event_type = 'titular_action' and new.status = 'closed'` |
| quote_requests_segurar_lead | AFTER UPDATE OF STATUS | `site_private.quote_requests` | `lead_captado_retido` | `new.status = 'spam' and old.status is distinct from new.status` |
| contact_requests_segurar_lead | AFTER UPDATE OF STATUS | `site_private.contact_requests` | `lead_captado_retido` | `new.status = 'spam' and old.status is distinct from new.status` |
| outbox_entregas_barrar_lead | BEFORE INSERT OR UPDATE OF STATUS | `outbox_entregas` | `barrar_lead_captado` | `new.status in ('pendente', 'enviando', 'erro')` |
| erased_identity_shared_selections | AFTER INSERT OR UPDATE OF ERASED_AT | `site_private.erased_customer_identities` | `erase_shared_selections_of_person` |  |
| quote_requests_atualizar_lead | AFTER UPDATE OF CONTACT_NAME, COMPANY, EMAIL, PHONE, CITY | `site_private.quote_requests` | `atualizar_lead_captado` | `new.contact_name <> '[apagado a pedido do titular]' and (old.contact_name, old.company, old.email, old.phone, old.city) is distinct from (new.contact_name, new.company, new.email, new.phone, new.city)` |
| quote_requests_lead_removido | AFTER DELETE | `site_private.quote_requests` | `lead_captado_removido` |  |
| contact_requests_lead_removido | AFTER DELETE | `site_private.contact_requests` | `lead_captado_removido` |  |
| quote_request_events_loss_reason | BEFORE INSERT | `site_private.quote_request_events` | `assert_quote_loss_reason` |  |
| quote_requests_resumo_ao_fechar | AFTER UPDATE OF STATUS | `site_private.quote_requests` | `publicar_resumo_ao_fechar` |  |

Erros lançados por funções SQL (`RAISE EXCEPTION` = regra de negócio no banco):

| Função | Mensagem | Origem |
|---|---|---|
| `record_site_notification_provider_acceptance` | invalid_notification_acceptance_input | `site-supabase/supabase/migrations/20260914120000_fix_notification_outbox_contract.sql` |
| `enforce_status_transition` | (dinâmica) format('invalid_status_transition: %s.%s -> %s not allowed for %s', tg_table_name, old.status, new.status, old.id) | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `next_retry_at` | invalid_retry_attempts | `site-supabase/supabase/migrations/20260916110000_add_notification_queue_policy_lease_and_backoff.sql` |
| `next_retry_at` | invalid_retry_jitter | `site-supabase/supabase/migrations/20260916110000_add_notification_queue_policy_lease_and_backoff.sql` |
| `finalize_site_notification_delivery` | invalid_notification_finalize_input | `site-supabase/supabase/migrations/20260916110000_add_notification_queue_policy_lease_and_backoff.sql` |
| `mod11_check_digit` | invalid_mod11_input | `site-supabase/supabase/migrations/20260916130000_add_persisted_quote_protocol.sql` |
| `enforce_notification_delivery_lease_and_attempts` | (dinâmica) format('invalid_notification_delivery_transition: lease_token obrigatório ao entrar em processing (id=%s)', old.id) | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| `enforce_notification_delivery_lease_and_attempts` | (dinâmica) format('invalid_notification_delivery_transition: lease_token deve ser zerado ao sair de processing para %s (id=%s)', new.status, old.id) | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| `enforce_notification_delivery_lease_and_attempts` | (dinâmica) format('invalid_notification_delivery_transition: attempts deve incrementar em exatamente 1 ao entrar em processing (id=%s, old=%s, new=%s)', old.id, old.attemp … | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| `enforce_notification_delivery_lease_and_attempts` | (dinâmica) format('invalid_notification_delivery_transition: reabertura de exhausted exige attempts = 0 (id=%s, new=%s)', old.id, new.attempts) | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| `enforce_notification_delivery_lease_and_attempts` | (dinâmica) format('invalid_notification_delivery_transition: attempts só muda ao entrar em processing ou ao reabrir de exhausted (id=%s)', old.id) | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| `list_my_selections` | authentication_required | `site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql` |
| `set_my_selection_archived` | authentication_required | `site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql` |
| `set_my_selection_archived` | selection_version_conflict | `site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql` |
| `delete_my_selection` | authentication_required | `site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql` |
| `delete_my_selection` | selection_version_conflict | `site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql` |
| `delete_my_briefing_asset` | authentication_required | `site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql` |
| `delete_my_briefing_asset` | briefing_asset_not_deletable | `site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql` |
| `finalize_briefing_asset_retention` | invalid_briefing_asset_retention_input | `site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql` |
| `enforce_valid_kit_reference_set` | invalid_kit_reference_set | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `consume_shared_selection_action_limit` | invalid_shared_selection_rate_limit | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `consume_shared_selection_action_limit` | shared_selection_rate_limit_exceeded | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | authentication_required | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | invalid_selection_payload | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | duplicate_selection_reference | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | invalid_kit_reference_set | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | invalid_selection_reference | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | invalid_selection_version | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | selection_limit_reached | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `save_my_selection` | selection_version_conflict | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `revoke_site_shared_selection` | invalid_shared_selection_management_token | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `confirm_site_briefing_asset_verification` | briefing_asset_verification_conflict | `site-supabase/supabase/migrations/20260922220000_verify_briefing_asset_content.sql` |
| `confirm_site_briefing_asset_verification` | invalid_briefing_asset_verification | `site-supabase/supabase/migrations/20260922220000_verify_briefing_asset_content.sql` |
| `require_verified_briefing_asset_attachment` | briefing_asset_not_verified | `site-supabase/supabase/migrations/20260922220000_verify_briefing_asset_content.sql` |
| `request_my_quote_adjustment` | authentication_required | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `request_my_quote_adjustment` | quote_not_found | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `request_my_quote_adjustment` | adjustment_message_required | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `request_my_quote_adjustment` | invalid_client_request_id | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `request_my_quote_adjustment` | too_many_pending_adjustments | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `finalize_site_storage_retention` | invalid_site_storage_retention_input | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `list_my_occasion_favorites` | authentication_required | `site-supabase/supabase/migrations/20260923130000_add_customer_occasion_favorites.sql` |
| `get_my_briefing_asset_verification` | authentication_required | `site-supabase/supabase/migrations/20260927161243_harden_briefing_assets_and_audits.sql` |
| `get_my_proposal_document` | authentication_required | `site-supabase/supabase/migrations/20260927161243_harden_briefing_assets_and_audits.sql` |
| `set_my_occasion_favorite` | authentication_required | `site-supabase/supabase/migrations/20260928174000_reject_null_occasion_favorite_state.sql` |
| `set_my_occasion_favorite` | invalid_favorite_state | `site-supabase/supabase/migrations/20260928174000_reject_null_occasion_favorite_state.sql` |
| `set_my_occasion_favorite` | invalid_occasion_id | `site-supabase/supabase/migrations/20260928174000_reject_null_occasion_favorite_state.sql` |
| `set_my_occasion_favorite` | occasion_favorite_limit_reached | `site-supabase/supabase/migrations/20260928174000_reject_null_occasion_favorite_state.sql` |
| `preflight_site_lead_request` | invalid_lead_preflight_input | `site-supabase/supabase/migrations/20261001130320_preflight_lead_rate_limit.sql` |
| `attach_my_briefing_assets_to_quote` | authentication_required | `site-supabase/supabase/migrations/20261006134751_make_briefing_asset_attachment_idempotent.sql` |
| `attach_my_briefing_assets_to_quote` | invalid_briefing_asset_attachment | `site-supabase/supabase/migrations/20261006134751_make_briefing_asset_attachment_idempotent.sql` |
| `attach_my_briefing_assets_to_quote` | briefing_asset_attachment_conflict | `site-supabase/supabase/migrations/20261006134751_make_briefing_asset_attachment_idempotent.sql` |
| `current_titular_verified_email` | authentication_required | `site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql` |
| `current_titular_verified_email` | verified_email_required | `site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql` |
| `correct_my_data` | invalid_profile_fields | `site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql` |
| `claim_my_quote_requests` | authentication_required | `site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql` |
| `claim_my_quote_requests` | verified_email_required | `site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql` |
| `assert_site_operator` | authentication_required | `site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql` |
| `assert_site_operator` | not_a_site_operator | `site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql` |
| `record_cron_heartbeat` | unknown_cron_name | `site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql` |
| `record_cron_heartbeat` | invalid_cron_outcome | `site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql` |
| `apply_site_notification_provider_event` | invalid_notification_provider_event_input | `site-supabase/supabase/migrations/20261122050000_add_notification_suppression_and_reprocessing.sql` |
| `get_site_notification_suppression` | invalid_notification_suppression_input | `site-supabase/supabase/migrations/20261122050000_add_notification_suppression_and_reprocessing.sql` |
| `reconcile_site_notification_provider_events` | invalid_notification_reconciliation_input | `site-supabase/supabase/migrations/20261122050000_add_notification_suppression_and_reprocessing.sql` |
| `cancel_site_notification_backlog` | invalid_notification_backlog_input | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `claim_site_notification_deliveries` | invalid_notification_claim_input | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `update_site_quote_status` | request_id_required | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `update_site_quote_status` | status_required | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `update_site_quote_status` | quote_request_not_found | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `update_site_quote_status` | (dinâmica) format('invalid_status_transition: %s -> %s', v_previous, v_target) | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `update_site_quote_status` | quoted_requires_proposal_publication | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `update_site_quote_status` | quote_request_changed_concurrently | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `get_site_notification_delivery_report` | invalid_notification_report_input | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `claim_site_quote_notification` | invalid_notification_channel | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `reply_site_quote_adjustment` | adjustment_id_required | `site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql` |
| `reply_site_quote_adjustment` | response_required | `site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql` |
| `reply_site_quote_adjustment` | response_too_long | `site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql` |
| `reply_site_quote_adjustment` | invalid_adjustment_status | `site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql` |
| `reply_site_quote_adjustment` | adjustment_not_found | `site-supabase/supabase/migrations/20261122070000_add_customer_message_events.sql` |
| `list_site_quote_requests` | invalid_status_filter | `site-supabase/supabase/migrations/20261122110000_add_pii_read_audit.sql` |
| `claim_site_commercial_team_alerts` | invalid_notification_claim_input | `site-supabase/supabase/migrations/20261128160000_add_commercial_team_adjustment_alert.sql` |
| `get_my_quote_requests` | authentication_required | `site-supabase/supabase/migrations/20261129100000_log_pii_read_on_customer_history.sql` |
| `get_my_quote_requests` | invalid_status_filter | `site-supabase/supabase/migrations/20261129100000_log_pii_read_on_customer_history.sql` |
| `publish_site_quote_proposal` | request_id_required | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | title_required | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | storage_path_required | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | invalid_storage_path | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | quote_request_not_found | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | (dinâmica) format('proposal_requires_in_progress: status atual %s', v_request.status) | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | proposal_file_not_found | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `publish_site_quote_proposal` | quote_request_changed_concurrently | `site-supabase/supabase/migrations/20261201113132_publish_proposal_requires_storage_object.sql` |
| `reprocess_notification_deliveries_core` | invalid_notification_reprocessing_input | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `withdraw_my_whatsapp_consent` | quote_request_not_found | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `withdraw_my_quote_contact_consent` | quote_request_not_found | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `withdraw_my_quote_contact_consent` | quote_request_not_open | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `correct_my_quote_phone` | invalid_phone | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `correct_my_quote_phone` | quote_request_not_found | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `correct_my_quote_phone` | quote_request_not_open | `site-supabase/supabase/migrations/20261201114944_add_titular_consent_withdrawal.sql` |
| `list_site_contact_requests` | invalid_status_filter | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `update_site_contact_status` | request_id_required | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `update_site_contact_status` | status_required | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `update_site_contact_status` | contact_request_not_found | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `update_site_contact_status` | (dinâmica) format('invalid_status_transition: %s -> %s', v_previous, v_target) | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `update_site_contact_status` | contact_request_changed_concurrently | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `confirm_site_briefing_asset_sanitized` | invalid_briefing_asset_verification | `site-supabase/supabase/migrations/20261202160000_confirm_sanitized_briefing_asset.sql` |
| `confirm_site_briefing_asset_sanitized` | briefing_asset_verification_conflict | `site-supabase/supabase/migrations/20261202160000_confirm_sanitized_briefing_asset.sql` |
| `create_my_briefing_asset` | authentication_required | `site-supabase/supabase/migrations/20261203170000_relieve_briefing_asset_reservation_on_confirm.sql` |
| `create_my_briefing_asset` | invalid_briefing_asset | `site-supabase/supabase/migrations/20261203170000_relieve_briefing_asset_reservation_on_confirm.sql` |
| `create_my_briefing_asset` | briefing_asset_limit_reached | `site-supabase/supabase/migrations/20261203170000_relieve_briefing_asset_reservation_on_confirm.sql` |
| `create_site_contact_request` | invalid_contact_payload | `site-supabase/supabase/migrations/20261209180000_add_privacy_notice_versions.sql` |
| `create_site_contact_request` | client_request_id_conflict | `site-supabase/supabase/migrations/20261209180000_add_privacy_notice_versions.sql` |
| `check_site_rate_limit` | invalid_rate_limit_key | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql` |
| `check_site_rate_limit` | invalid_rate_limit_params | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql` |
| `save_my_brand_kit` | brand_kit_name_invalid | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `save_my_brand_kit` | brand_kit_colors_invalid | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `save_my_brand_kit` | brand_kit_logo_not_owned | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `save_my_brand_kit` | brand_kit_rate_limited | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `save_my_brand_kit` | brand_kit_limit_reached | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `delete_my_brand_kit` | brand_kit_id_invalid | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `save_my_magazine` | magazine_name_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_magazine` | magazine_model_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_magazine` | magazine_items_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_magazine` | magazine_branding_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_magazine` | magazine_token_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_magazine` | magazine_rate_limited | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_magazine` | magazine_limit_reached | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `duplicate_my_magazine` | magazine_id_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `duplicate_my_magazine` | magazine_limit_reached | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `set_my_magazine_archived` | magazine_id_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `delete_my_magazine` | magazine_id_invalid | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `save_my_kit` | kit_name_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `save_my_kit` | kit_items_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `save_my_kit` | kit_identity_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `save_my_kit` | kit_box_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `save_my_kit` | kit_message_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `save_my_kit` | kit_rate_limited | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `save_my_kit` | kit_limit_reached | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `duplicate_my_kit` | kit_id_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `duplicate_my_kit` | kit_limit_reached | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `set_my_kit_archived` | kit_id_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `delete_my_kit` | kit_id_invalid | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `list_my_mockups` | authentication_required | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `list_my_mockups` | verified_email_required | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | authentication_required | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | verified_email_required | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_sku_invalid | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_area_invalid | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_image_not_owned | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_logo_not_owned | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_limit_reached | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_rate_limited | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_mockup` | mockup_id_invalid | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `delete_my_mockup` | authentication_required | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `delete_my_mockup` | verified_email_required | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `delete_my_mockup` | mockup_id_invalid | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `save_my_moment` | moment_title_invalid | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `save_my_moment` | moment_date_invalid | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `save_my_moment` | moment_origin_invalid | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `save_my_moment` | moment_reminder_invalid | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `save_my_moment` | moment_rate_limited | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `save_my_moment` | moment_limit_reached | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `delete_my_moment` | moment_id_invalid | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `increment_magazine_open` | invalid_magazine_token | `site-supabase/supabase/migrations/20261217100000_magazine_open_days_to_customer_magazines.sql` |
| `create_site_quote_request` | invalid_quote_payload | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `create_site_quote_request` | client_request_id_conflict | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `create_site_quote_request` | invalid_item_decision_group | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `create_site_quote_request` | invalid_kit_composition | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `get_my_quote_request` | authentication_required | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `get_site_quote_request` | request_id_required | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `get_site_quote_request` | quote_request_not_found | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `normalize_selection_references` | invalid_selection_reference_set | `site-supabase/supabase/migrations/20261226212000_preserve_kit_message_in_selection_references.sql` |
| `normalize_selection_references` | invalid_selection_reference | `site-supabase/supabase/migrations/20261226212000_preserve_kit_message_in_selection_references.sql` |
| `normalize_selection_references` | invalid_kit_reference_set | `site-supabase/supabase/migrations/20261226212000_preserve_kit_message_in_selection_references.sql` |
| `normalize_selection_references` | duplicate_selection_reference | `site-supabase/supabase/migrations/20261226212000_preserve_kit_message_in_selection_references.sql` |
| `consume_rate_limit` | invalid_rate_limit_input | `site-supabase/supabase/migrations/20261226214000_add_approval_events.sql` |
| `consume_rate_limit` | rate_limit_exceeded | `site-supabase/supabase/migrations/20261226214000_add_approval_events.sql` |
| `eventos_publicar` | chave_negocio_obrigatoria: % | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_publicar` | versao_invalida: % v% | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_reenviar_janela` | janela_invalida | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_republicar_sem_destino` | limite_invalido | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_salvar` | nome_obrigatorio | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_salvar` | url_invalida: % (https ou localhost/127.0.0.1) | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_salvar` | tipos_obrigatorios | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_salvar` | tipo_invalido: % | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_salvar` | segredo_env_invalido: % | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_salvar` | max_tentativas_invalido: % | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_ativar` | parametro_invalido | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_destino_ativar` | destino_inexistente: % | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_rota_testar` | origem_obrigatoria | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `eventos_rota_testar` | destino_inexistente: % | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `get_expired_site_data_candidates` | invalid_retention_batch_size | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `finalize_expired_site_data` | invalid_retention_finalize_input | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `purge_archived_customer_selections` | invalid_batch_size | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `purge_site_admin_audit_logs` | invalid_audit_retention_input | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `purge_site_pii_read_audit_log` | invalid_pii_read_retention_input | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `purge_site_notification_provider_events` | invalid_notification_event_purge_input | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `lead_captado_republicar` | limite_invalido | `site-supabase/supabase/migrations/20261227013000_lead_captado_respeita_retirada.sql` |
| `link_shared_selections` | invalid_shared_selection_links | `site-supabase/supabase/migrations/20261227020000_link_da_pessoa_e_contato_atual.sql` |
| `link_my_shared_selections` | invalid_shared_selection_links | `site-supabase/supabase/migrations/20261227020000_link_da_pessoa_e_contato_atual.sql` |
| `open_customer_vault` | vault_access_requires_who_reason_and_target | `site-supabase/supabase/migrations/20261227060000_bloqueio_do_titular.sql` |
| `get_briefing_asset_retention_candidates` | invalid_batch_size | `site-supabase/supabase/migrations/20261227060000_bloqueio_do_titular.sql` |
| `approval_activity_for_email_hash` | invalid_approval_email_hash | `site-supabase/supabase/migrations/20261229120000_aprovacao_chega_ao_vendedor.sql` |
| `close_site_quote_with_outcome` | invalid_quote_outcome | `site-supabase/supabase/migrations/20261230113000_vigia_do_comercial.sql` |
| `close_site_quote_with_outcome` | loss_reason_required | `site-supabase/supabase/migrations/20261230113000_vigia_do_comercial.sql` |
| `close_site_quote_with_outcome` | won_has_no_loss_reason | `site-supabase/supabase/migrations/20261230113000_vigia_do_comercial.sql` |
| `close_site_quote_with_outcome` | quote_request_not_open | `site-supabase/supabase/migrations/20261230113000_vigia_do_comercial.sql` |
| `record_approval_event` | invalid_approval_action | `site-supabase/supabase/migrations/20261230230000_approval_note.sql` |
| `record_approval_event` | invalid_approval_name | `site-supabase/supabase/migrations/20261230230000_approval_note.sql` |
| `record_approval_event` | invalid_approval_note | `site-supabase/supabase/migrations/20261230230000_approval_note.sql` |
| `record_approval_event` | unknown_selection | `site-supabase/supabase/migrations/20261230230000_approval_note.sql` |
| `approval_events_for_token` | unknown_selection | `site-supabase/supabase/migrations/20261230230000_approval_note.sql` |
| `assert_quote_loss_reason` | loss_reason_required | `site-supabase/supabase/migrations/20261230235900_motivos_de_perda_aprovados.sql` |
| `assert_quote_loss_reason` | loss_reason_not_approved | `site-supabase/supabase/migrations/20261230235900_motivos_de_perda_aprovados.sql` |
| `create_site_shared_selection` | invalid_shared_selection_payload | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `create_site_shared_selection` | duplicate_shared_selection_item | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `create_site_shared_selection` | invalid_kit_reference_set | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `create_site_shared_selection` | invalid_shared_selection_item | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `create_site_shared_selection` | shared_selection_rate_limit_exceeded | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `record_site_client_errors` | p_events precisa ser um array | `site-supabase/supabase/migrations/20270101030000_erro_do_cliente_grava_o_que_o_navegador_manda.sql` |

## E. Estados, máquinas de estado e transições

### E.1 Colunas de status no banco

| Tabela | Coluna | Valores permitidos (enum/CHECK) | Default |
|---|---|---|---|
| `site_private.quote_requests` | `status` | `closed`, `in_progress`, `new`, `quoted`, `spam`, `triaged` | `new` |
| `site_private.contact_requests` | `status` | `closed`, `in_progress`, `new`, `spam`, `triaged` | `new` |
| `site_private.notification_deliveries` | `status` | `cancelled`, `exhausted`, `failed`, `pending`, `processing`, `sent` | `pending` |
| `site_private.notification_deliveries` | `delivery_state` | `bounced`, `delivered` |  |
| `site_private.quote_request_events` | `status` | `closed`, `in_progress`, `new`, `quoted`, `triaged` |  |
| `site_private.quote_adjustment_requests` | `status` | `closed`, `new`, `resolved`, `triaged` | `new` |
| `site_private.status_transitions` | `from_status` | **livre (sem enum/CHECK)** |  |
| `site_private.status_transitions` | `to_status` | **livre (sem enum/CHECK)** |  |
| `outbox_entregas` | `status` | `entregue`, `enviando`, `erro`, `morto`, `pendente` | `pendente` |

### E.2 Transições permitidas (tabela de transições no banco e mapas declarados no código)

Transições declaradas no banco — linhas que as migrations inserem em tabela de transições. Quem as impõe é o trigger/função que consulta essa tabela (seção D); par de/para ausente aqui não foi declarado:

| Tabela de transições | Escopo | De | Para (permitidos) | Migration |
|---|---|---|---|---|
| `site_private.status_transitions` | `entity=quote_requests` | `new` | `triaged`, `in_progress`, `spam`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=quote_requests` | `triaged` | `in_progress`, `spam`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=quote_requests` | `in_progress` | `quoted`, `spam`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=quote_requests` | `quoted` | `in_progress`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=contact_requests` | `new` | `triaged`, `in_progress`, `spam`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=contact_requests` | `triaged` | `in_progress`, `spam`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=contact_requests` | `in_progress` | `spam`, `closed` | `site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql` |
| `site_private.status_transitions` | `entity=notification_deliveries` | `pending` | `processing`, `exhausted`, `cancelled` | `site-supabase/supabase/migrations/20261117030000_complete_customer_data_erasure.sql` |
| `site_private.status_transitions` | `entity=notification_deliveries` | `processing` | `sent`, `failed`, `cancelled`, `exhausted` | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| `site_private.status_transitions` | `entity=notification_deliveries` | `failed` | `processing`, `exhausted`, `cancelled` | `site-supabase/supabase/migrations/20261117030000_complete_customer_data_erasure.sql` |
| `site_private.status_transitions` | `entity=notification_deliveries` | `exhausted` | `pending` | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |

- **NEXT_STEP_BY_STATUS** (`src/lib/customerAccount.ts`):
  ```ts
  new: 'Recebemos seu briefing. O próximo passo é a leitura pelo nosso time de especialistas.', triaged: 'Seu briefing está em análise. Em seguida montamos a curadoria das opções.', in_progress: 'Estamos selecionando produtos e quantidades. Depois disso a proposta fica disponível aqui.', quoted: 'Sua proposta está disponível acima. Abra o arquivo, confira as versões e envie um pedido de ajuste se precisar.', closed: 'Esta solicitação foi encerrada. Você pode usar o briefing como ponto de partida para uma nova solicitação.',
  ```

### E.3 Valores de status usados no código (escreve / compara / filtra)

| Campo | Valor | Uso | Onde |
|---|---|---|---|
| `status` | `attached` | compara, escreve | `src/lib/quoteReceipt.ts`<br>`src/pages/QuotePage.tsx`<br>`src/pages/QuoteSentPage.tsx` |
| `status` | `busy` | compara, escreve | `src/components/quiz/ShareResult.tsx`<br>`src/pages/SwipePage.tsx` |
| `status` | `closed` | compara, escreve | `src/lib/customerAccount.ts`<br>`src/pages/CustomerQuotePage.tsx` |
| `status` | `delivered` | compara | `api/notification-events-whatsapp.ts` |
| `status` | `done` | compara | `src/pages/IdeaAiPage.tsx` |
| `status` | `error` | compara, escreve | `src/components/quiz/ShareResult.tsx`<br>`src/pages/SwipePage.tsx` |
| `status` | `failed` | compara | `api/notification-events-whatsapp.ts` |
| `status` | `failing` | compara | `api/cron-watchdog.ts` |
| `status` | `foto-trocada` | compara | `src/pages/admin/AreaMarkerPage.tsx` |
| `status` | `idle` | escreve | `src/pages/SwipePage.tsx` |
| `status` | `in_progress` | compara | `src/lib/customerAccount.ts`<br>`src/pages/BackofficePage.tsx`<br>`src/pages/ContactBackofficePage.tsx` |
| `status` | `invalid` | compara, escreve | `api/briefing-assets.ts` |
| `status` | `late` | compara | `api/cron-watchdog.ts`<br>`src/pages/CommemorativeDatesPage.tsx` |
| `status` | `loading` | compara | `src/pages/IdeaAiPage.tsx` |
| `status` | `missing` | compara, escreve | `api/briefing-assets.ts` |
| `status` | `new` | compara | `src/pages/BackofficePage.tsx`<br>`src/pages/ContactBackofficePage.tsx` |
| `status` | `ok` | compara, escreve | `api/_lib/cronHeartbeats.ts`<br>`api/briefing-assets.ts`<br>`src/components/BackofficeApprovalActivity.tsx`<br>`src/components/approval/ApprovalResponses.tsx`<br>`src/lib/approvalResponses.ts` |
| `status` | `past` | compara | `src/pages/CommemorativeDatesPage.tsx` |
| `status` | `pending` | compara, escreve | `src/lib/quoteConfirmation.ts`<br>`src/lib/quoteReceipt.ts`<br>`src/pages/QuotePage.tsx`<br>`src/pages/QuoteSentPage.tsx` |
| `status` | `published` | compara, escreve | `shared/catalogEditorial.ts` |
| `status` | `quoted` | compara | `src/lib/customerAccount.ts`<br>`src/pages/BackofficePage.tsx` |
| `status` | `ready` | compara, escreve | `src/components/quiz/ShareResult.tsx`<br>`src/pages/SwipePage.tsx` |
| `status` | `sent` | compara, escreve | `api/_lib/commercialTeamAlerts.ts`<br>`api/notifications.ts`<br>`src/lib/quoteConfirmation.ts`<br>`src/pages/QuoteSentPage.tsx` |
| `status` | `triaged` | compara, escreve | `src/lib/commercialBackoffice.ts`<br>`src/lib/customerAccount.ts`<br>`src/pages/BackofficePage.tsx`<br>`src/pages/ContactBackofficePage.tsx` |
| `status` | `unavailable` | compara, escreve | `src/lib/approvalResponses.ts`<br>`src/lib/quoteConfirmation.ts` |
| `tipo` | `bastidores` | compara | `src/lib/trends.ts`<br>`src/pages/TrendsPage.tsx` |
| `tipo` | `conteudo` | escreve | `shared/knowledge.ts` |
| `tipo` | `tecnica` | compara | `api/_lib/ideasComposer.ts`<br>`api/ideas.ts`<br>`shared/knowledge.ts` |
| `type` | `IEND` | compara | `api/_lib/imageMetadata.ts` |
| `type` | `VP8X` | compara | `api/_lib/imageMetadata.ts` |
| `type` | `add` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `body` | escreve | `api/_lib/notificationProviders.ts` |
| `type` | `campaign` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `clear` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `constructor` | escreve | `api/notification-events-resend.ts` |
| `type` | `decision-group` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `delete` | compara | `src/components/SavedSelections.tsx` |
| `type` | `easter` | escreve | `src/lib/commemorativeDates.ts` |
| `type` | `email` | escreve | `src/pages/CustomerLoginPage.tsx` |
| `type` | `fixed` | compara, escreve | `src/lib/commemorativeDates.ts` |
| `type` | `kit-quantity` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `list` | compara | `src/components/ProductDescription.tsx` |
| `type` | `move` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `nth-weekday` | compara, escreve | `src/lib/commemorativeDates.ts` |
| `type` | `occasion` | escreve | `src/lib/analytics.ts` |
| `type` | `paragraph` | escreve | `src/components/ProductDescription.tsx` |
| `type` | `quantity` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `reason` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `remove` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `replace` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `replace-selection` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `reset` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `restore` | compara, escreve | `src/components/SavedSelections.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `restore-saved-selection` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `restore-selection` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `selection-idea` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `selection-title` | compara, escreve | `src/context/QuoteCartContext.tsx`<br>`src/context/quoteCartReducer.ts` |
| `type` | `template` | escreve | `api/_lib/notificationProviders.ts` |
| `type` | `text` | escreve | `api/_lib/notificationProviders.ts` |
| `role` | `anon` | compara | `shared/catalogAccess.ts`<br>`src/lib/siteSupabaseConfig.ts` |
| `phase` | `carregando` | compara | `src/pages/ApprovalPage.tsx`<br>`src/pages/ApprovalPrintPage.tsx`<br>`src/pages/MagazinePage.tsx`<br>`src/pages/MagazinePrintPage.tsx`<br>`src/pages/PresentPage.tsx` |
| `phase` | `denied` | compara | `src/components/BackofficeQuoteApproval.tsx` |
| `phase` | `erro` | compara | `src/pages/ApprovalPage.tsx`<br>`src/pages/ApprovalPrintPage.tsx`<br>`src/pages/MagazinePage.tsx`<br>`src/pages/MagazinePrintPage.tsx`<br>`src/pages/PresentPage.tsx` |
| `phase` | `indisponivel` | compara | `src/pages/ApprovalPage.tsx`<br>`src/pages/ApprovalPrintPage.tsx`<br>`src/pages/MagazinePage.tsx`<br>`src/pages/MagazinePrintPage.tsx`<br>`src/pages/PresentPage.tsx` |
| `phase` | `invalid` | compara | `src/components/BackofficeApprovalActivity.tsx` |
| `phase` | `loading` | compara | `src/components/BackofficeApprovalActivity.tsx`<br>`src/components/BackofficeQuoteApproval.tsx` |
| `phase` | `ok` | compara | `src/components/BackofficeApprovalActivity.tsx`<br>`src/components/BackofficeQuoteApproval.tsx` |
| `phase` | `pronto` | compara | `src/pages/ApprovalPage.tsx`<br>`src/pages/ApprovalPrintPage.tsx`<br>`src/pages/MagazinePage.tsx`<br>`src/pages/MagazinePrintPage.tsx`<br>`src/pages/PresentPage.tsx` |
| `phase` | `unavailable` | compara | `src/components/BackofficeApprovalActivity.tsx` |
| `phase` | `unreadable` | compara | `src/components/BackofficeQuoteApproval.tsx` |
| `state` | `copied` | compara | `src/components/QuoteDrawer.tsx` |
| `state` | `error` | compara | `src/components/product/DownloadPackButton.tsx`<br>`src/components/product/DownloadPackLink.tsx` |
| `state` | `limited` | compara | `src/components/QuoteDrawer.tsx` |
| `state` | `shared` | compara | `src/components/QuoteDrawer.tsx` |
| `state` | `working` | compara | `src/components/product/DownloadPackButton.tsx`<br>`src/components/product/DownloadPackLink.tsx` |
| `estado` | `erro` | compara | `src/components/product/SeeWithMyBrand.tsx` |
| `estado` | `gerando` | compara | `src/components/product/SeeWithMyBrand.tsx` |
| `estado` | `idle` | compara | `src/components/product/SeeWithMyBrand.tsx` |
| `stage` | `briefing` | compara | `src/lib/progressTrail.ts` |
| `stage` | `kit` | compara | `src/lib/progressTrail.ts` |
| `stage` | `selecao` | compara | `src/lib/progressTrail.ts` |

### E.4 Enums e listas de valores

| Nome | Valores | Onde |
|---|---|---|
| AiAgentKey | ideias \| kit \| copy | `api/_lib/aiProvider.ts` |
| FieldIssueCode | required \| invalid_type \| invalid_format \| invalid_value \| out_of_range \| below_minimum \| duplicate \| empty \| consent_required | `api/_lib/apiError.ts` |
| CommercialAlertChannel | webhook \| email | `api/_lib/commercialTeamAlerts.ts` |
| CommercialAlertResult | sent \| pending | `api/_lib/commercialTeamAlerts.ts` |
| ContractVersion | v1 \| v2 | `api/_lib/contractVersion.ts` |
| LeadKind | quote \| contact | `api/_lib/contracts.ts` |
| CronName | retention \| notifications \| commercial-alerts | `api/_lib/cronHeartbeats.ts` |
| ProviderEventApplyReason | duplicate \| delivery_not_found \| delivery_state_already_set | `api/_lib/siteDatabase.ts` |
| MotivoDaEspera | aguardando_assumir \| titular_retirou_consentimento \| marcado_como_spam \| sem_desfecho | `api/_lib/vigiaDoComercial.ts` |
| WebhookEventVersion | v1 \| v2 | `api/_lib/webhookVersion.ts` |
| SHARED_SELECTION_ACTIONS | 'create', 'read', 'revoke', 'approval-response', 'approval-responses', 'link-request', 'present' | `api/_lib/schemas/sharedSelection.ts` |
| CatalogEditorialStatus | published \| draft \| retired | `shared/catalogEditorial.ts` |
| IDEA_BUDGET_BANDS | { value: 'ate-2-mil', label: 'Até R$ 2 mil' }, { value: '2-a-10-mil', label: 'R$ 2 mil a 10 mil' }, { value: '10-a-30-mil', label: 'R$ 10 mil a 30 mil' }, { value: 'acima-30-mil', label: 'Acima de R$ 30 mil' }, { value: 'a-definir', label: 'Ainda não sei' }, | `shared/ideaBands.ts` |
| IDEA_QUANTITY_BANDS | { value: 'ate-50', label: 'Até 50 peças' }, { value: '51-200', label: '51 a 200 peças' }, { value: '201-500', label: '201 a 500 peças' }, { value: '501-2-mil', label: '501 a 2 mil peças' }, { value: 'acima-2-mil', label: 'Mais de 2 mil peças' }, { value: 'a-definir', label: 'Ainda não sei' }, | `shared/ideaBands.ts` |
| IDEA_AUDIENCES | { value: 'colaboradores', label: 'Colaboradores' }, { value: 'clientes', label: 'Clientes' }, { value: 'lideranca', label: 'Liderança' }, { value: 'parceiros', label: 'Parceiros' }, { value: 'publico-evento', label: 'Público de evento' }, { value: 'a-definir', label: 'Ainda não sei' }, | `shared/ideaBands.ts` |
| IDEA_DEADLINE_BANDS | { value: 'ate-15-dias', label: 'Até 15 dias' }, { value: 'ate-1-mes', label: 'Até 1 mês' }, { value: '1-a-3-meses', label: '1 a 3 meses' }, { value: 'acima-3-meses', label: 'Mais de 3 meses' }, { value: 'a-definir', label: 'Sem data definida' }, | `shared/ideaBands.ts` |
| IDEA_ORIGINS | 'pagina', 'quiz', 'swipe', 'dica' | `shared/ideaBands.ts` |
| IdeaLandingId | onboarding \| eventos \| clientes-vip \| sustentaveis | `shared/ideaLandingPages.ts` |
| KitAiMode | kit \| identity | `shared/kitAi.ts` |
| KIT_IDENTITY_ICONS | 'Gift', 'Package', 'Heart', 'Star', 'Sparkles', 'Coffee', 'Briefcase', 'Award', 'Leaf', 'Sun', 'Home', 'Users', 'Rocket', 'BookOpen', 'Smile', 'Zap', | `shared/kitAi.ts` |
| KIT_IDENTITY_COLORS | 'amarelo', 'azul', 'verde', 'laranja', 'rosa', 'roxo', 'turquesa', 'grafite', | `shared/kitAi.ts` |
| KnowledgeKind | tecnica \| material \| caixa \| prazo \| minimo | `shared/knowledge.ts` |
| EXPERIENCE_EXIT_VALUES | 'catalogo', 'contato' | `shared/persuasionLimits.ts` |
| CampaignMoment | onboarding \| evento \| relacionamento \| reconhecimento \| sazonal | `src/types.ts` |
| CampaignAudience | clientes \| colaboradores \| lideranca \| parceiros \| publico-evento | `src/types.ts` |
| CampaignScale | ate-50 \| 51-200 \| 201-500 \| 500-mais | `src/types.ts` |
| CampaignMood | util \| premium \| sustentavel \| tech \| afetivo \| divertido | `src/types.ts` |
| CampaignQuantity | ate-50 \| 50-200 \| 200-1000 \| 1000-mais | `src/types.ts` |
| QuoteBudgetRange | ate-25 \| 26-50 \| 51-100 \| 101-200 \| acima-200 \| a-definir | `src/types.ts` |
| QuoteBudgetScope | por-pessoa \| total | `src/types.ts` |
| QuoteResponseChannel | whatsapp \| email \| telefone \| sem-preferencia | `src/types.ts` |
| QuoteBrandAssetStatus | logo-pronto \| identidade-em-criacao \| preciso-de-ajuda | `src/types.ts` |
| QuoteDeadlineFlexibility | flexivel \| data-fixa | `src/types.ts` |
| FeedItemKind | produto \| ideia \| kit \| tendencia \| pergunta \| bastidores \| conta \| fecho \| prazo \| novidade | `src/components/feed/feedItems.ts` |
| SwipeDirection | save \| discard \| open | `src/components/gesture/useSwipeCard.ts` |
| SwipeCardLayer | top \| middle \| bottom | `src/components/swipe/SwipeCard.tsx` |
| NavigationSurface | header \| mobile_menu \| footer \| floating \| breadcrumb \| back \| back_to_results | `src/lib/analytics.ts` |
| OverlayName | selection \| mobile_menu \| filters \| comparison \| dialog | `src/lib/analytics.ts` |
| OverlayTrigger | header \| floating \| card \| product \| kit \| auto \| button | `src/lib/analytics.ts` |
| OverlayCloseVia | close_button \| backdrop \| escape \| navigation \| action | `src/lib/analytics.ts` |
| LoadSurface | catalog \| featured \| categories \| product \| related \| idea \| chunk | `src/lib/analytics.ts` |
| LoadFailureReason | network \| timeout \| server \| not_found \| unknown | `src/lib/analytics.ts` |
| DraftAgeBand | ate-1h \| ate-1d \| ate-7d \| acima-7d | `src/lib/analytics.ts` |
| FirstSelectionBand | ate-30s \| ate-2min \| ate-10min \| acima-10min | `src/lib/analytics.ts` |
| EditorialSource | idea \| occasion \| catalog_library \| campaign_finder | `src/lib/analytics.ts` |
| CatalogFilterDimension | categoria \| cor \| material \| campanha \| destaque \| personalizavel \| embalagem \| ocasiao \| ordem | `src/lib/analytics.ts` |
| FeedItemType | produto \| tendencia \| combinacao | `src/lib/analytics.ts` |
| PositionBand | 1-5 \| 6-20 \| 21+ | `src/lib/analytics.ts` |
| ExperienceOrigin | feed \| catalogo \| quiz \| swipe \| duelo \| kit \| revista \| ideias \| tendencias \| produto | `src/lib/analytics.ts` |
| VideoWatchedBand | 0-25 \| 25-50 \| 50-75 \| 75+ | `src/lib/analytics.ts` |
| ShareLandingOrigin | feed \| quiz \| swipe \| revista \| aprovacao \| presente \| reels \| tiktok | `src/lib/analytics.ts` |
| MockupSurface | produto \| feed \| catalogo | `src/lib/analytics.ts` |
| ExperienceSurface | feed \| quiz \| kit \| revista \| ideias \| tendencias \| combinacao | `src/lib/analytics.ts` |
| ShareMode | native \| copy | `src/lib/analytics.ts` |
| SwipeCardDirection | guardar \| descartar | `src/lib/analytics.ts` |
| MagazineOpenOrigin | link \| propria | `src/lib/analytics.ts` |
| TechniqueGroup | impressao \| gravacao \| bordado \| outra | `src/lib/analytics.ts` |
| IdeaErrorReason | network \| timeout \| rate_limited \| server \| validation \| unknown | `src/lib/analytics.ts` |
| ProductShareFormat | whatsapp_pdf \| whatsapp_link \| instagram_feed \| instagram_story \| instagram_carrossel \| copiar_link | `src/lib/analytics.ts` |
| SessionReturn | sim \| nao | `src/lib/analytics.ts` |
| ReturnDayBand | 1-7 \| 8-30 \| 31+ | `src/lib/analytics.ts` |
| ApprovalMarkAction | aprovo \| ajuste | `src/lib/approvalMark.ts` |
| ApprovalResponseAction | aprovo \| quero-mudar \| aprovo-com-ressalva | `src/lib/approvalResponses.ts` |
| LogoRejection | tipo \| tamanho \| consentimento \| direitos | `src/lib/brandKit.ts` |
| LOGO_ACCEPTED_TYPES | 'image/png', 'image/jpeg', 'image/svg+xml' | `src/lib/brandKit.ts` |
| BriefingAssetKind | logo \| reference | `src/lib/briefingAssets.ts` |
| BRIEFING_ASSET_MIME_TYPES | 'image/png', 'image/jpeg', 'image/webp' | `src/lib/briefingAssets.ts` |
| RESULT_NAMES | 'Rotina que fica', 'Evento que rende conversa', 'Boas-vindas com a cara da cultura', 'Reconhecimento com acabamento', 'Data especial sem clichê', 'Relação que continua', 'Presença que representa', 'Kit que abre assunto', | `src/lib/campaignResult.ts` |
| CampaignCardFormat | story \| feed | `src/lib/campaignShareCard.ts` |
| ProfileParam | todos \| destaques \| novos \| kits | `src/lib/catalogFilters.ts` |
| CatalogCollectionFormat | online \| pdf \| digital | `src/lib/catalogLibrary.ts` |
| CatalogCollectionTheme | people \| events \| impact \| products | `src/lib/catalogLibrary.ts` |
| OccasionAudience | clientes \| colaboradores \| eventos \| comunidade | `src/lib/commemorativeDates.ts` |
| OccasionKind | relacionamento \| cultura \| impacto \| sazonal | `src/lib/commemorativeDates.ts` |
| SiteQuoteOutcome | won \| lost | `src/lib/commercialBackofficeContract.ts` |
| SITE_QUOTE_STATUSES | 'new', 'triaged', 'in_progress', 'quoted', 'closed', 'spam' | `src/lib/commercialBackofficeContract.ts` |
| SITE_NOTIFICATION_SKIP_REASONS | 'locked', 'not_exhausted', 'erased', 'out_of_window', 'ineligible', | `src/lib/commercialBackofficeContract.ts` |
| SITE_LOSS_REASONS | { slug: 'preco', label: 'Preço acima do esperado' }, { slug: 'prazo', label: 'Prazo de entrega' }, { slug: 'atendimento', label: 'Atendimento' }, { slug: 'desistiu', label: 'Cliente desistiu da compra' }, { slug: 'concorrente', label: 'Fechou com concorrente' }, { slug: 'sem_resposta', label: 'Clien … | `src/lib/commercialBackofficeContract.ts` |
| QueueWaitTone | ok \| warning \| late | `src/lib/commercialSla.ts` |
| SITE_CONTACT_STATUSES | 'new', 'triaged', 'in_progress', 'closed', 'spam' | `src/lib/contactBackofficeContract.ts` |
| SITE_CONTACT_CHANNELS | 'email', 'telefone', 'whatsapp' | `src/lib/contactBackofficeContract.ts` |
| CustomerQuoteStatus | new \| triaged \| in_progress \| quoted \| closed | `src/lib/customerQuoteContract.ts` |
| DuelCriterionId | usage \| minimum \| customization \| engraving \| bestseller \| colors \| materials \| novelty | `src/lib/duel.ts` |
| ExperimentCohort | a \| b | `src/lib/experiments.ts` |
| FeatureFlag | feedMobile \| quizV2 \| swipe \| ideasAi \| magazine \| brandStudio \| trendsFeed \| catalogoContinuo | `src/lib/featureFlags.ts` |
| KitBoxFit | cabe \| apertado \| nao-cabe \| sem-medida | `src/lib/kitBuilder.ts` |
| AreaStatus | marcada \| sem-area \| foto-trocada | `src/lib/logoArea.ts` |
| MAGAZINE_MODELS | { id: 'editorial', label: 'Editorial', template: 0 }, { id: 'grade', label: 'Grade de catálogo', template: 1 }, { id: 'conjunto', label: 'Conjunto de presentes', template: 2 }, { id: 'corporativo', label: 'Corporativo', template: 3 }, | `src/lib/magazines.ts` |
| NavTask | encontrar \| montar \| apresentar \| falar | `src/lib/navigation.ts` |
| ProductBadgeKind | new \| usage \| kit \| personalizable | `src/lib/productBadges.ts` |
| PhotoMime | image/png \| image/jpeg | `src/lib/productPackMedia.ts` |
| ShareFormat | feed \| story | `src/lib/productShareCard.ts` |
| TrailStage | ideia \| selecao \| kit \| briefing | `src/lib/progressTrail.ts` |
| BUDGET_SCOPE_OPTIONS | { value: 'por-pessoa', label: 'Por pessoa' }, { value: 'total', label: 'Total da ação' }, | `src/lib/quoteBriefing.ts` |
| ConfirmationDeliveryStatus | sent \| pending \| not_requested \| unavailable | `src/lib/quoteConfirmation.ts` |
| QUOTE_REASON_CHOICES | { id: 'util', label: 'Útil no dia a dia' }, { id: 'bonito', label: 'Bonito de dar' }, { id: 'verba', label: 'Cabe na verba' }, | `src/lib/quoteItems.ts` |
| RouteSkeletonKind | grid \| detail \| form \| list | `src/lib/routeSkeletonKind.ts` |
| SwipeStyleKey | util \| premium \| origem \| tech \| afetivo \| divertido \| rotina \| abertura | `src/lib/swipeStyle.ts` |
| SwipeStyleBasis | estilo \| uso | `src/lib/swipeStyle.ts` |
| UsageIndexFonte | asi \| cliente \| interno \| propria | `src/lib/usageIndex.ts` |
| Onde | mesa \| bolso \| casa \| evento | `src/lib/usageQuickCheck.ts` |
| Frequencia | todo-dia \| toda-semana \| as-vezes | `src/lib/usageQuickCheck.ts` |
| Visivel | sim \| so-quem-usa | `src/lib/usageQuickCheck.ts` |
| PERGUNTAS_USO | PERGUNTA_ONDE, PERGUNTA_FREQUENCIA, PERGUNTA_VISIVEL | `src/lib/usageQuickCheck.ts` |
| CatalogHistoryPolicy | push \| replace | `src/lib/useCatalogPageState.ts` |
| VisitorErrorContext | quote \| contact | `src/lib/visitorErrors.ts` |
| OtpChannel | email \| whatsapp | `src/lib/auth/providers.ts` |
| LogoDirection | left \| right \| up \| down | `src/lib/mockup/logoPlacement.ts` |
| MagazinePageKind | capa \| secao \| itens \| fecho | `src/lib/pg4/magazine/types.ts` |
| PRICE_BAND_QUANTITIES | 100, 300, 500 | `src/lib/pg4/pricing/priceBands.ts` |

## F. Validações de entrada

### F.1 Schemas Zod

- **eventSchema** (`api/client-errors.ts`, z.object):
  ```ts
  { occurrence: z.string().uuid(), occurredAt: z.string().datetime({ offset: true }).optional(), errorClass: z.string().min(1).max(80).optional(), route: z.string().max(200).optional(), // `unknown` existe: navegador que não se declara ainda precisa ser contado. userAgentKind: z.enum(["desktop", "mobile", "tablet", "bot", "unknown"]), incidentId: z.string().min(1).max(16).optional(), reason: z.string().regex(REASON).optional(), commit: z.string().min(7).max(40).optional(), }
  ```
- **bodySchema** (`api/client-errors.ts`, z.object):
  ```ts
  { events: z.array(eventSchema).min(1).max(MAX_EVENTS), }
  ```
- **cnpjRequestSchema** (`api/cnpj.ts`, z.object):
  ```ts
  { cnpj: z.string().trim(), }
  ```
- **ideaRequestSchema** (`api/ideas.ts`, z.object):
  ```ts
  { texto: z.string().trim().min(12, 'Conte um pouco mais sobre a campanha.').max(IDEA_TEXT_LIMIT), verba: z.enum(values(IDEA_BUDGET_BANDS)).default('a-definir'), quantidade: z.enum(values(IDEA_QUANTITY_BANDS)).default('a-definir'), publico: z.enum(values(IDEA_AUDIENCES)).default('a-definir'), prazo: z.enum(values(IDEA_DEADLINE_BANDS)).optional(), origem: z.enum(IDEA_ORIGINS).default('pagina'), }
  ```
- **kitAiRequestSchema** (`api/kit-ai.ts`, z.discriminatedUnion):
  ```ts
  'mode', [ z.object({ mode: z.literal('kit'), texto: z.string().trim().min(12, 'Conte um pouco mais sobre o kit.').max(KIT_AI_TEXT_LIMIT), }), z.object({ mode: z.literal('identity'), nome: z.string().trim().min(2, 'Dê um nome ao kit.').max(KIT_IDENTITY_NAME_LIMIT), }), ]
  ```
- **kitAnswerSchema** (`api/kit-ai.ts`, z.object):
  ```ts
  { kitType: z.union([z.string(), z.null()]).optional(), justificativa: z.string().optional(), categorias: z.array(z.string()).optional(), caixa: z.union([z.string(), z.null()]).optional(), nome: z.string().optional(), cor: z.union([z.string(), z.null()]).optional(), icone: z.union([z.string(), z.null()]).optional(), }
  ```
- **searchIntentSchema** (`api/search-intent.ts`, z.object):
  ```ts
  { termos: z.array(z.string().trim().max(60)).max(5).optional(), foraDoTema: z.boolean().optional(), }
  ```
- **replySchema** (`api/_lib/aiProvider.ts`, z.object):
  ```ts
  { response: z.string().min(1), session_id: z.string().optional(), }
  ```
- **ideaModelSchema** (`api/_lib/ideasComposer.ts`, z.object):
  ```ts
  { caminhos: z.array(z.object({ nome: z.string().trim().min(3).max(60), ideia: z.string().trim().min(10).max(240), mecanica: z.string().trim().min(5).max(240), tecnicaId: z.string().trim().max(60).nullable().optional(), skus: z.array(z.string().trim()).min(1).max(6), reuniao: z.string().trim().min(5).max(240), })).min(IDEA_PATHS).max(6), }
  ```
- **calendarDate** (`api/_lib/schemas/lead.ts`, z.string, encadeia refine):
  ```ts
  
  ```
- **imageUrl** (`api/_lib/schemas/lead.ts`, z.union):
  ```ts
  [ z.string().trim().refine((value) => value === '' || value.startsWith('/')), z.string().trim().pipe(z.url()).refine((value) => { try { const parsed = new URL(value); return parsed.protocol === 'https:' && !parsed.username && !parsed.password; } catch { return false; } }), ]
  ```
- **colorHex** (`api/_lib/schemas/lead.ts`, z.string, encadeia refine):
  ```ts
  
  ```
- **variantId** (`api/_lib/schemas/lead.ts`, z.string, encadeia refine):
  ```ts
  
  ```
- **instanteEnviado** (`api/_lib/schemas/lead.ts`, z.string, encadeia refine):
  ```ts
  
  ```
- **leadConsentSchema** (`api/_lib/schemas/lead.ts`, z.object):
  ```ts
  { accepted: z.literal(true), // D8: a forma aceita a vigente e as anteriores; a data-limite de cada uma é // responsabilidade do normalizador (api/_lib/contracts.ts), não do schema. noticeVersion: z.enum([PRIVACY_NOTICE_VERSION, ...(Object.keys(PREVIOUS_PRIVACY_NOTICE_VERSIONS) as PreviousPrivacyNoticeVersion[])]), acceptedAt: instanteEnviado.optional(), }
  ```
- **campaignSchema** (`api/_lib/schemas/lead.ts`, z.object):
  ```ts
  { source: z.enum(['finder', 'commemorative_date', 'feed']), moment: z.enum(['onboarding', 'evento', 'relacionamento', 'reconhecimento', 'sazonal']).optional(), audience: z.enum(['clientes', 'colaboradores', 'lideranca', 'parceiros', 'publico-evento']).optional(), scale: z.enum(['ate-50', '51-200', '201-500', '500-mais']).optional(), mood: z.enum(['util', 'premium', 'sustentavel', 'tech', 'afetivo', 'divertido']).optional(), occasion: z.object({ id: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/i), name: z.string().trim().min(1).max(120), date: calendarDate, }).optional(), }
  ```
- **briefingSchema** (`api/_lib/schemas/lead.ts`, z.object):
  ```ts
  { actionName: z.string().trim().max(100).optional(), budgetRange: z.enum(['ate-25', '26-50', '51-100', '101-200', 'acima-200', 'a-definir']).optional(), budgetScope: z.enum(['por-pessoa', 'total']).optional(), eventDate: calendarDate.optional(), deadlineFlexibility: z.enum(['flexivel', 'data-fixa']).optional(), responseChannel: z.enum(['whatsapp', 'email', 'telefone', 'sem-preferencia']).optional(), brandAssetStatus: z.enum(['logo-pronto', 'identidade-em-criacao', 'preciso-de-ajuda']).optional(), }
  ```
- **pageUrlSchema** (`api/_lib/schemas/lead.ts`, z.string, encadeia refine):
  ```ts
  
  ```
  - Regras cruzadas (refine): “https:”
- **pageIdentifierSchema** (`api/_lib/schemas/pages.ts`, z.string):
  ```ts
  
  ```
- **staticPageSchema** (`api/_lib/schemas/pages.ts`, z.string):
  ```ts
  
  ```
- **parsed** (`api/_lib/schemas/whatsappEvent.ts`, z.array):
  ```ts
  z.looseObject({ title: z.unknown().optional(), code: z.unknown().optional() })
  ```

### F.2 react-hook-form (register/rules)

_nenhum item encontrado_

### F.3 Restrições em inputs HTML (required/min/max/pattern)

| Campo | Restrições | Arquivo |
|---|---|---|
| `inputId` | type=email, max | `src/components/BackofficeSuppressionLookup.tsx` |
| `conversation-name` | max | `src/components/ConversationForm.tsx` |
| `conversation-email` | type=email, max | `src/components/ConversationForm.tsx` |
| `conversation-phone` | type=tel, max | `src/components/ConversationForm.tsx` |
| `conversation-message` | max | `src/components/ConversationForm.tsx` |
| `approval-adjustment` | max | `src/components/approval/ApproveActions.tsx` |
| `brand-account-name` | max | `src/components/brand/BrandKitAccount.tsx` |
| `kit-prompt-texto` | max | `src/components/kit/KitPrompt.tsx` |
| `price-bands-qtd` | type=number, min=1, step=1 | `src/components/product/PriceBands.tsx` |
| `quiz-share-name` | max | `src/components/quiz/ShareResult.tsx` |
| `proposal-valid` | type=date | `src/pages/BackofficePage.tsx` |
| `dates-search` | max | `src/pages/CommemorativeDatesPage.tsx` |
| `customer-email` | type=email, required | `src/pages/CustomerLoginPage.tsx` |
| `customer-password` | type=passwordVisible ? , min, required | `src/pages/CustomerLoginPage.tsx` |
| `customer-code` | max | `src/pages/CustomerLoginPage.tsx` |
| `customer-adjustment-message` | disabled=adjustmentState === , max | `src/pages/CustomerQuotePage.tsx` |
| `customer-phone-input` | type=tel, max, disabled=phoneState ===  | `src/pages/CustomerQuotePage.tsx` |
| `idea-ai-texto` | max | `src/pages/IdeaAiPage.tsx` |
| `idea-setor` | max | `src/pages/IdeaAiPage.tsx` |
| `product-quantity` | type=number, min=product.minQuantity, max=999999, min | `src/pages/ProductPage.tsx` |
| `quiz-deadline` | type=date | `src/pages/QuizPage.tsx` |
| `quiz-name` | max | `src/pages/QuizPage.tsx` |
| `name` | max | `src/pages/QuotePage.tsx` |
| `cnpj` | max | `src/pages/QuotePage.tsx` |
| `company` | max | `src/pages/QuotePage.tsx` |
| `sector` | max | `src/pages/QuotePage.tsx` |
| `email` | type=email, max | `src/pages/QuotePage.tsx` |
| `phone` | type=tel, max | `src/pages/QuotePage.tsx` |
| `city` | max | `src/pages/QuotePage.tsx` |
| `deadline` | type=date, min=minimumDeadline | `src/pages/QuotePage.tsx` |
| `actionName` | max | `src/pages/QuotePage.tsx` |
| `eventDate` | type=date, min=minimumDeadline | `src/pages/QuotePage.tsx` |
| `notes` | max | `src/pages/QuotePage.tsx` |
| `new-password` | type=passwordVisible ? , min, disabled=pending | `src/pages/SetPasswordPage.tsx` |
| `confirm-password` | type=passwordVisible ? , min, disabled=pending | `src/pages/SetPasswordPage.tsx` |
| `swipe-team-name` | max | `src/pages/SwipePage.tsx` |

## G. Fórmulas e derivações (como valores são calculados)

### G.1 Colunas calculadas no banco

_nenhum item encontrado_

### G.2 Views (consultas derivadas)

| View | SELECT |
|---|---|
| `v_site_demand_by_sector` | `with demand as ( select translate(lower(btrim(q.request_metadata #>> '{sector}')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn') as sector, i.product_slug as category, q.id from site_private.quote_requests q join site_private.quote_items i on i.quote_request_id = q.id where q.status <> 'sp …` |
| `evento_fila_saude` | `select d.nome as destino, d.ativo, count(*) filter (where e.status = 'pendente') as pendentes, count(*) filter (where e.status in ('erro', 'enviando') and e.ultimo_erro is not null) as com_erro, count(*) filter (where e.status = 'morto') as mortos, (select count(*) from public.evento_publicacao_falh …` |
| `evento_fila_motivos` | `select 'sem_destino'::text as motivo, null::text as destino, count(*)::bigint as quantidade, min(f.criado_em) as mais_antiga from public.evento_publicacao_falha f where f.motivo = 'sem_destino' and f.republicado_em is null group by 1 union all select 'erro_ao_publicar', null, count(*), min(f.criado_ …` |
| `evento_inbox_sem_tratador` | `select i.tipo, i.origem, count(*)::bigint as quantidade, min(i.recebido_em) as mais_antigo, max(i.recebido_em) as mais_recente from public.evento_inbox i where i.processado_em is null and (i.motivo = 'sem_tratador' or exists (select 1 from public.evento_inbox_erros x where x.evento_id = i.evento_id …` |
| `evento_rota_saude` | `select d.nome as destino, d.ativo, case when not d.ativo then 'desligado' when t.status is null then 'sem_teste' when t.status = 'entregue' then 'ok' when t.status in ('pendente', 'enviando') and t.ultimo_erro is null then 'aguardando' else 'falhando' end as situacao, t.pedido_em as ultimo_teste_em, …` |
| `evento_rota_entrada` | `select i.origem, max(i.recebido_em) as ultimo_teste_recebido_em, count(*)::bigint as testes_recebidos from public.evento_inbox i where i.tipo = 'kit.rota.teste' group by i.origem` |

### G.3 Funções de cálculo/decisão no código

- **janelaValida(valor: unknown)** — `api/funnel.ts`
  ```
  const dias = Number(valor); if (!Number.isFinite(dias)) return JANELA_PADRAO_DIAS; return Math.min(Math.max(Math.trunc(dias), 1), JANELA_MAXIMA_DIAS);
  ```
- **applyResendEvent(payload: ResendWebhookPayload, version: WebhookEventVersion, eventType: ResendEventType, emailId: string, providerEventI)** — `api/notification-events-resend.ts`
  ```
  // `switch` com `default` em vez de `version !== 'v1'`: no dia em que a união // `WebhookEventVersion` crescer, o compilador aponta o caso faltante aqui em // vez de deixar um v2 cair silenciosamente no 400. switch (version) { case 'v1': case 'v2': // O evento é o mesmo nas duas; só a resposta a defeito permanente muda, // e isso é decidido em `acknowledgePermanentDefect`. return applyResendEventV1(payload, eventType, emailId, providerEventId, version); default: return json(400, { error: 'unsupp …
  ```
- **applyResendEventV1(payload: ResendWebhookPayload, eventType: ResendEventType, emailId: string, providerEventId: string, version: WebhookEve)** — `api/notification-events-resend.ts`
  ```
  let occurredAt = new Date().toISOString(); if (payload.created_at !== undefined) { const parsed = new Date(payload.created_at); // Carimbo de hora que não é data é defeito permanente: o mesmo corpo vai // falhar em toda reentrega. if (Number.isNaN(parsed.getTime())) { return acknowledgePermanentDefect(version, 'invalid_event_timestamp', 'O evento traz um carimbo de hora inválido.'); } occurredAt = parsed.toISOString(); } const controller = new AbortController(); const timeout = setTimeout(() => …
  ```
- **applyStatus(status: WhatsAppStatus, version: WebhookEventVersion)** — `api/notification-events-whatsapp.ts`
  ```
  // A versão é decidida uma vez em `applyWhatsAppEvent`, no nível do lote. A // guarda que existia aqui transformava versão não suportada em `'ignored'` → // 200 `{ ok: true }`: a Meta marcaria o lote como entregue e nunca o // reentregaria. Como só a v1 chega até aqui, o parâmetro fica para o dia em // que o despacho por versão descer para o status. void version; // E-012: status com tipo inesperado é ignorado (200), em vez de virar // TypeError → 500 → reentrega infinita da Meta. Os demais da l …
  ```
- **applyStatusesWithLimit(statuses: WhatsAppStatus[], limit: number, version: WebhookEventVersion)** — `api/notification-events-whatsapp.ts`
  ```
  const outcomes: StatusOutcome[] = []; for (let start = 0; start < statuses.length; start += limit) { const slice = statuses.slice(start, start + limit); outcomes.push(...await Promise.all(slice.map((status) => applyStatus(status, version)))); } return outcomes;
  ```
- **applyWhatsAppEvent(payload: WhatsAppEvent, version: WebhookEventVersion)** — `api/notification-events-whatsapp.ts`
  ```
  // `switch` com `default` em vez de `version !== 'v1'`: quando a união // `WebhookEventVersion` crescer, o compilador aponta o caso faltante aqui. switch (version) { case 'v1': case 'v2': // O lote é aplicado igual nas duas; só a resposta a defeito permanente // muda, e isso é decidido em `acknowledgePermanentDefect`. break; default: return json(400, { error: 'unsupported_webhook_version', message: UNSUPPORTED_WEBHOOK_VERSION_MESSAGE }); } const versionHeaders = webhookVersionHeaders(version); c …
  ```
- **validCalendarDate(value: string, field: string)** — `api/_lib/contracts.ts`
  ```
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`); const date = new Date(`${value}T00:00:00.000Z`); if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) { throw fieldError(field, 'invalid_format', `O campo ${field} é inválido.`); } return value;
  ```
- **invalidJson()** — `api/_lib/leadHandler.ts`
  ```
  return new RequestValidationError('O corpo da solicitação não contém JSON válido.', 400, 'invalid_request', [], true);
  ```
- **validateOrigin(request: ApiRequest)** — `api/_lib/leadHandler.ts`
  ```
  const origin = header(request, 'origin'); const allowedOrigins = allowedSiteOrigins(); if (!allowedOrigins.size) { throw new RequestValidationError('O recebimento online ainda não está configurado.', 503, 'origin_not_configured'); } if (!allowedOrigins.has(origin)) { throw new RequestValidationError('Origem não autorizada.', 403, 'origin_not_allowed'); }
  ```
- **valor(tipo: string)** — `api/_lib/notificationProviders.ts`
  ```
  partes.find((parte) => parte.type === tipo)?.value ?? '';
  ```
- **valor(tipo: string)** — `api/_lib/pedidosParados.ts`
  ```
  partes.find((parte) => parte.type === tipo)?.value ?? '';
  ```
- **validProductIdentifier(value: string)** — `api/_lib/publicProductPage.ts`
  ```
  return UUID_PATTERN.test(value) || SLUG_PATTERN.test(value);
  ```
- **validDate(value: string)** — `shared/catalogEditorial.ts`
  ```
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const [year, month, day] = value.split('-').map(Number); const candidate = new Date(Date.UTC(year!, month! - 1, day!)); return candidate.getUTCFullYear() === year && candidate.getUTCMonth() === month! - 1 && candidate.getUTCDate() === day;
  ```
- **emailIsValid(value: string)** — `shared/contactRules.ts`
  ```
  return EMAIL_PATTERN.test(value.trim());
  ```
- **phoneIsValid(value: string)** — `shared/contactRules.ts`
  ```
  const digits = phoneDigits(value); return digits.length >= PHONE_MIN_DIGITS;
  ```
- **applyKitSuggestion(raw: KitAiRawAnswer | null, input: { text: string; templates: readonly KitAiCatalogEntry[]; boxes: readonly { id: string)** — `shared/kitAi.ts`
  ```
  const rejected: string[] = []; const categoriesAllowed = new Set(input.allowedCategories.map(normalize)); const categoriesByNormalized = new Map(input.allowedCategories.map((category) => [normalize(category), category])); const boxEntries: [string, string][] = input.boxes.flatMap((box) => [[normalize(box.id), box.id], [normalize(box.name), box.id]] as [string, string][]); const boxesByNormalized = new Map<string, string>(boxEntries); let templateId: string | null = null; const wanted = normalize …
  ```
- **applyKitIdentitySuggestion(raw: KitAiRawAnswer | null)** — `shared/kitAi.ts`
  ```
  const rejected: string[] = []; let nome: string | null = null; if (typeof raw?.nome === 'string') { const clean = raw.nome.replace(/\s+/g, ' ').trim(); if (clean && clean.length <= KIT_IDENTITY_NAME_LIMIT && !NEGATIVE_LABEL.test(clean)) nome = clean; else if (clean) rejected.push('nome'); } let cor: KitIdentityColor | null = null; const wantedColor = normalize(raw?.cor); if (wantedColor) { const found = KIT_IDENTITY_COLORS.find((color) => normalize(color) === wantedColor); if (found) cor = found …
  ```
- **applySearchIntent(plan: SearchIntentPlan, answer: SearchIntentAnswer | null)** — `shared/searchIntent.ts`
  ```
  const groups = plan.groups.map((group) => [...group]); const known = new Set(groups.flat().map(normalizeIntentTerm)); if (!answer) return { groups, inScope: true, source: 'fallback', rejected: [] }; if (answer.foraDoTema) return { groups: [], inScope: false, source: 'assisted', rejected: [] }; const rejected: string[] = []; const added: string[][] = []; const raw = Array.isArray(answer.termos) ? answer.termos : []; for (const item of raw) { if (added.length >= SEARCH_INTENT_LIMIT) break; if (typ …
  ```
- **validate(lead: ContactLead)** — `src/components/ConversationForm.tsx`
  ```
  const errors: Partial<Record<keyof ContactLead, string>> = {}; if (lead.name.trim().length < 2) errors.name = 'Conte para a gente como chamar você.'; if (!emailIsValid(lead.email)) errors.email = 'Informe um e-mail válido.'; if (lead.phone && !phoneIsValid(lead.phone)) errors.phone = 'Inclua o DDD ou deixe o telefone em branco.'; else if (!lead.phone && (lead.responseChannel === 'telefone' || lead.responseChannel === 'whatsapp')) { errors.phone = `Informe um telefone com DDD para conversarmos ${ …
  ```
- **validateField(key: 'name' | 'email' | 'phone')** — `src/components/ConversationForm.tsx`
  ```
  if (submittingRef.current) return; // Avalia só na hora de mostrar: entre o blur e o fim do clique o canal pode ter mudado. afterPointerRelease(() => { const message = validate(leadRef.current)[key]; if (message) setErrors((current) => ({ ...current, [key]: message })); });
  ```
- **sumPriceBands(itens: readonly ApprovalPriceSumItem[], faixasPorSku: Record<string, PriceBand[]>)** — `src/components/approval/ApprovalPriceSum.tsx`
  ```
  const somas: ItemSum[] = []; for (const item of itens) { const faixa = estimateForQuantity(faixasPorSku[item.sku] ?? [], item.quantity); if (!faixa) continue; somas.push({ sku: item.sku, name: item.name, quantidade: Number(item.quantity), faixa, total: Number((faixa.aPartirDe * Number(item.quantity)).toFixed(2)) }); } return somas;
  ```
- **FeedBar()** — `src/components/feed/FeedBar.tsx`
  ```
  const cart = useQuoteCart(); const auth = useCustomerAuth(); const accountTo = auth.user ? '/minha-conta' : '/entrar'; return ( <nav className="feed-bar" aria-label="Navegação do feed"> <Link className="feed-bar__action" to="/"> <House size={22} aria-hidden="true" /> <span>Início</span> </Link> <Link className="feed-bar__action" to="/catalogo"> <Search size={22} aria-hidden="true" /> <span>Buscar</span> </Link> <button type="button" className="feed-bar__action" onClick={() => cart.setDrawerOpen( …
  ```
- **FeedItemActions({ item, onPreview, onNotice, onEngage }: FeedItemActionsProps)** — `src/components/feed/FeedItemActions.tsx`
  ```
  const cart = useQuoteCart(); const saved = item.kind === 'produto' && cart.items.some((entry) => entry.productId === item.product.id); const location = useLocation(); const target = feedItemTarget(item); const limited = cart.selectionLimitReached || cart.itemCount >= MAX_QUOTE_ITEMS; // Z-073: depois de guardar, o item pergunta o motivo uma vez, sem obrigar. const [reasonFor, setReasonFor] = useState<CatalogProduct | null>(null); const webview = isInAppWebview(); function save() { if (item.kind …
  ```
- **FeedReasonSheet({ product, onClose }: { product: CatalogProduct; onClose: ()** — `src/components/feed/FeedItemActions.tsx`
  ```
  void }) {
  ```
- **FeedPreviewSheet({ item, onClose }: { item: FeedItem; onClose: ()** — `src/components/feed/FeedItemActions.tsx`
  ```
  void }) {
  ```
- **FeedItemSlot({ item, context, onNotice, onEngage }: FeedItemSlotProps)** — `src/components/feed/FeedItemActions.tsx`
  ```
  const cart = useQuoteCart(); const [previewOpen, setPreviewOpen] = useState(false); const [flash, setFlash] = useState(false); const longPressTimer = useRef<number | null>(null); const tapTimer = useRef<number | null>(null); const pressedAnchor = useRef<HTMLAnchorElement | null>(null); const replaying = useRef(false); const suppressClick = useRef(false); const startPoint = useRef<{ x: number; y: number } | null>(null); const Renderer = feedRendererFor(item.kind); if (!Renderer) { reportClientErr …
  ```
- **FeedJourneyChip({ campaign, onChange }: { campaign?: CampaignBrief; onChange: ()** — `src/components/feed/FeedJourneyChip.tsx`
  ```
  void }) {
  ```
- **offlineFeedItems()** — `src/components/feed/FeedShell.tsx`
  ```
  const items: FeedItem[] = []; const idea = ideaLandings[0]; if (idea) items.push(ideaFeedItem(idea, [])); const trend = catalogEditorialEntries['novas-tendencias']; if (trend && featureFlagEnabled('trendsFeed')) { items.push({ kind: 'tendencia', id: 'tendencia-offline', title: trend.title, summary: trend.description, href: '/catalogo?perfil=novos&origem=colecao', }); } return items;
  ```
- **FeedSkeleton()** — `src/components/feed/FeedShell.tsx`
  ```
  return ( <div className="feed-skeleton" aria-hidden="true"> <span className="feed-skeleton__media" /> <span className="feed-skeleton__line" /> <span className="feed-skeleton__line feed-skeleton__line--short" /> <span className="feed-skeleton__actions" /> </div> );
  ```
- **FeedShell({ items, label, loading = false, failed = false, onRetry, campaign, onAnswer, onChangeJourney, }: FeedShellProps)** — `src/components/feed/FeedShell.tsx`
  ```
  // Z-074: a ordem comeca igual ao que veio do servidor e so a cauda muda, // conforme o que a pessoa le, guarda ou abre nesta visita. const [order, setOrder] = useState<FeedItem[]>(items); const affinityRef = useRef(readFeedAffinityProfile()); const count = order.length; const headerOffset = useHeaderOffset(); const { containerRef, itemHeight, activeIndex, window: visible, goTo } = useFeedPosition(count); useEffect(() => { setOrder(items); }, [items]); const engage = useCallback((item: FeedItem, …
  ```
- **feedAnalyticsType(kind: FeedItemKind)** — `src/components/feed/feedItems.ts`
  ```
  return ANALYTICS_TYPE[kind];
  ```
- **feedRendererFor(kind: string)** — `src/components/feed/feedItems.ts`
  ```
  return isFeedItemKind(kind) ? FEED_RENDERERS[kind] : undefined;
  ```
- **feedMediaOf(item: FeedItem)** — `src/components/feed/feedPreload.ts`
  ```
  poster?: string; video?: string
  ```
- **preloadFeedWindow(items: FeedItem[], activeIndex: number)** — `src/components/feed/feedPreload.ts`
  ```
  posters: string[]; videos: string[]
  ```
- **preloadedFeedMedia()** — `src/components/feed/feedPreload.ts`
  ```
  posters: string[]; videos: string[]
  ```
- **resetFeedPreload()** — `src/components/feed/feedPreload.ts`
  ```
  posters.clear(); videos.clear();
  ```
- **feedKitTemplate(campaign?: CampaignBrief)** — `src/components/feed/useFeedSource.ts`
  ```
  const id = kitTemplateIdForBrief(campaign); return kitTemplates.find((template) => template.id === id) ?? EDITORIAL_KIT!;
  ```
- **FeedPriceLine({ sku, className }: FeedPriceLineProps)** — `src/components/product/FeedPriceLine.tsx`
  ```
  const faixa = useMenorPriceBand(sku); if (!faixa) return null; return ( <p className={className ? `price-hint ${className}` : 'price-hint'}> a partir de {formatarMoeda(faixa.aPartirDe, faixa.moeda)} <span className="price-hint__base"> ({faixa.quantidade} un.)</span> </p> );
  ```
- **PriceBands({ sku, faixas, quantidadeInicial }: PriceBandsProps)** — `src/components/product/PriceBands.tsx`
  ```
  const [carregadas, setCarregadas] = useState<PriceBand[] | null>(faixas ?? null); const [quantidade, setQuantidade] = useState(quantidadeInicial ?? PRICE_BAND_QUANTITIES[0]); useEffect(() => { if (faixas) { setCarregadas(faixas); return; } let vivo = true; const controller = new AbortController(); void fetchPriceBands(sku, { signal: controller.signal }).then((lista) => { if (vivo) setCarregadas(lista); }); return () => { vivo = false; controller.abort(); }; }, [sku, faixas]); const estimativa = …
  ```
- **shouldTrackFeedItemView(position: number, sessionSelected: boolean)** — `src/lib/analytics.ts`
  ```
  return position <= FEED_VIEW_ITEM_LIMIT || sessionSelected;
  ```
- **draftIsComplete(draft: BrandKitDraft | null)** — `src/lib/brandKit.ts`
  ```
  return Boolean(draft?.logoDataUrl && draft.primary && draft.rightsDeclared);
  ```
- **campaignScore(product: CatalogProduct, campaign?: CampaignSelection)** — `src/lib/catalogRanking.ts`
  ```
  if (!campaign) return 0; let score = 0; const haystack = searchableProductText(product); if (campaign.audience === 'publico-evento' && product.allowsPersonalization) score += 6; if (campaign.scale === '500-mais' && product.minQuantity <= 500) score += 6; if (campaign.scale === '201-500' && product.minQuantity <= 500) score += 4; if (campaign.scale === '51-200' && product.minQuantity <= 200) score += 4; if (campaign.scale === 'ate-50' && product.minQuantity <= 50) score += 4; if (campaign.mood == …
  ```
- **scoreProduct(product: CatalogProduct, context: CatalogRankingContext)** — `src/lib/catalogRanking.ts`
  ```
  const haystack = searchableProductText(product); const matches = queryTokens(context.query).reduce((total, token) => total + (haystack.includes(token) ? 12 : 0), 0); return matches + (product.isFeatured ? 5 : 0) + (product.isBestseller ? 3 : 0) + (product.isNew ? 2 : 0) + (product.isKit ? 1 : 0) + campaignScore(product, context.campaign);
  ```
- **rankCatalogProducts(products: CatalogProduct[], context: CatalogRankingContext = {})** — `src/lib/catalogRanking.ts`
  ```
  return rankProducts(products, context);
  ```
- **rankProducts(products: CatalogProduct[], context: CatalogRankingContext, adjustment: (product: CatalogProduct)** — `src/lib/catalogRanking.ts`
  ```
  number = () => 0): CatalogProduct[] {
  ```
- **rankRelatedProducts(products: CatalogProduct[], product: CatalogProduct, campaign?: CampaignSelection)** — `src/lib/catalogRanking.ts`
  ```
  const anchorMaterials = new Set(product.materials.map(normalizeSearchText).filter(Boolean)); // Afinidade e diversidade participam da mesma ordenação. Um segundo sort // após diversify() parecia inocente, mas recolocava materiais/famílias // repetidos no topo e anulava a escolha de descoberta. return rankProducts(products.filter((candidate) => candidate.id !== product.id), { query: product.name, campaign, }, (candidate) => Number(candidate.mainCategoryId === product.mainCategoryId) * 10 + Number …
  ```
- **podeCelebrar()** — `src/lib/celebration.ts`
  ```
  if (typeof window === 'undefined' || typeof document === 'undefined') return false; if (document.visibilityState === 'hidden') return false; return typeof window.matchMedia === 'function' ? !window.matchMedia(PREFERE_MENOS_MOVIMENTO).matches : true;
  ```
- **invalid()** — `src/lib/customerQuoteContract.ts`
  ```
  throw new Error('invalid_customer_quote_response');
  ```
- **ideaFeedItem(landing: IdeaLanding, products: CatalogProduct[])** — `src/lib/feedEditorial.ts`
  ```
  const picked = pickIdeaProducts(products, landing); return { kind: 'ideia', id: `ideia-${landing.id}`, title: landing.title, summary: landing.description, href: `/ideias/${landing.id}`, catalogHref: ideaCatalogUrl(landing), ...(picked.length > 0 ? { products: picked } : {}), };
  ```
- **kitFeedItem(template: KitTemplate)** — `src/lib/feedEditorial.ts`
  ```
  return { kind: 'kit', id: `kit-${template.id}`, name: template.name, description: template.description, itemCount: template.slots.length, slotLabels: template.slots.map((slot) => (slot.optional ? `${slot.label} (opcional)` : slot.label)), href: `/montar-kit?modelo=${encodeURIComponent(template.id)}`, catalogHref: '/catalogo', };
  ```
- **feedItemTarget(item: FeedItem)** — `src/lib/feedItemShare.ts`
  ```
  switch (item.kind) { case 'produto': return { href: `/produto/${item.product.slug}`, title: item.product.name, text: item.product.shortDescription || 'Referência de brinde corporativo da Promo Brindes.', openLabel: 'Abrir o produto', }; case 'ideia': return { href: item.href, title: item.title, text: item.summary, openLabel: 'Abrir a ideia' }; case 'kit': return { href: item.href, title: item.name, text: item.description || 'Kit montado pela Promo Brindes.', openLabel: 'Abrir o kit' }; case 'ten …
  ```
- **emptyFeedAffinityProfile()** — `src/lib/feedRanking.ts`
  ```
  return { categoria: {}, material: {}, cor: {} };
  ```
- **feedAffinityAttributes(item: FeedItem)** — `src/lib/feedRanking.ts`
  ```
  if (item.kind !== 'produto') return {}; const product = item.product; const color: ProductColor | undefined = product.colors?.[0]; return { categoria: normalizeLabel(item.categoryName) ?? normalizeLabel(product.categoryId), material: normalizeLabel(product.materials?.[0]), cor: normalizeLabel(color?.name), };
  ```
- **feedAffinityIsEmpty(profile: FeedAffinityProfile)** — `src/lib/feedRanking.ts`
  ```
  return (Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[]) .every((signal) => Object.keys(profile[signal] ?? {}).length === 0);
  ```
- **recordFeedAffinity(profile: FeedAffinityProfile, item: FeedItem, weight = 1)** — `src/lib/feedRanking.ts`
  ```
  if (weight <= 0) return profile; const attributes = feedAffinityAttributes(item); const next: FeedAffinityProfile = { categoria: { ...profile.categoria }, material: { ...profile.material }, cor: { ...profile.cor }, }; for (const signal of Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[]) { const value = attributes[signal]; if (!value) continue; next[signal][value] = Math.min(MAX_SIGNAL_COUNT, (next[signal][value] ?? 0) + weight); } return next;
  ```
- **feedAffinityScore(profile: FeedAffinityProfile, item: FeedItem)** — `src/lib/feedRanking.ts`
  ```
  const attributes = feedAffinityAttributes(item); let score = 0; for (const signal of Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[]) { const value = attributes[signal]; if (!value) continue; score += (profile[signal]?.[value] ?? 0) * SIGNAL_WEIGHT[signal]; } return score;
  ```
- **readFeedAffinityProfile()** — `src/lib/feedRanking.ts`
  ```
  if (typeof window === 'undefined') return emptyFeedAffinityProfile(); try { return parseProfile(window.sessionStorage.getItem(STORAGE_KEYS.feedAffinity.name)); } catch { return emptyFeedAffinityProfile(); }
  ```
- **writeFeedAffinityProfile(profile: FeedAffinityProfile)** — `src/lib/feedRanking.ts`
  ```
  if (typeof window === 'undefined') return; try { window.sessionStorage.setItem(STORAGE_KEYS.feedAffinity.name, JSON.stringify(profile)); } catch { // Sem armazenamento (modo privado) o ranking vale so para esta montagem. }
  ```
- **clearFeedAffinityProfile()** — `src/lib/feedRanking.ts`
  ```
  if (typeof window === 'undefined') return; try { window.sessionStorage.removeItem(STORAGE_KEYS.feedAffinity.name); } catch { // nada a fazer }
  ```
- **markFeedItemSeen(id: string)** — `src/lib/feedViews.ts`
  ```
  const current = seen(); if (current.has(id)) return; current.add(id); try { const kept = [...current].slice(-FEED_VIEW_MEMORY_LIMIT); sessionStorageSafe()?.setItem(STORAGE_KEYS.feedViewed.name, JSON.stringify(kept)); } catch { // Sem storage a memória da aba continua valendo. }
  ```
- **clearFeedViews()** — `src/lib/feedViews.ts`
  ```
  memory = null; try { sessionStorageSafe()?.removeItem(STORAGE_KEYS.feedViewed.name); } catch { // Sem storage não há o que apagar. }
  ```
- **resetFeedViewsForTests()** — `src/lib/feedViews.ts`
  ```
  memory = null;
  ```
- **validHttpsEndpoint(endpoint: string, label: string)** — `src/lib/http.ts`
  ```
  const isRelativeApiRoute = SITE_API_ROUTES.has(endpoint); if (isRelativeApiRoute) return endpoint; try { const url = new URL(endpoint); const currentOrigin = typeof window === 'undefined' ? '' : window.location.origin; if (url.protocol !== 'https:' || !url.hostname || url.origin !== currentOrigin || !SITE_API_ROUTES.has(url.pathname)) throw new Error(); return url.href; } catch { // E-185: configuração errada é indisponibilidade para o visitante; o detalhe // técnico fica só na causa, para diagn …
  ```
- **kitTotalUnits(quantity: number, components: KitComponent[])** — `src/lib/kitBuilder.ts`
  ```
  return components.reduce((total, component) => total + quantity * component.unitsPerKit, 0);
  ```
- **canConsentLogo(logoAssetId: string | null | undefined)** — `src/lib/magazineLogo.ts`
  ```
  return Boolean(logoAssetId);
  ```
- **roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number)** — `src/lib/productShareCard.ts`
  ```
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  ```
- **validateMomentDraft(draft: MomentDraft, today: Date)** — `src/lib/relationshipMoments.ts`
  ```
  const titulo = draft.titulo.trim().replace(/\s+/g, ' '); if (titulo.length < 1) return 'Dê um nome ao momento.'; if (titulo.length > MOMENT_TITLE_MAX) return `O nome vai só até ${MOMENT_TITLE_MAX} caracteres.`; if (!DATE_KEY.test(draft.data)) return 'Escolha a data do momento.'; const parsed = Date.parse(`${draft.data}T00:00:00Z`); if (Number.isNaN(parsed)) return 'Essa data não existe no calendário.'; const limiteInferior = Date.UTC(today.getUTCFullYear() - 1, today.getUTCMonth(), today.getUTCD …
  ```
- **shouldHoldDownload()** — `src/lib/routePrefetch.ts`
  ```
  if (typeof navigator === 'undefined') return false; const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection; // Economia de dados ou rede lenta: o download só começa no clique. return Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? '');
  ```
- **axisCount(campaign: CampaignSelection)** — `src/lib/searchIntent.ts`
  ```
  return Number(Boolean(campaign.moment)) + Number(Boolean(campaign.audience)) + Number(Boolean(campaign.scale)) + Number(Boolean(campaign.mood));
  ```
- **rankIntentPhrases(tokens: string[], strict: boolean, limit: number, idPrefix = '')** — `src/lib/searchIntent.ts`
  ```
  if (tokens.length === 0) return []; return PHRASES .map((phrase) => { const haystack = normalizeSearchText(`${phrase.label} ${phrase.keywords}`); const hits = tokens.filter((token) => haystack.includes(token)).length; if (strict ? hits !== tokens.length : hits === 0) return { phrase, score: 0 }; return { phrase, score: hits * 10 + axisCount(phrase.campaign) }; }) .filter((candidate) => candidate.score > 0) .sort((a, b) => b.score - a.score || a.phrase.label.length - b.phrase.label.length) .slice …
  ```
- **validProfile(value: string | null)** — `src/lib/useCatalogPageState.ts`
  ```
  return value === 'destaques' || value === 'novos' || value === 'kits' ? value : 'todos';
  ```
- **validSort(value: string | null)** — `src/lib/useCatalogPageState.ts`
  ```
  return value === 'recentes' || value === 'nome' ? value : 'curadoria';
  ```
- **applyIntents(confirmed: Set<string>, intents: Map<string, FavoriteIntent>)** — `src/lib/useOccasionFavorites.ts`
  ```
  const next = new Set(confirmed); for (const [occasionId, { saved }] of intents) { saved ? next.add(occasionId) : next.delete(occasionId); } return next;
  ```
- **round(value: number)** — `src/lib/mockup/logoPlacement.ts`
  ```
  Math.round(value * 10) / 10;
  ```
- **backgroundColor(data: Uint8ClampedArray, width: number, height: number)** — `src/lib/mockup/particleReveal.ts`
  ```
  if (width < 1 || height < 1 || data.length < width * height * 4) return null; const cantos = [0, width - 1, (height - 1) * width, (height - 1) * width + width - 1]; let r = 0; let g = 0; let b = 0; for (const canto of cantos) { const p = canto * 4; if ((data[p + 3] ?? 0) < 240) return null; r += data[p] ?? 0; g += data[p + 1] ?? 0; b += data[p + 2] ?? 0; } r /= 4; g /= 4; b /= 4; for (const canto of cantos) { const p = canto * 4; const dr = (data[p] ?? 0) - r; const dg = (data[p + 1] ?? 0) - g; …
  ```
- **parsePriceBandRow(linha: LinhaView)** — `src/lib/pg4/pricing/priceBands.ts`
  ```
  const moeda = linha.moeda?.trim() || MOEDA_PADRAO; const validoAte = linha.valid_until?.slice(0, 10) ?? null; return PRICE_BAND_QUANTITIES.flatMap((quantidade) => { const aPartirDe = numero(linha[`a_partir_de_${quantidade}` as const]); return aPartirDe === null ? [] : [{ quantidade, moeda, aPartirDe, validoAte }]; });
  ```
- **sortPriceBands(faixas: PriceBand[])** — `src/lib/pg4/pricing/priceBands.ts`
  ```
  const vistos = new Set<number>(); return [...faixas] .sort((a, b) => a.quantidade - b.quantidade) .filter((faixa) => { if (vistos.has(faixa.quantidade)) return false; vistos.add(faixa.quantidade); return true; });
  ```
- **fetchPriceBands(sku: string, options: FetchOptions = {})** — `src/lib/pg4/pricing/priceBands.ts`
  ```
  const chave = sku?.trim(); if (!chave) return []; const params = new URLSearchParams({ select: 'a_partir_de_100,a_partir_de_300,a_partir_de_500,moeda,valid_until', sku: `eq.${chave}`, limit: '1', }); const buscar = options.fetcher ?? rest; try { const { data } = await buscar<LinhaView[]>('v_site_price_bands', params, options.signal); const linha = Array.isArray(data) ? data[0] : undefined; return linha ? parsePriceBandRow(linha) : []; } catch { return []; }
  ```
- **validStatus(value: string | null)** — `src/pages/BackofficePage.tsx`
  ```
  return value && (SITE_QUOTE_STATUSES as readonly string[]).includes(value) ? (value as SiteQuoteStatus) : null;
  ```
- **applyCampaign(campaign: CampaignSelection)** — `src/pages/CatalogPage.tsx`
  ```
  const { moment, audience, scale, mood } = campaign; setSearchInput(''); updateParams({ q: null, sku: null, categorias: null, categoria: null, nome: null, momento: moment ?? null, publico: audience ?? null, escala: scale ?? null, clima: mood ?? null }, true);
  ```
- **validTheme(value: string | null)** — `src/pages/CatalogsPage.tsx`
  ```
  return catalogThemeOptions.some((option) => option.id === value) ? value as CatalogThemeFilter : 'all';
  ```
- **validStatus(value: string | null)** — `src/pages/ContactBackofficePage.tsx`
  ```
  return value && (SITE_CONTACT_STATUSES as readonly string[]).includes(value) ? (value as SiteContactStatus) : null;
  ```
- **apply(next: { q?: string; status?: string; page?: number })** — `src/pages/CustomerAccountPage.tsx`
  ```
  const updated = new URLSearchParams(params); if (next.q !== undefined) next.q ? updated.set('q', next.q) : updated.delete('q'); if (next.status !== undefined) next.status ? updated.set('status', next.status) : updated.delete('status'); if (next.page !== undefined && next.page > 1) updated.set('page', String(next.page)); else updated.delete('page'); setParams(updated, { replace: true });
  ```
- **valorPublicado(criterio: DuelCriterion, produto: CatalogProduct, pontos: number)** — `src/pages/DuelPage.tsx`
  ```
  const contagem = (total: number) => (total ? total.toLocaleString('pt-BR') : 'A confirmar'); switch (criterio.id) { case 'usage': return `${pontos} de 5`; case 'minimum': return produto.minQuantity > 1 ? `${produto.minQuantity.toLocaleString('pt-BR')} un.` : 'A confirmar'; case 'customization': case 'engraving': return pontos ? 'Publicada' : 'Não publicada'; case 'colors': return contagem(produto.colors.length); case 'materials': return contagem(produto.materials.length); default: return pontos …
  ```
- **FeedPage({ asHome = false }: { asHome?: boolean })** — `src/pages/FeedPage.tsx`
  ```
  const source = useFeedSource(); const cart = useQuoteCart(); return ( <> {asHome ? ( <Seo path="/" /> ) : ( <Seo title={publicPageMeta.feed.title} description={publicPageMeta.feed.description} path="/feed" noIndex /> )} <FeedShell items={source.items} label="Feed de brindes" loading={source.loading} failed={Boolean(source.error)} onRetry={source.retry} campaign={cart.campaign} onAnswer={(audience) => { saveFirstQuizAnswer(audience); cart.setCampaign({ ...cart.campaign, source: 'feed', audience } …
  ```
- **applyPending(id: string)** — `src/pages/KitBuilderPage.tsx`
  ```
  const next = kitTemplates.find((item) => item.id === id); if (!next) { setPendingTemplateState(null); return; } // Z-181: qual estrutura as pessoas escolhem, na ordem em que aparece na tela. if (next.id !== templateRef.current) { trackFunnelEvent('kit_template_pick', { posicao_faixa: positionBand(kitTemplates.findIndex((item) => item.id === next.id) + 1) }); } const espacosDaNova = next.slots.map((slot) => slot.id); updateSelected((current) => { const kept: Record<string, SelectedComponent> = {} …
  ```
- **aplicarSugestao(result: KitPromptResult)** — `src/pages/KitBuilderPage.tsx`
  ```
  if (result.templateId && result.templateId !== templateId) selectTemplate(result.templateId); if (result.categorias.length) setQuery(result.categorias[0]!); if (result.caixa) setKitBoxId(result.caixa);
  ```
- **validate(contact: QuoteContact)** — `src/pages/QuotePage.tsx`
  ```
  const errors: Partial<Record<keyof QuoteContact, string>> = {}; if (contact.name.trim().length < 2) errors.name = 'Precisamos do seu nome para responder pelo nome certo.'; // Z-251: CNPJ, quando preenchido, precisa ser válido — vazio passa. if (contact.cnpj && !isValidCnpj(contact.cnpj)) errors.cnpj = 'Esse CNPJ não confere; confira os números.'; if (contact.company.trim().length < 2) errors.company = 'Conte o nome da empresa para o orçamento sair no nome dela.'; if (!emailIsValid(contact.email) …
  ```
- **validateBriefingFields(fields: Array<'eventDate' | 'budgetScope' | 'budgetRange'>)** — `src/pages/QuotePage.tsx`
  ```
  if (submittingRef.current) return; afterPointerRelease(() => { const latest = latestDraftRef.current; const subject = fields.includes('eventDate') ? { ...latest.briefing, budgetScope: '' as const, budgetRange: '' as const } : { ...latest.briefing, eventDate: '' }; const error = getQuoteBriefingValidationError(subject, latest.contact.deadline, minimumDeadline); const failed = fields.find((field) => field === error?.field); if (failed) trackFunnelEvent('quote_validation_failed', { field: failed }) …
  ```
- **validateBudgetPair(next: EventTarget | null)** — `src/pages/QuotePage.tsx`
  ```
  const id = next instanceof HTMLElement ? next.id : ''; if (id !== 'budgetScope' && id !== 'budgetRange') validateBriefingFields(['budgetScope', 'budgetRange']);
  ```
- **operationIsStale()** — `src/pages/QuotePage.tsx`
  ```
  controller.signal.aborted
  ```
- **answerFeedback(answer: 'sim' | 'parcial' | 'nao' | 'recusado')** — `src/pages/QuoteSentPage.tsx`
  ```
  if (!confirmed) return; // `confirmed` é o retrato do primeiro render: sem reaproveitar o estado // atual do anexo, responder ao feedback desfaria um vínculo recém-feito. saveQuoteReceipt({ ...confirmed, assets, feedback: answer }); setStoredFeedback(answer); if (answer === 'recusado') trackFunnelEvent('feedback_declined', { scope: 'envio', has_campaign: confirmed.hasCampaign }); else trackFunnelEvent('feedback_answered', { scope: 'envio', answer, has_campaign: confirmed.hasCampaign }); window.r …
  ```
- **totalUnits(items: QuoteItem[])** — `src/pages/SharedSelectionPage.tsx`
  ```
  return items.reduce((total, item) => total + item.quantity, 0);
  ```
- **applyDuplicate()** — `src/pages/SharedSelectionPage.tsx`
  ```
  if (visibleLoading || visibleError || !visibleItems.length || requiresSelectionReview) return; cart.replaceSelection(visibleItems); // Z-207: quem duplica herda o nome e a ideia da campanha que veio na capa. // Título padrão não é nome de campanha; links antigos o levam sem acento. if (cover?.n && !/^Sele(?:ca|çã)o de brindes$/.test(cover.n)) cart.setSelectionTitle(cover.n); if (cover?.s) cart.setSelectionIdea(cover.s); setDuplicateConfirmationOpen(false); cart.setDrawerOpen(true, 'auto');
  ```
- **apply()** — `src/pages/SwipePage.tsx`
  ```
  setReducedMotion(query.matches);
  ```

### G.4 Percentuais e multiplicadores no código

| Trecho | Arquivo |
|---|---|
| `// denominador com 0% sem que nenhuma linha tivesse sido removida.` | `vite.config.ts` |
| `// Z-275: o time é avisado ao passar dos 80%, não só no log.` | `api/ideas.ts` |
| `// 1000 jobs sintéticos, 10% de falha injetada, duas rodadas) — p95 real de tempo de` | `api/notifications.ts` |
| `'--glitch-before-duration': `${speed * 0.85}s`,` | `src/components/GlitchText.tsx` |
| `// 20 primeiros itens sempre, o resto em 20% das sessões.` | `src/components/feed/FeedShell.tsx` |
| `* 35% da largura, de uma sacudida rápida (toque) ou de 80 px com mouse/touchpad` | `src/components/gesture/useSwipeCard.ts` |
| `/** Largura da carta em px, para o limiar de 35%. */` | `src/components/gesture/useSwipeCard.ts` |
| `// visitante chega nele (60% visivel) e vai embora calado: sem som por padrao,` | `src/components/media/ShortVideo.tsx` |
| `* mais o feed inteiro em 20% das sessões. O `random` entra por parâmetro para o` | `src/lib/analytics.ts` |
| `// 10% depois de 30 dias é desligada pela flag e volta para "adiada".` | `src/lib/featureFlags.ts` |
| `* aceita no maximo 40% de itens parecidos; o resto entra na ordem original, e a` | `src/lib/feedRanking.ts` |
| `* entre 0% e 15% e "nao-cabe" quando nenhuma caixa serve. Servir e ter volume e` | `src/lib/kitBuilder.ts` |
| `* medidas internas menos uma folga de 10% para o papel e o acolchoado, entao` | `src/lib/kitBuilder.ts` |
| `const fit: KitBoxFit = spareLiters >= smallest.usableVolumeLiters * 0.15 ? 'cabe' : 'apertado';` | `src/lib/kitBuilder.ts` |
| `/** Área usada enquanto o catálogo não manda a área real: peito, 40% da foto. */` | `src/lib/mockupFeed.ts` |
| `canvas.ops.push(`BT ${fill} rg /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${left.toFixed(2)} ${(PAGE_HEIGHT - top - size * 0.82).toFixed(2)} Tm (${pdfText(text)} …` | `src/lib/productPack.ts` |
| `* `docs/plano-z/00-index.md` (78% guardam o brinde util; 85% lembram do` | `src/lib/usageIndex.ts` |
| `.filter((b) => b.length >= pixels.length * 0.01)` | `src/lib/image/palette.ts` |
| `// Menos de 1% é borda suavizada, não cor do logo.` | `src/lib/image/palette.ts` |
| `* regras: seta move 1% do lado maior da foto, Shift+seta move 5%, o logo nunca` | `src/lib/mockup/logoPlacement.ts` |
| `/** Arredonda para 0,1% e garante que o retângulo caiba na foto. */` | `src/lib/mockup/logoPlacement.ts` |
| `alpha: ehBorda ? 0.9 : 0.22 + random() * 0.4,` | `src/lib/mockup/particleReveal.ts` |
| `const raio = alcance * (0.3 + random() * 0.42);` | `src/lib/mockup/particleReveal.ts` |
| `size: ehBorda ? 1.3 : 0.85 + random() * 0.45,` | `src/lib/mockup/particleReveal.ts` |
| `// idea_catalog_opened e a conversao passaria de 100% durante a queda.` | `src/pages/IdeaLandingPage.tsx` |
| `&& chosenBox.usedLiters <= wideBox.usableVolumeLiters * 0.85;` | `src/pages/KitBuilderPage.tsx` |

## H. Parâmetros de negócio (constantes, prazos, limites)

### H.1 Constantes

| Constante | Valor | Arquivo |
|---|---|---|
| `MAX_BODY_BYTES` | `4 * 1024` | `api/approval-token.ts` |
| `REQUEST_TIMEOUT_MS` | `10_000` | `api/briefing-assets.ts` |
| `MAX_BODY_BYTES` | `4 * 1024` | `api/briefing-assets.ts` |
| `MAX_ASSET_BYTES` | `10 * 1024 * 1024` | `api/briefing-assets.ts` |
| `BUCKET` | `'customer-briefing-assets'` | `api/briefing-assets.ts` |
| `MAX_BODY_BYTES` | `8 * 1024` | `api/campaign-token.ts` |
| `MAX_EVENTS` | `10` | `api/client-errors.ts` |
| `CNPJ_DAILY_LIMIT` | `20` | `api/cnpj.ts` |
| `CNPJ_TIMEOUT_MS` | `6_000` | `api/cnpj.ts` |
| `COMMERCIAL_ALERTS_TIMEOUT_MS` | `10_000` | `api/commercial-alerts.ts` |
| `COMMERCIAL_ALERTS_BATCH_SIZE` | `4` | `api/commercial-alerts.ts` |
| `CRON_WATCHDOG_TIMEOUT_MS` | `8_000` | `api/cron-watchdog.ts` |
| `ATRASO_QUE_AVISA_SEGUNDOS` | `90 * 60` | `api/cron-watchdog.ts` |
| `PROPOSAL_BUCKET` | `'customer-proposals'` | `api/customer-proposals.ts` |
| `REQUEST_TIMEOUT_MS` | `10_000` | `api/customer-proposals.ts` |
| `MAX_PROPOSAL_BODY_BYTES` | `4 * 1024` | `api/customer-proposals.ts` |
| `FUNNEL_TIMEOUT_MS` | `8_000` | `api/funnel.ts` |
| `JANELA_PADRAO_DIAS` | `30` | `api/funnel.ts` |
| `JANELA_MAXIMA_DIAS` | `365` | `api/funnel.ts` |
| `IDEA_DAILY_LIMIT` | `10` | `api/ideas.ts` |
| `IDEA_GLOBAL_DAILY_LIMIT` | `200` | `api/ideas.ts` |
| `IDEA_GLOBAL_ALERT_PERCENT` | `80` | `api/ideas.ts` |
| `KIT_AI_DAILY_LIMIT` | `12` | `api/kit-ai.ts` |
| `KIT_AI_GLOBAL_DAILY_LIMIT` | `600` | `api/kit-ai.ts` |
| `REQUEST_TIMEOUT_MS` | `10_000` | `api/notification-events-resend.ts` |
| `MAX_WEBHOOK_BODY_BYTES` | `256 * 1024` | `api/notification-events-resend.ts` |
| `REQUEST_TIMEOUT_MS` | `10_000` | `api/notification-events-whatsapp.ts` |
| `MAX_WEBHOOK_BODY_BYTES` | `256 * 1024` | `api/notification-events-whatsapp.ts` |
| `MAX_STATUSES_PER_WEBHOOK` | `100` | `api/notification-events-whatsapp.ts` |
| `MAX_CONCURRENT_STATUS_RPCS` | `10` | `api/notification-events-whatsapp.ts` |
| `BATCH_SIZE` | `10` | `api/notifications.ts` |
| `OVERALL_TIME_BUDGET_MS` | `20_000` | `api/notifications.ts` |
| `MIN_TIME_PER_JOB_MS` | `8_000` | `api/notifications.ts` |
| `QUEUE_HEALTH_TIMEOUT_MS` | `3_000` | `api/notifications.ts` |
| `ALERTABLE_CHANNELS` | `2` | `api/notifications.ts` |
| `QUEUE_AGE_ALERT_SECONDS` | `45 * 60` | `api/notifications.ts` |
| `CACHE_CONTROL` | `'public, s-maxage=300, stale-while-revalidate=600'` | `api/present-page.ts` |
| `CATALOG_ALERT_SILENCE_MS` | `5 * 60_000` | `api/product-page.ts` |
| `CATALOG_ALERT_RETRY_MS` | `30_000` | `api/product-page.ts` |
| `REQUEST_TIMEOUT_MS` | `10_000` | `api/retention.ts` |
| `TOTAL_TIME_BUDGET_MS` | `10_500` | `api/retention.ts` |
| `MAX_RETENTION_PASSES` | `5` | `api/retention.ts` |
| `PASS_RESERVE_MS` | `3_000` | `api/retention.ts` |
| `RETENTION_BATCH_SIZE` | `100` | `api/retention.ts` |
| `PROPOSAL_BUCKET` | `'customer-proposals'` | `api/retention.ts` |
| `BRIEFING_ASSET_BUCKET` | `'customer-briefing-assets'` | `api/retention.ts` |
| `AUDIT_LOG_BATCH_SIZE` | `1_000` | `api/retention.ts` |
| `ORPHAN_EVENT_RETENTION_DAYS` | `180` | `api/retention.ts` |
| `ORPHAN_EVENT_BATCH_SIZE` | `500` | `api/retention.ts` |
| `SEARCH_INTENT_DAILY_LIMIT` | `60` | `api/search-intent.ts` |
| `SEARCH_INTENT_SITE_DAILY_LIMIT` | `300` | `api/search-intent.ts` |
| `SECTOR_DEMAND_LIMIT` | `10` | `api/sector-demand.ts` |
| `SECTOR_DEMAND_WINDOW_DAYS` | `90` | `api/sector-demand.ts` |
| `MAX_SHARED_SELECTION_BODY_BYTES` | `32 * 1024` | `api/shared-selections.ts` |
| `HOME_TITLE` | `'Promo Brindes \| Brindes corporativos personalizados'` | `api/site-page.ts` |
| `REQUEST_TIMEOUT_MS` | `8_000` | `api/sitemap.ts` |
| `AI_REQUEST_TIMEOUT_MS` | `20_000` | `api/_lib/aiProvider.ts` |
| `AI_JSON_ATTEMPTS` | `3` | `api/_lib/aiProvider.ts` |
| `REQUEST_TIMEOUT_MS` | `5_000` | `api/_lib/catalogValidation.ts` |
| `LIMITE_DE_ERROS_POR_JANELA` | `25` | `api/_lib/clientErrorAlerts.ts` |
| `JANELA_DE_MINUTOS` | `60` | `api/_lib/clientErrorAlerts.ts` |
| `COMMERCIAL_ALERT_TIMEOUT_MS` | `7_000` | `api/_lib/commercialTeamAlerts.ts` |
| `CONTRACT_VERSION_HEADER` | `'x-contract-version'` | `api/_lib/contractVersion.ts` |
| `V1_DEPRECATION` | `'@1796083200'` | `api/_lib/contractVersion.ts` |
| `V1_SUNSET` | `'Mon, 01 Mar 2027 00:00:00 GMT'` | `api/_lib/contractVersion.ts` |
| `CRON_HEARTBEAT_TIMEOUT_MS` | `2_000` | `api/_lib/cronHeartbeats.ts` |
| `RESERVE_TIMEOUT_MS` | `2_500` | `api/_lib/eventosDespachante.ts` |
| `POST_TIMEOUT_MS` | `4_000` | `api/_lib/eventosDespachante.ts` |
| `FINALIZE_TIMEOUT_MS` | `2_000` | `api/_lib/eventosDespachante.ts` |
| `LOTE` | `10` | `api/_lib/eventosDespachante.ts` |
| `CUIDAR_TIMEOUT_MS` | `3_000` | `api/_lib/eventosVigia.ts` |
| `IDEA_CATALOG_LIMIT` | `400` | `api/_lib/ideaCatalog.ts` |
| `IDEA_PROMPT_CANDIDATES` | `24` | `api/_lib/ideaCatalog.ts` |
| `REQUEST_TIMEOUT_MS` | `8_000` | `api/_lib/ideaCatalog.ts` |
| `VP8X_METADATA_FLAGS` | `0x0c` | `api/_lib/imageMetadata.ts` |
| `ORIENTATION_TAG` | `0x0112` | `api/_lib/imageMetadata.ts` |
| `TIFF_TYPE_SHORT` | `3` | `api/_lib/imageMetadata.ts` |
| `RESERVE_ADDRESS` | `'adm01@promobrindes.com.br'` | `api/_lib/internalEmail.ts` |
| `CATEGORY_RESOURCE` | `'categories'` | `api/_lib/kitCatalog.ts` |
| `CATEGORY_LIMIT` | `200` | `api/_lib/kitCatalog.ts` |
| `REQUEST_TIMEOUT_MS` | `8_000` | `api/_lib/kitCatalog.ts` |
| `LEAD_TOTAL_TIME_BUDGET_MS` | `24_000` | `api/_lib/leadHandler.ts` |
| `MIN_CONFIRMATION_WINDOW_MS` | `8_000` | `api/_lib/leadHandler.ts` |
| `OPERATIONAL_ALERT_TIMEOUT_MS` | `1_800` | `api/_lib/operationalAlerts.ts` |
| `DEFAULT_TITLE` | `'Promo Brindes \| Brindes corporativos personalizados'` | `api/_lib/pageShell.ts` |
| `LISTAR_TIMEOUT_MS` | `2_000` | `api/_lib/pedidosParados.ts` |
| `ENVIAR_TIMEOUT_MS` | `4_000` | `api/_lib/pedidosParados.ts` |
| `MARCAR_TIMEOUT_MS` | `2_000` | `api/_lib/pedidosParados.ts` |
| `NETWORK_TIMEOUT_MS` | `8_000` | `api/_lib/publicProductPage.ts` |
| `TIMEOUT_MS` | `10_000` | `api/_lib/sharedSelections.ts` |
| `MAX_SHARED_SELECTION_ITEMS` | `50` | `api/_lib/sharedSelections.ts` |
| `MAX_BRANDING_BYTES` | `2048` | `api/_lib/sharedSelections.ts` |
| `LOGO_BUCKET` | `'customer-briefing-assets'` | `api/_lib/sharedSelections.ts` |
| `MAGAZINE_OPEN_TIMEOUT_MS` | `2_000` | `api/_lib/sharedSelections.ts` |
| `SITE_DATABASE_PROJECT` | `'xlzmclcjdncjfdrjxclt'` | `api/_lib/siteDatabase.ts` |
| `INTERNAL_DATABASE_PROJECT` | `'doufsxqlfjyuvxuezpln'` | `api/_lib/siteDatabase.ts` |
| `REQUEST_TIMEOUT_MS` | `10_000` | `api/_lib/siteDatabase.ts` |
| `LEAD_PREFLIGHT_TIMEOUT_MS` | `2_500` | `api/_lib/siteDatabase.ts` |
| `API_TIMEOUT_MS` | `20_000` | `api/_lib/validatedHandler.ts` |
| `LER_TIMEOUT_MS` | `2_000` | `api/_lib/vigiaDoComercial.ts` |
| `ENVIAR_TIMEOUT_MS` | `4_000` | `api/_lib/vigiaDoComercial.ts` |
| `MARCAR_TIMEOUT_MS` | `2_000` | `api/_lib/vigiaDoComercial.ts` |
| `SVIX_TIMESTAMP_TOLERANCE_SECONDS` | `300` | `api/_lib/webhookSignature.ts` |
| `WEBHOOK_VERSION_HEADER` | `'x-webhook-version'` | `api/_lib/webhookVersion.ts` |
| `UNSUPPORTED_WEBHOOK_VERSION_MESSAGE` | `'Versão de webhook não suportada. Use v1 ou v2.'` | `api/_lib/webhookVersion.ts` |
| `V1_DEPRECATION` | `'@1798761600'` | `api/_lib/webhookVersion.ts` |
| `V1_SUNSET` | `'Thu, 01 Jul 2027 00:00:00 GMT'` | `api/_lib/webhookVersion.ts` |
| `MAX_ITEMS` | `50` | `api/_lib/schemas/sharedSelection.ts` |
| `APPROVAL_CARD_WIDTH` | `1200` | `shared/approvalCard.ts` |
| `APPROVAL_CARD_HEIGHT` | `630` | `shared/approvalCard.ts` |
| `BUSINESS_OPEN_HOUR` | `8` | `shared/businessHours.ts` |
| `BUSINESS_CLOSE_HOUR` | `18` | `shared/businessHours.ts` |
| `BUSINESS_TIME_ZONE` | `'America/Sao_Paulo'` | `shared/businessHours.ts` |
| `FIRST_REPLY_SLA_BUSINESS_HOURS` | `4` | `shared/businessHours.ts` |
| `MINUTE_MS` | `60_000` | `shared/businessHours.ts` |
| `HOUR_MS` | `3_600_000` | `shared/businessHours.ts` |
| `MAX_DAYS` | `1_200` | `shared/businessHours.ts` |
| `CAMPAIGN_CARD_WIDTH` | `1200` | `shared/campaignCard.ts` |
| `CAMPAIGN_CARD_HEIGHT` | `630` | `shared/campaignCard.ts` |
| `CAMPAIGN_TIME_ZONE` | `'America/Sao_Paulo'` | `shared/campaignYears.ts` |
| `LEGACY_PRODUCT_RESOURCE` | `'v_products_public'` | `shared/catalogAccess.ts` |
| `PUBLIC_PRODUCT_RESOURCE` | `'v_site_products_public'` | `shared/catalogAccess.ts` |
| `EDITORIAL_TIME_ZONE` | `'America/Sao_Paulo'` | `shared/catalogEditorial.ts` |
| `CATALOGS_INDEX_TITLE` | `'Catálogos de brindes'` | `shared/catalogMeta.ts` |
| `PHONE_MIN_DIGITS` | `10` | `shared/contactRules.ts` |
| `PHONE_MAX_CHARS` | `24` | `shared/contactRules.ts` |
| `IDEA_TEXT_LIMIT` | `600` | `shared/ideaBands.ts` |
| `IDEA_AI_LABEL` | `'Gerado com IA, revisado pelas regras do site.'` | `shared/ideaBands.ts` |
| `KIT_AI_TEXT_LIMIT` | `280` | `shared/kitAi.ts` |
| `KIT_IDENTITY_SUGGESTIONS` | `8` | `shared/kitAi.ts` |
| `KNOWLEDGE_GENERATOR` | `'scripts/build-knowledge.mjs'` | `shared/knowledge.ts` |
| `EXPERIENCE_ATTRIBUTE` | `'data-experiencia'` | `shared/persuasionLimits.ts` |
| `EXPERIENCE_EXIT_ATTRIBUTE` | `'data-saida'` | `shared/persuasionLimits.ts` |
| `ENVELOPE_VERSION` | `'v1'` | `shared/presentToken.ts` |
| `IV_BYTES` | `12` | `shared/presentToken.ts` |
| `TAG_BITS` | `128` | `shared/presentToken.ts` |
| `PRIVACY_NOTICE_VERSION` | `'2026-12-28'` | `shared/privacyNotice.ts` |
| `SEARCH_INTENT_LIMIT` | `3` | `shared/searchIntent.ts` |
| `DEFAULT_HEADLINE` | `'Seleção compartilhada'` | `shared/sharedSelectionPreview.ts` |
| `DEFAULT_DESCRIPTION` | `'Referências de brindes compartilhadas pela Promo Brindes.'` | `shared/sharedSelectionPreview.ts` |
| `FALLBACK_SITE_ORIGIN` | `'https://promo-brindes-v1.vercel.app'` | `shared/siteOrigin.ts` |
| `DEFAULT_SOCIAL_IMAGE` | `'/images/hero-gen-z-v2.webp'` | `shared/socialMeta.ts` |
| `META_DESCRIPTION_MAX_LENGTH` | `160` | `shared/structuredData.ts` |
| `PRODUCT_DESCRIPTION_FALLBACK` | `'Um brinde pensado para valorizar a presença da sua marca.'` | `shared/structuredData.ts` |
| `REVEAL_AT` | `900` | `src/components/BackToTop.tsx` |
| `MAX_EMAIL_LENGTH` | `254` | `src/components/BackofficeSuppressionLookup.tsx` |
| `MAX_RESULTS` | `5` | `src/components/BackofficeSuppressionLookup.tsx` |
| `CONFIRMATION_MS` | `2_000` | `src/components/BriefingAssetUploader.tsx` |
| `SUGGESTION_LIMIT` | `6` | `src/components/SearchAutocomplete.tsx` |
| `THUMB_STAGGER_MS` | `150` | `src/components/account/MockupGallery.tsx` |
| `KIT_THUMBS_VISIVEIS` | `5` | `src/components/account/MyKits.tsx` |
| `STORE_TTL_MS` | `30 * 24 * 60 * 60 * 1000` | `src/components/approval/ApprovalPriceSum.tsx` |
| `DEFAULT_THRESHOLD` | `245` | `src/components/brand/LogoUpload.tsx` |
| `THRESHOLD_MIN` | `200` | `src/components/brand/LogoUpload.tsx` |
| `THRESHOLD_MAX` | `255` | `src/components/brand/LogoUpload.tsx` |
| `DOUBLE_TAP_MS` | `400` | `src/components/feed/FeedItemActions.tsx` |
| `LONG_PRESS_MS` | `500` | `src/components/feed/FeedItemActions.tsx` |
| `MOVE_TOLERANCE_PX` | `10` | `src/components/feed/FeedItemActions.tsx` |
| `MAX_PRELOADED_VIDEOS` | `2` | `src/components/feed/feedPreload.ts` |
| `FEED_OVERSCAN` | `2` | `src/components/feed/useFeedPosition.ts` |
| `FEED_PAGE_SIZE` | `24` | `src/components/feed/useFeedSource.ts` |
| `SWIPE_COMMIT_RATIO` | `0.35` | `src/components/gesture/useSwipeCard.ts` |
| `SWIPE_AXIS_LOCK_PX` | `10` | `src/components/gesture/useSwipeCard.ts` |
| `SWIPE_NON_TOUCH_MIN_PX` | `80` | `src/components/gesture/useSwipeCard.ts` |
| `SWIPE_VELOCITY` | `0.6` | `src/components/gesture/useSwipeCard.ts` |
| `VELOCITY_MIN_PX` | `20` | `src/components/gesture/useSwipeCard.ts` |
| `SKU_LIMIT` | `3` | `src/components/ideas/IdeaCard.tsx` |
| `PRESENT_QR_ERROR_CORRECTION_LEVEL` | `'M'` | `src/components/kit/PresentQr.tsx` |
| `PLACEHOLDER_SIZE` | `32` | `src/components/media/BlurImage.tsx` |
| `VISIBLE_RATIO` | `0.6` | `src/components/media/ShortVideo.tsx` |
| `MAX_PAIRS` | `8` | `src/components/product/PairsWith.tsx` |
| `NOTICE_MIN_DURATION_MS` | `10_000` | `src/context/QuoteCartContext.tsx` |
| `SELECTION_IDEA_LIMIT` | `140` | `src/context/quoteCartReducer.ts` |
| `FEED_VIEW_ITEM_LIMIT` | `20` | `src/lib/analytics.ts` |
| `FEED_VIEW_SESSION_RATE` | `0.2` | `src/lib/analytics.ts` |
| `MESSAGE_MAX` | `600` | `src/lib/approvalMark.ts` |
| `APPROVAL_REQUEST_LABEL` | `'Pedir preço'` | `src/lib/approvalRequest.ts` |
| `APPROVAL_MERGE_LABEL` | `'Juntar com a minha seleção'` | `src/lib/approvalRequest.ts` |
| `TIMEOUT_MS` | `8_000` | `src/lib/approvalResponse.ts` |
| `TIMEOUT_MS` | `8_000` | `src/lib/approvalResponses.ts` |
| `VIVE_NA_ROTINA` | `4` | `src/lib/approvalUsage.ts` |
| `GOOGLE_RATING_MAX_AGE_DAYS` | `30` | `src/lib/atendimento.ts` |
| `GOOGLE_RATING_MIN_COUNT` | `1` | `src/lib/atendimento.ts` |
| `MAX_STORED_EDGE` | `512` | `src/lib/brandKit.ts` |
| `LOGO_MAX_BYTES` | `2 * 1024 * 1024` | `src/lib/brandKit.ts` |
| `MAX_SOURCE_EDGE` | `1200` | `src/lib/brandKit.ts` |
| `MAX_BRAND_KITS` | `5` | `src/lib/brandKits.ts` |
| `BRIEFING_ASSET_BUCKET` | `'customer-briefing-assets'` | `src/lib/briefingAssets.ts` |
| `MAX_BRIEFING_ASSET_BYTES` | `10 * 1024 * 1024` | `src/lib/briefingAssets.ts` |
| `MAX_BRIEFING_ASSETS` | `10` | `src/lib/briefingAssets.ts` |
| `PAPER` | `'#f5f4ef'` | `src/lib/campaignShareCard.ts` |
| `INK` | `'#171a18'` | `src/lib/campaignShareCard.ts` |
| `MUTED` | `'#5d665f'` | `src/lib/campaignShareCard.ts` |
| `ACCENT` | `'#1f6b45'` | `src/lib/campaignShareCard.ts` |
| `PADDING` | `64` | `src/lib/campaignShareCard.ts` |
| `BRAND_FALLBACK` | `'PROMO BRINDES'` | `src/lib/campaignShareCard.ts` |
| `MAX_COMPARISON_ITEMS` | `3` | `src/lib/catalogComparison.ts` |
| `MAX_CATALOG_PAGE` | `10_000` | `src/lib/catalogFilters.ts` |
| `CATALOG_REQUEST_TIMEOUT_MS` | `12_000` | `src/lib/catalogTransport.ts` |
| `PREFERE_MENOS_MOVIMENTO` | `'(prefers-reduced-motion: reduce)'` | `src/lib/celebration.ts` |
| `CLIENT_ERROR_QUEUE_LIMIT` | `20` | `src/lib/clientErrorReporter.ts` |
| `CLIENT_ERROR_BATCH_SIZE` | `10` | `src/lib/clientErrorReporter.ts` |
| `MAX_REASON_LENGTH` | `120` | `src/lib/clientObservability.ts` |
| `AGENDA_CLOSING_WARNING_DAYS` | `60` | `src/lib/commemorativeDates.ts` |
| `DAY_MS` | `86_400_000` | `src/lib/commemorativeDates.ts` |
| `WHATSAPP_REMINDER_MAX_DATES` | `10` | `src/lib/commemorativeDates.ts` |
| `FIRST_REPLY_WARNING_BUSINESS_HOURS` | `3` | `src/lib/commercialSla.ts` |
| `COMMERCIAL_PHONE_E164` | `'+551146375517'` | `src/lib/contactChannels.ts` |
| `COMMERCIAL_PHONE_DISPLAY` | `'(11) 4637-5517'` | `src/lib/contactChannels.ts` |
| `COMMERCIAL_OPENING_HOURS` | `'Mo-Fr 08:00-18:00'` | `src/lib/contactChannels.ts` |
| `MAX_AGE_MS` | `24 * 60 * 60 * 1_000` | `src/lib/contactDraft.ts` |
| `CONTACT_DRAFT_RETENTION_LABEL` | `'24 horas nesta aba do navegador'` | `src/lib/contactDraft.ts` |
| `DATA_PROTECTION_AUTHORITY` | `'Autoridade Nacional de Proteção de Dados (ANPD)'` | `src/lib/controllerIdentity.ts` |
| `MAX_KITS` | `20` | `src/lib/customerKits.ts` |
| `KIT_ITEMS_MAX` | `50` | `src/lib/customerKits.ts` |
| `KIT_BOX_MAX` | `80` | `src/lib/customerKits.ts` |
| `KIT_MESSAGE_MAX` | `500` | `src/lib/customerKits.ts` |
| `KIT_LINK_ITEMS_MAX` | `8` | `src/lib/customerKits.ts` |
| `MOCKUP_LIMIT` | `50` | `src/lib/customerMockups.ts` |
| `MOCKUP_SKU_MAX` | `80` | `src/lib/customerMockups.ts` |
| `MAX_MATERIAL_POINTS` | `3` | `src/lib/duel.ts` |
| `DEADLINE_HORIZON_DAYS` | `60` | `src/lib/feedDeadline.ts` |
| `DAY_MS` | `86_400_000` | `src/lib/feedDeadline.ts` |
| `IDEA_PRODUCTS` | `3` | `src/lib/feedEditorial.ts` |
| `FEED_DWELL_MS` | `3000` | `src/lib/feedRanking.ts` |
| `FEED_RANK_WINDOW` | `10` | `src/lib/feedRanking.ts` |
| `FEED_SIMILAR_CEILING` | `0.4` | `src/lib/feedRanking.ts` |
| `MAX_SIGNAL_COUNT` | `20` | `src/lib/feedRanking.ts` |
| `FEED_VIEW_DWELL_MS` | `1000` | `src/lib/feedViews.ts` |
| `FEED_VIEW_MEMORY_LIMIT` | `200` | `src/lib/feedViews.ts` |
| `HANDOFF_TITLE` | `'Seleção de brindes \| Promo Brindes'` | `src/lib/handoffLink.ts` |
| `HANDOFF_MAX_ITEM_LINES` | `20` | `src/lib/handoffLink.ts` |
| `CATALOG_CACHE_LIMIT` | `30` | `src/lib/hooks.ts` |
| `REQUEST_TIMEOUT_MS` | `28_000` | `src/lib/http.ts` |
| `FIELD_RECUSADO_MESSAGE` | `'Confira os campos destacados e tente novamente.'` | `src/lib/http.ts` |
| `SAO_PAULO_TIMEZONE` | `'America/Sao_Paulo'` | `src/lib/ics.ts` |
| `PRODUCT_PLACEHOLDER` | `'/images/product-placeholder.svg'` | `src/lib/images.ts` |
| `CONTENT_MEDIA_ORIGIN` | `'https://promo-brindes-images.adm01.workers.dev'` | `src/lib/images.ts` |
| `MAX_AGE_MS` | `24 * 60 * 60 * 1_000` | `src/lib/kitDraft.ts` |
| `LEAD_NOTES_MAX_LENGTH` | `800` | `src/lib/leadNotes.ts` |
| `LEAD_TIME_SOURCE` | `'Prazo de produção publicado no catálogo deste item.'` | `src/lib/leadTime.ts` |
| `MAX_LINKS` | `50` | `src/lib/linkOwnership.ts` |
| `TIMEOUT_MS` | `5_000` | `src/lib/linkOwnership.ts` |
| `TTL_MS` | `30 * 24 * 60 * 60 * 1000` | `src/lib/localStore.ts` |
| `AA_CONTRAST` | `4.5` | `src/lib/magazineAccent.ts` |
| `DARKEN_START` | `0.96` | `src/lib/magazineAccent.ts` |
| `DARKEN_STEP` | `0.04` | `src/lib/magazineAccent.ts` |
| `DARKEN_STEPS` | `24` | `src/lib/magazineAccent.ts` |
| `INK` | `'#14110f'` | `src/lib/magazineAccent.ts` |
| `OTHER_CATEGORY` | `'Outros'` | `src/lib/magazineFromSelection.ts` |
| `MAX_MAGAZINES` | `20` | `src/lib/magazines.ts` |
| `MAGAZINE_ITEMS_MAX` | `50` | `src/lib/magazines.ts` |
| `MAGAZINE_LINK_ITEMS_MAX` | `8` | `src/lib/magazines.ts` |
| `MAX_CACHE` | `40` | `src/lib/mockupFeed.ts` |
| `QUOTE_PAGE_LABEL` | `'Briefing do orçamento'` | `src/lib/navigation.ts` |
| `CUSTOMER_AREA_LABEL` | `'Meus orçamentos'` | `src/lib/navigation.ts` |
| `WEEK_NOVELTY_DAYS` | `7` | `src/lib/novelties.ts` |
| `NOVELTY_FEED_LIMIT` | `6` | `src/lib/novelties.ts` |
| `MS_PER_DAY` | `86_400_000` | `src/lib/novelties.ts` |
| `PRESENT_LINK_TIMEOUT_MS` | `10_000` | `src/lib/presentLink.ts` |
| `NOVELTY_WINDOW_DAYS` | `30` | `src/lib/productBadges.ts` |
| `MS_PER_DAY` | `86_400_000` | `src/lib/productBadges.ts` |
| `USAGE_BADGE_MINIMO` | `4` | `src/lib/productBadges.ts` |
| `PAGE_WIDTH` | `595.28` | `src/lib/productPack.ts` |
| `PAGE_HEIGHT` | `841.89` | `src/lib/productPack.ts` |
| `MARGIN` | `40` | `src/lib/productPack.ts` |
| `QR_SIZE` | `70.87` | `src/lib/productPack.ts` |
| `INK` | `'0.129 0.149 0.141'` | `src/lib/productPack.ts` |
| `MUTED` | `'0.420 0.451 0.431'` | `src/lib/productPack.ts` |
| `LINE` | `'0.820 0.839 0.820'` | `src/lib/productPack.ts` |
| `PAPER` | `'0.969 0.969 0.949'` | `src/lib/productPack.ts` |
| `ACCENT` | `'0.051 0.420 0.271'` | `src/lib/productPack.ts` |
| `LEAD_TIME_FALLBACK` | `'Consulte gravação e prazo com nosso time de especialistas'` | `src/lib/productPackData.ts` |
| `PAPER` | `'#f5f4ef'` | `src/lib/productShareCard.ts` |
| `INK` | `'#171a18'` | `src/lib/productShareCard.ts` |
| `MUTED` | `'#5d665f'` | `src/lib/productShareCard.ts` |
| `LINE` | `'#dcdad2'` | `src/lib/productShareCard.ts` |
| `PADDING` | `64` | `src/lib/productShareCard.ts` |
| `CAROUSEL_MAX_SLIDES` | `10` | `src/lib/productShareCard.ts` |
| `KIT_CATEGORY_THRESHOLD` | `3` | `src/lib/progressTrail.ts` |
| `MAX_AGE_MS` | `7 * 24 * 60 * 60 * 1_000` | `src/lib/quoteDraft.ts` |
| `QUOTE_DRAFT_RETENTION_LABEL` | `'7 dias neste navegador'` | `src/lib/quoteDraft.ts` |
| `MAX_DRAFT_ASSETS` | `10` | `src/lib/quoteDraft.ts` |
| `MAX_QUOTE_ITEMS` | `50` | `src/lib/quoteItems.ts` |
| `MAX_QUANTITY` | `999_999` | `src/lib/quoteItems.ts` |
| `KIT_MESSAGE_MAX` | `140` | `src/lib/quoteItems.ts` |
| `REFERENCE_LINE_BREAK` | `'\u23ce'` | `src/lib/quoteItems.ts` |
| `QUOTE_REASON_MAX` | `80` | `src/lib/quoteItems.ts` |
| `MAX_AGE_MS` | `7 * 24 * 60 * 60 * 1000` | `src/lib/quoteReceipt.ts` |
| `MAX_RECEIPT_ASSET_IDS` | `10` | `src/lib/quoteReceipt.ts` |
| `MAX_AGE_MS` | `30 * 60 * 1_000` | `src/lib/quoteRepeat.ts` |
| `MAX_RECENT_SEARCHES` | `5` | `src/lib/recentSearches.ts` |
| `MAX_LENGTH` | `60` | `src/lib/recentSearches.ts` |
| `MOMENT_LIMIT` | `50` | `src/lib/relationshipMoments.ts` |
| `MOMENT_TITLE_MAX` | `100` | `src/lib/relationshipMoments.ts` |
| `TITLE_APPLIED_EVENT` | `'promo:title-applied'` | `src/lib/routeAnnouncement.ts` |
| `TITLE_FALLBACK_MS` | `1_200` | `src/lib/routeAnnouncement.ts` |
| `DEFAULT_MAX_WAIT_MS` | `1_500` | `src/lib/scrollRestoration.ts` |
| `POSITION_TOLERANCE_PX` | `2` | `src/lib/scrollRestoration.ts` |
| `SESSION_LIMIT` | `40` | `src/lib/scrollRestoration.ts` |
| … +48 linhas — lista completa em `context.json` | | |

### H.2 Prazos, expirações e janelas de tempo

| Trecho | Arquivo |
|---|---|
| `expect: { timeout: 15000 },` | `playwright.config.ts` |
| `body: JSON.stringify({ expiresIn: 60 }),` | `api/customer-proposals.ts` |
| `if (difference > 10 * 60_000 \|\| difference < -7 * 24 * 60 * 60_000) {` | `api/_lib/contracts.ts` |
| `export const CAMPAIGN_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;` | `shared/campaignToken.ts` |
| `export const PRESENT_TOKEN_TTL_SECONDS = 365 * 24 * 60 * 60;` | `shared/presentToken.ts` |
| `or p_window <= interval '0 seconds' then` | `site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql` |
| `perform site_private.consume_rate_limit('contact', p_request_meta ->> 'identifierHash', 8, interval '15 minutes');` | `site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql` |
| `perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');` | `site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql` |
| `retention_until timestamptz not null default (now() + interval '24 months'),` | `site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql` |
| `perform site_private.consume_rate_limit('contact', p_request_meta ->> 'identifierHash', 8, interval '15 minutes');` | `site-supabase/supabase/migrations/20260910103000_store_contact_message.sql` |
| `perform site_private.consume_rate_limit('contact', p_request_meta ->> 'identifierHash', 8, interval '15 minutes');` | `site-supabase/supabase/migrations/20260910120000_preserve_variant_and_contact_preference.sql` |
| `perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');` | `site-supabase/supabase/migrations/20260910120000_preserve_variant_and_contact_preference.sql` |
| `perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');` | `site-supabase/supabase/migrations/20260910140000_preserve_item_decision_group.sql` |
| `where bucket.updated_at <= p_now - interval '30 days';` | `site-supabase/supabase/migrations/20260911130000_add_site_data_retention.sql` |
| `where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20260911150000_fix_retention_storage_orchestration.sql` |
| `check (expires_at <= created_at + interval '31 days')` | `site-supabase/supabase/migrations/20260911170000_add_revocable_shared_selections.sql` |
| `expires_at timestamptz not null default (now() + interval '30 days'),` | `site-supabase/supabase/migrations/20260911170000_add_revocable_shared_selections.sql` |
| `return jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/migrations/20260911170000_add_revocable_shared_selections.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20260911170000_add_revocable_shared_selections.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20260911170000_add_revocable_shared_selections.sql` |
| `delete from site_private.rate_limit_buckets bucket where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20260911180000_expand_shared_selection_retention.sql` |
| `delete from site_private.shared_selection_rate_limits bucket where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20260911180000_expand_shared_selection_retention.sql` |
| `delete from site_private.shared_selections selection where selection.expires_at <= now() or (selection.revoked_at is not null and selection.revoked_at <= now() …` | `site-supabase/supabase/migrations/20260911180000_expand_shared_selection_retention.sql` |
| `return jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/migrations/20260911180000_expand_shared_selection_retention.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20260911180000_expand_shared_selection_retention.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20260911180000_expand_shared_selection_retention.sql` |
| `delete from site_private.rate_limit_buckets bucket where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20260911190000_harden_retention_metadata.sql` |
| `delete from site_private.shared_selection_rate_limits bucket where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20260911190000_harden_retention_metadata.sql` |
| `delete from site_private.shared_selections selection where selection.expires_at <= now() or (selection.revoked_at is not null and selection.revoked_at <= now() …` | `site-supabase/supabase/migrations/20260911190000_harden_retention_metadata.sql` |
| `or (delivery.status = 'processing' and delivery.updated_at <= now() - interval '10 minutes')` | `site-supabase/supabase/migrations/20260912170000_add_quote_notification_outbox.sql` |
| `or (delivery.status = 'processing' and delivery.updated_at <= now() - interval '10 minutes')` | `site-supabase/supabase/migrations/20260914120000_fix_notification_outbox_contract.sql` |
| `-- Etapa 10 — a lease era inferida por updated_at <= now() - interval '10 minutes', e` | `site-supabase/supabase/migrations/20260916110000_add_notification_queue_policy_lease_and_backoff.sql` |
| `select 5::smallint, interval '10 minutes', 25, 60, 3600;` | `site-supabase/supabase/migrations/20260916110000_add_notification_queue_policy_lease_and_backoff.sql` |
| `where archived_at < now() - interval '90 days'` | `site-supabase/supabase/migrations/20260922130000_add_customer_selections.sql` |
| `'expiresAt', now() + interval '30 days'` | `site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql` |
| `expires_at timestamptz not null default (now() + interval '30 days')` | `site-supabase/supabase/migrations/20260922150000_add_private_briefing_assets.sql` |
| `perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');` | `site-supabase/supabase/migrations/20260922160000_preserve_kit_composition.sql` |
| `return jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/migrations/20260922180000_preserve_kits_in_shared_selections.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20260922180000_preserve_kits_in_shared_selections.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20260922180000_preserve_kits_in_shared_selections.sql` |
| `return jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/migrations/20260922200000_preserve_shared_selection_priorities.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20260922200000_preserve_shared_selection_priorities.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20260922200000_preserve_shared_selection_priorities.sql` |
| `return pg_catalog.jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20260922210000_close_selection_and_asset_integrity_gaps.sql` |
| `or p_limit < 1 or p_window <= interval '0 seconds' then` | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `perform site_private.consume_rate_limit('adjustment', v_identifier_hash, 5, interval '1 hour');` | `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql` |
| `'expiresAt', now() + interval '30 days'` | `site-supabase/supabase/migrations/20260927161243_harden_briefing_assets_and_audits.sql` |
| `interval '15 minutes'` | `site-supabase/supabase/migrations/20260927161243_harden_briefing_assets_and_audits.sql` |
| `or p_limit < 1 or p_window <= interval '0 seconds' then` | `site-supabase/supabase/migrations/20260927161243_harden_briefing_assets_and_audits.sql` |
| `interval '15 minutes'` | `site-supabase/supabase/migrations/20261001130320_preflight_lead_rate_limit.sql` |
| `or p_limit < 1 or p_window <= interval '0 seconds' then` | `site-supabase/supabase/migrations/20261001130320_preflight_lead_rate_limit.sql` |
| `('retention', 24 * 60 * 60, 180),` | `site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql` |
| `'pedido marcado como spam', interval '100 years');` | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `select 5::smallint, interval '10 minutes', 25, 60, 3600, interval '30 days';` | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` |
| `'adjustment', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261201113800_erasure_audit_cleanup_and_event.sql` |
| `'contact', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261201113800_erasure_audit_cleanup_and_event.sql` |
| `'contato marcado como spam', interval '100 years');` | `site-supabase/supabase/migrations/20261201120719_add_contact_backoffice_rpcs.sql` |
| `'adjustment', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261202140000_erasure_quote_backlog_via_core.sql` |
| `'contact', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261202140000_erasure_quote_backlog_via_core.sql` |
| `'quote', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261202140000_erasure_quote_backlog_via_core.sql` |
| `'expiresAt', now() + interval '30 days'` | `site-supabase/supabase/migrations/20261203170000_relieve_briefing_asset_reservation_on_confirm.sql` |
| `perform site_private.consume_rate_limit('contact', p_request_meta ->> 'identifierHash', 8, interval '15 minutes');` | `site-supabase/supabase/migrations/20261209180000_add_privacy_notice_versions.sql` |
| `perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');` | `site-supabase/supabase/migrations/20261209180000_add_privacy_notice_versions.sql` |
| `'adjustment', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql` |
| `'contact', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql` |
| `'quote', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql` |
| `if not public.check_site_rate_limit('brand-kit-save:' \|\| v_user_id::text, interval '1 hour', 30) then` | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| `if not public.check_site_rate_limit('magazine-save:' \|\| v_user_id::text, interval '1 hour', 30) then` | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| `return pg_catalog.jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/migrations/20261214161000_add_logo_consent_to_shared_selection.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20261214161000_add_logo_consent_to_shared_selection.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20261214161000_add_logo_consent_to_shared_selection.sql` |
| `if not public.check_site_rate_limit('kit-save:' \|\| v_user_id::text, interval '1 hour', 30) then` | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| `if not public.check_site_rate_limit('mockup-save:' \|\| v_user_id::text, interval '1 hour', 60) then` | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `set expires_at = greatest(asset.expires_at, now() + interval '30 days')` | `site-supabase/supabase/migrations/20261216160000_add_customer_mockup_rpcs.sql` |
| `if not public.check_site_rate_limit('moment-save:' \|\| v_user_id::text, interval '1 hour', 30) then` | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `if p_data < (now() at time zone 'America/Sao_Paulo')::date - interval '1 year'` | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `if p_remind_at is not null and p_remind_at < now() - interval '1 day' then` | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `or p_data > (now() at time zone 'America/Sao_Paulo')::date + interval '10 years' then` | `site-supabase/supabase/migrations/20261216170000_add_customer_moment_rpcs.sql` |
| `and q.client_submitted_at >= now() - interval '90 days'` | `site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql` |
| `'adjustment', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `'contact', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `'quote', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'` | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');` | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| `'approval_event', encode(sha256(p_token::text::bytea), 'hex'), 20, interval '1 hour'` | `site-supabase/supabase/migrations/20261226214000_add_approval_events.sql` |
| `or p_limit < 1 or p_window <= interval '0 seconds' then` | `site-supabase/supabase/migrations/20261226214000_add_approval_events.sql` |
| `else now() + least(power(2, greatest(e.tentativas, 1) - 1)::int, 32) * interval '1 minute' end,` | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `or (e.status = 'enviando' and e.reservado_em < now() - interval '5 minutes')` | `site-supabase/supabase/migrations/20261226215000_promo_eventos.sql` |
| `delete from site_private.rate_limit_buckets bucket where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `delete from site_private.shared_selection_rate_limits bucket where bucket.updated_at <= now() - interval '30 days';` | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `delete from site_private.shared_selections selection where selection.expires_at <= now() or (selection.revoked_at is not null and selection.revoked_at <= now() …` | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `where archived_at < now() - interval '90 days'` | `site-supabase/supabase/migrations/20261226230000_pausar_apagamento_automatico.sql` |
| `and lead.created_at > now() - interval '1 day'` | `site-supabase/supabase/migrations/20261227020000_link_da_pessoa_e_contato_atual.sql` |
| `where (e.status = 'morto' or (e.status in ('pendente', 'erro', 'enviando') and o.ocorrido_em < now() - interval '1 hour' and e.tentativas > 0))` | `site-supabase/supabase/migrations/20261227030000_fila_de_avisos_cuidada.sql` |
| `when p_idle >= interval '10 days' then 2` | `site-supabase/supabase/migrations/20261227040000_briefing_no_aviso_e_lembrete.sql` |
| `when p_idle >= interval '15 days' then 3` | `site-supabase/supabase/migrations/20261227040000_briefing_no_aviso_e_lembrete.sql` |
| `when p_idle >= interval '24 hours' and p_status = 'new' then 1` | `site-supabase/supabase/migrations/20261227040000_briefing_no_aviso_e_lembrete.sql` |
| `('retention', 12 * 60 * 60 + 30 * 60, 180),` | `site-supabase/supabase/migrations/20261229090000_vigia_acompanha_novos_intervalos.sql` |
| `('retention', 24 * 60 * 60, 180),` | `site-supabase/supabase/migrations/20261229110000_vigia_retencao_diaria.sql` |
| `'approval_event', encode(sha256(p_token::text::bytea), 'hex'), 20, interval '1 hour'` | `site-supabase/supabase/migrations/20261230230000_approval_note.sql` |
| `'expiresAt', now() + interval '30 days',` | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/migrations/20261231233000_link_sabe_se_quem_montou.sql` |
| `return pg_catalog.jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');` | `site-supabase/supabase/volta/20261231233000_link_sabe_se_quem_montou.volta.sql` |
| `set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,` | `site-supabase/supabase/volta/20261231233000_link_sabe_se_quem_montou.volta.sql` |
| `window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,` | `site-supabase/supabase/volta/20261231233000_link_sabe_se_quem_montou.volta.sql` |
| `cursorTimer.current = setTimeout(() => setCursorHidden(true), 3000);` | `src/components/ApprovalPresentation.tsx` |
| `const STORE_TTL_MS = 30 * 24 * 60 * 60 * 1000;` | `src/components/approval/ApprovalPriceSum.tsx` |
| `window.setTimeout(() => setCopied(null), 4000);` | `src/components/approval/ApproveActions.tsx` |
| `const timer = window.setTimeout(() => setNotice(null), 2600);` | `src/components/feed/FeedShell.tsx` |
| `const hour = 60 * 60 * 1000;` | `src/lib/analytics.ts` |
| `const timer = setTimeout(() => finish(null), 1500);` | `src/lib/campaignShareCard.ts` |
| `const MAX_AGE_MS = 24 * 60 * 60 * 1_000;` | `src/lib/contactDraft.ts` |
| `export const CLASSIC_PREFERENCE_MS = CLASSIC_PREFERENCE_DAYS * 24 * 60 * 60 * 1000;` | `src/lib/feedClassic.ts` |
| `const MAX_AGE_MS = 24 * 60 * 60 * 1_000;` | `src/lib/kitDraft.ts` |
| `cursor = addBusinessDays(cursor, 1);` | `src/lib/leadTime.ts` |
| `const TTL_MS = 30 * 24 * 60 * 60 * 1000;` | `src/lib/localStore.ts` |
| `setTimeout(() => URL.revokeObjectURL(href), 4000);` | `src/lib/productPackMedia.ts` |
| `const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1_000;` | `src/lib/quoteDraft.ts` |
| `const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;` | `src/lib/quoteReceipt.ts` |
| `const DAY_MS = 24 * 60 * 60 * 1000;` | `src/lib/session.ts` |
| `export const RETURNING_TTL_MS = 365 * 24 * 60 * 60 * 1000;` | `src/lib/session.ts` |
| `export const SESSION_IDLE_MS = 30 * 60 * 1000;` | `src/lib/session.ts` |
| `window.setTimeout(() => setCopyState('idle'), 4000);` | `src/pages/ApprovalPage.tsx` |
| `window.setTimeout(resolve, 4000);` | `src/pages/ApprovalPrintPage.tsx` |
| `window.setTimeout(resolve, 2000);` | `src/pages/MagazinePrintPage.tsx` |

### H.3 Limites de paginação

_nenhum item encontrado_

## I. Regras implícitas em mensagens de erro/validação

| Mensagem | Arquivo |
|---|---|
| A capa precisa do nome da campanha. | `api/approval-token.ts` |
| briefing_asset_rejection_failed | `api/briefing-assets.ts` |
| briefing_asset_sanitize_write_failed | `api/briefing-assets.ts` |
| storage_credential_missing | `api/briefing-assets.ts` |
| verification_confirmation_failed | `api/briefing-assets.ts` |
| A campanha precisa de um nome. | `api/campaign-token.ts` |
| record_site_client_errors_${res.status} | `api/client-errors.ts` |
| Confira o CNPJ. | `api/cnpj.ts` |
| Envie o conteúdo como application/json. | `api/cnpj.ts` |
| Esse CNPJ não confere; confira os números. | `api/cnpj.ts` |
| Muitas consultas hoje; preencha à mão ou peça no atendimento. | `api/cnpj.ts` |
| Não encontramos esse CNPJ; preencha empresa e setor à mão. | `api/cnpj.ts` |
| Origem não autorizada. | `api/cnpj.ts` |
| cnpj_source_${response.status} | `api/cnpj.ts` |
| claim_site_commercial_team_alerts_failed | `api/commercial-alerts.ts` |
| invalid_claim_response | `api/commercial-alerts.ts` |
| proposal_storage_credential_missing | `api/customer-proposals.ts` |
| sign_failed | `api/customer-proposals.ts` |
| unsafe_signed_url | `api/customer-proposals.ts` |
| site_funnel_${response.status} | `api/funnel.ts` |
| A base de conhecimento não carregou; tente de novo em instantes. | `api/ideas.ts` |
| Confira o pedido. | `api/ideas.ts` |
| Envie o conteúdo como application/json. | `api/ideas.ts` |
| Muitos pedidos em pouco tempo; tente de novo daqui a pouco. | `api/ideas.ts` |
| Não deu para gerar agora; tente de novo em instantes. | `api/ideas.ts` |
| Não encontramos produto para esse pedido; fale com quem atende. | `api/ideas.ts` |
| O assistente ainda não está ligado; fale com quem atende. | `api/ideas.ts` |
| Origem não autorizada. | `api/ideas.ts` |
| ideas_global_budget_near_limit | `api/ideas.ts` |
| invalid_notification_${name}_response | `api/notifications.ts` |
| invalid_notification_item | `api/notifications.ts` |
| invalid_notification_job | `api/notifications.ts` |
| invalid_notification_jobs | `api/notifications.ts` |
| invalid_notification_queue_health | `api/notifications.ts` |
| notification_${name}_failed | `api/notifications.ts` |
| invalid_retention_candidates | `api/retention.ts` |
| rpc_${name}_failed | `api/retention.ts` |
| storage_delete_credential_not_configured | `api/retention.ts` |
| storage_delete_failed | `api/retention.ts` |
| unsafe_storage_bucket | `api/retention.ts` |
| sector_demand_shape | `api/sector-demand.ts` |
| sector_demand_unavailable | `api/sector-demand.ts` |
| A solicitação ultrapassa o limite permitido. | `api/shared-selections.ts` |
| Ação de compartilhamento inválida. | `api/shared-selections.ts` |
| Confira o nome da campanha e as peças do kit. | `api/shared-selections.ts` |
| Envie o conteúdo como application/json. | `api/shared-selections.ts` |
| Envie uma solicitação válida. | `api/shared-selections.ts` |
| Escolha entre 1 e 50 referências para compartilhar. | `api/shared-selections.ts` |
| O QR do presente não está disponível agora. | `api/shared-selections.ts` |
| Origem não autorizada. | `api/shared-selections.ts` |
| empty_body | `api/shared-selections.ts` |
| Assistente indisponível no momento; tente em breve. | `api/_lib/aiProvider.ts` |
| O assistente não devolveu o resultado esperado; tente de novo. | `api/_lib/aiProvider.ts` |
| O assistente respondeu em formato inesperado; tente de novo. | `api/_lib/aiProvider.ts` |
| A quantidade do produto ${index + 1} está abaixo do mínimo atual. | `api/_lib/catalogValidation.ts` |
| A validação do catálogo está indisponível. Tente novamente em alguns instantes. | `api/_lib/catalogValidation.ts` |
| A variante do produto ${index + 1} não está mais disponível. Revise a cor escolhida. | `api/_lib/catalogValidation.ts` |
| Não foi possível validar os produtos agora. Tente novamente em alguns instantes. | `api/_lib/catalogValidation.ts` |
| O produto ${index + 1} não está mais disponível para briefing. Atualize sua seleção. | `api/_lib/catalogValidation.ts` |
| client_errors_since_${response.status} | `api/_lib/clientErrorAlerts.ts` |
| commercial_alert_${name}_failed | `api/_lib/commercialTeamAlerts.ts` |
| commercial_alert_invalid_${name}_response | `api/_lib/commercialTeamAlerts.ts` |
| Versão de contrato não suportada. Use v1 ou v2. | `api/_lib/contractVersion.ts` |
| O payload da solicitação é inválido. | `api/_lib/contracts.ts` |
| check_cron_heartbeats_failed | `api/_lib/cronHeartbeats.ts` |
| invalid_cron_heartbeat_status | `api/_lib/cronHeartbeats.ts` |
| invalid_cron_heartbeats_response | `api/_lib/cronHeartbeats.ts` |
| O catálogo está indisponível; fale com quem atende. | `api/_lib/ideaCatalog.ts` |
| O catálogo não respondeu; tente de novo. | `api/_lib/ideaCatalog.ts` |
| O catálogo respondeu em formato inesperado. | `api/_lib/ideaCatalog.ts` |
| A chave de idempotência não corresponde à solicitação. | `api/_lib/leadHandler.ts` |
| A solicitação ultrapassa o limite permitido. | `api/_lib/leadHandler.ts` |
| Envie o conteúdo como application/json. | `api/_lib/leadHandler.ts` |
| O recebimento online ainda não está configurado. | `api/_lib/leadHandler.ts` |
| Origem não autorizada. | `api/_lib/leadHandler.ts` |
| unserializable_body | `api/_lib/leadHandler.ts` |
| email_provider_${response.status \|\|  | `api/_lib/notificationProviders.ts` |
| email_provider_not_configured | `api/_lib/notificationProviders.ts` |
| whatsapp_provider_${response.status \|\|  | `api/_lib/notificationProviders.ts` |
| whatsapp_provider_not_configured | `api/_lib/notificationProviders.ts` |
| reminder_email_${resposta.status} | `api/_lib/pedidosParados.ts` |
| invalid app shell | `api/_lib/publicProductPage.ts` |
| Limite diário atingido. | `api/_lib/rateLimit.ts` |
| A composição de kit da seleção é inválida. | `api/_lib/sharedSelections.ts` |
| A seleção contém referências repetidas. | `api/_lib/sharedSelections.ts` |
| Escolha entre 1 e ${MAX_SHARED_SELECTION_ITEMS} referências para compartilhar. | `api/_lib/sharedSelections.ts` |
| Este link já foi revogado ou expirou. | `api/_lib/sharedSelections.ts` |
| Este link não está disponível agora. | `api/_lib/sharedSelections.ts` |
| Este link não está disponível. | `api/_lib/sharedSelections.ts` |
| Este link não é válido. | `api/_lib/sharedSelections.ts` |
| Muitas tentativas em pouco tempo. Aguarde alguns minutos. | `api/_lib/sharedSelections.ts` |
| Não conseguimos preparar este link agora. | `api/_lib/sharedSelections.ts` |
| Não foi possível confirmar a propriedade deste link. | `api/_lib/sharedSelections.ts` |
| Não foi possível confirmar os links informados. | `api/_lib/sharedSelections.ts` |
| O serviço não confirmou um link válido. | `api/_lib/sharedSelections.ts` |
| Resposta de aprovação inválida. | `api/_lib/sharedSelections.ts` |
| Revise os componentes e as quantidades do kit antes de compartilhar. | `api/_lib/sharedSelections.ts` |
| Uma referência da seleção é inválida. | `api/_lib/sharedSelections.ts` |
| Configuração do banco do site inválida. | `api/_lib/siteDatabase.ts` |
| Credenciais server-side do site inválidas. | `api/_lib/siteDatabase.ts` |
| Destino isolado do banco do site inválido. | `api/_lib/siteDatabase.ts` |
| Esta solicitação entrou em conflito com uma tentativa anterior. Atualize a página. | `api/_lib/siteDatabase.ts` |
| Muitas tentativas em pouco tempo. Aguarde alguns minutos. | `api/_lib/siteDatabase.ts` |
| Não conseguimos registrar sua solicitação agora. Tente novamente. | `api/_lib/siteDatabase.ts` |
| Não conseguimos validar sua solicitação agora. Tente novamente. | `api/_lib/siteDatabase.ts` |
| O banco devolveu uma resposta inválida. | `api/_lib/siteDatabase.ts` |
| O banco não devolveu um protocolo de evento válido. | `api/_lib/siteDatabase.ts` |
| O banco não devolveu um protocolo válido. | `api/_lib/siteDatabase.ts` |
| O recebimento online ainda não está configurado. | `api/_lib/siteDatabase.ts` |
| site_rpc_${name}_failed | `api/_lib/siteDatabase.ts` |
| site_rpc_${name}_invalid_input | `api/_lib/siteDatabase.ts` |
| Dados inválidos na requisição. | `api/_lib/validatedHandler.ts` |
| commercial_watch_email_${resposta.status} | `api/_lib/vigiaDoComercial.ts` |
| Unexpected mocked transport | `docs/audits/closure-review-20260912/notifications.mjs` |
| Este diagnóstico só pode usar um servidor local. | `docs/audits/plan-review-20260912/reproduce.mjs` |
| falha fixture | `scripts/automation.unit.mjs` |
| Contrato inconclusivo: ${resource} respondeu HTTP ${response.status}. | `scripts/check-catalog-public-contract.mjs` |
| Contrato inconclusivo: catálogo mudou durante duas varreduras (${lastDrift}). | `scripts/check-catalog-public-contract.mjs` |
| Contrato inconclusivo: paginação não terminou após ${requests} requisições para ${siteTotal ?? baselineTotal} linhas observadas. | `scripts/check-catalog-public-contract.mjs` |
| Contrato indisponível: categories respondeu HTTP ${response.status}. | `scripts/check-catalog-public-contract.mjs` |
| Contrato indisponível: falha de rede ao consultar ${resource} após ${attempt + 1} tentativa(s) (${describeNetworkFailure(failure)}). | `scripts/check-catalog-public-contract.mjs` |
| Contrato indisponível: v_site_product_techniques respondeu HTTP ${response.status}. | `scripts/check-catalog-public-contract.mjs` |
| Contrato indisponível: v_site_products_public respondeu HTTP ${response.status}. | `scripts/check-catalog-public-contract.mjs` |
| Drift no contrato público: ausentes [${missing.join( | `scripts/check-catalog-public-contract.mjs` |
| VITE_SUPABASE_URL inválida: não é uma URL absoluta. | `scripts/check-catalog-public-contract.mjs` |
| ${file}: não achei ${marker} | `scripts/check-kit-ai-catalog.mjs` |
| Linha de base inválida em ${file}. | `scripts/check-orphan-refs.mjs` |
| linha de base sem a lista  | `scripts/check-orphan-refs.mjs` |
| ${label}: ${(value / 1024).toFixed(1)} KiB excede o limite de ${(maximum / 1024).toFixed(0)} KiB. | `scripts/check-performance-budget.mjs` |
| Chunk  | `scripts/check-performance-budget.mjs` |
| Manifest do Vite sem entrada principal. | `scripts/check-performance-budget.mjs` |
| dist/.vite/manifest.json não existe: rode  | `scripts/check-performance-budget.mjs` |
| dist/.vite/manifest.json não tem o formato de manifest do Vite. | `scripts/check-performance-budget.mjs` |
| dist/.vite/manifest.json não é um JSON válido: ${error.message} | `scripts/check-performance-budget.mjs` |
| dist/assets não existe: rode  | `scripts/check-performance-budget.mjs` |
| A lista de execuções do CI deve ser um array. | `scripts/ci-health-metrics.mjs` |
| Este comando recebe o JSON exclusivamente por stdin. | `scripts/ci-health-metrics.mjs` |
| JSON inválido em stdin: ${error instanceof Error ? error.message : String(error)} | `scripts/ci-health-metrics.mjs` |
| Nenhum JSON recebido por stdin: esperado o array de execuções do CI. | `scripts/ci-health-metrics.mjs` |
| nenhuma migration <14 dígitos>_<descrição>.sql em ${MIGRATIONS_DIR}; não há versão de schema para registrar. | `scripts/generate-database-dictionary.mjs` |
| nenhuma migration <14 dígitos>_<descrição>.sql em ${MIGRATIONS_DIR}; não há versão de schema para registrar. | `scripts/generate-database-schema-doc.mjs` |
| catalogo respondeu ${resposta.status} | `scripts/generate-product-seo.mjs` |
| nenhum arquivo de conteudo para ${somente ??  | `scripts/generate-product-seo.mjs` |
| pasta de conteudo ausente: ${PRODUCTS_DIR} | `scripts/generate-product-seo.mjs` |
| sem chave publica do catalogo (CATALOG_SUPABASE_PUBLISHABLE_KEY) | `scripts/generate-product-seo.mjs` |
| Textos vazam do card de ${card.id}: revise o tamanho da fonte. | `scripts/generate-social-cards.mjs` |
| ${sku}: ficha sem vidaDoBrinde nem indiceDeUso — a serie nao inventa numero. | `scripts/generate-social-video.mjs` |
| Este Chromium nao grava video (MediaRecorder sem WebM). | `scripts/generate-social-video.mjs` |
| Nenhum cartao com o id  | `scripts/generate-social-video.mjs` |
| Nenhuma peca da serie com o SKU  | `scripts/generate-social-video.mjs` |
| Textos vazam do video de ${card.id}: encurte a descricao. | `scripts/generate-social-video.mjs` |
| GOOGLE_PLACES_API_KEY ausente | `scripts/google-rating.mjs` |
| contagem de avaliacoes ausente | `scripts/google-rating.mjs` |
| link do perfil nao e do Google | `scripts/google-rating.mjs` |
| nota fora de 1 a 5 | `scripts/google-rating.mjs` |
| places/${placeId} respondeu ${resposta.status} | `scripts/google-rating.mjs` |
| places:searchText nao encontrou o lugar | `scripts/google-rating.mjs` |
| places:searchText respondeu ${resposta.status} | `scripts/google-rating.mjs` |
| Corpus Graphify inválido: caminho fora do diretório de staging (${relative}). | `scripts/graphify-quality.mjs` |
| Mapa de banco contém ${nonSqlInDatabase.length} nó(s) fora de SQL. | `scripts/graphify-quality.mjs` |
| Mapa principal contém ${sqlInMain.length} nó(s) SQL. | `scripts/graphify-quality.mjs` |
| O enriquecimento de referencias TypeScript precisa da dependencia  | `scripts/graphify-quality.mjs` |
| ${GRAPH_IGNORE_FILE}: padrão não suportado  | `scripts/graphify.mjs` |
| ${command} ${args[0] ??  | `scripts/graphify.mjs` |
| ${command} falhou com ${result.signal ?  | `scripts/graphify.mjs` |
| Arquivo ${label} inválido: ${candidate} | `scripts/graphify.mjs` |
| Benchmark Graphify falhou: ${failed.map((result) => result.id).join( | `scripts/graphify.mjs` |
| Benchmark Graphify inválido no cenário ${index + 1}. | `scripts/graphify.mjs` |
| Benchmark Graphify inválido: são exigidos exatamente 10 cenários versionados. | `scripts/graphify.mjs` |
| Caminho fora da raiz recusado: ${candidate} | `scripts/graphify.mjs` |
| Comando Graphify desconhecido: ${COMMAND}. | `scripts/graphify.mjs` |
| Configuração Graphify inválida: ${field} deve ser um subdiretório relativo dentro da raiz do projeto. | `scripts/graphify.mjs` |
| Configuração Graphify inválida: ${field}. | `scripts/graphify.mjs` |
| Configuração Graphify inválida: databaseSourceRoots. | `scripts/graphify.mjs` |
| Configuração Graphify inválida: maxWorkers deve estar entre 1 e 8. | `scripts/graphify.mjs` |
| Configuração Graphify inválida: somente mode=code-only é permitido na automação. | `scripts/graphify.mjs` |
| Configuração Graphify inválida: sourceRoots. | `scripts/graphify.mjs` |
| Corpus Graphify inválido: mapas principal e de banco exigem arquivos. | `scripts/graphify.mjs` |
| Grafo ausente. Execute  | `scripts/graphify.mjs` |
| Informe o ID ou nome exato de um nó. | `scripts/graphify.mjs` |
| Informe o arquivo ${label}. | `scripts/graphify.mjs` |
| Informe um símbolo ou arquivo com até 300 caracteres. | `scripts/graphify.mjs` |
| Informe uma pergunta para o grafo. | `scripts/graphify.mjs` |
| Mapa de banco ausente. Execute  | `scripts/graphify.mjs` |
| Nenhum nó corresponde a  | `scripts/graphify.mjs` |
| Nome ambíguo: ${subject}. Use um ID: ${matches.map((node) => node.id).join( | `scripts/graphify.mjs` |
| Nó não encontrado: ${subject}. Consulte graph:query. | `scripts/graphify.mjs` |
| Pergunta recusada: máximo de 500 caracteres. | `scripts/graphify.mjs` |
| Promoção bloqueada: conteúdo sensível ou caminho pessoal detectado em ${sensitive.map((item) =>  | `scripts/graphify.mjs` |
| Raiz inválida: package.json e .graphify.project.json são obrigatórios. | `scripts/graphify.mjs` |
| Recusado: Graphify só pode operar a raiz explícita Promo_Brindes_V1. | `scripts/graphify.mjs` |
| Use graph:path --  | `scripts/graphify.mjs` |
| Versão incompatível: esperado graphify ${config.graphifyVersion}, recebido ${version}. | `scripts/graphify.mjs` |
| graph.json inválido: ${dangling} relação(ões) apontam para nós ausentes. | `scripts/graphify.mjs` |
| graph.json inválido: grafo vazio não pode ser promovido. | `scripts/graphify.mjs` |
| graph.json inválido: id duplicado ${node.id}. | `scripts/graphify.mjs` |
| graph.json inválido: nodes e links são obrigatórios. | `scripts/graphify.mjs` |
| graph.json inválido: nó sem id. | `scripts/graphify.mjs` |
| graph.json inválido: source_file fora da raiz (${node.source_file}). | `scripts/graphify.mjs` |
| metadados do mapa de banco não conferem | `scripts/graphify.mjs` |
| URL do deployment Vercel ausente. | `scripts/normalize-vercel-deployment-url.mjs` |
| URL do deployment Vercel fora do domínio ou formato permitido. | `scripts/normalize-vercel-deployment-url.mjs` |
| URL do deployment Vercel inválida. | `scripts/normalize-vercel-deployment-url.mjs` |
| Uso: node scripts/normalize-vercel-deployment-url.mjs <url-ou-hostname> (exatamente um argumento). | `scripts/normalize-vercel-deployment-url.mjs` |
| E-mail inválido:  | `scripts/site-operator.mjs` |
| Guarda do ref canônico recusou a escrita: ${error.message} | `scripts/site-operator.mjs` |
| Nome inválido (precisa ter de 2 a 120 caracteres, sem caractere de controle):  | `scripts/site-operator.mjs` |
| ${lastError?.message \|\|  | `scripts/smoke-deployment.mjs` |
| /api/health: corpo não é JSON: ${String(health.body).slice(0, 120)} | `scripts/smoke-deployment.mjs` |
| /sitemap.xml: endereço de ficha inválido: ${productLoc.slice(0, 160)} | `scripts/smoke-deployment.mjs` |
| SMOKE_BASE_URL ausente. | `scripts/smoke-deployment.mjs` |
| SMOKE_BASE_URL deve usar https (ou http em teste local); recebido  | `scripts/smoke-deployment.mjs` |
| SMOKE_BASE_URL inválida: informe a URL completa do deployment, começando por https://. | `scripts/smoke-deployment.mjs` |
| Não foi possível conectar ao Postgres local do Supabase em 127.0.0.1:56322. Suba o stack e recrie o banco antes do soak test: npm run db:site:reset | `scripts/soak-test-notification-queue.mjs` |
| SOAK_FAILURE_RATE deve ser um número entre 0 e 1 (ex.: 0.1 para 10%). | `scripts/soak-test-notification-queue.mjs` |
| SOAK_JOB_COUNT deve ser um inteiro entre 1 e ${MAX_JOB_COUNT}. | `scripts/soak-test-notification-queue.mjs` |
| pré-condição falhou: esperava ${JOB_COUNT} jobs semeados, encontrou ${seeded} | `scripts/soak-test-notification-queue.mjs` |
| psql falhou (código ${error.status ?? error.signal ?? error.code}; a mensagem do banco está acima). | `scripts/soak-test-notification-queue.mjs` |
| psql não encontrado no PATH: instale o cliente do PostgreSQL para rodar o soak test. | `scripts/soak-test-notification-queue.mjs` |
| psql não respondeu em ${PSQL_TIMEOUT_MS / 1000}s e foi interrompido. | `scripts/soak-test-notification-queue.mjs` |
| Não foi possível gravar api/_lib/app-shell.generated.html (${error.code ?? error.message}): execute na raiz do repositório, onde api/_lib existe. | `scripts/stage-app-shell.mjs` |
| Não foi possível ler dist/index.html (${error.code ?? error.message}): rode \ | `scripts/stage-app-shell.mjs` |
| O build não gerou um app shell válido para as funções serverless. | `scripts/stage-app-shell.mjs` |
| ${errors.length} erro(s) de conteudo em ${fileCount} arquivo(s) — build interrompido | `scripts/stage-content.mjs` |
| Nao foi possivel gravar api/_lib/content.generated.json (${error.code ?? error.message}) | `scripts/stage-content.mjs` |
| ref inválida ( | `scripts/validate-agent-instructions.mjs` |
| Ledger CSV inválido: aspas não fechadas. | `scripts/validate-closure-ledger.mjs` |
| Ledger CSV inválido: cabeçalhos duplicados. | `scripts/validate-closure-ledger.mjs` |
| Ledger CSV inválido: quantidade de colunas divergente no registro ${index + 2} (esperado ${headers.length}, recebido ${values.length}). | `scripts/validate-closure-ledger.mjs` |
| Ledger CSV vazio. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: commit auditado ausente ou inválido em ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: esperado 230 referências, recebido ${rows.length}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: estado ${row.estado_revisado \|\|  | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: evidência incompleta em ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: fonte ${source} não existe no commit auditado de ${id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: fonte aponta para fora do projeto em ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: fonte ausente ${source} em ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: fonte fora do projeto em ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: id ${row.id \|\|  | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: id duplicado ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger inválido: id fora dos planos ${row.id}. | `scripts/validate-closure-ledger.mjs` |
| Ledger não verificável: git não encontrado no PATH; o validador confere cada fonte no commit auditado. | `scripts/validate-closure-ledger.mjs` |
| inventario de afirmacoes nao encontrado: ${INVENTORY_PATH} | `scripts/validate-commercial-claims.mjs` |
| Nenhum arquivo de código encontrado em ${[...raizes, ...arquivosSoltos].join( | `scripts/validate-encoding.mjs` |
| ${path.basename(configFile)} ausente — nada foi verificado nele. | `scripts/validate-env-example.mjs` |
| Nenhum arquivo .ts/.tsx encontrado em ${directory} — nada foi verificado. | `scripts/validate-env-example.mjs` |
| Nenhum arquivo .ts/.tsx encontrado em ${scanned.join( | `scripts/validate-env-example.mjs` |
| Nenhum workflow .yml encontrado em ${workflowsDir} — nada foi verificado. | `scripts/validate-env-example.mjs` |
| Nenhuma migration .sql encontrada em ${migrationsDir} — nada foi verificado. | `scripts/validate-error-catalog.mjs` |
| schema invalido: $ref desconhecida ${ref} | `scripts/validate-product-content.mjs` |
| ${relativePath} não é um JSON válido: ${error.message} | `scripts/verify-vercel-artifact.mjs` |
| A função ${name}, que exige o app shell, não foi encontrada no artefato Vercel. | `scripts/verify-vercel-artifact.mjs` |
| Diretório ${functionsRoot}/ ausente no artefato. ${buildHint} | `scripts/verify-vercel-artifact.mjs` |
| Import relativo sem arquivo no artefato (o runtime responde 500 em producao):\n   | `scripts/verify-vercel-artifact.mjs` |
| Nenhuma função declarou ${expected} em vercel.json. | `scripts/verify-vercel-artifact.mjs` |
| Nenhuma função encontrada em .vercel/output/functions/api/ | `scripts/verify-vercel-artifact.mjs` |
| Não foi possível ler ${relativePath} (${error.code ?? error.message}). ${hint} | `scripts/verify-vercel-artifact.mjs` |
| Não foi possível remover ${estatico}; ${rewrite.source} continuaria servido como arquivo estático. | `scripts/verify-vercel-artifact.mjs` |
| O app shell das funções diverge do HTML publicado estaticamente. | `scripts/verify-vercel-artifact.mjs` |
| O app shell não foi incluído no artefato da função ${name}. | `scripts/verify-vercel-artifact.mjs` |
| vercel.json declara ${expected} pelo padrão  | `scripts/verify-vercel-artifact.mjs` |
| Nenhuma lista de linhas encontrada na saída do supabase CLI: ${shown} | `scripts/_lib/supabaseDbQuery.mjs` |
| runSupabaseDbQuery: SQL vazio. | `scripts/_lib/supabaseDbQuery.mjs` |
| runSupabaseDbQuery: o SQL não pode começar com  | `scripts/_lib/supabaseDbQuery.mjs` |
| runSupabaseDbQuery: target inválido:  | `scripts/_lib/supabaseDbQuery.mjs` |
| ${msg}: esperado ${JSON.stringify(b)} obtido ${JSON.stringify(a)} | `scripts/ai-context/cenarios.mjs` |
| SKU ${row.sku} sem atualizadoEm | `scripts/content/import-sheet.mjs` |
| SKU ${row.sku}: indiceDeUso precisa de fonte | `scripts/content/import-sheet.mjs` |
| linha sem sku | `scripts/content/import-sheet.mjs` |
| planilha sem coluna obrigatoria: ${missing.join( | `scripts/content/import-sheet.mjs` |
| planilha vazia | `scripts/content/import-sheet.mjs` |
| Management API ${caminho}: ${falha} em ${TENTATIVAS} tentativas | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_ACCESS_TOKEN ausente. | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_ACCESS_TOKEN tem espaco, quebra de linha ou caractere fora do ASCII no meio; confira o secret. | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_API_URL aponta para ${url.host}: o token so e enviado a api.supabase.com ou a um servidor local de teste. | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_API_URL nao e uma URL valida. | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_PROJECT_REF nao tem formato de ref do Supabase (20 letras minusculas ou digitos). | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_PROJECT_REF=${PROJETO_CATALOGO_CANONICO} e o catalogo canonico (somente leitura, sem migrations deste repo). | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_PROJECT_REF=${ref} nao e o banco do site (${PROJETO_SITE}). | `scripts/inventario/gerar-banco.mjs` |
| a consulta rodou com um papel sujeito a RLS em ${sobRls} relacao(oes): contagens e filas  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco do site: ${comuns} de ${esperadas.size} tabelas das  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco do site: ledger com ${registros} registros e maior versao ${max};  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco do site: o banco consultado nao tem ledger de migrations  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao traz resumo.ledger_versao_max/ledger_registros; rode o banco.sql atual. | `scripts/inventario/gerar-banco.mjs` |
| a saida tem algo com cara de credencial; nada foi gravado. Revise banco.sql. | `scripts/inventario/gerar-banco.mjs` |
| argumento desconhecido: ${argv[i]} (use --help) | `scripts/inventario/gerar-banco.mjs` |
| entrada com secao faltando ou malformada: ${ruim.join( | `scripts/inventario/gerar-banco.mjs` |
| entrada nao e JSON valido (esperado a resposta do banco.sql:  | `scripts/inventario/gerar-banco.mjs` |
| entrada sem as chaves: ${faltando.join( | `scripts/inventario/gerar-banco.mjs` |
| entrada sem tabelas | `scripts/inventario/gerar-banco.mjs` |
| envelope MCP inesperado: content[0] sem campo  | `scripts/inventario/gerar-banco.mjs` |
| format_version ${dado.format_version} desconhecido (esperado 1) | `scripts/inventario/gerar-banco.mjs` |
| sem --entrada e sem SUPABASE_ACCESS_TOKEN: nada para ler (veja o cabecalho do script). | `scripts/inventario/gerar-banco.mjs` |
| nao consegui rodar o git para ler HEAD:${noRepo} (${error.code ?? error.message}) | `scripts/inventario/mudou-conteudo.mjs` |
| failed | `scripts/maintenance/lib.mjs` |
| missing_dependencies | `scripts/maintenance/lib.mjs` |
| skipped_busy | `scripts/maintenance/lib.mjs` |
| formatter fixture failed | `scripts/maintenance/maintenance.unit.mjs` |
| blocked_network_sandbox | `scripts/maintenance/run.mjs` |
| pending_patch | `scripts/maintenance/run.mjs` |
| … +147 linhas — lista completa em `context.json` | |

## J. Controle de acesso no código (checagens de perfil/permissão)

| Valor comparado | Arquivo |
|---|---|
| `anon` | `shared/catalogAccess.ts` |
| `function` | `src/components/product/ShareProductSheet.tsx` |
| `anon` | `src/lib/siteSupabaseConfig.ts` |

## K. Testes como especificação (6654 testes em 633 arquivos — nomes completos em `context.json`)

| Arquivo | Testes | Exemplos do que o sistema DEVE fazer |
|---|---|---|
| `e2e/smoke.spec.ts` | 80 | headline principal usa Fold Text sem perder acessibilidade · categorias usam fotografia de produto publicado como ponto de descoberta · passo futuro do briefing atinge o contraste minimo de texto pequeno (E-094) · rotas públicas essenciais não introduzem violações automáticas de acessibilidade … |
| `site-supabase/supabase/tests/database/notification_suppression.test.sql` | 80 | evento guarda o id da mensagem no provedor para poder ser religado depois · evento guarda o motivo do bounce para o re-vínculo não perder a informação · pseudônimo do e-mail existe · consulta de supressão existe … |
| `site-supabase/supabase/tests/database/proposal_adjustment_approval_flow.test.sql` | 80 | operador tria o pedido · operador poe em curadoria · publicar grava a versao 1 · publicar move o pedido para proposta enviada … |
| `site-supabase/supabase/tests/database/titular_lgpd_rights.test.sql` | 80 | trilha de exercicio de direito existe · trilha vincula a conta · trilha registra o tipo de direito · coluna right_type tem constraint check … |
| `site-supabase/supabase/tests/database/customer_data_erasure.test.sql` | 70 | anon não apaga dados de titular · authenticated não apaga dados de titular (operação administrativa) · service_role executa o apagamento · anonimiza 1 quote_request (e-mail com espaço/maiúsculas normalizado na entrada) … |
| `site-supabase/supabase/tests/database/lead_storage.test.sql` | 69 | schema privado contém as tabelas planejadas, incluindo favoritos de datas sem PII, as duas do back-office (F-03), o heartbeat dos crons (F-87), a trilha de leitura de PII (F-34), as versões do aviso de privacidade (D8) as 6 tabelas do brand studio (Z-239) as respostas do link de aprovação (Z-216) e o cofre do titular · seleções persistentes ficam no schema privado · criação de links recebe rate limit próprio · máquina de estados administrativa vive em tabela dedicada (Etapa 8) … |
| `src/pages/QuotePage.context.test.tsx` | 69 | data mínima do briefing · usa o calendário comercial brasileiro em vez de converter o instante para UTC · permanece no dia de São Paulo durante a virada UTC · editor do contexto da campanha no orçamento (PF-41) … |
| `tests/inventario-estado.node.mjs` | 63 | extrairInventario aceita objeto direto, envelope do PostgREST e envelope do MCP · extrairInventario recusa entrada sem as chaves obrigatórias, sem tabelas ou de outra versão · conferirOrigem aprova a resposta que cobre as tabelas das migrations e o ledger · conferirOrigem recusa um banco irmão: as tabelas das migrations não estão lá … |
| `site-supabase/supabase/tests/database/briefing_assets.test.sql` | 59 | metadados privados de arquivos existem · assinatura binária possui recibo de verificação · fila de exclusão de Storage existe · bucket é privado e limitado a 10 MB … |
| `site-supabase/supabase/tests/database/commercial_backoffice_flow.test.sql` | 55 | pedido de teste recebeu protocolo persistido no insert · operador ativo lista a fila · fila identifica o operador que esta consultando · fila informa a quantidade de itens do pedido … |
| `site-supabase/supabase/tests/database/notification_backlog_cutoff.test.sql` | 54 | politica da fila publica a janela maxima de 30 dias · politica da fila preserva max_attempts (contrato anterior intacto) · entrega de pedido normal dentro da janela e elegivel · entrega de pedido marcado como spam nao e elegivel … |
| `site-supabase/supabase/tests/database/brand_studio.test.sql` | 53 | customer_brand_kits existe · customer_kits existe · customer_magazines existe · customer_mockups existe … |
| `site-supabase/supabase/tests/database/account_magazines.test.sql` | 52 | list_my_magazines existe · save_my_magazine existe · duplicate_my_magazine existe · set_my_magazine_archived existe … |
| `src/lib/analytics.test.ts` | 52 | instrumentação segura · remove query string e fragmento antes de enviar pageview · normaliza identificadores da área privada antes do pageview · aplica a mesma minimização de URL aos eventos de desempenho … |
| `site-supabase/supabase/tests/database/account_kits.test.sql` | 49 | list_my_kits existe · save_my_kit existe · duplicate_my_kit existe · set_my_kit_archived existe … |
| `site-supabase/supabase/tests/database/bloqueio_do_titular.test.sql` | 48 | a pessoa exclui uma revista · ela some da conta · e nenhuma linha se perde · o cofre sabe quem excluiu … |
| `site-supabase/supabase/tests/database/pii_read_audit.test.sql` | 48 | anon não lê a trilha de leitura de PII · authenticated não lê a trilha de leitura de PII · site_api não lê a trilha de leitura de PII (só grava via RPC) · service_role lê a trilha de leitura de PII … |
| `site-supabase/supabase/tests/database/notification_outbox.test.sql` | 47 | fila possui agenda de nova tentativa · fila identifica a reivindicação ativa (R04) · novo orçamento alimenta a fila na mesma transação · anon não reivindica notificações … |
| `tests/api/lead-requests.test.ts` | 47 | APIs de leads isoladas · registra contato normalizado pelo RPC server-side · aceita  · exige telefone quando o canal escolhido é WhatsApp (D6) … |
| `site-supabase/supabase/tests/database/contact_backoffice.test.sql` | 43 | trilha comercial tem contact_request_id · contact_request_id é opcional · quote_request_id deixa de ser NOT NULL · contact_request_id referencia contact_requests … |
| `site-supabase/supabase/tests/database/storage_authenticated_rls.test.sql` | 43 | bucket privado tem exatamente 3 policies próprias (leitura, upload, exclusão) · as 3 policies valem só para authenticated (nem anon, nem service_role) · RLS está habilitada em storage.objects · authenticated não tem BYPASSRLS — o papel testado aqui é o que roda em produção … |
| `site-supabase/supabase/tests/database/customer_portal.test.sql` | 41 | orçamento possui titular autenticado opcional · perfil do cliente existe no schema privado · linha do tempo existe no schema privado · metadados de propostas existem no schema privado … |
| `site-supabase/supabase/tests/database/security_definer_grants.test.sql` | 41 | anon nao muda status de orcamento · anon nao le o relatorio de entregas · anon nao reprocessa entregas · anon nao corta o backlog de notificacoes … |
| `site-supabase/supabase/tests/database/notification_delivery_status_machine.test.sql` | 40 | pending -> pending (no-op) · pending -> processing · pending -> sent (rejeitado: pula processing) · pending -> failed (rejeitado: pula processing) … |
| `tests/api/commercial-team-alerts.test.ts` | 38 | alerta comercial de orçamento (PF-01) · rodada sem destino configurado nao passa em silencio · registra a falta de canal uma vez e mantem o lead na fila · parseCommercialAlertJob … |
| `tests/graphify-tools.node.mjs` | 37 | path encontra menor caminho, identidade e nós desconectados sem inventar relações · explain preserva fonte e confiança e identifica conexões de entrada · nomes ambíguos e símbolos ausentes não escolhem um resultado arbitrário · fingerprint muda ao mudar conteúdo e preserva ordem determinística … |
| `site-supabase/supabase/tests/database/lead_captado_retirada.test.sql` | 36 | a dona retira o consentimento de contato · o comercial marca o pedido como spam · o comercial marca o contato como spam · republicar pelo kit poe na fila so o que continua valendo … |
| `src/lib/catalog.test.ts` | 36 | catálogo público · normaliza apenas os dados necessários para a experiência do cliente · marca como novidade um produto dentro da janela canônica mesmo sem flag explícita · não confirma personalização quando o dado público ainda é desconhecido … |
| `site-supabase/supabase/tests/database/account_mockups.test.sql` | 35 | list_my_mockups existe · save_my_mockup existe · delete_my_mockup existe · validador da area existe … |
| `site-supabase/supabase/tests/database/link_da_pessoa.test.sql` | 35 | quem entrou na conta liga o link que criou · o vinculo e o hash do e-mail · o e-mail em claro nao vai para o link · sem a chave de gestao certa nao liga … |
| `src/lib/commercialBackofficeContract.test.ts` | 35 | contrato do back-office comercial · lê a fila paginada com totais e itens · lê o kit do item e deixa nulo o item avulso (Z-174) · trata payload que não é objeto como indisponibilidade, não como fila vazia … |
| `site-supabase/supabase/tests/database/brand_kit_account.test.sql` | 34 | list_my_brand_kits existe · save_my_brand_kit existe · delete_my_brand_kit existe · validador de cores existe … |
| `site-supabase/supabase/tests/database/cron_heartbeat.test.sql` | 34 | tabela de heartbeat existe · RPC de registro existe · RPC de verificacao existe · a tabela nasce com os tres crons agendados em vercel.json … |
| `site-supabase/supabase/tests/database/vigia_do_comercial.test.sql` | 34 | dentro das 24 horas ninguem e cobrado · passou de 24 horas: espera alguem assumir · diz ha quanto tempo · diz que e pedido do site … |
| `src/pages/KitBuilderPage.test.tsx` | 34 | aviso ao trocar a estrutura do kit (N-146) · avisa quais componentes saem antes de aplicar a nova estrutura · aplica a troca depois da confirmacao · quantidade de kits aceita digitação livre (E-065) … |
| `tests/validate-product-content.node.mjs` | 34 | produto minimo (so sku e atualizadoEm) passa no esquema · reprova campo nao previsto e tipo errado · reprova data fora do formato e sku fora do padrao · texturas exige foto, alt e origem … |
| `tests/api/notifications.test.ts` | 34 | worker de comprovantes do orçamento · recusa chamada sem o segredo agendado · grava heartbeat de falha com detalhe unauthorized quando a credencial diverge · não reivindica a fila enquanto nenhum provedor estiver configurado, mas mede o tamanho dela … |
| `tests/api/shared-selections.test.ts` | 34 | links persistentes de seleção · cria link opaco, sem dados de produto ou contato no banco público · grava no banco que o link nasceu com a conta e devolve isso na leitura · preserva a composição do kit e rejeita aritmética adulterada … |
| `src/lib/useCatalogPageState.test.tsx` | 33 | filtro de data comemorativa (N-057) · mostra o nome da data e conta como filtro ativo · remover a data mantém os outros filtros · chips como fonte unica da contagem (N-164) … |
| `tests/scripts/docs-inventarios.test.ts` | 33 | matriz risco → camada de teste (PF-103, NOVO-DOC-03) · não grava contagem fixa de arquivos na tabela de camadas · linha que cita um spec e2e existente não declara o risco sem e2e nem pendente de PR · cita o e2e do anexo do briefing, que existe desde o PR #206 … |
| `src/lib/kitBuilder.test.ts` | 32 | composição de kits · permite omitir extras, mas exige os dois componentes obrigatórios · recusa estouro de unidades sem degradar o kit para itens avulsos · calcula o mínimo pelo componente mais restritivo … |
| `tests/catalog-public-contract.node.mjs` | 32 | aceita somente o contrato público exato de 36 colunas · falha se uma coluna esperada sumir ou uma coluna nova aparecer · falha explicitamente se preço, estoque ou fornecedor forem expostos · recusa identificador, arrays e swatches incompatíveis … |
| `tests/api/site-page.test.ts` | 32 | HTML inicial das páginas estáticas · Z-022: a home serve os itens do feed no HTML e publica ItemList · Z-022: curadoria serve título, texto e checkpoints e continua 200 sem catálogo · entrega metadados específicos para catálogo e não indexa o detalhe privado … |
| `src/lib/mockup/particleReveal.test.ts` | 31 | sampleRevealPoints · em foto de fundo branco, os pontos caem só sobre o produto · em PNG transparente, usa o alfa para separar o produto · o contorno do logo vira ponto forte, não some dentro do produto … |
| `site-supabase/supabase/tests/database/briefing_no_aviso_e_lembrete.test.sql` | 30 | verba · canal de resposta · publico · ocasiao pelo codigo, nao pelo texto do navegador … |
| `site-supabase/supabase/tests/database/notification_provider_events.test.sql` | 30 | entrega ganha estado terminal pós-aceite (Etapa 30) · devolução guarda a categoria curta do provedor · reclamação é rastreada independentemente da entrega · deduplicação de eventos de webhook fica em tabela própria … |
| `tests/api/notification-events-whatsapp.test.ts` | 30 | api/notification-events-whatsapp (Etapa 30) · rejeita método diferente de GET/POST com Allow e sem cache (E-022/E-056) · handshake GET · responde 503 quando o token de verificação não está configurado … |
| `src/components/CampaignFinder.test.tsx` | 29 | resumo editável do briefing · resume as quatro respostas antes de abrir a curadoria · remove só a escolha solicitada e volta à etapa correspondente · permite revisar todas as respostas sem apagar o que já foi escolhido … |
| `site-supabase/supabase/tests/database/commercial_backoffice.test.sql` | 28 | allowlist de operadores existe no schema privado · trilha de auditoria comercial existe · RPC de fila existe · RPC de detalhe existe … |
| `site-supabase/supabase/tests/database/kit_composition.test.sql` | 28 | item preserva o grupo do kit · item preserva o nome do kit · item preserva a quantidade de kits · item preserva unidades por kit … |
| `tests/validate-agent-instructions.node.mjs` | 28 | aceita AGENTS.md com todas as seções obrigatórias · acusa seção obrigatória apagada por outra sessão · ${CLAUDE_FILE} precisa ser exatamente o import do ${AGENTS_FILE} · acusa referência quebrada e referência órfã em docs/agentes … |
| `tests/api/notification-events-resend.test.ts` | 27 | api/notification-events-resend (Etapa 30) · rejeita método diferente de POST · responde 503 quando o segredo do webhook não está configurado · rejeita assinatura ausente ou inválida sem chamar o banco … |
| `site-supabase/supabase/tests/database/customer_selections.test.sql` | 26 | seleções privadas por titular existem · RLS é forçada na tabela · cliente não acessa o schema privado · cliente não consulta tabela diretamente … |
| `src/lib/useOccasionFavorites.test.tsx` | 26 | useOccasionFavorites · preserva uma adição confirmada quando uma leitura iniciada antes dela retorna vazia · preserva uma remoção enquanto uma leitura antiga ainda contém o favorito · não deixa uma leitura antiga apagar a escrita anterior quando a intenção seguinte falha … |
| `site-supabase/supabase/tests/database/account_moments.test.sql` | 25 | list_my_moments existe · save_my_moment existe · delete_my_moment existe · validador do titulo existe … |
| `site-supabase/supabase/tests/database/customer_message_events.test.sql` | 24 | check de event_type aceita message · operador responde o ajuste · a resposta produziu exatamente um evento de mensagem · o titulo da mensagem e fixo, sem copiar o texto do cliente … |
| `site-supabase/supabase/tests/database/fila_de_avisos_cuidada.test.sql` | 24 | sem destino cadastrado nada sai e nada vira alerta · o aviso guardado continua guardado · com destino, o que esperava entra na fila sozinho · o aviso do pedido removido e encerrado … |
| `src/lib/commemorativeDates.test.ts` | 24 | commemorativeDates · calcula datas móveis brasileiras sem depender do fuso do navegador · mantem 29 de fevereiro em ano bissexto e nao desloca o dia seguinte · escapa virgula, ponto e virgula, barra invertida e quebra de linha no ICS … |
| `tests/validate-commercial-claims.node.mjs` | 24 | inventario valido passa sem erros · inventario sem afirmacoes reprova · afirmacao sem localizacao reprova · campo obrigatorio ausente reprova … |
| `tests/validate-env-example.node.mjs` | 24 | extrai só nomes em maiúsculas de process.env · acusa variável lida por api/ e ausente do exemplo · variável citada apenas em comentário conta como documentada · prefixo igual não cobre nome mais longo … |
| `site-supabase/supabase/tests/database/operator_notification_suppression_lookup.test.sql` | 23 | consulta de supressão do operador existe · anon não consulta a supressão pela porta do operador · site_api não usa a porta do operador (ele tem a RPC de backend) · authenticated chama a consulta (a checagem de operador fica dentro) … |
| `src/context/QuoteCartContext.test.ts` | 23 | seleção para orçamento · adiciona e mantém uma linha por produto e cor · respeita a quantidade mínima do item · limita quantidades acidentalmente excessivas … |
| `tests/validate-persuasion-limits.node.mjs` | 23 | os seis limites da etapa 009 estao declarados · interface sem nenhum dos seis padroes passa limpa · reprova ${limit[0]}: ${limit[1]} · reprova consentimento disfarcado em checkbox multilinha: ${body.replace(/\s+/g,  … |
| `tests/api/contracts/response-shapes.contract.test.ts` | 23 | shape golden das respostas dos POST públicos (E-032) · sucesso · quote-requests 201: protocolo, confirmações e alerta comercial · quote-requests 200 em repetição idempotente: sem alerta comercial … |
| `site-supabase/supabase/tests/database/customer_occasion_favorites.test.sql` | 22 | favoritos de datas existem no schema privado · RLS é forçada nos favoritos de datas · cliente não recebe uso do schema privado · cliente não lê a tabela diretamente … |
| `src/lib/visitorErrors.test.ts` | 22 | D29: SiteRpcError · guarda o código e usa como mensagem quando nenhuma é dada · aceita uma mensagem própria sem perder o código · D29: isUncertain … |
| `tests/smoke-deployment.node.mjs` | 22 | aprova um deployment saudável consultando cada rota uma única vez · reprova status inesperado sem repetir a rota · o 503 do health entra na mensagem com o código do problema · o 5xx de uma página HTML nao despeja o corpo no log … |
| `tests/api/kit-ai.test.ts` | 22 | kitAiRequestSchema · recusa frase curta e nome longo · aceita os dois modos dentro dos tetos · applyKitSuggestion (Z-177) … |
| `site-supabase/supabase/tests/database/approval_events.test.sql` | 21 | eventos de aprovacao vivem no schema privado · existe a RPC de escrita do evento · existe a RPC de leitura do evento · anon nao le nem escreve a tabela direto … |
| `site-supabase/supabase/tests/database/client_errors.test.sql` | 21 | tabela de erros do cliente existe · chave primaria e o id · guarda a ocorrencia para idempotencia · guarda a classe do erro … |
| `site-supabase/supabase/tests/database/customer_quote_assets.test.sql` | 21 | authenticated executa get_my_quote_request · anon não executa get_my_quote_request · fixture: anexo vinculado e não verificado existe · o detalhe traz a chave assets como lista … |
| `src/lib/http.test.ts` | 21 | transporte dos formulários · recusa endpoint malformado antes de chamar fetch · envia JSON com chave de idempotência apenas para a API do site · aceita rota server-side de mesma origem sem expor outro host … |
| `site-supabase/supabase/tests/database/approval_activity_by_email.test.sql` | 20 | consulta de aprovacao por e-mail do operador existe · anon nao consulta a aprovacao pela porta do operador · site_api nao usa a porta do operador · authenticated chama a consulta (a checagem de operador fica dentro) … |
| `site-supabase/supabase/tests/database/lead_captado.test.sql` | 20 | sem destino cadastrado o pedido entra normalmente · nada vai para a fila de saida · a tentativa fica registrada, nao some calada · o aviso que esperava vai para a fila … |
| `site-supabase/supabase/tests/database/lead_preflight_rate_limit.test.sql` | 20 | preflight distribuído existe · anon não executa preflight · authenticated não executa preflight · service_role executa preflight … |
| `site-supabase/supabase/tests/database/notification_queue_policy.test.sql` | 20 | política: 5 tentativas máximas · política: lote máximo de 25 · política: lease de 10 minutos · anon não lê a política … |
| `src/lib/quoteItems.test.ts` | 20 | revalidação de itens históricos · preserva referência removida como bloqueio visível · marca produto removido sem apagá-lo silenciosamente · mantém os marcadores ao normalizar armazenamento local … |
| `src/lib/sharedSelection.test.ts` | 20 | sharedSelection · aceita no link o mesmo id de produto que o briefing aceita · preserva prioridade alternativa no link e na seleção reconstruída · preserva cor sem variantId e bloqueia fallback ambíguo ou removido … |
| `tests/supabase-db-query.node.mjs` | 20 | extrai de objeto { · extrai de array top-level sem wrapper (formato observado no CI) · ignora banner de conexão (texto solto) antes do JSON · ignora banner de conexão antes de um array top-level … |
| `tests/api/image-metadata.test.ts` | 20 | D11: remoção de metadados de imagem nos bytes · JPEG · tira GPS, autor e câmera e preserva a Orientation em um APP1 mínimo · segunda passada sobre o arquivo já limpo responde  … |
| `tests/scripts/scheduled-watchers.test.ts` | 20 | vigias agendados (R9, D22) · cron-external-check: de hora em hora, só main, environment automacao-main, segredo só no passo · monthly-database-review: dia 1 às 12:23 UTC, só issues: write, github-script com o SHA do lembrete de segredos · stale-branches: vigia semanal só leitura, sem fetch manual e sem apagar nada … |
| `site-supabase/supabase/tests/database/status_state_machine.test.sql` | 19 | eventos têm coluna de ordem monotônica · sequence é única (identity) · sequence preserva a ordem de inserção independentemente de created_at · tabela de transições existe … |
| `src/components/ConversationForm.test.tsx` | 19 | formulário de conversa · congela os dados enquanto o envio está em andamento para não apagar edições tardias · registra contact_submitted no canal do formulário quando a API aceita · quando o envio falha, avisa que o rascunho continua salvo e oferece o WhatsApp (Z-106) … |
| `tests/database-drift-diff.node.mjs` | 19 | a allowlist versionada é válida e começa só relatório, sem itens · células respeitam pipe escapado e normalizam espaços · só public e site_private entram; cabeçalho e separador ficam de fora · banner de seção NÃO VERIFICADO marca o arquivo como incompleto … |
| `tests/api/ideas.test.ts` | 19 | POST /api/ideas · devolve três caminhos com SKU do catálogo e mínimo/prazo da ficha, nunca preço · recusa texto curto com 422 e campo explícito · recusa faixa de verba inventada pelo navegador … |
| `tests/api/maxDuration.test.ts` | 19 | Etapa 24: maxDuration em vercel.json cobre o pior caso real de cada rota · api/quote-requests.ts: catalogValidation + siteDatabase + confirmação (canais em paralelo) · api/contact-requests.ts: preflight + siteDatabase + alerta comercial (sem catalogValidation nem confirmação) · api/notification-events-resend.ts (Etapa 30): apenas uma chamada de RPC (callSiteRpc) … |
| `tests/api/retention.test.ts` | 19 | tarefa de retenção · recusa chamadas sem o segredo da tarefa agendada · grava heartbeat de falha com detalhe unauthorized quando a credencial diverge · lote cheio sinaliza resíduo e alerta o canal operacional … |
| `site-supabase/supabase/tests/database/kit_persistence_guards.test.sql` | 18 | guarda estrutural de kits existe no schema privado · rascunho valida kits no insert · rascunho valida kits no update · link compartilhado valida kits no insert … |
| `src/pages/MagazinePage.test.tsx` | 18 | MagazinePage (Z-189) · mostra capa, páginas de itens e fecho a partir da seleção compartilhada · oferece o canal de denúncia com o link da revista dentro do e-mail (Z-194/T07) · abre no modelo pedido pela consulta e deixa trocar de modelo … |
| `tests/validate-migration-names.node.mjs` | 18 | aceita nomes de 14 dígitos em ordem estritamente crescente · rejeita o formato antigo com underscore no timestamp (regressão do incidente de 15/09) · rejeita data de calendário inválida · rejeita versão duplicada dentro do mesmo diretório … |
| `tests/validate-visual-approvals.node.mjs` | 18 | sha256 do validador devolve hex de 64 caracteres igual ao node:crypto · registro coerente passa sem erros · imagem aprovada trocada no disco é reprovada pelo hash · PNG novo fora do registro é reprovado … |
| `tests/api/contracts/validation-matrix.contract.test.ts` | 18 | matriz de validação da v2 do fluxo de lead · cobre todos os casos congelados da v1 · a mensagem principal da v2 é a mesma da v1 para o primeiro erro · %s → 422 com o código do campo (E-015 a E-017) … |
| `tests/scripts/operational-docs.test.ts` | 18 | instruções de agente batem com os workflows e o vercel.json · descreve a cadência real do contexto.yml (push em main + cron horário), não  · não diz que falta SITE_SUPABASE_DB_URL, do qual o release depende · lista em vercel-deploy.md todos os crons do vercel.json … |
| `tests/scripts/verify-vercel-artifact.test.ts` | 18 | verificador do artefato Vercel · exige o app shell somente das funções de página declaradas em vercel.json · remove o index.html estático quando vercel.json manda a raiz para uma função · mantém o index.html estático quando a raiz não tem rewrite para função … |
| `site-supabase/supabase/tests/database/quote_protocol.test.sql` | 17 | dígito verificador de 26000001 é determinístico e conhecido (conferido manualmente) · mod11_check_digit é determinística: mesma entrada, mesma saída · entradas diferentes tendem a produzir dígitos diferentes (não uma prova geral, só o par de teste) · soma zero cai no ramo remainder<2 e retorna 0 … |
| `site-supabase/supabase/tests/database/selection_asset_integrity.test.sql` | 17 | leitura limitada recebe hash do solicitante · revogação limitada recebe hash do solicitante · site_api usa leitura limitada · anônimo não chama leitura limitada diretamente … |
| `site-supabase/supabase/tests/database/shared_selection_logo_consent.test.sql` | 17 | link guarda quando o uso do logo foi consentido · criacao aceita o consentimento do logo · leitura do logo tem RPC propria · site_api consulta o logo autorizado … |
| `site-supabase/supabase/tests/database/site_api_privileges.test.sql` | 17 | anon continua sem create_site_quote_request · authenticated continua sem create_site_quote_request · site_api não tem acesso a customer_profiles (fora do escopo das 13 RPCs) · site_api não insere proposal_documents (isso é fluxo administrativo) … |
| `site-supabase/supabase/tests/database/storage_retention_finalize.test.sql` | 17 | finalize_site_storage_retention e SECURITY DEFINER · search_path fixo e vazio (sem resolucao por nome de schema) · anon nao executa · authenticated nao executa … |
| `src/components/QuoteDrawer.test.tsx` | 17 | QuoteDrawer · registra a remoção de um item com a contagem restante · registra a limpeza da seleção somente depois da confirmação · usa o mesmo rótulo de decisão do orçamento e grava a escolha (UX54) … |
| `src/components/account/MyKits.test.tsx` | 17 | Z-248 · foto dos itens no kit guardado · pede ao catalogo as fotos dos itens que a lista exibe · mostra a foto de cada item no cartao · catalogo fora do ar deixa o cartao sem foto, nunca sem kit … |
| `tests/api/briefing-assets.test.ts` | 17 | inspeção server-side de anexos privados · estouro do limite devolve 429, não  · sessão que expira entre o upload e a verificação devolve 401, não  · confirma um PNG somente depois de ler a assinatura no Storage privado … |
| `tests/api/vercelContract.test.ts` | 17 | contrato de crons da Vercel (FE 089) · declara pelo menos um cron e nunca duplica o mesmo caminho · %s existe no repositorio e mantem a cadencia esperada · %s mantem a cadencia curta no workflow %s … |
| `tests/ui/seo-route-parity.test.tsx` | 17 | E-128: título e descrição das rotas fixas iguais no shell e na hidratação · $path · E-130: datas comemorativas com o mesmo título e descrição nos dois lados · compara título e descrição por identificador, para todas as datas publicadas … |
| `tests/ui/seo-shell-infra.test.tsx` | 17 | E-135: barra final redireciona em vez de cair no 404 · vercel.json declara trailingSlash: false · E-137: robots bloqueia o caminho das funções · exige Disallow: /api/ e mantém as rotas públicas liberadas … |
| `tests/ui/vocabulario-navegacao.test.ts` | 17 | vocabulário único de navegação (N-058, N-059) · cada seção tem rótulo e descrição, sem repetir caminho · o layout não tem rótulo solto para os destinos da fonte única · resolve o rótulo de um caminho filho para a trilha … |
| `site-supabase/supabase/tests/database/contact_commercial_alert.test.sql` | 16 | novo contato alimenta a fila do alerta comercial na mesma transação · contato enfileira exatamente uma entrega · a entrega é o alerta comercial pendente do contato · o envelope identifica o tipo do lead (a API não renderiza texto de orçamento) … |
| `src/components/media/ShortVideo.test.tsx` | 16 | ShortVideo (Z-067) · não renderiza nada quando o conteúdo não tem vídeo · carrega sob demanda, sem som e com a legenda em texto · toca ao entrar 60% na tela e registra o play uma única vez … |
| `src/lib/campaignPresets.test.ts` | 16 | ache pelo briefing · gera URL compartilhável somente com escolhas válidas · expõe escolhas como contexto removível sem duplicar critérios ocultos · traduz apenas sinais confiáveis para o contrato público … |
| `src/lib/quoteBriefing.test.ts` | 16 | contexto opcional do briefing · preserva apenas escolhas reconhecidas e texto limitado · descarta briefing vazio ou valores manipulados · gera um resumo humano para e-mail e área do cliente … |
| `src/lib/whatsappContact.test.ts` | 16 | contato via WhatsApp (F-47) · monta link wa.me com mensagem codificada · usa o numero padrao quando nao ha mensagem personalizada · codifica espacos e caracteres especiais … |
| `tests/validate-encoding.node.mjs` | 16 | acusa cedilha gravada como dois caracteres e diz qual era o certo · acusa as aspas curvas quebradas, abertura e fecho · acusa o ponto medial e o sinal de vezes do resumo do kit · acusa as reticências e o travessão … |
| `tests/api/aiProvider.test.ts` | 16 | readAiConfig · exige URL, chave e os tres agentes · no preview usa a chave propria e nunca a de producao (Z-275) · remove a barra final da URL para nao duplicar o caminho … |
| `site-supabase/supabase/tests/database/customer_kit_history.test.sql` | 15 | detalhe devolve os 3 itens da selecao · detalhe entrega o identificador do kit no primeiro componente · detalhe entrega o nome do kit · detalhe entrega quantos kits foram pedidos … |
| `src/lib/trends.test.ts` | 15 | parseTrendDate · aceita AAAA-MM-DD e recusa o dia que nao existe · parseTrendCards · ignora JSON invalido e cartao sem campo obrigatorio … |
| `src/pages/BackofficePage.test.tsx` | 15 | formulário de publicação de proposta no back-office · não reaproveita caminho e validade da versão publicada quando o pedido volta para curadoria · mantém o rascunho da proposta quando outra ação recarrega o mesmo pedido (E-073) · desfecho comercial: ganho ou perdido … |
| `src/pages/SharedSelectionPage.test.tsx` | 15 | SharedSelectionPage telemetria · registra a abertura do link compartilhado com a contagem de itens · nao registra a abertura quando a consulta falha · imagem de produto que nao carrega e trocada pela imagem de reserva (E-082) … |
| `tests/api/architecture-boundaries.test.ts` | 15 | E-162: tipos HTTP fora do tratador de lead · o cron de notificações não importa o tratador de lead, então não há ciclo entre os dois · nenhum handler importa ApiRequest/ApiResponse do tratador de lead · E-163/E-164: uma única chamada de RPC ao banco isolado … |
| `tests/api/sitemap.test.ts` | 15 | sitemap público · nunca ultrapassa 50 mil URLs incluindo páginas estáticas · página atrás de flag só entra com a flag ligada (%j) · mantém o ano das datas no fuso editorial durante a virada UTC … |
| `shared/businessHours.test.ts` | 14 | feriados nacionais · inclui as datas fixas e os móveis de 2027 · calcula a Páscoa de anos conhecidos · horas úteis … |
| `site-supabase/supabase/tests/database/adjustment_commercial_alert.test.sql` | 14 | novo ajuste alimenta a fila do alerta comercial na mesma transacao · a fila de entregas aceita request_kind = adjustment · o ajuste enfileira exatamente uma entrega · o ajuste usa o canal de e-mail do time comercial … |
| `site-supabase/supabase/tests/database/customer_erasure_cascade.test.sql` | 14 | anonimizar o perfil dispara a exclusão das seleções salvas · anonimizar o perfil dispara a exclusão dos anexos de briefing · anonimizar o perfil dispara a exclusão dos favoritos de data · os três são AFTER UPDATE OF verified_email, por linha … |
| `src/components/feed/FeedItemActions.test.tsx` | 14 | barra lateral do item (Z-054) · mostra guardar, compartilhar, abrir e ficha quando o item é produto · guardar usa o reducer do carrinho e registra feed_item_save · no limite de itens mostra o aviso e leva ao briefing sem guardar … |
| `src/lib/productApplications.test.ts` | 14 | product applications · omite razão de material quando a ficha não declara material · declara apenas os materiais presentes no cadastro, normalizados · descreve material durável sem prometer desempenho da campanha … |
| `tests/soak-test-notification-queue.node.mjs` | 14 | percentile usa o método nearest-rank e devolve null para lista vazia · parseSoakConfig aplica os padrões e recusa valores fora do contrato · isTerminalDelivery reconhece sent, exhausted e failed com tentativas esgotadas · maxBackoffBeforeAttemptMs soma a escada de next_retry_at com o jitter máximo … |
| `tests/api/contracts/webhook-version.contract.test.ts` | 14 | contrato de versão dos webhooks de entrada (E-042) · cobre os dois webhooks de entrada em todas as tabelas · %s · v1 retroativa: %s responde o mesmo sucesso · %s · versão  … |
| `tests/scripts/areas-seguras-e-camadas.test.ts` | 14 | área segura nos elementos fixos (N-184) · o aviso de desfazer respeita os insets lateral e inferior · a bandeja de comparação reserva os insets no próprio preenchimento · o botão flutuante e o voltar ao topo respeitam o lado do recorte … |
| `tests/ui/aviso-de-rascunho.test.ts` | 14 | N-139 · aviso de rascunho recuperado com data e saída · anuncia o rascunho recuperado com papel amigável e nome próprio · mostra a data no formato brasileiro e a retenção · dá uma saída explícita sem apagar o formulário … |
| `e2e/feed-shell.mobile.spec.ts` | 13 | feed de tela cheia · mostra um item por tela, anuncia a posição e avança pelas setas · a barra inferior tem as cinco saídas e o contador da seleção · o feed não rola na horizontal no celular … |
| `shared/campaignToken.test.ts` | 13 | token da campanha compartilhada (Z-093) · assina e verifica o mesmo conteudo · recusa token adulterado, com outro segredo e com formato invalido · vence depois de 30 dias e ignora emissao no futuro … |
| `src/lib/customerAccount.rpc.test.ts` | 13 | RPCs da Área do Cliente · aceita somente o contrato de leitura esperado para o histórico · não mascara JSON malformado como um histórico vazio · rejeita detalhe e confirmação de ajuste com identificadores ou datas inválidas … |
| `src/lib/search.test.ts` | 13 | busca assistida · normaliza acentos, caixa e espaços sem transportar operadores · expande sinônimos como alternativas da mesma dimensão · descarta linguagem de preço e contexto quando há um objeto pesquisável … |
| `src/pages/ApprovalPage.test.tsx` | 13 | ApprovalPage (Z-206) · mostra o resumo de 30 s que veio na capa assinada · com itens, o card social mostra a caixa do kit (Z-176) · o card da capa assinada desenha o nome da campanha quando ainda não há item (Z-212) … |
| `src/pages/CustomerQuotePage.dados.test.tsx` | 13 | Seus dados neste pedido (Área do Cliente) · mostra a seção com o pedido em aberto (%s) · esconde a seção quando o pedido está encerrado · telefone inválido mostra a frase do contrato e a página não recarrega … |
| `src/pages/QuizPage.test.tsx` | 13 | quiz de campanha (Z-089/Z-090) · mostra uma pergunta por tela com progresso e aceita pular para o catálogo · uma resposta avanca, guarda no navegador e o botao volta preserva a escolha · abre na pergunta 2 quando o público já veio do feed … |
| `tests/check-performance-budget.node.mjs` | 13 | aprova um dist coerente e imprime o resumo em uma linha de stdout · é determinístico e funciona em caminho com espaço e acento · mede a entrada declarada no manifest mesmo quando ela não se chama index-* · não confunde um chunk lazy chamado index-* com a entrada … |
| `tests/closure-ledger.node.mjs` | 13 | ledger atual contém todos os IDs, commits e fontes locais · não aceita trocar uma referência por um ID inexistente mantendo o total · fontes inexistentes e caminhos fora do site não passam como evidência · fonte atual que não existia no commit auditado não passa como evidência histórica … |
| `tests/metrics-weekly.node.mjs` | 13 | a semana ISO comeca na segunda e fecha no domingo 23:59:59.999 · a virada de ano respeita a semana ISO, nao o mes · --week aponta para a segunda-feira daquela semana · --since/--until precisam andar juntos e na ordem certa … |
| `tests/session-start-hook.node.mjs` | 13 | hook: fora da sessão remota sai com 0 sem saída e sem criar nada · hook: grafo já carimbado no commit atual responde async e não instala nem gera · hook: grafo de outro commit dispara o build e carimba o commit novo · hook: carimbo sem o mapa de banco não conta como grafo pronto … |
| `tests/validate-error-catalog.node.mjs` | 13 | extrai mensagens literais (message = \ · extrai o prefixo de mensagens via format() (message = format(\ · extrai a forma curta raise exception \ · raise exception com texto livre ou format string não vira token … |
| `tests/api/customer-proposals.test.ts` | 13 | download autenticado de propostas · assina por 60 segundos somente o documento autorizado pelo RPC · usa o JWT limitado no RPC e a credencial de Storage somente para a assinatura · E-060: a chamada com o JWT do titular manda a chave publicavel como apikey, nao a credencial de servico … |
| `tests/api/webhookSignature.test.ts` | 13 | verifySvixSignature (Etapa 30, Resend) · aceita uma assinatura válida · aceita quando o header traz múltiplas assinaturas e uma delas bate (rotação de segredo) · rejeita corpo adulterado … |
| `tests/api/contracts/payload-size.contract.test.ts` | 13 | declaredContentLength · lê um inteiro decimal · devolve null para ausente, vazio e formatos não confiáveis · devolve null acima do inteiro seguro em vez de um número impreciso … |
| `shared/searchIntent.test.ts` | 12 | applySearchIntent · soma termos do léxico que o dicionário não achou · recusa termo fora do léxico e conta a recusa · nunca aceita número nem palavra de preço … |
| `site-supabase/supabase/tests/database/admin_write_audit.test.sql` | 12 | anon não lê a trilha de auditoria · authenticated não lê a trilha de auditoria · site_api não lê a própria trilha de auditoria (não precisa para operar) · service_role lê a trilha de auditoria … |
| `site-supabase/supabase/tests/database/apagamento_automatico_pausado.test.sql` | 12 | a limpeza por prazo nasce desligada · nenhum pedido entra na lista de apagar · mesmo com o id na mao, a rotina nao apaga · selecao arquivada fica … |
| `site-supabase/supabase/tests/database/briefing_assets_sanitized.test.sql` | 12 | confirmação do anexo saneado existe com a assinatura do contrato · API limitada confirma o anexo saneado · service_role confirma o anexo saneado · cliente não confirma o próprio anexo: a limpeza é server-side … |
| `site-supabase/supabase/tests/database/primeira_resposta_4h_uteis.test.sql` | 12 | pedido novo espera a primeira resposta · triado tambem: ninguem respondeu ao cliente ainda · assumido, com proposta e spam ficam de fora · a hora de chegada vai junto, para o site contar as horas uteis … |
| `src/components/BackofficeSuppressionLookup.test.tsx` | 12 | consulta de supressão de e-mail no back-office · mostra o estado vazio antes da primeira consulta · recusa e-mail inválido sem chamar o banco · consulta o e-mail aparado e em minúsculas e mostra o endereço suprimido com motivo, canal e data … |
| `src/components/feed/FeedShell.test.tsx` | 12 | FeedShell (Z-051) · anuncia o carrossel vertical e a posição do item · avança e volta um item pelas setas e por PageDown/PageUp · devolve a posição salva na sessão ao voltar para o feed … |
| `src/lib/brandKit.test.ts` | 12 | logoRejection · recusa formato fora de PNG, JPG e SVG · recusa arquivo acima do limite de 2 MB · exige o consentimento antes de qualquer leitura … |
| `src/lib/magazineFromSelection.test.ts` | 12 | magazineFromQuoteItems — capa e aprovação (Z-190) · usa o nome da campanha como destinatário quando ninguém informa a empresa · deixa a capa anônima quando não há empresa nem campanha · leva empresa, prazo e contato para a página de aprovação … |
| `src/lib/overlayDismiss.test.ts` | 12 | fechamento pelo fundo (N-042) · fecha só quando pressionar e soltar acontecem no próprio fundo · não fecha quando o gesto começa dentro do painel e termina no fundo (seleção de texto) · não fecha quando aperta no fundo e solta dentro do painel … |
| `src/lib/quoteDraft.test.ts` | 12 | rascunho do briefing · mantém o briefing no navegador para a pessoa voltar ao catálogo · confirma que o rascunho foi persistido e que o navegador aceitou o storage · remove o rascunho vencido em vez de reapresentar dados pessoais antigos … |
| `src/pages/CustomerAccountPage.test.tsx` | 12 | Área do Cliente · reivindica o histórico uma vez por identidade e só refaz a listagem ao filtrar (E-076) · falha no resumo dos dados mostra erro com nova tentativa, sem  · falha ao recarregar o resumo depois de salvar o perfil avisa e oferece nova tentativa (E-075) … |
| `tests/planos-indice.node.mjs` | 12 | o índice está regerado para o HEAD atual (nada de inventário apodrecido) · os cabeçalhos dos dois planos não afirmam que nada foi executado · o índice declara que  · o plano Z entra no índice com as 300 etapas lidas da pasta docs/plano-z/ (Z-006) … |
| `tests/api/commercial-alerts-cron.test.ts` | 12 | cron do alerta comercial (PF-01) · recusa chamada sem o segredo do agendador · grava heartbeat de falha com detalhe unauthorized quando a credencial diverge · entrega o lote da rodada em paralelo, não um alerta por rodada … |
| `tests/api/ideas.adversarial.test.ts` | 12 | guard de números · recusa preço em real, prazo e mínimo fora da ficha · recusa promessa de resultado e prova social inventada · resposta do modelo sob ataque … |
| `tests/api/contracts/zod-fields.contract.test.ts` | 12 | zodFieldPath · escreve índice de lista em colchete, como o fluxo de lead · fieldsFromZodError: código por campo (E-004) · chave que não veio é  … |
| `e2e/product-share.spec.ts` | 11 | compartilhar abre a folha do pack e fecha no Escape · link sai com a cor escolhida e é copiado para a área de transferência · aparelho sem compartilhamento nativo · imagem do feed sai em 1080x1350 com a página e sem preço … |
| `site-supabase/supabase/tests/database/adjustment_limits.test.sql` | 11 | limite de pendências serializa transações concorrentes no mesmo orçamento · primeiro pedido é criado · replay idempotente devolve o mesmo pedido · replay não duplica a linha … |
| `site-supabase/supabase/tests/database/query_plans.test.sql` | 11 | consulta de reivindicação da fila não usa Seq Scan em notification_deliveries com distribuição de regime permanente (Etapa 17) · recuperação de leases expiradas usa acesso indexado · reconciliação de webhook pelo identificador do provedor usa acesso indexado · histórico do cliente usa acesso indexado por titular e data … |
| `src/components/CatalogFeedback.test.tsx` | 11 | nova tentativa com estado próprio (N-093) · mostra que está tentando e não aceita novo clique · sem nova tentativa (produto inexistente) não mostra o botão · estado vazio com remoção filtro a filtro (N-169) … |
| `src/components/account/MyMagazines.test.tsx` | 11 | MyMagazines · sem login convida a entrar e nao consulta a conta · lista vazia explica o estado e mostra a marca aplicada · mostra modelo, aberturas e o link publico de cada revista … |
| `src/components/feed/useFeedSource.test.tsx` | 11 | useFeedSource (Z-052/Z-058) · abre com a pergunta de campanha antes dos produtos · a pergunta só leva ao quiz quando a rota existe · Z-066: produto curado abre o feed mesmo fora dos destaques … |
| `src/components/quiz/ShareResult.test.tsx` | 11 | Z-094: compartilhar o resultado do quiz · pede o token ao servidor com nome, rotulos e ate tres SKUs · copia o link do resultado com a origem do quiz e conta quiz_share · com Web Share o menu do sistema e usado e o evento sai como native … |
| `src/lib/approval.test.ts` | 11 | Z-206 approval · lê a capa assinada sem consultar o servidor · resume peças, tipos e kits sem contar duas vezes o mesmo produto · monta o link de aprovação com e sem capa … |
| `src/lib/budgetFit.test.ts` | 11 | budgetFit (Z-155) · sem faixa ou com verba a definir nao inventa numero · usa o teto da faixa como preco por pessoa · acima de R$ 200 nao fecha teto: assume 200 sem prometer mais … |
| `src/lib/contactBackofficeContract.test.ts` | 11 | contrato do back-office de contatos · le a pagina da fila no formato da RPC list_site_contact_requests · normaliza campos opcionais ausentes para null · nao inventa canal nem status fora do banco … |
| `src/lib/image/palette.test.ts` | 11 | extractPalette · retorna vazio quando só há pixels brancos · retorna vazio quando só há pixels transparentes · extrai cor e marca contraste AA corretamente … |
| `tests/ci-health-metrics.node.mjs` | 11 | não contabiliza cancelamento, timeout ou execução pendente como sucesso · separa conclusões neutras e ignoradas do denominador terminal · amostra sem conclusão terminal permanece inconclusiva · taxas arredondadas continuam somando exatamente 100 … |
| `tests/encode-and-upload.node.mjs` | 11 | E02: recusa video deitado e aceita o vertical marcado com rotacao pelo celular · G08: legenda de 1 linha e ate 40 caracteres · conversao: H.264 720x1280, faststart, loudnorm, sem metadados e legenda por arquivo · assinatura SigV4 confere com o vetor publicado pela AWS para o S3 … |
| `tests/site-operator.node.mjs` | 11 | validateEmail aceita e-mail bem formado e recusa o resto · validateDisplayName aceita 2 a 120 caracteres sem caractere de controle · buildAddSql e buildDeactivateSql dollar-quotam nome e e-mail com aspas, sem quebrar o literal · cada chamada sorteia uma tag de dollar-quoting diferente … |
| `tests/validate-voice.node.mjs` | 11 | G01 reprova termo de contrato e aprova o rotulo do guia · G02 reprova  · G05 reprova giria, palavra de efeito e exclamacao dupla · G06 reprova tratamento por senhor e mantem  … |
| `tests/api/health.test.ts` | 11 | PF-75: /api/health confere a configuração do banco sem expor segredo · responde 200 quando o deployment aponta para o projeto isolado do site · responde 503 backend_not_configured quando falta variável obrigatória · rejeita o banco canônico com unsafe_database_target … |
| `tests/api/operationalAlerts.test.ts` | 11 | alertas operacionais · não abre conexão sem endpoint HTTPS explicitamente configurado · envia somente o envelope técnico ao endpoint HTTPS configurado · webhook que descarta a chave repetida conta como avisado … |
| `tests/api/pedidos-parados.test.ts` | 11 | lembrete de pedido sem andamento (E262) · manda um e-mail só, para o comercial, e registra os lembrados · primeira resposta em 4 horas úteis · o e-mail diz quando o prazo venceu, no horario de Sao Paulo … |
| `tests/api/searchIntent.test.ts` | 11 | planFromRequest · sobra só palavra que nem dicionário nem léxico explicam · texto curto demais não é plano · POST /api/search-intent … |
| `tests/api/site-origin.test.ts` | 11 | allowedSiteOrigins · sem configuracao devolve conjunto vazio (falha fechada) · producao aceita exatamente a origem configurada · rejeita origin com caminho, com barra final ou com porta implicita … |
| `tests/ui/pagina-atual-e-aviso.test.ts` | 11 | N-131 · página atual nas três superfícies · a ficha de produto e as rotas filhas contam como a seção dona · o orçamento e a área do cliente contam com suas rotas filhas · o rodapé usa a mesma regra do menu … |
| `e2e/rotas-novas-a11y.spec.ts` | 10 | acessibilidade das rotas novas (Z-295) · tendencias nao tem violacao seria · a tela de link expirado da aprovacao nao tem violacao seria · a tela de QR expirado do presente nao tem violacao seria … |
| `shared/presentToken.test.ts` | 10 | Z-290: envelope do presente · ida e volta devolve campanha, mensagem e pecas · nao carrega nada alem do que a pagina mostra · token adulterado nao abre … |
| `site-supabase/supabase/tests/database/demand_by_sector.test.sql` | 10 | a view existe · so quatro colunas: setor, categoria, contagem e janela · nunca o nome da empresa · nunca e-mail … |
| `site-supabase/supabase/tests/database/link_sabe_se_quem_montou.test.sql` | 10 | titular logado e confirmado e reconhecido pela conta · sem sessao a conferencia responde falso · link criado com a conta fica marcado no banco · a leitura do link devolve que ele veio da conta … |
| `site-supabase/supabase/tests/database/notification_dispatch_uncertainty.test.sql` | 10 | anon não marca intenção de disparo · worker limitado pode marcar a intenção antes de chamar a Meta · orçamento com opt-in WhatsApp é criado · worker reivindica o WhatsApp … |
| `src/components/ProductDescription.test.tsx` | 10 | descrição compacta e segura do produto · preserva texto curto sem exigir expansão · usa o resumo editorial no estado compacto e revela a descrição integral · limita um resumo longo antes de revelar a descrição integral … |
| `src/components/approval/ApprovalPriceSum.test.tsx` | 10 | sumPriceBands · usa a maior faixa cabivel e multiplica pela quantidade · deixa de fora o item sem faixa publicada para o volume · ApprovalPriceSum … |
| `src/components/gesture/useSwipeCard.test.ts` | 10 | gesto da carta (Z-111) · direita salva, esquerda descarta e cima abre · soltar antes do limiar não decide nada · trava de eixo: abaixo de 10 px nada arrasta e o vertical para baixo não decide … |
| `src/lib/campaignShareCard.test.ts` | 10 | cartao do resultado do quiz (Z-094) · story sai em 1080x1920 e feed em 1080x1350 · escreve o nome, as pilulas preenchidas e as tres mecanicas · pilula vazia nao vira retangulo solto … |
| `src/lib/catalog.requests.test.ts` | 10 | E-115: contagem exata só na listagem paginada · pede a contagem na listagem e usa o total do Content-Range · não pede contagem na ficha, na busca por IDs nem na prévia de foto · E-110: prévia de foto pede colunas mínimas … |
| `src/lib/handoffLink.test.ts` | 10 | handoffLink · leva o link de retorno e um item por linha · resume o excedente em vez de colar a lista inteira · codifica a mensagem no wa.me sem numero … |
| `src/lib/kitDraft.test.ts` | 10 | rascunho da composição do kit (N-142) · guarda a composição e devolve com idade · composição vazia não vira rascunho · expira em 24 horas … |
| `src/lib/quoteReceipt.test.ts` | 10 | recibo do envio do briefing (N-014) · grava e lê o recibo da sessão · valida os ids do anexo, que viram argumento de RPC na nova tentativa (NV-099) · descarta id que não é texto, vazio ou longo demais, e limita a dez … |
| `src/lib/quoteRequest.test.ts` | 10 | solicitação de orçamento · separa o consentimento do contato e registra versão e instante · gera um e-mail com produtos, quantidade, cor e contato · E-190: o prazo sai por extenso em português no e-mail, não em AAAA-MM-DD … |
| `src/lib/shareLanding.test.ts` | 10 | shareLanding (Z-072) · le so as origens conhecidas · aceita as origens de video vertical · acrescenta a origem no link sem quebrar a query existente … |
| `src/lib/pg4/pricing/priceBands.test.ts` | 10 | priceBands (Z-154) · volume sem valor fica de fora · uma linha da view vira uma faixa por volume, com moeda padrao e data sem hora · ordena por quantidade e descarta faixa repetida … |
| `src/pages/PrivacyPage.test.tsx` | 10 | PrivacyPage · ao encerrar a conta diz que bloqueou, com protocolo, e a quem recorrer · diz que guarda por tempo indeterminado, como pedir exclusão ou bloqueio, e não promete apagar por prazo · conta que as respostas do link de aprovação ficam guardadas com a seleção … |
| `tests/check-content-orphans.node.mjs` | 10 | coleta SKU da ficha editorial e da curadoria, dizendo onde cada um aparece · sem chave do catalogo a conferencia e pulada com aviso, nunca dada por aprovada · SKU ausente da view vira orfao; SKU presente nao · alias mais novo e consultado no lugar do SKU antigo … |
| `tests/e490-contador.node.mjs` | 10 | E490: o documento da main tem as 300 etapas com veredito e passa no contador · E490: aceita os extremos Z-001 e Z-300 e nao inventa etapa em falta · E490: ID repetido reprova · E490: evidencia vazia reprova … |
| `tests/generate-site-api-jwt.node.mjs` | 10 | falha com mensagem clara quando SITE_SUPABASE_JWT_SECRET não está definido · gera um JWT HS256 válido com role:site_api, verificável com o mesmo segredo (nunca um segredo real: fixture de teste) · permite TTL explícito apenas dentro do teto operacional de 90 dias · segredos diferentes produzem assinaturas diferentes para o mesmo payload (não é uma constante disfarçada) … |
| `tests/api/eventos-despachante.test.ts` | 10 | despachante de avisos do site (kit promo-tarefas 0.23.0) · assina exatamente como o kit · entrega o envelope inteiro e registra a entrega · recusa do destino vira motivo legível e volta para a fila … |
| `tests/scripts/reduced-motion-feedback.test.ts` | 10 | feedback preservado com movimento reduzido (N-079) · o indicador de rota troca o pulo por pulso de opacidade · a barra de progresso da rota também ganha animação só de opacidade · estado pressionado da camada de ação (N-080) … |
| `tests/ui/estilos-legibilidade.test.ts` | 10 | legibilidade do texto de apoio (E-154) · nenhuma regra declara fonte abaixo de 0,625rem · mede o piso de verdade (fonte encontrada, nao arquivo vazio) · alvo de toque (E-153) … |
| `tests/ui/reenvio-acesso.test.tsx` | 10 | E-156: bloco de reenvio do acesso por e-mail · mostra o bloco, o destino e a contagem depois do primeiro envio · leva o foco para o campo de código · libera o reenvio quando a contagem termina e pede outro e-mail … |
| `api/cnpj.test.ts` | 9 | api/cnpj (Z-251) · valida dígitos verificadores e rejeita número repetido · aplica a máscara progressiva · recusa CNPJ inválido sem chamar a fonte externa … |
| `site-supabase/supabase/tests/database/email_normalization.test.sql` | 9 | normalize_email tira espaços e baixa a caixa · valor já normalizado permanece idêntico (idempotente) · quote_requests rejeita e-mail com maiúsculas não normalizado · quote_requests rejeita e-mail com espaço não normalizado … |
| `site-supabase/supabase/tests/database/funil_do_site.test.sql` | 9 | o funil existe como funcao do banco · o retrato tem as etapas e a contagem por status · sao cinco etapas, na ordem do que o cliente vive · a primeira etapa e o pedido recebido … |
| `site-supabase/supabase/tests/database/privacy_notice_versions.test.sql` | 9 | versão vigente está sem prazo de expiração · versão anterior (2026-12-27) tem data-limite de 30 dias após o merge · versão de 2026-12-12 mantém a data-limite original · versão de 2026-12-09 mantém a data-limite original … |
| `site-supabase/supabase/tests/database/retorno_ao_cliente_ao_fechar.test.sql` | 9 | fechar o pedido publica um resumo do atendimento para o cliente · sem resposta anterior, o resumo traz o texto padrao · o fechamento continua sendo publicado na linha do tempo do cliente · o resumo leva a ultima resposta que o cliente recebeu … |
| `src/components/BackofficeApprovalActivity.test.tsx` | 9 | respostas do link de aprovacao no back-office (Z-218) · aceita o link inteiro, o codigo solto, e recusa o resto · mostra quem respondeu, quando e o que respondeu · Z-210: a linha do pedido de ajuste leva o recado de quem pediu … |
| `src/components/BriefingAssetUploader.test.tsx` | 9 | privacidade de anexos durante troca de sessão · ignora upload da sessão anterior após %s · registra briefing_asset_uploaded com faixa de tamanho, nunca o byte exato · não registra briefing_asset_uploaded quando o envio é barrado pela sessão … |
| `src/components/MobileHomeGate.test.tsx` | 9 | porta da home mobile (Z-055) · flag desligada mantém a home mesmo no celular · flag ligada no celular abre o feed como raiz indexável · flag ligada em tela larga continua na home … |
| `src/components/RelationshipMoments.test.tsx` | 9 | RelationshipMoments (Z-225) · mostra o estado vazio com convite para cadastrar o primeiro momento · grava no navegador quem não está logado · oferece levar os momentos para o WhatsApp depois do primeiro … |
| `src/components/RouteAnnouncer.test.tsx` | 9 | Seo avisa quando aplicou o título (N-055) · dispara o evento com o título completo que gravou · RouteAnnouncer (N-055) · é uma região de status invisível, não um texto na tela … |
| `src/components/magazine/MagazineSheet.test.tsx` | 9 | MagazineSheet — capa e aprovação (Z-190) · anuncia o destinatário na capa quando a edição informa · não mostra o aviso de exclusividade quando não há destinatário · resume o que a pessoa aprova: itens, peças, prazo e contato … |
| `src/components/product/SeeWithMyBrand.reveal.test.tsx` | 9 | SeeWithMyBrand — revelação em pontos · a prévia recém-criada toca a revelação por cima da imagem e some ao terminar · quando não dá para animar (movimento reduzido, CORS), a imagem aparece direto · ajustar a posição interrompe a revelação e não toca outra … |
| `src/lib/approvalUsage.test.ts` | 9 | approvalUsageLine (Z-210) · mostra o motivo e o índice com a fonte · sem conteúdo não inventa elogio · mantém só o motivo quando o conteúdo não declara índice … |
| `src/lib/catalogLibrary.test.ts` | 9 | biblioteca de catálogos · combina tema e busca sem depender de acentos · não inventa resultados quando os termos não aparecem juntos · usa o nome atual em links novos e mantém links antigos da coleção … |
| `src/lib/duel.test.ts` | 9 | duelo de brindes · prefere quem aceita o volume da campanha · desempata por personalização e técnica publicadas · admite empate … |
| `src/lib/feedClassic.test.ts` | 9 | versao classica no celular (Z-080) · a janela da escolha e de 7 dias · ?classico=1 liga e ?classico=0 desliga; sem o parametro nada decide · grava a escolha e le de volta dentro dos 7 dias … |
| `src/lib/leadNotes.test.ts` | 9 | leadNotes (Z-224) · monta a nota compacta na ordem de utilidade para o vendedor · sem contexto devolve so o texto livre, sem cabecalho inventado · mapeia o canal de resposta e ignora briefing invalido … |
| `src/lib/magazinePages.test.ts` | 9 | paginateMagazine (Z-187/Z-189, G07) · capricha a revista com um único item · dois itens cabem numa folha do modelo editorial · sete itens viram duas folhas com cinco e dois … |
| `src/lib/novelties.test.ts` | 9 | recentNovelties (Z-287) · a janela e a da semana, nao a dos 30 dias da badge · pega o limite exato da janela e recusa o instante seguinte · ordena da mais nova para a mais antiga e para em seis … |
| `src/lib/searchIntent.test.ts` | 9 | buildIntentSuggestions (Z-063) · traduz o pedido falado no recorte de campanha · encontra o publico pelo nome · mantem codigo de produto como codigo e ignora texto curto … |
| `src/pages/IdeaAiPage.test.tsx` | 9 | Me dá uma ideia — medição · idea_request leva as faixas de verba e quantidade junto da origem (Z-274) · Me dá uma ideia — prazo · tem uma única resposta para  … |
| `src/pages/SetPasswordPage.test.tsx` | 9 | link vencido devolve a pessoa ao acesso com o motivo (N-012) · nova senha com erro por campo (N-148) · mostra a regra de tamanho só depois que a pessoa sai do campo · separa senhas diferentes da regra de tamanho … |
| `src/pages/SwipePage.test.tsx` | 9 | modo escolha · sem campanha não fala em filtro de campanha · com campanha de poucos resultados avisa que o baralho foi completado · guardar e descartar anunciam sem errar a concordância com o nome do produto … |
| `tests/generate-database-docs.node.mjs` | 9 | ida e volta: com as mesmas linhas do banco, o dicionário gerado é idêntico ao versionado · ida e volta: com as mesmas linhas do banco, o ERD gerado é idêntico ao versionado · gerar duas vezes produz o mesmo arquivo e a data vem da migration mais recente, não do relógio · comentário com quebra de linha ou barra vertical não parte a tabela Markdown … |
| `tests/normalize-vercel-deployment-url.node.mjs` | 9 | adiciona https somente quando a CLI devolve hostname · preserva URL https já completa sem duplicar o protocolo · recusa protocolo, credencial, porta, caminho e domínio inesperados · CLI imprime exatamente uma origem normalizada … |
| `tests/stage-app-shell.node.mjs` | 9 | copia o HTML do build byte a byte e não deixa arquivo temporário · aceita as variações de marcação que a função serverless aceita · reprova build sem root ou sem script de /assets e não grava o destino · reprova página de proteção da Vercel, que a função recusaria com 503 … |
| `tests/api/contact-parity.test.ts` | 9 | E-166: validação de contato igual nas duas camadas · e-mail %j: veredito igual no front e na função · telefone %j: veredito igual no front e no módulo compartilhado · o canal de resposta é quem exige o telefone, não a regra de formato … |
| `tests/api/cron-watchdog.test.ts` | 9 | vigia dos crons (F-87) · recusa chamadas sem o segredo da tarefa agendada · recusa métodos que não são GET · responde 200 quando todos os crons estão saudáveis … |
| `tests/api/eventos-vigia.test.ts` | 9 | vigia da fila de avisos entre sistemas · fila em ordem não avisa ninguém · problema vira alerta interno com motivo, destino e contagem · a cada rodada o problema fica no registro e o envio leva a mesma chave da hora … |
| `tests/api/product-page.test.ts` | 9 | HTML inicial de fichas de produto · escapa conteúdo de catálogo no head e no JSON-LD · Z-021: entrega o conteúdo da rota dentro de #root, sem depender de JavaScript · entrega produto com metadados específicos e schema sem virar checkout … |
| `tests/api/sectorDemand.test.ts` | 9 | normalizeSector · tira acento, baixa a caixa e colapsa espaço · GET /api/sector-demand · recusa origem fora da lista … |
| `e2e/account-journeys.spec.ts` | 8 | cadastro livre fechado: a tela de acesso pede convite do administrador e nao chama o cadastro · /entrar?motivo=criar-conta abre com o aviso de acesso por convite · entrar com senha: erro de credencial é explicado e o acerto abre o histórico · esqueci minha senha envia o link para definir uma nova, sem revelar se a conta existe … |
| `e2e/product-detail.spec.ts` | 8 | ficha compacta reúne seleção e especificações ao lado da galeria no desktop · galeria permite todas as fotos, volta ao início e amplia com foco contido · descrição completa formata marcadores sem perder conteúdo nem esconder especificações · cor e quantidade seguem para o orçamento, sem preço ou bloqueio por estoque … |
| `src/components/ProgressTrail.test.tsx` | 8 | ProgressTrail (Z-108) · marca a etapa atual e as anteriores sem elogiar a escolha · diz quantas frentes a seleção cobre, com o nome real da categoria · vira kit a partir da terceira frente, nomeando até três e resumindo o resto … |
| `src/components/SearchAutocomplete.test.tsx` | 8 | SearchAutocomplete · nomeia o landmark de busca %s de forma única · remove a opção ativa do leitor de tela quando o campo perde foco · abre o teclado de busca sem correção automática (E-155) … |
| `src/components/account/MockupGallery.reveal.test.tsx` | 8 | MockupGallery: miniaturas em pontos · cada miniatura toca uma vez, em fila, com o ritmo curto aprovado · com  · servidor que recusa CORS: pede a imagem de novo sem CORS e não anima … |
| `src/components/approval/ApproveActions.test.tsx` | 8 | ApproveActions (Z-213) · abre o WhatsApp com a mensagem de aprovação e registra o evento sem conteúdo · avisa antes e depois que a resposta fica visível para quem tem o link · pede o ajuste antes de abrir o WhatsApp … |
| `src/context/QuoteCartNotices.test.tsx` | 8 | avisos de desfazer com pausa e piso de 10 s (N-039) · fica pelo menos 10 s (antes eram 8) · não expira enquanto pausado e recomeça a contagem ao sair · aviso da limpeza total (N-129) … |
| `src/lib/analyticsConsent.test.ts` | 8 | N-200: recusa de medição · reconhece Global Privacy Control · reconhece Do Not Track 1 e  · sem sinal do navegador não bloqueia … |
| `src/lib/catalogInfinite.test.tsx` | 8 | Z-061: useCatalogInfinite · Z-291: busca sem resultado pede a intencao uma unica vez e mostra o que ela achou · Z-291: intencao do dicionario nao dispara uma segunda consulta · carrega 12 no primeiro recorte e anexa o próximo sem repetir item … |
| `src/lib/catalogTransport.test.ts` | 8 | catalogTransport (E-176) · expoe o timeout do catalogo em 12s · parseContentRange extrai o total e cai no fallback · repete uma vez quando o status e retentavel … |
| `src/lib/contactDraft.test.ts` | 8 | rascunho do contato · devolve o que o visitante digitou · nao guarda a autorizacao de contato sozinha · descarta rascunho com mais de 24 horas … |
| `src/lib/customerAccount.test.ts` | 8 | contrato da Área do Cliente · traduz somente estados operacionais reais · explica o proximo passo de cada status da solicitacao (PF-29) · aceita retorno apenas para dentro da Área do Cliente … |
| `src/lib/feedEditorial.test.ts` | 8 | pickIdeaProducts (Z-059) · traz no maximo tres pecas e nunca uma sem imagem · coloca na frente a peca que casa com o termo da ideia · sem termo correspondente mantem a curadoria ja carregada pelo feed … |
| `src/lib/ideaLandings.test.ts` | 8 | curadoria das landings de ideias · dá a cada tema uma consulta própria, senão a landing vira o catálogo inteiro · resolve o termo de onboarding pelo grupo de sinônimos da intenção, sem exigir kit · contexto de origem no catálogo (N-056) … |
| `src/lib/productLimits.test.ts` | 8 | productLimits · nao inventa limite quando o catalogo nao informou · so mostra quantidade minima quando ela passa de 1 peca · traduz o tipo de gravacao e mostra onde a marca aparece … |
| `src/lib/quoteConfirmation.test.ts` | 8 | confirmação honesta do orçamento · usa apenas o primeiro nome informado e flexiona produto no singular · mantém uma mensagem neutra quando não há nome e flexiona no plural · não apresenta uma confirmação pendente ou não solicitada como enviada … |
| `src/lib/scrollRestoration.test.ts` | 8 | restauração de rolagem · aguarda uma rota assíncrona crescer antes de concluir a posição salva · para no limite de tempo quando a página não alcança a altura anterior · cancela frames pendentes quando a rota muda ou a pessoa interage … |
| `src/lib/session.test.ts` | 8 | memória de retorno sem identificador (Z-019) · primeira visita grava só a data e não inventa faixa de dias · mesmo dia ainda é primeira visita; dias seguintes viram faixa · agrupa os dias em faixas fechadas nas bordas … |
| `src/lib/useInitialSuccessScroll.test.tsx` | 8 | rolagem inicial da confirmação · reposiciona apenas na entrada do sucesso, não em atualizações posteriores · respeita a interação %s antes das tentativas atrasadas · useInitialSuccessScroll (N-095) … |
| `src/pages/CustomerLoginPage.test.tsx` | 8 | login com motivo (N-012) · link vencido abre a recuperação de senha com a explicação do vencimento · sem motivo a tela abre no acesso por e-mail · cadastro livre fechado … |
| `src/pages/CustomerQuotePage.adjustment.test.tsx` | 8 | pedido de ajuste na Área do Cliente · mensagem curta mostra o motivo, não um erro de conexão (E-068) · a confirmação de envio continua na tela depois de atualizar o orçamento (E-066) · E-067: falha desconhecida da RPC vira frase gen?rica em portugu?s, sem o texto do banco … |
| `src/pages/QuoteSentPage.test.tsx` | 8 | nova tentativa de vincular o arquivo do briefing (NV-099) · vincula o arquivo sem reenviar o briefing e troca o aviso por confirmação · grava o vínculo no recibo, então recarregar não volta para pendente · responder ao feedback depois do vínculo não desfaz o vínculo gravado … |
| `tests/inventario-banco-sql.node.mjs` | 8 | banco.sql roda inteiro em transação somente leitura e passa na prova de origem · banco.sql: a transação somente leitura barra escrita, e a consulta não muda nada no banco · banco.sql: fila travada conta só o que ainda vai ser tentado; erro sai como código, nunca como texto · banco.sql: pg_cron sai com nome estável, só o nome das funções chamadas e as contas certas … |
| `tests/metrics-convince.node.mjs` | 8 | o esquema aceita a data da camada e recusa formato errado · as janelas têm o mesmo tamanho, em semanas inteiras, sem o dia da publicação · sem uma semana completa depois não há comparação, e o teto vale · lê a data da ficha e recusa data inexistente … |
| `tests/validate-site-supabase-target.node.mjs` | 8 | aprova somente o projeto isolado do site, com código 0 e o ref em stdout · independe do diretório de onde é chamado · bloqueia o catálogo canônico e diz como refazer o vínculo · bloqueia qualquer conteúdo que não seja exatamente o ref do site … |
| `tests/api/og-card.test.ts` | 8 | Z-243: /api/og-card desenha o cartão com a marca do link · o cartão de aprovação só sai para capa com assinatura válida · usa o nome e a cor da marca enviados no token · sem marca no token cai no fundo padrão do site … |
| `tests/api/page-shell-preload.test.ts` | 8 | documento inicial (index.html) · E-111: pré-carrega a imagem da home sem script síncrono · E-112: pré-carrega os pesos 500 e 700 dos títulos com o mesmo endereço do @font-face · E-119: abre conexão antecipada com o host do catálogo liberado na CSP … |
| `tests/api/rateLimit.test.ts` | 8 | createRateLimiter — in-memory (db=null) · permite requisições dentro do limite · bloqueia quando ultrapassa o limite · keys diferentes não interferem entre si … |
| `site-supabase/supabase/tests/database/default_privileges.test.sql` | 7 | anon não recebe nenhum privilégio implícito em futura tabela pública · authenticated não recebe nenhum privilégio implícito em futura tabela pública · anon não recebe privilégio implícito em futura sequência pública · authenticated não recebe privilégio implícito em futura sequência pública … |
| `site-supabase/supabase/tests/database/shared_selection_branding.test.sql` | 7 | link compartilhado guarda a marca da revista · criacao aceita a marca opcional · anonimo nao cria link direto · marca chega normalizada a quem abre o link … |
| `site-supabase/supabase/tests/database/storage_tuning.test.sql` | 7 | rate_limit_buckets é UNLOGGED (Etapa 30) · shared_selection_rate_limits é UNLOGGED (Etapa 30) · notification_deliveries continua persistente (não é efêmera como as tabelas de rate limit) · notification_deliveries tem fillfactor 80 (Etapa 40, espaço para HOT updates) … |
| `src/components/ApprovalPresentation.test.tsx` | 7 | ApprovalPresentation (Z-208) · abre na capa com o resumo, sem preço · passa um item por slide com seta do teclado e mostra o porquê · volta e para no último item … |
| `src/components/Breadcrumbs.test.tsx` | 7 | trilha de navegação pública (N-051) · usa lista ordenada com Início no primeiro nível · marca o último nível como página corrente e sem link · separadores ficam escondidos do leitor de tela … |
| `src/components/CatalogComparisonTray.duel.test.tsx` | 7 | duelo de brindes no painel de comparação (Z-127) · anuncia quem leva quando há duas referências · usa o índice de uso da ficha, como a tela do duelo · não anuncia duelo com uma referência só … |
| `src/components/account/MockupGallery.test.tsx` | 7 | MockupGallery · mostra o produto pelo nome do catálogo e a contagem de 50 · mantém a prévia quando o produto saiu do catálogo (I11) · avisa quando a imagem expirou na retenção … |
| `src/components/brand/BrandKitAccount.test.tsx` | 7 | BrandKitAccount · sem login convida a entrar e nao consulta a conta · lista vazia mostra o estado vazio e explica o limite da conta · so guarda depois do consentimento explicito … |
| `src/components/feed/feedPreload.test.ts` | 7 | preloadFeedWindow (Z-070) · pede poster e video do item atual e do seguinte · nao passa de dois videos em memoria ao rolar 200 itens · mantem so a janela corrente, soltando o que ficou para tras … |
| `src/components/magazine/MagazineModelPreview.test.tsx` | 7 | MagazineModelPreview · mostra os quatro modelos com a folha real de cada um · escolhe o modelo ao clicar no cart\u00e3o · abre a revista pelo bot\u00e3o do rodap\u00e9 … |
| `src/components/product/PriceBands.test.tsx` | 7 | PriceBands (Z-154) · sem faixa publicada a secao nao aparece · mostra as faixas e a quantidade inicial · so promete valor menor por volume quando o valor publicado cai mesmo … |
| `src/context/CustomerAuthContext.test.tsx` | 7 | inicialização da autenticação do cliente · sai do carregamento infinito, informa a falha e permite tentar novamente · trata o erro retornado pelo SDK mesmo quando a Promise é resolvida · não apaga a falha quando INITIAL_SESSION chega vazio após getSession falhar … |
| `src/lib/catalogRanking.test.ts` | 7 | catalog ranking · prioriza intenção pesquisada sem usar preço ou estoque · intercala famílias equivalentes nos primeiros resultados · considera somente atributos publicados ao responder a um briefing … |
| `src/lib/clientObservability.test.ts` | 7 | telemetria de erro da interface · envia apenas classe do erro e pathname, nunca mensagem ou query pessoal · não envia o identificador privado nem rotas arbitrárias ao reportar erros · passa pelo contrato tipado: chega ao gancho de teste e não derruba a tela se a telemetria falhar (PF-92) … |
| `src/lib/contactRequest.test.ts` | 7 | contato rápido · separa o consentimento do contato e registra sua versão · não transmite query ou fragmento da página de contato · prepara fallback de e-mail sem depender de infraestrutura … |
| `src/lib/customerSelections.test.ts` | 7 | seleções privadas da conta · envia somente referências públicas e preserva o grupo alternativo · preserva o nome da cor quando o catálogo não fornece variantId · lista, cria e atualiza usando a versão recebida do servidor … |
| `src/lib/feedDeadline.test.ts` | 7 | feedDeadline (Z-056/Q03) · entra quando a próxima data está a menos de 60 dias · fica fora quando a data ainda está longe · some quando a data já passou … |
| `src/lib/hooks.catalogCache.test.tsx` | 7 | E-126: useCatalog guarda o último resultado por consulta · ao voltar para a mesma consulta mostra a lista guardada e revalida em segundo plano · falha na revalidação não troca a lista exibida por erro · consulta nova continua passando pelo carregamento … |
| `src/lib/kitCopy.test.ts` | 7 | checkKitCopy (Z-248) · separa o que voltou do catálogo do que saiu de linha · sem nenhum produto do catálogo, todos ficam fora de linha · kitSubstitute (Z-248) … |
| `src/lib/kitShare.test.ts` | 7 | kitShareGroups (Z-176) · link sem kit nao abre caixa · nomeia o kit e lista os itens que saem da caixa · sem nome gravado usa um texto neutro em vez de undefined … |
| `src/lib/localStore.test.ts` | 7 | armazenamento local com prefixo e expiração (Z-013) · grava sempre com o prefixo pb: · expira no prazo padrão de 30 dias · remove e limpa o prefixo inteiro sem tocar em chave de outro sistema … |
| `src/lib/logoArea.test.ts` | 7 | photoHash (Z-162) · mesma foto gera o mesmo hash e foto diferente gera outro · hash cabe no padrao do schema · areaStatus (Z-162/E10) … |
| `src/lib/magazineAccent.test.ts` | 7 | readableMagazineAccent (Z-197) · devolve null para valor inválido e a folha fica com o acento do CSS · mantém a cor da marca quando ela já passa AA contra o papel · escurece cor de marca clara até passar AA, preservando a matiz … |
| `src/lib/magazineOpenDays.test.ts` | 7 | magazineOpenDays (Z-203) · soma só a janela pedida, incluindo hoje · ignora dia futuro e valor inválido · frase só aparece quando houve abertura … |
| `src/lib/magazinePreview.test.ts` | 7 | prévia da revista a partir do catálogo (Z-195) · leva para a revista os campos que a página imprime · usa a categoria principal quando existe e a categoria simples quando não · respeita a quantidade mínima do produto … |
| `src/lib/momentCalendar.test.ts` | 7 | calendário da empresa (Z-252) · gera evento de dia inteiro com UID estável · vira o mês quando o momento é o último dia · escapa vírgula, ponto e vírgula, barra e quebra de linha … |
| `src/lib/momentReminder.test.ts` | 7 | momentReminder (Z-226) · lista só o futuro próximo, em ordem · mensagem cita cada data e o lembrete quando existe · sem data futura ainda abre uma conversa útil … |
| `src/lib/productContent.test.ts` | 7 | loadProductContent (Z-138) · retorna null quando o SKU nao tem arquivo de conteudo · retorna null quando o SKU esta vazio, sem consultar o mapa de modulos · importa o JSON do SKU aberto via import dinamico … |
| `src/lib/quoteRepeat.test.ts` | 7 | repetição de orçamento · preserva apenas contexto de campanha e briefing por uma janela curta · não restaura briefing do titular anterior após a limpeza de sessão · mudancas de quantidade na repeticao (PF-43) … |
| `src/lib/quoteSubmission.test.ts` | 7 | reconciliação da seleção após o envio · considera inalterada uma seleção recriada por render sem edição · distingue edição de produto ou contexto da seleção enviada · remove somente os snapshots efetivamente enviados … |
| `src/lib/realLife.test.ts` | 7 | realLifePhotos (Z-161) · sem fotos devolve lista vazia · foto com autorizacao registrada aparece · foto sem arquivo ou sem data de autorizacao nao aparece … |
| `src/lib/usageIndex.test.ts` | 7 | indice de uso com fonte (Z-121) · o SKU que traz indiceDeUso manda, com a propria fonte · sem dado proprio, o indice sai do tempo de vida declarado, nunca inventado · o degrau mais longo vence quando o conteudo declara varios … |
| `src/pages/KitBuilderPage.resumo.test.tsx` | 7 | resumo do montador de kit · o aviso de caber fala da caixa escolhida · caixa escolhida pequena demais diz qual serve · não recomenda a caixa ampla quando ela é a própria caixa apertada … |
| `tests/catalog-select.test.ts` | 7 | consulta do catálogo × colunas reais de v_site_products_public · só pede colunas que existem na view do site · os filtros da listagem só usam colunas da view · as outras listas de colunas do canônico × contrato oficial … |
| `tests/generate-product-seo.node.mjs` | 7 | titulo junta nome e diferencial curto, sem preco e sem prazo · titulo cai para o nome quando o resumo e longo · descricao respeita o teto de 160 caracteres da meta description · verificador reprova preco, prazo e promessa de resultado … |
| `tests/api/client-errors.test.ts` | 7 | POST /api/client-errors (E140) · grava o lote valido e responde 204 · rejeita campo desconhecido no evento (nada de dado pessoal de fora) · recusa lote acima do teto … |
| `tests/api/present-page.test.ts` | 7 | Z-290: rota do presente · devolve o envelope so pelo JSON, com noindex e sem cache · explica o 404 em JSON quando o token nao abre · recusa metodo que nao seja GET ou HEAD … |
| … +333 linhas — lista completa em `context.json` | | |

## L. Eventos de webhook tratados (contratos com sistemas externos)

| Evento | Arquivo |
|---|---|
| `email.bounced` | `api/notification-events-resend.ts` |
| `email.complained` | `api/notification-events-resend.ts` |
| `email.delivered` | `api/notification-events-resend.ts` |

## M. Efeitos colaterais (e-mail, SMS, cobrança, fila — não são idempotentes por padrão)

| Chamada | Arquivo |
|---|---|
| `sendEmail` | `api/notifications.ts` |
| `sendWhatsApp` | `api/notifications.ts` |
| `sendEmail` | `api/_lib/notificationProviders.ts` |
| `sendWhatsApp` | `api/_lib/notificationProviders.ts` |
| `publish(` | `src/components/CatalogComparisonTray.tsx` |
| `publish(` | `src/components/Layout.tsx` |
| `notify` | `src/lib/routeLoad.ts` |

## N. Regras citadas em comentários do código

| Comentário | Arquivo |
|---|---|
| desestruturação); a regra padrão não reconhece essa convenção. | `eslint.config.js` |
| Somente as duas regras de correção de hooks. A v7 do plugin também empacota | `eslint.config.js` |
| Vercel não prefixa VERCEL_ENV com VITE_. Expomos somente o nome do ambiente, | `vite.config.ts` |
| A validação abaixo continua recusando PDF antes de qualquer leitura. | `api/briefing-assets.ts` |
| Mesmo motivo do download de proposta: o limite de 20 verificacoes por 15 | `api/briefing-assets.ts` |
| no limite de uso: 20 consultas por visitante por dia (Z-029/Z-239 usam o mesmo | `api/cnpj.ts` |
| * Tempo máximo da consulta externa; passou disso, a tela segue digitando à mão. */ | `api/cnpj.ts` |
| e o cliente não deve depender disso. | `api/cnpj.ts` |
| o gate de CI tests/api/maxDuration.test.ts. O sinal de deadline da rodada | `api/commercial-alerts.ts` |
| foi iniciado (o claim consumiu a janela inteira) — resíduo, não a regra. */ | `api/commercial-alerts.ts` |
| O lote roda em paralelo sobre o mesmo deadline: as entregas compartilham | `api/commercial-alerts.ts` |
| aberta. allSettled, e não all, porque uma entrega que estourar não pode | `api/commercial-alerts.ts` |
| Também no caminho de erro: a função não pode encerrar com uma entrega no meio. | `api/commercial-alerts.ts` |
| O limite de 30 downloads por 15 minutos (site_private.consume_rate_limit, | `api/customer-proposals.ts` |
| documento havia sumido e repetia a tentativa que o fez bater no limite. | `api/customer-proposals.ts` |
| a leitura de propostas após o corte do privilégio mínimo. | `api/customer-proposals.ts` |
| * PF-75: a validação de destino do banco do site existia só por requisição, dentro | `api/health.ts` |
| endpoint expõe apenas o código do problema, nunca a URL, o projeto ou a | `api/health.ts` |
| entre as técnicas da base de conhecimento; preço, prazo e mínimo são copiados | `api/ideas.ts` |
| * Limite (Z-275): 10 pedidos por visitante por dia e teto diário global; quando | `api/ideas.ts` |
| `sanitizeJustification`, que remove R$, número seguido de "dias" e prazo — | `api/kit-ai.ts` |
| * Limite: 12 pedidos por visitante por dia e teto global de 600. Sem IA | `api/kit-ai.ts` |
| E-056: resposta de webhook nunca deve ser guardada em cache intermediário. | `api/notification-events-resend.ts` |
| tocar em assinatura, limite de corpo nem resposta HTTP. | `api/notification-events-resend.ts` |
| E-056: resposta de webhook nunca deve ser guardada em cache intermediário. | `api/notification-events-whatsapp.ts` |
| um caso novo aqui, sem duplicar assinatura, limite de corpo nem concorrência. | `api/notification-events-whatsapp.ts` |
| da entrega e nunca deve competir pelo tempo reservado a ela. | `api/notifications.ts` |
| justifica o limite de 5 tentativas antes de "exhausted" (Etapa 18). | `api/notifications.ts` |
| particular, a string "false" é truthy no JavaScript e não pode jamais | `api/notifications.ts` |
| provedor; sem esse header, a função usa apenas a política do banco. | `api/notifications.ts` |
| não concluiu a finalização. Não reenvia a mensagem — apenas finaliza. | `api/notifications.ts` |
| chamada. `console.error` funciona como o sinal mínimo (visível em log); | `api/notifications.ts` |
| um e-mail lento não pode consumir o tempo do WhatsApp até zero, como | `api/notifications.ts` |
| servidor e o navegador recebe apenas o que a tela mostra. | `api/present-page.ts` |
| nunca era expurgada — crescia sem limite com cada leitura do titular. | `api/retention.ts` |
| (20260911190000_harden_retention_metadata.sql:55-62, `limit p_batch_size` | `api/retention.ts` |
| e a configuração não pode ficar congelada na importação do módulo. | `api/search-intent.ts` |
| Cinquenta referências válidas com variantes e nomes de kit no limite ocupam | `api/shared-selections.ts` |
| A ação é a chave do despacho: recusá-la pelo schema distingue `required` | `api/shared-selections.ts` |
| uma pessoa aberto por outra nao deve aparecer para quem nao tem o token. | `api/site-page.ts` |
| valida com Zod e repete até duas vezes antes de desistir (regra de Z-267). | `api/_lib/aiProvider.ts` |
| * Formato mínimo de requisição e resposta HTTP usado pelas funções de api/. | `api/_lib/apiTypes.ts` |
| mensagens de negócio: não os esconda atrás de uma falha genérica. | `api/_lib/catalogValidation.ts` |
| do limite, por uma rota do site. | `api/_lib/clientErrorAlerts.ts` |
| * S? o que passou do limite; vazio = nada a avisar. */ | `api/_lib/clientErrorAlerts.ts` |
| existingProvider/existingProviderMessageId e apenas finaliza, sem | `api/_lib/commercialTeamAlerts.ts` |
| * Z-222: prazo de primeira resposta visível para quem recebe o alerta. O | `api/_lib/commercialTeamAlerts.ts` |
| Só aparece quando o prazo vale (orçamento recém-submetido), porque a | `api/_lib/commercialTeamAlerts.ts` |
| "faltam X" para um prazo já vencido. */ | `api/_lib/commercialTeamAlerts.ts` |
| * Horas úteis que ainda restam do prazo de primeira resposta, ou `null` | `api/_lib/commercialTeamAlerts.ts` |
| quando o prazo não se aplica (contato, ajuste, data inválida) ou já venceu. */ | `api/_lib/commercialTeamAlerts.ts` |
| Arredonda para cima: quem corre contra o prazo não pode ler "3 h" quando | `api/_lib/commercialTeamAlerts.ts` |
| finalização. Não reenvia — apenas finaliza. | `api/_lib/commercialTeamAlerts.ts` |
| Z-222: prazo de primeira resposta em horas úteis restantes, para o | `api/_lib/commercialTeamAlerts.ts` |
| destino do webhook medir o mesmo prazo que o back-office mostra. | `api/_lib/commercialTeamAlerts.ts` |
| próprio do alerta (quem tiver o prazo menor decide). */ | `api/_lib/commercialTeamAlerts.ts` |
| `site_contract_version_used` só deve contar requisição de origem permitida | `api/_lib/contractVersion.ts` |
| D8: a vigente é sempre aceita; cada anterior, só até a data-limite dela, a mesma | `api/_lib/contracts.ts` |
| * E-005: acumula os erros de campo na ordem em que a validação sempre os | `api/_lib/contracts.ts` |
| * Best-effort de proposito: o heartbeat e observabilidade, nao pode derrubar a | `api/_lib/cronHeartbeats.ts` |
| E-059: status fora do contrato não pode passar por saudável no vigia. | `api/_lib/cronHeartbeats.ts` |
| * Nunca lança: aviso entre sistemas não pode derrubar o alerta por e-mail que roda junto. */ | `api/_lib/eventosDespachante.ts` |
| não pode mais sair e refaz o que falhou ao publicar; aqui o que sobra vira alerta interno, | `api/_lib/eventosVigia.ts` |
| * Nunca lança: roda junto do alerta comercial e não pode derrubá-lo. */ | `api/_lib/eventosVigia.ts` |
| * O filtro por faixa de quantidade é do código, não do modelo: peça cujo mínimo | `api/_lib/ideaCatalog.ts` |
| * Teto de linhas lidas; o prompt recebe no máximo IDEA_PROMPT_CANDIDATES. */ | `api/_lib/ideaCatalog.ts` |
| O mínimo da peça precisa caber no pedido; mínimo desconhecido entra. | `api/_lib/ideaCatalog.ts` |
| 3. preço, prazo e mínimo nunca vêm do modelo: `minimoUnidades` e | `api/_lib/ideasComposer.ts` |
| * SKUs que existem no catálogo, independentes dos candidatos (validação final). */ | `api/_lib/ideasComposer.ts` |
| O mínimo e o prazo que podem aparecer são os das peças e técnicas oferecidas. | `api/_lib/ideasComposer.ts` |
| Orientation de 2 a 8, é gravado um APP1 MÍNIMO novo só com essa tag. Ele é | `api/_lib/imageMetadata.ts` |
| equivalente mínimo para gravar de volta sem reescrever o contêiner. A | `api/_lib/imageMetadata.ts` |
| Limites conferidos antes de cada leitura: um EXIF forjado não pode fazer o | `api/_lib/imageMetadata.ts` |
| * APP1 mínimo com uma única tag Orientation. 34 bytes de segmento, sempre os | `api/_lib/imageMetadata.ts` |
| APP0 fica junto ao SOI para o APP1 mínimo entrar depois dele, como pede | `api/_lib/imageMetadata.ts` |
| e as caixas. Proíbe explicitamente preço, prazo, desconto e mínimo — a razão | `api/_lib/kitPrompt.ts` |
| bucket de rate limit; fora da Vercel, usamos somente o endereço do socket. | `api/_lib/leadHandler.ts` |
| D26: o contador de uso da v1 só deve contar origem permitida — por isso | `api/_lib/leadHandler.ts` |
| linha não foi atualizada (lease expirado ou status já mudou) e nunca deve | `api/_lib/notificationProviders.ts` |
| * Vencimento do SLA no fuso de São Paulo, dd/mm às hh:mm; quem lê o e-mail confere sem converter. */ | `api/_lib/pedidosParados.ts` |
| * Nunca lança: roda junto do aviso de pedido novo e não pode derrubá-lo. */ | `api/_lib/pedidosParados.ts` |
| - dinheiro, prazo e mínimo só podem ser os números que o código preencheu; | `api/_lib/persuasionGuard.ts` |
| * Números que o código já calculou; o modelo não pode inventar outros. */ | `api/_lib/persuasionGuard.ts` |
| * Mínimo de unidades aceito (vem do catálogo/conhecimento). */ | `api/_lib/persuasionGuard.ts` |
| * Prazo em dias úteis (vem do catálogo/conhecimento). */ | `api/_lib/persuasionGuard.ts` |
| * Regra de número: preço nunca vem do modelo (ZD-03) e prazo/mínimo só podem ser | `api/_lib/persuasionGuard.ts` |
| O caminho alternativo existe somente sob Vitest e aponta para uma | `api/_lib/publicProductPage.ts` |
| * Z-029 · Limite de uso por IP e por chave global | `api/_lib/rateLimit.ts` |
| * Em produção, usa a RPC check_site_rate_limit(chave, janela_s, limite) do | `api/_lib/rateLimit.ts` |
| if (!allowed) throw new ApiError('Limite diário atingido.', 429, 'rate_limited'); | `api/_lib/rateLimit.ts` |
| @param limit          Número máximo de requisições na janela. | `api/_lib/rateLimit.ts` |
| prazo e o WhatsApp repetia o mesmo template de dia util as 23h. | `api/_lib/replyPromise.ts` |
| * Fonte unica do prazo: `shared/businessHours` (D4: 4 horas uteis) e o mesmo | `api/_lib/replyPromise.ts` |
| * Frase de prazo. Dentro do expediente: "respondemos em ate 4 horas uteis". | `api/_lib/replyPromise.ts` |
| entao o numero vem desta RPC. A estatistica nao pode derrubar a leitura do | `api/_lib/sharedSelections.ts` |
| guarda-corpo e o limite por token (20 por hora) aplicado na propria RPC. | `api/_lib/sharedSelections.ts` |
| O nome e opcional e nao pede cadastro: 60 caracteres no maximo, sem | `api/_lib/sharedSelections.ts` |
| caracteres (o banco repete a regra). Sem isso o texto existia so na conversa | `api/_lib/sharedSelections.ts` |
| Allowlist exata: por definição, o catálogo canônico não pode receber escritas do site. | `api/_lib/siteDatabase.ts` |
| mínimo — ver docs/RUNBOOK_SITE_API_CUTOVER.md) tem prioridade sobre | `api/_lib/siteDatabase.ts` |
| PostgREST. Uma resposta 200 malformada não pode confirmar para Resend ou | `api/_lib/siteDatabase.ts` |
| * Tempo limite próprio da chamada; com `signal`, o que vencer primeiro cancela. */ | `api/_lib/siteDatabase.ts` |
| resposta ainda dentro do tempo limite, para que cada módulo mantenha o próprio | `api/_lib/siteDatabase.ts` |
| os formulários abertos pela URL da branch recebiam 403. Mesma validação de host. | `api/_lib/siteOrigin.ts` |
| * Z-029 · Padrão de função Vercel com validação Zod, timeout e degradação | `api/_lib/validatedHandler.ts` |
| `fieldsFromZodError` dá o código real de cada campo (required, | `api/_lib/validatedHandler.ts` |
| * Roda de carona no cron /api/commercial-alerts, com fila e prazo proprios; nunca lanca. | `api/_lib/vigiaDoComercial.ts` |
| * Nunca lanca: roda junto dos outros lembretes do cron e nao pode derrubá-los. */ | `api/_lib/vigiaDoComercial.ts` |
| - **v2**: mesmo evento, mesma assinatura, mesmo limite de corpo; muda só o que | `api/_lib/webhookVersion.ts` |
| `Sunset` (RFC 8594) = 2027-07-01, prazo mais longo que o do contrato de | `api/_lib/webhookVersion.ts` |
| * O schema confere o tipo das chaves que o normalizador lê; limite de tamanho, | `api/_lib/schemas/approvalToken.ts` |
| * Prazo em AAAA-MM-DD. */ | `api/_lib/schemas/approvalToken.ts` |
| o limite de corpo HTTP é decidido antes, em `declaresOversizedBody`. | `api/_lib/schemas/briefingAsset.ts` |
| limite de tamanho, termo proibido, corte de lista e normalização de SKU | `api/_lib/schemas/campaignToken.ts` |
| * Prazo em AAAA-MM-DD. */ | `api/_lib/schemas/campaignToken.ts` |
| * E-001 — `zod` é dependência direta desde a E-011; toda validação de API usa `zod`. */ | `api/_lib/schemas/lead.ts` |
| D8: a forma aceita a vigente e as anteriores; a data-limite de cada uma é | `api/_lib/schemas/lead.ts` |
| E-166: mesma regra do front (`shared/contactRules.ts`), senão o formulário | `api/_lib/schemas/lead.ts` |
| de dentro dele para o preview; o limite e o mesmo do cliente. | `api/_lib/schemas/pages.ts` |
| * O schema cobre **apenas** o que o handler lê no topo do corpo. A validação | `api/_lib/schemas/sharedSelection.ts` |
| (declarado em tests/api/contracts/validation-matrix.contract.test.ts:284). | `api/_lib/schemas/sharedSelection.ts` |
| é de campo (origem, limite de corpo, indisponibilidade) — esses mantêm o | `api/_lib/schemas/sharedSelection.ts` |
| que não é objeto) ou de transporte (origem, content-type, limite). Essas | `api/_lib/schemas/sharedSelection.ts` |
| conferirem a regra num lugar só. | `api/_lib/schemas/whatsappEvent.ts` |
| `required`/`invalid_type`/`out_of_range` em `api/_lib/contracts.ts`; isto dá a | `api/_lib/schemas/zodFields.ts` |
| * Payload minimo lido do token da capa: nome e rotulos de item. */ | `shared/approvalCard.ts` |
| * A leitura do servidor: so devolve a capa com assinatura valida e no prazo. */ | `shared/approvalToken.ts` |
| * Minutos úteis decorridos entre dois instantes, contando apenas o expediente | `shared/businessHours.ts` |
| * Quando o SLA de primeira resposta vence, em ISO (Z-222). É o mesmo prazo das | `shared/businessHours.ts` |
| * Z-098: prazo combinado da campanha (AAAA-MM-DD), quando o briefing tem data. */ | `shared/campaignToken.ts` |
| * Corta texto do cartao: sem URL, sem quebra de linha e no limite do cartao. */ | `shared/campaignToken.ts` |
| cadeia acima): um valor invalido nao pode gastar uma das tres vagas. | `shared/campaignToken.ts` |
| de precedência — a validação de orçamento lia `CATALOG_SUPABASE_PUBLISHABLE_KEY` | `shared/catalogAccess.ts` |
| e o cliente repetia a mesma regra no bundle. Resultado: um ambiente com | `shared/catalogAccess.ts` |
| * `true` quando o recorte não deve disputar indexação. */ | `shared/catalogIndexing.ts` |
| E-166: a validação de contato estava copiada entre o front e as funções, e as | `shared/contactRules.ts` |
| A regra fica aqui, compartilhada pelas duas camadas. | `shared/contactRules.ts` |
| gerador — o log e o evento levam apenas a faixa. | `shared/ideaBands.ts` |
| e descarta o resto. Preço, prazo e mínimo nunca passam porque o contrato não | `shared/kitAi.ts` |
| * Z-178: o nome que a pessoa deu ao kit — limite de 40, como o rótulo do card. */ | `shared/kitAi.ts` |
| * Z-178: no máximo 8 sugestões; nenhuma delas é obrigatória. */ | `shared/kitAi.ts` |
| * Teto do texto que vai ao modelo. Não é validação de conteúdo — quem recusa | `shared/kitAi.ts` |
| moeda, "R$", prazo em dias e sem quebra de linha. O resto do texto passa. | `shared/kitAi.ts` |
| cliente (regra de fronteira de arquitetura). Estes objetos são os mesmos, | `shared/kitAiCatalog.ts` |
| * O que o ChatGPT não sabe: qual técnica combina com qual material, o mínimo de | `shared/knowledge.ts` |
| personalização e o prazo de produção. A fonte editorial é uma ficha por | `shared/knowledge.ts` |
| * Regra do bloco J: número de preço, prazo e mínimo nunca vem do modelo de IA, | `shared/knowledge.ts` |
| * Mínimo de personalização da técnica, quando a ficha declara um. */ | `shared/knowledge.ts` |
| * Limite 7: experiência sem saída vira armadilha de navegação. */ | `shared/persuasionLimits.ts` |
| * Limite 8: resultado de quiz/swipe não classifica a pessoa. "básico", | `shared/persuasionLimits.ts` |
| "sem graça" e "errado" dizem que a escolha foi inferior — a regra é descrever | `shared/persuasionLimits.ts` |
| Duas trocas próximas convivem: a data-limite é de cada versão, a mesma que | `shared/privacyNotice.ts` |
| * `true` para a versão vigente e para a anterior que ainda está dentro da data-limite. */ | `shared/privacyNotice.ts` |
| do produto (mesma regra dos julgamentos de `searchRelevance.ts`). | `shared/searchLexicon.ts` |
| `api/sitemap.ts` leem daqui: a lista de seções publicadas não pode divergir | `shared/siteMap.ts` |
| * Normaliza espaços e corta na última palavra inteira dentro do limite (E-132). | `shared/structuredData.ts` |
| Uma palavra única maior que o limite é cortada no limite. | `shared/structuredData.ts` |
| >> '{contact,deadline}', '')::date, | `site-supabase/supabase/migrations/20260908230000_create_site_lead_storage.sql` |
| >> '{contact,city}', ''), nullif(p_payload #>> '{contact,deadline}', '')::date, nullif(p_payload #>> '{contact,notes}', ''), | `site-supabase/supabase/migrations/20260910120000_preserve_variant_and_contact_preference.sql` |
| >> '{contact,city}', ''), nullif(p_payload #>> '{contact,deadline}', '')::date, nullif(p_payload #>> '{contact,notes}', ''), | `site-supabase/supabase/migrations/20260910140000_preserve_item_decision_group.sql` |
| , housekeeping: attempts já no limite sem nunca ter sido marcado) | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| , housekeeping: lease expirada e attempts no limite) | `site-supabase/supabase/migrations/20260916220000_add_notification_delivery_status_machine.sql` |
| ): CONCURRENTLY não pode coexistir | `site-supabase/supabase/migrations/20260916230000_add_delivery_state_source_event_idx.sql` |
| >> '{contact,city}', ''), nullif(p_payload #>> '{contact,deadline}', '')::date, nullif(p_payload #>> '{contact,notes}', ''), | `site-supabase/supabase/migrations/20260922160000_preserve_kit_composition.sql` |
| >> '{contact,city}', ''), nullif(p_payload #>> '{contact,deadline}', '')::date, nullif(p_payload #>> '{contact,notes}', ''), | `site-supabase/supabase/migrations/20261209180000_add_privacy_notice_versions.sql` |
| 5 kits por conta, o mesmo limite documentado em customer_brand_kits; | `site-supabase/supabase/migrations/20261214033000_add_brand_kit_account_rpcs.sql` |
| 20 revistas ativas por conta, o mesmo limite documentado na tabela e na politica | `site-supabase/supabase/migrations/20261214070000_add_account_magazine_rpcs.sql` |
| 20 kits ativos por conta, o mesmo limite documentado na tabela; | `site-supabase/supabase/migrations/20261216140000_add_account_kit_rpcs.sql` |
| >> '{contact,city}', ''), nullif(p_payload #>> '{contact,deadline}', '')::date, nullif(p_payload #>> '{contact,notes}', ''), | `site-supabase/supabase/migrations/20261226211000_add_kit_box_and_message_to_quote_items.sql` |
| capturá-lo aqui é equivalente a lê-lo no cleanup — mas satisfaz a regra, | `src/App.tsx` |
| interação) e a atividade apenas alimenta o relógio da sessão — gravar a cada | `src/App.tsx` |
| * A variante referenciada pelo link não está mais publicada; não deve ser enviada sem revisão. */ | `src/types.ts` |
| recebe apenas classe e rota. Sem registro próprio no console (E-174): o | `src/components/AppErrorBoundary.tsx` |
| O banco pode registrar o bounce sem data: a restrição existe e não pode sumir da tela. | `src/components/BackofficeSuppressionLookup.tsx` |
| Os resultados ficam apenas em memória — nada é gravado no navegador. | `src/components/BackofficeSuppressionLookup.tsx` |
| * Tempo mínimo do aviso de conclusão, para o visitante ver que o arquivo entrou. */ | `src/components/BriefingAssetUploader.tsx` |
| Quem chega sem intenção definida não deve ficar preso no briefing: este | `src/components/CampaignFinder.tsx` |
| Z-129: com três referências, o duelo usa as duas primeiras (limite de 3 preservado). */} | `src/components/CatalogComparisonTray.tsx` |
| com o aviso de que ele foi recuperado e o mesmo prazo mostrado abaixo. | `src/components/ConversationForm.tsx` |
| Recupera somente o que o visitante estava digitando; a autorização de | `src/components/ConversationForm.tsx` |
| Z-105: ao sair do campo vale a mesma regra do envio. Só acrescenta o erro: | `src/components/ConversationForm.tsx` |
| decorativo: carregá-lo somente depois da pintura remove a biblioteca do | `src/components/FoldText.tsx` |
| excluímos somente os modificadores/targets que o React Router deixa o | `src/components/Layout.tsx` |
| N-060: o item ativo do menu de celular e marcado por aria-current (regra em styles.css). | `src/components/Layout.tsx` |
| N-031: adicionar produto confirma no rodapé sem abrir o painel; o painel só interrompe no primeiro item e no limite. | `src/components/Layout.tsx` |
| viewport de celular e não pode encontrar `noindex` na página inicial. | `src/components/MobileHomeGate.tsx` |
| Catálogo é conteúdo externo: apenas texto e negrito, nunca HTML executável. | `src/components/ProductDescription.tsx` |
| Move apenas a faixa de miniaturas, sem puxar a rolagem da página. | `src/components/ProductGallery.tsx` |
| * Z-159: prazo publicado por produto da seleção; a gaveta cobre o item mais lento. */ | `src/components/QuoteDrawer.tsx` |
| N-030: quantidade digitada e ainda não confirmada (sem blur/Enter) não pode | `src/components/QuoteDrawer.tsx` |
| A regra sugere incluir `cart` (não apenas setDrawerOpen, que é estável | `src/components/QuoteDrawer.tsx` |
| Só a rota deve fechar o drawer; o parâmetro da N-046 acompanha. | `src/components/QuoteDrawer.tsx` |
| devolução de foco) vem de um lugar só; aqui fica apenas o que é do painel. | `src/components/QuoteDrawer.tsx` |
| Z-159: o `QuoteItem` não guarda o prazo publicado; a gaveta hidrata do | `src/components/QuoteDrawer.tsx` |
| catálogo. Sem prazo em nenhum item a camada some — nunca inventar data. | `src/components/QuoteDrawer.tsx` |
| * Z-098: capa assinada (`?c=`) com nome, briefing, prazo e motivos por SKU. */ | `src/components/QuoteDrawer.tsx` |
| prazo nao entram: o link e publico e a tela que avisa o que ele mostra nao os cita. | `src/components/QuoteDrawer.tsx` |
| E-167: a regra de origem é uma só, em src/lib/siteOrigin.ts. | `src/components/Seo.tsx` |
| Recarregar depois de arquivar/duplicar nao pode trocar a lista por "carregando". | `src/components/account/MyKits.tsx` |
| Recarregar depois de arquivar/duplicar nao pode trocar a lista por "carregando". | `src/components/account/MyMagazines.tsx` |
| (nãao apenas o rascunho deste navegador) e leva para a tela do estúdio. | `src/components/brand/BrandKitCard.tsx` |
| autorização no `content`, mostra só o horário oficial e o prazo de resposta. | `src/components/contact/WhoAnswers.tsx` |
| * Z-056/Q03: item automático de prazo — "para chegar até <data>, peça até | `src/components/feed/feedItems.ts` |
| <data limite>". Só existe enquanto a próxima data comemorativa está a menos | `src/components/feed/feedItems.ts` |
| * dia/mês da data-limite sugerida */ | `src/components/feed/feedItems.ts` |
| Z-056/Q03: com a próxima data comemorativa a menos de 60 dias, o prazo | `src/components/feed/useFeedSource.ts` |
| conta e do prazo, com ate seis pecas novas; sem novidade o bloco some. | `src/components/feed/useFeedSource.ts` |
| * Z-056/Q03: item automático de prazo. Não vende urgência: diz a data, a | `src/components/feed/renderers/DeadlineFeedItem.tsx` |
| data-limite editorial e deixa a decisão com quem está montando a ação. | `src/components/feed/renderers/DeadlineFeedItem.tsx` |
| — no desktop, um deslize de touchpad não pode salvar produto sem querer (X16). | `src/components/gesture/useSwipeCard.ts` |
| ficha, mínimo e prazo vindos do conhecimento. Preço não existe aqui (ZD-03). | `src/components/ideas/IdeaCard.tsx` |
| compartilhado, sem abrir a pagina do produto. O item salvo guarda apenas | `src/components/product/DownloadPackLink.tsx` |
| Z-159: prazo em data, com a fonte ao lado. Sem prazo publicado no catálogo, | `src/components/product/LeadTime.tsx` |
| * Data que o visitante quer receber, em AAAA-MM-DD. Quando cai antes do prazo, avisa sem bloquear. */ | `src/components/product/LeadTime.tsx` |
| Só promete desconto por volume quando a tabela publicada o mostra: há faixas com o mesmo valor em todos os volumes. | `src/components/product/PriceBands.tsx` |
| * Mesma regra do arquivo único, agora para o carrossel: tudo de uma vez ou um a um. */ | `src/components/product/ShareProductSheet.tsx` |
| no prazo antes de mandar a arte. Sem técnica no conteúdo, a seção não aparece. | `src/components/product/Techniques.tsx` |
| Import dinamico: o cliente do Supabase (~227 KiB) nao pode entrar no | `src/context/BrandKitContext.tsx` |
| pessoa e não deve apagar seu rascunho. Depois dela, toda mudança de | `src/context/CustomerAuthContext.tsx` |
| mas a falha não pode desaparecer sem telemetria (Etapa 39). | `src/context/CustomerAuthContext.tsx` |
| interrompe no primeiro item da seleção e no limite (N-039: expira em 10 s). | `src/context/QuoteCartContext.tsx` |
| dele não pode prender os demais avisos, mesmo que outro (ex.: limite) siga ativo. | `src/context/QuoteCartContext.tsx` |
| Private browsing or a full storage quota must not block the quote journey. | `src/context/QuoteCartContext.tsx` |
| * Z-207: a ideia da campanha em uma frase cabe no mesmo limite da capa (140). */ | `src/context/quoteCartReducer.ts` |
| que nenhum lote posterior volte a editar este arquivo. Regra do contrato: | `src/lib/analytics.ts` |
| máximo duas propriedades (Z-008); as duas faixas viajam juntas. | `src/lib/analytics.ts` |
| Z-008: no máximo duas propriedades por evento — o plano de analytics cobra | `src/lib/analytics.ts` |
| Faixa de tamanho, nunca o byte exato: o evento nao deve virar identificador | `src/lib/analytics.ts` |
| ('a' \| 'b'), não dado do titular, e não pode ser descartado pelo filtro. | `src/lib/analytics.ts` |
| * Prazo pretendido (AAAA-MM-DD), quando a campanha tem data. */ | `src/lib/approval.ts` |
| * Z-211 / ZD-11: o prazo da aprovação nunca é um número genérico. Ele sai do | `src/lib/approvalLeadTime.ts` |
| prazo publicado de cada item (lead_time_days) e cobre o item mais lento; sem | `src/lib/approvalLeadTime.ts` |
| prazo publicado na seleção, a página cala em vez de inventar data. | `src/lib/approvalLeadTime.ts` |
| * O produto hidratado (`QuoteItem`) ja carrega o prazo publicado. */ | `src/lib/approvalLeadTime.ts` |
| * Quantos itens da seleção publicam prazo. */ | `src/lib/approvalLeadTime.ts` |
| * true quando a data pretendida cai antes do prazo publicado. */ | `src/lib/approvalLeadTime.ts` |
| * Frase de tela: prazo honesto, com a ressalva de quando só parte da seleção publica prazo. */ | `src/lib/approvalLeadTime.ts` |
| * Mensagem da aprovacao: campanha, itens (com limite) e link de volta. */ | `src/lib/approvalMark.ts` |
| * Mesma regra do Z-217: nada aqui trava a tela. Sem rede, o bloco do | `src/lib/approvalResponses.ts` |
| * "2 de 3 itens vivem na rotina; 1 precisa de contexto", com o link para a regra. | `src/lib/approvalUsage.ts` |
| somente com autorizacao por escrito (D12). Sem o arquivo, ou sem | `src/lib/atendimento.ts` |
| - Horario e prazo vem de `shared/businessHours` e `commercialSla` (D12, D4). | `src/lib/atendimento.ts` |
| * Prazo de primeira resposta (D4). */ | `src/lib/atendimento.ts` |
| Cota estourada nao pode derrubar a tela: a pessoa segue sem o rascunho. | `src/lib/brandKit.ts` |
| * Mesmo limite da tabela site_private.customer_brand_kits (Z-239/Z-243). */ | `src/lib/brandKits.ts` |
| compensatória não deve esconder o erro original do upload. | `src/lib/briefingAssets.ts` |
| A reserva expira automaticamente; esta limpeza é apenas compensatória. | `src/lib/briefingAssets.ts` |
| compartilhando a mesma regra de resolveCampaignFilters. Evita atribuir a | `src/lib/campaignPresets.ts` |
| resolveCampaignFilters para nunca divergir da regra aplicada na consulta. | `src/lib/campaignPresets.ts` |
| E-169: reexporta a regra única (shared/catalogAccess.ts) em vez de manter um clone. | `src/lib/catalog.ts` |
| E-110: prévias que só exibem a foto (cartões de categoria, capas) pedem o mínimo | `src/lib/catalog.ts` |
| descartados — o SKU exato deve ser encontrado fora do recorte que | `src/lib/catalog.ts` |
| Sem o signal de quem chamou: a consulta é compartilhada e não pode ser | `src/lib/catalog.ts` |
| Browsing in a restricted storage context must not block comparison. | `src/lib/catalogComparison.ts` |
| * Consulta pública usada para uma prévia real, carregada somente quando a capa aparece. */ | `src/lib/catalogLibrary.ts` |
| apenas na busca, sem reaparecer no conteúdo apresentado ao cliente. | `src/lib/catalogLibrary.ts` |
| * Camada determinística de curadoria do cliente. Ela somente reorganiza | `src/lib/catalogRanking.ts` |
| produtos já publicados pela API: não infere preço, estoque, prazo, técnica | `src/lib/catalogRanking.ts` |
| * Envia somente metadados não pessoais para o painel de Analytics da Vercel. */ | `src/lib/clientObservability.ts` |
| * Puro de propósito: máscara, validação local dos dígitos e a chamada a | `src/lib/cnpjLookup.ts` |
| * Mesma regra do servidor: 14 dígitos e verificadores válidos. */ | `src/lib/cnpjLookup.ts` |
| dezembro nao pode terminar sem a agenda nova. | `src/lib/commemorativeDates.ts` |
| não prazo comercial. Personalização e disponibilidade são confirmadas na proposta. | `src/lib/commemorativeDates.ts` |
| * Data-limite sugerida para iniciar a conversa com o time comercial. */ | `src/lib/commemorativeDates.ts` |
| * Todas as chamadas passam por `runSiteRpc`, que já impõe deadline real (12 s) — | `src/lib/commercialBackoffice.ts` |
| o back-office não pode ficar com spinner pendurado se o PostgREST travar. | `src/lib/commercialBackoffice.ts` |
| máquina de estados não pode virar 'new' aqui: isso ofereceria ao operador um | `src/lib/commercialBackofficeContract.ts` |
| * A RPC devolve a fila já filtrada por operador. Um item sem `deliveryId` não pode | `src/lib/commercialBackofficeContract.ts` |
| Resposta fora do contrato não pode virar "sem restrição" — o operador concluiria que | `src/lib/commercialBackofficeContract.ts` |
| Motivo novo do banco não pode virar "not_exhausted": os dois têm efeitos | `src/lib/commercialBackofficeContract.ts` |
| * O prazo de primeira resposta vale até alguém assumir o pedido. */ | `src/lib/commercialSla.ts` |
| inválida ou quando o prazo já foi cumprido. | `src/lib/commercialSla.ts` |
| * N-150 (equivalente a N-048): o rascunho do contato vive somente nesta aba e expira em 24 horas, | `src/lib/contactDraft.ts` |
| * MG7: o titular corrige o telefone de um pedido seu ainda em aberto. Mesma regra do servidor (api/_lib/contracts.ts). */ | `src/lib/customerAccount.ts` |
| * O link de selecao compartilhada aceita no maximo 8 itens. */ | `src/lib/customerKits.ts` |
| Uma leitura remota inválida não deve ser confundida com erro de digitação | `src/lib/customerOccasionFavorites.ts` |
| * Lista somente IDs editoriais; título e descrição continuam no catálogo estático do site. */ | `src/lib/customerOccasionFavorites.ts` |
| consumidor deve normalizá-los antes de usar. Itens, status e identificadores | `src/lib/customerQuoteContract.ts` |
| catálogo mora em `useCatalogPageState` (também `lib`) — um componente não pode | `src/lib/dialogLayer.ts` |
| na tela e não pode tirar o foco de quem já começou a digitar nela. | `src/lib/dialogLayer.ts` |
| Mínimo até o dobro do pedido ainda é negociável; acima disso, penalidade. | `src/lib/duel.ts` |
| * Z-056/Q03: o item de prazo só aparece quando a data está perto o bastante. */ | `src/lib/feedDeadline.ts` |
| * dia/mês da data-limite sugerida para pedir */ | `src/lib/feedDeadline.ts` |
| * Z-056/Q03: "para chegar até <data>, peça até <data limite>". Devolve `null` | `src/lib/feedDeadline.ts` |
| com prefixo e prazo de Z-013) — o feed não pede identificação antes de ajudar. | `src/lib/feedJourneyIdentity.ts` |
| * Reordena somente a cauda (o que ainda nao foi visto). A janela da frente | `src/lib/feedRanking.ts` |
| aceita no maximo 40% de itens parecidos; o resto entra na ordem original, e a | `src/lib/feedRanking.ts` |
| * Itens do link que nao couberam no limite de `MAX_QUOTE_ITEMS`. */ | `src/lib/handoffLink.ts` |
| limite de itens. Mesmo produto e mesma variante somam quantidade; o limite | `src/lib/handoffLink.ts` |
| Um envio que estourou o prazo pode ter sido gravado do outro lado. Pedir | `src/lib/http.ts` |
| E-184: as mensagens da validação citam o nome interno do campo | `src/lib/http.ts` |
| Um armazenamento indisponível não pode impedir o envio do formulário. | `src/lib/http.ts` |
| Volta ate o limite cair na fronteira de um caractere (byte inicial de UTF-8). | `src/lib/ics.ts` |
| Estruturas neutras de briefing: não recomendam SKU, preço, embalagem ou regra | `src/lib/kitBuilder.ts` |
| * Peças que o cliente precisa comprar de verdade (mínimo x unidades por kit). */ | `src/lib/kitBuilder.ts` |
| nenhuma caixa e declarada "cabe" no limite exato. Nao ha foto nem SKU aqui: | `src/lib/kitBuilder.ts` |
| Um mesmo produto/variante não pode representar simultaneamente um item | `src/lib/kitBuilder.ts` |
| * Z-248: duplicar para outra campanha não pode perder nenhum item. | `src/lib/kitCopy.ts` |
| * `contact.deadline` (AAAA-MM-DD): quando a pessoa precisa receber. */ | `src/lib/leadNotes.ts` |
| verba, prazo, ideia, estilo, resultado do quiz, canal de resposta, link e, | `src/lib/leadNotes.ts` |
| … +126 linhas — lista completa em `context.json` | |
