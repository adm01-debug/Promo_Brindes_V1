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