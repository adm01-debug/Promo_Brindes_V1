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
