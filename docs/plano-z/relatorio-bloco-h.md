# Relatório parcial do bloco H: aprovação, apresentação, conversa e calendário (Z-235)

Estado de Z-206 a Z-234 em 26/12/2026, conferido na `main` `123ffe1`. É parcial porque a Z-235
depende da Z-234, e o teste com os 5 analistas (Z-233 e Z-234) não foi feito.

## Problema encontrado em produção

O botão "Montar a minha campanha" da página de aprovação leva a `/escolher`
(`src/pages/ApprovalPage.tsx:208` e `:356`), rota que só existe com `VITE_SWIPE` ligada
(`src/App.tsx:224`). A variável não está no bundle de produção e, em 26/12, o navegador em
https://promo-brindes-v1.vercel.app/escolher mostrou "Página não encontrada" (o servidor responde
200 por causa de `vercel.json`, mas a tela é a de erro). O mesmo destino está em
`src/pages/CampaignResultPage.tsx:57`. Quem recebe o link e quer montar a própria campanha cai numa
página de erro.

## Situação por etapa

| Etapa | Situação | Evidência e ressalva |
| --- | --- | --- |
| Z-206 | Parcial | Rotas em `src/App.tsx:234` e `:235`, reescritas em `vercel.json:73` e `:74`; "Montado por" e versão em `src/pages/ApprovalPage.tsx:254` e `:257`. Falta: o CTA cai em página inexistente (acima); a seleção compartilhada com itens não tem CTA para feed ou quiz (`src/pages/SharedSelectionPage.tsx:232`); não há o "por que escolhi" em primeira pessoa, só a frase da ideia (`ApprovalPage.tsx:248`) |
| Z-207 | Entregue | Ideia até 140 caracteres no token assinado (`shared/campaignToken.ts:46`), sem DDL |
| Z-208 | Entregue | `src/components/ApprovalPresentation.tsx`; evento em `ApprovalPage.tsx:143` |
| Z-209 | Entregue | `src/pages/ApprovalPrintPage.tsx:24` e `:118` esperam as imagens antes de imprimir |
| Z-210 | Parcial | O "Por que" vem da ficha do produto (`ApprovalPage.tsx:322`, `src/lib/approvalUsage.ts:32`). O motivo que a pessoa escreveu (Z-073) viaja no link gerado pela seleção e pelo WhatsApp (`src/components/QuoteDrawer.tsx:278`, `shared/campaignToken.ts`, `src/pages/SharedSelectionPage.tsx:47`), em base64 legível por quem o recebe, mas a página de aprovação o descarta (`src/lib/approval.ts:33`) e não o mostra. Só o link gerado pelo formulário da própria aprovação sai sem o motivo |
| Z-211 | Entregue, com texto diferente | Sem prazo publicado, a página não mostra data (`src/lib/approvalLeadTime.ts:23`). A frase é "Pedindo hoje, a produção... chega por volta de" (`:52`), não "Pedindo até X" |
| Z-212 | Parcial | A imagem social é fixa (`api/site-page.ts:251`, `/images/og/aprovacao-capa.png`), sem o nome da campanha nem 3 itens. O nome entra no título |
| Z-213 | Entregue | `src/components/approval/ApproveActions.tsx:36`; o aceite vai só pelo WhatsApp |
| Z-214 | Entregue | `ApproveActions.tsx:49` (orçamento), `:55` e `:92` (juntar com a minha seleção) |
| Z-215 | Não feita | A marca de 30 aberturas por terceiros não está registrada |
| Z-216, Z-217 | Fora da `main` | Implementadas na PR #798, aberta e aguardando o dono (DDL em produção) |
| Z-218 | Não feita | Depende da Z-217 e da ZD-08 |
| Z-219 | Entregue | Limites de 8 itens e 1.500 caracteres em `src/lib/whatsappContact.ts:50`; amostra só se marcada (`:94`) |
| Z-220 | Código pronto, sem conteúdo | `content/atendimento.json` está `{}`: sem foto, nome nem nota do Google. A página mostra "Quem atende você", horário e prazo (`src/components/contact/WhoAnswers.tsx`) |
| Z-221 | Não feita | Não há confirmação automática com "responde até" no WhatsApp |
| Z-222 | Parcial | Idade e prazo de 4 h úteis no back-office (`src/lib/commercialSla.ts:8`, `src/pages/BackofficePage.tsx:229`). O alerta por e-mail (`api/commercial-alerts.ts`) não usa esse prazo: só `BackofficePage.tsx` e `src/lib/atendimento.ts` importam `commercialSla` |
| Z-223 | Entregue | `docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md` |
| Z-224 | Entregue | `src/lib/leadNotes.ts`; pedido ao Promo Champions em `docs/decisoes/2026-12-18-briefing-campos-z224.md` |
| Z-225, Z-226 | Entregues | `src/lib/relationshipMoments.ts`, `src/lib/ics.ts`, `src/lib/momentReminder.ts`. A abertura do `.ics` no Google Agenda e no Outlook não foi conferida aqui |
| Z-227 | Entregue pela alternativa do plano | Lista do próprio site mantida (`content/datas/2026.json` e `2027.json`); não há importação do V4 |
| Z-228 | Entregue | `celebrate()` só no envio (`src/pages/QuotePage.tsx:704`) e no "aprovo" (`ApproveActions.tsx:38`) |
| Z-229 | Entregue | Eventos em `ApprovalPage.tsx:139`, `:143` e `ApproveActions.tsx:36` |
| Z-230, Z-231 | Specs no repositório | `e2e/approval.mobile.spec.ts`, `e2e/contact-context.mobile.spec.ts`, `e2e/rotas-novas-a11y.spec.ts`; não foram rodados para este relatório |
| Z-232 | Entregue | `tests/validate-persuasion-limits.node.mjs:202`; `npm run test:persuasion` 32/32 |
| Z-233, Z-234 | Não feitas | Exigem os 5 analistas |

Testes rodados para este relatório: `npx vitest run` nas pastas de aprovação, contato, calendário,
SLA, `leadNotes` e `QuoteDrawer`: 18 arquivos, 117 testes passando.

## Decisões

| Decisão | Situação |
| --- | --- |
| D4 (prazo de resposta) | Respondida em 02/12 (`docs/decisoes/2026-12-02-zd-respostas.md`, ZD-11): 4 horas úteis. Aplicada no back-office e na página de contato; não no alerta por e-mail |
| D5 (texto da confirmação) | Decidida em 01/12 (`docs/decisoes/2026-12-01-decisoes-delegadas.md:236`) para o e-mail. A confirmação nova por WhatsApp (Z-221) não existe |
| D7 (ligar funções escondidas) | As três variáveis da D7 estão `true` no bundle de produção (lido em 26/12). Isso não liga a confirmação da Z-221, que não foi escrita |
| D12 (horário e WhatsApp) | ZD-11: manter o que está no site. Foto e nome de quem atende continuam sem autorização no `content` |
| D13 (prazo típico) | ZD-11: não mostrar prazo genérico, só o publicado por produto. É o que a Z-211 faz |
| ZD-08 (gravar o "aprovo") | ZD-08: só atalho de WhatsApp; gravar depois de 30 chefes abrirem o link. A marca não foi medida; a PR #798 já traz a gravação, e mergeá-la antes da marca é decisão do dono |

## O que este relatório não afirma

Não há número de aberturas, aprovações nem conversas: nada disso foi lido da produção.
