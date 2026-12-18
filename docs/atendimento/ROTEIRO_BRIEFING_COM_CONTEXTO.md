# Roteiro do vendedor — pedido com contexto (Z-223)

> Para quem responde os pedidos que chegam pelo site. Etapa Z-223 (Gate T), depende de Z-219
> (mensagem pré-preenchida no WhatsApp) e Z-224 (nota que acompanha o pedido).
> Tom e vocabulário: [docs/GUIA_DE_VOZ.md](../GUIA_DE_VOZ.md).

## O que chega no pedido

O contexto vai em `contact.notes`, num bloco de até 800 caracteres montado por `buildLeadNotes`
(`src/lib/leadNotes.ts`) e enviado por `src/pages/QuotePage.tsx`. As linhas que existirem chegam
nesta ordem — do mais decisivo ao mais descritivo:

| Linha na nota | O que diz |
| --- | --- |
| `veio de:` | a origem do pedido (ver glossário abaixo) |
| `nome da campanha:` | o nome que a pessoa deu à campanha |
| `público:` | para quem é a campanha e, entre parênteses, a escala quando veio do quiz |
| `verba:` | faixa de verba marcada no quiz ou no briefing, nunca valor fechado |
| `prazo:` | quando precisa receber e, quando houver, a data do evento (`evento em DD/MM/AAAA`) |
| `ideia:` | a ideia da seleção ou da IA |
| `estilo:` | o estilo apontado pelo quiz |
| `resultado do quiz:` | o nome sugerido pelo quiz, quando a campanha ainda carrega as respostas |
| `responder por:` | WhatsApp, e-mail, pode ligar ou sem preferência |
| `seleção:` | link que reabre a seleção ou a revista (vem inteiro ou não vem) |
| `observações:` | o texto que a pessoa escreveu, sempre inteiro e por último |

Três regras que não se negociam:

1. **`responder por:` manda no canal.** "WhatsApp" → WhatsApp; "e-mail" → e-mail; "pode ligar" → pode
   ligar; "sem preferência" → não ligar (G20). Quem não pediu para ser ligado não recebe ligação.
2. **`observações:` é a voz da pessoa.** Vem inteira (o contexto é cortado antes, nunca ela). Responda
   ao que está escrito antes de seguir o roteiro.
3. **O que está na nota não se pergunta de novo.** Perguntar "qual a ocasião?" a quem acabou de
   responder isso no quiz sinaliza que ninguém leu o pedido.

O contrato do lead continua sendo o mesmo: a nota chega no campo que o Promo Champions já lê. Até
o Promo Champions exibir o bloco destacado (pedido registrado em `docs/decisoes/2026-12-18-briefing-campos-z224.md`),
vale o texto completo de `contact.notes`, com as quebras de linha.

## Como responder sem perguntar de novo o que o quiz já disse

| Já está na nota | Não pergunte | Confirme em uma frase (se precisar) |
| --- | --- | --- |
| `veio de: quiz` + `resultado do quiz:` | "Você fez o quiz?" / "Qual foi o resultado?" | "Usei o resultado <nome> que apareceu no quiz; se quiser trocar, me avisa." |
| `nome da campanha:` | "Qual é o nome da campanha?" | abra a conversa pelo nome: "Sobre a <nome da campanha>…" |
| `público:` | "Para quem é?" | "Sua campanha é para <público>." |
| `verba:` | "Quanto quer gastar?" | "A faixa que você marcou vai até <teto>. Se o limite for outro, me diz antes de eu pedir o preço." |
| `prazo:` | "Para quando precisa?" | "Você precisa receber até <data>. Confirmo a data de entrega e volto com o prazo de produção." |
| `ideia:` | "Qual ideia você gostou?" | "Sobre a ideia <ideia>: quer que eu parta dela na proposta?" |
| `estilo:` | "Que estilo prefere?" | "O quiz apontou o estilo <estilo>. Sigo por ele." |
| `seleção:` | "Quais produtos você quer?" | "Abri a sua seleção com <N> itens. O link continua ativo se quiser trocar alguma peça." |
| `observações:` | "Tem mais algum detalhe?" | responda ao detalhe escrito, não a um menu padrão |

`verba:` é uma faixa, não um valor fechado: confirme o teto, não peça "o orçamento". `prazo:` traz a
data de recebimento e, quando o quiz perguntou, a do evento — se as duas aparecerem, confirme qual é a
da entrega. A quantidade exata de peças não vai na nota (o quiz trabalha com público e escala): é uma
das poucas perguntas que sobra.

**O que confirmar** (só o que a nota não diz e muda o preço):

- quantidade de peças — a nota traz público, escala e faixa de verba, não a quantidade fechada;
- endereço de entrega e quem decide a compra, quando o briefing não trouxe;
- se o prazo é de entrega ou do evento, quando a nota traz "evento em …";
- a amostra, quando a pessoa marcou "Quero avaliar uma amostra" na gaveta do pedido
  (`src/components/QuoteDrawer.tsx`) — a mensagem do WhatsApp diz "Quero avaliar uma amostra antes de
  fechar." e nada promete gratuidade;
- o link da seleção/revista, quando veio: abra antes de falar de itens.

## Tom

O mesmo do site (`docs/GUIA_DE_VOZ.md`):

- seco, específico, confiante: a frase diz o que acontece e qual é o próximo passo;
- "você", "seu time", "quem decide"; nunca "senhor"/"senhora", nunca gíria de rede, nunca "geração Z";
- sem emoji decorativo, sem exclamação dupla, sem elogio automático à escolha — reconhecimento só
  quando é específico ("a seleção de 12 itens ficou salva");
- nunca "você errou": diga o que não foi possível e o que resolve;
- nunca "orçamento oficial": antes do aprovo é **Pedir preço**, depois é **Fechar com a Promo**;
- o atendimento humano é **nosso time de especialistas** (termo aprovado);
- promessa só com o que foi confirmado: não inventar prazo, desconto, frete, estoque ou certificação;
- o WhatsApp do site já abre com o contexto de quem pediu: `buildSelectionWhatsAppMessage`
  (`src/lib/whatsappContact.ts`) leva nome da campanha, briefing, até 8 itens e o link da seleção,
  cortando em ~1500 caracteres com "…(mais N itens no link)". Se a conversa continuar pelo WhatsApp,
  use o mesmo formato e não repita o que já está lá.

## Cinco frases-modelo (H17)

As mesmas frases estão no guia de voz, seção "Resposta a um pedido com contexto (Z-223)".

| Situação | Frase-modelo |
| --- | --- |
| Contexto já respondido (público, verba, prazo) | "Usei o que você já respondeu: campanha para <público>, verba em <faixa> e entrega em <data>. Se mudou algum ponto, me avisa." |
| Seleção no link | "Abri a sua seleção com <N> itens. O link continua ativo se quiser trocar alguma peça." |
| Verba em faixa | "A verba que você marcou vai até <teto>. Se o limite for outro, me diz antes de eu pedir o preço." |
| Ideia ou resultado do quiz | "Sobre a ideia <ideia>: ela combina com <mecânica>. Quer que eu parta dela na proposta?" |
| Amostra pedida | "Você pediu para avaliar uma amostra antes de fechar. Vou confirmar as opções e te digo o que a Promo pode enviar." |

Nenhuma delas pergunta de novo o que a nota já diz nem promete prazo, preço ou brinde.

## Glossário das mecânicas de experiência (S14)

Uma linha para cada mecânica, para o vendedor entender o que o quiz ou a IA falou e explicar no mesmo
vocabulário do site:

| Mecânica | Em uma linha | Onde vive |
| --- | --- | --- |
| unboxing | a abertura da caixa do kit, planejada em etapas para a entrega contar uma história | `content/conhecimento/caixa-kit-abertura.json`; "Kit com abertura planejada" em `src/lib/campaignResult.ts` |
| QR | o código impresso na caixa do kit que abre `/presente/:token`: quem recebe aponta a câmera e vê o nome da campanha, a frase e as peças — o link vale um ano | `src/pages/PresentPage.tsx` (Z-290) · `src/components/kit/PresentQr.tsx` |
| votação | a escolha de uma opção por quem recebe; no site é o duelo de brindes (`/duelo`), que compara dois produtos critério a critério e dá um veredito como recomendação | `src/lib/duel.ts` (Z-127) · `src/pages/DuelPage.tsx` |
| missão | a tarefa curta que a pessoa cumpre para ganhar o brinde (ex.: "brinde conquistado ao concluir a primeira semana"); é mecânica sugerida pelo quiz, não uma tela do site | `src/lib/campaignResult.ts` (`MECHANICS`) |
| foto | a prévia do produto com a marca da pessoa: "Ver com a minha marca" gera a imagem no navegador e o estúdio da marca monta logo, fundo e paleta | `src/components/product/SeeWithMyBrand.tsx` (Z-245) · `/estudio` (Z-240) |

## Glossário de "veio de:" (W10)

A origem vem do que a pessoa respondeu no site. Serve para saber a que a pessoa já foi exposta e
não recomeçar a conversa do zero:

| Origem | O que a pessoa fez |
| --- | --- |
| `quiz` | respondeu o quiz de seis perguntas em `/quiz`: recebeu nome de campanha, clima, três mecânicas e seis produtos; público, verba, prazo e nome seguem para o pedido (Z-091) |
| `swipe` | escolheu cartão a cartão em `/escolher` e, depois de oito cartas, viu o estilo que apareceu (Z-115) |
| `ideia IA` | pediu "Me dá uma ideia" em `/ideia`: a IA devolveu até três caminhos com nome, ideia em uma frase, mecânica, técnica e SKUs (Z-270) |
| `feed` | navegou a home em forma de feed no celular (`/feed`): pergunta, prazo, produto, ideia, kit, fecho (Z-051..Z-066) |
| `revista` | abriu ou montou uma revista em `/revista/:token`: seleção salva com a marca; a conta mostra quantas vezes o cliente abriu |
| `aprovação` | abriu o link de aprovação em `/aprovar/:token`: quem recebe decide item a item, sem preço (Z-206) |
| `presente` | abriu `/presente/:token`, a página do QR colado na caixa do kit (Z-290) |
| `reels` / `tiktok` | chegou por um link publicado em Reels/TikTok com `?o=reels` ou `?o=tiktok` (Z-292) |

`presente` e `aprovação` já funcionam pelo `?o=` do link; o botão dedicado de origem em cada tela
continua pendente do lote próprio (registrado em `docs/decisoes/2026-12-18-briefing-campos-z224.md`).

## Em uma página

1. Leia `contact.notes` inteira antes de falar com a pessoa.
2. Responda pelo canal de `responder por:`; sem "pode ligar", não ligue.
3. Não pergunte o que a nota já diz: confirme com uma das frases-modelo.
4. Confirme só o que falta para o preço: quantidade, endereço, quem decide, amostra.
5. Use o vocabulário do guia de voz: **Pedir preço** antes do aprovo, **Fechar com a Promo** depois.
