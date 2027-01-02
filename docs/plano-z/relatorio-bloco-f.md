# Relatório do bloco F: página de produto com camadas (Z-170)

Estado de Z-136 a Z-170 em 02/01/2027, conferido na `main` `ff618f819`. É parcial: o relatório
cobre o que está no repositório e o que foi medido nas fichas; nada foi lido de produção nem do
banco do site.

## Resumo

- Os 40 produtos de `content/curados.json` têm ficha em `content/produtos/` (40 arquivos, nenhum
  faltando e nenhum fora da lista). Todas as 40 têm `areaLogo` e `seo`; 33 têm `tecnicas`; 36 têm
  `combinaCom`; 10 têm `vidaDoBrinde` (o lote 1, Z-144).
- **Nenhuma** das 40 fichas tem `videoUso`, `tamanhoNaMao` ou `texturas`. O vídeo e o lote de
  fotos de uso (lotes 1–3, Z-144, Z-163, Z-164) é o que falta para as camadas de mídia saírem do
  vazio: as telas existem e se escondem sem o campo (Z-140).
- `content/midia/` não existe: o pipeline (Z-143) não rodou com vídeo nem R2 reais (ZD-05 autoriza
  Cloudflare R2 pelo proxy existente).
- A lista dos 40 curados é uma **proposta de agente** (PR #624), não a lista do dono (ZD-11);
  `content/curados.json` registra a pendência.

## Situação por etapa

| Etapa | Situação | Evidência e ressalva |
| --- | --- | --- |
| Z-136 | Entregue | Esquema em `content/schema/produto.schema.json`, nada obrigatório além de `sku`, `fimDeVida` opcional |
| Z-137 | Entregue | `scripts/validate-product-content.mjs` valida esquema, alegações e mídia; alias em `content/aliases.json` |
| Z-138, Z-139 | Entregues | Leitura do conteúdo no cliente e no servidor; índice gerado no build (`tests/stage-content.node.mjs`) |
| Z-140 | Parcial | Camadas devolvem vazio sem dado (`src/components/product/`); falta o snapshot da página sem camadas e a "ordem do mockup" (Z-036, Gate T) |
| Z-141 | Entregue | `api/product-page.ts` só lê conteúdo depois de confirmar o produto na view pública (`tests/api/product-content-metadata.test.ts`) |
| Z-142 | Não feita | Roteiro de gravação por categoria: `docs/plano-z/03-blocos-E-F.md:177` |
| Z-143 | Parcial | `scripts/media/encode-and-upload.mjs` (9:16, `loudnorm`, legenda, `CONTATO.png`) e `tests/encode-and-upload.node.mjs`; não rodou com vídeo e R2 reais |
| Z-144 | Parcial | 10 fichas com `vidaDoBrinde`, `areaLogo` e `seo`; nenhuma com `videoUso`, `tamanhoNaMao` ou `texturas` (medido em 02/01: 0/40 em cada) |
| Z-145 a Z-147 | Entregues | Vídeo de uso, tamanho na mão e textura montados em `src/pages/ProductPage.tsx:310`, `:320` e `:322`; testes de componente e `e2e/product-layers.mobile.spec.ts` |
| Z-148 | Parcial | View `v_site_product_techniques` existe no BD Gold com `SELECT` para `anon` (consulta de 27/12, não reverificada aqui); falta a unificação com `personalization_techniques` (D16); PR no V4 não verificada |
| Z-149 | Entregue | `src/components/product/Techniques.tsx` + `src/lib/techniques.ts`, montada em `src/pages/ProductPage.tsx:328`; técnicas reais em 33 fichas |
| Z-150 | Não feita | Fotos de amostra por técnica: `docs/plano-z/03-blocos-E-F.md:220` |
| Z-151, Z-152 | Entregues | Guia de voz (`docs/voz/PROMPT_VIDA_DO_BRINDE.md`, PR #792) e camada `src/components/product/ProductLife.tsx` em `src/pages/ProductPage.tsx:284` |
| Z-153 | Parcial | View `v_site_price_bands` lida por `src/lib/pg4/pricing/priceBands.ts:103` (ZD-03 respondida em 02/12); falta conferir um SKU com o dono; `valid_until` é sempre nulo |
| Z-154 a Z-157 | Entregues | `PriceBands.tsx`, `budgetFit.ts`, `FeedPriceLine.tsx`, `ApprovalPriceSum.tsx`; visual aprovado pelo dono em 31/12 (PR #857/#909) |
| Z-158 | Não feita | View `v_site_lead_time` não existe no BD Gold (consulta de 27/12); o cálculo de dias úteis do site está em `src/lib/leadTime.ts` (Z-159) |
| Z-159 | Entregue | `src/lib/leadTime.ts` + `src/components/product/LeadTime.tsx` em `src/pages/ProductPage.tsx:330`; prazo honesto sem contagem regressiva |
| Z-160 | Entregue | `src/components/product/PairsWith.tsx` em `src/pages/ProductPage.tsx:326`; 36 fichas com `combinaCom` |
| Z-161 | Entregue | `src/components/product/RealLife.tsx` em `src/pages/ProductPage.tsx:331`; só mostra foto com autorização registrada (ZD-11: nenhum cliente nomeado) |
| Z-162 | Entregue | `areaLogo` nas 40 fichas; ferramenta `/admin/marcar-area` (`src/pages/admin/AreaMarkerPage.tsx`); `checkLogoArea` no validador |
| Z-163, Z-164 | Entregues | 15 + 15 fichas novas; todas as 40 de `content/curados.json` agora têm ficha (conferido: 0 faltando) |
| Z-165 | Entregue | `content.seo` em título, descrição e JSON-LD `Product` sem preço (`tests/api/product-content-metadata.test.ts`); `seo` presente nas 40 |
| Z-166 | Não feita | Som original nos vídeos: depende dos vídeos (Z-144/Z-163/Z-164); `docs/plano-z/03-blocos-E-F.md:292` |
| Z-167 | Entregue no plano | Só quando o fornecedor tiver 360°: sem arquivo, sem bloco; nada produzido internamente |
| Z-168 | Entregue | `e2e/product-layers.mobile.spec.ts`: SKU curado (03006) com técnicas e prazo, SKU sem ficha (99999) sem camada vazia; HTML do servidor com camadas |
| Z-169 | Entregue, não verificado em produção | `docs/metricas/linha-de-base-2026-12.md`, `scripts/metrics/convince.mjs` e `tests/metrics-convince.node.mjs` (PR #824); não rodou contra dado real |
| Z-170 | Este relatório | `docs/plano-z/relatorio-bloco-f.md` |

## Decisões

| Decisão | Situação |
| --- | --- |
| ZD-03 (faixa de preço) | Respondida em 02/12 (`docs/decisoes/2026-12-02-zd-respostas.md:9`): sim, faixa "a partir de" por 100/300/500 un. Aplicada em Z-154 a Z-157 |
| ZD-05 (mídia) | Respondida em 02/12 (`:11`): Cloudflare R2 pelo proxy existente. O pipeline de Z-143 lê `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` e `R2_BUCKET`, sem rodar com vídeo real |
| ZD-09 (views) | Respondida em 02/12 (`:15`): o agente cria views de leitura no BD Gold com migration espelho no V4. `v_site_product_techniques` e `v_site_price_bands` existem no BD Gold (27/12); `v_site_lead_time` não existe; as PRs espelho no V4 não foram verificadas aqui |
| ZD-11 (lista dos 40) | Pendente: a lista atual é proposta de agente (`content/curados.json`, `_origem`) |

## Testes rodados para este relatório

Em 02/01: leitura direta das 40 fichas de `content/produtos/` (contagem de `videoUso`, `tamanhoNaMao`,
`texturas`, `tecnicas`, `combinaCom`, `areaLogo`, `vidaDoBrinde`, `seo`) e leitura de
`src/pages/ProductPage.tsx`, `src/lib/approvalLeadTime.ts` e `api/og-card.ts`. Nenhum teste de
unidade nem `content:check` foi rodado nesta sessão para este relatório.

## O que este relatório não afirma

Não afirma que as camadas estão "no ar" em produção: o deploy está pausado na Vercel (issue #848) e
ninguém abriu o site em 02/01. Não afirma que as views existem hoje no BD Gold (consulta de 27/12).
Não afirma tempo real de produção (Z-144/Z-163/Z-164): não foi medido nesta sessão.
