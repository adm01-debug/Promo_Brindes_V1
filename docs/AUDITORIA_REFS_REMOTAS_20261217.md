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

## Complemento — 18/12/2026: `refs/arquivo`, `refs/backup` e tags, por conteúdo

A varredura de 17/12 cobriu as famílias acima. Faltava conferir por **conteúdo de arquivo**
(não por blob) as três famílias restantes, que são justamente onde trabalho descartado se
esconderia: `refs/arquivo/*` (resgates do vigia diário e de discos antigos), `refs/backup/*`
e as tags. Feito em 18/12, contra a `main` em `4d66acfc`.

### Método

Para cada ref, em vez de comparar blobs, comparar **caminhos**: arquivos que a ref
**adiciona** em relação ao seu `merge-base` com a `main`
(`git diff --diff-filter=A <base> <ref> -- src api shared e2e scripts site-supabase tests content`)
e que **não existem em nenhum lugar da árvore atual** (`git ls-tree -r origin/main`). Caminho
ausente da árvore inteira é o sinal mais forte de trabalho perdido, porque sobrevive ao
squash-merge, que reescreve o histórico e invalida tanto ancestralidade quanto hash de blob.

### Cobertura

| Família | Refs varridas |
| --- | --- |
| `refs/arquivo/*` | 380 |
| tags | 543 |
| `refs/backup/*` | 1 |
| **Total deste complemento** | **924** |

Somado às 254 refs `autosave` e 698 `refs/pull/*/head` conferidas pelo mesmo método, são
**1.876 refs remotas** verificadas por conteúdo.

### Achados: 9 caminhos, nenhum trabalho perdido

| Caminho ausente da `main` | Veredito |
| --- | --- |
| `src/components/OfflineBanner.tsx` / `.css` / `.test.tsx`, `src/lib/connection.ts` | substituídos por `src/lib/useOnlineStatus.ts` (consumido em `Layout.tsx`), já documentado acima |
| `src/lib/useCatalogContinuity.ts` / `.test.tsx` | substituídos por `src/lib/catalogInfinite.ts` + `src/lib/useCatalogPageState.ts` |
| `api/_lib/app-shell.generated.html` | arquivo gerado no build (`vercel.json`, `includeFiles`), não versionado de propósito |
| `tests/commercial-team-alerts.test.ts` | movido para `tests/api/commercial-team-alerts.test.ts`, que é **superconjunto estrito**: os 9 casos do arquivo antigo estão lá, mais 14 |
| `src/pages/QuotePage.test.tsx` | renomeado para `src/pages/QuotePage.context.test.tsx`, também superconjunto: os 4 casos (calendário comercial × 2, PF-41 ajustar e remover contexto) estão lá, e o de remover virou "sem abrir o editor (CA 040)" |

Os dois últimos não haviam aparecido em nenhuma auditoria anterior. Ambos conferidos caso a
caso, não por nome de arquivo: a funcionalidade da PF-41 (botões "Ajustar contexto" e
"Remover contexto") está no ar em `src/pages/QuotePage.tsx:869`.

**Conclusão:** nenhuma das 1.876 refs guarda trabalho de agente que não esteja na `main` ou
que não tenha sido substituído por versão equivalente ou melhor. O único trabalho realmente
perdido encontrado nesta rodada foi o commit órfão `15a161b4`
(`e2e/errors-progress.mobile.spec.ts` + a persistência de `categoryId` da Z-109), restaurado
na PR #713.

---

## Complemento — 18/12/2026, varredura por símbolo (a que faltava)

As rodadas anteriores, esta incluída, só perguntavam **"que arquivo novo sumiu?"** (`git diff
--diff-filter=A`). Isso deixa um buraco grande: uma função nova, um botão, uma coluna ou uma
regra acrescentada **dentro de um arquivo que já existia** passa batido. Foi nesse buraco que
estava o achado mais sério do dia.

### Método

Para cada commit de cada ref que não é ancestral da `main`, extrair do diff contra o
`merge-base` tudo o que foi **adicionado** e conferir, símbolo a símbolo, contra a árvore
inteira da `main` (`src api shared scripts site-supabase e2e tests content`). Duas passadas,
com conjuntos de padrões diferentes:

| Passada | O que procura | Commits | Símbolos | Ausentes da `main` |
| --- | --- | --- | --- | --- |
| B — declarações | `export function/const/type/interface/class`, `create function/table/view/policy/trigger/index`, `data-testid`, título de `describe`/`it`/`test` | 1.697 | 1.369 | 54 |
| C — padrões amplos | `add column`, `create policy "…"`, `create index`, `create trigger`, `create type`, `grant`, `trackFunnelEvent('…')`, `track('…')`, `VITE_*`, `FATORX_*`, `process.env.*`, `path: '…'`, `aria-label`, função interna não exportada | 1.718 | 2.772 | 61 |

Cobertura de refs: **1.893 refs / 1.036 commits distintos**, com todas as famílias baixadas —
`arq` 380, `autosave` 254, `bkp` 1, `pr` 702, `tags` 543, `heads` 8. As rodadas anteriores
tinham deixado **3 refs sem baixar**, e uma delas era justamente a do achado abaixo.

### O achado que o método antigo escondia

`refs/autosave/claude/feat-kit-ia-frase-261218-0210` — o agente de kit por uma frase
(Z-177/Z-178/Z-179), 1.301 linhas. O commit da branch tinha **só o back-end**;
`KitPrompt.tsx`, `KitIdentity.tsx`, a ligação em `KitBuilderPage.tsx` e as regras de
`kit-builder.css` existiam apenas dentro do snapshot de autosave `7bf67c17`, ou seja, fora de
qualquer commit. Resgatado na PR #718. (A PR #717, do próprio autor, apareceu depois, com o
mesmo conteúdo já commitado — ver a PR #718 para a comparação das duas.)

### Veredito dos 115 símbolos ausentes

Cada grupo foi verificado por agente dedicado, **lendo o código**, com uma segunda passada
tentando derrubar o veredito. Nenhum veredito de "ausente" sobreviveu à refutação.

- **22 grupos verificados** (15 na passada B, 7 na C): **todos** com o comportamento na `main`,
  na maioria das vezes com a função, o teste ou o rótulo **renomeado**, e várias vezes com a
  `main` mais avançada que o ref (prazo curto por produto em vez de mínimo fixo; data de
  desligamento da v1 fixa em vez de variável de ambiente; canônico do catálogo com `noindex`
  por recorte; `.ics` com VTIMEZONE e dobramento RFC 5545).
- **3 perdas reais, todas de cobertura de teste**, repostas na PR #719: histórico do radar
  (N-016), contexto de campanha no carrinho e origem da visualização (`has_query`, incluindo
  SKU exato).
- **4 sinais descartados de propósito**, registrados para ninguém tentar de novo:
  `contact_submitted` com canal de e-mail no fallback e erro cru da RPC (revertidos),
  `MINIMUM_PRODUCTION_BUSINESS_DAYS` e `occasionSocialImages` (substituídos por versão melhor).

### O que isto fecha

Com as duas passadas, as famílias de ref estão varridas **tanto por arquivo novo quanto por
símbolo acrescentado**. Quem for repetir esta auditoria: o ganho agora está em padrões que
estas duas passadas ainda não cobrem (texto de interface sem `aria-label`, mudança de valor
de constante, remoção de regra), não em mais refs.

## Complemento 2 — 18/12/2026: as três lacunas que o complemento anterior nomeou

O complemento acima fechou com uma lista do que ainda **não** estava coberto: "texto de
interface sem `aria-label`, mudança de valor de constante, remoção de regra". As três foram
varridas. Nenhuma depende de mais refs — as 1.893 já estavam buscadas; o que mudou foi o
padrão procurado dentro dos mesmos commits.

### Passada D — texto de interface

Extraiu toda string entre aspas e todo texto JSX de 18 a 90 caracteres acrescentado em `src/`
nos 1.718 commits que não são ancestrais da `main`, e conferiu cada um contra a árvore inteira
da `main`.

| Medida | Valor |
| --- | --- |
| Commits varridos | 1.718 |
| Linhas de texto extraídas | 43.279 |
| Textos únicos | 3.409 |
| **Ausentes da `main`** | **181** |

Dos 181, 33 são das duas branches que esta mesma sessão já resgatou (25 do agente de kit, 8 dos
testes do radar) e os demais caíram em 10 grupos, cada um verificado por um agente e depois
submetido a um agente que tentava **derrubar** o veredito:

| Grupo | O que era | Veredito |
| --- | --- | --- |
| I1 — vínculo de arquivos do briefing | Botão de nova tentativa quando o anexo privado não vinculou | **parcial — ver abaixo** |
| I2 — repetir briefing com catálogo mudado | Aviso de catálogo alterado e de quantidade ajustada | na main (`QuotePage.tsx:830`, redação D1) |
| I3 — sincronizar datas comemorativas | Aviso de falha ao promover o shortlist para a conta | na main (`useOccasionFavorites.ts:309`), com aviso extra de conta cheia |
| I4 — definir nova senha | Aviso de link vencido | na main, com link clicável e frases para senha repetida e fraca |
| I5 — FAQ de pedido mínimo | Duas perguntas do FAQ | na main, idênticas; a varredura acusou só por causa dos acentos |
| I6 — telefone com DDD | Erro inline exigindo DDD | na main, regra de 10 dígitos viva, frase reescrita |
| I7 — lista contínua do catálogo | Empilhar páginas no celular | obsoleto: sucedido pelo cursor (Z-061) |
| I8 — "Radar", "curadoria", rascunho de 24 h | Quatro rótulos | obsoleto: decisões D1, D2 e Z-107 (rascunho passou a 7 dias) |
| I9 — esqueleto da ficha de produto | Esqueleto cinza + aviso ao leitor de tela | na main, extraído para `ProductDetailSkeleton` |
| I10 — telemetria da landing de ideias | Uma visualização por tópico | na main, só o nome dos testes mudou |

**Faltando após a refutação: 1 (I1).**

### I1 — a `main` promete hoje uma ação que não existe

Quando o visitante anexa arquivo privado ao briefing e o vínculo falha, a tela de confirmação
mostra o aviso e manda: *"Abra a solicitação no histórico para vinculá-los novamente sem
reenviar o briefing"* (`src/pages/QuoteSentPage.tsx:84`). **No histórico não há essa ação.**
`attachMyBriefingAssetsToQuote` só é chamada no envio (`src/pages/QuotePage.tsx:600`), e nenhuma
tela de conta importa `src/lib/briefingAssets.ts`.

A ação existiu e foi removida, não movida: `git log -S'retryAssetAttachment' main` aponta
`b2209b18` (PR #495, "retorno único, confirmação em rota própria", N-014), cujo diff tirou
`async function retryAssetAttachment()` e o botão "Tentar vincular novamente". O refactor levou
o aviso para a rota nova, trocou a segunda frase de "Tente vinculá-los novamente" para "Abra a
solicitação no histórico" — e nunca construiu o destino. Sobrou CSS órfão do botão em
`src/styles.css` (`.sp-asset .text-button`, sem nenhum `.text-button` dentro de `.sp-asset`).
A auditoria de 20/11 registra a inversão: `docs/audits/planejado-x-implementado-20261120/10-reverificacao-29-11-pf-novo.md:1832` (NV-099) dava o botão como implementado.

**Corrigido na PR #720**, em branch própria (`claude/fix-revincular-anexo-261218-0520`), não
aqui: uma tarefa, uma branch. A ação volta para dentro do próprio aviso, que é onde o CSS
aprovado já a posicionava — por isso a correção não tem uma linha de CSS. O recibo passa a
guardar os ids do anexo (validados por forma, tamanho e teto, porque viram argumento de RPC
e vêm de armazenamento não confiável) e a confirmação refaz o vínculo com `claimHistory` +
`attachMyBriefingAssetsToQuote`, sem reenviar o briefing. O aviso ficou com três estados
honestos: com sessão e ids oferece a nova tentativa; com ids e sem sessão manda entrar; sem
ids não promete nada. Uma armadilha apareceu no caminho e está coberta por teste: responder
ao feedback gravava o retrato do primeiro render e desfazia um vínculo recém-feito.

### Passada E — valor de constante alterado

Procurou toda constante em maiúsculas recebendo número em `src api shared scripts site-supabase`
e comparou o valor com o da `main`.

| Medida | Valor |
| --- | --- |
| Refs varridos | 1.893 |
| Atribuições encontradas | 441 |
| Pares nome/valor únicos | 71 |
| Valor divergente da `main` | 1 |
| Constante inexistente na `main` | 1 |

Os dois foram conferidos e **nenhum é perda**:

- `TOTAL_TIME_BUDGET_MS` — branch `12_000`, `main` `11_000`. A PR #189 pôs 12 s; a PR #302
  (E-052) **baixou de propósito** para 11 s, com a conta escrita no próprio arquivo
  (`api/retention.ts:19`: 11 s + batimento 2 s + alerta 1 s = 14 s, sob o `maxDuration` de 15 s).
  A `main` tem o valor mais novo.
- `MINIMUM_PRODUCTION_BUSINESS_DAYS = 10` (pr/379) — removida por decisão do dono (ZD-11:
  prazo típico não aparece genérico, só por produto); a `main` calcula por produto em
  `src/lib/quoteBriefing.ts`.

### Passada F — regra de negócio acrescentada

Procurou restrição de validação acrescentada em `api shared site-supabase` (`.max(n)`,
`.min(n)`, `.length(n)`, `.regex(...)`, `check (...)`, `constraint ... check`, `not null`,
`unique (...)`): 336 ocorrências nos mesmos 1.893 refs, todas já presentes na `main` ou
pertencentes aos grupos resolvidos nas passadas B e C.

### Onde a auditoria está agora

Seis passadas: arquivo novo (A), símbolo declarado (B), padrão amplo (C), texto de interface
(D), valor de constante (E) e regra de validação (F). Das seis, só a D achou trabalho ainda
não incorporado, e um único item: o I1 acima. Para quem repetir esta auditoria: o ganho
restante não está em mais refs nem em mais padrões de diff — está em comparar **comportamento**,
rodando as telas, não o texto do código.
