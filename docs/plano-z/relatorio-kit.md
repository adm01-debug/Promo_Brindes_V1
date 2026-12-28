# Relatorio parcial do kit (Z-186)

Estado de Z-171 a Z-185 em 18/12/2026, tirado do tracker
`docs/execucao/PLANO_Z_PROGRESSO.md` e conferido no codigo.

## Entregue

| Etapa | O que esta no ar | Onde |
| --- | --- | --- |
| Z-171 | Modelos de kit por ocasiao | `src/lib/kit*.ts` |
| Z-172 | Seletor de caixa | `src/lib/kitBuilder.ts`, `src/pages/KitBuilderPage.tsx` |
| Z-173 | Caixa isometrica: cabe ou nao cabe | `src/lib/kitBuilder.ts`, `src/pages/KitBuilderPage.tsx` |
| Z-174 | Embalagem e mensagem no kit (CA067); a gravacao no pedido so foi fechada depois deste relatorio (#825, migration `20261226211000`) | `src/lib/kitBuilder.ts`, `src/pages/KitBuilderPage.tsx` |
| Z-175 | Abertura da caixa com toque, tampa, itens e mensagem; pulavel e com `prefers-reduced-motion` | `src/components/kit/BoxOpening.tsx`, usado em `src/pages/SharedSelectionPage.tsx:240` |
| Z-176 | Link compartilhado mostra a abertura | `src/pages/SharedSelectionPage.tsx` |
| Z-177 | Kit por uma frase | `api/kit-ai.ts` |
| Z-178 | Identidade do kit (nome, cor, icone) | `src/components/kit/KitIdentity.tsx` |
| Z-179 | Tela "monte seu kit em uma frase" | `src/components/kit/KitPrompt.tsx` |
| Z-180 | Kit no feed e no quiz | feed e quiz |
| Z-181 | Eventos do kit | `src/lib/analytics.ts` |
| Z-182 | e2e do kit: modelo, itens, caixa, mensagem, abertura, link e briefing | `e2e/kit.mobile.spec.ts` |
| Z-183 | Verificador cobre os componentes do kit | `tests/validate-persuasion-limits.node.mjs:188` |

## Pendente, e por que

| Etapa | Situacao |
| --- | --- |
| Z-184 | Depende de entrevista com os 5 analistas; nao se resolve por codigo. A pergunta do roteiro e "a abertura ajudou a imaginar quem recebe?" |
| Z-185 | Depende da Z-184: so ha o que ajustar depois do teste. |

## O que este relatorio nao afirma

Nao ha numero de pessoas usando o kit: a leitura de eventos em producao
depende do painel de funil, que nao existe ainda. O que esta provado aqui e
que as etapas de codigo existem, estao ligadas na tela e passam nos testes.
