# Roteiro de gravação por categoria (Z-142)

Para quem vai gravar os produtos com o celular. Meta: **30 minutos por produto**
(o tempo real do lote 1 ajusta essa estimativa, Z-144). Depois de gravar, o
caminho até o site está em [`PIPELINE_MIDIA.md`](PIPELINE_MIDIA.md).

## Ajustes do celular (uma vez)

- Em pé, **9:16**, 1080×1920, 30 quadros por segundo. Vídeo deitado é recusado.
- **HDR desligado** (senão as cores saem lavadas).
- Fotos em **JPG** (iPhone: Ajustes > Câmera > Formatos > Mais compatível). HEIC
  não entra no site.
- **Som original ligado**. Grave em lugar sem música, TV ou conversa.
- Lente limpa, sem zoom digital, sem filtro e sem "modo retrato".

## Kit de bancada

Tripé, fundo neutro (cartolina ou parede lisa clara), luz natural de janela, o
produto limpo e sem etiqueta, um celular (o "de cena") e uma folha A4.

## Regras de todo vídeo

1. **A ação já está acontecendo no segundo 0.** Aperte gravar com a mão em
   movimento (abrindo, enchendo, vestindo). Sem logo, sem fade, sem produto
   parado.
2. **Termine como começou**, para o loop não pular: o último quadro quase igual
   ao primeiro (abriu, fechou).
3. **5 a 10 segundos**, uma ação só.
4. **Ação no meio da tela.** A página do produto hoje mostra só a faixa central
   do vídeo (formato 4:3): o que estiver no terço de cima ou de baixo é cortado.
5. Nada de marca de outra empresa, tela de celular com dado pessoal ou
   documento à vista.
6. Grave só o que o produto faz mesmo. Não encene resistência, vedação ou
   capacidade que a ficha técnica não declara.

## As gravações de cada produto

| Ordem | O que | Como | Tempo |
| --- | --- | --- | --- |
| 0 | Preparo | limpar, tirar etiqueta, conferir o SKU e a cor | 5 min |
| 1 | **Take 1 "catálogo"** | tripé, fundo neutro, só as mãos em cena | 7 min |
| 2 | **Take 2 "no mundo"** | na mão, luz natural, lugar de uso real | 8 min |
| 3 | **Foto "tamanho na mão"** | **horizontal (4:3)**: produto, uma mão, um celular e uma folha A4, todos inteiros e no mesmo plano, vistos de cima | 4 min |
| 4 | **2 closes de textura** | quadrados, bem perto, com luz de lado para mostrar o relevo | 3 min |
| 5 | Conferência | assistir, nomear e subir na pasta do lote | 3 min |

## Por categoria

A legenda é **uma linha de até 40 caracteres**, dizendo a ação. Sem preço, prazo,
promessa ("não vaza", "dura anos") nem "sustentável" sem fonte. Os exemplos são
ponto de partida: troque pelo que o seu produto faz.

| Categoria | Take 1 (tripé) | Take 2 (no mundo) | Closes | Exemplo de legenda |
| --- | --- | --- | --- | --- |
| Garrafa e copo | abrir a tampa, encher, fechar | beber e guardar na mochila ou no porta-copo | tampa/rosca; acabamento do corpo | Abre, enche e vai junto |
| Mochila e bolsa | abrir o zíper e colocar notebook e garrafa | pôr nas costas e sair andando | tecido; zíper ou costura | O dia inteiro cabe aqui |
| Caderno | soltar o elástico, abrir e folhear | anotar numa mesa de trabalho | capa; papel com a caneta escrevendo | Abriu, anotou |
| Tecnologia | ligar ou conectar o cabo | usar na mesa com o celular ou notebook | botões e portas; superfície | Conecta e já está em uso |
| Têxtil (camiseta, boné, moletom) | desdobrar e vestir | andar ou se mexer vestindo, à luz do dia | trama do tecido; gola, punho ou costura | Do pacote direto para o corpo |
| Kit | abrir a caixa e tirar o primeiro item | usar os itens juntos na mesa | material da caixa; um item de perto | Abra a caixa e veja o que vem |

No kit, todos os itens aparecem inteiros pelo menos uma vez.

## Take 3 "bastidores" (um por técnica, não por produto)

10 segundos, som original, **sem rosto obrigatório** (mãos e máquina bastam).

| Técnica | O que filmar | Legenda de exemplo |
| --- | --- | --- |
| Laser | o desenho aparecendo na peça | Gravação a laser, traço por traço |
| Bordado | a agulha formando o logo | O logo ganhando ponto por ponto |
| Serigrafia | o rodo passando e a tela levantando | Uma passada de rodo e saiu a marca |
| Montagem do kit | itens entrando na caixa até fechar | Kit montado à mão, item por item |

Logo de cliente só aparece com autorização escrita; sem ela, use o logo da Promo
ou uma peça de teste. O take 3 alimenta o item "bastidores" do feed e o cartão de
tendência; o script de envio ainda não publica esse tipo: guarde os arquivos na
pasta do lote.

## Nomes dos arquivos

Troque `00708P` pelo SKU certo **na hora de gravar**, não depois:

```text
00708P-take1.mov   00708P-take2.mov   00708P-mao.jpg
00708P-tex1.jpg    00708P-tex2.jpg    bastidores-laser.mov
```

O site mostra **um vídeo por produto**: escolha o melhor (em regra o take 2) e
passe só ele no script, com a legenda. O outro fica guardado. Confira a folha de
contato (`content/midia/CONTATO.png`): SKU trocado aparece ali.

## Termo de uso de imagem

Obrigatório para **toda pessoa reconhecível** (rosto, voz ou tatuagem marcante),
inclusive colaborador. **Assine antes de gravar.** Não grave menores de idade.
Sem termo, o vídeo não é publicado.

Guarde o PDF assinado na pasta do lote no drive da empresa, como
`termo-uso-imagem-<SKU>-<AAAAMMDD>.pdf`. **Não coloque o termo no repositório**
(tem dado pessoal); na PR, cite só o nome do arquivo.

Modelo (rascunho: **o jurídico precisa revisar antes do primeiro uso**):

> Eu, ____________________, CPF ______________, autorizo a Promo Brindes a usar,
> sem pagamento, minha imagem e minha voz gravadas em ___/___/____ em fotos e
> vídeos de divulgação dos seus produtos, no site e nas redes sociais da empresa.
> A autorização vale por ____ anos. Posso retirá-la a qualquer momento pelo
> e-mail ____________________, e o material sai do ar; o que já foi publicado por
> terceiros pode não ser recolhido.
>
> Local e data: ____________________  Assinatura: ____________________

## Quais produtos gravar

A ordem dos 40 está em `content/curados.json` (proposta do agente, ainda não
confirmada pelo dono — ZD-11). O lote 1 são 10 deles (Z-144).

## Antes de encerrar o produto

- [ ] take 1 e take 2 em 9:16, com som, 5 a 10 s, ação no segundo 0
- [ ] foto na mão horizontal, com celular e folha A4
- [ ] 2 closes de textura, cada um com uma frase do que mostra (vira o texto alternativo)
- [ ] legenda com até 40 caracteres
- [ ] termo assinado por quem aparece
- [ ] tempo gasto anotado
