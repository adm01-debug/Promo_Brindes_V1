# Regras de negócio — encerramento de planos por consolidação (01/12/2026)

> Regra humana registrada em 01/12/2026 por delegação escrita do dono (decisão D22,
> `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Espelha a seção
> "Encerramento por consolidação — 01/12/2026" de `docs/GOVERNANCA_FECHAMENTO.md`.

## 1. O que o sistema faz e para quem (1 parágrafo)

Define onde fica o que falta fazer no site depois de 01/12/2026. Os planos Fechamento e Carnegie
ficam encerrados por consolidação: o que não foi feito migrou para o backlog consolidado de
01/12/2026, com os ids de origem preservados. O ledger de 230 linhas não muda.

## 2. Atores / perfis e o que cada um pode fazer
| Perfil | Pode | Não pode |
|---|---|---|
| Dono (`adm01-debug`) | Decidir e aceitar cada etapa | — |
| Agentes de IA | Executar as etapas do backlog consolidado | Reescrever os arquivos dos planos encerrados; acrescentar plano novo ao ledger; inventar outro dono |

## 3. Entidades principais e o que significam (glossário do negócio)
| Termo | Significa | Tabela/arquivo |
|---|---|---|
| Ledger de fechamento | 230 linhas UX/LK/GR/AC com estado auditado | `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`, `scripts/validate-closure-ledger.mjs` |
| Backlog consolidado | Fonte única do que falta desde 01/12/2026, com ids de origem | Decisões em `docs/decisoes/2026-12-01-decisoes-delegadas.md` (PR #330) |
| Janela de observação | 60 min de conferência após cada promoção a produção | Job de workflow separado (lote L41), só reporta |

## 4. Ciclo de vida / estados e transições permitidas

| Plano | Arquivo (não é reescrito) | Estado em 01/12/2026 | Destino do que faltava |
|---|---|---|---|
| Fechamento | `docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md` | Encerrado por consolidação | Backlog consolidado de 01/12/2026 |
| Carnegie | `docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md` | Encerrado por consolidação | Backlog consolidado de 01/12/2026 |

## 5. Regras de cálculo (fórmulas, arredondamento, moeda, impostos, comissões, descontos máximos)

Não se aplica.

## 6. Prazos, limites e quotas (ex.: expira em 7 dias, máximo 3 tentativas, limite por plano)

- Janela de observação: 60 min após cada promoção, consultando `/api/health` a cada 5 min, em job
  separado e fora do grupo de concorrência do release. **Só reporta:** se falhar, marca a run e
  avisa; **sem rollback automático**. Implementação no lote L41 (workflow, regra 8).

## 7. Integrações: o que entra, o que sai, o que acontece se falhar

- **Hoje:** o registro de cada release é o resumo da run do `release.yml` (SHA e URL do candidato,
  passo final do job) e o metadado `githubCommitSha` gravado no deployment da Vercel
  (`vercel deploy ... --meta "githubCommitSha=$GITHUB_SHA"`). Sem tag.
- **Decidido, ainda não implementado (R2, lote `L34-ci-environments-r2`, regra 8):** registrar cada
  release também como deployment do Environment `Production` do GitHub, sem tag. O `release.yml`
  atual não declara `environment:` nem `deployments: write`; até esse lote entrar, não procure o
  registro na aba Environments.

## 8. Exceções comerciais e decisões já tomadas (o que NÃO mudar e por quê)

- O CSV do ledger e o validador não mudam (`npm run ledger:check` continua exigindo os 230 ids
  UX/LK/GR/AC). Estender o ledger duplicaria o backlog e criaria duas fontes de verdade.
- Um passo de 60 min dentro do job de deploy seria morto (`timeout-minutes: 20`) e, dentro do grupo
  de concorrência `production-release`, seguraria qualquer hotfix por uma hora.

## 9. Dúvidas em aberto

- Aceite editorial dos textos de campanha e prontidão assinada dependem de pessoa (D15/D21).
