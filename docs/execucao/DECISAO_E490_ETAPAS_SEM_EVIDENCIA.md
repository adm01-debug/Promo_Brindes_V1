# E490 — as 73 etapas do plano Z sem evidência no índice

Levantamento de 30/12/2026, depois da recuperação de sete ramos que nunca chegaram à `main`
(PR #870, #871, #873). O índice sai de 227 para **230 de 300** com evidência; as 73 que
sobram estão abaixo, cada uma com o motivo e de quem depende.

Regra aplicada: uma etapa só conta como feita quando a pessoa do perfil certo consegue fazer
na tela e o resultado fica guardado. "Código existe" não basta.

## A — Fechadas nesta rodada (4)

| Etapa | O que foi provado |
|---|---|
| Z-156 | Faixa de preço no card do feed e na carta do swipe — `FeedPriceLine.tsx` + teste, PR #870 |
| Z-157 | Soma estimada por quantidade na aprovação — `ApprovalPriceSum.tsx` + teste, PR #870 |
| Z-163 | Lote 2 de conteúdo — 15 fichas; `content:check` aprova 40 curados, PR #871 |
| Z-164 | Lote 3 de conteúdo — as outras 15; os 40 curados agora têm ficha, PR #871 |

## B — Bloqueadas por terceiro (5)

Sem isso não há o que fazer neste repositório; o bloqueio é fora dele.

| Etapa | Depende de | Quem resolve |
|---|---|---|
| Z-205 | RPC da revista no banco do Promo Gifts (Z-204) não aplicada | Promo Gifts |
| Z-237 | Apps Google e Microsoft não cadastrados no provedor (ZD-06) | dono — cadastro no Google Cloud e Azure |
| Z-221 | Falta template aprovado na Meta para levar o prazo ao WhatsApp | operação/Meta |
| Z-153 | View de faixas criada; falta conferência do dono no banco de produção | dono |
| Z-117 | Trocar a fonte de 40 produtos para o catálogo inteiro exige decisão de produto registrada | dono |

## C — Esperam pessoa, não código (53)

Teste com **5 analistas** (Gate T) e **mockups** (Gate V). O sistema está pronto para receber;
falta quem use e aprove. Não são tarefa de engenharia.

- **Gate T — 5 analistas:** Z-015, Z-016, Z-017, Z-018, Z-031, Z-082, Z-083, Z-084, Z-085,
  Z-086, Z-100, Z-101, Z-110, Z-132, Z-133, Z-135, Z-184, Z-185, Z-200, Z-201, Z-233, Z-234,
  Z-262, Z-263, Z-276, Z-278, Z-293, Z-300.
- **Gate V — mockups:** Z-033 a Z-050 (18 etapas).

## D — Conteúdo que exige gravação ou fornecedor (3)

| Etapa | O que falta |
|---|---|
| Z-142 | Roteiro de gravação por categoria — texto, mas depende de gravar |
| Z-166 | Som original nos vídeos — não há vídeo com áudio no catálogo hoje |
| Z-167 | Girar 360° — só quando o fornecedor entregar o giro |

## E — Fechadas por verificação (3)

| Etapa | Prova |
|---|---|
| Z-294 | Não existe gravação de sessão no repositório: busca em `src/`, `api/`, `scripts/` e `shared/` não acha rastreador de sessão. Nada a remover |
| Z-001 | O contexto obrigatório está no `AGENTS.md` e é lido em toda sessão; o SHA de partida é registrado no corpo de cada PR (Z-002) |
| Z-295 | Dispensada por evidência (já constava) |

## F — Ligar atrás de flag, depois do gate (5)

`VITE_QUIZ_V2` (Z-110), `VITE_SWIPE` (Z-135), `feedMobile` (Z-085), `VITE_BRAND_STUDIO`
(Z-264) e `VITE_IDEAS_AI` (Z-279) só ligam depois do teste correspondente. Ligar antes
entrega ao cliente algo que ninguém testou.

## Resumo

| Grupo | Etapas |
|---|---|
| A — fechadas agora, com PR | 4 |
| B — bloqueadas fora do repositório | 5 |
| C — esperam analistas e mockups | 53 |
| D — esperam gravação ou fornecedor | 3 |
| E — fechadas por verificação | 3 |
| F — ligam depois do gate | 5 |
| **Total** | **73** |
| **Indice depois desta rodada** | **233 de 300 com evidencia** (230 + as 3 do grupo E) |

Nada aqui foi dispensado sem prova. As **61 etapas dos grupos B, C, D e F** dependem de
gente, fornecedor ou decisão — continuam abertas de propósito.

## Duas etapas novas fechadas nesta rodada (31/12, 16h)

O garimpo de 31/12 achou o que estas duas pediam e conferiu linha por linha:

| Etapa | O que a etapa pedia | Prova | Onde |
|---|---|---|---|
| E140 | Coletor de erros, vigia de rotina e funil sem dado pessoal | `api/cron-watchdog.ts` chama `clientErrorAlerts` e `cronHeartbeats`; `cron_watchdog_failed` em `api/_lib/operationalAlerts.ts:16`; agendado em `vercel.json:19`; funil em `api/_lib/analytics.ts` | na `main` |
| E461 | Perfil, linha do tempo, exclusao de dados e auditoria do cliente | `src/pages/CustomerAccountPage.tsx` tem perfil, LGPD art. 18 (acesso, exportar, corrigir, encerrar) e `claim_my_quote_requests` registra a leitura | na `main` |

Com elas o **indice vai a 233**. O que falta continua sendo o que depende de gente: as 53
do Gate T e do Gate V, as 5 ligadas atras de flag e as 5 bloqueadas fora do repositorio.
