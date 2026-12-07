# Métricas do funil — dicionário dos indicadores

Decisão D18, tomada em 01/12/2026 por delegação escrita do dono (`docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Os indicadores usam **só eventos que já existem** em `src/lib/analytics.ts` (tipos e propriedades permitidas). Nenhum evento novo, nenhuma meta numérica inventada.

## Indicadores

"Visitantes com X" = visitantes únicos que dispararam o evento X no período (o Vercel Web Analytics mostra *visitors* por evento). Os indicadores (a) e (e) usam visitantes, e não contagem de eventos, porque `product_saved` dispara uma vez por produto e `briefing_started` uma vez por visita à página de orçamento: dividir as contagens não daria uma taxa.

| Id | Indicador | Fórmula | Leitura |
| --- | --- | --- | --- |
| (a) | Conclusão do briefing | visitantes com `quote_submitted` ÷ visitantes com `briefing_started` | Quantos que abriram o orçamento chegaram a enviar |
| (b) | Falha de envio | `quote_submission_failed` ÷ (`quote_submitted` + `quote_submission_failed`), aberto por `reason` (`network`, `rate_limited`, `conflict`, `validation`, `timeout`, `unknown`) | Quanto das tentativas de envio falhou, e por quê |
| (c) | Busca sem resultado | `catalog_result_viewed` com `has_query=true` e `result_count=0` ÷ `catalog_result_viewed` com `has_query=true` | Quanto das buscas com texto termina vazia |
| (d) | Clareza (PF-54 / CA 010) | `feedback_answered` com `answer='sim'` ÷ `feedback_answered` | Quanto de quem respondeu achou o envio claro |
| (e) | Seleção → briefing | visitantes com `briefing_started` ÷ visitantes com `product_saved` | Quantos que salvaram produto abriram o orçamento |

Eventos de uso citados no roadmap (`docs/contexto/regras/manual/roadmap-produto-20261201.md`) como critério de reabertura: `comparison_changed`, `selection_shared`, `shared_selection_opened`.

## Indicadores do bloco 10 (N-200)

Todos usam eventos que já existem. **Valor atual: desconhecido** enquanto não houver linha de base — o painel da Vercel não é lido de forma programática (ver “Pré-condições”).

| Id | Indicador | Evento e fórmula | Meta |
| --- | --- | --- | --- |
| (f) | Retorno ao produto | visitantes com `navigation_return_used` com `destination` de produto ÷ visitantes com `product_viewed` | não piorar a linha de base |
| (g) | Profundidade de filtros antes do primeiro produto aberto | `filter_changed` por visita até o primeiro `product_viewed`, aberto por `dimension` | não piorar a linha de base |
| (h) | Tempo até o primeiro item | distribuição de `first_selection_made` por `elapsed_band` | não piorar a linha de base |
| (i) | Conclusão do briefing por etapa | `quote_validation_failed` por `field` ÷ `briefing_started` | reduzir o campo que mais trava |
| (j) | Rascunho que vira pedido | visitantes com `quote_submitted` que dispararam `quote_draft_resumed` ÷ visitantes com `quote_draft_resumed` | não piorar a linha de base |
| (k) | Fechamento de sobreposição pelo gesto de voltar | `overlay_closed` com `via='navigation'` ÷ todos os `overlay_closed`, aberto por `overlay` | observar; sem meta até a linha de base |

Em experimento ligado (`VITE_EXPERIMENTS_ENABLED=true`), todo evento de funil carrega `experiment_cohort` (`a`/`b`), sorteado de forma determinística pelo identificador local do visitante. Nenhum indicador acima deve ser comparado entre faixas antes de a linha de base existir.

## Linha de base e revisão

- **Linha de base:** os primeiros **28 dias completos** depois do deploy da guarda de "não rastrear" (Global Privacy Control e Do Not Track, decisão D18, lote de decisão `L20-analytics-gpc`). Essa guarda **ainda não existe** no código e depende da PR #316 (contrato de analytics). Atenção: a PR #326, cujo título termina em "(L20)", é outro lote (contratos dos POST públicos) e **não** inicia a contagem. Antes de a guarda estar em produção, nenhum número é linha de base.
- **Meta inicial:** não piorar a linha de base. Sem meta numérica até a linha de base existir.
- **Revisão manual mensal.** Não há alerta automático (não existe job nem acesso programático aos dados). Na revisão, anotar aqui toda queda **acima de 20%** sobre a linha de base, com período, indicador e valor.

### Registro das revisões

| Data da revisão | Período (28 dias) | Indicador | Linha de base | Valor | Queda > 20%? | Observação |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | Linha de base ainda não fechada |

## Pré-condições

- **Plano da Vercel:** Team/Pro, conforme `docs/PLANO_CORRECOES_50_ETAPAS_20260913.md` (Etapas 24 e 27, `vercel project inspect`) e os crons sub-diários de `vercel.json` (`*/15`, `*/5`, `*/30`), que o plano Hobby não aceita.
- **Web Analytics (e eventos customizados) ligado no projeto:** NÃO VERIFICADO. Depende do acesso à Vercel (C5: o token atual é recusado). Sem isso, os indicadores ficam sem dado.
- **GPC e Do Not Track: respeitados desde a guarda `src/lib/analyticsConsent.ts` (N-200).** Visitante com `globalPrivacyControl` ou `doNotTrack` (`1`/`yes`) não gera evento de funil nem erro de frontend, e a recusa feita na seção 5 de `/privacidade` fica guardada no navegador (`promo-brindes:analytics-opt-out:v1`). Como a guarda bloqueia o evento na origem, os indicadores abaixo medem só quem não recusou; números de antes da guarda e de depois não se comparam.
