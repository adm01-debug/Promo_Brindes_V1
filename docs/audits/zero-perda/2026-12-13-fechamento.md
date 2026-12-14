# Zero perda — fechamento da verificação byte a byte (13/12/2026)

Auditoria pedida pelo dono: nenhum trabalho de agente de IA pode ser perdido; branch ou PR só sai
quando há prova de que o conteúdo já está na `main` ou ficou obsoleto.

## Método

Para cada branch com worktree viva (`git worktree list`), três testes independentes:

1. **Blob a blob.** Para cada arquivo que a branch altera desde o merge-base, comparar
   `git rev-parse <branch>:<arquivo>` com `git rev-parse origin/main:<arquivo>`. Igual = conteúdo
   idêntico, não há trabalho pendente naquele arquivo.
2. **Linha exclusiva.** Para os arquivos que diferem, extrair as linhas adicionadas pela branch
   (`git diff -U0 <merge-base> <branch> -- arquivo`) e verificar se cada uma aparece no conteúdo
   atual da `main`. Linha exclusiva = trabalho que a `main` não tem.
3. **Merge real.** `git merge --no-commit --no-ff` numa worktree descartável a partir de
   `origin/main`; serviu para confirmar que os conflitos eram evolução da `main`, não trabalho perdido.

Branch sem worktree não foi apagada: ganhou tag `arquivo/2026-12-13/<slug>` apontando para o
commit, enviada ao GitHub (117 tags).

## Resultado por worktree

| Worktree | Veredito | Evidência |
|---|---|---|
| audreg | incorporado | 1 arquivo igual; só o índice gerado difere |
| cal | obsoleto | teto JS da branch 1162/1169 KiB; a `main` já está em 1214/1221 (`scripts/check-performance-budget.mjs:335`) |
| doc32 | incorporado | 2/2 arquivos idênticos |
| docsci | **aberto — PR #559** | `.github/CODEOWNERS`, `AGENTS.md`, `docs/RUNBOOK_RELEASE.md`, `docs/agentes/github-ci.md`; regra 8 (infra/CI) aguarda aval do dono |
| e043 | incorporado | 2/2 arquivos idênticos; só o índice difere |
| idx | incorporado | 1/1 arquivo idêntico |
| lk48-fix | incorporado | 2/2 arquivos idênticos (`api/sitemap.ts`, teste) |
| mergeall | descartável | conflito de merge commitado (`<<<<<<< HEAD` em `scripts/validate-product-content.mjs`, `tests/validate-product-content.node.mjs`, `src/styles.css`); o resto, 37 arquivos, é idêntico à `main` |
| n191 | incorporado | 6/7 idênticos; só o índice difere |
| r13 | incorporado | 3/3 idênticos |
| ux54 | incorporado | `QuoteDrawer.tsx` e `styles.css` idênticos |
| ux63-fix | incorporado | `QuotePage.tsx` e `quoteBriefing.ts` idênticos |
| z020 | incorporado | 8 arquivos idênticos; `DownloadPackButton.tsx` da branch foi refatorado para `src/lib/productPackDownload.ts:19` (a `main` ficou melhor) |
| z027 | incorporado | `ShareProductSheet.tsx`, `productShareCard.ts`, `productPackMedia.ts`, `qrcode-core.d.ts` e `e2e/product-share.spec.ts` idênticos na `main` |
| z067 | incorporado | 5/6 idênticos (`ShortVideo.tsx`, `media.css`) |
| z107 | incorporado | `quoteDraft.ts` com `QUOTE_DRAFT_RETENTION_LABEL = '7 dias neste navegador'` (`:13`) igual nas duas |
| z108 | obsoleto | tetos de perf 211/1198/1205 já superados pelos da `main` (214/1214/1221) |
| z127 | incorporado | `duel.ts` e `CatalogComparisonTray.tsx` idênticos |
| z222 | incorporado | `businessHours.ts`, `commercialSla.ts` idênticos |
| z227 | incorporado | `commemorativeDates.ts` idêntico |
| z281 | incorporado | `tendencias.schema.json`, `shared/dates.ts` idênticos |

Nenhuma linha exclusiva legítima sobrou fora da `#559`.

## Preservação

- 117 tags `arquivo/2026-12-13/<slug>` criadas e enviadas (`git ls-remote --tags origin 'arquivo/2026-12-13/*'`).
- Nenhuma branch foi apagada nesta rodada.
- Worktrees temporárias de verificação (`chk`, `z107b`) removidas.

## Pendência real

`#559` — perímetro de CI documentado (`.github/CODEOWNERS`, `AGENTS.md`, `docs/RUNBOOK_RELEASE.md`,
`docs/agentes/github-ci.md`). Toca CI/governança: regra 8, fica aberta até o aval do dono.

**Atualizado em 14/12/2026 (sessão `1f4928a2`)**: a #559 foi fechada sem merge e o conteúdo
**não se perdeu**. O commit `3575f010d` está preservado na branch e na tag
`arquivo/2026-12-13/claude-docs-ci-perimetro-real-261213-0500`; comparando o diff contra a
base (`43509fe2782`) com o HEAD atual, 11 das 12 linhas adicionadas (as ≥ 30 caracteres)
existem tal e qual — só o cabeçalho de diff não bate, o que é falso positivo da checagem.
As 5 alterações eram `strict=false` documentado, CODEOWNERS sem promessa falsa, runbook e
o guia `docs/agentes/github-ci.md`; todas as versões atuais já trazem o texto corrigido.
Nenhuma ação pendente aqui.