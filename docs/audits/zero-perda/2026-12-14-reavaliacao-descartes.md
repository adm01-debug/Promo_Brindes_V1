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

## Pendência real: Z-241/Z-242 são código morto — **RESOLVIDA**

`src/lib/image/whiteToAlpha.ts` e `src/lib/image/palette.ts` (com testes, vindos da
#604/#605 no trem #617) não eram importados por nenhuma tela. O fluxo de upload do logo
do estúdio (Z-240) é que os usa, e ele depende de Z-239, cuja DDL está na #535.
**Atualizado em 14/12/2026**: a DDL da Z-239 **já está aplicada em produção**. O PostgREST
do projeto do site (`xlzmclcjdncjfdrjxclt`) expõe 74 funções, entre elas
`increment_magazine_open()` e `revoke_my_brand_kit_consent()`, que só existem em
`site-supabase/supabase/migrations/20261212000000_add_brand_studio_tables.sql`; e o
`check_cron_heartbeats()` responde com dados vivos (último OK em 13/12/2026).

**Atualizado em 14/12/2026 (segunda varredura, sessão `1f4928a2`)**: a tela existe e o
código deixou de ser morto. `src/lib/brandKit.ts:2-3` importa `extractPalette` e
`whiteToAlphaCanvas` (`:190` usa a correção de fundo), e `src/components/brand/LogoUpload.tsx:15`
importa `PaletteColor`; a rota `/estudio` está registrada em `src/App.tsx:221` e os dois
testes que a #626 derrubou passam: `npx vitest run src/lib/analytics.test.ts
src/pages/QuotePage.context.test.tsx src/pages/StudioPage.test.tsx src/lib/brandKit.test.ts`
→ 94/94. Nada aqui é pendência: o estúdio viaja nas PRs da pilha (base #630).

## Verificação repetida em 14/12/2026 (sessão `1f4928a2`): a varredura definitiva

Refiz a checagem com um método que não depende de `git cherry` nem de título de commit — **linha a
linha contra o HEAD de trabalho**. Para cada PR fechada sem merge e cada branch remota fora da
`main`: pego o diff contra a base comum, extraio as linhas adicionadas com 45+ caracteres em
`src/`, `api/`, `site-supabase/supabase`, `e2e`, `tests`, `content` (descartando imports, chaves e
comentários), monto o corpus de todos os arquivos de texto do HEAD e checo presença exata com
`grep -Fx`. Linha ausente = ou o código foi superado por outra implementação, ou é trabalho perdido.

**PRs fechadas sem merge: 106.** Resultado: nenhuma com trabalho perdido. O que aparece como
"ausente" cai sempre em uma destas cinco classes, todas conferidas abrindo o arquivo atual:

| Classe | Exemplo conferido | Conclusão |
| --- | --- | --- |
| registro gerado (`docs/INDICE_...`, tabelas de progresso) | #349, #390, #402 | regenerado com outro placar/commit |
| número de orçamento de performance | #491, #592, #626 | teto recalculado a cada entrega |
| refactor da mesma função | #602/#609 (`FeedReasonSheet` com `createPortal`), #593 (`applyCampaign`) | comportamento presente, mais limpo |
| evolução do texto (copy e LGPD) | #383/#399/#523 (bloco E-186 de controlador/encarregado/ANPD) | conteúdo maior e correto |
| substituição consciente | #535 (sobrecarga `cancel_ineligible_notification_backlog(uuid[],…)`) | a migration `20261212000000` usa o núcleo da função por pedido, com os guardas de envio incerto (linhas 283-284 e 482-493) |

Casos maiores, um a um: **#589/Z-060** (49 de 103 linhas) — a rolagem contínua do celular hoje é
`src/lib/catalogInfinite.ts` + `useCatalogPageState`, com `IntersectionObserver` em
`CatalogPage.tsx:99-111` e paginação numerada só quando a flag está desligada (`:140`);
`useCatalogContinuity` não existe mais. **#593/Z-063** (17 de 291) — `applyCampaign` está em
`CatalogPage.tsx:270` e o recorte em `:126`. **#535** (46 de 308) — migration no HEAD apaga as seis
tabelas do estúdio (`customer_brand_kits`, `customer_kits`, `customer_magazines`,
`customer_mockups`, `customer_moments`, `site_rate_limits`) e mantém `increment_magazine_open`.
**#372** (46 de 1096) — o único descarte real era um `console.log('DBCLICK', …)` de depuração, que
saiu; `quote-repeat-notice`, `quote-form__account-hint` e `useInitialSuccessScroll` estão na main.
**#485** (17 de 93) — `ReturnActions` e `BackLink` usados em 6 telas. **#390/E-154** (196 de 228) —
os `font-size` subiram (`.signal-strip p` foi a `0.8rem`) e `tests/ui/estilos-legibilidade.test.ts`
guarda a regra.

**Branches remotas: 45 não mergeadas.** 14 já são ancestrais do HEAD; das 31 restantes, 18 não têm
nenhuma linha ausente e 13 são a cadeia `claude/feat-z0xx`/`z240`, com 1 a 17 linhas ausentes cada
(exceto `z060`, acima), todas nas classes da tabela. Nada foi apagado nesta varredura: branches,
PRs e as tags `arquivo/2026-12-14/*` seguem no lugar.

- **`#566`, `#569`, `#563`** são citados como evidência no
  `docs/execucao/PLANO_Z_PROGRESSO.md` (linhas Z-227, Z-107, Z-127) apesar de
  estarem fechadas sem merge. Conferido byte a byte: os arquivos divergentes são
  versões **anteriores** do que a `main` já tem — `src/styles.css` (#563) traz 2
  linhas (`.progress-trail__sentence`, `.compare-tray__header-actions > button`)
  presentes em `:3061` e `:399-401`; `e2e/smoke.spec.ts` (#569) traz 1 teste
  (foco ao título depois de paginar, N-064) presente em `:2345`;
  `src/lib/storageKeys.ts` (#569) tem 0 linhas exclusivas; e o índice de
  execução é regenerado por script. Zero conteúdo exclusivo nas três.

- **Branches que existiam só no disco** (as únicas de toda a varredura): `claude/feat-z066-curados-feed-261214-1540`
  e `claude/chore-auditoria-prova-563-569-261214-0630`. O conteúdo da primeira já está **byte a byte** no HEAD
  (`md5sum` igual em `src/lib/feedCurados.ts`, `src/lib/catalog.ts`, `useFeedSource.ts` e `content/curados.json`);
  o da segunda é redundante com a `main` e a prova das #563/#569/#566 foi incorporada acima. As duas foram
  enviadas ao GitHub (`git push -u origin`) para que nada exista apenas em worktree.

Fechamento: **nenhum trabalho de agente perdido nas 106 PRs e 45 branches**. As pendências que
restam são de entrega, não de recuperação — a pilha sobre a #631 (DDL da Z-239) continua travando
o merge por regra 8.

## Etapas do plano Z com marcador no código e estado "planejada" — **CORRIGIDO**

`Z-029`, `Z-107`, `Z-127`, `Z-239`, `Z-241`, `Z-242`, `Z-281`, `Z-227` têm evidência de
código na `main` mas ainda aparecem como `planejada` no progresso; `Z-055`, `Z-056`,
`Z-057`, `Z-058`, `Z-060`..`Z-066`, `Z-069`..`Z-077`, `Z-079`..`Z-081` aparecem como
"entregue na branch" com a PR já mergeada. A tabela de progresso ficou para trás do
código — corrigida nesta PR para o que a evidência prova.

**Atualizado em 14/12/2026 (segunda varredura, sessão `1f4928a2`)**: conferido linha a linha
em `docs/execucao/PLANO_Z_PROGRESSO.md` — `Z-029` (linha 45, `#577`), `Z-107` (134, `#569`),
`Z-127` (154, `#563`), `Z-227` (254, `#566`), `Z-239` (266, `#541`), `Z-241` (268) e `Z-242`
(269, ambos `#626`) e `Z-281` (308, `#574`) já estão como **entregue**, com commit e
evidência. Nenhuma etapa com código segue marcada como `planejada`; a divergência abaixo
ficou registrada como corrigida.