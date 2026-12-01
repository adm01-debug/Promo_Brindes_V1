# Reverificação cética — `docs/RUNBOOK_RECONCILIACAO_LEDGER.md` (29/11/2026)

> Papel: reler integralmente `docs/RUNBOOK_RECONCILIACAO_LEDGER.md` (69 linhas) e conferir
> cada comando, arquivo, script e número citado contra o código de hoje (`main`, HEAD
> `85fdace`, origin/main 28/11/2026 — a tarefa citava `3a436b1`, mas o checkout já avançou
> com commits de outras auditorias desta mesma rodada). Base da auditoria anterior:
> `a9dab6d` (20/11) / `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` — não achei
> nenhuma entrada específica sobre este runbook nesse documento (`grep -n -i "ledger"` só
> acha a reconciliação da *matriz de 230 requisitos*, assunto diferente). Nenhum documento
> anterior foi tratado como prova — toda afirmação abaixo foi conferida direto no código.

## Itens verificados

| # | Item do runbook | Estado | Evidência |
|---|---|---|---|
| 1 | Escopo/contexto: projeto isolado `xlzmclcjdncjfdrjxclt`; incidente de 15/09/2026 (migrations de 8 dígitos normalizadas para 14 sem reaplicar SQL) | IMPLEMENTADO | `docs/SITE_SUPABASE_SETUP.md:28` confirma a mesma normalização na mesma data; hoje nenhum arquivo de 8 dígitos existe em `site-supabase/supabase/migrations/` (`ls ... \| grep -E '^[0-9]{8}_'` vazio) |
| 2 | Pré-condição 1: `SUPABASE_ACCESS_TOKEN` de escopo mínimo, remete a `docs/RUNBOOK_VERIFICACAO_DB.md` | IMPLEMENTADO | `docs/RUNBOOK_VERIFICACAO_DB.md:10-17` existe e detalha exatamente esse token de escopo restrito ao projeto `xlzmclcjdncjfdrjxclt` |
| 3 | Pré-condição 2: `supabase link --project-ref xlzmclcjdncjfdrjxclt`, confirmar visualmente que o ref não é o canônico `doufsxqlfjyuvxuezpln` | IMPLEMENTADO | `scripts/validate-site-supabase-target.mjs:3-4,31-34` codifica exatamente essa checagem (bloqueia o canônico e qualquer ref ≠ `xlzmclcjdncjfdrjxclt`), coberto por `tests/validate-site-supabase-target.node.mjs` (`npm run test:site-guard`) |
| 4 | Passo 1 "Detectar": `SUPABASE_WORKDIR=site-supabase supabase migration list --linked` | NÃO VERIFICADO (execução) — CLI não instalado neste sandbox de auditoria (`npx --no-install supabase --version` falhou por falta do binário, e instalar via rede está fora do escopo somente-leitura) | sintaxe idêntica à usada em `docs/RUNBOOK_VERIFICACAO_DB.md:40`, outro runbook do mesmo repo, o que corrobora mas não substitui execução real |
| 5 | Passo 2 "Confirmar o alcance do drift": `npm run db:site:guard && SUPABASE_WORKDIR=site-supabase npx supabase@latest db push --dry-run` | IMPLEMENTADO | `package.json:59,61` define `db:site:guard` → `node scripts/validate-site-supabase-target.mjs` e `db:site:dry-run` com a **mesma** composição citada na linha 29 do runbook; `AGENTS.md:53` descreve o mesmo fluxo guard→dry-run→push fora do release |
| 6 | Passo 3, causa A: migration aplicada manualmente fora do CLI → `migration repair --status applied <versão>`, nunca reaplicar o SQL | NÃO VERIFICADO (execução) — mesma limitação do item 4; não há wrapper/script no repo para este comando, é uso manual direto do CLI | comando documentado apenas no próprio runbook (`docs/RUNBOOK_RECONCILIACAO_LEDGER.md:43`) |
| 7 | Passo 3, causa B: migration do repositório nunca chegou ao remoto → `db push` depois do dry-run confirmar | IMPLEMENTADO (conceitualmente) | consistente com o fluxo "guard → dry-run → `SUPABASE_WORKDIR=site-supabase npx supabase@latest db push`" descrito em `AGENTS.md:53` para fora do `release.yml` |
| 8 | Passo 4 "Verificação": repetir o comando do passo 1, as duas colunas devem bater | IMPLEMENTADO | mesma observação do item 4 — comando reaproveitado de `RUNBOOK_VERIFICACAO_DB.md:40`; a lógica ("bater exatamente, sem versão órfã") é a mesma que `release.yml` automatiza (item 13) |
| 9 | Passo 5 "Comunicação": registrar fora do banco (ticket do time) data, versões, causa e resultado | IMPLEMENTADO | é deliberadamente manual — o próprio texto diz "ticket do time ou equivalente", sem prometer ferramenta; busquei automação/template em 3 formas (`ticket`, `reconciliação do ledger`, `.github/ISSUE_TEMPLATE/*`) e não há nenhum, o que é consistente com o texto, não uma lacuna dele. **Quem**: PESSOAS (é processo humano por definição) |
| 10 | "Ensaiado em": banco local, 16/09/2026, remete a `docs/SITE_SUPABASE_SETUP.md` ("Reconciliação confirmada em 16/09/2026") | IMPLEMENTADO, com nota | `docs/SITE_SUPABASE_SETUP.md:28` tem a frase citada, literal, e já se autodeclara histórica ("não uma afirmação sobre o estado atual do remoto"); nota lateral: esse mesmo parágrafo diz "o repositório tem hoje 69 migrations", mas `site-supabase/supabase/migrations/` tem hoje **77** (`ls ... \| wc -l`) — número desatualizado no *documento de apoio*, não no runbook auditado, que não cita quantidade de migrations |
| 11 | CLI usado em todos os comandos manuais do runbook: `npx supabase@latest` (linhas 13-14, 29, 43, 47) | DIVERGÊNCIA | o runbook nunca pina a versão do CLI, mas `.github/workflows/database.yml:36` e `.github/workflows/release.yml:78` instalam `supabase@2.115.0` fixo para o que é efetivamente a mesma operação (checagem de ledger) no release automático — quem seguir o runbook manualmente pode rodar uma versão do CLI diferente da validada em CI, com risco de comportamento/flags diferentes. Achado pré-existente (não corrigido): `docs/audits/pending-features-20261011/04-workflows-ci-operacao.md:174` já registrava "CLI não pinado" em 11/10/2026 citando as mesmas linhas 13-14/29/43/47, ainda válidas hoje |
| 12 | Índice/descoberta do runbook a partir de outros documentos e scripts | IMPLEMENTADO | referenciado corretamente em `docs/RUNBOOK_INCIDENTES.md:9`, `AGENTS.md:57` ("release.yml exige ledger remoto idêntico... divergiu → RUNBOOK_RECONCILIACAO_LEDGER.md"), `docs/agentes/banco.md:74`, `scripts/inventario/gerar-banco.mjs:251` e `scripts/inventario/README.md:69` |
| 13 | Pressuposto implícito do runbook: existe checagem automática equivalente no release, então o manual só é necessário "fora do release" | IMPLEMENTADO | `.github/workflows/release.yml:103-133` compara a lista de migrations esperadas com a remota via `comm -3` e falha o job (`::error::O ledger remoto não corresponde exatamente às migrations versionadas.`) se houver qualquer diferença — mesma lógica dos passos 1/2/4 do runbook, automatizada |

## Divergência

- **DIV-01** (item 11): CLI não pinado no runbook (`npx supabase@latest`) vs. `supabase@2.115.0` fixo em CI
  (`database.yml:36`, `release.yml:78`). Risco real: o runbook é usado justamente quando o `release.yml`
  (que roda na versão pinada) já detectou drift — rodar a reconciliação manual numa versão diferente do CLI
  pode mudar o resultado do `migration list`/`migration repair` em relação ao que o release validou. Achado
  já existia em 11/10/2026 (`docs/audits/pending-features-20261011/04-workflows-ci-operacao.md:174`) e
  continua sem correção 49 dias depois. **Quem**: ENG (trocar `@latest` por `@2.115.0` nas 4 ocorrências é
  mudança mecânica, sem tocar produção).

## Não verificado

- Execução real de `supabase migration list --linked` e `supabase migration repair --status applied <versão>`
  (itens 4 e 6): o CLI do Supabase não está instalado neste ambiente de auditoria e instalá-lo via rede está
  fora do escopo somente-leitura da tarefa. A corroboração disponível é indireta (mesmo comando documentado em
  `docs/RUNBOOK_VERIFICACAO_DB.md:40`).
- Estado atual do ledger remoto do projeto isolado `xlzmclcjdncjfdrjxclt` (se há drift agora, nesta data): o
  runbook não faz essa afirmação para hoje (só para 16/09/2026, já marcada como histórica no próprio texto de
  apoio), então não há necessidade de consultar o snapshot da branch `contexto` para fechar nenhum item acima;
  registrado aqui só por transparência, não como pendência deste documento.

## Resumo

13 itens revistos: 11 IMPLEMENTADO (um com nota sobre número desatualizado em documento de apoio, não no
runbook), 2 NÃO VERIFICADO por execução de CLI (ausente neste ambiente), 1 DIVERGÊNCIA real e não corrigida
(CLI não pinado) já conhecida desde 11/10/2026. Nenhuma DIVERGÊNCIA nova além da já registrada; nenhum item
NÃO INICIADO, BLOQUEADO ou OBSOLETO.
