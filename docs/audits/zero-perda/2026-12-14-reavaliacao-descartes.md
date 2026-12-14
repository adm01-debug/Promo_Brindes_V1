# Auditoria zero-perda: reavaliação do que foi descartado (14/12/2026)

Base: `main` `bee55c4418068464375c2a217f8881e54fefed04`. Clone principal deixou de ser
*shallow* (`git fetch --unshallow`, 777 commits) antes de qualquer medição — a primeira
varredura rodou sobre 326 commits e produziu 227 blobs "nunca vistos" que eram falso
positivo de histórico truncado.

## Método

1. `git fetch origin '+refs/pull/*/head:refs/pull/*/head'` → 611 refs `pull/N/head`.
2. Cada uma das **128 PRs fechadas** foi comparada com `origin/main` arquivo a arquivo.
3. Para arquivo cujo blob difere, cada linha `+` (com 8+ caracteres) foi procurada no
   conteúdo do mesmo caminho na `main` (`grep -Fqx`). Linha ausente = conteúdo nunca visto.
4. Todas as **305 etapas** do `docs/execucao/PLANO_Z_PROGRESSO.md` foram cruzadas com
   marcador `Z-NNN` em `src`, `api`, `scripts`, `e2e`, `migrations`.

## Resultado das 128 PRs fechadas

| Situação | Qtde |
| --- | --- |
| Todo o conteúdo já está na `main` (bytes idênticos) | 57 |
| Sobrou linha que a `main` não tem | 71 |
| PR sem ref recuperável | 0 |

As 71 restantes caem em três grupos:

- **Já entregues por outra PR** — as cadeias #589..#597 (Z-060..Z-069) e #601..#615
  (Z-071..Z-080) foram superadas pelas #598 (`d5338e55`, cadeia Z-060..Z-069) e #617
  (`238e2609`, trem Z-071..Z-080). Confirmado arquivo por arquivo: `catalogInfinite.ts`,
  `searchIntent.ts`, `blurhash.ts`, `feedClassic.ts`, `feedViews.ts`, `feedRanking.ts`,
  `feedPreload.ts`, `soundSession.ts`, `shareLanding.ts` e os specs `feed-*.mobile.spec.ts`
  vieram para a `main` nessas duas squashes. O que "sobra" nessas PRs são docs e linhas
  intermediárias (índice de planos, `PLANO_Z_PROGRESSO`, tetos de budget) que a `main`
  reescreveu depois.
- **Superadas por outra solução** — #589 criou `src/lib/useCatalogContinuity.ts(.test.tsx)`;
  a `main` resolveu o mesmo problema em `src/lib/catalogInfinite.ts` +
  `src/lib/useCatalogPageState.ts` (mesmo contrato de cursor, com teste). Veredito:
  obsoleta, conteúdo preservado na tag `arquivo/2026-12-14/claude-feat-z060-...`.
- **Bloqueadas pelo dono (regra 8)** — #523 (11 decisões + 3 migrations), #535/#540
  (DDL brand studio Z-239), #525 (workflow de release), #537/#538 (padrão Zod + rate
  limit, já na `main` via #577), #563 (duelo Z-127, já na `main` em `src/lib/duel.ts`),
  #565 (validador de cartões de tendência), #566 (agenda do ano seguinte — já na `main`
  em `src/lib/commemorativeDates.ts`), #569 (rascunho 7 dias — já na `main` em
  `src/lib/quoteDraft.ts`), #559 (docs de CI). Todas continuam abertas ou aguardando
  decisão; nenhuma foi apagada.

## Conteúdo encontrado fora da `main` e o que foi feito

| Arquivo / etapa | Achado | Ação |
| --- | --- | --- |
| `e2e/desktop-inalterado.spec.ts` (Z-078) | 110 linhas só na branch `z078` | PR **#623** |
| `src/lib/feedCurados.ts` + `content/curados.json` (Z-066) | curadoria dos 40 nunca aplicada | PR **#624** |
| `src/lib/useCatalogContinuity.ts` (Z-060) | superado por `catalogInfinite` | tag de arquivo, obsoleto |
| `.impeccable/hook.cache.json`, `supabase/.branches/_current_branch` | cache de ferramenta | não é código |
| 5 commits soltos de 20–22/11 | só remoções de `styles.css` e renomeio de 1 migration | já absorvidos |
| Z-241 `whiteToAlpha.ts`, Z-242 `palette.ts` | código existe, **nenhum importador** | registrado como pendência (abaixo) |

## Pendência real: Z-241/Z-242 são código morto

`src/lib/image/whiteToAlpha.ts` e `src/lib/image/palette.ts` (com testes, vindos da
#604/#605 no trem #617) não são importados por nenhuma tela. O fluxo de upload do logo
do estúdio (Z-240) é que os usa, e ele depende de Z-239, cuja DDL está na #535.
**Atualizado em 14/12/2026**: a DDL da Z-239 **já está aplicada em produção**. O PostgREST
do projeto do site (`xlzmclcjdncjfdrjxclt`) expõe 74 funções, entre elas
`increment_magazine_open()` e `revoke_my_brand_kit_consent()`, que só existem em
`site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql`; e o
`check_cron_heartbeats()` responde com dados vivos (último OK em 13/12/2026). Logo, o que
falta não é o banco: é a **tela** (Z-240..Z-242), pronta na PR #626 e travada por dois
testes que a própria tela quebrou (rota `/estudio` fora do mapa N-196 em
`src/lib/analytics.test.ts`, e foco do telefone em `QuotePage.context.test.tsx`).

## Etapas do plano Z com marcador no código e estado "planejada"

`Z-029`, `Z-107`, `Z-127`, `Z-239`, `Z-241`, `Z-242`, `Z-281`, `Z-227` têm evidência de
código na `main` mas ainda aparecem como `planejada` no progresso; `Z-055`, `Z-056`,
`Z-057`, `Z-058`, `Z-060`..`Z-066`, `Z-069`..`Z-077`, `Z-079`..`Z-081` aparecem como
"entregue na branch" com a PR já mergeada. A tabela de progresso ficou para trás do
código — corrigida nesta PR para o que a evidência prova.