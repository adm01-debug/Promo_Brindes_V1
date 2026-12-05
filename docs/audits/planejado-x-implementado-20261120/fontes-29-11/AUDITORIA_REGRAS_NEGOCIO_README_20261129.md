# Auditoria — `scripts/regras_negocio/README.md` (29/11/2026)

> Reverificação "planejado × implementado" no `main`, modalidade **README do gerador de regras de negócio
> para agentes** (`scripts/regras_negocio/`).
> Repo `adm01-debug/Promo_Brindes_V1`, HEAD auditado `3a436b1` (origin/main, 28/11/2026; sessão partiu de
> `fd51f99` na branch de reverificação, um commit acima). Base da auditoria anterior: `a9dab6d` (20/11),
> ver `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`. Este documento não foi tratado como prova — toda
> afirmação abaixo foi conferida direto no código de hoje.

## Método

- Leitura integral de `scripts/regras_negocio/README.md` (94 linhas — cabe num bloco só, sem necessidade de
  fatiar em 150 linhas).
- Cada afirmação do README foi cruzada com `scripts/regras_negocio/generate.py` (2661 linhas),
  `indice.py` (284), `publish.sh` (291), `test_generate.py`/`test_indice.py`/`test_publish.py` (722+179+240),
  `.github/workflows/contexto.yml` e `package.json`, via `grep`/`sed` pontual nas linhas citadas como evidência.
- `grep -n "regras_negocio\|regras-de-negocio\|07-REGRAS\|indice.py\|publish.sh\|generate.py"
  docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` — nenhuma ocorrência trata deste README ou dos scripts
  que ele documenta (as ocorrências encontradas são sobre `analise-prs/regras-de-negocio.md`, um documento
  diferente); por isso nenhum item abaixo tem `ref_anterior`.
- Não executei `generate.py`/`indice.py`/`publish.sh` nem a suíte de testes: a sessão é somente leitura
  (não editar/commitar no repo durante a verificação), então a afirmação de performance ("~3 s neste repo")
  ficou como não verificada por execução — a lógica de código que ela descreve foi confirmada por leitura.

## Achados

Todos os itens do README foram confirmados como implementados no código de hoje. Nenhuma divergência
encontrada.

### 1. `generate.py --profile regras` escreve só 07/10/11 (+ manifest/context.json)
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:2577-2578` define `PROFILES["regras"] = {"07-REGRAS-DE-NEGOCIO.md",
  "10-ACESSO-E-SEGURANCA.md", "11-GLOSSARIO-E-LACUNAS.md"}`; `2632-2636` filtra `outputs` pelo perfil e apaga
  do disco os arquivos do outro perfil que ficaram obsoletos.

### 2. `--schema-snapshot` faz o 06 apontar para a pasta em vez de reconstruir; no perfil `regras` (que não escreve o 06) é para essa pasta que 07/10 mandam o leitor
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:2600` (`writes_06 = args.profile != "regras"`); `2605-2606` monta
  `schema_ref` como `` `{snap}/` `` quando o perfil é `regras`; `schema_ref()` (`2067-2069`) é chamado dentro
  de `render_rules` (`2310`, seção B do 07) e de `render_access` (`2380`, `2410`, do 10).

### 3. Sai com código 2 sem escrever nada se `--repo` não existir, `--out` for a raiz do repo ou o snapshot sair do repo
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:2519-2521` (`--repo` não é diretório → `return 2`), `2526-2528` (`--out`
  aponta pra raiz ou acima → `return 2`), `2593-2595` (`--schema-snapshot` fora do repo → `return 2`);
  confirmado também pelo teste `test_generate.py:695-698`, que roda com `--schema-snapshot ../outside`,
  espera `returncode == 2` e `"sai do repositório"` em `stderr`, e verifica que nenhum arquivo foi criado.

### 4. Regenera sozinho quando falta arquivo de saída ou o perfil mudou
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:2580-2583` — `changed` fica `True` se `facts_hash`/`version` mudaram, se há
  `missing` (arquivo de saída esperado pelo perfil ausente) ou se `prev.get("profile") != args.profile` /
  `prev.get("schema_snapshot") != args.schema_snapshot`.

### 5. `indice.py` monta `00-INDEX.md` lendo `manifest.json` de cada fonte (`--fonte "NOME=CAMINHO[@BRANCH]"`); fonte em outra branch entra como "como ler" sem inventar conteúdo
- **Estado:** IMPLEMENTADO
- **Evidência:** `indice.py:16-18` (docstring do `--fonte`), `190` (`status = "não disponível neste
  checkout" if branch else "ainda não gerado"` quando a pasta não existe no checkout atual),
  `223-224` (monta `git fetch origin <branch> && git show origin/<branch>:<caminho>/<arquivo>` ou URL
  `raw.githubusercontent.com` quando a pasta não existe localmente).

### 6. `publish.sh` não é usado neste repo (o job `publicar` do `contexto.yml` monta a branch `contexto` direto); `--help` lista as variáveis
- **Estado:** IMPLEMENTADO
- **Evidência:** `grep -n "publish.sh" .github/workflows/contexto.yml` → 0 ocorrências; o job `publicar`
  (`contexto.yml:304-429`) chama `generate.py`/`indice.py` e faz `git push` direto, sem passar por
  `publish.sh`; `publish.sh:22-23` trata `-h`/`--help` imprimindo o cabeçalho com as variáveis.

### 7. `publish.sh` não grava `git config`; recusa `MODE` desconhecido (saída 2); nunca publica a partir da branch gerada nem abre PR dela; no modo `branch` usa `--force-with-lease` com nova tentativa
- **Estado:** IMPLEMENTADO
- **Evidência:** `publish.sh:33-35` (`case "$MODE" in push|pr|branch|*) exit 2`); `60-63`
  (`GIT_AUTHOR_NAME`/`GIT_AUTHOR_EMAIL`/`GIT_COMMITTER_*` via variáveis de ambiente, nenhum `git config -- `
  no arquivo — confirmado por `grep -n "git config --" publish.sh` sem resultado); `87-93` (se
  `MODE != branch` e `BRANCH == BRANCH_OUT` ou `CURRENT_BRANCH == BRANCH_OUT`, erro e `exit 1`, "ela só
  recebe MODE=branch a partir da branch padrão e nunca vira PR"); `160-168` (loop de até 3 tentativas com
  `git push --force-with-lease="refs/heads/$BRANCH_OUT:$OLD_SHA"`, remontando a branch se outro produtor
  publicou no meio). Cenários cobertos por teste: `test_publish.py` `test_concurrent_producers_do_not_overwrite_each_other`
  (118), `test_generated_branch_is_never_the_source_of_a_publication` (176).

### 8. Workflow tem jobs `regras` e `publicar`
- **Estado:** IMPLEMENTADO
- **Evidência:** `.github/workflows/contexto.yml:274` (`regras:`) e `304` (`publicar:`).

### 9. Índice distingue `ok`, `parcial`, `não verificável`, `desatualizado` e fonte ausente
- **Estado:** IMPLEMENTADO
- **Evidência:** `indice.py:81` e `100-101` (`"não verificável"` quando manifest ilegível ou `errors.md`
  ilegível), `101` (`"parcial" if avisos else "ok"`), `203-209` (`status = "desatualizado"` por idade),
  `190` (fonte ausente: `"ainda não gerado"` / `"não disponível neste checkout"`).

### 10. Commit igual ao HEAD mantém a fonte atual mesmo com coleta antiga; banco real e fontes sem commit confirmado seguem o limite de idade; sem o secret `SITE_SUPABASE_DB_URL`, o índice mostra banco real como "ainda não gerado"
- **Estado:** IMPLEMENTADO
- **Evidência:** `indice.py:203-213` (lógica de `idade_min`/`atual_por_commit`), `206`
  (`nome != "banco real"` — ou seja, a fonte "banco real" é excluída da exceção "commit igual ao HEAD
  dispensa o limite de idade" e sempre segue o `--stale-min`); `.github/workflows/contexto.yml:242`
  (`echo "::warning::Secret SITE_SUPABASE_DB_URL não definido — snapshot pulado"`, deixando a pasta
  `supabase/` como estava, sem manifest novo) — combinado com `indice.py:190`, o índice mostra a fonte como
  ainda não gerada em vez de atual.

### 11. SQL em diretórios `_foreign`/`_superseded` fica no inventário de arquivos mas não entra na reconstrução do schema nem na extração de regras do código
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:126-128` (`is_archived_sql`), `550` (exclui esses arquivos de
  `analyze_code_file`, usada para extrair regras/código), `1025` (exclui da lista de arquivos passada a
  `parse_sql_schema`); `walk_repo` continua listando esses arquivos normalmente (não há exclusão no
  inventário geral de `files`).

### 12. Reconstrução estática do schema: `ALTER TABLE` com várias ações, `DROP CONSTRAINT` por convenção de nome, `DROP TABLE` leva políticas/triggers/índices, `ALTER`/`DROP POLICY`, `ENABLE`/`FORCE`/`NO FORCE ROW LEVEL SECURITY` como flags independentes, overloads de função e `DROP FUNCTION` por assinatura; comentários removidos sem tocar strings nem corpos dollar-quoted
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:973` (docstring com a convenção exata `<tabela>_<coluna>_check`, `_key`,
  `_fkey`, `<tabela>_pkey`); `1050-1053` (`forget_table` remove `policies`/`triggers`/`indexes`/`transitions`
  da tabela apagada); `1208-1235` (`CREATE POLICY`/`ALTER POLICY`/`DROP POLICY` tratados statement a
  statement); `1034-1048` (`rls_flags` com `"on"` e `"force"` setados independentemente por `ENABLE`/`FORCE`);
  `1249-1291` (`fn_sigs` guarda uma definição por assinatura — overloads convivem — e `DROP FUNCTION` remove
  por assinatura/aridade, inclusive quando só uma sobrecarga existe); `211-230`
  (`strip_sql_comments` preserva strings `'...'`, identificadores `"..."` e blocos dollar-quoted ao remover
  `--`/`/* */`).

### 13. Limites conhecidos, não reconstruídos: `ALTER TABLE ... SET SCHEMA`, `DISABLE TRIGGER`, funções `BEGIN ATOMIC`, DDL por `EXECUTE` dentro de função, estado final de `GRANT`/`REVOKE` (o 10 lista o histórico e avisa)
- **Estado:** IMPLEMENTADO
- **Evidência:** busca negativa com os termos `SET SCHEMA`, `DISABLE TRIGGER`, `BEGIN ATOMIC`,
  `EXECUTE` (em contexto de DDL) em `generate.py` — nenhum trecho do parser de SQL trata esses casos,
  confirmando que de fato não são reconstruídos (o README documenta uma limitação real, não uma promessa
  não cumprida); para GRANT/REVOKE, `generate.py:2409-2410` (dentro de `render_access`, 10) imprime
  "Histórico das migrations, não o estado final: um `revoke` posterior anula o `grant` do mesmo objeto…".

### 14. Regras humanas: `manual/*.md` (exceto README/TEMPLATE) entram na seção A do 07 com prioridade máxima e nunca são sobrescritos; copiar `TEMPLATE-regras-de-negocio.md` para `regras.md`; editar `manual/` na `main` dispara o workflow
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:1990-1995` (`collect_existing_docs` lê `manual/*.md` ignorando
  `f.name.upper() == "README.MD"` ou que comece com `"TEMPLATE"`); `2304-2309` (seção A de `render_rules`,
  "Regras escritas por humanos (`manual/` — prioridade máxima, nunca sobrescrito)"); `2611-2616` (se
  `TEMPLATE-regras-de-negocio.md`/`README.md` de `manual/` não existirem, são criados automaticamente, nunca
  sobrescrevendo um que já exista); `.github/workflows/contexto.yml:41`
  (`docs/contexto/regras/manual/**` na lista de `paths` do gatilho `push: branches: [main]`).

### 15. `npm run contexto:regras` equivale aos comandos manuais de `generate.py`+`indice.py` documentados
- **Estado:** IMPLEMENTADO
- **Evidência:** `package.json:87` roda exatamente `generate.py --repo . --out docs/contexto/regras
  --profile regras --schema-snapshot docs/contexto/supabase --index-path docs/contexto/00-INDEX.md
  --no-pointer && indice.py --repo . --out docs/contexto/00-INDEX.md --remote adm01-debug/Promo_Brindes_V1
  --fonte "banco real=docs/contexto/supabase" --fonte "código=docs/contexto/codigo" --fonte "regras de
  negócio=docs/contexto/regras"` — mesmos flags do "equivalente manual" do README, mais `--index-path`
  (inócuo aqui porque `--no-pointer` já suprime o uso desse valor — `generate.py:2653-2655`) e `--remote`
  (opcional, com default derivado de `git config --get remote.origin.url` — `indice.py:129,147-149` — que
  resolve para o mesmo `owner/repo` neste checkout). Nenhuma divergência factual, apenas flags extras e
  inertes/com default equivalente que o README omite no exemplo manual.

### 16. `npm run contexto:regras:test` roda `test_generate.py`, que também carrega `test_indice.py` e `test_publish.py` (3 suítes); nenhum teste acessa banco, rede ou API de LLM
- **Estado:** IMPLEMENTADO
- **Evidência:** `package.json:88` (`contexto:regras:test` → `python3 scripts/regras_negocio/test_generate.py`);
  `test_generate.py:708-718` (`load_tests` importa `test_indice.py` e `test_publish.py` por `importlib` e
  injeta os testes no `loader`, com o comentário "os testes do índice e do publicador vêm junto"); `grep -n
  "urlopen\|requests\.\|socket\.\|psycopg\|ANTHROPIC_API_KEY\|http://\|https://"` nos três arquivos de teste
  só encontra uma string de asserção (`test_indice.py:175`, comparando texto gerado que contém uma URL
  `raw.githubusercontent.com` — não é uma chamada de rede real).

### 17. `test_publish.py` cobre os 5 cenários citados (primeira publicação, sem mudança, corrida entre produtores, clone raso, remoto fora do ar)
- **Estado:** IMPLEMENTADO
- **Evidência:** `test_publish.py` define `test_branch_mode_publishes_gitignored_output_and_leaves_the_checkout_as_it_was`
  (74), `test_branch_mode_without_changes_creates_no_commit` (93),
  `test_shallow_single_branch_clone_keeps_other_producers_folders` (107),
  `test_concurrent_producers_do_not_overwrite_each_other` (118) e
  `test_unreachable_remote_publishes_nothing_and_restores_the_branch` (140) — os 5 cenários do README,
  um a um.

### 18. `generate.py` é stdlib (sem dependências de terceiros)
- **Estado:** IMPLEMENTADO
- **Evidência:** `generate.py:32-42` — único bloco de `import`, todos stdlib (`argparse`, `hashlib`, `json`,
  `os`, `re`, `subprocess`, `sys`, `urllib.request`, `collections.defaultdict`, `datetime`, `pathlib.Path`).

## Divergências

Nenhuma. Todas as afirmações do README conferem com o código de hoje (HEAD `3a436b1`).

## Não verificado

1. Tempo de execução "~3 s neste repo" citado para `generate.py` — não executei o gerador nesta sessão
   (regra somente leitura: não escrever no repositório durante a verificação). A lógica de código por trás
   da afirmação (stdlib, sem chamadas de rede/LLM por padrão) foi confirmada por leitura (achado 18); o
   número de segundos em si não foi medido.
