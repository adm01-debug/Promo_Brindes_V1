# Auditoria de branches remotas e PRs abertas — 31/12/2026

Foto tirada em 2026-12-31 11:28 UTC. Branch padrão: `main` (confirmada por `git ls-remote --symref origin HEAD`),
em `5543e8e2125bd7bfce44a66a59166e8e0623055d`, árvore `4942b46ee90a3471f8f3d75fcee0672295224081`.
Clone completo, todas as branches buscadas com `--prune`.

## Resultado

**Nenhuma branch foi excluída e nenhuma PR foi fechada.** As 7 branches fora da `main` têm commit nas últimas
24 horas, e a regra da auditoria manda não tocar nelas (outro agente pode estar trabalhando ali).
Além disso, nenhuma passou na prova de incorporação: mesclar qualquer uma ainda mudaria a `main`.

## Inventário e veredito

"Idade" é a do último commit na hora da foto. "Frente/atrás" vem de `git rev-list --count`.

| Branch | SHA da ponta | Último commit (UTC) e autor | Idade | Frente/atrás | PRs | Veredito |
| --- | --- | --- | --- | --- | --- | --- |
| `claude/feat-z163-z164-fichas-curados-301212-1900` | `122cc6bf839daeee959f7f59890ed2864d00f89b` | 31/12 11:16, claude | 0 h | 5 / 1 | #892 aberta, #864 fechada | ATIVA |
| `contexto` | `15e9b61808bb72ca6f09bddf49a7205441a58e82` | 31/12 11:13, contexto[bot] | 0 h | 87 / 942 | nenhuma | ATIVA |
| `copilot/chore-z163-teste-e-progresso-311231-0415` | `e7551c32c4ce4818065c0ac9459485e87b572435` | 31/12 07:12, claude | 4 h | 1 / 5 | #887 fechada | ATIVA |
| `copilot/fix-cross-browser-preview-301230-1900` | `0b70d7f6cc2f14e58e8829655d8e21988984d345` | 30/12 20:22, claude | 15 h | 2 / 15 | #875 aberta | ATIVA |
| `copilot/fix-e262-spam-301231-2340` | `edb4aff84f9a799940de2fd6f59ec4f6265e62e0` | 31/12 01:45, claude | 9 h | 1 / 10 | #868 aberta | ATIVA |
| `copilot/fix-z239-retencao-limites-estudio-311231-0430` | `a1d8afc86be192de51e1bcc3cfd6e3fbcbb8802f` | 31/12 08:24, Copilot | 3 h | 2 / 5 | #888 fechada | ATIVA |
| `copilot/infra-release-manual-301229-0000` | `9f1541e8d6f691dfa60088454b09f6e257fce9cd` | 31/12 01:31, claude | 9 h | 2 / 17 | #866 aberta | ATIVA |

Só a `main` é protegida (`branchProtectionRules`: padrão `main`).

## Prova por conteúdo

Passo 1, `git rev-list --count main..B`: nenhuma deu 0.
Passo 2, `git merge-tree --write-tree main B`, comparado com a árvore da `main` (`4942b46e…`):

| Branch | Saída | Árvore resultante | Igual à `main`? | O que mudaria |
| --- | --- | --- | --- | --- |
| `claude/feat-z163-…` | 0 | `54c814e9…` | não | 4 arquivos, +28/−9 |
| `contexto` | 128 | sem ancestral comum | não se aplica | branch gerada por robô, nunca mesclada |
| `copilot/chore-z163-…` | 0 | `310d0d4d…` | não | 3 arquivos, +17/−3 |
| `copilot/fix-cross-browser-…` | 0 | `e2831edb…` | não | 6 arquivos, +140/−2 |
| `copilot/fix-e262-…` | 1 | conflito | não | conflito em `vigia_do_comercial.test.sql` |
| `copilot/fix-z239-…` | 0 | `9bc6ef4a…` | não | 3 arquivos, +237/−1 |
| `copilot/infra-release-…` | 0 | `3401e467…` | não | 2 arquivos, +6/−5 |

## Leitura prévia do resíduo

Esta seção orienta a próxima rodada e **não autoriza exclusão**: a prova precisa ser refeita quando a branch
passar de 24 horas sem commit.

- **`claude/feat-z163-…` (#892)** — `scripts/validate-product-content.mjs` passa a procurar a ficha na pasta
  recebida e só cobra a curadoria na pasta real, com teste. Não está na `main`, que ainda usa a pasta fixa
  (`scripts/validate-product-content.mjs:566`). PR aberta há poucos minutos, com CI rodando na hora da foto.
- **`contexto`** — publicada por `contexto.yml` a cada push na `main` e de hora em hora. O `AGENTS.md` manda ler
  esta branch e nunca abrir PR dela. É permanente: não é candidata a exclusão em nenhuma rodada.
- **`copilot/chore-z163-…` (#887)** — o comentário de fechamento diz que o conteúdo foi levado para a #892. Os dois
  diffs têm regra oposta: aqui a pasta temporária reprova, na #892 ela não reprova. Se a #892 entrar, esta tende
  a ficar obsoleta. O mesmo comentário afirma que foi gravada uma tag de arquivo, mas **nenhuma tag remota aponta
  para `e7551c32`** (`git ls-remote --tags origin`): hoje a branch é a única referência encontrada desse commit
  entre branches e tags.
- **`copilot/fix-cross-browser-…` (#875)** — `scripts/liberar-preview-e2e.sh` e `.mjs` não existem na `main`
  (só são citados em `docs/garimpo/INVENTARIO.md`). Mexe em `.github/workflows/quality.yml`: decisão do dono.
- **`copilot/fix-e262-…` (#868)** — a migration `20261231010000` não existe na `main` nem no registro de migrations
  aplicadas (`docs/contexto/supabase/migrations.md` da branch `contexto`, que lista só a `20261230113000`).
  Envolve banco em produção e tem conflito: decisão do dono.
- **`copilot/fix-z239-…` (#888)** — a migration `20261231043000` também não existe na `main` nem no registro.
  O comentário de fechamento da #888 registra que o dono recusou, por criar rotina automática de apagar dados.
- **`copilot/infra-release-…` (#866)** — a `main` ainda dispara o release a cada push
  (`.github/workflows/release.yml`, bloco `on: push`). Mexe em workflow de produção: decisão do dono.

## Limites desta auditoria

- O estado do banco veio do registro publicado na branch `contexto`, não de consulta direta.
- As decisões citadas das PRs #887 e #888 são o que os comentários dizem; não foram confirmadas por outra fonte.
- Tags, `refs/pull/*` e demais refs que não são branches ficaram fora do escopo.

## Branch criada nesta sessão

`claude/chore-auditoria-branches-261231-1129`, a partir da `main`, só com este arquivo; apagada após o merge.
