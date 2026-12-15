# Auditoria "planejado × implementado" — `scripts/ai-context/README.md` (29/11/2026)

> Repo `adm01-debug/Promo_Brindes_V1`, HEAD `3a436b1` (origin/main, 28/11/2026). Base da auditoria
> anterior: `a9dab6d` (20/11) — `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`, tratado aqui
> apenas como histórico, nunca como prova. Leitura integral de `scripts/ai-context/README.md`
> (86 linhas) e verificação de cada afirmação contra `scripts/ai-context/gerar.mjs` (1015 linhas),
> `scripts/ai-context/cenarios.mjs`, `scripts/ai-context/gerar.unit.mjs`, `ai-context.config.json`,
> `package.json` e `.github/workflows/contexto.yml`. Nenhum dos arquivos auditados foi tocado pelos
> 46 commits entre `a9dab6d..HEAD` (`git log --oneline a9dab6d..HEAD -- scripts/ai-context/
> ai-context.config.json .github/workflows/contexto.yml` não retorna nada) — o estado é o mesmo
> de 20/11, mas não estava citado no documento de 20/11 (nenhum resultado para `ai-context` em
> `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`, exceto o item de cadência abaixo).

## Resultado em uma linha

26 afirmações verificadas, 24 batem com o código. 2 divergências: a cadência "10 min" do
contexto (documentada em três lugares, inclusive no nome do próprio workflow) é hoje horária
desde `#140`; e o README diz que `cenarios.mjs` "não está ligado a npm script", mas
`contexto:ia:cenarios` existe em `package.json` desde o mesmo PR que criou o README (`#130`).

## DIVERGÊNCIAS

### 1. "a cada 10 min" — o cron real é horário desde novembro

- **Onde o documento afirma:** `scripts/ai-context/README.md:62-63` — "O workflow
  `.github/workflows/contexto.yml` roda o gerador a cada push em `main` e **a cada 10 min**".
  O próprio workflow reforça o mesmo engano: `name: Contexto para agentes de IA (10 min)`
  (`contexto.yml:14`) e o comentário `# gatilho: push em main ... ; a cada 10 min (minuto 7)`
  (`contexto.yml:2`).
- **O que o código faz:** `.github/workflows/contexto.yml:49` — `cron: '7 * * * *'` dispara uma
  vez por hora, no minuto 7 (não "7-57/10 * * * *", que seria de 10 em 10 minutos).
- **Causa:** commit `15d0af6` — "chore: contexto agendado de 10 min para 1x/hora (#140)" —
  mudou o cron de `'7-57/10 * * * *'` para `'7 * * * *'` e não atualizou nem o `name:`/comentário
  do workflow, nem `scripts/ai-context/README.md`, nem `AGENTS.md`, nem
  `docs/agentes/contexto-agentes.md`. `15d0af6` é ancestral de `a9dab6d` (`git merge-base
  --is-ancestor 15d0af6 a9dab6d` = verdadeiro): a divergência já existia em 20/11 e continua sem
  correção — nenhum dos 46 commits de `a9dab6d..HEAD` toca esses arquivos.
- **Já estava mapeada:** `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:311` (`NOVO-DOC-01`)
  e `:360`, mas só citando `AGENTS.md` e `docs/agentes/contexto-agentes.md` — não citava
  `scripts/ai-context/README.md:62-63`, que repete a mesma afirmação errada.
- **Impacto prático:** qualquer agente que leia "10 min" e assuma que o snapshot da branch
  `contexto` tem no máximo ~10 min de atraso está errado por até ~53 min (pior caso dentro da
  hora) — relevante porque o próprio `AGENTS.md` instrui "Antes de qualquer tarefa" a usar esse
  snapshot como "estado real".
- **ref_anterior:** `NOVO-DOC-01`. **Quem resolve:** ENG (corrigir texto em três arquivos;
  restaurar a cadência de 10 min de verdade seria mudança de workflow/custo de CI → ENG-REGRA8,
  decisão do dono).

### 2. "não está ligado a npm script" — `cenarios.mjs` tem script próprio desde o PR que criou o README

- **Onde o documento afirma:** `scripts/ai-context/README.md:24-25` — "**Cenários:**
  `node scripts/ai-context/cenarios.mjs [--only <trecho>] [--keep]` monta ~240 repositórios
  sintéticos ... **Não está ligado a npm script nem a workflow**: rode à mão ao mexer no gerador."
- **O que o código faz:** `package.json:86` — `"contexto:ia:cenarios": "node
  scripts/ai-context/cenarios.mjs"`. O script existe desde o commit `223e655` ("fix: endurece e
  cobre com testes todos os scripts do repositório (#130)"), o mesmo commit que criou
  `scripts/ai-context/README.md` — ou seja, a frase já nasceu incorreta na parte "nem npm
  script"; a parte "nem workflow" continua verdadeira (`grep -rn "cenarios"
  .github/workflows/` não acha nada).
- **Severidade:** baixa — é só um atalho opcional a mais para rodar o mesmo comando, não muda
  comportamento nem é chamado por CI, mas o texto afirma categoricamente "não está ligado a npm
  script", o que é falso.
- **ref_anterior:** nenhum (não aparece em `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`).
  **Quem resolve:** ENG.

## IMPLEMENTADO (evidência por item)

| # | Afirmação do README | Evidência no código | Linha do README |
|---|---|---|---|
| 1 | Saídas JSON + `INDEX.md` com rotas, menu, módulos, componentes, hooks, rotas HTTP backend, banco, testes, CI, scripts, convenções, baseline | `gerar.mjs:895-909` monta `rotas.json`, `modulos.json`, `componentes.json`, `hooks.json` (inferido), `banco.json`, `testes.json`, `convencoes.json`, `baseline.json`, `INDEX.md` | 3-4 |
| 2 | Genérico: React/Next/Vue/Svelte/Nuxt/Remix/Astro, Express/Hono/Fastify/Nest, serverless Vercel, FastAPI/Flask/Django, Supabase/Prisma/Drizzle/TypeORM/SQL | `gerar.mjs:146-150` (`framework`, `backend_http`, `banco`) cobre literalmente todos esses nomes | 4-6 |
| 3 | Saída determinística: só `manifest.json → gerado_em` muda; ordenação não depende de locale/fuso/Node/git | `gerar.mjs:76` `new Intl.Collator('en').compare` fixo; `cenarios.mjs:173` (cenário "determinismo com 50 arquivos") e `:178` (cenário "ordenacao independe do locale LC_ALL=sv_SE x C") testam isso | 7-9 |
| 4 | `baseline.json`/`INDEX.md` trazem janelas de `git log` (7/30/90 dias) que dependem do calendário e da profundidade do clone | `gerar.mjs:855-857` (`arquivos_mudados_7d`, `pastas_mais_mudadas_30d`, `arquivos_mais_mudados_90d`); `.github/workflows/contexto.yml:120` usa `fetch-depth: 300` citando exatamente "baseline.json usa git log dos últimos 90 dias" | 8-9 |
| 5 | CLI `--root`/`--out`/`--quiet`/`--help`; `--out` relativo contra a raiz; precedência `AI_CONTEXT_DIR`/config/padrão `inventario/ia`; sintaxe `--out=valor` | `gerar.mjs:30-45` (parser de args) e `:54` (`OPT.out \|\| process.env.AI_CONTEXT_DIR \|\| CFG.out \|\| 'inventario/ia'`) | 11-13 |
| 6 | Neste repo, `npm run contexto:ia` escreve em `docs/contexto/codigo/` | `package.json:84` → `"contexto:ia": "node scripts/ai-context/gerar.mjs --out docs/contexto/codigo"` | 14 |
| 7 | Código de saída 0/1/2 e onde aparecem os erros (`manifest.json → erros`, `baseline.json → erros_do_gerador`, stderr mesmo com `--quiet`) | `gerar.mjs:29` (`fatal`, sempre `console.error`), `:44,55` (exit 2), `:1013` (exit 1), `:48` (seção falha → `ERROS.push` + `console.error`), `:875` (`erros_do_gerador: ERROS`) | 15-18 |
| 8 | Arquivos só vão para o disco depois de tudo montado, `manifest.json` por último | `gerar.mjs:1008-1009` (comentário "Só escreve depois de tudo montado; manifest.json por último") | 18 |
| 9 | Testes unitários (`contexto:ia:test`) rodam no job `codigo` do `contexto.yml` antes de gerar | `package.json:85`; `.github/workflows/contexto.yml` passo "Testar o gerador" (`node --test scripts/ai-context/gerar.unit.mjs`) vem antes do passo "Gerar codigo/" no job `codigo` | 20-21 |
| 10 | Cenários (~240 repositórios sintéticos), `--only`/`--keep`, saída 1 se algum falha ou `--only` não casa com nada | `cenarios.mjs`: 86 chamadas `sc(...)` explícitas + loop de 120 cenários de fuzz (`:191-199`) ≈ 200+ cenários (ordem de grandeza de "~240"); `:204` sai com 1 sem match; `:220` sai com 1 se algum falhar | 21-24 |
| 11 | Config opcional `ai-context.config.json`: `out`, `skipDirs`, `srcDirs`, `menuFiles`, `routeFiles`, `aliases`, `typesFile`, `maxFileMB`, `graphifyDir`, `publicacao`/`AI_CONTEXT_PUBLICACAO` | `gerar.mjs:54,57,60,92,135,171,353,452,613,795` — todas as dez chaves lidas de `CFG` | 27-29 |
| 12 | Neste repo: `srcDirs=[src,api,shared]`, `typesFile=src/types/site-database.types.ts`, sem Supabase Edge Functions (`edge-functions.json` vazio, `api/` em `rotas_http_backend`) | `ai-context.config.json` (raiz) tem exatamente essas três chaves; `find . -iname functions` sob `supabase` não acha nada; `gerar.mjs:899` monta `edge-functions.json` a partir de `EDGE_DIR`, que não existe neste repo | 31-35 |
| 13 | Funções serverless Vercel: cada arquivo de `api/**/*.ts\|js\|py\|go` é rota (exceto `_`/`.`/teste/`.d.ts`); `metodo`, `rpcs`/`tabelas`/`env` do fecho transitivo + `diretos`, `rewrites_de`, `cron`, `max_duration`, `chamada_por` | `gerar.mjs:441-443` monta exatamente esses campos a partir de `vercel.json` (`rewrites`, `crons`, `functions[...].maxDuration`) e do fecho de imports | 39-44 |
| 14 | Supabase em subpasta (`<app>/supabase`): migrations, `config.toml`, `functions/`, pgTAP seguem essa raiz; SQL solto de `docs/`/`scripts/` fica fora do schema reconstruído | `gerar.mjs:111` (`migDir` busca `${SUPA_DIR}/migrations` entre outras raízes conhecidas) e `isCurrentSql`/`isTooling` (`:110,141`) excluem `docs/`/`scripts/` do schema | 45-47 |
| 15 | Schema fora de `public` leva prefixo (`site_private.x`); overload de função por número de argumentos (`drop function f(uuid)` não apaga `f(uuid, text)`) | `gerar.mjs:619` (`schema = sm[1] === 'public' ? '' : sm[1] + '.'`); `:578-579` (`banco.funcoes` é `Map<nome, Set<aridade>>`, `drop` só remove a aridade exata) | 48-50 |
| 16 | RPC: `.rpc('nome')`, helper `rpc<T>(…, 'nome')`, URL `/rest/v1/rpc/nome`, literal condicional (`const nome = cond ? 'a' : 'b'`) igual a função SQL do repo | `gerar.mjs:112-113` (comentário sobre helpers que escondem o nome) e `:251` (`rpcs: ... allMatches(RE.rpc...) ... SQL_FUNCS.has(x)` — cobre o literal condicional) | 51-52 |
| 17 | Proteção de rota vem do wrapper (`<RequireAuth><Pagina/></RequireAuth>`), não do nome do componente | `gerar.mjs:371` (`protegida: tags.some(w => /Protected\|Private\|Auth\|Guard\|Require\|Admin/i.test(w)) \|\| paiProtegido`) — decide por tag JSX envolvente, não pelo nome da página | 53-54 |
| 18 | Papéis WAI-ARIA (`role="status"`/`role: 'dialog'`) não contam como papel de permissão | `gerar.mjs:230` comentário explícito confirmando a exclusão | 55 |
| 19 | Flags: `isFeatureEnabled('x')` e afins, `FEATURE_*`, `FF_*`, `ENABLE_*`, `*_ENABLED` | `gerar.mjs:220-221` (regex `flag` e `flagEnv` cobrem literalmente esses padrões) | 56 |
| 20 | Env não declarada ignora runtime/plataforma (`NODE_ENV`, `CI`, `VERCEL_*`, `MODE`…) e as citadas em comentário no `.env.example` | `gerar.mjs:699` (`ENV_PLATAFORMA`) e `:735` (`usadas_mas_nao_declaradas: ... !envCitadas.has(e) && !ENV_PLATAFORMA.test(e)`) | 57-58 |
| 21 | Graphify: commit do grafo de `graph.json → built_at_commit` ou `project-meta.json → commit`; instruções usam `graph:*` do `package.json` quando existem | `gerar.mjs:802` (`como_consultar` prioriza `npmRun('graph:query')` etc., cai para `graphify query ...` genérico) e `:809-810` (`commitGrafo`) | 59-60 |
| 22 | `contexto.yml` roda a cada push em `main` (que toque os caminhos relevantes) | `.github/workflows/contexto.yml:27-41` (`on.push.branches:[main]` com `paths:` incluindo `scripts/ai-context/**`, `ai-context.config.json`, etc.) | 62 — parte "push em main" confere; parte "10 min" é a Divergência 1 |
| 23 | Grafo do graphify só entra com `workflow_dispatch` + `graphify=true` (exige `npm ci` + `pip install -r requirements-graphify.txt`); no agendamento roda sem dependência | `.github/workflows/contexto.yml` passos "Setup Python (graphify)" e "Grafo de código (graphify, opcional)" com `if: github.event_name == 'workflow_dispatch' && inputs.graphify`, rodando `pip install -r requirements-graphify.txt` + `npm ci` | 64-66 |
| 24 | Secrets: nenhum (lê só arquivos do repo e `git log`) | `gerar.mjs` não importa clientes HTTP/DB; único I/O externo é `git(...)` (spawn de `git log`/`rev-parse`) e `fs.readFileSync` | 68 |
| 25 | Schema reconstruído ignora `_foreign/`/`_superseded/`; demais SQLs da pasta de migrations continuam | `gerar.mjs:110` (`isCurrentSql`) | 72-73 |
| 26 | Alertas (tabela/RPC inexistente, mapa de chamadores, fatos de app) excluem testes/stories/`*.config.*`/raízes de ferramentas, mas essas raízes continuam como ponto de entrada no grafo (não órfãs) | `gerar.mjs:141` (`isTooling`), usado em `:319,407,443,606,629`; `:781` inclui `isTooling(f)` no conjunto `entradas` do grafo | 74-79 |
| 27 | `possiveis_segredos_no_codigo` varre tudo, inclusive testes/ferramentas; linha reportada é a do arquivo | `gerar.mjs:886` itera `[...FILE.entries(), ...PY.entries()]` sem excluir teste/ferramenta, reporta `${f}:${ln}` | 80-81 |
| 28 | Relações extraídas estaticamente (referência não prova execução; ausência no mapa não prova ausência de consumidor); `TODO` é candidato a revisão | Natureza do gerador (regex/AST leve sobre texto, sem análise de runtime) confirmada por toda a extração ser baseada em `RegExp`/`matchAll`; `gerar.mjs:874` (`todos: cap(... d.todos ...)`) lista TODOs como inventário, não como veredito | 82-84 |
| 29 | Comentários removidos por regex antes da análise; `//`/`/*` dentro de string pode esconder o resto da linha/trecho | `gerar.mjs:82` — `stripComments` é regex pura (`/\/\*[\s\S]*?\*\//`, `/(^|[^:\\'"\`])\/\/[^\n]*/`), sem parser de string, logo tem exatamente essa limitação | 85-86 |

## NÃO VERIFICADO

- Contagem exata de cenários sintéticos em `cenarios.mjs` ("~240"): contei 86 chamadas `sc(...)`
  literais + 120 do loop de fuzz ≈ 206, mais alguns cenários gerados por `for...of
  Object.entries(sqlCases)` (quantidade não contada por ser aproximação explícita do próprio
  documento, "~240"); não executei o script (a regra 6 do brief pede para não rodar a suíte
  inteira e este helper monta ~240 repositórios temporários, fora do escopo "arquivo de teste
  isolado e decisivo").
- Resultado real de `node scripts/ai-context/gerar.unit.mjs` e `node scripts/ai-context/
  cenarios.mjs` nesta sessão: não executados (modalidade somente leitura do brief da rodada;
  a verificação acima foi 100% por leitura de código-fonte, suficiente para as afirmações do
  README, que são sobre comportamento determinístico do próprio gerador).
- Comportamento exato do heurístico "texto em português sem pontuação pode ser ambíguo" para
  `TODO`s (README:84): é uma ressalva qualitativa sobre o próprio inventário, não uma função
  isolada para testar; não há como "verificar" além de confirmar que `todos` é só inventário,
  sem filtro de idioma (confirmado no item 28).
