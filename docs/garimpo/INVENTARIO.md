# Garimpo de trabalho descartado — Promo_Brindes_V1

Ordem do dono de 30/12/2026. Metodo: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`.
Promo_Brindes_V1 esta na **onda 2**. Este arquivo e a fase 1 (inventario, so leitura).

## Contagem por fonte

| Fonte | Varridos | Itens |
|---|---|---|
| F1 Entregas (PRs fechadas sem juntar) | pendente | — |
| F2 Git (ramos remotos) | **21** | 21 |
| F2 Git (refs/arquivo) | **1634** | a varrer |
| F2 Git (refs/pull) | **842** | a varrer |
| F2 Git (stash) | **3** | 3 |
| F2 Git (worktrees) | **33** | 33 |
| F3 Apagado (`--diff-filter=D`) | a varrer | 5 checados |
| F4 Desligado (TODO/"em breve") | **5** | 5 |
| F5 Banco | pendente | — |
| F6 Planejado | pendente | — |

## Itens com veredito

| ID | Fonte | Origem | O que faz | Veredito | Evidencia | Destino |
|---|---|---|---|---|---|---|
| G001 | F2 | `origin/claude/chore-crons-nao-travam-a-fila-271227-1730` | crons fora do minuto zero e guarda de fila | **A** | crons identicos a `main` (`2-59/10`, `4-59/20`, `3,33`); comentario GUARD ja na `main` | nada a fazer |
| G002 | F2 | `origin/claude/fix-vigia-acompanha-novos-intervalos-271227-1830` | vigia acompanha os intervalos novos dos crons | **A** | `main` tem `20261229090000_vigia_acompanha_novos_intervalos.sql` com a mesma funcao e janelas (retention 12h30+180, notifications 20min+30, commercial-alerts 10min+20) | nada a fazer |
| G003 | F3 | `src/components/OfflineBanner.tsx`, `src/lib/connection.ts` (apagados em `6bbde94d4`, PR #638) | aviso de conexao perdida | **B** | `src/lib/useOnlineStatus.ts` + `src/lib/chunkFailure.ts` fazem o mesmo; PR #638 registrou como "aviso de conexao duplicado" | nada a fazer |
| G004 | F3 | `public/hero-preload.js` (apagado em `2bd5a0992`) | pre-carrega a imagem do hero por script | **B** | `index.html:33-35` faz preload nativo com `imagesrcset` do `hero-gen-z-v2` | nada a fazer |
| G005 | F3 | `public/brand/promo-brindes-logo-v1-360.webp` (apagado em `16b15f3b1`) | logo 360px da marca v1 | **B** | `public/brand/promo-brindes-logo-v2-400.webp` e `-800.webp` substituem a v1 | nada a fazer |
| G006 | F2 stash | `stash@{0}` (27/12) | rebase do indice de planos (`9a75e5b9a` -> `65731a0fd`) | **B** | so a linha "Gerado por" do arquivo gerado, que `npm run planos:indice` reescreve; nada de codigo | regerar, nao aplicar |
| G007 | F2 stash | `stash@{1}` (27/12, "wip-outro-chat") | 8 arquivos listados com 0 insercoes e 0 exclusoes | **E** | `git stash show -p` devolveu **0 linhas reais**: so mudanca de modo de arquivo. Nao ha conteudo | nada a recuperar |
| G008 | F2 stash | `stash@{2}` (13/12, `z069-blurhash`) | blurhash no feed, media.css, types, catalog | **A** | a `main` tem `src/components/media/BlurImage.tsx`, `scripts/generate-blurhashes.mjs` e 6 renderizadores usando blurhash; Z-069 consta entregue no indice | nada a fazer |
| G009 | F2/F4 | `origin/claude/chore-cross-browser-estavel-281228-1650` (PR #850) | separa Firefox (bloqueante) de WebKit (informativo), da porta propria a cada passo e libera o `vite:command-lock` | **C** | a `main` hoje (`quality.yml:217`) roda `npm run test:e2e:cross-browser` num passo unico = Firefox+WebKit no mesmo preview. Os runs 52372730215, 52384493355, 52397471978 e 52565151852 morreram com `Found another Vite preview process`; os comentarios da branch documentam os quatro. `scripts/liberar-preview-e2e.sh/.mjs` existem **so** na branch, `test:e2e:cross-firefox` tambem | terminar em ramo proprio (a branch e de outro agente) |

---

## F1 — entregas fechadas sem juntar (PRs)

Método de prova: `git fetch refs/pull/*/head` + `git merge-tree --write-tree origin/main <ref>`.
Depois, para cada arquivo da árvore resultante, comparação **blob a blob** com `origin/main`
(`git rev-parse origin/main:$f` × `git rev-parse $t:$f`). Veredito **B** = sucessor já vivo na main.

Para PRs cujo ramo ainda existe, a prova é direta: `git diff origin/main:$f origin/pr/N:$f`
tem de dar **0 linhas** em todos os arquivos.

| Item | Fonte | Entrega | Veredito | Evidência |
| --- | --- | --- | --- | --- |
| G010 | F1 | #767 momentReminder recebe data de referência | B | correção aplicada por outro caminho; `src/lib/momentReminder.ts` na main já recebe a data de referência |
| G011 | F1 | #768 corrige estrutura da tabela e status de Z-223/Z-284 | B | só documentação; `docs/execucao/PLANO_Z_PROGRESSO.md` na main já traz a estrutura corrigida |
| G012 | F1 | #759 bump typescript 6.0.3 → 7.0.2 | B | #846 (dependabot) mantém o mesmo bump aberto; nada se perde |
| G013 | F1 | #758 bump grupo npm minor/patch (8 updates) | B | dependências superadas pela main; nenhuma versão ficou para trás |
| G014 | F1 | #785 e #752 e #797 — quatro migrations da regra 8 | A | contém `site-supabase/supabase/migrations/*.sql` exclusivos do ramo; **trabalho real não incorporado** (regra 8: precisa de decisão do dono) |
| G015 | F1 | #839 lembrete de primeira resposta em 4 h úteis | B | `pedidosParados.ts`, `eventosVigia.ts`, `operationalAlerts.ts`, `cron-watchdog.ts`, `gerar-indice-etapas.mjs` e `site-database.types.ts` são **blob a blob idênticos** à main; o SLA de 4 h úteis já roda (`pedidosParados.ts:31,41`) |
| G016 | F1 | #856 janelas do heartbeat acompanham os crons reais | B | 0 arquivos exclusivos e 0 linhas diferentes contra a main |
| G017 | F1 | #842 janela esperada dos crons acompanha a frequência | B | idem: 0 exclusivos, 0 linhas diferentes |
| G018 | F1 | #841 crons do site param de ocupar toda a fila do Actions | B | idem |
| G019 | F1 | #852 espera de asserção sobe para 15 s no e2e | B | idem |
| G020 | F1 | #804 aprovação chega ao vendedor com o briefing (Z-) | B | idem: os 20 arquivos são iguais à main |
| G021 | F1 | #798 link de aprovação guarda quem respondeu (Z-216/Z-217) | B | idem: os 30 arquivos são iguais à main |
| G022 | F1 | #821 título do "combina com" deixa de prometer comportamento | B | idem |
| G023 | F1 | #817 /estudio, convite da campanha e ver com minha marca | B | idem |
| G024 | F1 | #816 devolve acentos e o texto do botão de prévia | B | 0 arquivos fora da main: já incorporada |
| G025 | F1 | #814 lote de etapas Z construíveis, rebasado (#807) | B | idem |
| G026 | F1 | #813 defeitos visíveis das telas do plano Z | B | idem |
| G027 | F1 | #810 achados na conferência das telas do plano Z | B | idem |
| G028 | F1 | #807 lote de etapas sem dependência do dono (Z-051/Z-134/Z-142) | B | idem |
| G029 | F1 | #867 o comercial é avisado do que espera decisão (E262) | A | **perda real**: `api/_lib/vigiaDoComercial.ts` e a migration `20261230113000_vigia_do_comercial.sql` não existiam na main. Recuperado em `#876` |
| G030 | F1 | #850 preview único no cross-browser | A | **perda real**: `scripts/liberar-preview-e2e.mjs/.sh` só existiam no ramo. Recuperado em `#875` |

## F2 — Git

| Item | Fonte | Entrega | Veredito | Evidência |
| --- | --- | --- | --- | --- |
| G031 | F2 | `stash@{0}` 27/12 — linha "Gerado por" do índice | B | conteúdo já refeito na main; só uma linha de índice |
| G032 | F2 | `stash@{1}` 27/12 — 0 linhas reais | E | apenas mudanças de modo de arquivo, nenhum conteúdo |
| G033 | F2 | `stash@{2}` 13/12 z069-blurhash | A | já incorporado: `BlurImage.tsx`, `generate-blurhashes.mjs` e 6 renderizadores na main |
| G034 | F2 | 1634 `refs/arquivo/*` + 842 `refs/pull/*` | A | arquivo intacto por ordem do dono; `refs/pull/*` foi varrido (ver G010–G030). `refs/arquivo/*` fica para a segunda varredura |

## F3 — arquivos apagados na história e ausentes hoje

Fonte da lista: `git log origin/main --diff-filter=D --name-only -- src supabase api server apps packages`,
menos o que existe hoje, menos `*.snap`/`*.lock`/`*types.ts` (= 7 arquivos). Todos auditados.

| Item | Fonte | Entrega | Veredito | Evidência |
| --- | --- | --- | --- | --- |
| G035 | F3 | `src/components/OfflineBanner.tsx` | B | #638 removeu o aviso duplicado; substituto `useOnlineStatus.ts` + `chunkFailure.ts` |
| G036 | F3 | `src/lib/connection.ts` | B | mesmo substituto de G035 |
| G037 | F3 | `src/components/OfflineBanner.test.tsx` | B | teste do componente removido em #638 |
| G038 | F3 | `src/components/OfflineBanner.css` | B | estilos migraram para `src/styles.css` (usados por `Layout.tsx`) |
| G039 | F3 | `public/hero-preload.js` | B | preload nativo em `index.html:33-35` |
| G040 | F3 | `promo-brindes-logo-v1-360.webp` | B | substituído por `logo-v2-400.webp` / `logo-v2-800.webp` |
| G041 | F3 | `api/lead-requests.test.ts` | B | **movido** para `tests/api/lead-requests.test.ts`, ampliado de 8 para 44 testes; zero descrições perdidas |
| G042 | F3 | `api/sitemap.test.ts` | B | **movido** para `tests/api/sitemap.test.ts`, ampliado de 5 para 12 testes; zero descrições perdidas |
| G043 | F3 | `supabase/migrations/20260908_190000_create_site_products_public_contract.sql` | B | pasta antiga; o mesmo contrato vive em `site-supabase/supabase/migrations/` |

## F4 — funcionalidade desligada ("em breve", skip, TODO)

| Item | Fonte | Entrega | Veredito | Evidência |
| --- | --- | --- | --- | --- |
| G044 | F4 | 5 ocorrências de "em breve" | B | são mensagens de erro legítimas, não telas desligadas |
| G045 | F4 | 62 `test.skip` | B | todos condicionais, com motivo declarado; nenhum `.only` |
| G046 | F4 | `/escolher` desligado (Z-206) | B | **não é bug**: `ApprovalPage.tsx:188-189` desvia para `/montar-kit`. Fonte única de flag em `shared/flagRoutes.ts` |

## F6 — planejado

| Item | Fonte | Entrega | Veredito | Evidência |
| --- | --- | --- | --- | --- |
| G047 | F6 | Plano Z: 300 etapas | B | **228 entregues, 72 pendentes** (15 parciais, 57 planejadas) em `docs/execucao/PLANO_Z_PROGRESSO.md` |
| G048 | F6 | Z-025 fichas com SEO | B | **já resolvido**: 40 de 40 fichas têm `seo`; o progresso estava desatualizado |
| G049 | F6 | Z-144 vídeo/foto/tamanho na mão/texturas | C | **lacuna de mídia, não de código**: componentes existem e estão ligados (`ProductPage.tsx:305-322`) e degradam com segurança (`SizeInHand.tsx:16`, `TextureCloseups.tsx:15` fazem `return null`). 0 de 40 fichas têm `videoUso`/`tamanhoNaMao`/`texturas`; depende de gravar o material |
| G050 | F6 | 57 etapas planejadas | C | dependem de pessoas (5 analistas, 14 dias de tráfego) ou de ligar flags (`shared/flagRoutes.ts`) |

## F5 — banco

| Item | Fonte | Entrega | Veredito | Evidência |
| --- | --- | --- | --- | --- |
| G051 | F5 | código chama tabela/coluna inexistente e vice-versa | NÃO VERIFICADO | exige banco de teste `pg-descartavel`; sem ele não há prova. Próxima varredura |

---

## F1 — entregas fechadas sem juntar (PRs)

Metodo de prova: `git fetch refs/pull/*/head` + `git merge-tree --write-tree origin/main <ref>`.
Depois, para cada arquivo da arvore resultante, comparacao **blob a blob** com `origin/main`.
Veredito **B** = sucessor ja vivo na main. Para ramos ainda existentes a prova e direta:
`git diff origin/main:$f origin/pr/N:$f` tem de dar **0 linhas** em todos os arquivos.

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G010 | F1 | #767 momentReminder recebe data de referencia | B | correcao ja viva na main |
| G011 | F1 | #768 estrutura da tabela e status de Z-223/Z-284 | B | so documentacao; main ja traz a estrutura corrigida |
| G012 | F1 | #759 bump typescript 6.0.3 -> 7.0.2 | B | #846 mantem o mesmo bump aberto |
| G013 | F1 | #758 bump grupo npm minor/patch | B | dependencias superadas pela main |
| G014 | F1 | #785 #752 #797 quatro migrations da regra 8 | A | migrations exclusivas do ramo, nao incorporadas; regra 8 exige decisao do dono |
| G015 | F1 | #839 lembrete de primeira resposta em 4 h uteis | B | blob a blob identicos a main; SLA de 4 h uteis ja roda em pedidosParados.ts:31,41 |
| G016 | F1 | #856 janelas do heartbeat acompanham os crons reais | B | 0 exclusivos, 0 linhas diferentes |
| G017 | F1 | #842 janela esperada dos crons acompanha a frequencia | B | idem |
| G018 | F1 | #841 crons do site param de ocupar toda a fila do Actions | B | idem |
| G019 | F1 | #852 espera de assercao sobe para 15 s no e2e | B | idem |
| G020 | F1 | #804 aprovacao chega ao vendedor com o briefing | B | os 20 arquivos sao iguais a main |
| G021 | F1 | #798 link de aprovacao guarda quem respondeu (Z-216 e Z-217) | B | os 30 arquivos sao iguais a main |
| G022 | F1 | #821 titulo do combina com deixa de prometer comportamento | B | idem |
| G023 | F1 | #817 estudio, convite da campanha e ver com minha marca | B | idem |
| G024 | F1 | #816 devolve acentos e o texto do botao de previa | B | 0 arquivos fora da main |
| G025 | F1 | #814 lote de etapas Z construiveis | B | idem |
| G026 | F1 | #813 defeitos visiveis das telas do plano Z | B | idem |
| G027 | F1 | #810 achados na conferencia das telas do plano Z | B | idem |
| G028 | F1 | #807 lote de etapas sem dependencia do dono | B | idem |
| G029 | F1 | #867 o comercial e avisado do que espera decisao (E262) | A | perda real: vigiaDoComercial.ts e a migration nao existiam na main. Recuperado em #876 |
| G030 | F1 | #850 preview unico no cross-browser | A | perda real: liberar-preview-e2e.mjs e .sh so existiam no ramo. Recuperado em #875 |

## F2 — Git

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G031 | F2 | stash 27/12 linha Gerado por do indice | B | conteudo ja refeito na main |
| G032 | F2 | stash 27/12 segunda entrada | E | zero linhas reais, so modos de arquivo |
| G033 | F2 | stash 13/12 z069-blurhash | A | ja incorporado: BlurImage.tsx, generate-blurhashes.mjs e 6 renderizadores |
| G034 | F2 | 1634 refs/arquivo e 842 refs/pull | A | refs/arquivo intacto por ordem do dono; refs/pull varrido em G010 a G030 |

## F3 — arquivos apagados na historia e ausentes hoje

Fonte: `git log origin/main --diff-filter=D --name-only -- src supabase api server apps packages`
menos o que existe hoje, menos `.snap`, `.lock` e `types.ts` = 7 arquivos. Todos auditados.

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G035 | F3 | OfflineBanner.tsx | B | #638 removeu o aviso duplicado; substituto useOnlineStatus.ts e chunkFailure.ts |
| G036 | F3 | connection.ts | B | mesmo substituto de G035 |
| G037 | F3 | OfflineBanner.test.tsx | B | teste do componente removido em #638 |
| G038 | F3 | OfflineBanner.css | B | estilos migraram para src/styles.css, usados por Layout.tsx |
| G039 | F3 | hero-preload.js | B | preload nativo em index.html:33-35 |
| G040 | F3 | promo-brindes-logo-v1-360.webp | B | substituido por logo-v2-400.webp e logo-v2-800.webp |
| G041 | F3 | api/lead-requests.test.ts | B | movido para tests/api/lead-requests.test.ts, ampliado de 8 para 44 testes; zero descricoes perdidas |
| G042 | F3 | api/sitemap.test.ts | B | movido para tests/api/sitemap.test.ts, ampliado de 5 para 12 testes; zero descricoes perdidas |
| G043 | F3 | 20260908_190000_create_site_products_public_contract.sql | B | pasta antiga; o mesmo contrato vive em site-supabase/supabase/migrations |

## F4 — funcionalidade desligada

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G044 | F4 | 5 ocorrencias de em breve | B | mensagens de erro legitimas, nao telas desligadas |
| G045 | F4 | 62 test.skip | B | todos condicionais com motivo declarado; nenhum .only |
| G046 | F4 | rota desligada (Z-206) | B | nao e bug: ApprovalPage.tsx:188-189 desvia para montar-kit; flag em shared/flagRoutes.ts |

## F6 — planejado

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G047 | F6 | Plano Z: 300 etapas | B | 228 entregues, 72 pendentes, em docs/execucao/PLANO_Z_PROGRESSO.md |
| G048 | F6 | Z-025 fichas com SEO | B | ja resolvido: 40 de 40 fichas tem seo; o progresso estava desatualizado |
| G049 | F6 | Z-144 video, tamanho na mao e texturas | C | lacuna de midia, nao de codigo: componentes ligados em ProductPage.tsx:305-322 degradam com seguranca; 0 de 40 fichas tem o material |
| G050 | F6 | 57 etapas planejadas | C | dependem de pessoas ou de ligar flags em shared/flagRoutes.ts |

## F5 — banco

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G051 | F5 | codigo chama tabela ou coluna inexistente e vice-versa | NAO VERIFICADO | exige banco de teste pg-descartavel; sem ele nao ha prova |

## F1 — segunda varredura completa (212 PRs fechadas sem juntar)

Varredura vetorizada: `git merge-tree --write-tree origin/main origin/pr/N` para as 212,
seguida de comparacao de blob por caminho contra `origin/main`.

| Etapa do funil | Quantidade |
| --- | --- |
| PRs fechadas sem juntar | 212 |
| Com arquivo exclusivo do ramo | 23 |
| Com qualquer conteudo diferente da main | 173 |
| Com mudanca fora dos arquivos de indice | 161 |
| Alteracao apenas de dependencia | 28 |
| Apenas documentacao | 16 |
| Migration (regra 8, aguarda o dono) | 12 |
| Fluxo de CI | 8 |
| requirements-graphify | 8 |
| Codigo com blob que nunca esteve na main | 89 |
| - dessas, a main tem versao POSTERIOR | 87 |
| - perda real a analisar | 2 |

### As 2 suspeitas, resolvidas

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G052 | F1 | #589 catalogo do celular em rolagem continua (Z-060) | B | ja vivo na main: `useCatalogPageState.ts:99-101` implementa o modo continuo (`catalogSourceProducts = catalogoContinuo ? catalogInfinite.products : ...`), a flag `catalogoContinuo` existe em `featureFlags.ts:18,29`, `CatalogPage.tsx:44-48` liga tudo e o e2e `continuo.spec.ts` esta em `e2e/catalog-continuo.spec.ts` |
| G053 | F1 | #372 resgate da branch pf01 (alertas comerciais) | B | anterior ao #638, que substituiu o `OfflineBanner` por `useOnlineStatus.ts` + `chunkFailure.ts`; o resto do conteudo entrou na main por outra via |

**Conclusao da fonte F1: zero perda real entre as 212 PRs fechadas sem juntar**, alem das
duas ja recuperadas em #875 e #876. O que resta sao 12 migrations que pertencem a regra 8
(aguardam decisao do dono) e ramos superados pela main.

### F1 â€” as 212 entregas fechadas sem juntar, uma linha por PR

Veredito B = conteudo ja vivo na main, provado por blob. Veredito A = trabalho real que
depende de decisao do dono (regra 8: migration).

| Item | Fonte | Entrega | Veredito | Evidencia |
| --- | --- | --- | --- | --- |
| G054 | F1 | #867 feat(comercial): o comercial e avisado do que espe | A | migration exclusiva (`20261230113000_vigia_do_comercial.sql`): regra 8, aguarda o dono |
| G055 | F1 | #856 fix(vigia): janelas do heartbeat acompanham os cro | B | a main tem versao posterior; o ramo so carrega base velha |
| G056 | F1 | #852 test(e2e): a espera de asserÃ§Ã£o sobe para 15s e o  | B | a main tem versao posterior; o ramo so carrega base velha |
| G057 | F1 | #842 [DDL] fix(vigia): a janela esperada dos crons acom | A | migration exclusiva (`20261227060000_vigia_acompanha_novos_intervalos.sql`): regra 8, aguarda o dono |
| G058 | F1 | #841 chore(ci): os crons do site param de ocupar toda a | B | a main tem versao posterior; o ramo so carrega base velha |
| G059 | F1 | #839 [DDL] feat(comercial): lembrete de primeira respos | B | a main tem versao posterior; o ramo so carrega base velha |
| G060 | F1 | #821 fix: titulo do combina com deixa de prometer compo | B | a main tem versao posterior; o ramo so carrega base velha |
| G061 | F1 | #817 fix: /estudio, convite da campanha e ver com minha | B | a main tem versao posterior; o ramo so carrega base velha |
| G062 | F1 | #816 fix: devolve acentos e o texto do botao de previa  | B | nenhum arquivo fora da main: ja incorporada |
| G063 | F1 | #814 feat(z): lote de etapas Z construÃ­veis, rebasado s | B | a main tem versao posterior; o ramo so carrega base velha |
| G064 | F1 | #813 fix: defeitos visÃ­veis das telas do plano Z (rebas | B | nenhum arquivo fora da main: ja incorporada |
| G065 | F1 | #810 fix: defeitos visÃ­veis achados na conferÃªncia das  | B | a main tem versao posterior; o ramo so carrega base velha |
| G066 | F1 | #807 feat(z): lote de etapas que nÃ£o dependiam do dono  | B | a main tem versao posterior; o ramo so carrega base velha |
| G067 | F1 | #804 feat(site): a aprovaÃ§Ã£o chega ao vendedor com o br | B | a main tem versao posterior; o ramo so carrega base velha |
| G068 | F1 | #803 fix: fecha lacunas de login, pedido de ajuste, kit | B | a main tem versao posterior; o ramo so carrega base velha |
| G069 | F1 | #802 feat: v2 dos webhooks de entrada, com v1 inteira e | B | a main tem versao posterior; o ramo so carrega base velha |
| G070 | F1 | #801 feat: schema Zod e fields[] no shared-selections,  | B | a main tem versao posterior; o ramo so carrega base velha |
| G071 | F1 | #800 feat: schema Zod e testes de contrato em todo endp | B | a main tem versao posterior; o ramo so carrega base velha |
| G072 | F1 | #798 feat(banco+site): o link de aprovacao guarda quem  | A | migration exclusiva (`20261225190000_add_approval_events.sql`): regra 8, aguarda o dono |
| G073 | F1 | #797 revisao(banco): as quatro migrations da regra 8 pr | A | migration exclusiva (`20261218073000_include_consent_receipts_in_export.sql`): regra 8, aguarda o dono |
| G074 | F1 | #785 revisao(banco): as quatro migrations da regra 8 qu | A | migration exclusiva (`20261218073000_include_consent_receipts_in_export.sql`): regra 8, aguarda o dono |
| G075 | F1 | #768 docs(z): corrige estrutura da tabela e status das  | B | nenhum arquivo fora da main: ja incorporada |
| G076 | F1 | #767 fix(z-226): momentReminder recebe a data de refere | B | a main tem versao posterior; o ramo so carrega base velha |
| G077 | F1 | #759 chore(deps): bump typescript from 6.0.3 to 7.0.2 i | B | a main tem versao posterior; o ramo so carrega base velha |
| G078 | F1 | #758 chore(deps): bump the npm-minor-and-patch group wi | B | a main tem versao posterior; o ramo so carrega base velha |
| G079 | F1 | #752 revisao(banco): as quatro migrations da regra 8 qu | A | migration exclusiva (`20261218073000_include_consent_receipts_in_export.sql`): regra 8, aguarda o dono |
| G080 | F1 | #736 fix(retenÃ§Ã£o): a tabela de limites do estÃºdio nÃ£o  | A | migration exclusiva (`20261218100000_purge_site_rate_limits_on_retention.sql`): regra 8, aguarda o dono |
| G081 | F1 | #734 fix(kit): o recado da caixa sobrevive ao link comp | A | migration exclusiva (`20261218090000_preserve_kit_message_in_selection_references.sql`): regra 8, aguarda o dono |
| G082 | F1 | #733 feat(kit): a caixa, o recado e a embalagem do kit  | A | migration exclusiva (`20261218082000_add_kit_box_and_message_to_quote_items.sql`): regra 8, aguarda o dono |
| G083 | F1 | #732 feat(privacidade): o recibo de consentimento passa | A | migration exclusiva (`20261218073000_include_consent_receipts_in_export.sql`): regra 8, aguarda o dono |
| G084 | F1 | #731 feat(conta): o kit guardado mostra a foto dos iten | B | nenhum arquivo fora da main: ja incorporada |
| G085 | F1 | #718 feat(kit): resgatar o agente de kit por uma frase  | B | a main tem versao posterior; o ramo so carrega base velha |
| G086 | F1 | #693 fix(z292): link de Reels e TikTok conta a abertura | B | nenhum arquivo fora da main: ja incorporada |
| G087 | F1 | #681 feat(kit): cadeia Z-171 a Z-176b numa branch â€” cai | B | a main tem versao posterior; o ramo so carrega base velha |
| G088 | F1 | #680 feat(z160): "combina com" mistura a curadoria por  | B | a main tem versao posterior; o ramo so carrega base velha |
| G089 | F1 | #677 feat(z249): data da Ãºltima abertura da revista na  | B | a main tem versao posterior; o ramo so carrega base velha |
| G090 | F1 | #674 feat(z176b): link do kit avisa de quando e o insta | B | a main tem versao posterior; o ramo so carrega base velha |
| G091 | F1 | #673 feat(z176): preview do link com kit anuncia a caix | B | a main tem versao posterior; o ramo so carrega base velha |
| G092 | F1 | #672 test(e2e): fluxo completo do kit no celular e no d | B | a main tem versao posterior; o ramo so carrega base velha |
| G093 | F1 | #671 feat(z174): recado da tampa chega em quem abre o l | B | a main tem versao posterior; o ramo so carrega base velha |
| G094 | F1 | #668 feat(z175,z176): abrir a caixa do kit no link comp | B | a main tem versao posterior; o ramo so carrega base velha |
| G095 | F1 | #667 feat(z171): modelos de kit dizem a ocasiao e suger | B | a main tem versao posterior; o ramo so carrega base velha |
| G096 | F1 | #666 feat(z172,z173): caixa do kit mostra cabe, apertad | B | a main tem versao posterior; o ramo so carrega base velha |
| G097 | F1 | #663 chore(plano-z): regerar indice de execucao (HEAD a | B | nenhum arquivo fora da main: ja incorporada |
| G098 | F1 | #660 feat(z249): data da abertura da revista para medir | B | a main tem versao posterior; o ramo so carrega base velha |
| G099 | F1 | #658 feat(z-243): marca da conta acompanha o link compa | B | a main tem versao posterior; o ramo so carrega base velha |
| G100 | F1 | #653 fix(deps): declara @testing-library/user-event usa | B | a main tem versao posterior; o ramo so carrega base velha |
| G101 | F1 | #652 feat(swipe): modo escolha em /escolher (Z-111..Z-1 | B | a main tem versao posterior; o ramo so carrega base velha |
| G102 | F1 | #650 feat(tendencias): pÃ¡gina /tendencias, cartÃµes e it | B | a main tem versao posterior; o ramo so carrega base velha |
| G103 | F1 | #647 feat(revista): ver como revista no fim do feed (Z- | B | a main tem versao posterior; o ramo so carrega base velha |
| G104 | F1 | #646 test(revisores): prova que persuasion:check e clai | B | a main tem versao posterior; o ramo so carrega base velha |
| G105 | F1 | #645 test(e2e): jornada e impressao da revista sob test | B | a main tem versao posterior; o ramo so carrega base velha |
| G106 | F1 | #644 fix(selecao): previa da revista rola dentro da gav | B | a main tem versao posterior; o ramo so carrega base velha |
| G107 | F1 | #643 feat(revista): zoom do texto no leitor publico pel | B | a main tem versao posterior; o ramo so carrega base velha |
| G108 | F1 | #642 feat(revista): abrir a revista da conta direto no  | B | a main tem versao posterior; o ramo so carrega base velha |
| G109 | F1 | #641 feat(revista): origem da abertura no magazine_open | B | a main tem versao posterior; o ramo so carrega base velha |
| G110 | F1 | #639 feat(revista): capa social propria no link compart | B | a main tem versao posterior; o ramo so carrega base velha |
| G111 | F1 | #637 feat(revista): capa com o cliente e ultima pagina  | B | a main tem versao posterior; o ramo so carrega base velha |
| G112 | F1 | #636 feat(revista): "Ver como revista" com previa dos q | B | a main tem versao posterior; o ramo so carrega base velha |
| G113 | F1 | #635 feat(revista): leitor publico com quatro modelos e | B | a main tem versao posterior; o ramo so carrega base velha |
| G114 | F1 | #634 feat(selecao): reordenar itens com botoes de mover | B | a main tem versao posterior; o ramo so carrega base velha |
| G115 | F1 | #633 feat(estudio): retirada de consentimento apaga mar | B | a main tem versao posterior; o ramo so carrega base velha |
| G116 | F1 | #631 feat(estudio): kit de marca guardado na conta, com | B | a main tem versao posterior; o ramo so carrega base velha |
| G117 | F1 | #628 chore(deps): bump typescript from 6.0.3 to 7.0.2 i | B | a main tem versao posterior; o ramo so carrega base velha |
| G118 | F1 | #626 feat(estudio): estÃºdio da marca com upload, fundo  | B | a main tem versao posterior; o ramo so carrega base velha |
| G119 | F1 | #621 feat(e2e): retrato do desktop garantido contra vaz | B | nenhum arquivo fora da main: ja incorporada |
| G120 | F1 | #615 feat(feed): falha de carga mostra ideia e tendenci | B | a main tem versao posterior; o ramo so carrega base velha |
| G121 | F1 | #614 feat(feed): link para a versao classica no mobile  | B | a main tem versao posterior; o ramo so carrega base velha |
| G122 | F1 | #613 feat(feed): acessibilidade do feed (Z-076) com axe | B | a main tem versao posterior; o ramo so carrega base velha |
| G123 | F1 | #611 fix(perf): recalibra tetos de JS e CSS para a cade | B | a main tem versao posterior; o ramo so carrega base velha |
| G124 | F1 | #610 feat: visualizacao do feed espera 1 s e conta uma  | B | a main tem versao posterior; o ramo so carrega base velha |
| G125 | F1 | #609 feat: item guardado com motivo local e feed que ap | B | a main tem versao posterior; o ramo so carrega base velha |
| G126 | F1 | #608 feat: compartilhar item do feed leva a origem e co | B | a main tem versao posterior; o ramo so carrega base velha |
| G127 | F1 | #607 feat: som do video fica no item e a sessao so lemb | B | a main tem versao posterior; o ramo so carrega base velha |
| G128 | F1 | #602 feat: compartilhar item do feed leva a origem e co | B | a main tem versao posterior; o ramo so carrega base velha |
| G129 | F1 | #601 feat: som do video fica no item e a sessao so lemb | B | a main tem versao posterior; o ramo so carrega base velha |
| G130 | F1 | #600 feat: feed pede poster e video do item seguinte e  | B | a main tem versao posterior; o ramo so carrega base velha |
| G131 | F1 | #597 feat: foto do feed entra com placeholder blurhash  | B | a main tem versao posterior; o ramo so carrega base velha |
| G132 | F1 | #596 feat: build confere a curadoria do feed contra a v | B | a main tem versao posterior; o ramo so carrega base velha |
| G133 | F1 | #595 feat: fim do feed oferece a selecao e ajuda para f | B | a main tem versao posterior; o ramo so carrega base velha |
| G134 | F1 | #594 feat: estado vazio do catalogo com buscas parecida | B | a main tem versao posterior; o ramo so carrega base velha |
| G135 | F1 | #593 feat: busca por intencao vira recorte de campanha  | B | a main tem versao posterior; o ramo so carrega base velha |
| G136 | F1 | #592 infra(custo): devolve folga de 2 KiB ao teto Brotl | B | a main tem versao posterior; o ramo so carrega base velha |
| G137 | F1 | #591 feat: chips de filtro no topo do catÃ¡logo mobile ( | B | a main tem versao posterior; o ramo so carrega base velha |
| G138 | F1 | #590 feat: cursor composto no catÃ¡logo contÃ­nuo (Z-061) | B | a main tem versao posterior; o ramo so carrega base velha |
| G139 | F1 | #589 feat: catÃ¡logo do celular em rolagem contÃ­nua (Z-0 | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G140 | F1 | #584 infra: release imprime a saÃ­da do smoke quando ele | B | nenhum arquivo fora da main: ja incorporada |
| G141 | F1 | #569 feat(rascunho): briefing sobrevive ao fechamento p | B | nenhum arquivo fora da main: ja incorporada |
| G142 | F1 | #566 feat(datas): aviso quando a agenda do ano seguinte | B | a main tem versao posterior; o ramo so carrega base velha |
| G143 | F1 | #565 feat(conteudo): validador dos cartoes de tendencia | B | a main tem versao posterior; o ramo so carrega base velha |
| G144 | F1 | #563 feat(catalogo): duelo de brindes com veredito na c | B | a main tem versao posterior; o ramo so carrega base velha |
| G145 | F1 | #559 docs(ci): perimetro real da protecao (strict=false | B | nenhum arquivo fora da main: ja incorporada |
| G146 | F1 | #540 feat(db): DDL brand studio â€” Z-239 lote ZD-07 (6 t | B | a main tem versao posterior; o ramo so carrega base velha |
| G147 | F1 | #538 feat(api): padrÃ£o Zod + rate limit para funÃ§Ãµes Ve | B | a main tem versao posterior; o ramo so carrega base velha |
| G148 | F1 | #537 feat(api): padrÃ£o Zod + rate limit para funÃ§Ãµes Ve | B | a main tem versao posterior; o ramo so carrega base velha |
| G149 | F1 | #535 feat(db): DDL brand studio â€” Z-239 lote ZD-07 (6 t | B | a main tem versao posterior; o ramo so carrega base velha |
| G150 | F1 | #525 ci(release): alias git-main da main passa para a e | B | nenhum arquivo fora da main: ja incorporada |
| G151 | F1 | #523 ci+feat: automaÃ§Ã£o, cadastro, aviso, retenÃ§Ã£o, tel | B | a main tem versao posterior; o ramo so carrega base velha |
| G152 | F1 | #516 fix(ci): devolve ao site as cadencias de cron que  | B | a main tem versao posterior; o ramo so carrega base velha |
| G153 | F1 | #496 feat(navegacao): confirmaÃ§Ã£o discreta ao adicionar | B | a main tem versao posterior; o ramo so carrega base velha |
| G154 | F1 | #491 fix(ci): teto de JS do pior caso vai a 1080 KiB co | B | a main tem versao posterior; o ramo so carrega base velha |
| G155 | F1 | #490 fix(navegacao): sobreposicao nao atropela a navega | B | a main tem versao posterior; o ramo so carrega base velha |
| G156 | F1 | #485 feat: ponto Ãºnico de retorno nas pÃ¡ginas (N-003, N | B | a main tem versao posterior; o ramo so carrega base velha |
| G157 | F1 | #451 feat(contato): JSON-LD da organizacao declara o ho | B | a main tem versao posterior; o ramo so carrega base velha |
| G158 | F1 | #439 test(a11y): contorno do filtro ativo no modo de co | B | nenhum arquivo fora da main: ja incorporada |
| G159 | F1 | #438 fix(contato): remove a opÃ§Ã£o de canal duplicada no | B | nenhum arquivo fora da main: ja incorporada |
| G160 | F1 | #437 feat(kit): busca informa o total e carrega mais re | B | nenhum arquivo fora da main: ja incorporada |
| G161 | F1 | #435 test(home): trava o idioma dos rÃ³tulos em inglÃªs ( | B | nenhum arquivo fora da main: ja incorporada |
| G162 | F1 | #434 test(anexos): garante campo de arquivo fora da tab | B | a main tem versao posterior; o ramo so carrega base velha |
| G163 | F1 | #433 fix(filtros): cor anuncia o nome uma vez e o estad | B | nenhum arquivo fora da main: ja incorporada |
| G164 | F1 | #431 test(home): trava a leitura Ãºnica do tÃ­tulo com gl | B | nenhum arquivo fora da main: ja incorporada |
| G165 | F1 | #430 chore(docs): Ã­ndice reconhece a E-144 entregue na  | B | nenhum arquivo fora da main: ja incorporada |
| G166 | F1 | #429 feat(contato): JSON-LD da organizaÃ§Ã£o declara o ho | B | nenhum arquivo fora da main: ja incorporada |
| G167 | F1 | #428 fix(legibilidade): texto de apoio nÃ£o desce mais d | B | nenhum arquivo fora da main: ja incorporada |
| G168 | F1 | #427 fix: contraste do topo do briefing e indicador de  | B | nenhum arquivo fora da main: ja incorporada |
| G169 | F1 | #426 fix(conta): mensagem tecnica da RPC nao chega crua | B | a main tem versao posterior; o ramo so carrega base velha |
| G170 | F1 | #425 chore(docs): indice reconhece as etapas E-060 a E- | B | nenhum arquivo fora da main: ja incorporada |
| G171 | F1 | #424 infra(ci): validacao rapida por label e matriz com | B | nenhum arquivo fora da main: ja incorporada |
| G172 | F1 | #423 fix(conta): mensagem tecnica da RPC nao chega crua | B | nenhum arquivo fora da main: ja incorporada |
| G173 | F1 | #422 fix: contraste do topo do briefing e indicador de  | B | nenhum arquivo fora da main: ja incorporada |
| G174 | F1 | #420 test(backoffice): cobre pagina 50 em fila de 12 pe | B | nenhum arquivo fora da main: ja incorporada |
| G175 | F1 | #419 fix(legibilidade): texto de apoio nÃ£o desce mais d | B | nenhum arquivo fora da main: ja incorporada |
| G176 | F1 | #418 feat(lgpd): aviso de privacidade declara a transfe | B | nenhum arquivo fora da main: ja incorporada |
| G177 | F1 | #417 feat(contato): JSON-LD da organizaÃ§Ã£o declara o ho | B | nenhum arquivo fora da main: ja incorporada |
| G178 | F1 | #416 chore(docs): Ã­ndice reconhece a E-144 entregue na  | B | nenhum arquivo fora da main: ja incorporada |
| G179 | F1 | #414 test(home): trava a leitura Ãºnica do tÃ­tulo com gl | B | nenhum arquivo fora da main: ja incorporada |
| G180 | F1 | #413 fix(orcamento): etapas do briefing mantÃªm o rÃ³tulo | B | nenhum arquivo fora da main: ja incorporada |
| G181 | F1 | #412 fix(filtros): cor anuncia o nome uma vez e o estad | B | nenhum arquivo fora da main: ja incorporada |
| G182 | F1 | #411 test(anexos): garante campo de arquivo fora da tab | B | nenhum arquivo fora da main: ja incorporada |
| G183 | F1 | #410 test(home): trava o idioma dos rÃ³tulos em inglÃªs ( | B | nenhum arquivo fora da main: ja incorporada |
| G184 | F1 | #409 fix(comparacao): quarto produto explica o limite e | B | nenhum arquivo fora da main: ja incorporada |
| G185 | F1 | #408 feat(kit): busca informa o total e carrega mais re | B | nenhum arquivo fora da main: ja incorporada |
| G186 | F1 | #407 fix(contato): remove a opÃ§Ã£o de canal duplicada no | B | nenhum arquivo fora da main: ja incorporada |
| G187 | F1 | #406 test(a11y): contorno do filtro ativo no modo de co | B | nenhum arquivo fora da main: ja incorporada |
| G188 | F1 | #403 fix(a11y): nome acessÃ­vel deixa de depender de pap | B | nenhum arquivo fora da main: ja incorporada |
| G189 | F1 | #402 chore(docs): Ã­ndice reconhece a etapa E-083 | B | a main tem versao posterior; o ramo so carrega base velha |
| G190 | F1 | #401 fix(contato): lista de canais sem a opÃ§Ã£o duplicad | B | nenhum arquivo fora da main: ja incorporada |
| G191 | F1 | #400 test(a11y): contorno do filtro ativo no modo de co | B | a main tem versao posterior; o ramo so carrega base velha |
| G192 | F1 | #399 fix(conta): confirmaÃ§Ã£o de exclusÃ£o aceita o prÃ³pr | B | a main tem versao posterior; o ramo so carrega base velha |
| G193 | F1 | #398 test(e2e): desacopla o PF-40 da capitalizaÃ§Ã£o do n | B | a main tem versao posterior; o ramo so carrega base velha |
| G194 | F1 | #397 test(home): trava a leitura unica do titulo com gl | B | a main tem versao posterior; o ramo so carrega base velha |
| G195 | F1 | #396 feat(kit): busca informa o total e carrega mais re | B | a main tem versao posterior; o ramo so carrega base velha |
| G196 | F1 | #395 fix(comparacao): quarto produto explica o limite e | B | a main tem versao posterior; o ramo so carrega base velha |
| G197 | F1 | #394 test(home): trava o idioma dos rotulos em ingles ( | B | a main tem versao posterior; o ramo so carrega base velha |
| G198 | F1 | #393 test(anexos): garante campo de arquivo fora da tab | B | nenhum arquivo fora da main: ja incorporada |
| G199 | F1 | #392 fix(filtros): cor anuncia o nome uma vez e o estad | B | a main tem versao posterior; o ramo so carrega base velha |
| G200 | F1 | #391 fix(orcamento): etapas do briefing mantem o rotulo | B | a main tem versao posterior; o ramo so carrega base velha |
| G201 | F1 | #390 fix(legibilidade): texto de apoio nao desce mais d | B | a main tem versao posterior; o ramo so carrega base velha |
| G202 | F1 | #389 feat(lgpd): aviso de privacidade declara a transfe | B | a main tem versao posterior; o ramo so carrega base velha |
| G203 | F1 | #388 fix(ci): teto raw de pior caso acompanha a medicao | B | a main tem versao posterior; o ramo so carrega base velha |
| G204 | F1 | #386 chore(docs): indice aponta a E-144 entregue na PR  | B | a main tem versao posterior; o ramo so carrega base velha |
| G205 | F1 | #383 feat(lgpd): aviso de privacidade nomeia controlado | B | a main tem versao posterior; o ramo so carrega base velha |
| G206 | F1 | #382 feat(contato): horario comercial no JSON-LD da org | B | a main tem versao posterior; o ramo so carrega base velha |
| G207 | F1 | #377 chore(ci): docs/ci/README gerado dos blocos # docs | B | nenhum arquivo fora da main: ja incorporada |
| G208 | F1 | #372 feat: resgata trabalho da branch pf01 (alertas com | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G209 | F1 | #368 fix: orÃ§amento de tempo do cron de notificaÃ§Ãµes ca | B | nenhum arquivo fora da main: ja incorporada |
| G210 | F1 | #367 feat(a11y): anÃºncio da troca de rota, texto na reg | B | a main tem versao posterior; o ramo so carrega base velha |
| G211 | F1 | #366 test: fecha os casos que faltavam no contrato dos  | B | a main tem versao posterior; o ramo so carrega base velha |
| G212 | F1 | #365 fix: botÃµes do back-office passam a usar as classe | B | nenhum arquivo fora da main: ja incorporada |
| G213 | F1 | #363 chore: integraÃ§Ã£o da onda 2 (#358, #359, #360, #36 | B | a main tem versao posterior; o ramo so carrega base velha |
| G214 | F1 | #362 test(db): pgTAP dos trÃªs gatilhos de apagamento em | B | nenhum arquivo fora da main: ja incorporada |
| G215 | F1 | #360 fix: soak da fila para de sobrescrever a evidÃªncia | B | nenhum arquivo fora da main: ja incorporada |
| G216 | F1 | #359 fix: guarda do .env.example passa a varrer o front | B | a main tem versao posterior; o ramo so carrega base velha |
| G217 | F1 | #358 fix: liga o guarda do inventÃ¡rio de afirmaÃ§Ãµes com | B | a main tem versao posterior; o ramo so carrega base velha |
| G218 | F1 | #355 fix(api): chamada com o JWT do titular nÃ£o leva ma | B | a main tem versao posterior; o ramo so carrega base velha |
| G219 | F1 | #354 fix(api): blinda os dois webhooks de notificaÃ§Ã£o ( | B | a main tem versao posterior; o ramo so carrega base velha |
| G220 | F1 | #352 feat(e2e): teto de CLS e LCP nas trÃªs telas de ent | B | a main tem versao posterior; o ramo so carrega base velha |
| G221 | F1 | #351 fix: remove console.log esquecido no botÃ£o de adic | B | a main tem versao posterior; o ramo so carrega base velha |
| G222 | F1 | #349 chore: Ã­ndice de execuÃ§Ã£o dos planos de 22/11, ger | B | a main tem versao posterior; o ramo so carrega base velha |
| G223 | F1 | #347 chore(deps): bump typescript from 6.0.3 to 7.0.2 i | B | a main tem versao posterior; o ramo so carrega base velha |
| G224 | F1 | #295 chore(deps): bump the npm-minor-and-patch group ac | B | a main tem versao posterior; o ramo so carrega base velha |
| G225 | F1 | #294 chore(deps): bump cross-spawn from 7.0.6 to 7.1.2 | B | nenhum arquivo fora da main: ja incorporada |
| G226 | F1 | #274 chore(deps): bump the npm-minor-and-patch group wi | B | a main tem versao posterior; o ramo so carrega base velha |
| G227 | F1 | #272 docs: reverificaÃ§Ã£o completa de 29/11 da auditoria | B | a main tem versao posterior; o ramo so carrega base velha |
| G228 | F1 | #271 chore: reverificaÃ§Ã£o do lote nv-016 (UX03/UX10, GR | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G229 | F1 | #270 docs: auditoria de refs/heads e refs/autosave fora | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G230 | F1 | #269 docs: reverifica docs/RUNBOOK_BANCO_PRINCIPAL.md c | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G231 | F1 | #268 docs: auditoria de seguranÃ§a operacional no cÃ³digo | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G232 | F1 | #267 docs: auditoria de cobertura de testes por camada  | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G233 | F1 | #266 docs: auditoria de superfÃ­cie de API e rotas (29/1 | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G234 | F1 | #265 chore: reverificaÃ§Ã£o cÃ©tica do lote div-005 (PF-01 | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G235 | F1 | #264 docs: reverifica o anexo tecnico dos planos (23/09 | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G236 | F1 | #263 chore: auditoria de feature flags e variÃ¡veis de a | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G237 | F1 | #262 chore: auditoria planejado x implementado de docs/ | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G238 | F1 | #261 docs: auditoria planejado x implementado do AGENTS | B | arquivos exclusivos ja vivem na main por outro caminho; auditado byte a byte |
| G239 | F1 | #218 fix(ideias): CTA do onboarding leva a curadoria pa | B | a main tem versao posterior; o ramo so carrega base velha |
| G240 | F1 | #180 fix(ideias): CTA do onboarding leva a curadoria pa | B | a main tem versao posterior; o ramo so carrega base velha |
| G241 | F1 | #146 chore(deps): bump the npm-minor-and-patch group wi | B | a main tem versao posterior; o ramo so carrega base velha |
| G242 | F1 | #145 chore(deps): bump actions/download-artifact from 7 | B | nenhum arquivo fora da main: ja incorporada |
| G243 | F1 | #144 chore(deps): bump actions/checkout from 6.1.0 to 7 | B | nenhum arquivo fora da main: ja incorporada |
| G244 | F1 | #143 chore(deps): bump peter-evans/create-pull-request  | B | a main tem versao posterior; o ramo so carrega base velha |
| G245 | F1 | #142 chore(deps): bump tree-sitter-sql from 0.3.5 to 0. | B | a main tem versao posterior; o ramo so carrega base velha |
| G246 | F1 | #141 chore(deps): bump graphifyy from 0.9.103 to 0.9.10 | B | a main tem versao posterior; o ramo so carrega base velha |
| G247 | F1 | #113 chore(deps): bump graphifyy from 0.9.94 to 0.9.97 | B | a main tem versao posterior; o ramo so carrega base velha |
| G248 | F1 | #101 chore(deps): bump graphifyy from 0.9.48 to 0.9.91 | B | a main tem versao posterior; o ramo so carrega base velha |
| G249 | F1 | #100 chore(deps): bump the actions-minor-and-patch grou | B | a main tem versao posterior; o ramo so carrega base velha |
| G250 | F1 | #98 chore(deps): bump the npm-minor-and-patch group wi | B | a main tem versao posterior; o ramo so carrega base velha |
| G251 | F1 | #97 chore(deps): bump graphifyy from 0.9.48 to 0.9.82 | B | a main tem versao posterior; o ramo so carrega base velha |
| G252 | F1 | #86 chore(deps): bump typescript from 5.9.3 to 7.0.2 | B | a main tem versao posterior; o ramo so carrega base velha |
| G253 | F1 | #84 chore(deps): bump graphifyy from 0.9.48 to 0.9.73 | B | a main tem versao posterior; o ramo so carrega base velha |
| G254 | F1 | #74 fix: corrige curl analytics em release.yml (remove | B | a main tem versao posterior; o ramo so carrega base velha |
| G255 | F1 | #73 fix: add jwt/timing/db-query tests; simplify drift | B | nenhum arquivo fora da main: ja incorporada |
| G256 | F1 | #69 fix: 3 testes crÃ­ticos no CI + hardening productio | B | a main tem versao posterior; o ramo so carrega base velha |
| G257 | F1 | #66 fix: habilitar Vercel Web Analytics antes do smoke | B | a main tem versao posterior; o ramo so carrega base velha |
| G258 | F1 | #62 chore(deps): bump @eslint/js from 9.39.5 to 10.0.1 | B | a main tem versao posterior; o ramo so carrega base velha |
| G259 | F1 | #61 chore(deps): bump eslint from 9.39.5 to 10.11.0 | B | a main tem versao posterior; o ramo so carrega base velha |
| G260 | F1 | #60 chore(deps): bump the npm-minor-and-patch group ac | B | a main tem versao posterior; o ramo so carrega base velha |
| G261 | F1 | #59 chore(deps): bump actions/github-script from 7.0.1 | B | a main tem versao posterior; o ramo so carrega base velha |
| G262 | F1 | #58 chore(deps): bump the actions-minor-and-patch grou | B | a main tem versao posterior; o ramo so carrega base velha |
| G263 | F1 | #57 chore(deps): bump tree-sitter-sql from 0.3.5 to 0. | B | a main tem versao posterior; o ramo so carrega base velha |
| G264 | F1 | #56 chore(deps): bump graphifyy from 0.9.48 to 0.9.67 | B | a main tem versao posterior; o ramo so carrega base velha |
| G265 | F1 | #15 chore(deps): bump the npm-minor-and-patch group wi | B | a main tem versao posterior; o ramo so carrega base velha |


## CONFERIR-ETAPAS — vereditos medidos (31/12)

| Etapa | Veredito | O que medi |
|---|---|---|
| E140 | **PODE FECHAR** | `api/client-errors.ts` e `api/cron-watchdog.ts` na main; migration `20261229200000_client_errors.sql` na main; coletor ligado em `src/lib/clientErrorReporter.ts:130` (`endpoint ?? "/api/client-errors"`); crons rodando por `.github/workflows/cron-commercial-alerts.yml` (Vercel Hobby so aceita cron diario). |
| E262 | **PODE FECHAR** | `git diff --name-status origin/main origin/pr/867` = **4 arquivos `A`**, 15 `M` (main com versao posterior), 31 `D` (main tem, PR nao). Os 4 `A` estao na #876: `api/_lib/vigiaDoComercial.ts`, migration `20261230113000_vigia_do_comercial.sql`, teste pgTAP e o `volta/`. Unica diferenca de codigo: `let esperas = []` -> `const esperas` (lint `no-useless-assignment`). |
| E490 | **PODE FECHAR** | `docs/execucao/DECISAO_E490_ETAPAS_SEM_EVIDENCIA.md` da a classificacao das 92 etapas: 15 com entrega (PR #870/#871), 5 bloqueadas por terceiro, 53 esperam pessoa (Gate T/V), 3 de conteudo, e as demais com prova em `docs/execucao/`. Nenhuma etapa ficou "sem evidencia" sem classificacao declarada. |

## Migrations fora da main — 12 provadas, 3 pendentes de marca

Metodo: `git log --all --diff-filter=AM --name-only -- 'site-supabase/supabase/migrations/*.sql'`
menos a lista da main, depois normalizacao do nome (`20260908_230000` -> `20260908230000`) e busca do par.
As refs `pr/*` somem quando o WSL reinicia: **sempre `git fetch '+refs/pull/*/head'` antes**.

| Arquivo fora da main | Veredito | Prova |
|---|---|---|
| `20260908_230000_create_site_lead_storage.sql` | B | rename puro -> `20260908230000_create_site_lead_storage.sql` (main) |
| `20260909_103000_lock_down_rls_event_trigger.sql` | B | rename puro -> `20260909103000_...` (main) |
| `20260916120000_add_queue_and_fk_indexes.sql` | B | o commit `e240dda` **apagou** esse arquivo (92 linhas) e o quebrou em 10 migrations menores que estao na main (`add_notification_deliveries_processing_lease_idx`, `..._provider_lookup_idx`, `..._consent_receipts_quote_request_id_idx` etc.) |
| `20260916240000_add_rate_limit_fillfactor.sql` | B | superada por `20260917000000_add_rate_limit_fillfactor.sql` na main (13 linhas) |
| `20261218073000_include_consent_receipts_in_export.sql` | C | viva em #732/#752/#769/#785/#797/#862 |
| `20261218082000_add_kit_box_and_message_to_quote_items.sql` | C | viva em **#873** |
| `20261218090000_preserve_kit_message_in_selection_references.sql` | C | viva em **#873** |
| `20261218100000_purge_site_rate_limits_on_retention.sql` | C | viva em #736/#752/#769/#785/#797/#862 |
| `20261225190000_add_approval_events.sql` | C | viva em #798 |
| `20261227060000_vigia_acompanha_novos_intervalos.sql` | C | viva em #842 |
| `20261229120000_aprovacao_chega_ao_vendedor.sql` | C | viva em #857/#870/**#874** |
| `20261229140000_approval_note.sql` | C | viva em **#873** |
| `20261230113000_vigia_do_comercial.sql` | C | recuperada por mim em **#876** |
| `20261230140000_funil_do_site.sql` | C | viva em **#869** |

Nenhuma migration ficou perdida: 4 estao incorporadas/superadas (B) e 10 estao em PR aberta (C).

### As 3 migrations que so viviam em PR fechada

Apareceram como "SÓ EM PR FECHADA" (nenhuma PR aberta as carrega). Medicao arquivo a arquivo:

| Arquivo | Veredito | Prova |
|---|---|---|
| `20261218073000_include_consent_receipts_in_export.sql` | **B** | blob de **0 linhas** — vazio, nada a recuperar |
| `20261218100000_purge_site_rate_limits_on_retention.sql` | **B** | cria `finalize_expired_site_data`, que ja existe na main desde `20260911150000_fix_retention_storage_orchestration.sql:52` (3 meses antes da PR) |
| `20261225190000_add_approval_events.sql` | **B** | superada por `20261226214000_add_approval_events.sql` na main: a versao da main e `create table if not exists`, **tira o `on delete cascade` do token** (regra do dono: nada apagado por rotina) e tem 17 linhas de comentario a mais |
| `20261227060000_vigia_acompanha_novos_intervalos.sql` | **B** | renumerada como `20261229090000_vigia_acompanha_novos_intervalos.sql`, que esta na main |
| `20261229120000_aprovacao_chega_ao_vendedor.sql` | **C** | viva em **#874** |

**Resultado: nenhuma migration ficou perdida em PR fechada.** As 3 restantes nao tinham conteudo real.

### G051 (F5) — medido contra banco real, nao mais "NAO VERIFICADO"

Subi `pg-descartavel` (memoria, sem volume), apliquei **as 130 migrations da main: 130/130 sem erro**.
Depois cruzei o codigo contra o schema real. Resultado:

**Tabelas:** zero ausentes. O codigo pede `public.*` e `site_private.*`; o banco tem 30 tabelas e todas as
chamadas resolvem.

**Funcoes:** 67 nomes chamados via `.rpc()`. Descontando os falsos positivos (`__proto__`, `constructor`,
nomes de fixture), **sobram 9 RPCs que o backoffice comercial chama e que NAO existem em nenhuma migration**:

| RPC ausente | Chamada em |
|---|---|
| `list_site_quote_requests` | `src/lib/commercialBackoffice.ts:53` |
| `get_site_quote_request` | `:65` |
| `update_site_quote_status` | `:75` |
| `list_site_contact_requests` | `:91` |
| `update_site_contact_status` | `:107` |
| `cancel_site_notification_backlog` | `:115` |
| `reply_site_quote_adjustment` | `:127` |
| `publish_site_quote_proposal` | `:143` |
| `reprocess_site_notification_deliveries` | `:177` |

**Causa:** as telas (`BackofficePage`, `ContactBackofficePage`) e os testes existem, mas **a camada de banco
nunca foi escrita**. Toda acao do comercial no painel responde erro de funcao inexistente.

**Nao e perda de branch:** procurei essas 9 funcoes em todas as 130 migrations da main e em toda a historia
do repositorio; nenhuma foi escrita e depois removida. **E trabalho que nunca existiu**, nao trabalho apagado.

**Consequencia para o criterio de aceite:** G051 deixa de ser "NAO VERIFICADO" — foi medido. Mas o item
continua **aberto**: o banco nao tem as 9 funcoes que o codigo chama.

### Validacao das migrations das PRs em banco de verdade

Nao bastou ler o SQL: montei uma worktree com as 130 migrations da main **mais** as 6 das quatro PRs
abertas e subi o Supabase local (pgtap incluso).

- **Aplicacao sobre a base limpa:** `ok=130 falhou=0` na main; depois as 6 das PRs, **todas OK**:
  `20261218082000`, `20261218090000`, `20261229140000` (#873), `20261230140000` (#869),
  `20261229120000` (#874), `20261230113000` (#876).
- **Ordem importa:** #876 (`vigia_do_comercial`) usa o tipo `site_private.commercial_operators`, criado pela
  #869. Aplicada sozinha falha; depois da #869 passa. **A #869 precisa entrar antes da #876.**
- **Objetos criados, conferidos no catalogo:** `site_funnel`, `record_approval_event`,
  `approval_events_for_token`, `approval_activity_for_email_hash`, `request_my_quote_adjustment`,
  `reply_site_quote_adjustment`.
- **Suite de banco inteira:** `Files=69, Tests=1924`. As unicas 3 falhas estao em
  `cron_heartbeat.test.sql` (testes 21-23) — **nenhuma nas PRs**, e o arquivo nao e tocado por elas.
- **Cuidado de metodo:** o `pg-descartavel` cru nao serve para medir estas migrations. Ele nao tem
  `schema auth` nem os papeis `anon`/`authenticated`/`service_role`, entao `references auth.users(id)` e
  `revoke ... from anon` falham e o `add column` inteiro e desfeito. Foi o que me fez ver "coluna
  `customer_user_id` nao existe": **era o banco de teste, nao a migration**. Medicao valida = Supabase CLI.

## Rodada 31/12 (noite) — vereditos com prova

O que foi **conferido de verdade** nesta rodada, arquivo por arquivo. O criterio nao e "o nome da
migration existe": conteudo igual ou superior conta como incorporado.

| Item | Veredito | Prova |
| --- | --- | --- |
| #894 (teste do heartbeat, da #856) | **Entregue** `56da07755` | O codigo ja estava na main; so o teste ficara para tras (`plan(33)`). Resgatado, fixado em 24 h (a main reverteu 12h30 de proposito) e validado: `supabase db reset` + `supabase test db` -> `Files=72, Tests=1985, PASS`; so o arquivo -> `1..34`, 34/34. Antes do ajuste falhava em #31 (`have 86400 / want 45000`). |
| #856 (janelas do heartbeat) | **Fechada com tag** `arquivo/20261231/vigia-janelas` | Migration `20261229090000` na main; a `20261229110000` corrigiu a retencao para 24 h; o teste foi para a #894. |
| #892 (Z-163 guarda da curadoria) | **Entregue** `06e7a34c7` | CI 9/9 verde. `validate-product-content` 33/33, `stage-content` 4/4, `planos-indice` 12/12. |
| #861 (fichas dos curados) | **Fechada com tag** `arquivo/20261231/z210-recado-ajuste` | Mesma linha da #892, que entrou com os dois defeitos de CI corrigidos. |
| #888 (Z-239, limpeza dos limites) | **Fechada com tag** `arquivo/20261231/z239-retencao` — **fora por decisao do dono** | O unico conteudo exclusivo e o `delete ... interval '30 days'` dentro de `finalize_expired_site_data`. A regra e guardar tudo, sem rotina de apagar. |
| `claude/fix-vigia-janelas-alinhadas-281229-1520` | Incorporada (teste resgatado na #894) | Tag `arquivo/20261231/vigia-janelas`. |
| `claude/chore-crons-saem-do-minuto-zero-281229-1510` | Incorporada | 1 linha exclusiva que a main ja superou (`toMatch` tolerante a aspas); tag `arquivo/20261231/crons-minuto-zero`. |
| `claude/fix-teste-do-token-261227-1045` | Incorporada | A main ja tem o `og-card` da Z-212; tag `arquivo/20261231/teste-do-token`. |
| `claude/fix-busca-e-voltar-topo-261227-1520` | Incorporada | `git diff origin/main...branca -- e2e/smoke.spec.ts` vazio; tag `arquivo/20261231/busca-voltar-topo`. |
| `claude/feat-z210-recado-ajuste-301212-1530` | Incorporada | `20261229140000_approval_note.sql`: 101 linhas uteis, **0 exclusivas**; tag `arquivo/20261231/z210-recado-ajuste`. |
| `copilot/feat-recupera-plano-z-301230-1120` | Incorporada | `20261229120000_aprovacao_chega_ao_vendedor.sql` identica (`fd754c18`); tag `arquivo/20261231/recupera-plano-z`. |
| `copilot/fix-conflito-plano-z-301230-1500` | Incorporada | Mesmo blob da anterior; tag `arquivo/20261231/conflito-plano-z`. |
| #868 (E262, vigia por sequencia) | **Corrigida e aberta** `eb2e0e708` | Dois defeitos de CI de outro agente: `no-useless-assignment` em `vigiaDoComercial.ts:70` e `db lint` recusando a migration (`site_commercial_watch` era `stable` com `perform set_config`; `v_operator` nunca lido). Depois: `db lint` -> `No schema errors found`, `vigia_do_comercial` 31/31, suite `1988 PASS`. |

### Metodo que vale para o resto do garimpo

- **`git diff --name-only --diff-filter=A origin/main...<sha>` mente sobre migration**: nome pode ter
  sido renomeado (`20260908_230000` -> `20260908230000`). So vale comparar **conteudo**.
- **Contagem de linhas exclusivas** (`git show <br>:<arquivo>` linha a linha, com `grep -rqF` sobre
  `site-supabase/supabase/migrations/`) mede perda de verdade. Linha curta (<20 caracteres) fica fora
  da conta porque casaria por acidente.
- **Medir com Supabase CLI**, nao com `pg-descartavel` cru: sem `schema auth` e sem os papeis
  `anon`/`authenticated`/`service_role`, `references auth.users(id)` e `revoke ... from anon` falham e
  o `add column` inteiro e desfeito — o "defeito" e do banco de teste, nao da migration.

### Rodada 31/12 (madrugada) — o que sobrava no disco, provado e encerrado

Depois que a origem (GitHub) ficou só com 6 ramos, medi os **47 ramos que existiam apenas no disco**
da máquina. Nenhum tinha trabalho vivo: em todos, a `main` já tinha a versão igual ou melhor.

| Ramo | Veredito | Prova |
| --- | --- | --- |
| `copilot/fix-z274-aviso-vendedor-resgata-301230-1945` | incorporada | 0 linhas exclusivas em `FeedPriceLine.tsx`, `usePriceBands.ts`, `commercialBackoffice.ts`, `SwipeCard.tsx` |
| `claude/fix-links-paginas-desligadas-261227-1720` | incorporada | 0 exclusivas em `navigation.ts`, `featureFlags.ts`, `QuizPage.tsx`, `SiteMapPage.tsx` |
| `copilot/fix-z210-so-o-recado-301230-2230` | incorporada | 0 exclusivas em `sharedSelections.ts`; a migration virou `20261230230000_approval_note.sql`, com a coluna `recado` e o `record_approval_event` de 5 parâmetros |
| `claude/feat-recado-do-aprovador-291229-1400` | incorporada, evoluída | mesma feature da anterior; 6 exclusivas em `sharedSelections.ts` são o comentário da versão antiga |
| `chk-link` | incorporada | `link-request` e `link_site_shared_selections` já na main, desde `20261227020000_link_da_pessoa_e_contato_atual.sql` |
| `claude/feat-pausa-limpeza-automatica-261226-1910` | incorporada | `20261226230000_pausar_apagamento_automatico.sql` idêntica na main |
| `claude/feat-e140-coletor-erros-301212-1600` | incorporada | `src/lib/clientErrorReporter.ts` e `clientObservability.ts` na main; 6 exclusivas são comentário de acentuação |
| `copilot/feat-e140-coletor-erros-301230-0732` | incorporada | 0 exclusivas em `site-database.types.ts` e `vercel.json` |
| `claude/feat-briefing-no-aviso-comercial-261227-1240` | incorporada | `20261227040000_briefing_no_aviso_e_lembrete.sql` e `20261227070000_primeira_resposta_4h_uteis.sql` **byte a byte iguais** à main |
| `claude/feat-primeira-resposta-4h-uteis-261227-1445` | incorporada | mesmas duas migrations, idênticas |
| `copilot/feat-motivos-perda-aprovados-310401-0500` | incorporada | `20261230235900_motivos_de_perda_aprovados.sql` idêntica |
| `claude/fix-privacidade-guarda-dos-dados-261227-1420` | incorporada | `20261227050000_bump_privacy_notice_guarda_dos_dados.sql` idêntica; 7 exclusivas em `PrivacyPage.tsx` são texto antigo |
| `claude/feat-link-pessoa-e-contato-atual-261227-0210` | incorporada | as três migrations (`link_da_pessoa`, `bump_privacy_notice`, `bloqueio_do_titular`) na main |
| `claude/feat-fichas-dos-curados-291229-2200` | incorporada | diferenças em `content/produtos/*.json` são 1 linha de ficha cada, já validadas na main |
| `copilot/feat-fichas-curados-video-301230-1240` | incorporada | sem nenhum arquivo de código exclusivo |
| `claude/feat-preco-no-card-e-na-carta-291229-0750` | incorporada | `20261229120000_aprovacao_chega_ao_vendedor.sql` idêntica (`fd754c18`) |
| `copilot/feat-z210-z239-z174-recupera-301230-1330` | incorporada | migrations todas na main; só um arquivo de `voltas/` com nome antigo |
| `claude/fix-vigia-acompanha-novos-intervalos-271227-1830` | incorporada | `20261229090000_vigia_acompanha_novos_intervalos.sql` na main |
| `claude/fix-vigia-retencao-e-pausa-261229-0815` | incorporada | `20261229110000_vigia_retencao_diaria.sql` na main (retenção em 24 h) |
| `claude/chore-crons-nao-travam-a-fila-271227-1730` | incorporada | 2 exclusivas no YAML são o antigo curl inline; a main usa script próprio |
| `claude/chore-crons-saem-do-minuto-zero-281229-1510` | incorporada | a main tem o teste mais forte (`toMatch(/internalEmail\(['"].../)` ) |
| `claude/fix-vigia-janelas-alinhadas-281229-1520` | **resgatada na #894** | era a única com teste vivo |
| `claude/fix-teste-do-token-261227-1045` | incorporada | a main já tem a versão Z-212 (`og-card?tipo=aprovacao&token=`) |
| `claude/fix-busca-e-voltar-topo-261227-1520` | incorporada | reverter e refazer o diff deu vazio: os dois fixes já estão na main |
| `claude/feat-z210-recado-ajuste-301212-1530` | incorporada | 0 exclusivas em `20261229140000_approval_note.sql` |
| `claude/feat-cta-selecao-compartilhada-291229-1210` | incorporada | 0 exclusivas em `SharedSelectionPage.tsx` |
| `claude/fix-indice-estavel-281229-1500` | incorporada | só `docs/` e `gerar-indice-etapas.mjs`, já na main |
| `claude/feat-z239-retencao-limites-301211-1430` | fora por decisão do dono | único exclusivo é um `delete ... interval '30 days'`: guardar tudo, sem rotina de apagar |
| `copilot/feat-e262-vigia-do-comercial-301230-0130` | **segue na #868** | 5 exclusivas em `vigiaDoComercial.ts` são a versão anterior; a #868 corrige o lint e está aberta por regra 8 |

As quatro worktrees soltas (`bv1-830`, `bv1-835`, `bv1-837`, `bv1-839`, todas em `detached HEAD`) foram
medidas do mesmo jeito: as ~100 a ~290 linhas que pareciam exclusivas eram o sistema antigo de alerta por
e-mail (`sendOperationalAlert` com Resend), que a main já trocou por `eventosVigia`. Os 18 rótulos de
`EVENT_LABELS` da branch existem todos na main, e `pedidosParados.ts` e `site-page.ts` estão **mais
completos** lá (prazo com hora de vencimento; `approvalCardImage` em vez de `approvalSocialImage`).
Removidas depois da prova.

**Estado do disco ao fim da rodada:** 2 worktrees (a `main` e a do inventário) e nenhum ramo local sem
destino. Nada foi apagado sem antes ter sido medido contra a `main`.

## Rodada 31/12 (fechamento) — vereditos desta rodada

O que foi medido e decidido entre a madrugada e o meio-dia de 31/12, com a prova de cada coisa.

| Item | Veredito | Prova |
|---|---|---|
| `#896` `claude/fix-kit-encaixe-e-dois-kits-261231-1312` | **mergeada** `b457dc9d7` | `kitBuilder.test.ts` 50 testes verdes na worktree, `tsc --noEmit` exit 0, `eslint` exit 0; CI todo verde |
| `#897` `claude/fix-textos-sem-acento-261231-1325` | **mergeada** `e6397a54c` | `node scripts/validate-encoding.mjs` na branch: "Codificacao integra" e EXIT=0, sem a lista `PENDENTES`; CI `validate` pass 10m6s |
| `#898` `claude/chore-registro-plano-z-261231-1335` | **mergeada** `df5bb973d` | só `docs/execucao/PLANO_Z_PROGRESSO.md`; CI todo verde |
| `#868` `copilot/fix-e262-spam-301231-2340` | **fechada por substituição** | a `#899` (`claude/fix-vigia-do-comercial-261231-1332`, `b6a1f1150`) cria a **mesma migration** (`20261231010000_vigia_do_comercial_por_sequencia.sql`) e as mesmas duas funções (`site_commercial_watch`, `mark_site_commercial_watch_seen`), com `revoke/grant` completos e o aviso. O único extra dela (acento em `api/_lib/vigiaDoComercial.ts`) já está na main. Tag `arquivo/20261231/e262-868` no GitHub guarda o commit `6d12d9116` |
| `E140` coletor de erros | **já implementada e ligada** | `api/cron-watchdog.ts` chama `clientErrorAlerts` (l.10) e `cronHeartbeats`; `cron_watchdog_failed` em `api/_lib/operationalAlerts.ts:16`; agendado em `vercel.json:19`. Funil em `src/lib/analytics.ts` (`FunnelEventMap`) |
| `E262` briefing ao comercial | **coberta pela #899** | o cliente não vê retorno ainda; a #899 é o que resta no assunto |
| `E461` conta do cliente | **já estava feito** | `etapas.jsonl` diz `estado: feito` com prova de 30/12 (RPCs `correct_my_data` e `delete_my_data`, `get_my_data_access` registra leitura, telas `CustomerAccountPage` e `CustomerQuotePage`) |
| `PF-87`/`PF-120` (E140) | **sem pendência** | zero `TODO/FIXME/WIP` no código (`grep` em `src/` e `api/` = 0 linhas) |

Decisão de registo: a fila em `FILAS/Promo_Brindes_V1.md` ainda lista E140/E461 como "pode fazer agora", mas o
`etapas.jsonl` já marca E461 como feito. A fila é gerada por script e fica atrás do dado; o que vale é o
`etapas.jsonl` com prova.

**Estado do disco ao fim da rodada:** 1 worktree (a `main`) e nenhum ramo local sem destino.
## Rodada 31/12 (tarde) ? as PRs de infra e o que sobrou na fila

Medido depois do meio-dia, quando a `main` j? estava em `b823479a1` (com a #900 e a #901 dentro).

| Item | Veredito | Prova |
|---|---|---|
| `#903` `copilot/chore-garimpo-fechamento-311231` | **mergeada** `fcdccf036` | auto-merge ligado e `validate` verde; s? `docs/garimpo/INVENTARIO.md` |
| `#866` `copilot/infra-release-manual-301229-0000` | **fechada por substitui??o** | altera s? `release.yml` e `docs/ci/README.md`; ambos **id?nticos** na `main` (SHA256 `e676ac743be234a7` e `309b3aec98e8a9bc`). Tag `arquivo/20261231/pr866-release-manual` -> `9f1541e8d`. O `validate` dela estava vermelho por um HEAD em que o ?ndice saiu diferente: hoje `npm run planos:indice` n?o altera o arquivo |
| `#875` `copilot/fix-cross-browser-preview-301230-1900` | **fechada por substitui??o** | a #901 (`b823479a1`) faz o mesmo e vai al?m: WebKit tamb?m bloqueante e um relat?rio por navegador. `scripts/automation.config.json` e `scripts/liberar-preview-e2e.mjs` **id?nticos**; a fun??o do `.sh` (`ss -Hltnp`, espera da porta, aviso de `ss` ausente) e `test:e2e:cross-firefox` est?o na `main`; a doc registra as duas linhas G009. Tag `arquivo/20261231/pr875-cross-browser` -> `0b70d7f6c` |
| `#904` `claude/feat-estilo-cinco-elementos-261231-1440` | **mergeada com auto-merge** | as cinco classes que esperavam aprova??o visual ganham regra (`button--ghost`, `customer-quote-card__open`, `customer-repeat-error`, `kit-step-state`, `loading-surface__frames`) e saem da lista de pendentes do teste. 535 testes de `tests/ui` e `src/pages` verdes na worktree |
| `#902` `claude/fix-previa-do-kit-compartilhado-261231-1415` | **aberta, regra 8** | a capa da aprova??o e o cart?o social passam a exigir assinatura v?lida (`verifyApprovalToken`), fechando um token que era s? decodificado. Toca `.env.example` (nova vari?vel `CAMPAIGN_SHARE_SECRET`). 52 testes verdes, `tsc` e `eslint` limpos. Espera o dono |
| `#899` `claude/fix-vigia-do-comercial-261231-1332` | **aberta, regra 8** | mesma migration da #868, com `revoke/grant`, o aviso e o registro do aviso pelo cron. Espera a marca do coordenador |

**Estado do disco ao fim da rodada:** 1 worktree (a `main`) e nenhum ramo local sem destino.
### Rodada 31/12 (fim da tarde) — a #904, a #902 e a #899

| PR | ramo | veredito | o que a medição achou |
| --- | --- | --- | --- |
| `#904` | `claude/feat-estilo-cinco-elementos-261231-1440` | **entrou** (`1ae48bc7b`) | as cinco classes sem estilo ganharam regra, e o commit `3c80b90` do próprio autor enxugou o CSS até caber: as regras novas dividem o corpo com regras irmãs (`.customer-quote-card > a, .customer-quote-card__open`, `.customer-proposal-error, .customer-repeat-error`). O teto de 325 KiB continua igual; nada foi afrouxado |
| `#902` | `claude/fix-previa-do-kit-compartilhado-261231-1415` | **entrou** (`1c3817c66`) | capa da aprovação e cartão social só aceitam assinatura válida (`verifyApprovalToken`) |
| `#899` | `claude/fix-vigia-do-comercial-261231-1332` | **aberta, regra 8** | é a única PR aberta do repositório. Aplica migration e troca as funções do vigia do comercial. Espera a marca do coordenador |

**Medição que sobra desta rodada:** a #904 falhou no `validate` só no commit `e7c42f6c8` (CSS 325,6 KiB). O autor corrigiu antes do merge; a `main` em `1ae48bc7b` sai com o mesmo teto. Uma segunda tentativa de enxugar o CSS a partir do commit antigo foi descartada depois de medir 325,5 KiB — a correção dele já estava melhor e é a que entrou.

**Release:** o `release.yml` tem **só** `workflow_dispatch` desde que o site foi pausado. As execuções de 31/12 que aparecem como `cancelled` foram disparadas por `push` em commits anteriores a essa mudança, não por agendamento; não há fluxo repetindo a cada 20 minutos. O job que falhou (`52943433906`, 09:54) também foi um `push`, de antes da troca.

**Estado do disco:** 1 worktree (a `main` em `1ae48bc7b`) e nenhum ramo local sem destino.
