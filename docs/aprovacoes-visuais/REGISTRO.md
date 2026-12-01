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

Evidência de cada aprovação vem do corpo da PR mergeada, que cita a proposta visual aprovada e a faixa de
larguras verificada. O `mergeCommit` permite ir do registro ao código real: `git show <mergeCommit>`.

## Imagens de base (não são propostas)

Os arquivos `base-*.png` (7 no total) são capturas de estado atual, não propostas de design. Ficam no
registro com `kind: "base"` para que o hash também seja protegido, mas não exigem aprovação — servem de
comparação antes/depois.

## Aguardando aprovação do dono: telas das três flags (D7)

Decisão de origem: D7 (`docs/decisoes/2026-12-01-decisoes-delegadas.md`). As três flags abaixo já têm código
e migration em produção, mas a interface que elas mostram nunca foi aprovada visualmente e hoje está invisível:

| Ordem | Flag | Liga quando |
| --- | --- | --- |
| 1 | `VITE_QUOTE_DECISION_GROUPS_ENABLED` | o dono aprovar as capturas 1, 2 e 5 |
| 2 | `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` | o dono aprovar as capturas 2 e 3 e o aviso de privacidade citar o link compartilhado (L19) |
| 3 | `VITE_CUSTOMER_ADJUSTMENTS_ENABLED` | o dono aprovar a captura 4, houver operador comercial ativo (D3) e o e2e do pedido de ajuste (PF-25a) estiver verde |

Capturas em `docs/mockups-flags-d7-20261201/`, cada uma em desktop (1280 px) e celular (390 px). São capturas
reais do código da `main` (`9e8f643`), não propostas desenhadas; por isso entram com `kind: "base"` e
`approvalId: null`. Quando o dono aprovar, criar uma entrada `AV-...` em `approvals` com a PR da aprovação.

| # | Arquivos (`-desktop-1280.png` / `-celular-390.png`) | Flag | O que mostra |
| --- | --- | --- | --- |
| 1 | `orcamento-como-considerar` | 1 | Seletor "Como considerar" (Referência principal / Alternativa para comparar) em cada item de `/orcamento` |
| 2 | `drawer-prioridade-validade` | 1 e 2 | Drawer "Minha seleção": seletor de decisão em cada item (no drawer o rótulo é "Prioridade") e o texto "Válido por 30 dias e revogável neste dispositivo." |
| 3 | `drawer-link-revogar` | 2 | Drawer depois de gerar o link: "Link copiado" e o botão "Revogar link" |
| 4 | `area-cliente-precisa-ajustar` | 3 | Bloco "Precisa ajustar algo?" no detalhe do orçamento da Área do Cliente |
| 5 | `area-cliente-itens-decisao` | 1 | Selo "Alternativa para comparar" nos itens enviados, no mesmo detalhe |

Como foram geradas: `npm run build` com as três flags `true` (o mesmo comando do `webServer` do
`playwright.config.ts`), `vite preview` local e Chromium do Playwright. Os produtos são dois itens reais do
catálogo canônico (`v_site_products_public`, SKUs 53791 e PV-00843). O pedido e o cliente da Área do Cliente
são fictícios (`cliente@example.invalid`, "Empresa de exemplo"), servidos por interceptação de rede, sem tocar
o banco. A rede da sessão recusou `imagedelivery.net`, então a foto do produto aparece como o placeholder do
próprio site (`/images/product-placeholder.svg`); o layout avaliado não muda. A criação do link compartilhado
também foi interceptada, sem gravar nada em produção.

O que as capturas revelam e o dono decide junto com a aprovação:

- No celular (390 px), o seletor "Como considerar" do `/orcamento` corta o texto da opção ("Referência princip",
  "Alternativa para c").
- O mesmo seletor tem dois rótulos: "Como considerar" no orçamento e "Prioridade" no drawer.
- No drawer em desktop, "Link copiado" quebra em duas linhas ao lado do ícone.
- As frases do drawer "Transformar em briefing" e "A curadoria analisa sua seleção..." vão mudar com o lote de
  textos (L21); não fazem parte desta aprovação.

## Lacunas conhecidas

- O mockup da ficha de produto (PR #91) nunca foi versionado; só existe a evidência textual no corpo da PR.
  Se esse mockup aparecer, entra em `docs/mockups-ficha-produto-20261006/` e ganha `approvalId: "AV-2026-10-06-ficha-produto"`.
- Aprovações anteriores a 06/10/2026 não têm mockup nem PR rastreável no repositório e não foram inventadas aqui.
