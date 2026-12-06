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
