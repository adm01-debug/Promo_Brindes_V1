# Voz: 20 exemplos que passam, 20 que falham

Companheiro de [docs/GUIA_DE_VOZ.md](../GUIA_DE_VOZ.md), etapa Z-010. Cada par mostra
a frase que o validador e o revisor aceitam e a frase que os dois reprovam, com a regra
que dispara. `npm run voz:check` cobre o que dá para provar por texto; o que só o revisor
vê (tom, contexto, concordância) está marcado como **revisão**.

Legenda das regras: **G01** termo de contrato, **G02** "mandar para mim", **G05** gíria,
palavra de efeito ou emoji em botão, **G06** tratamento por gênero ou por "senhor".

## Passa

| # | Frase | Onde |
| --- | --- | --- |
| 1 | Pedir preço | Botão final antes do aprovo |
| 2 | Fechar com a Promo | Botão final depois do aprovo |
| 3 | Me manda no WhatsApp | Compartilhar seleção |
| 4 | Sua seleção ficou salva neste navegador. | Confirmação de gravação |
| 5 | Quantos itens você precisa? | Pergunta de quantidade |
| 6 | Quantidade mínima: 100 unidades. | Ficha do produto |
| 7 | Não conseguimos enviar agora. Tente de novo em alguns minutos. | Erro de envio |
| 8 | Esta seleção mudou em outro dispositivo. Atualize a lista. | Conflito entre abas |
| 9 | Quem decide a compra participa da conversa? | Campo do pedido |
| 10 | Seu time recebe a proposta por e-mail. | Confirmação |
| 11 | A pessoa que aprova pode responder direto neste link. | Compartilhamento |
| 12 | Arquivos privados deste pedido. | Anexo |
| 13 | Quem tiver o link ve os produtos e os nomes dos kits. | Avisó antes de compartilhar |
| 14 | Combinamos o prazo na conversa, com a data que você precisa. | Prazo |
| 15 | Uma confirmação por e-mail. O WhatsApp só entra se você autorizar. | Consentimento |
| 16 | Entender para atender | Frase da marca |
| 17 | Excelência em cada detalhe | Frase da marca |
| 18 | Conectando Marcas e Pessoas | Frase da marca |
| 19 | Encantar pessoas, somos bons nisso! | Frase da marca |
| 20 | Quem atende você confirma a arte antes da produção. | Atendimento |

## Falha

| # | Frase | Regra | Correção |
| --- | --- | --- | --- |
| 1 | Pedir orcamento oficial | G01 | Pedir preço |
| 2 | Solicitar orcamento oficial agora | G01 | Pedir preço |
| 3 | Pode mandar para mim | G02 | Me manda no WhatsApp |
| 4 | Manda para mim que eu vejo | G02 | Me manda no WhatsApp |
| 5 | Brindes para a geração Z | G05 | descrever o tipo de brinde, sem rótulo de público |
| 6 | Ideal para o público jovem | G05 | descrever a situação de uso |
| 7 | Um brinde descolado | G05 | descrever material e usó |
| 8 | Resultado incrível | G05 | descrever o que o resultado entrega |
| 9 | Oferta imperdível | G05 | prazo e condição reais, sem adjetivo de efeito |
| 10 | Bora fechar | G05 | Fechar com a Promo |
| 11 | Tudo topzera | G05 | descrever o estado |
| 12 | Fica sussa, a gente resolve | G05 | dizer quem resolve e quando |
| 13 | Você arrasou na escolha | G05 | reconhecimento específico, ligado ao pedido |
| 14 | Pronto!! Já enviamos. | G05 | uma exclamação no maximo |
| 15 | Pronto!! Já enviamos. | G05 | (mesma frase, regra distinta: exclamação dupla) |
| 16 | Senhor pode confirmar? | G06 | Você pode confirmar? |
| 17 | A senhora prefere qual cor? | G06 | Você prefere qual cor? |
| 18 | Prezado(a) cliente | G06 | Ola, tudo bem? (neutro sem barra) |
| 19 | [botão] Fechar pedido 🔥 | G05 emoji | Fechar com a Promo |
| 20 | [botão] Ver ofertas ✅ | G05 emoji | Ver o catálogo |

**Revisão (não automatizável):** "Escolha perfeita" passa pelo scanner (o limite 3 da
persuasao cobre "perfeita escolha") mas ainda e elogio automatico; "Você não entendeu o
prazo" passa por texto e falha por culpa; "Clique aqui" passa e falha por não dizer a ação.
Esses tres ficam no revisor de PR, com o mesmo pesó das regras acima.

## Como o validador le

`scripts/validate-voice.mjs` varre os mesmos arquivos de interface do verificador de
persuasao (`src/`, `api/`, `content/`, sem teste), retira comentários com
`stripJsComments`, e testa **apenas** texto entre aspas e texto solto entre tags JSX.
Duas exclusões declaradas em `NON_VISIBLE_FILES`: `src/lib/search.ts` (sinônimos que o
visitante digita, nunca renderizados) e `src/lib/searchRelevance.ts` (expectativas lidas
só pelo teste). Emoji e procurado dentro de `<button>`; o "✓" de status, em apresentação
de texto e com `aria-hidden`, não conta.
