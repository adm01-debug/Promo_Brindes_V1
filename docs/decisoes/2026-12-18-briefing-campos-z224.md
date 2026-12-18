# Decisão registrada — 18/12/2026: briefing leva contexto ao vendedor (Z-224)

## Fonte da delegação

`/goal` do dono nesta sessão (03/12/2026): *"Execute absolutamente tudo! (…) Eu autorizo vc a
tomar todas as decisões necessárias, depois de fazer uma análise exaustiva e minuciosa sobre."*

A etapa não muda a tela do visitante (o bloco novo é um aviso de uma linha, na classe que já
existe), **não muda o contrato da API, não cria coluna, não acrescenta custo** e volta atrás
removendo a chamada de `buildLeadNotes` em `QuotePage.tsx`. Por isso a decisão é do agente, com
registro aqui; o pedido ao Promo Champions é a única parte que depende de outro sistema.

## O problema

O pedido de orçamento chegava ao vendedor sem o que a própria pessoa já tinha contado no site:
que veio do quiz, qual campanha escolheu, qual ideia gostou, qual resultado de quiz a levou até ali,
por qual canal prefere ser respondida e qual seleção montou. O vendedor perguntava tudo de novo
(ou pior: ligava para quem pediu "sem preferência"), e o roteiro da Z-223 não tinha o que ler.
O contrato do lead só tem um campo de texto para isso — `contact.notes`, até 800 caracteres.

## O que ficou decidido

| Item | Decisão | Motivo | Volta atrás |
| --- | --- | --- | --- |
| Onde vai o contexto | `contact.notes`, num bloco compacto com `buildLeadNotes` (`src/lib/leadNotes.ts`) | É o único campo de observação do contrato; criar coluna seria DDL e mudança de contrato para uma informação que cabe em texto | remover a chamada no `QuotePage.tsx` |
| Texto que a pessoa digitou | vai **inteiro** no fim, na linha `observações:`; nunca é cortado para abrir espaço ao contexto | É a voz do cliente; o contexto é o que sobra do teto, não o contrário | — |
| Ordem das linhas | `veio de:` → `nome da campanha:` → `público:` → `verba:` → `prazo:` → `ideia:` → `estilo:` → `resultado do quiz:` → `responder por:` → `seleção:` → `observações:` | Ordem de utilidade para quem responde (a mesma da spec Z-224), do mais decisivo ao mais descritivo | `buildLeadNotes` |
| Origem (`veio de:`) | `?o=` da URL (prioridade) → resultado do quiz que ainda vale → ideia da IA → origem guardada na sessão pelo `ShareLandingTracker` | Cada fonte já existia; a URL é a mais fiel e a sessão cobre a navegação interna | `leadOrigin` no `QuotePage.tsx` |
| `responder por:` | derivado do campo "como prefere receber contato" do briefing (WhatsApp / e-mail / pode ligar / sem preferência) | O campo já existia no formulário; um segundo seletor seria duplicação | `RESPONSE_CHANNEL_NOTES` |
| Link (H11) | revista aberta → endereço da revista com `?o=revista`; senão → link da seleção compartilhada; só entra **inteiro** ou fica de fora | Link cortado não abre e ocupa o teto à toa | `fitLeadNotes` |
| Aviso de repetição (H08) | impressão digital (hash) do briefing em `sessionStorage` após o 201; ao reencontrar o mesmo em até 1 hora, avisa quantos minutos passaram | Avisa sem bloquear e sem guardar dado pessoal: só o hash e o instante | `src/lib/similarBriefing.ts` |
| Quiz | nome sugerido só aparece quando a campanha atual ainda carrega **as cinco** respostas do quiz | Sem isso, um resultado antigo mentiria sobre a campanha escolhida agora | `src/lib/quizResult.ts` |
| `campaign.source` | continua `finder`/`commemorative_date` | Ampliar o enum é mudança de contrato (DDL-adjacent) e não é necessária para o contexto chegar ao vendedor | — |

## O que o dono do Promo Champions precisa fazer

Para o contexto aparecer ao vendedor, o Promo Champions precisa exibir `contact.notes` na ficha do
pedido (e, se possível, destacar as três primeiras linhas). **Nenhuma coluna nova, nenhum endpoint
novo**: o dado já chega no campo que ele já lê. Se hoje a tela corta as observações, o pedido é
mostrar o texto completo (até 800 caracteres) com quebras de linha preservadas.

## O que NÃO entra aqui

- Aviso persistido no back-office, fila por origem ou relatório de origem: pede coluna e é lote
  próprio.
- Exibir/editar a nota no Promo Champions é trabalho do dono daquele sistema (pedido acima).
- `veio de:` para "presente" e "aprovação" já funciona pelo `?o=`, mas um botão dedicado de origem
  em cada tela fica para a Z-223/Z-229.

## Evidência

- `src/lib/leadNotes.ts` — `buildLeadNotes`, `LEAD_NOTES_MAX_LENGTH = 800`, ordem das linhas e
  `fitLeadNotes` (texto do cliente inteiro, URL só inteira, corte com `…`).
- `src/lib/similarBriefing.ts` — impressão digital e `SIMILAR_BRIEFING_WINDOW_MS`.
- `src/lib/quizResult.ts`, `src/lib/shareLanding.ts` (`rememberShareOrigin`) e `src/App.tsx`.
- `src/pages/QuotePage.tsx` — `leadNotes` no payload e no hash do H08; aviso `.quote-repeat-notice`.
- Testes: `src/lib/leadNotes.test.ts`, `src/lib/similarBriefing.test.ts`, `src/lib/quizResult.test.ts`,
  `src/lib/shareLanding.test.ts`, `tests/api/contracts/quote-lead-notes.contract.test.ts`.