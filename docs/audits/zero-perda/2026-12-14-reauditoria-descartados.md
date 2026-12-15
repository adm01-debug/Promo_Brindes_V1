# Reauditoria dos descartados — 2026-12-14

Objetivo do dono: provar, branch por branch, que nenhum trabalho de agente anterior — total ou parcial —
ficou fora da `main` ou do trem da PR #617 por decisão minha. Método e veredito abaixo.

## Método

Para cada branch viva (`claude/*`, 24 no total, `contexto` excluída por ser somente leitura):

1. `merge-base` com `origin/main` e lista de arquivos alterados com detecção de rename (`-M`).
2. **Arquivos adicionados** (`--diff-filter=A`) — o artefato que a branch trouxe ao mundo — conferido um a um
   com `git cat-file -e` contra `origin/main` e contra `origin/claude/test-trem-feed-261213-2300`.
3. **Linhas exclusivas**: cada linha não vazia do arquivo na branch comparada com a união das linhas do mesmo
   caminho na `main` e no trem. Sinalização por linha é indício, não prova: versão intermediária de documento
   de progresso, número de orçamento recalibrado depois ou trecho reescrito aparecem como "ausente".
4. Para toda linha sinalizada, leitura do conteúdo na `main` para decidir entre **superada**, **incorporada com
   outra implementação** ou **perdida**.

## Veredito

| Branch | Arquivos | Artefatos adicionados ausentes | Situação |
| --- | --- | --- | --- |
| `feat-z060-catalogo-rolagem` | 16 | `src/lib/useCatalogContinuity.ts` e o teste | rascunho **superado** item a item (ver abaixo) |
| `feat-z061-cursor-catalogo` | 18 | nenhum | incorporada |
| `feat-z062-chips-filtro` | 20 | nenhum | incorporada |
| `feat-z063-busca-intencao` | 24 | nenhum | incorporada (`rankIntentPhrases` na `main`) |
| `feat-z064-estado-vazio-inteligente` | 30 | nenhum | incorporada |
| `feat-z065-fim-feed-saida` | 34 | nenhum | incorporada (`ideaFeedItem`/`kitFeedItem` na `main`) |
| `feat-z066-curados-validacao` | 36 | nenhum | incorporada |
| `feat-z069-blurhash` | 47 | nenhum | incorporada |
| `feat-z070-preload-feed` | 53 | nenhum | incorporada — os 53 arquivos batem byte a byte com a `main` |
| `feat-z071-som-do-feed` (2 branches) | 55 / 8 | nenhum | incorporada |
| `feat-z072-compartilhar-feed` | 71 | nenhum | incorporada |
| `feat-z072-share-origem` | 11 | nenhum | incorporada |
| `feat-z073-074-item-guardado` | 20 | nenhum | incorporada |
| `feat-z075-visualizacao-feed` | 9 | nenhum | incorporada |
| `feat-z076-a11y-feed` | 5 | nenhum | incorporada |
| `feat-z079-falha-feed` | 10 | nenhum | incorporada |
| `feat-z080-classico` | 15 | nenhum | incorporada |
| `fix-budget-js` | 1 | nenhum | incorporada |
| `infra-release-smoke-log` | 1 | nenhum | incorporada com outra forma (`> arquivo 2>&1` + `upload-artifact`, `release.yml:258,316,323,382-388`) |
| `infra-teto-entrada-brotli` | 1 | nenhum | decisão `entryBrotli 92 → 94` está no trem; números antigos superados |
| `chore-codeql-achados` | 1 | nenhum | `main` já busca o endereço com regex escapado (`site-origin-unico.node.mjs:27`); variante `grep -F` segue no PR #616 aberto |
| `docs-ci-perimetro-real` | 5 | nenhum | documentação de `strict=false` segue no PR #612 aberto |
| `docs-strict-off` | 4 | nenhum | idem |

## Z-060: por que o rascunho não volta

`useCatalogContinuity.ts` empilhava as páginas de `?pagina=N` já abertas para a grade não perder o que a pessoa
viu. A Z-061 trocou a paginação numerada por acumulação com cursor — a mesma tarefa, melhor resolvida:

1. **Empilhar sem repetir** — `useCatalogContinuity` deduplicava por `product.id`; `appendCatalogPage`
   (`src/lib/catalogRanking.ts:153-162`) faz exatamente isso, com o mesmo critério.
2. **Separar recorte de posição** — o rascunho usava `queryKey` sem `pagina`; `useCatalogInfinite` usa
   `JSON.stringify({ ...query, pageSize })` e reinicia o estado quando a chave muda (`catalogInfinite.ts:56`).
3. **Estado vazio sem mentir** — o rascunho expunha `pageCount`; o hook atual expõe `total`, `hasMore` e
   `loading`, que a tela usa em `CatalogPage.tsx:267-289`.
4. **URL como fonte da verdade** — mantida onde faz sentido: no desktop a paginação numerada continua
   (`CatalogPage.tsx:289`), no celular a flag `catalogoContinuo` (`CatalogPage.tsx:35`) liga a rolagem
   contínua. A cobertura do comportamento vive em `e2e/catalog-continuo.spec.ts`.

Reintroduzir o hook criaria código morto (ninguém importa) e um teste de um componente que a tela não usa.

## Linhas sinalizadas que não são perda

- `docs/INDICE_EXECUCAO_PLANOS_20261122.md` e `docs/execucao/PLANO_Z_PROGRESSO.md`: versões intermediárias da
  linha do tempo, reescritas a cada etapa do trem.
- `scripts/check-performance-budget.mjs` e `tests/check-performance-budget.node.mjs`: números de orçamento de
  cada recalibração; a `main` está em `javascriptBrotli 365` e o trem em `entryBrotli 94`.
- `src/components/feed/FeedItemActions.tsx`: a linha `{reasonFor && <FeedReasonSheet .../>}` foi para
  `createPortal(..., document.body)` na Z-081 — mesma folha, camada correta.
- `src/lib/analytics.test.ts`: o `toHaveLength(47)` fixo virou `toHaveLength(Z_FUNNEL_EVENTS.length)`, que não
  fica vermelho quando o mapa de eventos cresce.

## Preservação permanente

24 tags `arquivo/2026-12-14/claude-<slug>` criadas apontando para o topo de cada branch e enviadas ao GitHub
(`git ls-remote --tags | grep arquivo/2026-12-14` = 48 refs, 24 tags anotadas). Nenhuma branch desta auditoria
pode ser apagada sem que o conteúdo continue alcançável pelas tags.