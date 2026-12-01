# Reverificação cética — lote div-018 (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os itens abaixo, lidas
> contra o código de hoje (`main`, HEAD `cd7beb9` no fim desta sessão; a pasta de trabalho
> estava em `3a436b1` no início do BRIEF2.md — vários commits `chore:`/`docs:` de outros
> lotes da mesma reverificação entraram nesse meio tempo, nenhum tocando os arquivos
> revisados aqui). Base da auditoria anterior: `a9dab6d` (20/11). As três conclusões se
> sustentam; uma citação de evidência (migration) foi corrigida no DV-177.

## DV-176 — Nota de processo da auditoria de 20/11 (HEAD `a9dab6d`, e não `40f6420` do brief), não uma divergência documento × código

**Conclusão do outro agente:** OBSOLETO — mantida.

**Tentativa de refutação:** se a nota ainda tivesse conteúdo real sobre
`docs/GRAPHIFY_09105_EVALUATION_20261117.md`, o documento deveria mencionar `a9dab6d` ou
`40f6420` em algum lugar — procurei literalmente por isso em vez de aceitar a leitura do
outro agente.

- `grep -n "a9dab6d\|40f6420" docs/GRAPHIFY_09105_EVALUATION_20261117.md` = **vazio**: o
  documento (43 linhas, íntegro) não cita nenhum dos dois SHAs; fala só de versões do
  Graphify (0.9.94 → 0.9.105), PRs #123/#126/#147 e dos wrappers `graph:doctor/build/
  benchmark/compare`.
- `git log --oneline a9dab6d..HEAD -- docs/GRAPHIFY_09105_EVALUATION_20261117.md` = vazio —
  o arquivo não foi tocado desde 20/11, então não há conteúdo novo que a nota pudesse estar
  descrevendo.
- A mesma confusão de SHA (commit do **documento da auditoria** vs. commit do **código
  auditado**) já foi investigada a fundo nesta sessão no lote div-013 (item DV-121,
  MANTIDO): `a9dab6d` é o commit que *adiciona* o relatório de 20/11 e sua própria mensagem
  declara `40f6420` como o código lido (`git log --oneline -1 a9dab6d`); `40f6420` é pai
  direto de `a9dab6d`. Não há dois HEADs concorrentes, só o commit do código e o commit do
  relatório que o descreve.
- `git rev-parse --short HEAD` nesta sessão = `cd7beb9` (adiante de `3a436b1`, sem nenhum
  commit entre eles tocando os dois arquivos GRAPHIFY_*_EVALUATION ou a nota em si) —
  nenhuma leitura possível hoje confunde a nota com uma afirmação sobre o conteúdo do
  documento.

**Veredito:** MANTIDO. Estado correto: OBSOLETO — é nota de método sobre qual SHA citar ao
descrever "o commit da auditoria" vs. "o commit do código auditado", sem nenhuma relação com
o conteúdo técnico de `GRAPHIFY_09105_EVALUATION_20261117.md`.

## DV-177 — `GRAPHIFY_09105_EVALUATION`: o que o documento dá como feito existe no código (registro de ausência de divergência)

**Conclusão do outro agente:** IMPLEMENTADO — mantida.

**Tentativa de refutação:** conferi cada citação de arquivo:linha uma a uma, inclusive a
mais fraca (a migration do `erased_customer_identities`), em vez de assumir que todas batem
só porque a maioria bate.

- `requirements-graphify.txt:17` = `graphifyy[sql]==0.9.105` — confere exatamente.
- `.graphify.project.json` tem `"graphifyVersion":"0.9.105"` — confere.
- `scripts/graphify.mjs:894` = `if (version !== \`graphify ${config.graphifyVersion}\`) throw new Error(\`Versão incompatível: ...\`)` — confere exatamente.
- `docs/graphify-benchmark.json` tem a chave `cases` com **10** entradas — confere.
- `scripts/graphify.mjs:915-916,929-930` tem `case 'doctor'`, `case 'build'`,
  `case 'benchmark'`, `case 'compare'` — a citação original (`:905-929`) inclui `doctor`
  (915), `build` (916) e `benchmark` (929), mas `compare` cai em `930`, uma linha fora do
  intervalo citado; diferença de uma linha, sem efeito no veredito.
- **Achado:** a migration citada como fonte do `erased_customer_identities` —
  `site-supabase/supabase/migrations/20261117030000_complete_customer_data_erasure.sql` —
  só **usa** a tabela (`insert into site_private.erased_customer_identities` na linha 250).
  Quem **cria** a tabela é outra migration:
  `site-supabase/supabase/migrations/20260923120000_audit_security_reliability_hardening.sql:224`
  (`create table site_private.erased_customer_identities (...)`) — que é exatamente o
  `source_file` que o próprio `docs/GRAPHIFY_09105_EVALUATION_20261117.md:9` cita para esse
  objeto. A evidência original trocou a migration de criação pela migration de uso; o objeto
  existe nos dois arquivos, mas a citação apontava para o arquivo errado.
- `git log --oneline a9dab6d..HEAD` nos cinco caminhos citados (`requirements-graphify.txt`,
  `.graphify.project.json`, `scripts/graphify.mjs`, `docs/graphify-benchmark.json`,
  `docs/GRAPHIFY_09105_EVALUATION_20261117.md`) = **vazio** — nada mudou desde 20/11 nessa
  área; a mesma verificação de `3a436b1..HEAD` também vazia.

**Veredito:** CORRIGIDO (citação de migration). Estado correto: IMPLEMENTADO — todas as
afirmações do documento continuam batendo com o código; a única correção é que a migration
que declara `site_private.erased_customer_identities` é
`20260923120000_audit_security_reliability_hardening.sql:224` (criação), não
`20261117030000_complete_customer_data_erasure.sql` (que só a usa).

## DV-179 — Nota de processo da auditoria de 20/11 (HEAD `a9dab6d`, e não `40f6420`), não uma divergência documento × código

**Conclusão do outro agente:** OBSOLETO — mantida.

**Tentativa de refutação:** mesmo teste do DV-176, agora contra
`docs/GRAPHIFY_0968_EVALUATION_20261005.md` (avaliação histórica que decidiu **não**
substituir a 0.9.48 pela 0.9.68 em 05/10/2026, depois superada pelas avaliações da 0.9.94 e
da 0.9.105) — procurei qualquer afirmação real do documento que a nota de SHA pudesse estar
mascarando.

- `grep -n "a9dab6d\|40f6420" docs/GRAPHIFY_0968_EVALUATION_20261005.md` = **vazio**: as 64
  linhas do documento tratam só do método de comparação 0.9.48 × 0.9.68 (nós, relações,
  "isolated nodes", modo `--directed`, critérios de reavaliação); nenhum SHA do repositório
  aparece no texto.
- `git log --oneline a9dab6d..HEAD -- docs/GRAPHIFY_0968_EVALUATION_20261005.md` = vazio — o
  arquivo não foi tocado desde 20/11.
- A decisão registrada no próprio documento ("o pin `graphifyy[sql]==0.9.48` permanece") é
  histórica e coerente com a timeline: o pin atual é `0.9.105`
  (`requirements-graphify.txt:17`), fixado por avaliações posteriores
  (`GRAPHIFY_0994_EVALUATION_20261027.md`, `GRAPHIFY_09105_EVALUATION_20261117.md`, já
  reverificada no DV-177 acima) — não há promessa quebrada aqui, só histórico superado por
  decisão registrada nos próprios documentos seguintes, o que reforça que a única pendência
  possível era a nota de SHA, nunca o conteúdo do documento.

**Veredito:** MANTIDO. Estado correto: OBSOLETO — mesma nota de método do DV-176, sem
relação com o conteúdo de `GRAPHIFY_0968_EVALUATION_20261005.md`.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-176 | MANTIDO | OBSOLETO |
| DV-177 | CORRIGIDO (citação de migration) | IMPLEMENTADO |
| DV-179 | MANTIDO | OBSOLETO |

Nenhuma das três conclusões do outro agente foi derrubada. A única correção é factual e
pontual: em DV-177, o `erased_customer_identities` é criado em
`20260923120000_audit_security_reliability_hardening.sql:224`, não na migration de
17/11 citada originalmente (que só o usa, em `:250`). DV-176 e DV-179 confirmam, por busca
literal nos dois documentos de avaliação do Graphify, que nenhum deles cita `a9dab6d` ou
`40f6420` — a nota de processo sobre o SHA da auditoria de 20/11 realmente não tem nenhuma
relação com o conteúdo técnico desses dois documentos.
