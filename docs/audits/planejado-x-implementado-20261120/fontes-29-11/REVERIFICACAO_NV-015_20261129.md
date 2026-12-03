# Reverificação — lote nv-015 (29/11/2026)

> Lote de itens marcados NÃO VERIFICADO em 20/11/2026 (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`),
> quase todos por dependerem de estado remoto. Lidos contra o código e o estado remoto de hoje
> (`main`, HEAD `3a436b1`, origin/main 28/11/2026, mais os commits locais de reverificação desta sessão
> até `dbe0bef`, nenhum deles tocando os arquivos citados abaixo). Fontes usadas: GitHub via MCP
> `GITHUB - MCP - FOREVER` (somente leitura: runs, jobs, logs de job) e o snapshot do banco isolado em
> `origin/contexto`. Vercel (env vars, Analytics, Speed Insights) e Supabase management continuam fora
> de alcance desta sessão.

## NV-169 — `GRAPHIFY_IMPLEMENTATION_20260911.md:19,22` — números históricos da extração (126/929/2.045 em `84847d5`) e SHA-256 `4604a2c0…`

**Estado:** NÃO VERIFICADO

**Evidência:** `git cat-file -t 84847d5` confirma que o commit existe (`84847d5 feat(ux): amplia continuidade
segura do briefing`). Os números citados (126 arquivos, 929 nós, 2.045 relações) e o hash SHA-256 são,
pela própria redação do documento, uma fotografia desse commit específico — não do HEAD de hoje. O
`graph:build` de hoje (ver NV-170) já produz 2.483 nós/7.324 relações em 294 arquivos de código, números
muito diferentes, o que é esperado (o repositório cresceu). Confirmar os números históricos exigiria fazer
checkout de `84847d5`, reconstruir o grafo com a toolchain Graphify daquele momento e comparar hash — uma
operação pesada (checkout de commit antigo + rebuild) fora de proporção para este item isolado num lote
somente-leitura, e sem relação com o estado atual do produto.

**O que falta:** checkout de `84847d5`, `npm run graph:build` nesse commit e comparação dos números/hash
com o que o relatório de 11/09 registrou.

**Quem:** ENG (se algum dia for preciso auditar a fidelidade do registro histórico; sem urgência — não
afeta o comportamento atual do Graphify).

---

## NV-170 — `GRAPHIFY_IMPLEMENTATION_20260911.md` — resultado atual do benchmark (10/10) e do `graph:status` na CI

**Estado:** IMPLEMENTADO (confirmado hoje via CI)

**Evidência:** workflow `Graphify structural map`, run `46167981498` (push em `main`, HEAD `3a436b1`,
2026-11-28T16:58:40Z), job "Build structural Graphify map" (`id 141049713455`), conclusão `success`. Log
do passo "Build and validate structural map":
- `npm run graph:check` → `"Graphify: ATUAL — 2483 nós, 7324 relações; commit de origem
  3a436b1b2f159300d6d07242b1627e42dec16ef1."` (2026-11-28T16:59:31Z) — o grafo publicado bate com o commit
  que o gerou, exatamente o que `graph:status`/`graph:check` deveria garantir em CI.
- `npm run graph:benchmark` → `"Graphify: benchmark estrutural aprovado (10/10); relatório em
  graphify-out/BENCHMARK.md."` (2026-11-28T16:59:34Z).

Isso é o próprio run da CI que validou o HEAD lido nesta reverificação (mesmo SHA `3a436b1` desta sessão),
não uma simulação local nem um número antigo.

**O que falta:** nada.

**Quem:** —

---

## NV-171 — `GRAPHIFY_IMPLEMENTATION_20260911.md:15` — "recuperação documentada" (bloco 41–50) não é evidência de código

**Estado:** IMPLEMENTADO (achado o código por trás da documentação)

**Evidência:** a dúvida original estava certa em dizer que a linha 15 por si só (uma célula de tabela em
`docs/`) não prova nada; mas o mecanismo que ela resume existe em código, não só em prosa:
- `docs/GRAPHIFY.md:84-86` (seção "Recuperação"): "A promoção do grafo é atômica… Se a geração falhar, o
  último `graphify-out/` válido permanece intacto. Remova somente o diretório de trabalho
  `.graphify-work/`… e execute `npm run graph:build` novamente."
- `scripts/graphify-local.mjs`: a promoção copia o candidato para um arquivo temporário e só então faz
  `rename()` atômico sobre o grafo publicado (`:837,846`, função `atomic()` em `:228-232` usada em vários
  pontos — `:869,911,983,1156`), e a trava de build órfã (processo morto) é recuperada enquanto a de um
  processo vivo é respeitada (confirmado também no teste "trava de build órfã (processo morto) é
  recuperada; trava de processo vivo é respeitada" que passou no job da NV-170, run `46167981498`).
- O próprio `GRAPHIFY_IMPLEMENTATION_20260911.md:22` relata a simulação desse comportamento: "a geração foi
  executada com binário controladamente indisponível. Ela falhou sem promoção; o SHA-256 de
  `graphify-out/graph.json` foi preservado" — consistente com o `rename()` atômico: nada substitui o grafo
  válido até o candidato ser validado por completo.

**O que falta:** nada — a célula da tabela resume corretamente um mecanismo real, verificável em
`scripts/graphify-local.mjs` e documentado operacionalmente em `docs/GRAPHIFY.md`.

**Quem:** —

---

## NV-172 — `GUIA_DE_VOZ.md:3` — validação de marketing e aprovação das quatro frases pelo responsável

**Estado:** NÃO VERIFICADO

**Evidência:** `docs/GUIA_DE_VOZ.md:3` afirma em prosa que "a aprovação das quatro frases e de 'nosso time
de especialistas' veio do responsável pelo produto", mas não cita nenhum registro rastreável (data, autor,
canal). Diferente da aprovação visual, que tem um mecanismo formal — `docs/aprovacoes-visuais/` e
`docs/agentes/aprovacao-visual-design.md`, com commit dedicado (`a771c02`, PR #239, "registro rastreável de
aprovação visual") —, não existe pasta ou convenção equivalente para aprovação de voz/copy: busquei por
`GUIA_DE_VOZ`/"aprovação de frase"/"frase aprovada" em `docs/agentes/` e em `docs/aprovacoes-visuais/` e não
encontrei nenhum registro cruzado. É um fato humano sem artefato verificável no repositório, e continua
sem um.

**O que falta:** se o dono quiser rastreabilidade equivalente à visual, criar um registro (data/autor) para
aprovações de copy, nos mesmos moldes do PF-56. Sem isso, a afirmação do documento permanece não
verificável por este tipo de sessão.

**Quem:** CONTEÚDO/DONO (decidir se vale criar o registro) · PESSOAS (quem aprovou, para confirmar o fato).

---

## NV-173 — `GUIA_DE_VOZ.md` — testes de compreensão com compradores

**Estado:** NÃO VERIFICADO

**Evidência:** item depende de sessões com participantes reais (compradores); por natureza não produz
artefato de código. Busquei por "teste de compreensão", "usability" e "compradores" em `docs/` e
`docs/audits/` e só encontrei referências ao planejamento da pesquisa (ex.: Etapa 2 do
`LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md`, ver NV-179), nunca um relatório de execução real.

**O que falta:** agendar e executar a pesquisa com usuários; nenhuma leitura de código substitui isso.

**Quem:** PESSOAS (UX/Comercial, recrutar e conduzir as sessões).

---

## NV-174 — `GUIA_DE_VOZ.md` — varredura exaustiva de toda string de erro/instrução não foi feita linha a linha

**Estado:** NÃO VERIFICADO

**Evidência:** não existe nenhuma ferramenta automatizada de lint/teste para concordância de voz ou
"promessas não verificadas" no texto da UI: `grep -rl "GUIA_DE_VOZ\|voz\b" scripts/ tests/ package.json
.github/workflows/` não encontra nada além de um artefato de cache Python não relacionado
(`scripts/regras_negocio/__pycache__/test_indice.cpython-313.pyc`). Uma varredura manual linha a linha de
toda string de erro/instrução do front e das funções serverless (centenas de arquivos em `src/`, `api/`)
é, por definição, uma exploração ampla — a regra do `AGENTS.md` pede subagente dedicado para isso, não um
item de um lote de reverificação de 12 itens.

**O que falta:** construir um script de lint de tom (ou um checklist manual) e rodá-lo contra todas as
strings voltadas ao usuário; ou delegar a um subagente dedicado à auditoria completa do Guia de Voz.

**Quem:** ENG (criar/rodar a varredura, fora do escopo pontual desta sessão).

---

## NV-175 — `LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` Etapa 37 — `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` em produção na Vercel

**Estado:** NÃO VERIFICADO

**Evidência:** código pronto e ligado por padrão a `false`: `src/lib/siteFeatureFlags.ts:7` —
`export const persistentSharedSelectionsEnabled = import.meta.env.VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED
=== 'true'`; `.env.example:38` documenta o padrão `false`; `src/vite-env.d.ts:13` tipa a variável. As três
migrations de que a função depende já estão aplicadas no ledger remoto, lido em
`origin/contexto:docs/contexto/supabase/migrations.md`: `20260910130000_customer_adjustments_and_preferences`,
`20260910140000_preserve_item_decision_group` e `20260911170000_add_revocable_shared_selections`. O único
dado que falta é o valor real da variável `VITE_*` configurada na Vercel em produção, o que exige o painel
ou a API de gestão da Vercel — inacessível a esta sessão. Mesma conclusão já registrada para a mesma flag
em `docs/REVERIFICACAO_NV-003_20261129.md` (NV-027), nesta mesma sessão.

**O que falta:** ler `vercel env ls` (ou painel) para o valor real de `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED`
em produção.

**Quem:** DONO (acesso à Vercel) ou ENG-REGRA8 se um MCP de gestão da Vercel for liberado depois.

---

## NV-176 — `LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` Etapa 45 — provedor Resend/domínio/remetente e WhatsApp Cloud configurados em produção

**Estado:** NÃO VERIFICADO

**Evidência:** código do lado da aplicação está pronto e já testado nesta sessão (ver NV-003/NV-028 do
lote anterior e `api/notifications.ts`), mas as credenciais reais são deliberadamente mantidas fora do
GitHub: `.env.example:62-82` nomeia `RESEND_API_KEY`, `SITE_EMAIL_FROM`, `RESEND_WEBHOOK_SECRET`,
`WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_QUOTE_TEMPLATE`,
`WHATSAPP_GRAPH_API_VERSION`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, todas comentadas
como "cole somente na Vercel" — ou seja, por desenho elas não existem como secret do GitHub Actions
(`github_list_actions_secrets`, consultado no lote nv-003, só lista os 6 secrets de CI: `E2E_PADRAO_EMAIL`/
`_PASSWORD`, `RESEND_API_KEY`(nota: o nome aparece como secret de CI, mas é usado só para os testes de
integração do pipeline, não para confirmar o valor de produção na Vercel) `SITE_SUPABASE_DB_URL`,
`SUPABASE_ACCESS_TOKEN`, `VERCEL_TOKEN`). Confirmar domínio/remetente autenticado no Resend e a
configuração do WhatsApp Cloud API em produção exige o painel desses dois provedores e/ou da Vercel —
nenhum deles acessível por MCP nesta sessão.

**O que falta:** confirmar no painel do Resend (domínio autenticado, remetente) e no painel da Meta/WhatsApp
Cloud API (número, template aprovado) que a configuração de produção está ativa.

**Quem:** DONO (acesso aos painéis Resend/Meta) ou ENG-REGRA8 se as credenciais forem compartilhadas com
MCP depois.

---

## NV-177 — `LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` Etapa 49 — recebimento real dos eventos customizados no Vercel Analytics e suporte do plano contratado

**Estado:** NÃO VERIFICADO

**Evidência:** código pronto: `package.json:115` declara `@vercel/analytics@^2.0.1`; `src/App.tsx:2`
importa `Analytics` de `@vercel/analytics/react` e o componente é montado na árvore (confirmado no mesmo
arquivo). O smoke de produção já confirma que o script de Analytics carrega (`Analytics 200`, run
`46167981573` do `release.yml`, citado em NV-033 do lote nv-003), mas isso só prova que o script é servido
— não que os eventos customizados (cliques, solicitações persistidas) chegam de fato ao painel da Vercel
nem que o plano contratado suporta eventos personalizados, como a própria Etapa 49 exige confirmar antes
de depender deles. O painel de Analytics da Vercel e os termos do plano não são legíveis por esta sessão.

**O que falta:** abrir o painel de Vercel Analytics (Custom Events) e confirmar: (1) os eventos definidos
em `src/lib/analytics.ts` aparecem com os nomes esperados; (2) o plano contratado inclui eventos
personalizados.

**Quem:** DONO (acesso ao painel Vercel/Analytics e aos termos do plano).

---

## NV-178 — `LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` Etapa 47 — dados de campo do Speed Insights no percentil 75

**Estado:** NÃO VERIFICADO

**Evidência:** código pronto: `package.json:116` declara `@vercel/speed-insights@^2.1.0`; `src/App.tsx:3,105`
importa e monta `<SpeedInsights beforeSend={redactTelemetryUrl} />`. Os números de campo (LCP/INP/CLS no
p75, por dispositivo) só existem no painel de Speed Insights da Vercel, que acumula dados de visitantes
reais ao longo do tempo — não há API ou MCP desta sessão que os exponha, e a própria Etapa 47 do plano já
avisa para "não declarar aprovação de campo sem dados".

**O que falta:** abrir o painel de Speed Insights da Vercel e ler LCP/INP/CLS no p75 por dispositivo.

**Quem:** DONO (acesso ao painel Vercel/Speed Insights).

---

## NV-179 — `LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` Etapas 2, 3 e 5 — sessões com compradores, acervo autorizado e protótipos aprovados

**Estado:** NÃO VERIFICADO

**Evidência:** as três etapas (`:121,123,127`) descrevem trabalho humano sem artefato de código esperado:
"planejar sessões com uma pequena amostra" de compradores (2), "inventariar fotos, vídeos, logotipos…
registrar direitos de uso" (3), "desenhar home, coleção, detalhe e seleção… aprovar escopo" (5). Busquei por
"acervo autorizado", "direitos de uso" e "protótipo aprovado" em `docs/` e não encontrei um inventário de
mídia com responsável/fonte registrados, nem um registro de aprovação de protótipo de jornada (distinto do
registro de aprovação visual pontual do PF-56, que é por mudança de tela, não por protótipo de jornada
completa).

**O que falta:** nada de código a verificar; os três itens dependem de artefatos humanos (ata de sessão com
compradores, inventário de acervo com direitos, protótipo aprovado) que não existem hoje no repositório.

**Quem:** PESSOAS (UX/Comercial para as sessões) · DONO/Marca (inventariar e autorizar o acervo) ·
Design/Engenharia (prototipar e registrar a aprovação de escopo).

---

## NV-180 — `LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` Etapa 50 — preview isolado e execução real do rollback automático

**Estado:** PARCIAL-VALIDAÇÃO (código do rollback confirmado; nunca exercitado de verdade)

**Evidência:** o código do rollback automático pós-promoção existe e está correto: `.github/workflows/release.yml`
captura o deployment ativo antes de promover (`:168-188`, "Capture the currently active deployment for
rollback"), e, se o smoke pós-promoção falhar, o job seguinte (`:298-323`) faz `vercel promote
$PREVIOUS_DEPLOYMENT_ID` e restaura os dois aliases (produção e `git-main`), verificando cada um
(`:301-321`). Isso resolve o lado de design do item.

O lado de "execução real" segue sem prova: amostrei as 10 execuções mais recentes de `release.yml` com
falha (`github_list_runs_for_workflow`, status `failure`) e inspecionei os jobs das 3 mais recentes
(`45290616100`, `45058870620`, `44506561186`) — em todas elas a falha ocorreu **antes** do job "Build and
deploy to Vercel production" (gate de branch protegido ou aplicação de migration), que aparece como
`skipped` nas três. Ou seja, nenhuma das falhas recentes chegou a promover um candidato e descobrir
problema no smoke pós-promoção — o caminho de rollback real (`vercel promote` + `vercel alias set` sobre o
deployment anterior) nunca foi de fato exercitado por uma falha genuína nesta amostra. Não encontrei
nenhum log de `rollback.log`/`branch-alias-rollback.log` com conteúdo real nas execuções inspecionadas.
Não há, também, nenhum runbook ou registro de um ensaio deliberado (disparo manual de falha) em ambiente de
preview isolado para validar o rollback sem usar produção.

**O que falta:** um ensaio deliberado (ex.: branch de teste que force o smoke pós-promoção a falhar de
propósito, longe de produção) para provar o caminho de rollback de ponta a ponta; ou aguardar/registrar a
primeira ocorrência real e confirmar que os dois aliases voltaram ao deployment anterior.

**Quem:** ENG-REGRA8 (desenhar e autorizar o ensaio, pois toca o workflow de release/produção — regra 8 do
Fluxo Git).

---

## Resumo

| ID | Estado hoje | Mudou desde 20/11 | Quem |
|---|---|---|---|
| NV-169 | NÃO VERIFICADO | não | ENG (baixa prioridade) |
| NV-170 | IMPLEMENTADO | não (reconfirmado hoje via CI) | — |
| NV-171 | IMPLEMENTADO | não | — |
| NV-172 | NÃO VERIFICADO | não | CONTEÚDO/DONO · PESSOAS |
| NV-173 | NÃO VERIFICADO | não | PESSOAS |
| NV-174 | NÃO VERIFICADO | não | ENG |
| NV-175 | NÃO VERIFICADO | não | DONO |
| NV-176 | NÃO VERIFICADO | não | DONO |
| NV-177 | NÃO VERIFICADO | não | DONO |
| NV-178 | NÃO VERIFICADO | não | DONO |
| NV-179 | NÃO VERIFICADO | não | PESSOAS / DONO / Design-Engenharia |
| NV-180 | PARCIAL-VALIDAÇÃO | não (código já existia; só agora confirmado nunca exercitado) | ENG-REGRA8 |

2 de 12 itens saíram de NÃO VERIFICADO para IMPLEMENTADO nesta sessão (NV-170, NV-171), usando GitHub MCP
(logs de job da CI) e leitura de código. NV-180 ganhou uma resposta concreta (o código do rollback existe e
está correto, mas nunca foi exercitado por uma falha real nas execuções recentes de `release.yml`), por
isso passa de NÃO VERIFICADO para PARCIAL-VALIDAÇÃO. Os demais 9 itens continuam NÃO VERIFICADO: quatro
dependem de acesso que esta sessão não tem (painéis Vercel — env vars, Analytics, Speed Insights — e
provedores Resend/WhatsApp: NV-175 a NV-178, mais NV-176 cobrindo os dois provedores), três (NV-172, NV-173,
NV-179) cobrem fatos humanos sem artefato possível no repositório, NV-169 exige reconstruir o grafo num
commit histórico e NV-174 exige uma varredura exaustiva fora do escopo pontual deste lote.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código e o estado remoto lido via
MCP; nenhum arquivo de código-fonte, migration, secret, variável ou configuração remota foi alterado por
esta auditoria.
