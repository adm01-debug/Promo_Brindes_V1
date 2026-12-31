# Registro de aprovação visual

Regra de origem: [`docs/agentes/aprovacao-visual-design.md`](../agentes/aprovacao-visual-design.md) — nenhuma
mudança de design pode entrar no projeto sem proposta em imagens aprovada pelo dono.

Este documento existe porque os mockups estavam versionados desde a PR #103, mas **nada dizia quem aprovou,
quando, para qual PR e qual versão do arquivo**. Um PNG podia ser trocado sem deixar rastro, e um documento
de auditoria não conseguia provar que o que foi implementado é o que foi aprovado.

Fonte de verdade legível por máquina: [`registro.json`](registro.json). Ele guarda, por arquivo, o **SHA-256**,
a largura, a altura e o tamanho em bytes, além do vínculo com a aprovação correspondente. O validador
`scripts/validate-visual-approvals.mjs` (rodado por `npm run approvals:visual:check`, dentro de `npm run check`)
reprova a mudança quando:

- um PNG versionado nas pastas de mockup **não** está no registro;
- o hash ou as dimensões do arquivo em disco divergem do registro (a imagem aprovada foi trocada);
- uma imagem marcada como `proposta` não aponta para uma aprovação `aprovado`;
- qualquer imagem (inclusive `base`) com `approvalId` preenchido aponta para aprovação inexistente ou não `aprovado`;
- uma aprovação não tem `approvedBy`, `approvedAt`, número de PR, `mergeCommit` de 40 caractéres ou evidência;
- duas aprovações usam o mesmo `id`, ou o mesmo arquivo é registrado duas vezes;
- existe pasta `docs/mockups-*` fora de `roots` no registro (mockup novo entra versionado sem dono nem data);
- um PNG dentro de uma pasta de `roots` está em subpasta e fora do registro (a varredura desce todos os níveis);
- um asset tem `kind` diferente de `base` ou `proposta` (um typo em `kind` esconderia a exigência de aprovação).

Para trocar um mockup de propósito: substituir o PNG e atualizar o `sha256`, as dimensões e o `bytes` (o tamanho
do arquivo é conferido junto com o hash — só ele explica no erro que a imagem foi reexportada), e, se a decisão mudou,
criar uma nova entrada em `approvals` com **id novo** (id repetido é reprovado: os mockups antigos passariam a
apontar para a aprovação nova). Atualizar só o hash é aceitável para correção de export
sem mudança visual; mudança de design exige nova aprovação do dono.

## Aprovações registradas

| ID | PR | Merge | Aprovado em | Por | Tela | Propostas vinculadas |
| --- | --- | --- | --- | --- | --- | --- |
| `AV-2026-10-06-ficha-produto` | [#91](https://github.com/adm01-debug/Promo_Brindes_V1/pull/91) | `f7022c4` | 2026-10-06 | adm01-debug | Ficha de produto compacta com cards alinhados | nenhuma versionada (mockup ficou fora do repo) |
| `AV-2026-10-06-assinatura-gift-lovers` | [#92](https://github.com/adm01-debug/Promo_Brindes_V1/pull/92) | `77f0ff1` | 2026-10-06 | adm01-debug | Assinatura Gift Lovers by Promo na home e no rodapé | 5 PNGs em `docs/mockups-gift-lovers-20261005/` |
| `AV-2026-10-20-importacao-ativos` | [#103](https://github.com/adm01-debug/Promo_Brindes_V1/pull/103) | `4c60959` | 2026-10-20 | adm01-debug | Versionamento dos 16 PNGs já aprovados | todas as propostas (importadas byte a byte) |
| `AV-2026-10-27-briefing-confirmacao` | [#94](https://github.com/adm01-debug/Promo_Brindes_V1/pull/94) | `7100e1c` | 2026-10-27 | adm01-debug | Resumo editável e confirmação do briefing | 4 PNGs em `docs/mockups-carnegie-20261005/` |
| `AV-2026-12-09-telas-titular-supressao` | [#511](https://github.com/adm01-debug/Promo_Brindes_V1/pull/511) | `9c3658c` | 2026-12-09 | adm01-debug | Telas do titular (telefone, consentimento, cópia por WhatsApp) e consulta de supressão no back-office | 6 PNGs em `docs/mockups-titular-mg6-mg7-20261209` |
| `AV-2026-12-24-particulas-ver-com-minha-marca` | [#780](https://github.com/adm01-debug/Promo_Brindes_V1/pull/780) | `5a718e0` | 2026-12-24 | adm01-debug | Revelação em pontos do quadro "Com a sua marca" na janela Ver com minha marca | 6 PNGs em `docs/mockups-particulas-ver-com-minha-marca-20261224/` |
| `AV-2026-12-25-particulas-meus-mockups` | [#794](https://github.com/adm01-debug/Promo_Brindes_V1/pull/794) | `8c91d0c` | 2026-12-25 | adm01-debug | Revelação em pontos das miniaturas de "Meus mockups" (conta do cliente) | 6 PNGs em `docs/mockups-particulas-meus-mockups-20261225/` |
| `AV-2026-12-31-cinco-elementos-sem-estilo` | [#904](https://github.com/adm01-debug/Promo_Brindes_V1/pull/904) | `1ae48bc` | 2026-12-31 | adm01-debug | Cinco elementos sem estilo: botão secundário, "Abrir pedido", aviso de erro do orçamento, situação da etapa do kit e carregamento do produto | 2 PNGs em `docs/mockups-cinco-elementos-20261231/` |
| `AV-2026-12-31-preco-card-carta-revista` | [#909](https://github.com/adm01-debug/Promo_Brindes_V1/pull/909) | `89478ec` | 2026-12-31 | adm01-debug | Preço "a partir de" no card do feed e na carta "Escolha no olho", e soma estimada na última página da revista | 2 PNGs em `docs/mockups-preco-card-carta-revista-20261231/` |

Evidência de cada aprovação vem do corpo da PR mergeada, que cita a proposta visual aprovada e a faixa de
larguras verificada. O `mergeCommit` permite ir do registro ao código real: `git show <mergeCommit>`.

## Imagens de base (não são propostas)

Os arquivos `base-*.png` (7 no total) são capturas de estado atual, não propostas de design. Ficam no
registro com `kind: "base"` para que o hash também seja protegido, mas não exigem aprovação — servem de
comparação antes/depois.

## Aguardando aprovação do dono: telas das três flags (D7)

Decisão de origem: D7 (`docs/decisoes/2026-12-01-decisoes-delegadas.md`). As três flags abaixo já têm código
e migration em produção, mas a interface que elas mostram nunca foi aprovada visualmente e hoje está invisível.
Elas ligam uma por vez, então cada fase é capturada com **exatamente** as flags daquela fase ligadas:

| Fase | Flags ligadas | Liga quando |
| --- | --- | --- |
| 1 | `VITE_QUOTE_DECISION_GROUPS_ENABLED` | o dono aprovar as capturas 1, 2, 6 e 7 |
| 2 | + `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` | o dono aprovar as capturas 3, 4, 5 e 8 e o aviso de privacidade citar o link compartilhado (L19) |
| 3 | + `VITE_CUSTOMER_ADJUSTMENTS_ENABLED` | o dono aprovar a captura 9, houver operador comercial ativo (D3) e o e2e do pedido de ajuste (PF-25a) estiver verde |

Capturas em `docs/mockups-flags-d7-20261201/`, em desktop (1280 px) e celular (390 px), salvo a impressão.
São capturas reais do código, não propostas desenhadas; por isso entram com `kind: "base"` e `approvalId: null`.

| # | Arquivos (`-desktop-1280.png` / `-celular-390.png`) | Fase | O que mostra |
| --- | --- | --- | --- |
| 1 | `orcamento-como-considerar` | 1 | Seletor "Como considerar" (Referência principal / Alternativa para comparar) em cada item de `/orcamento` |
| 2 | `drawer-prioridade-fase1` | 1 | Drawer "Minha seleção" só com a flag 1: seletor "Prioridade" em cada item; o bloco de compartilhar continua o atual, sem validade nem "Revogar link" |
| 3 | `drawer-prioridade-validade` | 2 | O mesmo drawer com o texto "Válido por 30 dias e revogável neste dispositivo." |
| 4 | `drawer-link-compartilhado-revogar` | 2 | Depois de compartilhar em celular (iOS/Android) ou Safari/Chrome no Mac e no Windows, que têm a folha de compartilhamento nativa: botão "Compartilhado" e "Revogar link". **É o estado que a maioria vê** |
| 5 | `drawer-link-copiado-revogar` | 2 | Depois de compartilhar em navegador sem folha nativa (Firefox no desktop, Chrome no Linux): "Link copiado" e "Revogar link" |
| 6 | `area-cliente-itens-decisao` | 1 | Selo "Alternativa para comparar" nos itens enviados, no detalhe do orçamento da Área do Cliente |
| 7 | `orcamento-impressao-a4.png` (arquivo único) | 1 | As duas páginas A4 do PDF que sai de "Imprimir" no `/orcamento`: cada item ganha a linha em negrito "Referência principal" ou "Alternativa para comparar" (`.quote-item__print-decision`). Não há versão celular: o PDF é A4 em qualquer aparelho |
| 8 | `selecao-compartilhada-link-revogado` | 2 | O que vê quem abre um link revogado ou expirado: bloco "Não deu para abrir agora." com "Este link expirou ou foi revogado." e o botão "Tentar novamente" |
| 9 | `area-cliente-precisa-ajustar` | 3 | Bloco "Precisa ajustar algo?" no detalhe do orçamento da Área do Cliente |

Como foram geradas: três builds locais (`vite build`) com as mesmas variáveis do `webServer` do
`playwright.config.ts`, cada um só com as flags da sua fase; `vite preview` local e Chromium do Playwright.
O código das telas é o da `9e8f643`; `QuoteDrawer.tsx`, `QuotePage.tsx`, `SharedSelectionPage.tsx`,
`CustomerQuotePage.tsx`, `sharedSelection.ts` e `styles.css` estão idênticos na `main` `7b724e1`.
Os produtos são dois itens reais do catálogo canônico (`v_site_products_public`, SKUs 53791 e PV-00843).
O pedido e o cliente da Área do Cliente são fictícios (`cliente@example.invalid`, "Empresa de exemplo"),
servidos por interceptação de rede, sem tocar o banco. A criação e a leitura do link compartilhado também foram
interceptadas (a leitura devolve o mesmo 404 que `api/shared-selections.ts` devolve para link revogado), sem
gravar nada em produção. Na captura 4, a folha nativa foi simulada como concluída, porque o Chromium headless não
tem Web Share API. A impressão saiu de `page.pdf` com mídia `print`, sem "gráficos de fundo" (o padrão da caixa
de impressão do Chrome), convertida em PNG a 96 dpi. A rede da sessão recusou `imagedelivery.net`, então a foto
do produto aparece como o placeholder do próprio site (`/images/product-placeholder.svg`); o layout avaliado
não muda. Na captura 8 (página inteira, cortada no rodapé), o botão flutuante "Minha seleção" do celular aparece
no meio da imagem porque fica fixo na tela; no aparelho ele fica no rodapé da tela.

O que as capturas revelam e o dono decide junto com a aprovação:

- No celular (390 px), o seletor "Como considerar" do `/orcamento` corta o texto da opção ("Referência princip",
  "Alternativa para c").
- O mesmo seletor tem dois rótulos: "Como considerar" no orçamento e "Prioridade" no drawer.
- Só no caminho sem folha nativa (captura 5), "Link copiado" quebra em duas linhas ao lado do ícone no desktop.
- Link revogado ou expirado (captura 8): "Tentar novamente" só recarrega a página e nunca resolve, e
  no topo "Duplicar e ajustar" fica desabilitado e "Copiar link" segue ativo, copiando o link revogado. Corrigir isso é mudança de tela e precisa de proposta
  própria; com a captura aprovada como está, a fase 2 sobe com esse comportamento.
- Na impressão (captura 7), o atalho "Pular para o conteúdo" sai impresso no fim da página 1 e "Continuar
  escolhendo" encosta no selo do topo. Nada disso vem da flag 1 (o único elemento da flag no PDF é a linha de
  prioridade), mas aparece no mesmo PDF.
- As frases do drawer "Transformar em briefing" e "A curadoria analisa sua seleção..." vão mudar com o lote de
  textos (L21); não fazem parte desta aprovação.

Quando o dono aprovar uma fase: criar a entrada `AV-...` em `approvals` (com a PR da aprovação, `mergeCommit`,
`approvedBy`, `approvedAt` e evidência) e preencher `approvalId` das capturas daquela fase com esse id. O
validador confere `approvalId` de qualquer `kind`, inclusive `base`: id com erro de digitação ou sem entrada em
`approvals` reprova o `npm run approvals:visual:check`. A flag só liga com todas as capturas da sua fase
apontando para uma aprovação `aprovado`.

## Lacunas conhecidas

- O mockup da ficha de produto (PR #91) nunca foi versionado; só existe a evidência textual no corpo da PR.
  Se esse mockup aparecer, entra em `docs/mockups-ficha-produto-20261006/` e ganha `approvalId: "AV-2026-10-06-ficha-produto"`.
- Aprovações anteriores a 06/10/2026 não têm mockup nem PR rastreável no repositório e não foram inventadas aqui.
