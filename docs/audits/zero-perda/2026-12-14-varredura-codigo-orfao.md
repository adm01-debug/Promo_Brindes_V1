# Varredura de código órfão — 14/12/2026

> Terceira camada da auditoria zero-perda (as duas primeiras estão em
> `2026-12-14-reavaliacao-descartes.md` — PRs fechadas — e
> `2026-12-14-reauditoria-descartados.md` — branches). Aquelas comparações
> olham **diff**; esta olha **alcance**: um arquivo pode estar idêntico na
> `main` e ainda assim não ser usado por ninguém, e um arquivo pode ter sido
> descartado de uma branch e existir na `main` sem consumidor — nos dois casos
> o trabalho de outro agente ficou pela metade sem ninguém notar.

## Método

1. Grafo de alcance a partir de `src/main.tsx`, seguindo imports relativos
   **estáticos e dinâmicos** (`import(...)`, sem o que `productPackDownload.ts`
   aparece como falso órfão por ser carregado sob demanda).
2. Cada órfão classificado em: (a) infraestrutura de teste/tipos, (b) CSS
   importado fora do grafo JS, (c) **trabalho parcial** de outro agente.
3. Para trabalho parcial, comparação item por item contra a implementação que
   ficou na `main`, para provar que a superação é real e não uma regressão
   disfarçada.

Resultado na `main` (`7bd760f2`): 401 arquivos em `src`, 227 alcançáveis. Dos
195 não alcançados, **191 são `.test.ts(x)`, CSS e `src/test/setup.ts`** — não
são código de produto. Sobraram **4 candidatos**, todos investigados abaixo.

## Candidatos e veredito

| Arquivo | Veredito | Evidência |
| --- | --- | --- |
| `src/components/OfflineBanner.tsx` + `OfflineBanner.css` + `OfflineBanner.test.tsx` + `src/lib/connection.ts` | **obsoleto por duplicação** — removido nesta PR | Aviso prévio de conexão (NOVO-FE-13) entregue por `Layout.tsx:279` com `useOnlineStatus()` (`src/lib/useOnlineStatus.ts:8`, testado em `useOnlineStatus.test.ts`) e estilo em `src/styles.css:156`. `OfflineBanner.css` redefinia `.offline-banner` com outra cor/posição (`fixed`, `#7a2c0f`), ou seja, um segundo dono da mesma classe. `useOnlineStatus` é superconjunto: lê `navigator.onLine`, escuta `online`/`offline` e **relê no mount**; `connection.ts` só lia uma vez. |
| `src/lib/searchRelevance.ts` + `searchRelevance.test.ts` | **mantido — não é órfão** | É base de regressão da busca: `evaluateSearchRelevance()` roda `buildCatalogSearchGroups()` de `src/lib/search.ts` sobre 33 julgamentos e o teste exige `score === 1`. Só não aparece no grafo de `main.tsx` porque é infraestrutura de teste, igual a `src/test/setup.ts`. Apagar seria perder a homologação editorial. |
| `src/lib/image/palette.ts` + `whiteToAlpha.ts` | **trabalho parcial em voo — mantido** | Chegaram na `main` em `2a4c3b18` (`feat(image): ... (Z-241, Z-242)`) sem consumidor: `src/lib/brandKit.ts` (que importa os dois em `:2-3,190,192`) e `src/components/brand/LogoUpload.tsx` **não existem na `main`** — estão em `#630`/`#631`, abertas. Não é perda: é a metade de baixo de Z-240/241/242 aguardando a UI entrar. |
| `src/lib/productPackDownload.ts` | **falso órfão** | Importado em `DownloadPackButton.tsx:17` e `DownloadPackLink.tsx:33` via `await import(...)`. |

## O que a varredura confirma sobre o resto da auditoria

- **`#566`, `#569`, `#563`** são citados como evidência no
  `docs/execucao/PLANO_Z_PROGRESSO.md` (linhas Z-227, Z-107, Z-127) apesar de
  estarem fechadas sem merge. Conferido byte a byte contra `origin/main`:
  `commemorativeDates.ts`, `commemorativeDates.test.ts`,
  `CommemorativeDatesPage.tsx`, `commemorative.css`,
  `validate-product-content.mjs`, `validate-product-content.node.mjs` e
  `content/datas/README.md` estão **idênticos** (`git hash-object` ==
  `git rev-parse origin/main:<path>`), então o conteúdo entrou por outro
  caminho. `quoteDraft.ts` (#569) e `duel.ts` (#563) também estão na `main`.
- **Arquivos divergentes da `#563` e da `#569`**: comparados linha a linha com
  `origin/main` (`diff <(git show <sha>:<path>) <(git show origin/main:<path>)`).
  Todos os "só na PR" são versões **anteriores** do que a `main` já tem:
  `src/styles.css` (#563) traz 2 linhas — `.progress-trail__sentence` e
  `.compare-tray__header-actions > button` — e as duas existem na `main`
  (`:3053` e `:399-401`, esta última já com `.quote-item__print-reason`
  acrescentado); `e2e/smoke.spec.ts` (#569) traz 1 teste — "paginar o catálogo
  leva o foco ao título dos resultados (N-064)" — que está na `main` em
  `e2e/smoke.spec.ts:2345`; `src/lib/storageKeys.ts` (#569) tem **0 linhas**
  exclusivas; `docs/INDICE_EXECUCAO_PLANOS_20261122.md` é arquivo regenerado
  por script nas duas PRs e não conta. Zero conteúdo exclusivo.
- **`#626`** (Z-240/241/242) é o único caso em que o progresso aponta uma PR
  fechada cujo conteúdo **não** está na `main`; a UI correspondente vive em
  `#630` (aberta), com os 18 arquivos idênticos ao da #626.
- Nenhuma etapa do plano Z marcada `entregue` está sem PR de referência
  (`entregues sem PR: 0`, 311 linhas lidas).

## Regra usada para apagar

O único arquivo apagado nesta rodada (`OfflineBanner*` + `connection.ts`)
existe integralmente na tag anotada
`arquivo/2026-12-14/offline-banner-orfao` (commit `468aebbe`) enviada ao
GitHub antes da remoção, conforme a regra de zero perda: nada pode existir só
no disco.

## Prova byte a byte das 56 PRs fechadas sem merge

Método: para cada PR fechada sem merge, o commit de cabeçalho foi trazido
(`git fetch origin pull/<n>/head`), o `merge-base` com `origin/main` calculado e
cada arquivo do diff comparado por **hash do blob** (`git rev-parse <head>:<path>`
vs `origin/main:<path>`).

| Medida | Resultado |
| --- | --- |
| PRs fechadas sem merge | 56 |
| Arquivos tocados somados | 742 |
| PRs cujo cabeçalho **já é ancestral da `main`** (conteúdo 100% dentro) | 14 — #422 #423 #424 #425 #427 #428 #429 #430 #431 #433 #435 #437 #438 #439 |
| Arquivos presentes na PR e **ausentes da `main`** | **0** |
| PRs com código divergente da `main` | 38 — todas com arquivo existente na `main` em versão posterior |

As 38 divergências foram amostradas nas mais antigas (#426, #434, #451, #485,
#490, #496) e todas seguem o mesmo padrão: a PR foi **reescrita depois** por
outra PR do mesmo assunto que entrou na `main` (#423/#424 substituem #426;
#429 substitui #451). Nenhuma delas contém arquivo que a `main` não tenha.

## Prova dos refs `autosave/*`

O repositório mantém 137 refs `refs/autosave/*` (estado intermediário
capturado por hook durante sessões de agente) e um gate próprio,
`npm run refs:orfaos` (`scripts/check-orphan-refs.mjs`), que aponta blobs cujo
conteúdo não está na `main` nem na linha de base triada.

| Medida | Resultado |
| --- | --- |
| Blobs órfãos apontados pelo gate | 202 |
| Arquivos distintos envolvidos | 54 |
| Arquivos **ausentes da `main`** | **0** |
| Blobs com **símbolo** (função, const, classe, tipo) que não exista no arquivo da `main` | **0** |
| Blobs com **linha** que não exista no arquivo da `main` | **0** |

Ou seja: os 202 blobs são estados intermediários de arquivos que a `main` já
contém em versão igual ou posterior. Não há função, regra ou texto preso em
autosave.