# Homologação — acessibilidade manual e aparelhos físicos

Roteiro pronto (decisão D21, 01/12/2026, `docs/decisoes/2026-12-01-decisoes-delegadas.md`, PR #330). Cobre PF-104 = CA093 e FE050. **Ainda não executado:** depende de quem o dono indicar. Hoje só existe verificação automatizada (axe em `e2e/product-detail.spec.ts` e `e2e/smoke.spec.ts`), que não substitui a sessão humana (`docs/GOVERNANCA_FECHAMENTO.md`).

> **Aviso de privacidade — o repositório é público.** Não registrar nome, empresa, e-mail nem telefone de quem participa. Usar código (P1, P2…) e cargo genérico. Notas brutas, gravações e capturas com dado pessoal ficam **fora do repositório**. Revisão feita por agente de IA não conta como sessão humana; se houver, registrar à parte como "revisão automatizada".

## Preparação

- Ambiente: produção (https://promo-brindes-v1.vercel.app) só para **navegar e ler**. Não enviar orçamento nem contato reais (D20: piloto em produção recusado). Para as etapas de envio, usar só o stack local (`npm run db:site:reset` e `npm run dev`); Preview isolado não, porque exige projeto Supabase cobrado e foi recusado por custo (PF-89, `docs/contexto/regras/manual/recusas-infra-20261201.md`).
- Leitores de tela: NVDA + Firefox ou Chrome (Windows); VoiceOver + Safari (macOS e iPhone); TalkBack + Chrome (Android).
- Aparelhos físicos: pelo menos 1 celular Android e 1 iPhone. Registrar modelo e versão do sistema, sem número de série.
- Configurações extras a testar: zoom do navegador em 200%, texto do sistema ampliado, modo escuro e redução de movimento.

## As 5 jornadas

| # | Jornada | Rota | O que conferir |
| --- | --- | --- | --- |
| J1 | Buscar e filtrar o catálogo | `/catalogo` | Busca anunciada, contagem de resultados lida, filtros móveis abrem e fecham com foco correto, botão de fechar alcançável |
| J2 | Ver um produto | `/produto/:identifier` | Título, cores e quantidade lidos na ordem; galeria navegável sem mouse; foco visível |
| J3 | Montar seleção e comparar | `/catalogo` → bandeja | Adicionar e remover anunciado; limite de 3 na comparação perceptível; bandeja sem prender o foco |
| J4 | Preencher o orçamento | `/orcamento` | Rótulos e erros lidos junto do campo; ordem do Tab; envio (só fora de produção) anuncia o protocolo |
| J5 | Entrar na Área do Cliente | `/entrar` → `/minha-conta` | Abas "Link ou código" / "Senha" anunciadas; código de uso único com teclado numérico; "Sair" alcançável |

## Template de registro (um por sessão)

| Campo | Valor |
| --- | --- |
| Código do participante | P1 |
| Cargo genérico | ex.: analista de compras |
| Data | AAAA-MM-DD |
| Executor (login GitHub de quem conduziu) | `@login` |
| Aparelho / sistema / navegador | ex.: Android 15 / Chrome |
| Tecnologia assistiva | ex.: TalkBack |
| Commit/deploy testado | SHA |

| Jornada | Concluiu? (sim/parcial/não) | Barreira encontrada | Gravidade (bloqueia/atrapalha/cosmético) | Onde (rota/elemento) |
| --- | --- | --- | --- | --- |
| J1 | | | | |
| J2 | | | | |
| J3 | | | | |
| J4 | | | | |
| J5 | | | | |

Cada barreira "bloqueia" vira um item do backlog com a rota e o elemento.
