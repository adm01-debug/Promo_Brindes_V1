# Relatório parcial do bloco H: aprovação, apresentação, conversa e calendário (Z-235)

Estado de Z-206 a Z-234 em 27/12/2026, conferido na `main` `0c8dd45`. É parcial porque a Z-235
depende da Z-234, e o teste com os 5 analistas (Z-233 e Z-234) não foi feito.

## Problema que continua em produção

A página de aprovação leva a `/escolher` no botão "Montar a minha campanha"
(`src/pages/ApprovalPage.tsx:359`) e nas telas de link indisponível (`:209` e `:211`). A rota só
existe com `VITE_SWIPE` ligada (`src/App.tsx:228`), e a variável não está no pacote de produção lido
em 27/12. Quem recebe o link e quer montar a própria campanha cai em "Página não encontrada". A
página de campanha já foi corrigida (`src/pages/CampaignResultPage.tsx:26-28`); a de aprovação, não.

## Situação por etapa

| Etapa | Situação | Evidência e ressalva |
| --- | --- | --- |
| Z-206 | Parcial | Rotas em `src/App.tsx:238` e `:239`, reescritas em `vercel.json:73` e `:74`; "Montado por" e versão em `src/pages/ApprovalPage.tsx:255` e `:258`. Falta: o CTA cai em página inexistente (acima); a seleção compartilhada com itens não tem CTA para feed ou quiz; não há o "por que escolhi" em primeira pessoa, só a frase da ideia (`ApprovalPage.tsx:249`) |
| Z-207 | Entregue | Ideia até 140 caracteres no token assinado (`shared/campaignToken.ts`, `CAMPAIGN_TOKEN_MAX_IDEA`), sem DDL |
| Z-208 | Entregue | `src/components/ApprovalPresentation.tsx`; evento em `ApprovalPage.tsx:144` |
| Z-209 | Entregue | `src/pages/ApprovalPrintPage.tsx:24` e `:118` esperam as imagens antes de imprimir |
| Z-210 | Parcial | O "Por que" vem da ficha do produto (`ApprovalPage.tsx:323`, `src/lib/approvalUsage.ts:32`). O motivo que a pessoa escreveu viaja no token (`src/components/QuoteDrawer.tsx:281`), legível por quem o recebe, mas a aprovação o descarta (`src/lib/approval.ts:33`) e não o mostra |
| Z-211 | Entregue, com texto diferente | Sem prazo publicado, a página não mostra data (`src/lib/approvalLeadTime.ts`). A frase é "Pedindo hoje, a produção... chega por volta de", não "Pedindo até X" |
| Z-212 | Parcial | A imagem social é fixa (`api/site-page.ts:261`), sem o nome da campanha nem 3 itens. O nome entra no título |
| Z-213 | Entregue | `src/components/approval/ApproveActions.tsx`: "Aprovo" e "Pedir ajuste" abrem o WhatsApp, com cópia da mensagem como alternativa |
| Z-214 | Entregue | `ApproveActions.tsx:68` (orçamento) e `:74` (juntar com a minha seleção) |
| Z-215 | Não feita | A marca de 30 aberturas por terceiros não está registrada |
| Z-216 | Parcial | Na `main` pela PR #825 (`c666c48`): migration `20261226214000_add_approval_events.sql` e pgTAP `approval_events.test.sql`; sem dado pessoal obrigatório, nome até 60. A retenção está declarada só no comentário da migration: o aviso de privacidade não cita as respostas |
| Z-217 | Parcial | `ApproveActions.tsx:46` grava a resposta e `ApprovalResponses.tsx` a lista no próprio link (`api/shared-selections.ts:112-122`). Não aparece na seleção salva nem no briefing. O banco aceita reação por item e nome, mas a tela não envia nenhum dos dois |
| Z-218 | Parcial | O back-office lê as respostas pelo link (`src/components/BackofficeApprovalActivity.tsx`, `BackofficePage.tsx:972`) e a mensagem de WhatsApp leva o link de aprovação (`QuoteDrawer.tsx:352`). O briefing não traz "aprovado por <nome> em <data>" e o Promo Champions não recebe a resposta |
| Z-219 | Entregue | Limites de 8 itens e 1.500 caracteres em `src/lib/whatsappContact.ts:50-51`; amostra só se marcada (`:94`) |
| Z-220 | Código pronto, sem conteúdo | `content/atendimento.json` está `{}`: sem foto, nome nem nota do Google. A página mostra "Quem atende você", horário e prazo (`src/components/contact/WhoAnswers.tsx`) |
| Z-221 | Não feita | Não há confirmação automática com "responde até" no WhatsApp |
| Z-222 | Parcial | Idade e prazo de 4 h úteis no back-office (`src/lib/commercialSla.ts`, `BackofficePage.tsx:252`). O alerta por e-mail (`api/commercial-alerts.ts`) não usa esse prazo |
| Z-223 | Entregue | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md` |
| Z-224 | Entregue | `src/lib/leadNotes.ts`; pedido ao Promo Champions em `docs/decisoes/2026-12-18-briefing-campos-z224.md` |
| Z-225, Z-226 | Entregues | `src/lib/relationshipMoments.ts`, `src/lib/ics.ts`, `src/lib/momentReminder.ts`. A abertura do `.ics` no Google Agenda e no Outlook não foi conferida aqui |
| Z-227 | Entregue pela alternativa do plano | Lista do próprio site mantida (`content/datas/2026.json` e `2027.json`); não há importação do V4 |
| Z-228 | Entregue | `celebrate()` só no envio (`src/pages/QuotePage.tsx:705`) e no "aprovo" (`ApproveActions.tsx:54`) |
| Z-229 | Entregue | Eventos em `ApprovalPage.tsx:140` e `:144` e `ApproveActions.tsx:52` |
| Z-230, Z-231 | Entregues | `e2e/approval.mobile.spec.ts`, `e2e/contact-context.mobile.spec.ts`, `e2e/rotas-novas-a11y.spec.ts`, dentro do Quality gate da `main` `6aa1f59` (run 52128049605: 450 passaram, 28 pulados) |
| Z-232 | Entregue | `tests/validate-persuasion-limits.node.mjs:202`; `node --test` do arquivo 32/32 em 27/12 |
| Z-233, Z-234 | Não feitas | Exigem os 5 analistas |

Testes rodados para este relatório em 27/12: `npx vitest run` nos arquivos de aprovação, contato,
calendário, SLA, `leadNotes`, `QuoteDrawer` e WhatsApp: 22 arquivos, 139 testes passando.

## Decisões

| Decisão | Situação |
| --- | --- |
| D4 (prazo de resposta) | Respondida em 02/12 (`docs/decisoes/2026-12-02-zd-respostas.md`, ZD-11): 4 horas úteis. Aplicada no back-office e na página de contato; não no alerta por e-mail |
| D5 (texto da confirmação) | Decidida em 01/12 (`docs/decisoes/2026-12-01-decisoes-delegadas.md:236`) para o e-mail. A confirmação nova por WhatsApp (Z-221) não existe |
| D7 (ligar funções escondidas) | As três variáveis da D7 estão `true` no pacote de produção (lido em 27/12). Isso não liga a confirmação da Z-221, que não foi escrita |
| D12 (horário e WhatsApp) | ZD-11: manter o que está no site. Foto e nome de quem atende continuam sem autorização no `content` |
| D13 (prazo típico) | ZD-11: não mostrar prazo genérico, só o publicado por produto. É o que a Z-211 faz |
| ZD-08 (gravar o "aprovo") | Resposta de 02/12: só atalho de WhatsApp; gravar depois, se 30 chefes abrirem o link. A gravação entrou na `main` pela PR #825 sem a marca (Z-215) registrada, e não há documento em `docs/decisoes/` que revise o critério |

## O que este relatório não afirma

Não há número de aberturas, aprovações nem conversas: nada disso foi lido da produção. A migration da
Z-216 não foi consultada no banco do site; o indício de que está aplicada é o release da `main`
`6aa1f59` (run 52128049525) ter passado, e ele exige o ledger remoto igual ao do repositório.
