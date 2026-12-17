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
