# Decisão registrada — 10/12/2026: voz, glossário e validador (Z-010)

## Fonte da delegação

Mensagem escrita do dono nesta sessão (`/goal`), 03/12/2026: *"Execute absolutamente tudo!
Termine códigos, ui, botões, funções, back end, banco de dados, regras de negócios e tudo
mais que for necessário! Não podemos perder nenhum trabalho realizado por outro agente de
ia, mesmo que seja trabalho parcial (nesse caso temos que finalizar o que ele iniciou)"* e
*"Eu autorizo vc a tomar todas as decisões necessárias, depois de fazer uma análise
exaustiva e minuciosa sobre."*

Esta etapa é documentação e gate de texto: **não muda a tela**, não cria custo, não mexe em
segredo e volta atrás apagando um arquivo. Por isso a decisão é do agente, com registro aqui.

## O que ficou decidido

| Item | Decisão | Motivo | Volta atrás |
| --- | --- | --- | --- |
| Glossário interno → visível | `briefing` (código/rota/evento) → **pedido** na tela; pedir orçamento oficial → **Pedir preço** antes do "aprovo" e **Fechar com a Promo** depois; "mandar para mim" → **Me manda no WhatsApp** | G01/G02/G24: "oficial" é palavra de contrato e some do vocabulário de quem compra; o nome interno continua no código para não quebrar rota, tabela ou evento | editar `docs/GUIA_DE_VOZ.md`; a troca de rótulo em si é Z-214/Z-233/Z-206 e cada uma passa por PR própria |
| `nosso time de especialistas` | **permanece**, sem reprovação no validador | É termo aprovado pela marca desde os planos Carnegie (01/10/2026) e o dono o mantém; o plano Z-010 propunha "quem atende você", mas trocar o nome de algo já aprovado exige decisão dele, não do agente | uma linha em `VOICE_RULES` |
| Gênero | "quem decide", "seu time", "a pessoa que aprova", "você"; nunca "x", "@", "e" neutro, "senhor/senhora" | G06: a maior parte de quem compra brinde corporativo é mulher; forma neutra não pode virar estética | editar a regra `G06` |
| Proibidos (G05) | gíria de rede, "geração Z", "jovem", "descolado", "incrível", "imperdível", emoji em botão, exclamação dupla | Revisão Gen Z (09-revisao-genz.md): gíria envelhece a marca e reconhecimento genérico reduz confiança | editar a regra `G05` |
| Emoji | reprovado **dentro de `<button>`**; símbolo de status em apresentação de texto (o "✓" de "Link copiado", com `aria-hidden`) passa | O "✓" informa estado, não enfeita; a regra pune enfeite, não informação | editar `BUTTON_EMOJI` |
| Onde o validador olha | `src/`, `api/`, `content/`, sem arquivo de teste, sem comentário; **só texto entre aspas e texto solto entre tags JSX** | Mesma lista de arquivos de interface do verificador de persuasão: um só conceito de "tela" | `SCANNED_ROOTS` herdado |
| Exclusões declaradas | `src/lib/search.ts` (sinônimos que o visitante digita, nunca renderizados) e `src/lib/searchRelevance.ts` (expectativas lidas só pelo teste) | Reprovar a palavra ali puniria o dado que faz a busca funcionar — e o visitante pode digitar "geração Z" sem que o site reproduza o termo | remover as duas entradas de `NON_VISIBLE_FILES` |
| Gate | `npm run voz:check` entra no `npm run check` (CI) e `npm run test:voz` no `test:node` | Regra sem gate é comentário; o `check` já encadeia `persuasion:check` e `claims:check` | remover a chamada do `check` |

## O que NÃO entrou nesta etapa

- Trocar o rótulo "Solicitar orçamento" por "Pedir preço" nas telas: são Z-214, Z-233 e
  Z-206, cada uma com PR, mockup quando muda a aparência e evidência.
- Migrar `briefing` no código (rota, tabela, evento): o plano mantém o nome interno; texto
  visível é o que muda.
- Palavras de efeito fora da lista (por exemplo "sensacional", "fantástico"): entram por
  PR quando aparecerem; a lista cresce com evidência, não por precaução.

## Evidência

- `scripts/validate-voice.mjs` — 6 regras (G01, G02, G05 ×2, G06, emoji em botão) sobre a
  mesma varredura de interface do verificador de persuasão.
- `tests/validate-voice.node.mjs` — 11 testes verdes, incluindo a varredura dos arquivos
  reais (`Voz: 206 arquivos de interface sem termo interno nem vocabulário proibido`).
- `docs/GUIA_DE_VOZ.md` — princípios, glossário e proibições.
- `docs/voz/exemplos-passa-falha.md` — 20 exemplos que passam e 20 que falham, ligados à
  regra que dispara.
- `docs/inventario-afirmacoes/CHECKLIST-PERSUASAO.md` — limites 7 e 8 (Z-009) na tabela.

Aceite editorial de marketing sobre os 20 exemplos continua pendente e não bloqueia o gate:
o que está automatizado é a regra de texto, não o julgamento de tom.
