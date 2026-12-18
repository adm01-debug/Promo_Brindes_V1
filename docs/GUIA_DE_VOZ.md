# Guia de voz da Promo Brindes

Diretriz editorial de implementação, 22/09/2026. A aprovação das quatro frases e de “nosso time de especialistas” veio do responsável pelo produto; os exemplos adicionais abaixo ainda podem ser revisados pelo marketing.

Tabela adotada por delegação em 01/12/2026; aprovação original cobre só as frases e "nosso time de especialistas" (decisão D1, `docs/decisoes/2026-12-01-decisoes-delegadas.md`).

## Nomes por tarefa

| Conceito | Nome funcional | Uso |
| --- | --- | --- |
| Produtos para descobrir | Produtos | Menu, busca e retorno após seleção vazia |
| Produtos guardados no navegador | Minha seleção | Card, painel e orçamento |
| Referências guardadas na conta | Seleção salva | Conta, arquivar e retomar |
| Envio do briefing | Solicitar orçamento → **Pedir preço** (Z-010) | Ação final; nunca comprar, pagar ou finalizar compra. O rótulo visível troca quando Z-214 aplicar o glossário |
| Pedidos já enviados | Meus orçamentos | Conta e histórico |
| Composição de vários produtos | Montar kit | Navegação e composição |
| Atendimento humano | nosso time de especialistas | Adaptar artigo e concordância: “com o nosso time de especialistas” |

“Radar”, “tendências” e “moodboard” podem aparecer em títulos editoriais. Botões, erros e instruções devem dizer qual ação acontece. “Time” do comprador não significa atendimento da Promo e não deve ser substituído indiscriminadamente.

## Voz por situação

| Situação | Exemplo | Regra |
| --- | --- | --- |
| Descoberta | “Monte um kit que faça sentido.” | Criativa e breve; não pressupõe idade ou conhecimento de jargões. |
| Escolha | “Quantidade mínima: 100 unidades.” | Precisa; não inventar múltiplos, estoque ou preço. |
| Recuperação | “Sua seleção foi preservada. Tente novamente.” | Dizer o que permaneceu salvo e oferecer uma ação possível. |
| Conflito | “Esta seleção mudou em outro dispositivo. Atualize a lista.” | Não sobrescrever silenciosamente nem afirmar que a versão local foi salva. |
| Confirmação | “Solicitação registrada. Acompanhe em Meus orçamentos.” | Registro, envio ao provedor e entrega são estados diferentes. |
| Anexo | “Arquivos privados para este briefing.” | Explicar formatos, limite e titularidade; não prometer antivírus sem inspeção. |
| Compartilhamento | “Quem tiver este link pode ver os produtos e nomes dos kits.” | Explicar exatamente o que ficará visível antes de compartilhar. |

## Frases da marca

- “Entender para atender”: escuta e entendimento do briefing.
- “Excelência em cada detalhe”: processo e cuidado, sem prometer prazo ou certificação.
- “Conectando Marcas e Pessoas”: propósito e relacionamento.
- “Encantar pessoas, somos bons nisso!”: personalidade e convite à conversa.

Preservar as frases aprovadas. Evitar repetir todas em cada tela; o manifesto da home é a referência principal. “Gift Lovers by Promo” é a assinatura da marca (rodapé) e entra aqui como assinatura, não como frase de venda.

## Princípios de voz (Z-010)

- Seca, específica, confiante: a frase diz o que acontece e qual é a próxima ação possível.
- Sem gíria forçada e sem emoji decorativo; emoji não entra em rótulo de botão.
- Reconhecimento só quando é específico (“a seleção de 12 itens ficou salva”), nunca elogio automático à escolha.
- Nunca “você errou”: o estado é descrito pelo que o sistema não conseguiu fazer, seguido da ação que resolve.
- Pergunta em vez de ordem quando a decisão é da pessoa (“Quantos itens você precisa?”).
- Nunca pressupor idade, renda, cargo ou conhecimento de jargão.

## Glossário: termo interno → texto visível

| Interno | Texto visível | Onde |
| --- | --- | --- |
| `briefing` (código, rota, evento) | pedido | Tela, e-mail e confirmação |
| pedir orçamento oficial | **Pedir preço** antes do “aprovo”; **Fechar com a Promo** depois | CTA final e e-mails |
| mandar para mim | **Me manda no WhatsApp** | Compartilhar seleção |
| `nosso time de especialistas` | **mantido** — termo aprovado pelo dono | Atendimento humano |
| `quote`, `lead`, `sku`, `payload` | nunca visível | — |

O nome interno de rota, tabela e evento não muda: o glossário vale para texto que a pessoa lê. Exceção registrada em `docs/decisoes/`: o plano Z-010 propunha trocar “nosso time de especialistas” por “quem atende você”; o termo é aprovado pela marca desde os planos Carnegie, então permanece e o validador não o reprova.

## Proibido em texto visível (G05, G06)

Gíria de rede (“bora”, “topzera”, “sussa”), “geração Z”, “jovem”, “descolado”, “incrível”, “imperdível”, emoji em rótulo de botão e exclamação dupla. Humor só pela situação, nunca pelo vocabulário.

Gênero: “quem decide”, “seu time”, “a pessoa que aprova” e “você” sempre; nunca “x”, “@” ou “e” neutro; nunca “senhor”/“senhora”.

`npm run voz:check` (Z-010) reprova essas palavras e o emoji em botão em todo texto visível de `src/`, `api/` e `content/`. Vinte exemplos que passam e vinte que falham estão em [docs/voz/exemplos-passa-falha.md](voz/exemplos-passa-falha.md).

## Resposta a um pedido com contexto (Z-223)

Cinco frases-modelo para o vendedor que responde um pedido vindo do site, quando o pedido já traz o
contexto do briefing (`contact.notes` — o roteiro de cada campo está em
[docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md](atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md)).
O roteiro diz o que fazer com cada campo; as frases dizem o tom.

| Situação | Frase-modelo |
| --- | --- |
| Contexto já respondido (público, verba, prazo) | "Usei o que você já respondeu: campanha para <público>, verba em <faixa> e entrega em <data>. Se mudou algum ponto, me avisa." |
| Seleção no link | "Abri a sua seleção com <N> itens. O link continua ativo se quiser trocar alguma peça." |
| Verba em faixa | "A verba que você marcou vai até <teto>. Se o limite for outro, me diz antes de eu pedir o preço." |
| Ideia ou resultado do quiz | "Sobre a ideia <ideia>: ela combina com <mecânica>. Quer que eu parta dela na proposta?" |
| Amostra pedida | "Você pediu para avaliar uma amostra antes de fechar. Vou confirmar as opções e te digo o que a Promo pode enviar." |

Nenhuma pergunta de novo o que a nota já diz; nenhuma usa "orçamento oficial", gíria, emoji ou
"senhor"/"senhora". Antes do aprovo, "Pedir preço"; depois, "Fechar com a Promo".

## Revisão e limites

Alterações de copy passam pelo mesmo PR do comportamento correspondente. O revisor confere ação, estado, concordância, consistência com este vocabulário e ausência de promessas não verificadas. Marketing valida afirmações comerciais e exemplos antes de ampliar promessas de operação. Testes de compreensão com compradores seguem pendentes até haver participantes e registro das sessões.
