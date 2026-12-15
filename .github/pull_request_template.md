## O que esta PR faz

<!-- Descreva o que mudou e por quê. Seja específico: "Corrige bug X que causava Y" ou "Adiciona feature Z para permitir W". -->

## Como testar

<!-- Se aplicável, descreva passos para verificar manualmente. -->

## Checklist

- [ ] CI verde — Quality gate + Isolated site database + Graphify structural map
- [ ] Sem drift em tipos (`site-database.types.ts`), dicionário ou ERD
- [ ] Sem vulnerabilidades de `npm audit --audit-level=high`
- [ ] Evidência de verificação real no corpo da PR (saída de teste, log, query ou request), não só "deveria funcionar"
- [ ] Toca migration? Nome no padrão (`YYYYMMDDHHMMSS_descricao.sql`), aditiva, com pgTAP, e aplicada só no projeto isolado `xlzmclcjdncjfdrjxclt` (PR fica aberta para o dono)
- [ ] Mudou assinatura ou retorno de RPC? Seguiu a convenção de versionamento de RPC (`docs/DATABASE_FUNCTION_CONTRACTS.md`, seção "Convenção de versionamento de RPC")
- [ ] Mudou o estado de um requisito da matriz de fechamento? Atualizou a mesma linha em `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` (regra em `docs/GOVERNANCA_FECHAMENTO.md`) e rodou `npm run ledger:check`
- [ ] Documentação atualizada (se aplicável)

## Itens bloqueantes para merge

<!-- Liste qualquer dependência externa, PR relacionada ou item pendente. -->
