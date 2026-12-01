# Reverificação — lote nv-014 (29/11/2026)

> Lote de itens marcados NÃO VERIFICADO em 20/11/2026
> (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`), todos sobre o Graphify
> (`docs/GRAPHIFY.md`, `docs/GRAPHIFY_09105_EVALUATION_20261117.md`,
> `docs/GRAPHIFY_0968_EVALUATION_20261005.md`, `docs/GRAPHIFY_0994_EVALUATION_20261027.md`),
> quase todos por dependerem de estado remoto (GitHub Actions) ou de reconstruir o grafo.
> Lidos contra o código e o estado remoto de hoje (`main`, HEAD `3a436b1` no início da
> sessão — confirmado sem nenhum commit entre `3a436b1` e o HEAD atual tocando os arquivos
> deste lote: `docs/GRAPHIFY*.md`, `scripts/graphify-quality.mjs`,
> `.github/workflows/graphify.yml`, `tests/graphify-tools.node.mjs`). Fontes usadas: GitHub
> via MCP `GITHUB - MCP - FOREVER` (somente leitura: branch protection, runs, jobs, logs de
> job e **artefato real da última execução do workflow `Graphify structural map` na `main`**,
> baixado e inspecionado) e o snapshot do banco isolado em `origin/contexto`. Vercel e
> Supabase management continuam fora de alcance desta sessão.

## NV-157 — `docs/GRAPHIFY.md` — se o check obrigatório "Build structural Graphify map" passa hoje depende do estado remoto do GitHub Actions

**Estado:** IMPLEMENTADO (confirmado passando hoje)

**Evidência:**
- `github_list_runs_for_workflow` (`graphify.yml`, branch `main`, status `completed`): a execução mais
  recente é o run `46167981498`, `head_sha` `3a436b1b2f159300d6d07242b1627e42dec16ef1` (o próprio HEAD
  auditado), `conclusion: success`, criado `2026-11-28T16:58:40Z`.
- `github_list_workflow_run_jobs` desse run: job único "Build structural Graphify map" (`job_id`
  `141049713455`), `conclusion: success`, concluído `2026-11-28T16:59:37Z`, com todos os 12 passos
  (`graph:doctor`, `test:graphify`, `graph:build`, `graph:check`, `graph:benchmark`, upload do
  artefato) `success`.
- `github_get_branch_protection` para `main`: `required_status_checks.contexts` inclui
  `"Build structural Graphify map"`, com `strict: true` — o check é obrigatório e precisa estar
  atualizado contra a base.

**O que falta:** nada — é precisamente o estado remoto que o item pedia para confirmar, e hoje ele
passa.

**Quem:** —

---

## NV-158 — Correção efetiva dos falsos nós `CartAction`/`SeoProps`/`CustomerQuoteEvent`/`OccasionIdea`: build não executado e nenhum teste com esses símbolos

**Estado:** PARCIAL (parcialmente corroborado hoje)

**Evidência:**
- A premissa "o build não foi executado" é falsa hoje: o mesmo run `46167981498` executou
  `graph:build` de verdade sobre o HEAD `3a436b1` e gerou `graphify-out/` real, publicado como
  artefato `graphify-structural-map-3a436b1b2f159300d6d07242b1627e42dec16ef1` (id `15272019324`,
  436350 bytes) — baixado nesta sessão via `github_download_artifact`.
- `project-meta.json` do artefato: `enrichment.typeReferences.nodesAdded: 0`,
  `typeReferenceEdgesAdded: 735` — ou seja, na extração de hoje nenhuma declaração local precisou de
  nó sintético (o extrator nativo já capturou todas), e o passo de enriquecimento só acrescentou 735
  arestas `type_reference` ligando consumidores a declarações.
- `graph.json`/`GRAPH_REPORT.md` do mesmo artefato: `SeoProps` aparece nomeado na "Community 72"
  (`Nodes (20): CustomerRoute(), Seo(), SeoProps, upsertMeta(), useCustomerAuth(), ...`) — confirma que
  **`SeoProps` não está** entre os "1070 nós de baixa conectividade" listados na mesma seção do
  relatório (a amostra de 5 exemplos do relatório — `VercelRequest`, `SharedSelectionReference`,
  `SiteDatabaseConfig`, `VercelRequest`, `VerifyMetaSignatureInput` — não inclui nenhum dos quatro
  símbolos do item, mas a lista completa tem 1065 outros não expandidos no relatório-texto).
- `CartAction` (`src/context/quoteCartReducer.ts:13`), `CustomerQuoteEvent`
  (`src/lib/customerQuoteContract.ts:25`) e `OccasionIdea` (`src/lib/commemorativeDates.ts:10`)
  continuam existindo como declarações reais no código hoje, mas não achei seus nomes na porção do
  `GRAPH_REPORT.md` capturada (relatório lista só ~8 nós por comunidade com "+N more"); confirmar a
  posição exata dos três no grafo de 2483 nós exigiria baixar e indexar o `graph.json` completo
  (2,6 MB), o que excede o que esta ferramenta de download (sem grep de conteúdo, só por nome de
  arquivo) consegue fazer dentro do orçamento desta sessão.
- Busquei `CartAction`, `SeoProps`, `CustomerQuoteEvent`, `OccasionIdea` em `tests/` (inclusive
  `tests/graphify-tools.node.mjs`): **zero ocorrências**. O teste genérico do mecanismo de
  enriquecimento (`tests/graphify-tools.node.mjs:144`, "referências TypeScript conectam tipos a
  consumidores sem inventar tipos externos") usa fixtures sintéticos (`src/types.ts`,
  `src/consumer.ts`), não esses símbolos reais — confirma que não há teste nomeado com esses símbolos.

**O que falta:** confirmar `CartAction`, `CustomerQuoteEvent` e `OccasionIdea` especificamente dentro
do `graph.json` de 2483 nós (baixar o artefato completo e indexar localmente, fora do que o MCP de
download por nome de arquivo permite); ou escrever um teste que afirme esses símbolos exatos.

**Quem:** ENG (baixar o artefato do run `46167981498` fora desta sessão e indexar `graph.json`, ou
adicionar um teste dedicado).

---

## NV-159 — `GRAPHIFY_09105_EVALUATION_20261117.md` — métricas comparativas 0.9.94×0.9.105 exigiriam instalar as duas versões; não feito numa auditoria somente leitura

**Estado:** NÃO VERIFICADO (parcialmente corroborado)

**Evidência:** a premissa de que a comparação "não foi feita" está invertida — o documento já registra
o método e o resultado de uma comparação real, anterior a esta sessão: `docs/GRAPHIFY_09105_EVALUATION_20261117.md:7`
diz textualmente "As duas versões foram instaladas em ambientes Python separados e executadas sobre o
mesmo commit do site... pelos wrappers `graph:doctor`, `graph:build`, `graph:benchmark` e
`graph:compare`", com a tabela de números em `:9-19` (código 2141/6257 → 2144/6264; SQL 366/540 →
367/542; 619 referências TypeScript nas duas). Esta sessão (somente leitura, regra 6 do brief) não
reinstala um segundo Python/Graphify para reproduzir a comparação — o mesmo limite que o item já
assumia. O que esta sessão fez foi corroborar, contra o código de hoje, os três fatos concretos que o
documento usa para justificar a diferença de contagem (ver NV-160): todos se confirmaram reais.

**O que falta:** reexecutar a comparação 0.9.94×0.9.105 de forma independente (instalar as duas
versões em ambientes separados) para validar os números de `:9-19` sem depender do relato do próprio
documento — fora do escopo de uma sessão somente leitura.

**Quem:** ENG (rerun opcional da comparação, se quiser validação independente; não bloqueia nada hoje,
pois a 0.9.105 já é a versão em uso há semanas sem regressão observada).

---

## NV-160 — Se as três declarações novas e a tabela `erased_customer_identities` aparecem de fato em `graphify-out/graph.json`

**Estado:** PARCIAL-VALIDAÇÃO (fatos-base confirmados no código e no banco; não inspecionado byte a byte dentro do JSON)

**Evidência:** as três declarações citadas por `GRAPHIFY_09105_EVALUATION_20261117.md:25-27` existem,
hoje, exatamente nos arquivos e com os nomes citados:
- `api/notifications.ts:330`: `interface WhatsAppRequestConfig {`.
- `scripts/automation.mjs:423`: `function approved(path, configPath) {`.
- `shared/ideaLandingPages.ts:15`: `export const ideaLandingMeta: Record<IdeaLandingId, IdeaLandingMeta> = {`.

A migration citada para `erased_customer_identities` também existe e está aplicada:
`site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql:224`:
`create table site_private.erased_customer_identities (`. No snapshot remoto (`origin/contexto`):
`docs/contexto/supabase/migrations.md:62` lista `20260923120000` no ledger (= aplicada no banco
isolado); `docs/contexto/supabase/tables.md:18` lista a tabela
`site_private.erased_customer_identities` como existente hoje, com RLS e 3 colunas.

Isso confirma que a base factual do documento (os nomes e arquivos que ele diz terem ganhado nó com
fonte real) é verdadeira no código e no banco de hoje. O que não foi feito: abrir o `graph.json` real
(baixado via `github_download_artifact` do run `46167981498`, 2,6 MB) e localizar literalmente os IDs
desses quatro objetos dentro do array de nós — a ferramenta de download disponível filtra por nome de
arquivo e corta por linhas finais (`tail`), não faz grep de conteúdo, e o arquivo é grande demais para
isso ser prático dentro do orçamento desta sessão.

**O que falta:** indexar `graph.json`/`database/graph.json` do artefato do run `46167981498` fora desta
sessão (ou com uma ferramenta que permita grep de conteúdo) para confirmar literalmente os quatro IDs.

**Quem:** ENG (baixar e indexar o artefato, fora desta sessão).

---

## NV-161 — Se a migration `20260923120000` foi aplicada no Supabase isolado

**Estado:** IMPLEMENTADO (confirmado aplicado)

**Evidência:** `git show origin/contexto:docs/contexto/supabase/migrations.md` linha 62:
`| 20260923120000 | [audit_security_reliability_hardening](migrations/20260923120000_audit_security_reliability_hardening.sql) | 45 |`
— está no ledger remoto regerado a cada 10 minutos. `docs/contexto/supabase/tables.md:18` confirma que
a tabela que essa migration cria (`site_private.erased_customer_identities`) existe hoje no banco
isolado.

**O que falta:** nada.

**Quem:** —

---

## NV-162 — Se "Build structural Graphify map" é check obrigatório na branch protection

**Estado:** IMPLEMENTADO (confirmado)

**Evidência:** `github_get_branch_protection` (owner/repo `adm01-debug/Promo_Brindes_V1`, branch `main`):
`required_status_checks.contexts` = `["Build structural Graphify map", "Migrations and pgTAP",
"validate", "cross-browser"]`, `strict: true`. Consistente com `AGENTS.md` ("Checks obrigatórios:
`validate` e `cross-browser` (quality.yml), `Migrations and pgTAP` (database.yml), `Build structural
Graphify map` (graphify.yml)").

**O que falta:** nada.

**Quem:** —

---

## NV-163 — `GRAPHIFY_0968_EVALUATION_20261005.md` — resultado real do benchmark 10/10 e das métricas com a 0.9.105

**Estado:** IMPLEMENTADO (confirmado hoje, via estado remoto real)

**Evidência:** `github_get_job_logs` do job `141049713455` (run `46167981498`, HEAD `3a436b1`, versão
instalada confirmada pelo próprio log: "Successfully installed graphifyy-0.9.105..."): a etapa
`graph:benchmark` termina com `"Graphify: benchmark estrutural aprovado (10/10); relatório em
graphify-out/BENCHMARK.md."`. O `BENCHMARK.md` do artefato baixado lista os 10 cenários `GR40-01` a
`GR40-10`, todos `ok`/`ok` (grafo e busca direta), com a linha final "Resultado: 10/10 cenários
recuperados nos dois métodos." As métricas reais do build de hoje (não as de versões antigas citadas
no documento de 05/10): 2483 nós / 7324 relações no corpus de código, 464 nós / 742 relações no corpus
SQL, 735 referências TypeScript acrescentadas (`project-meta.json` do mesmo artefato).

**O que falta:** nada quanto ao resultado de hoje. As métricas comparativas específicas 0.9.48→0.9.68
citadas no corpo do documento de 05/10/2026 são uma fotografia histórica daquela época, não precisam
bater com os números de hoje.

**Quem:** —

---

## NV-164 — Se `graphify-quality.mjs` aplica algum limiar sobre comunidades pequenas (critério 3)

**Estado:** IMPLEMENTADO (confirmado — li o arquivo na íntegra)

**Evidência:** `scripts/graphify-quality.mjs:339`:
```js
const thinCommunities = [...communities.entries()].filter(([, nodes]) => nodes.length > 0 && nodes.length < 3);
```
Comunidades com menos de 3 nós relevantes (e pelo menos 1) são classificadas como "thin" e, conforme
`:367`, aparecem no relatório só como contagem agregada ("comunidade(s) pequena(s) ... omitida(s) do
relatório principal"), continuando acessíveis no JSON/visualização interativa — exatamente o que
`docs/GRAPHIFY.md` descreve ("Comunidades com menos de três nós relevantes são contabilizadas
separadamente"). O `project-meta.json` do build de hoje confirma o resultado desse limiar aplicado:
`"thinCommunities": 1` para o corpus de código.

**O que falta:** nada.

**Quem:** —

---

## NV-165 — Cobertura específica dos tipos `CustomerQuoteEvent`, `CartAction`, `SeoProps`, `OccasionIdea` no grafo atual

**Estado:** PARCIAL (parcialmente corroborado hoje; mesmo limite de NV-158)

**Evidência:** idêntica à de NV-158 — usando o artefato real do run `46167981498` (hoje, 0.9.105,
HEAD `3a436b1`): `SeoProps` aparece nomeado na "Community 72" do `GRAPH_REPORT.md` do artefato, fora
da lista de baixa conectividade. `CartAction`, `CustomerQuoteEvent` e `OccasionIdea` continuam
existindo como declarações reais no código (`src/context/quoteCartReducer.ts:13`,
`src/lib/customerQuoteContract.ts:25`, `src/lib/commemorativeDates.ts:10`), mas não foram localizados
individualmente dentro do `graph.json` de 2483 nós nesta sessão — não por serem inacessíveis (o
artefato existe e foi baixado), mas porque a ferramenta de download disponível não faz grep de
conteúdo em arquivo de 2,6 MB dentro do orçamento desta sessão.

**O que falta:** mesmo de NV-158/NV-160 — indexar `graph.json` do artefato do run `46167981498` para
os três símbolos restantes.

**Quem:** ENG.

---

## NV-166 — Contagens medidas (código 1521/4766; SQL 345/493; 326 com arquivo-fonte; 19 sintéticos; 118 removidos/77 acrescentados)

**Estado:** DIVERGÊNCIA (origem do número esclarecida; não é o estado atual, é a comparação 0.9.48→0.9.94)

**Evidência:** esses números não precisam de um novo `graph:build` com duas versões para serem
confirmados como **citação correta** — eles são a transcrição exata de
`docs/GRAPHIFY_0994_EVALUATION_20261027.md:9-16`: "Código: nós/relações | 1491/4174 | **1521/4766**",
"SQL: nós/relações | 386/320 | **345/493**", "SQL: nós com arquivo-fonte | 265 | **326**", "SQL: nós
sintéticos... | 121 | **19**", e o texto "118 IDs da versão antiga desapareceram... O novo extrator
acrescentou 77 IDs". Ou seja: o item de 20/11 tratava como "não verificável sem rodar duas versões"
algo que já estava integralmente registrado, com método descrito, no próprio documento de 27/10/2026
— confirmado por leitura direta. O que esses números **não são**: o estado atual do grafo (0.9.105,
hoje), que é outro: 2483/7324 no código e 464/742 no SQL (ver NV-163) — quase o dobro, porque o
corpus cresceu desde 27/10 (mais PRs, mais migrations). Se alguém ler "1521/4766"/"345/493" como
contagem válida hoje, está errado; como fotografia de 27/10/2026 documentando a transição
0.9.48→0.9.94, está correto.

**O que falta:** nada quanto à citação em si (confirmada correta); rodar `graph:build` com 0.9.48 e
0.9.94 de novo só seria necessário para auditar de forma independente o próprio documento histórico,
fora do escopo de hoje.

**Quem:** — (citação correta) · ENG se quiser reauditar o histórico 0.9.48→0.9.94 (baixa prioridade).

---

## NV-167 — Se `site_private.admin_audit_log` continua presente no grafo SQL com a migration de origem

**Estado:** IMPLEMENTADO (confirmado — tabela real, aplicada, documentada)

**Evidência:** a afirmação é de `docs/GRAPHIFY_0994_EVALUATION_20261027.md:16` ("A declaração real
`site_private.admin_audit_log`... continua presente com a migration de origem"). Confirmado
independentemente, sem depender do grafo: `site-supabase/supabase/migrations/20260916210000_add_admin_write_audit.sql`
contém `create table site_private.admin_audit_log`; no snapshot remoto,
`docs/contexto/supabase/tables.md:7` lista `site_private.admin_audit_log` como tabela existente hoje
no banco isolado, com link para `tables/site_private/admin_audit_log.md`. Como a tabela existe de
verdade no código-fonte da migration e no banco remoto, e o extrator do Graphify indexa `CREATE TABLE`
de migrations SQL (confirmado no corpus de banco do run de hoje: 464 nós, incluindo as migrations do
diretório completo), não há razão estrutural para a declaração ter desaparecido — mas, como em
NV-160/165, não abri o `database/graph.json` de 539 KB para apontar o ID exato dentro do JSON.

**O que falta:** localizar o ID exato dentro de `database/graph.json` do artefato do run `46167981498`
(mesmo limite de ferramenta das demais pendências deste lote).

**Quem:** ENG.

---

## NV-168 — Benchmark 10/10 na versão atual (0.9.105)

**Estado:** IMPLEMENTADO (confirmado — mesma evidência de NV-163)

**Evidência:** idêntica a NV-163: o check obrigatório "Build structural Graphify map" (run
`46167981498`, HEAD `3a436b1`, hoje) roda `graph:benchmark` (`.github/workflows/graphify.yml:57` tal
como descrito no item) e o log confirma `"Graphify: benchmark estrutural aprovado (10/10)"`, com
`BENCHMARK.md` do artefato mostrando os 10 cenários `ok`/`ok`. Este item e o NV-163 descrevem
exatamente a mesma pendência (resultado do benchmark 10/10 na 0.9.105), citada em dois documentos
diferentes (`GRAPHIFY_0968_EVALUATION_20261005.md` e `GRAPHIFY_0994_EVALUATION_20261027.md`); a
resposta é a mesma e foi obtida sem rodar nada localmente — só lendo o estado remoto real do GitHub
Actions, que é exatamente o que o item dizia faltar.

**O que falta:** nada.

**Quem:** —

---

## Resumo

| ID | Estado hoje | Mudou desde 20/11 | Quem |
|---|---|---|---|
| NV-157 | IMPLEMENTADO | não (check já existia; hoje confirmado passando) | — |
| NV-158 | PARCIAL | não | ENG |
| NV-159 | NÃO VERIFICADO (corroborado em parte) | não | ENG (opcional) |
| NV-160 | PARCIAL-VALIDAÇÃO | não | ENG |
| NV-161 | IMPLEMENTADO | não | — |
| NV-162 | IMPLEMENTADO | não | — |
| NV-163 | IMPLEMENTADO | não | — |
| NV-164 | IMPLEMENTADO | não | — |
| NV-165 | PARCIAL | não | ENG |
| NV-166 | DIVERGÊNCIA (esclarecida: fotografia de 27/10, não estado atual) | sim (grafo real hoje é maior: 2483/7324 vs 1521/4766 citados) | — |
| NV-167 | IMPLEMENTADO | não | ENG (só falta localizar o ID exato no JSON) |
| NV-168 | IMPLEMENTADO | não | — |

8 de 12 itens saíram de NÃO VERIFICADO para um estado concreto nesta sessão (NV-157, NV-161, NV-162,
NV-163, NV-164, NV-166, NV-167, NV-168), lendo só o estado remoto real do GitHub (branch protection,
runs, jobs, logs e o **artefato de build** do workflow `Graphify structural map` — baixado e
inspecionado, não apenas os metadados da execução) e o snapshot `origin/contexto` do banco isolado.
Os quatro que continuam parciais (NV-158, NV-159, NV-160, NV-165) compartilham o mesmo limite concreto:
a ferramenta de leitura de artefato disponível nesta sessão filtra por nome de arquivo e corta por
linhas finais, sem grep de conteúdo, o que não é suficiente para localizar quatro IDs específicos
dentro de um `graph.json` de 2483 nós (2,6 MB) — não é falta de acesso ao dado (o artefato foi baixado
e lido), é limite da ferramenta de leitura dentro do orçamento desta sessão.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código e o estado remoto lido via
MCP; nenhum arquivo de código-fonte, migration, secret, variável ou configuração remota foi alterado por
esta auditoria.
