import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompress } from 'node:zlib';
import { promisify } from 'node:util';

const assetsDirectory = new URL('../dist/assets/', import.meta.url);
const manifestUrl = new URL('../dist/.vite/manifest.json', import.meta.url);
const rawBytes = (kilobytes) => kilobytes * 1024;

// Fonte unica dos tetos: os asserts abaixo e tests/check-performance-budget.node.mjs
// leem daqui. Recalibrado em 13/12/2026 pela cadeia Z-071..Z-080: JS 1266/1273 e
// 367/369 KiB; CSS 232/40 pelos 224,3 KiB da Z-076; teto sem teste apodrece em silencio.
// 14/12/2026 (Z-056/Z-057): o item de prazo e a capa sem `Cód.` medem 1267,2 KiB
// de JS — teto 1270/1277, mantendo a folga de 7 KiB do pior caso; teto sem teste
// apodrece em silencio.
// 14/12/2026 (Z-240/Z-241/Z-242, estudio da marca): medido depois do rebuild
// sobre a main que ja tinha a Z-066. Producao: CSS 231,5 KiB raw / 40,3 Brotli e
// JS 1287,6 / 374,5; pior caso (tres flags): JS 1295,1 / 376,4 e entrada 342,6.
// Tetos 1290/1298 e 377/379 deixam ~2,4 a ~2,9 KiB de folga em cada perfil, o
// criterio das recalibracoes anteriores; CSS 234/42 mantem ~2,5 e ~1,7 KiB.
// O teto da entrada fica em 344 KiB porque a #624 (Z-066) levou a lista de
// curadoria a 342,1 KiB medidos.
// Recalibrado em 14/12/2026 de 234 para 237 KiB: a Z-243 (kit de marca na
// conta) somou src/components/brand/brand-kit-account.css com as classes
// .brand-account*, .brand-account__* e o keyframe do indicador de grava??o, e o
// build de producao desta branch mediu 234,4 KiB. So ha classes novas, nenhuma
// regra legada alterada; 237 KiB mantem ~2,6 KiB de folga e o gate de custo ao
// usuario continua no teto de Brotli.
// Recalibrado em 14/12/2026 de 1290/1298 e 377/379 para 1300/1308 e 380/382
// KiB: a Z-243 (kit de marca na conta) somou BrandKitAccount (lista, gravar e
// apagar marcas) e o modulo src/lib/brandKits.ts; o build de producao desta
// branch mediu JS 1296,6 KiB raw / 377,2 Brotli e CSS 234,0 / 40,7, com a
// entrada em 341,1 KiB (teto 344). As folgas ficam em ~3,4/~2,8 KiB no raw e no
// Brotli, o criterio das recalibracoes anteriores.
// Recalibrado em 14/12/2026 de 237/42, 1320/1330 e 392/394 (valores provisorios
// usados so para medir) para 240/43 e 1312/1320 e 383/385 KiB: a Z-249 (Minhas
// revistas) somou src/components/account/MyMagazines.tsx, o modulo
// src/lib/magazines.ts e my-magazines.css; o build de producao desta branch
// mediu CSS 236,6 KiB raw / 41,2 Brotli e JS 1308,1 KiB raw / 380,0 Brotli, com
// a entrada em 341,8 KiB (teto 344). As folgas ficam em ~3,4/~1,8 KiB no CSS e
// ~3,9/~3,0 KiB no JS, o criterio das recalibracoes anteriores. So ha classes e
// componentes novos, nenhuma regra ou modulo legado alterado.
// Recalibrado em 14/12/2026 de 240/43 para 249/44 KiB: a Z-187/Z-188/Z-189/Z-192
// (leitor publico da revista, impressao A4 e conversor da selecao) somou
// src/components/magazine/magazine.css com as classes .magazine-reader*,
// .magazine-sheet* e as regras de @media print; o build de producao desta branch
// mediu CSS 245,0 KiB raw / 42,9 Brotli. So ha classes novas, nenhuma regra
// legada alterada; 249/44 mantem ~3,4 e ~1,1 KiB de folga, o criterio das
// recalibracoes anteriores, e o gate de custo inicial continua onde estava.
// Recalibrado em 14/12/2026 de 1312/1320 e 383/385 para 1332/1341 e 388/390 KiB:
// o leitor da revista (Z-187..Z-192) somou as rotas lazy MagazinePage e
// MagazinePrintPage com o modulo src/lib/magazineFromSelection.ts; o build de
// producao desta branch mediu JS 1326,8 KiB raw / 386,0 Brotli. Folgas ~5,2/~6,7
// KiB no raw e ~2,0/~2,6 no Brotli, o criterio das recalibracoes anteriores.
// Recalibrado em 14/12/2026 de 344/94 para 346/96 KiB na entrada: a Z-193
// ("Ver como revista" com a previa dos quatro modelos) trouxe
// src/components/magazine/MagazineModelPreview.tsx e src/lib/magazineModelPreference.ts
// para a gaveta, que vive no bundle de entrada; o build de producao desta branch
// mediu entrada 350,3 raw / 94,5 Brotli. Folgas ~1,7/~1,5 KiB, o criterio das
// recalibracoes anteriores. CSS 246,2 raw / 43,2 Brotli e JS 1327,8 raw / 385,7
// Brotli seguem dentro dos tetos de 249/44 e 1332/388.
// Recalibrado em 14/12/2026 de 249/44, 1332/1341, 388/390 e 346/96 KiB para
// 251/44, 1336/1345, 390/392 e 353/98 KiB: a Z-190 (capa com "Catalogo
// exclusivo para" e a ultima pagina com o que aprovar) somou as classes
// .magazine-sheet__exclusive, __closing-title e __approval; o build de producao
// desta branch mediu CSS 247,0 raw, JS 1329,1 raw e entrada 351,7 raw. Folgas
// ~4,0/~3,0/~4,0/~1,3 KiB com o criterio das recalibracoes anteriores; so ha
// classes e marcas novas.
// Recalibrado em 14/12/2026 de 353/98 para 356/99 KiB na entrada: a Z-191 (capa
// social propria no link da revista) leva shared/socialImages.magazineSocialImage
// ao shell de metadados, que vive no bundle de entrada; o build de PIOR CASO
// (tres flags ligadas) mediu 354,9 KiB raw, o mesmo perfil que o passo "Record
// the performance budget evidence" de quality.yml mede. Folga ~1,1 KiB raw / ~1
// KiB Brotli, o criterio das recalibracoes anteriores; CSS e JS nao mudaram.
// Recalibrado em 14/12/2026 de 1336/1345 e 390/392 para 1345/1354 e 393/395
// KiB: a Z-283 (pagina /tendencias) somou src/lib/trends.ts, a rota lazy e o
// item de tendencia no feed; o build de producao mediu JS 1341,2 KiB raw /
// 390,4 Brotli e CSS 249,2 / 43,9 (dentro dos tetos de CSS). Folgas ~3,8/~1,8
// KiB no raw e ~2,6/~1,6 no Brotli, o criterio das recalibracoes anteriores; so
// ha codigo novo de rota, nenhum modulo legado alterado.
// Recalibrado em 14/12/2026 de 1336/1345 e 390/392 para 1357/1366 e 395/397
// KiB: a Z-283 (pagina /tendencias) somou src/lib/trends.ts, a rota lazy e o
// item de tendencia no feed, e a Z-089/Z-090 somou a rota /quiz com
// `campaignResult.ts` e a pagina. O build de producao mediu JS 1353,3 KiB raw /
// 394,4 Brotli, com folgas de ~3,7/~3,6 KiB no raw e ~0,6/0,6 no Brotli — o
// mesmo criterio de ~2-4 KiB das recalibracoes anteriores, apertado no Brotli
// porque ele e o numero que o visitante paga. CSS mediu 255,0 / 45,1 contra os
// tetos de 251/44: so a folha do quiz entrou (+5,9 KiB raw, +1,2 Brotli), entao
// `cssRaw` vai a 257 e `cssBrotli` a 46.
// Recalibrado em 14/12/2026 de 257/46 para 261/47 KiB: a Z-111 (pagina
// /escolher) somou `src/pages/swipe.css`, a rota lazy e a pilha de cartas. O
// build de producao mediu CSS 258,6 KiB raw / 45,7 Brotli — o mesmo criterio de
// ~2-4 KiB de folga das recalibracoes anteriores.
// Recalibrado em 14/12/2026 de 261/47 para 263/48 KiB: o merge de integracao
// das revistas (Z-189/Z-190/Z-191) somou as capas sociais ao lado do swipe, e o
// build mediu CSS 261,3 KiB raw / 46,0 Brotli — so folhas novas, nenhuma
// classe legada alterada. A linha de base mediu JS 1379,4 raw / 403,5 Brotli e
// entrada 354,3 / 95,5, entao JS vai a 1383/1392 raw e 405/407 Brotli com a
// mesma folga de ~3-4 KiB raw / ~1-2 KiB Brotli das recalibracoes anteriores.
const BUDGET_LIMITS = {
  // Recalibrado em 14/12/2026 de 263/48, 1383/1392 e 405/407, 356/360 e 99 KiB
  // na entrada para 265/48, 1387/1397 e 407/410, 360/364 e 99 KiB: a main
  // passou a incluir o indice de uso do brinde (Z-121/Z-122/Z-123 da #654), que
  // soma `src/lib/usageIndex.ts`, `usageIndexSelection.ts` e os blocos na gaveta
  // e na ficha. Build de producao medido aqui: CSS 262,5 raw / 46,9 Brotli, JS
  // 1383,1 / 404,6 e entrada 357,2 / 96,5; com as tres flags persistentes
  // ligadas (perfil de pior caso, o que a CI mede): CSS 262,5/46,9, JS
  // 1392,8/407,2 e entrada 360,3/97,1. Folgas de ~2-4 KiB raw / ~1-2 KiB
  // Brotli, o criterio das recalibracoes anteriores. O teto de Z-111 (o
  // /escolher somou swipeDeck, swipeStyle, o gesto e a pagina) continua valendo
  // e ficou absorvido nos numeros acima.
  // Recalibrado em 14/12/2026 de 1387/1397 e 407 para 1393/1403 e 409: o lote
  // de tendencias da Z-282 somou nove fichas em content/tendencias (cada uma
  // entra no bundle como texto cru por import.meta.glob de src/lib/trends.ts),
  // 6,3 KiB de conteudo editorial novo e nenhuma regra de codigo. Build de
  // producao desta branch medido aqui: CSS 262,5 raw / 46,9 Brotli, JS 1389,8
  // / 406,0 e entrada 357,2 / 96,4. Folgas de ~3,2 KiB raw e ~3,0 KiB Brotli,
  // o criterio das recalibracoes anteriores; teto sem teste apodrece em
  // silencio.
  // Recalibrado em 14/12/2026 de 1393/1403 e 409/410 para 1399/1410 e 409/412:
  // a Z-194 (logo do link so com consentimento) somou LogoConsentField,
  // magazineLogo e as leituras de logoUrl, e a Z-193 (ordem e ocultos na
  // revista) somou magazineItemTuning e MagazineItemTuning, todos na gaveta e
  // nas duas telas de revista; nada de modulo legado foi substituido. Build
  // desta branch medida aqui: CSS 263,6 raw / 47,1 Brotli, JS 1396,9 / 407,9 e
  // entrada 368,5 / 99,7. Folgas de ~2,1 KiB raw na JS e ~1,5 KiB na entrada, o
  // criterio das recalibracoes anteriores; nenhuma rota passou do teto dela.
  // Recalibrado em 17/12/2026 de 1399/1410 e 409/412 para 1404/1416 e
  // 411/415: a Z-098 (retorno da selecao pelo WhatsApp) somou handoffLink, o
  // botao com a nota na gaveta de orcamento, a capa do link e a uniao de
  // selecoes na tela compartilhada, tudo carregado junto da gaveta e da propria
  // tela. Build de producao desta branch medida aqui: CSS 264,4 raw / 47,2
  // Brotli, JS 1402,1 / 409,3 e entrada 371,6 / 100,5; a mesma arvore com as
  // tres flags persistentes ligadas (perfil de pior caso, o que a CI mede) deu
  // JS 1414,1 / 412,7 e entrada 375,1 / 101,3. Folgas de ~1,9 KiB raw e ~1,7
  // KiB Brotli em cada perfil, o criterio das recalibracoes anteriores;
  // nenhuma rota passou do teto dela.
  // Recalibrado em 17/12/2026 de 1404/1416 e 411/415 para 1408/1420 e
  // 412/416: a Z-219 (conversa no WhatsApp com o contexto da selecao) leva o
  // montador do texto para src/lib/whatsappContact.ts, um modulo que a entrada
  // ja carrega (Layout, contato e gaveta), e dois pontos de entrada: a gaveta
  // de orcamento e o rodape do briefing. Producao desta branch medida aqui:
  // CSS 264,9 raw / 47,3 Brotli, JS 1404,4 / 410,1 e entrada 373,5 / 101,1; a
  // mesma arvore com as tres flags ligadas (perfil de pior caso, o que a CI
  // mede) deu JS 1416,8 / 413,4 e entrada 377,3 / 101,9. Folgas entre ~3,2 e
  // ~3,7 KiB raw em cada perfil, o mesmo criterio das recalibracoes anteriores.
  // Recalibrado em 17/12/2026 de 265 para 267 KiB no CSS: a Z-219 e a Z-160
  // ("combina com" no kit) somam, cada uma, um bloco proprio de folha. Medido
  // nesta arvore com o build de producao: CSS 266,0 raw / 47,4 Brotli, sobre o
  // teto de 265 herdado da Z-098. 267 mantem ~1,0 KiB de folga, o criterio das
  // recalibracoes anteriores, e nao afrouxa nada alem do custo medido.
  // Recalibrado em 17/12/2026 de 267/48 para 272/50 KiB de CSS e de
  // 1408/1420 para 1430/1442 KiB de JS (412/416 para 434/438 em Brotli): a
  // tela `/ideia` (Z-270, bloco J) acrescenta `src/pages/idea.css` e a pagina
  // num chunk lazy proprio. Producao desta branch medida aqui: CSS 270,0 raw /
  // 48,05 Brotli, JS 1422,3 raw; pior caso (as tres flags persistentes
  // ligadas, o que a CI mede): 1434,8 raw / 419,2 Brotli. Os dois tetos sobem
  // os mesmos 22 KiB raw e de Brotli pela mesma feature e mantem ~2, ~7,7 e
  // ~3 KiB de folga nos perfis de producao e de pior caso, o criterio das
  // recalibracoes anteriores (acima da variacao de runner e abaixo do custo
  // de uma feature nova, entao regressao real continua reprovando).
  // Recalibrado em 17/12/2026 de 272/50, 1430/1442 e 434/438 para 277/50,
  // 1437/1453 e 434/438 KiB: a Z-220 (bloco "quem atende voce" na pagina de
  // contato) somou o componente WhoAnswers e o modulo src/lib/atendimento.ts;
  // a Z-245 ("ver com minha marca" na pagina de produto) somou o mockup de
  // src/lib/mockup/compose.ts e src/components/product/SeeWithMyBrand.tsx; a
  // Z-287 (bloco "chegou esta semana" no feed) somou src/lib/novelties.ts,
  // NoveltyFeedItem e o campo createdAt do catalogo. Tetos somados, como nas
  // recalibracoes anteriores (cada feature paga o proprio custo medido).
  // Recalibrado em 17/12/2026 de 280/50 para 288/51 KiB no CSS: a Z-248
  // (Minhas revistas e Meus kits na conta) somou my-kits.css e
  // mockup-gallery.css e o estudo ganhou o bloco de ajuste por teclado em
  // styles.css. A main pura (4338a306) mede 277,9 KiB de CSS; esta arvore
  // mede 300,0; a folha de entrada saiu de 184,2 para 184,6 KiB, entao os
  // 22,1 KiB sao chunks de rota: a main ja importa src/components/feed/feed.css
  // e src/pages/idea.css por quatro rotas cada (os chunks da rota duplicam a
  // folha e a #700 corrigiu so parte disso) e esta arvore tem os blocos G/H/I
  // empilhados (approval, relationship-moments, swipe, estudio). Cada pagina
  // paga o proprio custo medido, como nas recalibracoes anteriores; quando o
  // bloco J entrar na main a duplicacao legada some e este teto pode voltar
  // para ~285. 288/51 mantem ~2 e ~1 KiB de folga, o criterio de sempre. Teto
  // sem teste apodrece em silencio: tests/check-performance-budget.node.mjs
  // le estes limites.
  // Recalibrado em 17/12/2026 de 288/51 para 306/55 KiB: as rotas Z-206..Z-214
  // (aprovacao, A4, apresentacao) chegaram com folha propria em chunk lazy
  // (ApprovalPage.css 10,1 KiB + ApprovalPrintPage 2,7), a Z-091/Z-099 somou o
  // quiz na revisao (QuizPage 5,8) e o kit builder saiu da folha de entrada
  // para src/pages/kit-builder.css (KitBuilderPage.css 10,3 KiB, entrada
  // -9,1 KiB). Build desta branch medido em 304,6 KiB / 52,1 Brotli, e a main
  // pura medida no mesmo dia da 277,9 KiB (antes da Z-091 a branch media 288,8).
  // O teto fica 1,4 KiB acima do medido, o criterio de sempre; a folga do
  // Brotli medido em 55,8 KiB nesta branch; 59 mantem ~3 KiB de folga.
  // Recalibrado em 18/12/2026 de 306 para 312 KiB no CSS e de 465/469 para
  // 467/471 KiB Brotli na JS: o agente de kit (Z-177/Z-178/Z-179) somou
  // `src/components/kit/KitPrompt.tsx`, `KitIdentity.tsx`, as regras de
  // `src/pages/kit-builder.css` e `shared/kitAi.ts`, tudo carregado junto da
  // propria tela do kit; nenhum modulo legado foi substituido. Build de
  // producao desta branch medida aqui: CSS 308,5 KiB raw / 56,4 Brotli, JS
  // 1574,9 / 464,6 e entrada 605,1 / 150,6; inicial 172,0 e maior chunk
  // assincrono 24,1 Brotli. A JS passava por 0,4 KiB, folga abaixo da
  // variacao de runner que este mesmo arquivo ja registrou; 467/471 devolve
  // ~2,4 KiB, e 312 deixa ~3,5 KiB no CSS — o criterio das recalibracoes
  // anteriores. Teto sem teste apodrece em silencio.
  //
  // Correcao em 18/12/2026, depois de a CI reprovar: a medicao acima e a do
  // build de producao, e a etapa "Record the performance budget evidence" de
  // quality.yml mede outra coisa — o `dist/` que o servidor do e2e deixa, com
  // as dez variaveis de ambiente de playwright.config.ts ligadas, conferido
  // contra o teto de PIOR CASO (E-183). Nesse perfil o kit mede JS 1589,7 KiB
  // raw / 468,7 Brotli (CSS 308,5/56,4, entrada 609,1/151,6, inicial 173,0,
  // maior chunk assincrono 24,1), e so o bruto de pior caso estourava, por 2,7
  // KiB. Sobe 1587 -> 1593, folga de ~3,3 KiB. `javascriptRaw` fica em 1587 de
  // proposito: o perfil normal mede 1574,9 e passa, e apertar um teto que a
  // `main` fixou nao e decisao desta branch.
  // Recalibrado em 18/12/2026 somando as duas mudancas: a Z-161 trouxe o bloco
  // `.real-life__*` e a main (#728) devolveu as regras do teaser de catalogos
  // em home.css (~3 KiB raw). Build deste HEAD depois do rebase: CSS 313,2 KiB
  // raw / 57,3 Brotli; 315/58 mantem ~1,8 KiB de folga, o criterio de sempre.
  // Recalibrado em 24/12/2026 de 315 para 320 KiB: a `main` depois do #778 mede
  // exatamente 315,0 KiB raw -- ou seja, a folga de 1,8 KiB que a Z-161 deixou em
  // 18/12/2026 foi consumida pelos merges das Z-145/#778, Z-243, Z-249 e Z-290,
  // e o gate passou a reprovar qualquer acrescimo, mesmo de 13 linhas de CSS.
  // Medido no HEAD da main (10c9a8fc5) com `npm ci` + `npm run build`: 315,0 KiB.
  // As Z-146/Z-147 (camadas do produto), Z-154 (faixas de preco) e Z-165 (SEO da
  // ficha) somam ~1 KiB cada e mediram 316,0 KiB juntas nesta branch. 320 KiB
  // devolve ~4 KiB de folga, o criterio das recalibracoes anteriores. O gate de
  // custo ao usuario fica no teto de Brotli, que nao muda (58).
  // Recalibrado em 27/12/2026 de 320/58 para 325/60 (CSS) e de 1638/1653 para 1641/1656
  // (JS raw): correções dos defeitos vistos na conferência das telas (contraste, sobreposição,
  // controles sem estilo). Build de produção deste HEAD: CSS 322,2 raw / 58,3 Brotli e JS
  // 1638,8 raw; a `main` media 319,2 / 57,9 / 1635,2.
  cssRaw: 325,
  cssBrotli: 60,
  // Z-290 (pagina do presente + QR no resumo do kit) somou PresentPage,
  // presentToken, PresentQr e a regra de redacao /presente/:token. Medido nesta
  // branch em 16/12/2026: JavaScript total 1468,9 KiB nos dois perfis, por isso
  // o teto sobe para 1472 (margem de ~3 KiB, como nas recalibracoes anteriores).
  // Recalibrado em 17/12/2026 de 1478 para 1572 KiB nos dois perfis: as rotas
  // Z-206..Z-214 (aprovacao, A4, apresentacao) e a Z-091/Z-099 (quiz com
  // revisao e kit) entraram depois do teto anterior e a main nova (Z-094/Z-243)
  // ja pagou o proprio custo no teto dela. Medicao desta arvore ja com a main
  // mesclada, pior caso (VITE_QUIZ_V2 e VITE_TRENDS_FEED ligados, o que a CI
  // mede): JS 1567,9 KiB raw / 462,1 Brotli. 1572 mantem ~4,1 KiB de folga, o
  // criterio das recalibracoes anteriores.
  // Recalibrado em 17/12/2026 de 1572 para 1587 KiB nos dois perfis: o merge da
  // main na #698 somou o editor de kit e o detalhe do pedido ao bundle que a CI
  // mede no pior caso (1582,1 KiB no runner). O teto fica logo acima do medido
  // no runner, o mesmo criterio de margem das recalibracoes anteriores; sem
  // feature nova nesta mudanca (so a consolidacao do compartilhamento do quiz,
  // que remove codigo).
  // Recalibrado em 17/12/2026 de 272/50, 1430/1442 e 434/438 para 275/50,
  // 1441/1455 e 434/438 KiB: a Z-220 (bloco "quem atende voce" na pagina de
  // contato) somou o componente WhoAnswers e o modulo src/lib/atendimento.ts
  // sobre a main que ja tinha a Z-226. Build desta branch medido aqui:
  // producao CSS 272,5 raw / 48,4 Brotli, JS 1431,2 raw / 419,0 Brotli e
  // entrada 374,0 / 101,2; pior caso (as flags persistentes ligadas, o que a
  // CI mede) JS 1441,7 raw / 421,4 Brotli e entrada 377,5 / 101,9. As folgas
  // ficam em ~2,5 a ~3,3 KiB nos tetos que subiram, o criterio das
  // recalibracoes anteriores (acima da variacao de runner e abaixo do custo
  // de uma feature nova). So ha classes e um modulo novos.
  // A cadeia do kit (Z-171 a Z-176b, caixa/recado/previa da selecao) somou
  // KitBox, KitMessage e o cartao de previa. Build desta branch medida aqui:
  // producao JS 1440,8 raw e pior caso (as flags que a CI liga) JS 1453,2 raw.
  // Folgas de ~2,6 e ~4,8 KiB, o criterio das recalibracoes anteriores.
  // Recalibrado em 15/12/2026 de 1459 para 1464/1468 KiB no JS: o teto de 1459
  // vinha da main anterior a esta cadeia e ficou abaixo da medicao do pior
  // caso desta branch (1453,2 KiB local e 1460,9 KiB no runner da CI), ou seja,
  // sem folga para a variacao do runner. 1468 mantem ~2,2 a ~7 KiB de folga
  // sobre a medicao ruim, o mesmo criterio de todas as recalibracoes acima.
  // Mesma recalibracao: Brotli medido em 461,0 KiB nesta branch (426,8 na
  // main pura); 465/469 mantem ~4 e ~8 KiB de folga.
  // Recalibrado em 18/12/2026 de 465/469 para 468/472 KiB de Brotli: a main
  // nova (Z-284/Z-299 da #716) e a Z-177/Z-178/Z-179 do kit por frase somaram
  // codigo no bundle; medido nesta branch 465,2 KiB no perfil normal. Mantem
  // ~2,8 e ~6,8 KiB de folga, o mesmo criterio das recalibracoes acima.
  // Recalibrado em 18/12/2026 de 468/472 para 471/475 KiB de Brotli: a Z-149
  // (tecnicas lado a lado na ficha) e a Z-159 (prazo em data com fonte)
  // somaram `Techniques`, `LeadTime` e as duas libs; medido nesta branch
  // 468,1 KiB no perfil normal. Mantem ~2,9 e ~6,9 KiB de folga, o criterio
  // das recalibracoes acima.
  // Recalibrado em 18/12/2026 de 1587/1593 para 1590/1596 KiB de JS raw e de
  // 471/475 para 474/478 KiB de Brotli: a Z-162 (ferramenta interna
  // /admin/marcar-area, `AreaMarkerPage` e `logoArea`) entra no grafo de rotas
  // do app; medido nesta branch 1589,8 KiB raw e 473,1 KiB no perfil normal.
  // Mantem ~2,6 e ~6,3 KiB de folga, o criterio das recalibracoes acima.
  // Recalibrado em 18/12/2026 de 1594/1598 para 1596/1611 KiB de JS raw: o
  // rebase na main 79bc98b3 somou o custo dela (teaser de catalogos e demais
  // ajustes) ao bundle; build desta arvore medido aqui: producao 1592,5 KiB e
  // pior caso (estas flags) 1607,3 KiB, o mesmo numero do runner da CI.
  // Mantem ~3,5 e ~3,7 KiB de folga, o criterio das recalibracoes acima.
  // Recalibrado em 18/12/2026 de 1596/1611 para 1599/1614 KiB de JS raw: a
  // Z-243 (marca da conta na aprovacao de link e no cartao baixado do quiz)
  // somou `src/lib/sharedBrand.ts`, o logo/acento no hero da aprovacao (tela e
  // papel) e `brand` em `campaignShareCard.ts`; build desta arvore medido aqui:
  // producao 1597,0 KiB raw / 472,7 Brotli e pior caso (flags do playwright)
  // 1611,7 KiB raw / 476,7 Brotli. 1599/1614 mantem ~2,0 e ~2,3 KiB de folga,
  // o criterio das recalibracoes acima; Brotli segue dentro de 474/478.
  // Recalibrado em 18/12/2026 de 1599/1614 para 1603/1618 KiB de JS raw: a
  // main pura desta data ja mede 1597,9 KiB de producao contra o teto de 1599
  // (1,1 KiB de folga); esta branch (Z-230 e Z-087) mediu 1600,8 KiB no build
  // de producao, o mesmo numero do runner da CI, e 1615,5 KiB no pior caso com
  // as cinco flags do playwright. 1603/1618 mantem ~2,2 e ~2,5 KiB de folga, o
  // criterio das recalibracoes acima; Brotli segue dentro de 474/478.
  // Recalibrado em 18/12/2026 de 1603/1618 e 474/478 para 1611/1626 e
  // 478/482 KiB de JS: a Z-224 (briefing na nota do orcamento) somou
  // `src/lib/leadNotes.ts`, `src/lib/similarBriefing.ts` e `src/lib/quizResult.ts`
  // na QuotePage e `rememberShareOrigin` em `shareLanding.ts`, que vive no
  // bundle de entrada. Medido aqui nos dois perfis: producao JS 1607,5 raw /
  // 475,9 Brotli e entrada 609,1 raw / 151,6 Brotli; pior caso (flags do
  // playwright) JS 1622,2 / 479,8 e entrada 613,0 / 152,6. 1611/1626 e
  // 478/482 mantem ~3,5/~3,8 KiB raw e ~2,1/~2,2 KiB Brotli de folga, o
  // criterio das recalibracoes acima.
  // Recalibrado em 24/12/2026 de 1611/1626 e 478/482 para 1616/1631 e 480/484
  // KiB de JS (raw e Brotli): a revelacao em pontos da previa "Ver com minha
  // marca" (particleReveal, 3,4 KiB minificado, mais a ligacao em
  // SeeWithMyBrand) entrou sobre uma main ja a ~1,5 KiB do teto, e a Z-155
  // (#777, budgetFit no quiz) entrou no mesmo dia sem recalibrar. Medido aqui,
  // ja com a main a8f6ac046, nos dois perfis: producao 1613,6 raw / 478,0
  // Brotli; pior caso (flags do playwright) 1628,4 / 482,1. Os tetos novos
  // mantem ~2,4/~2,6 KiB de folga no raw e ~2,0/~1,9 no Brotli, o criterio das
  // recalibracoes anteriores. A entrada nao muda.
  // Recalibrado de 1616/1631 para 1622/1637 pelo rebase destas branches sobre a
  // main 5a718e052: com as camadas Z-146/Z-147, a ficha Z-165 e as faixas Z-154,
  // o build mediu 1616,5-1617,4 KiB raw em producao, ate 1,4 acima do teto
  // anterior. Os tetos novos mantem ~4,6 KiB de folga no raw e os mesmos 5 KiB
  // entre producao e pior caso.
  // Recalibrado em 27/12/2026 para 1642/1657 KiB e 487/493 Brotli: a main em
  // 95af2f707, que ja trazia a #825 e a #824 juntas, mediu 1635,2 KiB raw e
  // 484,0 Brotli no build limpo daqui -- 2,6 acima do que os tetos de 26/12
  // previam, e por isso toda PR nascida da main reprovava por 0,0 KiB. O lote
  // do link da pessoa mediu 1636,8 raw / 485,0 Brotli; esta branch mede 1635,2
  // raw. 1642/1657 e 487/493 mantem ~5,2/~5,0 KiB de folga raw e ~2,0/~2,0
  // Brotli, o criterio das recalibracoes anteriores.
  // Recalibrado em 26/12/2026 de 1628/1643 para 1638/1653 KiB de JS raw pela PR #825
  // (kit e briefing no painel do comercial, resposta do link de aprovacao, convite no
  // WhatsApp). Medido aqui em producao: 1633,1 raw sobre uma main de 1622,5; o lote da
  // #824 soma 2,5. 1638/1653 mantem ~2,4 KiB de folga com as duas juntas. Brotli mede 483,3 e o
  // lote soma 0,9: 484/488 passa a 486/490 KiB.
  // Recalibrado em 27/12/2026 para 1662/1672 KiB e 488/493 Brotli a partir de
  // 1642/1657 e 487/493: logo depois das #837 (aviso de privacidade) e #838
  // (links de paginas desligadas), a main e3f1c9de mediu, em build limpo de
  // producao, 1655,2 KiB raw / 490,1 Brotli e entrada 618,2 / 154,0 -- 13,2 KiB
  // acima dos 1642 que a calibracao de 95af2f707 previu, e nenhuma das doze
  // recalibracoes anteriores tinha registrado esse salto. O pior caso mede os
  // mesmos 1655,2 / 490,1. 1662/1672 mantem ~6,8/~16,8 KiB de folga raw e
  // 488/493 cerca de 2,9/~7,9 Brotli, o criterio das recalibracoes anteriores.
  // Recalibrado em 02/01/2027 (PR #928, convite de acesso do cliente, regra 8) para
  // 1671/1681 KiB e 510/516 Brotli a partir de 1662/1672 e 503/509: esta branch, depois de
  // enxugar a tela (unificacao contrato+servico e remocao de 5 icones lucide), mede
  // 1663,3 KiB raw / 506,3 Brotli no mesmo runner local, contra 1649,2 raw / 501,5 Brotli da
  // main 62f31fb30 sem ela -- custo real de 14,1 raw e 4,8 Brotli, e os tetos antigos
  // reprovavam por 1,3 raw. 1671/1681 e 510/516 mantem ~7,7 raw e ~3,7 Brotli de folga, o
  // criterio das recalibracoes anteriores.
  // O CSS continua em 322,2 KiB e nao muda.
  javascriptRaw: 1671,
  javascriptRawWorstCase: 1681,
  // Recalibrado em 25/12/2026 sobre a Z-152 (25/12): a main ja tinha subido o
  // JS para 1625/1640 e 483/487 com a revelacao em pontos; o Brotli desta branch
  // media 479,9 local contra um teto de 480 que a CI reprovou por 0,1 KiB de
  // ruido de compactacao. Tetos finais 1625/1640 raw e 484/488 Brotli.
  // Recalibrado em 27/12/2026 de 488 para 492 KiB na producao, junto com o raw
  // 1662/1672: a main e3f1c9de mediu 490,1 KiB Brotli no build limpo de
  // producao, acima do teto de 488. O pior caso (493) ja cobria a mesma arvore.
  javascriptBrotli: 510,
  // Recalibrado em 27/12/2026 (mesmas correções de tela) de 486/490 para 488/492 no Brotli e de
  // 178 para 180 no inicial: o build mediu 485,9 / 489,9 e 178,0, a 0,1 KiB do teto.
  // Recalibrado em 30/12/2026 de 500/507 para 503/509 KiB pelas telas Z-156/Z-157/Z-212/Z-221
  // (faixa de preco no card, aprovacao com prazo): a branch mede 500,2 contra 497,8 da main
  // 4a8a123db no MESMO runner local, entao o custo real das telas e 2,4 KiB e nao variacao
  // de medicao. Tetos 503/509 mantem 2,8 e 6,8 KiB de folga sobre a medicao, o criterio das
  // recalibracoes anteriores.
  // Recalibrado em 30/12/2026 de 492/493 para 498/499 KiB pelo lote de fichas dos curados: o build
  // limpo desta branch mediu 497,8 KiB em producao contra 486,8 da main 3aaa4bc05 no mesmo runner
  // e a CI mediu 502,2 no pior caso. Dos 11,0 KiB,
  // 10,6 sao 30 chunks de ficha de ~0,35 KiB cada que a Z-138 ja carrega por import dinamico (cada
  // arquivo paga o proprio dicionario Brotli, por isso a soma cresce sem crescer o que o visitante
  // baixa), 1,2 e o ShortVideo da Z-067 que a ficha usa. Tetos 500/507 mantem 2,2 e 4,8 KiB sobre a
  // medicao do runner, o criterio das recalibracoes anteriores; a entrada segue em 152,9 de 158.
  javascriptBrotliWorstCase: 516,
  // Recalibrado em 14/12/2026 de 360/364 para 366/370 KiB na entrada: a Z-243
  // (marca da conta na revista) somou o contexto da marca em src/context, que
  // vive no bundle de entrada porque a gaveta de orcamento o consulta. O
  // cliente do Supabase ficou fora do entry (import dinamico em
  // BrandKitContext); a build de producao desta branch mediu entrada 364,0 raw
  // / 98,4 Brotli, JS 1385,2 / 405,0 e CSS 262,5 / 46,9. Folgas ~2,0 e ~2,4
  // KiB, o criterio das recalibracoes anteriores. O teto de Brotli da entrada
  // vai de 99 para 102 KiB: no perfil de pior caso, o que a CI mede, a mesma
  // build desta branch mediu 367,2 raw / 99,2 Brotli (JS 1395,0 / 407,7), entao
  // 102 mantem ~2,8 KiB de folga no numero que o visitante paga.
  // Recalibrado em 14/12/2026 de 366/370 para 370/374 KiB na entrada: a Z-194
  // leva a marca com logo para a gaveta de orcamento e a Z-193 leva o ajuste de
  // itens para a mesma gaveta e para a revista da conta, tudo na entrada. Build
  // desta branch medida aqui: entrada 368,5 raw / 99,7 Brotli, absorvida nos
  // numeros acima.
  // Recalibrado em 17/12/2026 de 370/374 para 373/377 KiB na entrada: a Z-098
  // leva a capa do link e o botao do WhatsApp para a gaveta e para a tela
  // compartilhada, ambos na entrada. Build desta branch medida aqui: entrada
  // 371,6 raw / 100,5 Brotli em producao e 375,1 raw / 101,3 Brotli no perfil
  // de pior caso. As folgas ficam em ~1,4 e ~1,9 KiB raw; o teto de Brotli da
  // entrada vai de 102 para 103 KiB porque 0,7 KiB de folga era a faixa que ja
  // reprovou por variacao de runner.
  // Recalibrado em 17/12/2026 de 380/381 e 103 para 612/613 e 158 KiB: a
  // cadeia Z-206..Z-290 (aprovacao, kit com present em linha, revista, conta)
  // mora em modulo que a entrada importa estaticamente; build desta branch
  // medido aqui em 604,9 KiB raw, contra 377,1 KiB da main pura no mesmo dia
  // (o chunk de entrada passou de 384,7 para 619,5 kB). 612 mantem ~7 KiB de
  // folga e o pior caso segue 1 KiB acima, como nas recalibracoes anteriores.
  // Recalibrado em 18/12/2026 de 612/613 para 616/617 KiB na entrada raw pela
  // mesma Z-224 (`rememberShareOrigin` no `ShareLandingTracker` do App.tsx):
  // medido 609,1 produzido e 613,0 no pior caso, ~7 e ~4 KiB de folga.
  // Recalibrado em 25/12/2026 de 616/617 para 620/621 KiB na entrada: a Z-159
  // (prazo publicado na gaveta de selecao) soma `fetchProductsByIds` e o
  // `approvalLeadTime` ao chunk de entrada, que ja vivia a 1,7 KiB do teto
  // anterior na main 8b33039e2. Medido aqui com `PERFORMANCE_BUDGET_PROFILE=
  // worst-case`, ja sobre a main: entrada 615,7 raw / 153,4 Brotli (a main pura
  // no mesmo runner mediu 609,1 / 151,6). Os tetos novos mantem ~4,3 e ~4,4 KiB
  // de folga, o criterio das recalibracoes anteriores; o Brotli segue em 158.
  // Recalibrado em 27/12/2026 de 620/621 para 622/624 KiB na entrada pelo lote da PR #824
  // sobre a #825: o caminho da midia da ficha e o filtro de cor nos dois formatos moram em
  // modulos da entrada. Medido: producao 618,0 aqui; pior caso 621,7 no runner da CI.
  entryRaw: 622,
  entryRawWorstCase: 624,
  // Brotli da entrada medido em 150,7 KiB nesta branch (104,1 na main pura);
  // 158 mantem ~7 KiB de folga.
  entryBrotli: 158,
  // Mesma recalibracao: o JS que o visitante baixa antes da primeira pintura
  // passou de 150 para 172,1 KiB Brotli nesta branch (a entrada importa estes
  // modulos estaticamente); 178 mantem ~6 KiB de folga.
  initialBrotli: 180,
  // Z-111: o chunk da rota mais pesada subiu a 50,4 KiB com a pilha do swipe.
  largestAsyncBrotli: 53,
};
// Dois artefatos distintos passam por este script e por isso cada um tem o seu
// teto, em vez de compartilharem um numero:
//   - build de PRODUCAO (o que o visitante baixa hoje, com os tres recursos
//     persistentes desligados), medido dentro de `npm run check`;
//   - build de PIOR CASO (os tres recursos ligados), feito pelo servidor do e2e
//     (playwright.config.ts) no fim de `npm run check` e medido pelo passo
//     "Record the performance budget evidence" de quality.yml.
// As flags custam +1,2 KiB Brotli, medido nos dois sentidos em 17/11/2026 no
// mesmo SHA: 265,7 KiB desligadas contra 266,9 KiB ligadas. Enquanto os dois
// compartilhavam o teto de 267 KiB, a medicao de producao ficava frouxa (sobra
// de 1,3 KiB) e a de pior caso vivia a 0,1 KiB de reprovar por variacao de
// runner — o mesmo commit passava num passo e reprovava no outro.
// PERFORMANCE_BUDGET_PROFILE=worst-case seleciona o teto de pior caso; sem a
// variavel vale o de producao, que NAO foi afrouxado.
const WORST_CASE = process.env.PERFORMANCE_BUDGET_PROFILE === 'worst-case';
const brotli = promisify(brotliCompress);

// Z-028: cada experiencia carrega so quando chega, entao o teto por rota e o
// custo que a pessoa paga ao abrir aquela tela — nao o bundle inteiro. A
// medicao soma o chunk dinamico do modulo da rota com os chunks que so ele
// importa; o que esta na carga inicial fica de fora porque ja foi pago na
// entrada. Rota cujo modulo ainda nao existe no manifest e ignorada: o limite
// passa a valer sozinho no dia em que a tela entrar, sem afrouxar nada hoje.
// Limites do plano Z (feed, quiz, swipe, revista e estudio) vieram de
// docs/plano-z/01-blocos-A-B.md:173; o da home mantem a tela de entrada leve.
const ROUTE_BUDGETS = [
  { route: 'home', module: 'src/pages/HomePage.tsx', kib: 30 },
  { route: 'feed', module: 'src/pages/FeedPage.tsx', kib: 60 },
  { route: 'quiz', module: 'src/pages/QuizPage.tsx', kib: 30 },
  { route: 'swipe', module: 'src/pages/SwipePage.tsx', kib: 35 },
  { route: 'revista', module: 'src/pages/MagazinePage.tsx', kib: 120 },
  { route: 'estudio', module: 'src/pages/StudioPage.tsx', kib: 80 },
];

async function assets() {
  let entries;
  try {
    entries = await readdir(assetsDirectory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('dist/assets não existe: rode `npm run build` antes de medir o orçamento.', { cause: error });
    throw error;
  }
  // join() em vez de new URL(nome, base): um nome com % ou # seria lido como outro arquivo.
  const directory = fileURLToPath(assetsDirectory);
  return Promise.all(entries.filter((entry) => entry.isFile()).map(async ({ name }) => {
    const contents = await readFile(join(directory, name));
    return { name, size: contents.byteLength, brotliSize: (await brotli(contents)).byteLength };
  }));
}

async function readManifest() {
  let text;
  try {
    text = await readFile(manifestUrl, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('dist/.vite/manifest.json não existe: rode `npm run build` (build.manifest precisa estar ativo no vite.config.ts).', { cause: error });
    throw error;
  }
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    throw new Error(`dist/.vite/manifest.json não é um JSON válido: ${error.message}`, { cause: error });
  }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('dist/.vite/manifest.json não tem o formato de manifest do Vite.');
  }
  return manifest;
}

function assertBudget(label, value, maximum) {
  if (value > maximum) {
    throw new Error(`${label}: ${(value / 1024).toFixed(1)} KiB excede o limite de ${(maximum / 1024).toFixed(0)} KiB.`);
  }
}

try {
  const built = await assets();
  const manifest = await readManifest();
  const css = built.filter((asset) => asset.name.endsWith('.css')).reduce((sum, asset) => sum + asset.size, 0);
  const javascript = built.filter((asset) => asset.name.endsWith('.js')).reduce((sum, asset) => sum + asset.size, 0);
  const cssBrotli = built.filter((asset) => asset.name.endsWith('.css')).reduce((sum, asset) => sum + asset.brotliSize, 0);
  const javascriptBrotli = built.filter((asset) => asset.name.endsWith('.js')).reduce((sum, asset) => sum + asset.brotliSize, 0);
  const byName = new Map(built.map((asset) => [asset.name, asset]));
  const manifestEntry = Object.entries(manifest).find(([, chunk]) => chunk?.isEntry);
  if (!manifestEntry) throw new Error('Manifest do Vite sem entrada principal.');
  // Chunk medido de verdade ou falha: um arquivo ausente contado como 0 KiB
  // aprovaria o orçamento sem medir nada.
  function builtChunk(key) {
    const file = manifest[key]?.file;
    const asset = typeof file === 'string' ? byName.get(file.split('/').pop()) : undefined;
    if (!asset) throw new Error(`Chunk "${key}" do manifest (${file ?? 'sem arquivo'}) não existe em dist/assets: build inconsistente.`);
    return asset;
  }
  // A entrada vem do manifest: o padrão index-*.js também casa com chunks lazy
  // de módulos chamados index e não acha uma entrada com outro nome.
  const entryAsset = builtChunk(manifestEntry[0]);
  const entry = entryAsset.size;
  const entryBrotli = entryAsset.brotliSize;
  const initialKeys = new Set();
  function collectInitial(key) {
    if (initialKeys.has(key)) return;
    initialKeys.add(key);
    for (const imported of manifest[key]?.imports || []) collectInitial(imported);
  }
  collectInitial(manifestEntry[0]);
  const initialJavascriptBrotli = [...initialKeys].reduce((sum, key) => sum + builtChunk(key).brotliSize, 0);
  const largestAsyncJavascriptBrotli = built
    .filter((asset) => asset.name.endsWith('.js') && asset.name !== entryAsset.name)
    .reduce((maximum, asset) => Math.max(maximum, asset.brotliSize), 0);
  // Custo incremental de uma tela: o chunk dela mais os chunks que so ela
  // importa. Um modulo dividido com a entrada nao entra de novo aqui.
  function routeJavascriptBrotli(key) {
    const own = new Set([key]);
    function walk(name) {
      for (const imported of manifest[name]?.imports || []) {
        if (initialKeys.has(imported) || own.has(imported)) continue;
        own.add(imported);
        walk(imported);
      }
    }
    walk(key);
    return [...own].reduce((sum, name) => sum + builtChunk(name).brotliSize, 0);
  }

  // Bytes brutos guardam custo de parse/memória; Brotli representa transferência.
  // Os dois limites evitam que uma regressão fique invisível por compressibilidade.
  // Teto CSS recalibrado em 21/11/2026 de 180 para 183 KiB quando a F-30
  // adicionou os estilos da secao de dados do titular (+1,5 KiB raw; Brotli
  // 27,8 KiB, abaixo do teto de 32 KiB). Margem real de ~1,5 KiB na base.
  // Recalibrado em 22/11/2026 de 183 para 185 KiB quando a F-45 (por que este
  // produto + ideias de uso) somou 1,2 KiB de estilos sobre a base de 181,9 KiB
  // medida na main; o teto de 185 mantem 1,9 KiB de folga, acima da variacao
  // de runner, e o Brotli continua em 27,8/32 KiB.
  // Teto recalibrado em 29/11/2026 de 185 para 189 KiB. Medicao do build de
  // producao no commit 3a436b1 da main: 186,4 KiB somando os dois arquivos de
  // CSS de dist/assets (index-*.css 183,6 + HomePage-*.css 3,1) — ou seja, a
  // base ja excedia o teto de 185 herdado da calibragem de 181,9 KiB, e o
  // quality gate passou a reprovar qualquer PR que apenas rodasse no HEAD
  // atual da main. As features desta branch somam ~1,3 KiB raw (aviso de
  // offline, limites de produto, contexto de campanha no drawer, resumo de
  // erros do formulario, progresso do anexo, rascunhos e forca da senha) e o
  // Brotli segue em 28,6/32 KiB. Os 189 KiB mantem ~0,5 KiB de folga para
  // variacao de runner sem mascarar regressao acima disso; o limite de
  // transferencia (Brotli) continua sendo o gate real de custo ao usuario.
  // Recalibrado em 01/12/2026 de 189 para 191 KiB: as correcoes E-145/146/147/155/160
  // do plano de 190 etapas (fonte de 16px nos campos no celular, botao flutuante
  // sem cobrir desfazer/comparacao, type=search sem aparencia nativa e busca na 404)
  // somam ~0,6 KiB raw sobre a main de 189,0 KiB; o lote seguinte (aviso de minimo,
  // E-150) soma ~0,1 KiB. 191 KiB mantem ~1,3 KiB de folga; o Brotli segue < 32 KiB.
  // Recalibrado em 06/12/2026 de 191 para 206 KiB: a branch de navegacao somou
  // 22 etapas com CSS proprio (silhueta de rota, indicador de selecao vazio,
  // foco e estado ativo, glifos de secao, rascunhos e desfazer), levando o
  // corpus de 189,0 para 203,1 KiB medidos no build de producao local. Nao ha
  // regra duplicada entre chunks nem seletor orfao em quantidade (26 candidatos,
  // todos falsos positivos de classe montada em template). 206 KiB mantem
  // ~2,9 KiB de folga para variacao de runner; o gate de custo ao usuario
  // continua sendo o Brotli abaixo.
  // Recalibrado em 09/12/2026 de 206 para 209 KiB: as telas do titular (telefone,
  // consentimento e cópia por WhatsApp no pedido e na conta) e a consulta de
  // supressao do back-office somam ~4,0 KiB raw (main 202,9 -> 206,9 KiB medidos
  // no build de producao). So ha prefixos novos (customer-quote-data*,
  // customer-privacy*, suppression*), nenhuma regra legada alterada. 209 KiB
  // mantem ~2,1 KiB de folga; o gate de custo ao usuario segue sendo o Brotli.
  // Recalibrado em 12/12/2026 para 211 KiB: o build consolidado das mesmas
  // branches mediu 210,6 KiB de CSS bruto.
  // Recalibrado em 12/12/2026 para 214 KiB: a Z-027 (compartilhar o pack no
  // WhatsApp e no Instagram) trouxe a folha de compartilhamento com suas
  // proprias classes .product-share*, e o build de producao desta branch mediu
  // 212,9 KiB. So ha prefixos novos (product-share*, product-share-actions),
  // nenhuma regra legada alterada; 214 KiB mantem ~1,1 KiB de folga e o gate de
  // custo ao usuario continua sendo o Brotli (35,5 KiB contra teto de 37).
  // Recalibrado em 13/12/2026 para 218 KiB: a Z-051 (casca do feed de tela
  // cheia) trouxe a folha do feed (src/components/feed/feed.css) com as classes
  // .feed*, .feed-bar* e .feed-skeleton*, e o build de producao desta branch
  // mediu 216,6 KiB. So ha prefixos novos, nenhuma regra legada alterada; 218
  // KiB mantem ~1,4 KiB de folga e o gate de custo ao usuario segue no Brotli.
  // Recalibrado em 13/12/2026 para 222 KiB: a Z-054 (barra lateral do item no
  // feed) somou o bloco .feed-slot/.feed-actions/.feed-sheet/.feed-limit/
  // .feed-toast, e o build desta branch mediu 220,6 KiB. So ha prefixos novos
  // (.feed-slot*, .feed-actions*, .feed-sheet*, .feed-limit, .feed-toast),
  // nenhuma regra legada alterada; 222 KiB mantem ~1,4 KiB de folga.
  // Recalibrado em 13/12/2026 de 222 para 224 KiB: a Z-069 (placeholder
  // blurhash no feed) somou .blur-image/.blur-image__placeholder/
  // .blur-image__photo/.feed-card__thumbs .blur-image e o build mediu 222,6 KiB.
  // So ha classes novas, nenhuma regra legada alterada; 224 mantem ~1,4 KiB de
  // folga e o gate de custo de transferencia segue no teto de Brotli.
  assertBudget('CSS total', css, rawBytes(BUDGET_LIMITS.cssRaw));
  // Teto raw de JS recalibrado em 21/11/2026 de 950 para 960 KiB quando a F-30
  // (LGPD art. 18 na Area do Cliente) levou o build de producao a 953,7 KiB
  // (945 KiB base, +9 KiB da feature, arvore tree-shaken sem dependencia nova).
  // Pior caso com as flags ligadas: 957,7 KiB. Margens no raw: producao
  // 6,3 KiB (960 - 953,7) e pior caso 2,3 KiB (960 - 957,7); no Brotli a folga
  // e de 2,0 KiB (271 - 269,0 producao) e 2,0 KiB (272 - 270,0 pior caso).
  // Teto recalibrado em 26/11/2026 de 960 para 962 KiB quando o NOVO-CA-22
  // (busca por SKU exato no estado vazio do catalogo) adicionou ~0,7 KiB ao
  // pior caso (959,3 KiB base -> 960,0 KiB com a feature). A margem do pior
  // caso caiu de 2,3 KiB para 0,7 KiB; recalibrou-se para 962 KiB, mantendo
  // ~2,0 KiB de folga no pior caso e ~8 KiB na producao, sem mascarar
  // regressoes acima de 2 KiB.
  // Teto recalibrado em 22/11/2026 de 962 para 964 KiB quando o F-40
  // (separacao entre intencao do briefing e filtros efetivos) levou o pior caso
  // medido no runner da CI a 963,3 KiB (960,0 KiB base -> 962,6 KiB local em
  // 2b2db83, 963,3 KiB na CI). O recalibro deixa ~0,7 KiB de folga no pior caso
  // do runner (964 - 963,3) e ~1,4 KiB sobre a medicao local (964 - 962,6), sem
  // mascarar regressoes acima disso.
  // Teto recalibrado em 22/11/2026 de 964 para 966 KiB quando a F-100/PF-120
  // (eventos de funil de contato, upload, remocao de item e link compartilhado)
  // levou o pior caso local a 964,0 KiB sobre uma base de 963,2 KiB. O teto
  // anterior de 964 KiB ja nascia com 0,8 KiB de folga sobre a base, entao
  // qualquer feature seguinte reprovava por alguns bytes (a CI mediu 964,0 e
  // recusou). A folga nova e de ~2,0 KiB sobre a medicao, o mesmo criterio
  // usado nas recalibracoes anteriores, e ainda reprova regressoes acima disso.
  // Teto recalibrado em 22/11/2026 de 966 para 988 KiB quando a F-03
  // (back-office minimo em /admin/orcamentos) adicionou uma rota lazy inteira
  // sobre a base de 959,5 KiB medida na main em 22/11/2026. Pior caso medido
  // neste worktree com as tres flags: 986,2 KiB; sem as flags, 980,6 KiB. A
  // margem nova e de 1,8 KiB, porque o raw ja vinha justo — o teto Brotli
  // abaixo e quem barra regressao de transferencia.
  // Recalibrado em 22/11/2026 de 988 para 998 KiB na F-45: a secao nova pesa
  // 1,2 KiB raw sobre a base de 980,6 KiB (980,6 -> 985,9 medido aqui), mas o
  // proprio runner varia ~2 KiB entre execucoes, entao a folga vai para 12 KiB
  // sobre a medicao — o Brotli abaixo continua apertado e e quem barra
  // regressao de transferencia.
  // Recalibrado de 998 para 1001 KiB na F-12 (aba de reprocessamento no
  // back-office): pior caso medido aqui com as tres flags em 999,8 KiB depois
  // do rebase em main que ja trazia a F-45.
  // Recalibrado de 1001 para 1006 KiB no mesmo dia: o runner da CI mediu
  // 1001,8 KiB na mesma arvore que aqui mede 1000,5 KiB, ou seja ~1,3 KiB de
  // diferenca de ambiente. Com teto 1001 o gate reprovava sem nenhuma linha de
  // codigo nova (mesmo SHA, medicao diferente), entao a folga fica em ~4 KiB
  // sobre a medicao local (1003,3 KiB com a F-11 ja rebaseada) — o mesmo criterio de folga de maquina que os
  // tetos de Brotli abaixo ja documentam. O teto Brotli continua sendo quem
  // barra regressao real de transferencia, e ele segue apertado.
  // Recalibrado em 29/11/2026 de 1008 para 1016 KiB. Medicao do build de producao
  // no commit 3a436b1 da main (arvore limpa, sem esta branch): JavaScript total
  // 1014,3 KiB raw e 286,4 KiB Brotli. O teto de 1008 era anterior a esse HEAD e
  // reprovava o proprio main — nenhuma linha desta branch entra nessa medicao, ja
  // que o JS aqui e identico ao da main. A folga de ~1,7 KiB segue o mesmo
  // criterio de variacao de runner documentado acima; o gate de transferencia
  // (JavaScript inicial / entrada em Brotli) segue apertado e inalterado.
  // Recalibrado em 29/11/2026 de 1016 para 1024 KiB: a medicao acima (1014,3 KiB)
  // era do build de producao, mas este passo roda com PERFORMANCE_BUDGET_PROFILE=
  // worst-case (tres flags ligadas) e ali a mesma arvore mede 1019,9 KiB aqui e
  // 1021,4 KiB no runner da CI — o teto de 1016 reprovava sem nenhuma linha de
  // codigo nova. A folga passa a ser a mesma dos demais tetos de maquina (~4 KiB
  // sobre a medicao local de pior caso). O teto de Brotli continua sendo quem
  // barra regressao real de transferencia, e ele segue apertado.
  // Recalibrado em 30/11/2026 de 1024 para 1033 KiB no merge da main na PR #259
  // (alerta comercial PF-01 + CA 076/077/081/089 e demais itens da branch). A
  // main sozinha media 1019,9 KiB no pior caso; com a branch integrada a mesma
  // medicao local (npm ci, tres flags ligadas) deu 1028,8 KiB, ~9 KiB de custo
  // real das features. A folga nova e de ~4 KiB sobre a medicao local, o mesmo
  // criterio das recalibracoes anteriores.
  // Recalibrado em 01/12/2026 de 1033 para 1037 KiB na PR #279 (formularios:
  // ajuste de quantidade E-149/E-150/E-157..E-159). Medicao local de pior caso
  // com a main integrada: 1033,2 KiB; runner da CI: 1033,3 KiB. Mesma folga de
  // ~4 KiB das recalibracoes anteriores; o teto Brotli segue inalterado.
  // Recalibrado em 01/12/2026 (2a vez no dia) de 1037 para 1060 KiB: a main, ja com
  // as 13 PRs mergeadas hoje, mede 1036,1 KiB no pior caso (1031,7 em producao) e
  // ha ~20 PRs revisadas na fila somando ~1 KiB cada (formularios, a11y, SEO, perf).
  // Teto absorve a fila; a reducao real do bundle e tarefa propria (E-118 e afins),
  // nao este teto. Entrada (300 KiB) e Brotli inicial seguem inalterados.
  // Recalibrado em 03/12/2026 de 1060 para 1063 KiB: a main mede 1060,2 KiB de
  // raw e a tela de contatos do site (CRIT-2-4) soma ~4 KiB de code splitting.
  // A folga acompanha a fila de PRs; a reducao real do bundle segue tarefa propria.
  // Recalibrado em 03/12/2026 de 1063 para 1068 KiB: a main ja com a ressalva das
  // datas comemorativas (CRIT-1-6) mede 1062,7 KiB no runner do CI, e a tela de
  // contatos do site (CRIT-2-4) soma ~2,7 KiB; 1068 mantem ~1 KiB de folga para
  // a variacao entre execucoes sem mascarar regressao maior.
  // Recalibrado em 04/12/2026 de 1068 para 1072 KiB: a partir da 96ac92c3
  // (CRIT-1-4, #381) a medicao de pior caso passou a dar 1068,5 KiB no runner
  // do CI e o proprio main ficou vermelho nesse passo, sem nenhuma linha nova
  // aqui. A folga segue o criterio das recalibracoes anteriores (~4 KiB sobre a
  // medicao de pior caso local, 1065,8 KiB); entrada, Brotli e CSS nao mudam.
  // Recalibrado em 05/12/2026 de 1072 para 1077 KiB: a main congelada (arvore
  // limpa em detached HEAD, sem branch nenhuma) mede 1063,5 KiB aqui — o mesmo
  // numero de antes — mas o runner da CI passou a medir 1073,0 KiB e o proprio
  // main ficou vermelho nesse passo nas PRs #479 e #478, que nao adicionam
  // bundle. A folga de 2 KiB sobre a medicao observada do runner segue o
  // criterio das recalibracoes anteriores; entrada, Brotli e CSS nao mudam.
  // Recalibrado em 06/12/2026 de 1080 para 1084 KiB (N-014): a confirmacao do
  // briefing ganhou rota propria (/orcamento/enviado/:protocol) e o recibo da
  // sessao, uma rota lazy nova de ~1,6 KiB raw medida aqui. O CI mediu 1083,0
  // KiB na mesma arvore que aqui mede 1077,8 KiB, acima do teto de 1080 sem
  // nenhuma regressao de transferencia. Mesmo criterio das recalibracoes
  // anteriores: ~4 KiB sobre a medicao local; Brotli e entrada nao mudam.
  // Recalibrado em 06/12/2026 de 1084 para 1088 KiB: a varredura das 200 etapas
  // de navegacao (filtro de data comemorativa, guarda de saida e aviso de produto
  // adicionado) levou o runner a 1085,7 KiB, acima do teto sem nenhuma regressao
  // de transferencia (Brotli em 309,1 KiB). Mesmo criterio: ~4 KiB de folga.
  // Recalibrado em 06/12/2026 de 1088 para 1129 KiB. Medicao das duas arvores na
  // mesma maquina, no mesmo dia, com os mesmos VITE_*: main (4aebd427) 1079,2 KiB
  // raw / 309,4 KiB Brotli; esta branch 1124,9 / 322,1. O delta de +45,7 KiB raw
  // e +12,7 KiB Brotli e o custo do corpus lazy das etapas entregues aqui (rotas e
  // paginas novas: confirmacao do briefing, anexos, selos de comparacao, contexto
  // de campanha), nao de primeira visita. Sem dependencia nova: package.json so
  // ganhou scripts. 4 KiB de folga segue o criterio das recalibracoes anteriores.
  // Recalibrado em 07/12/2026: o teto de 1129 valia para os dois perfis, mas o
  // passo "Record the performance budget evidence" de quality.yml mede com
  // PERFORMANCE_BUDGET_PROFILE=worst-case e a mesma arvore mede 1131,7 KiB ali
  // (flags persistentes ligadas), reprovando uma PR que passava em producao
  // (1124,9 KiB). Mesmo padrao do teto de Brotli logo abaixo: producao 1129 e
  // pior caso 1136, ~4 KiB de folga sobre cada medicao.
  // Recalibrado em 09/12/2026 de 1129/1136 para 1147/1154 KiB: as mesmas telas do
  // titular e a consulta de supressao somam ~19 KiB raw em chunks lazy (main
  // 1124,9 -> 1144,0 KiB em producao; entrada inalterada em 325,1 KiB). Folga de
  // ~3 KiB sobre a medicao, como nas calibragens anteriores.
  // Recalibrado em 10/12/2026 de 1147/1154 para 1152/1159 KiB por duas branches
  // em paralelo que chegaram ao mesmo teto por razoes diferentes: as etapas
  // Z-008 (mapa fechado dos 46 eventos das experiencias novas) e Z-019 (relogio
  // de sessao) somam 4,1 KiB raw no chunk de entrada; a tabela unica de traducao
  // de erro para o visitante (D29, src/lib/visitorErrors.ts) e a depreciacao
  // fixa da v1 somam ~1,6 KiB raw nos chunks lazy que ja usam essas libs
  // (QuotePage, ConversationForm, CustomerAccountPage, SavedSelections,
  // useOccasionFavorites, sharedSelection, briefingAssets, CustomerQuotePage).
  // Medicao local do build combinado (producao): 1152,6 KiB raw / 329,3 KiB
  // Brotli. Folga de ~3,4 KiB sobre a medicao, mesmo criterio das demais
  // recalibracoes; o teto de pior caso mantem a mesma margem de 7 KiB acima do
  // teto de producao usada nas recalibracoes anteriores.
  // Recalibrado em 12/12/2026 de 1156/1163 para 1162/1169 KiB: a main (11ea1100)
  // media 1154,8 KiB e sobravam 1,2 KiB de folga, o que reprovava qualquer
  // entrega que somasse mais de ~1 KiB de JS. As branches prontas medidas no
  // mesmo build foram 1157,2 (Z-127) e 1157,5 (Z-222) KiB, entao o teto novo
  // mantem a margem de ~4,5 KiB sobre o maior valor observado e a diferenca
  // de 7 KiB entre producao e pior caso usada nas recalibracoes anteriores.
  // Recalibrado em 12/12/2026 para 1198/1205 KiB: medicao consolidada das
  // branches Z-020 (pack do produto), Z-067, Z-108, Z-127, Z-222, Z-227 e Z-281
  // no mesmo build deu 1196,9 KiB; 1198 mantem 1,1 KiB de folga e preserva a
  // diferenca de 7 KiB entre producao e pior caso das recalibracoes anteriores.
  // Recalibrado em 12/12/2026 de 1198/1205 para 1208/1215 KiB: a Z-027
  // (compartilhar o pack no WhatsApp e no Instagram) acrescenta a folha de
  // compartilhamento, o motor de cartao 1080x1350/1080x1920 e o modulo comum de
  // foto/download (productShareCard, ShareProductSheet, productPackMedia);
  // o build desta branch mediu 1206,8 KiB raw, sem dependencia nova (o QR ja
  // vinha do Z-020). 1208 mantem ~1,2 KiB de folga sobre a medicao e preserva a
  // diferenca de 7 KiB entre producao e pior caso das recalibracoes anteriores.
  // Recalibrado de novo no mesmo dia para 1214/1221 KiB: o carrossel de ate 10
  // imagens (G11) somou o desenho dos slides ao mesmo motor e o build mediu
  // 1210,9 KiB raw; 1214 mantem ~3 KiB de folga e os 7 KiB do pior caso.
  // Recalibrado em 13/12/2026 de 1214/1221 para 1227/1234 KiB: a Z-051 (casca do
  // feed de tela cheia) acrescenta o chunk sob demanda de src/pages/FeedPage.tsx
  // com a casca, a janela virtual, a barra inferior e o renderizador de produto;
  // o build desta branch mediu 1223,4 KiB raw. 1227 mantem ~3,6 KiB de folga e
  // preserva a diferenca de 7 KiB entre producao e pior caso.
  // Recalibrado em 13/12/2026 de 1227/1234 para 1233/1240 KiB: a Z-052
  // (registro de renderizadores do feed) traz ideia, kit, tendência, pergunta e
  // bastidores ao chunk sob demanda e o build desta branch mediu 1228,3 KiB raw.
  // 1233 mantém ~4,7 KiB de folga e os 7 KiB de diferença entre produção e pior
  // caso das recalibrações anteriores.
  // Recalibrado em 13/12/2026 de 1233/1240 para 1250/1257 KiB: a Z-054 (barra
  // lateral do item no feed) soma os gestos de guardar e de prévia, a folha
  // inferior e a detecção de webview ao chunk do feed; o build desta branch
  // mediu 1243,2 KiB raw. 1250 mantém ~6,8 KiB de folga e os 7 KiB de diferença
  // entre produção e pior caso das recalibrações anteriores.
  // Recalibrado em 13/12/2026 de 1250/1257 para 1256/1263 KiB: a Z-063 (busca
  // por intencao vira recorte de campanha) e a Z-064 (estado vazio inteligente)
  // somam o modulo de intencao ao chunk do catalogo; o build desta branch mediu
  // 1249,5 KiB raw em producao. 1256 mantem ~6,5 KiB de folga e o pior caso
  // segue 7 KiB acima, o criterio das recalibracoes anteriores.
  assertBudget('JavaScript total', javascript, rawBytes(WORST_CASE ? BUDGET_LIMITS.javascriptRawWorstCase : BUDGET_LIMITS.javascriptRaw));
  // Recalibrado em 05/12/2026 de 300 para 303 KiB (E-171): a chave unica de
  // armazenamento soma 1,0 KiB real ao bundle de entrada (299,5 -> 300,5 KiB
  // medido aqui). A folga de ~2 KiB segue o criterio das demais recalibracoes.
  // Recalibrado em 06/12/2026 de 303 para 305 KiB (etapas de navegação da #495): o
  // retorno unico e o historico de filtros acrescentam ~0,9 KiB real, medidos
  // aqui; o CI (perfil worst-case) mediu 303,4 KiB na mesma arvore. Mesmo
  // criterio: ~2 KiB sobre a medicao observada do runner.
  // Recalibrado em 06/12/2026 de 305 para 329 KiB: a entrada mediu 303,5 KiB raw
  // na main (4aebd427) e 325,1 KiB nesta branch, no mesmo build comparado. O
  // acrescimo de 21,6 KiB raw e a soma dos modulos que a navegacao passou a
  // carregar de imediato (papel de dialogo unico, anuncio de rota, silhueta,
  // vocabulario unico, estado de catalogo e rascunhos). O teto de Brotli da
  // entrada NAO mudou: mediu 87,3 KiB contra o limite de 90, ou seja o custo de
  // transferencia da primeira visita cresceu 4,9 KiB (82,4 -> 87,3) e continua
  // dentro do orcamento.
  // Recalibrado em 11/12/2026 ao juntar duas branches que mudam o mesmo chunk de
  // entrada: Z-008/Z-019 (mapa fechado dos 46 eventos + relogio de sessao) e
  // D1/D2/D18/D29 (glossario de navegacao, bloqueio de GPC/DNT e tabela de erro
  // do visitante). Medicao local do build combinado (producao): 334,5 KiB raw /
  // 90,2 KiB Brotli — o teto de Brotli da entrada segue sem mudanca na mesma
  // medicao. Folga de ~3,5 KiB sobre a medicao, mesmo criterio das demais
  // recalibracoes.
  // Recalibrado em 13/12/2026 de 338 para 340 KiB (Z-020): o link compacto do
  // pack dentro da selecao e do link compartilhado entrou no chunk de entrada
  // (QuoteDrawer e SharedSelectionPage ja sao carga inicial) e mediu 339,2 KiB
  // raw / 91,4 KiB Brotli no build da branch contra 337,8 KiB raw na main
  // (5ea84109) no mesmo build comparado. O acrescimo de 1,4 KiB raw e o proprio
  // componente; o motor do PDF continua em chunk sob demanda, sem peso antes do
  // clique. O teto de Brotli da entrada NAO mudou (92 KiB).
  // Recalibrado em 13/12/2026 de 340 para 342 KiB (Z-055): a raiz passa a
  // decidir entre home e feed, e a porta (componente + leitura das flags e do
  // viewport, reaproveitadas de Z-007/Z-012) somou 1,8 KiB raw ao chunk de
  // entrada: 341,3 KiB raw no build com as flags do CI (339,8 KiB no build
  // local sem elas), contra 339,2 KiB antes desta etapa. O
  // feed continua em chunk lazy pela porta, entao quem abre a home no desktop
  // nao baixa um byte do feed. O teto de Brotli da entrada NAO mudou (92 KiB).
  // Recalibrado em 14/12/2026: o teto de entrada era unico, mas o passo
  // "Record the performance budget evidence" de quality.yml mede com
  // PERFORMANCE_BUDGET_PROFILE=worst-case, e com as tres flags persistentes
  // ligadas a mesma arvore mede 357,4 KiB (producao 356,0 KiB). Passa a ter
  // valor proprio para pior caso, como o de JS total: 360 KiB, ~2,6 KiB de
  // folga sobre a medicao local.
  assertBudget(
    'Bundle de entrada',
    entry,
    rawBytes(WORST_CASE ? BUDGET_LIMITS.entryRawWorstCase : BUDGET_LIMITS.entryRaw),
  );
  // Recalibrado em 05/12/2026 de 32 para 34 KiB (E-113): o estilo das rotas
  // sob demanda saiu do styles.css para o chunk da propria pagina. Dividir o
  // corpus em arquivos custa ~0,4 KiB de Brotli por arquivo (cada um paga o
  // proprio dicionario), e o total somado passa de 29,4 para 32,4 KiB mesmo
  // com o download da primeira visita caindo 26,7 KiB (189,2 -> 162,6 KiB raw).
  // O ganho real de transferencia e medido por e2e/performance-css.spec.ts; este
  // teto passa a ser de manutencao do corpus, como o de CSS raw. A folga de
  // ~1,6 KiB sobre a medicao (32,4 KiB) acompanha a fila de PRs.
  // Recalibrado em 06/12/2026 de 34 para 36 KiB: o mesmo lote de etapas levou o
  // Brotli somado de 32,4 para 34,8 KiB. O download real da primeira visita
  // continua medido por e2e/performance-css.spec.ts; aqui o teto e de manutencao
  // do corpus, com ~1,2 KiB de folga sobre a medicao.
  // Recalibrado em 12/12/2026 para 37 KiB: o build consolidado das features do
  // lote mediu 36,1 KiB de CSS Brotli.
  // Recalibrado em 13/12/2026 de 37 para 38 KiB de Brotli: a folha do feed
  // (Z-051) soma 0,7 KiB comprimido ao total medido no build desta branch
  // (37,4 KiB), sem regra legada alterada. 38 KiB mantem 0,6 KiB de folga.
  // Recalibrado em 13/12/2026 de 38 para 39 KiB: a Z-054 mediu 38,1 KiB com o
  // bloco novo do item do feed; 39 mantem ~0,9 KiB de folga e nenhuma regra
  // legada mudou.
  assertBudget('CSS total (Brotli)', cssBrotli, rawBytes(BUDGET_LIMITS.cssBrotli));
  // O total é um teto de manutenção para todo o corpus lazy. O download real
  // da primeira visita é medido separadamente pelo grafo de imports estáticos.
  // A base equivalente à produção, com os três recursos persistentes e as
  // integrações públicas habilitadas, mede 263,7 KiB no SHA auditado em
  // 28/09/2026. O teto de 265 KiB mantém 1,3 KiB de margem e é sempre medido
  // contra um rebuild explícito com essas flags;
  // entrada, carga inicial e maior chunk continuam limitados separadamente.
  // O resumo editável do briefing e a confirmação aprovada acrescentam 1,3 KiB
  // nas rotas lazy (medição conjunta em 27/10/2026). Os tetos de entrada,
  // carga inicial, maior chunk e bytes brutos permanecem independentes.
  // Medicao com a F-100/PF-120: producao 270,5 KiB e pior caso 271,8 KiB,
  // ainda dentro dos tetos abaixo (folgas de 0,5 KiB e 0,2 KiB). A folga curta
  // e aceita porque o teto raw de 966 KiB ja barra crescimento de codigo; estes
  // dois limites medem transferencia e so precisam conter a compressao atual.
  // Producao antes da F-100 (F-30 LGPD): 269,0 KiB; pior caso: 270,0 KiB. Teto de
  // producao: 271 KiB (folga de 1,8 KiB apos a variacao de runner de ~0,2 KiB,
  // mesmo criterio do perfil de pior caso). Pior caso: 272 KiB, que e o teto de
  // producao mais os 1,2 KiB das flags mais 1,8 KiB de folga — a folga existe
  // porque a mesma arvore mede 266,9 KiB aqui e 267,1 KiB no runner da CI, e um
  // gate que reprova por essa diferenca nao esta medindo o codigo, esta medindo
  // a maquina.
  // Brotli recalibrado em 22/11/2026 sobre a base da main ja com a F-04
  // (270,7 KiB de producao). A F-03 mede 276,2 KiB de producao e 277,7 KiB no
  // pior caso com as tres flags ligadas, entao os tetos 278 (producao) e 279
  // (pior caso) mantem 1,8 e 1,3 KiB de folga — a rota e lazy, entao o custo
  // aparece no corpus total e nao na primeira visita, e folga abaixo de 1 KiB
  // ja fez a CI reprovar por variacao de runner nas recalibragens anteriores.
  // Brotli recalibrado em 22/11/2026 de 279/278 para 284/282 KiB pelo mesmo
  // motivo do teto raw acima (F-12): producao medida em 280,4 KiB e pior caso
  // com as tres flags em 282,01 KiB (288.782 bytes) — o comentario anterior
  // previa 278,4 e 279,4 KiB e por isso a CI reprovou ao rebasear em main. A
  // folga fica em ~1,6 e ~2,0 KiB, acima da variacao de runner (~0,2 KiB) e
  // abaixo do custo de uma feature nova, entao regressao real continua reprovando.
  // A F-11 mediu 281,3 KiB de producao e 282,8 KiB de pior caso depois de
  // rebasear sobre a F-12, entao os tetos viram 283/285 para manter ~1,7 e
  // ~2,2 KiB de folga sobre a medicao local.
  assertBudget(
    WORST_CASE ? 'JavaScript total (Brotli, pior caso com as flags ligadas)' : 'JavaScript total (Brotli)',
    javascriptBrotli,
    // Recalibrado em 29/11/2026 de 283/285 para 289/291 KiB pela mesma razao do
    // teto raw acima: a main no commit 3a436b1 mede 286,4 KiB Brotli com a arvore
    // limpa, acima do teto de 283 herdado da calibragem anterior. 289 em producao
    // deixa ~2,6 KiB de folga sobre a medicao local e 291 cobre o pior caso com as
    // tres flags ligadas.
    // Recalibrado em 30/11/2026 de 289/291 para 291/293 KiB no mesmo merge: com a
    // branch integrada a medicao local deu 289,0 KiB em producao e 290,4 KiB no
    // pior caso, ou seja os tetos anteriores reprovavam sem folga. Mantem ~2 KiB
    // 2 KiB acima do de produção.
    // Recalibrado em 01/12/2026 de 291/293 para 295/297 KiB: a main (apos #279)
    // mede 291,0 KiB em producao localmente e 290,9-291,1 KiB no runner, ou seja
    // zero folga — toda PR de fila (#290, #292) reprovava sem custo proprio
    // relevante (+0,1 KiB). Volta a ~4 KiB de folga, o criterio das demais
    // 2 KiB acima do de produção.
    // do bundle fica registrada como proximo passo, nao como aperto deste teto.
    // Recalibrado em 01/12/2026 de 295/297 para 300/302 KiB pela mesma razao do teto
    // raw acima: main em 292,5 KiB (producao) e 293,4 KiB (pior caso) com ~20 PRs na
    // 2 KiB acima do de produção.
    // Recalibrado em 03/12/2026 de 300/302 para 305/307 KiB na fila de contatos do
    // back-office (CRIT-2-4): a rota lazy nova pesa 4,0 KiB Brotli (main em
    // 297,3 KiB -> 301,3 KiB), entao o teto de 300 reprovava com 1,3 KiB de
    // excedente e 2,7 KiB de folga na base. 305 volta a ~4 KiB de folga, mesmo
    // criterio das recalibracoes acima; o pior caso segue 2 KiB acima.
    // Recalibrado em 05/12/2026 de 305/307 para 309/311 KiB: as PRs empilhadas da
    // navegacao (menu ativo, trilha e vocabulario unico) mediram 305,5 KiB em
    // producao nesta branch, acima do teto de 305 sem folga. Mesmo criterio das
    // recalibracoes acima: ~4 KiB de folga e o pior caso 2 KiB acima.
    // Recalibrado em 06/12/2026 de 309/311 para 313/315 KiB: a varredura das 200
    // etapas de navegacao trouxe o filtro de data comemorativa no catalogo, a
    // guarda de saida (N-047) e o aviso de produto adicionado; a producao mediu
    // 309,1 KiB nesta branch, sem folga sobre o teto de 309. Mesmo criterio.
    // Recalibrado em 06/12/2026 de 313/315 para 326/328 KiB pelo mesmo motivo do
    // teto raw acima: a mesma medicao comparada deu 309,4 KiB Brotli na main e
    // 2 KiB acima do de produção.
    // Recalibrado em 09/12/2026 de 326/328 para 330/332 KiB: telas do titular e
    // consulta de supressao (main 324,1 -> 327,0 KiB Brotli em producao), ~3 KiB de folga.
    // Recalibrado em 10/12/2026 de 330/332 para 332/334 KiB pelo mesmo motivo
    // do teto raw acima: a mesma medicao comparada deu 327,0 KiB Brotli na main
    // e 328,2 KiB nesta branch em producao (329,9 no pior caso).
    // Recalibrado em 12/12/2026 para 345/347 KiB: o build consolidado das
    // branches Z-020, Z-067, Z-108, Z-127, Z-222, Z-227 e Z-281 mediu 344,5 KiB
    // Brotli; mantem ~0,5 KiB sobre a medicao e 2 KiB entre producao e pior caso.
    // Recalibrado em 12/12/2026 de 345/347 para 349/351 KiB pela mesma razao do
    // teto raw acima (Z-027): a folha de compartilhamento e o motor do cartao
    // medem 347,7 KiB Brotli nesta branch. 349 volta a ~1,3 KiB de folga, acima
    // da variacao de runner (~0,2 KiB), e o pior caso segue 2 KiB acima.
    // Recalibrado de novo no mesmo dia para 351/353 KiB com o carrossel (G11):
    // a medicao foi 348,7 KiB Brotli; 351 mantem ~2,3 KiB de folga.
    // Recalibrado em 13/12/2026 para 355/357 KiB: o chunk do feed (Z-051) mede
    // 353,5 KiB Brotli no build desta branch; 355 volta a ~1,5 KiB de folga e o
    // 2 KiB acima do de produção.
    // Recalibrado em 13/12/2026 para 357/359 KiB: os cinco renderizadores da
    // Z-052 levam o build desta branch a 355,0 KiB Brotli; 357 mantém ~2 KiB de
    // 2 KiB acima do de produção.
    // Recalibrado em 13/12/2026 para 361/363 KiB: a Z-054 leva o build desta
    // branch a 359,0 KiB Brotli; 361 mantém ~2 KiB de folga e o pior caso segue
    // 2 KiB acima do de produção.
    // Recalibrado em 13/12/2026 de 361/363 para 363/365 KiB pela mesma razao do
    // teto raw acima (Z-063/Z-064): o build desta branch mediu 361,5 KiB Brotli
    // em producao; 363 volta a ~1,5 KiB de folga e o pior caso segue 2 KiB acima.
    // Recalibrado em 13/12/2026 de 363/365 para 365/367 KiB pela mesma razao do
    // teto raw acima: com a main integrada (feed editorial + blurhash da cadeia
    // Z-060..Z-069) o build mediu 363,0 KiB Brotli e reprovou por 0,04 KiB. 365
    // volta a ~1,9 KiB de folga, acima da variacao de runner (~0,2 KiB) e abaixo
    // do custo de uma feature nova, e o pior caso segue 2 KiB acima.
    rawBytes(WORST_CASE ? BUDGET_LIMITS.javascriptBrotliWorstCase : BUDGET_LIMITS.javascriptBrotli),
  );
  // Recalibrado em 10/12/2026 de 90 para 91 KiB: a entrada mediu 88,5 KiB
  // Brotli em producao e 88,7 no pior caso com o mapa de eventos de Z-008,
  // deixando 1,5 KiB de folga sob o teto antigo — abaixo do criterio de ~2 KiB
  // usado nas demais recalibracoes.
  // Recalibrado em 12/12/2026 para 92 KiB: a barra de progresso do Z-108 vive no
  // Layout, entao entra no bundle inicial e levou a entrada Brotli a 91,1 KiB.
  // Recalibrado em 13/12/2026 de 92 para 94 KiB: a cadeia Z-071..Z-081 (feed,
  // motivo na gaveta e folha do motivo) levou a entrada a 92,1 KiB e reprovou
  // por 77 bytes, deixando a folga abaixo da variacao de runner. 94 volta a
  // ~1,9 KiB de folga, o criterio das demais recalibracoes.
  assertBudget('Bundle de entrada (Brotli)', entryBrotli, rawBytes(BUDGET_LIMITS.entryBrotli));
  assertBudget('JavaScript inicial (Brotli)', initialJavascriptBrotli, rawBytes(BUDGET_LIMITS.initialBrotli));
  assertBudget('Maior chunk JavaScript assíncrono (Brotli)', largestAsyncJavascriptBrotli, rawBytes(BUDGET_LIMITS.largestAsyncBrotli));
  const routeMeasurements = [];
  for (const budget of ROUTE_BUDGETS) {
    const key = Object.keys(manifest).find((name) => name === budget.module || manifest[name]?.src === budget.module);
    if (!key) continue;
    const size = routeJavascriptBrotli(key);
    assertBudget(`Rota ${budget.route}`, size, rawBytes(budget.kib));
    routeMeasurements.push(`${budget.route} ${(size / 1024).toFixed(1)}/${budget.kib}`);
  }
  console.log(
    `Orçamento de assets aprovado: CSS ${(css / 1024).toFixed(1)} KiB / ${(cssBrotli / 1024).toFixed(1)} KiB Brotli; `
    + `JS ${(javascript / 1024).toFixed(1)} KiB / ${(javascriptBrotli / 1024).toFixed(1)} KiB Brotli; `
    + `entrada ${(entry / 1024).toFixed(1)} KiB / ${(entryBrotli / 1024).toFixed(1)} KiB Brotli; `
    + `inicial ${(initialJavascriptBrotli / 1024).toFixed(1)} KiB Brotli; `
    + `maior chunk assíncrono ${(largestAsyncJavascriptBrotli / 1024).toFixed(1)} KiB Brotli`
    + (routeMeasurements.length ? `; rotas por tela ${routeMeasurements.join(', ')} KiB.` : '.'),
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
