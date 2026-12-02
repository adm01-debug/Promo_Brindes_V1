# Homologação — concorrência com pessoas (2 contas × campanhas, 2 abas × envio)

Roteiro pronto (decisão D21, 01/12/2026, `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Cobre FE015 (continuidade de campanhas) e CA070 (2 abas × envio). **Ainda não executado:** depende de quem o dono indicar. A cobertura automatizada atual é `e2e/concurrency.spec.ts` (seleção entre dois dispositivos; mesmo produto nos dois ao mesmo tempo sem duplicar), que não substitui a sessão humana.

> **Aviso de privacidade — o repositório é público.** Não registrar nome, empresa, e-mail nem telefone de quem participa nem das contas usadas. Usar código (P1, P2…; contas A e B) e cargo genérico. Notas brutas e capturas com dado pessoal ficam **fora do repositório**.

## Onde rodar

**Nunca em produção.** Enviar pedidos de teste em produção suja a base de leads, dispara alerta comercial e e-mail (D20: piloto sintético em produção recusado). Rodar **só no stack local** (`npm run db:site:reset` e `npm run dev`), com contas sintéticas e sem provedor de e-mail/WhatsApp real. O Preview isolado (`docs/RUNBOOK_PREVIEW_ISOLADO.md`) **não** é opção: exige branch/projeto Supabase próprio, cobrado por hora, e o projeto de preview foi recusado por custo (PF-89, `docs/contexto/regras/manual/recusas-infra-20261201.md`; trava "sem custo novo").

## Cenário 1 — 2 contas × campanhas

| Passo | Conta A | Conta B | Esperado |
| --- | --- | --- | --- |
| 1 | Entra e monta uma seleção de campanha | Entra e monta outra seleção | Cada uma vê só a sua |
| 2 | Salva a seleção na conta | — | B não vê a seleção de A em `/minha-conta` |
| 3 | Envia um orçamento | Envia um orçamento | Cada uma vê só o próprio em `/minha-conta/orcamentos/:id` |
| 4 | Tenta abrir a URL do orçamento de B | — | Acesso negado ou "não encontrado", sem vazar dado |
| 5 | Continua a campanha em outro aparelho (mesma conta A) | — | A seleção salva aparece igual |

## Cenário 2 — 2 abas × envio

| Passo | Aba 1 | Aba 2 | Esperado |
| --- | --- | --- | --- |
| 1 | Abre `/orcamento` com a mesma seleção | Abre `/orcamento` com a mesma seleção | As duas mostram os mesmos itens |
| 2 | Altera a quantidade de um item | Observa | A aba 2 reflete a mudança ou avisa que a seleção mudou |
| 3 | Clica em enviar | Clica em enviar quase ao mesmo tempo | Um único pedido criado, ou dois protocolos distintos sem item duplicado ou perdido; nenhuma confirmação duplicada para o mesmo protocolo |
| 4 | Recarrega | Recarrega | Estado coerente com o que foi gravado |

## Template de registro (um por sessão)

| Campo | Valor |
| --- | --- |
| Código dos participantes | P1 (conta A), P2 (conta B) |
| Data | AAAA-MM-DD |
| Executor (login GitHub de quem conduziu) | `@login` |
| Ambiente | local / Preview (nunca produção) |
| Commit testado | SHA |

| Cenário / passo | Resultado (ok/falhou) | O que aconteceu | Protocolos envolvidos (só o número sintético) |
| --- | --- | --- | --- |
| 1.1 | | | |
| 2.3 | | | |

Toda falha vira item do backlog com o passo e o commit testado.
