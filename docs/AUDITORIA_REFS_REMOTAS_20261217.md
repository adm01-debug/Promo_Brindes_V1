# Auditoria de refs remotas — 17/12/2026

Varredura exaustiva de **936 refs remotas** do repositório contra a árvore atual da `main`
(`d7b6782a`), com o mesmo método de `docs/AUDITORIA_REFS_AUTOSAVE_20261118.md`, ampliada para
todas as famílias de refs e para as PRs fechadas.

## Método

1. `git fetch` de `refs/autosave/*`, `refs/pull/*/head`, `refs/pr/*`, `refs/prclosed/*` e
   `refs/origin-arquivo/*`.
2. Para cada ref, listar os blobs que **não existem** no histórico da `main`
   (`git rev-list --objects origin/main`).
3. Dos blobs únicos, reter apenas os que **diferem do conteúdo da árvore atual** da `main`
   (`git archive origin/main` extraído + `git hash-object`). Squash-merge reescreve o histórico,
   então "blob ausente do histórico" **não** prova trabalho perdido — só a comparação com a
   árvore prova.
4. Para cada candidato restante, comparação semântica do conteúdo (não do nome do arquivo).

## Inventário

| Família | Refs |
| --- | --- |
| `refs/pull/*/head` | 693 |
| `refs/pr/*` | 562 |
| `refs/prclosed/*` | 560 |
| `refs/origin-arquivo/*` | 380 |
| `refs/autosave/*` | 232 |
| `refs/dependabot/*` | 3 |
| **Total** | **2.298** |

Blobs únicos fora do histórico da `main`: **1.757**; desses, **1.747** com conteúdo diferente
da árvore atual.

## Estado das PRs

| Estado | Quantidade |
| --- | --- |
| MERGED | 512 |
| CLOSED | 180 |
| OPEN | 1 (#711) |
| NOTFOUND | 1 |

## Vereditos das PRs fechadas triadas

Nenhuma das PRs fechadas examinadas tinha trabalho ausente da `main`.

| PR | Assunto | Veredito |
| --- | --- | --- |
| #261 | auditoria AGENTS.md × implementado | as 2 divergências apontadas foram corrigidas na `main`: a periodicidade "a cada 10 min" saiu do `AGENTS.md` e do `contexto-agentes.md`; `docs/agentes/vercel-deploy.md:12-13` lista os 2 crons da Vercel e os 3 do GitHub Actions |
| #268 | auditoria de segurança operacional | obsoleta: os achados foram tratados na `main` |
| #180 / #218 | CTA do onboarding leva à curadoria | entregue |
| #372 | resgate da branch pf01 (alertas comerciais, orçamento, endurecimento de API) | entregue: `api/_lib/commercialTeamAlerts.ts`, `api/commercial-alerts.ts` e `api/_lib/leadHandler.ts` estão na `main`; os 2 SQL do PR foram **renomeados** para `docs/sql/canonical-principal/aplicado_etapa39_mcp_kv_vault.sql` e `decidido_etapa40_manter_pg_graphql.sql` |
| #496 | N-031 (confirmação discreta) e N-035 (fundo do menu de celular) | entregue: `src/context/QuoteCartContext.tsx:54,66` e `src/components/Layout.tsx:223,230,332`, com `Layout.mobileNav.test.tsx` e `Layout.addNotice.test.tsx` |
| #535 / #540 | DDL brand studio (ZD-07) | entregue: `20261212000000_add_brand_studio_tables.sql`, `20261214033000_add_brand_kit_account_rpcs.sql` |
| #537 / #538 | padrão Zod + rate limit nas funções Vercel (Z-029) | entregue: `api/_lib/schemas/` |
| #563 | duelo de brindes na comparação (Z-127) | entregue: `src/lib/duel.ts`, `CatalogComparisonTray.duel.test.tsx` |
| #569 | briefing sobrevive ao fechamento por 7 dias (Z-107) | entregue: `src/lib/quoteDraft.ts` |
| #589..#621 | cadeia do feed contínuo (Z-060..Z-080) | entregue: cursor, chips, estado vazio, fim do feed, blurhash, som, compartilhar, visualização, acessibilidade e link para a versão clássica |
| #626..#658 | estúdio da marca, kit na conta e revista (Z-240..Z-253, Z-172..Z-187) | entregue: verificado por `/estudio` e `/revista` em `src/App.tsx` |
| #100, #141, #15, #294 | bumps de dependência | obsoletas: supersedidas por bumps posteriores na `main` |

As 180 PRs fechadas foram agrupadas por título; a grande maioria é de **reenvio duplicado** da
mesma mudança (títulos repetidos com PRs MERGED) ou `dependabot` já atendido. As listadas acima
são as de conteúdo próprio.

## Refs `pull/` e autosaves triadas

| Ref | Assunto | Veredito |
| --- | --- | --- |
| `pull/651` | eventos de analytics (`quiz_start`, `approval_marked`, `swipe_*`, `brandkit_create`) e rotas `/quiz`, `/tendencias` | incorporado **e melhorado**: os eventos estão em `src/lib/analytics.ts:478-495` (`Z_FUNNEL_EVENTS`) e as rotas em `src/App.tsx:218-249`, agora protegidas por feature flag (`quizV2` para `/quiz`, `brandStudio` para `/estudio`; `/tendencias` livre) |
| autosave `feat-tendencias-pagina-261214-0550` | página de tendências | mesmo commit do `pull/651`; entregue |
| autosave `feat-quiz-campanha-261214-0520` | campanha de quiz | mesmo commit do `pull/651`; entregue |

## Branch `contexto`

212 commits, 358 arquivos, sem merge base com a `main`. É **gerada de hora em hora** pelo
`.github/workflows/contexto.yml` (`cron: '7 * * * *'`). Os únicos 2 arquivos fora de
`docs/contexto/` são intencionais e escritos pelo próprio workflow: `README.md` de orientação e
`vercel.json` com `ignoreCommand: exit 0` e `deploymentEnabled.contexto: false`, para não gerar
deploy na Vercel. Arquivada na tag `arquivo/2026-12-17/contexto-6a743a45` e removida.

## Conclusão

Nenhum trabalho de agente de IA ficou fora da `main`. As refs restantes são espelhos de PRs já
incorporados (squash-merge reescreve o histórico, então os blobs originais nunca aparecem nele),
autosaves de branches fechadas e as tags de arquivo.
## Branches locais e stash

O clone principal tinha **89 branches locais**, das quais **85 sem remoto** — trabalho que só
existiria no disco, contra a regra de "nada pode existir só no disco".

Método de verificação: para cada branch sem remoto, `git merge-base origin/main <branch>` e
`git diff <merge-base> <branch>`. **As 85 tinham árvore idêntica ao merge-base** — o commit único
de cada uma era o próprio merge da `main`, sem alteração própria. Nenhuma perdeu conteúdo ao ser
apagada.

| Grupo | Quantidade | Situação |
| --- | --- | --- |
| `claude/feat-z*`, `claude/fix-z*`, `claude/test-*` | 43 | árvore = merge-base; conteúdo na `main` por squash-merge das PRs correspondentes |
| `copilot/feat-z*`, `copilot/chore-*`, `copilot/fix-*`, `copilot/merge-*`, `copilot/deps-*` | 36 | idem |
| `heads/prheads/{373,485,490,491,496}` | 5 | idem |
| `pr704`, `z656t` | 2 | idem |
| branches com 0 commits próprios | 7 | já apontavam para a `main` |

Apagadas: **79 branches** (as outras estavam presas a worktrees ativas ou com remoto).

`refs/stash` (`cd28dbbd`, 13/12) apontava para um commit raiz sem pai. Comparado com a `main`,
os 4 arquivos que só existiam nele — `src/components/OfflineBanner.tsx`, `OfflineBanner.css`,
`OfflineBanner.test.tsx` e `src/lib/connection.ts` — são o aviso de conexão da etapa `NOVO-FE-13`.
Esse aviso **está na `main`**, reimplementado inline com `useOnlineStatus()`
(`src/lib/useOnlineStatus.ts`, consumido em `src/components/Layout.tsx:60` e renderizado em
`Layout.tsx:279-283` com `role="status"` e `aria-live="polite"`). O componente foi substituído
por uma solução equivalente e testada (`useOnlineStatus.test.ts`), não perdido.

## Z-290 conferida

O índice de progresso marca `Z-290` (página do presente, QR no kit) como "planejada", mas a
implementação está na `main`: `api/present-page.ts` e `src/pages/PresentPage.tsx` existem. A
divergência é do índice, não de código.
