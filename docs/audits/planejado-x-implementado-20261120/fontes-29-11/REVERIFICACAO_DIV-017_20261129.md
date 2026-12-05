# Reverificação cética — lote div-017 (29/11/2026)

> Papel: CÉTICO. Tenta refutar a conclusão de outro agente para o item abaixo, lida contra o
> código de hoje (`main`, HEAD `3a436b1` conforme o brief; a pasta de trabalho desta sessão já
> estava em `dbe0bef`, 12 commits adiante, todos eles próprias reverificações céticas de lotes
> anteriores — nenhum toca o CSV de fechamento nem os arquivos discutidos aqui). Base da
> auditoria anterior: `a9dab6d` (20/11). A conclusão de fundo foi corrigida: o estado correto é
> DIVERGÊNCIA, não PARCIAL.

## DV-169 — GOVERNANCA chama o CSV de ledger único do estado; o CSV voltou a ficar defasado e há ledgers paralelos

**Conclusão do outro agente:** PARCIAL — a ser corrigida para DIVERGÊNCIA.

**Tentativa de refutação:** tentei achar um commit que tivesse sincronizado o CSV depois de
`caf7e42` (#231) sem o outro agente notar, e tentei achar no próprio `GOVERNANCA_FECHAMENTO.md`
alguma ressalva que tornasse "ledger único" uma afirmação só aspiracional (não uma garantia
quebrada). Não encontrei nenhuma das duas coisas; pelo contrário, reproduzi a defasagem com
números piores do que os citados.

- `git log --oneline caf7e42..HEAD -- docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` = **vazio**,
  tanto até `3a436b1` (HEAD do brief) quanto até o HEAD real desta sessão (`dbe0bef`, 12 commits
  adiante) — nenhum dos 29 (ou agora ~41) commits posteriores a `caf7e42` tocou o CSV. Confirma o
  número do outro agente e mostra que a defasagem não foi corrigida nesta sessão por acidente.
- `csv.DictReader` (Python stdlib) na linha `UX58` dá
  `('P', 'validacao_operacao', 'fabb52bc0acbbe8146da7c0ceabada13316991db')` e na linha `LK44` dá
  `('P', 'validacao_operacao', 'f20df4452f0d70f295154b0ba8bd9af8f8be64dd')` — bate exatamente com
  a evidência original.
- Fui além da evidência original e conferi a ordem dos commits: `git merge-base --is-ancestor
  fabb52bc eca586e` confirma que **`fabb52bc` (o `commit_auditado` atual de UX58) é ancestral da
  PR #252** (`eca586e`, "capa social própria para cada coleção"). Ou seja, o CSV não está só
  desatualizado em relação à PR #256 (capa por data, citada pelo outro agente) — ele nem reflete
  a PR #252, a primeira das duas que mexeu em capa social de UX58. A defasagem é maior do que a
  evidência original registrou, não menor.
- `docs/audits/pending-features-20261011/01-matriz-230-requisitos.md:5` confirma a revisão de
  24/11 (`HEAD aff8698`) e `:117` reclassifica UX58 como **PARCIAL-VALIDAÇÃO** (rótulo que nem
  existe no vocabulário do CSV, só `I/P/N/E/A`); `:172` dá LK44 como **JÁ RESOLVIDO** e `:286`
  recomenda explicitamente "Marcar LK44 como resolvida no ledger". Nenhuma dessas duas mudanças
  chegou ao CSV.
- `docs/GOVERNANCA_FECHAMENTO.md:5` ("é o ledger único do estado...") e `:18` ("Todo pull request
  que muda o estado de uma referência deve atualizar a mesma linha no CSV... O autor também
  executa `npm run ledger:check`") não têm nenhuma ressalva sobre defasagem tolerada — é uma
  afirmação incondicional de sincronismo contínuo via regra de PR, não um objetivo "quando
  possível". A prática do próprio repositório (29+ commits sem tocar o CSV, incluindo dois que
  mudaram o código de UX58 e uma auditoria inteira que reclassificou 4 linhas) contradiz
  diretamente essa afirmação — é exatamente a definição de DIVERGÊNCIA do brief ("documento...
  afirma o que o código [a prática registrada em `git log`] não faz"), não de PARCIAL (que,
  no vocabulário do próprio `GOVERNANCA_FECHAMENTO.md`, significa "há código parcial, aceite
  operacional pendente ou validação insuficiente" — não é disso que se trata aqui).
- `node scripts/validate-closure-ledger.mjs` roda sozinho e imprime: "Ledger válido: 230
  referências, IDs completos, fontes existentes e commits registrados. **Isso não certifica
  aceite funcional ou operacional.**" — confirma que o validador (e o `npm run ledger:check`
  citado pelo outro agente, que passa) só garante estrutura, não atualidade de conteúdo; não é
  evidência de que o "ledger único" está sincronizado, só de que está bem formado.
- `docs/MATRIZ_INDEX.md:15,19` documenta a reconciliação de 22/11 contra `abcd725`
  ("119 I / 100 P / 0 N / 11 E") — bate com a contagem de hoje do CSV
  (`python3 csv.DictReader` + `collections.Counter` = `{'I': 119, 'P': 100, 'E': 11}`, total 230).
  Essa reconciliação está correta e não é a defasagem em questão: a defasagem é a de **depois**
  de 22/11 (a revisão de 24/11 do item acima, que `caf7e42`/#231 nem alcança — #231 é de antes de
  22/11 na ancestralidade do repo, confirmado por
  `git merge-base --is-ancestor a9dab6d caf7e42`). Ou seja, o CSV foi sincronizado uma vez depois
  da base de 20/11 e voltou a parar — o próprio título do item ("voltou a ficar defasado") está
  certo, não é uma defasagem única e contínua desde sempre.
- "Ledgers paralelos": não encontrei um segundo arquivo CSV ativo (`MATRIZ_REVISAO_ATUAL_20260911/
  12.csv` só são citados por documentos históricos de set/2026, nenhum script ou doc atual os lê
  como fonte viva — `grep -rl "MATRIZ_REVISAO_ATUAL_2026091"` só retorna docs antigos). O "ledger
  paralelo" real é o próprio `docs/audits/pending-features-20261011/01-matriz-230-requisitos.md`:
  ele tem uma coluna de estado própria, com rótulos que o CSV não usa (`PARCIAL-VALIDAÇÃO`,
  `PARCIAL-CÓDIGO`, `BLOQUEADO-EXTERNO`, `JÁ RESOLVIDO`), e diverge do CSV para as mesmas 4 linhas
  (UX58, UX70, UX77, LK44) sem que nenhum dos dois documentos ceda ao outro — é literalmente uma
  segunda fonte de estado para os mesmos IDs, o que por definição contradiz "ledger único".

**Veredito:** CORRIGIDO. Estado correto: DIVERGÊNCIA (não PARCIAL) — `GOVERNANCA_FECHAMENTO.md:5`
afirma sem ressalva que o CSV é o ledger único e sempre sincronizado via regra de PR (`:18`), mas
a prática registrada em `git log` mostra o contrário: o CSV ficou congelado por 29+ commits após
`caf7e42` (#231), inclusive através de duas PRs que mudaram o código de UX58 (#252, #256) e de uma
auditoria de 24/11 que reclassificou UX58 e deu LK44 como resolvida — nenhuma das duas chegou ao
CSV, que hoje mostra ambos como simples `P`. Confirmo o `o_que_falta` original sem alteração:
alinhar significa ou o CSV incorporar essas reconciliações, ou `GOVERNANCA_FECHAMENTO.md:5` deixar
de chamá-lo de "ledger único" — e acrescento que o CSV está mais defasado do que a evidência
original registrou (nem a PR #252 está refletida, só a #256), e que o "ledger paralelo" é o
documento de auditoria de 24/11, não um segundo arquivo CSV.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-169 | CORRIGIDO | DIVERGÊNCIA (não PARCIAL) |

A refutação deste lote corrige o rótulo de estado de PARCIAL para DIVERGÊNCIA: o problema não é
código parcial ou validação insuficiente de uma entrega — é a afirmação incondicional de
`GOVERNANCA_FECHAMENTO.md` ("ledger único", sincronizado por regra de PR) contradita pela prática
de 29+ commits e por um documento de auditoria com estado próprio para as mesmas linhas. O
`o_que_falta` e a evidência factual (CSV congelado desde `caf7e42`, UX58/LK44 com `commit_auditado`
anterior às PRs #252/#256, revisão de 24/11 não incorporada) se sustentam integralmente; a correção
é só de rótulo, com uma defasagem adicional encontrada (UX58 nem reflete #252) e a identificação do
"ledger paralelo" (o próprio documento de auditoria de 24/11, não um segundo CSV morto).
