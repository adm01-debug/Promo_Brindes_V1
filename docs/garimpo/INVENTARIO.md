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
