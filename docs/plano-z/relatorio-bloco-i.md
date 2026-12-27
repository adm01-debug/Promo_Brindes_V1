# Relatório do bloco I: estúdio da marca (Z-265)

Estado de Z-236 a Z-264 em 26/12/2026, conferido na `main` `123ffe1`. A Z-265 depende da Z-264
(ligar o estúdio), que não aconteceu: este é o retrato antes de ligar.

## Resumo

- O estúdio (`/estudio`) está desligado em produção: `VITE_BRAND_STUDIO` não está no bundle e, em
  26/12, https://promo-brindes-v1.vercel.app/estudio mostrou "Página não encontrada".
- As seções de revistas, kits, mockups e calendário da Área do Cliente não dependem dessa variável
  (`src/pages/CustomerAccountPage.tsx:117-126`; só o cartão da marca depende).
- **Problema em produção em 26/12:** o botão "Ver com minha marca" aparece na ficha de qualquer
  produto (`src/pages/ProductPage.tsx:249`, sem flag), mas o único lugar para enviar o logo é o
  estúdio, que está desligado. Quem clica recebe o pedido de enviar o logo sem ter onde enviar.

Antes de ligar (Z-264):

1. `/estudio` não tem reescrita em `vercel.json`: aberta direto ou recarregada, responde 404
   (cai em `api/not-found`, `vercel.json:77`), mesmo com a variável ligada.
2. O logo do kit de marca expira 30 dias depois do envio. O anexo nasce com `expires_at` de 30 dias
   (`20260922150000_add_private_briefing_assets.sql:32`) e `save_my_brand_kit` não estende
   (`20261214033000_add_brand_kit_account_rpcs.sql:165`). O kit fica, o logo some.
3. A imagem do mockup vale 30 dias a partir da gravação
   (`20261216160000_add_customer_mockup_rpcs.sql:203`); depois a galeria mostra "Imagem expirou".

## Situação por etapa

| Etapa | Situação | Evidência e ressalva |
| --- | --- | --- |
| Z-236 | Parcial | Feito: limite do link mágico, texto do e-mail e ponto de extensão (`src/pages/CustomerLoginPage.tsx:33`, `:103`, `:166`). Falta o convite no primeiro "guardar": `SaveToAccountPrompt.tsx` não existe; o convite está só no feed (`src/components/feed/renderers/AccountFeedItem.tsx:25`) |
| Z-237 | Não feita | Nenhum `signInWithOAuth` em `src/`; o dono ainda precisa cadastrar Google e Microsoft |
| Z-238 | Parcial | Importação no login em `src/components/account/LocalStateImport.tsx`. Falta a tela "não encontrei sua seleção neste navegador" (I01) |
| Z-239 | Entregue | `20261212000000_add_brand_studio_tables.sql` na `main` |
| Z-240 a Z-242 | Entregues no código, desligadas | `src/lib/brandKit.ts:15`, `src/components/brand/LogoUpload.tsx:50` e `:155` (consentimento desmarcado), `src/lib/image/` |
| Z-243 | Entregue, com o defeito 2 | Limite de 5 em `20261214033000...sql:161` |
| Z-244 | Entregue | `src/lib/mockup/compose.ts:28` (1.200 px) |
| Z-245 | Entregue no código, sem caminho de envio do logo em produção (ver Resumo); escopo maior que o plano | O botão aparece em todo produto, com área de peito quando a ficha não declara (`src/pages/ProductPage.tsx:250-253`), não só nos 40 |
| Z-246 | Entregue | `src/components/feed/renderers/ProductFeedItem.tsx:98` |
| Z-247 | Parcial | Galeria com "Refazer" e apagar (`src/components/account/MockupGallery.tsx:221-236`). Não há "levar para revista/aprovação" nem `api/customer-mockups.ts` (usa RPC). Defeito 3 |
| Z-248, Z-249 | Entregues | `src/components/account/MyKits.tsx`, `MyMagazines.tsx` |
| Z-250 | Entregue | `src/lib/journeyIdentityStore.ts` |
| Z-251 | Parcial | CNPJ preenche empresa e setor (`src/pages/QuotePage.tsx:28`). O limite diário é em memória, por instância, e não no banco (`api/cnpj.ts:166` passa `null` como banco). As sugestões por setor não existem |
| Z-252 | Parcial | Calendário e `.ics` entregues; o lembrete por e-mail ou WhatsApp não existe (D7) |
| Z-253 | Entregue | Ver a auditoria `docs/audits/persuasao-lgpd-20261226/README.md` |
| Z-254 | Entregue, com lacunas | Aviso `2026-12-12` (`shared/privacyNotice.ts`); lacunas na auditoria acima |
| Z-255 | Entregue | `src/components/account/MyMagazines.tsx:301` |
| Z-256 | Entregue | `src/lib/analytics.ts:496` |
| Z-257, Z-258 | Specs no repositório | `e2e/brand-studio.mobile.spec.ts`, `e2e/account-a11y.spec.ts`; não foram rodados para este relatório |
| Z-259 | Teto declarado, não medido aqui | `scripts/check-performance-budget.mjs:413` (80 KiB). O limite de 150 ms em CPU 4x mais lenta segue não verificado |
| Z-260 | Não feita | Depende da D7 |
| Z-261 | Entregue | `npm run persuasion:check` aprovado em 448 arquivos |
| Z-262, Z-263 | Não feitas | Exigem os 5 analistas |
| Z-264 | Não feita | Variável ausente em produção; faltam os 7 dias de eventos |

Testes rodados para este relatório: `npx vitest run` nas pastas de conta, marca, mockup, importação
local e provedores de login: 16 arquivos, 113 testes passando.

## Decisões

| Decisão | Situação |
| --- | --- |
| ZD-06 (Google e Microsoft) | Aprovada em 02/12; falta o dono cadastrar os dois aplicativos e colar as chaves no Supabase do site. Z-237 parada nisso |
| ZD-07 (DDL do estúdio) | Autorizada em 02/12; a migration está na `main`. A autorização vale só para ela: correções de prazo (defeitos 2 e 3) pedem DDL novo, pela regra 8 |
| D7 (ligar funções) | As três variáveis da D7 estão `true` em produção. O lembrete semanal (Z-260) e o da Z-252 não foram escritos |
| D8 (aviso de privacidade) | Versão `2026-12-12` no ar. Em 26/12 a página de produção ainda mostrava como pendentes razão social, inscrição fiscal e nome do encarregado (variáveis `VITE_SITE_CONTROLLER_*` e `VITE_SITE_DPO_NAME`) |

## O que este relatório não afirma

Não há número de contas, kits, mockups ou revistas criados: o banco de produção não foi consultado.
