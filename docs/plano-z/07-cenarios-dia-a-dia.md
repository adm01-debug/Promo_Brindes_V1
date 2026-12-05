## 9. Simulação exaustiva de cenários do dia a dia (revisão 2, 02/12/2026)

Como ler: cada linha é uma situação concreta jogada contra o plano v2. **OK** = o plano já responde; **RISCO** = responde, mas com fragilidade anotada; **GAP** = não respondia e ganhou correção (coluna "ajuste" cita a etapa alterada na v3). Personas: V = visitante (analista), C = chefe/aprovador, S = vendedor, M = marketing/conteúdo, R = recebedor do kit, A = agente executor, D = dono, B = robô/crawler.

### 9.1 Chegada no site

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| A01 | V chega do Google direto em `/produto/x` no celular e volta para a home | OK (home = feed; posição não importa) | — |
| A02 | V recebe link de seleção compartilhada de um colega e nunca viu o site | GAP: página compartilhada não convidava a montar a própria | Z-206, Z-189: CTA "monte a sua" para feed/quiz em toda página por token |
| A03 | V abre o link dentro do app do Instagram/TikTok/LinkedIn (webview) | RISCO: Web Share ausente, armazenamento às vezes bloqueado | Z-054: fallback copiar link e "abrir no navegador"; Z-013: falha de armazenamento não quebra a tela |
| A04 | B (GPTBot) lê `/produto/x` | OK (Z-021) | — |
| A05 | V chega no desktop | OK (nada muda) | — |
| A06 | V em tablet 800 px | OK (recebe desktop; toque funciona) | — |
| A07 | V com JavaScript desligado | OK (Z-021/Z-026) | — |
| A08 | V em 2G ou offline | OK (Z-079) | — |
| A09 | V busca "brinde corporativo preço" | RISCO: sem ZD-03 não há preço; página responde com faixa de quantidade e CTA | — |
| A10 | V com leitor de tela entra no feed | OK (Z-076) | — |
| A11 | V entra direto em `/quiz` por link | OK | — |
| A12 | V abre `/campanha/<token>` expirado ou adulterado | GAP: 404 seco | Z-093: 404 amigável com "monte a sua campanha" |
| A13 | V volta no mesmo dia | OK (`session_start` por sessão) | — |
| A14 | V quer a versão clássica no celular | OK (Z-080) | — |
| A15 | V chega às 23h e manda WhatsApp | GAP: confirmação automática não dizia que está fora do horário | Z-221: mensagem muda fora do horário (D12) |
| A16 | V chega pelo QR da caixa | OK (Z-290) | — |
| A17 | C chega por e-mail do vendedor com link de aprovação | OK (Z-206) | — |
| A18 | B indexa `/revista/<token>` | OK (`noindex`) | — |
| A19 | V com modo escuro do sistema | GAP: feed claro sobre vídeo cansa; geração espera escuro | Z-033/Z-051: feed respeita `prefers-color-scheme` (só nas rotas de feed, por variáveis CSS) |
| A20 | V com fonte do sistema grande ou zoom 200% | GAP: item de `100dvh` pode cortar texto | Z-076: teste a 200% e fonte grande; texto rola dentro do item |
| A21 | V com economia de dados ligada | GAP | Z-067: respeita `prefers-reduced-data`/`Save-Data`: sem autoplay, só poster |
| A22 | V em outro idioma | OK (site em PT-BR) | — |
| A23 | V chega por anúncio pago com UTM | OK (`share_landing` cobre origem; UTM crua não é lida) | — |
| A24 | V chega de Reels com `?o=reels` | OK (Z-292) | — |
| A25 | V chega em `/catalogo?busca=caneca` por link antigo | OK (URL preservada, Z-060) | — |

### 9.2 Feed e catálogo no celular

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| B01 | V rola 50 itens em 20 s | OK (virtualização, 2 vídeos em memória) | — |
| B02 | V salva 60 itens | RISCO: limite da gaveta não estava escrito | Z-054: limite da seleção = o que `quoteCartReducer` já impõe; mensagem clara ao atingir |
| B03 | V gira o celular (paisagem) | GAP: item de tela cheia em paisagem fica inútil | Z-051: layout paisagem (mídia à esquerda, texto à direita); spec no projeto `mobile-landscape-chromium` |
| B04 | V volta do produto para o feed | OK (posição restaurada) | — |
| B05 | Catálogo indisponível | OK (Z-079) | — |
| B06 | Produto sem foto | OK (filtrado) | — |
| B07 | Foto 404 no meio do feed | GAP | Z-069: `onerror` mostra placeholder e registra em `clientObservability` |
| B08 | Vídeo falha ao carregar | GAP | Z-067: erro → poster fixo com rótulo, sem spinner infinito |
| B09 | Som ligado em um item vaza para o próximo | OK (Z-071) | — |
| B10 | V arrasta para cima no feed esperando "abrir" | RISCO: no feed, cima = rolar; abrir é por toque | Z-054: deixar explícito que gesto de abrir só existe no swipe; no feed, toque e botão |
| B11 | Filtro sem resultado | OK (Z-064) | — |
| B12 | Busca com erro de digitação | OK (Z-064 sugere parecidos) | — |
| B13 | V busca pelo código do produto | GAP: busca do feed falava só de intenção | Z-063: código do produto continua aceito (comportamento atual) |
| B14 | V quer preço no card | RISCO (ZD-03); card mostra "pedir orçamento" | — |
| B15 | Compartilhar no iOS, Android, desktop | OK (Web Share + fallback) | — |
| B16 | V chega ao fim real do catálogo filtrado | OK (Z-065) | — |
| B17 | V só olha garrafas por 2 min | OK (teto de 40% de parecidos) | — |
| B18 | Duas abas abertas | OK (sessão por aba; seleção compartilhada entre abas) | — |
| B19 | V apaga dados locais no meio | OK (`personalDataReset`) | — |
| B20 | V respondeu "evento" no item pergunta e quer trocar | GAP | Z-058: chip "campanha: evento · trocar" fixo no topo do feed |
| B21 | V já logado vê item "conta" convidando a criar conta | GAP | Z-052: item "conta" some quando autenticado |
| B22 | Barra inferior do Safari iOS cobre a barra do feed | RISCO | Z-077: validar em WebKit com viewport mobile (`desktop-webkit` + viewport) e `env(safe-area-inset-bottom)` |
| B23 | iOS em modo de baixa energia bloqueia autoplay | GAP | Z-067: trata rejeição de `play()` → mostra botão reproduzir |
| B24 | CPU lenta | OK (virtualização, budget) | — |
| B25 | Bloqueador de anúncios derruba o analytics | RISCO conhecido; mesma perda na linha de base | — |
| B26 | V toca "montar" num item kit | OK (Z-059) | — |
| B27 | V abre o feed com 0 curados cadastrados (fase 1 antes do conteúdo) | OK (feed segue com `featured` e catálogo; flag só liga com lote 1) | — |
| B28 | V usa teclado físico (tablet com teclado) | OK (setas/PageDown) | — |
| B29 | V faz pull-to-refresh | OK (reinicia; posição por sessão) | — |
| B30 | V abre o site em Chrome 90 (Android antigo) | GAP: `100dvh` sem suporte | Z-051: fallback `100vh` + ajuste por JS quando `dvh` não existe |

### 9.3 Quiz, resultado e cartão

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| C01 | V pula o quiz | OK | — |
| C02 | V volta para mudar a resposta 2 | OK | — |
| C03 | V fecha o site no meio do quiz | GAP | Z-089: respostas em `localStore`; ao voltar, "continuar de onde parou" |
| C04 | V acha o nome do resultado ridículo | GAP: só o teste com analistas corrigia | Z-090: nome editável pela pessoa antes de compartilhar |
| C05 | V compartilha sem nome de empresa | OK (padrão) | — |
| C06 | Nome da empresa com acentos, emoji ou 60 caracteres | GAP | Z-092: fonte com acentos testada; emoji removido; limite 40 caracteres com corte |
| C07 | Alguém gera cartão com palavrão ou ofensa usando a marca da Promo | GAP sério | Z-092/Z-093: lista de termos bloqueados em `shared/`, sem URLs no texto, assinatura só via `api/campaign-token.ts`; cartão traz "feito no site da Promo" discreto |
| C08 | Token adulterado | OK (404) | — |
| C09 | C abre o resultado no desktop | OK | — |
| C10 | WhatsApp mostra preview antigo | OK (URL muda com o token) | — |
| C11 | Quiz no desktop | OK (`CampaignFinder`) | — |
| C12 | V responde "ainda não sei" em tudo | GAP | Z-090: resultado padrão "Explorar com calma" com 6 produtos variados |
| C13 | Verba baixa para a quantidade (R$ 500 / 1.000 pessoas) | GAP (quando ZD-03) | Z-155: mensagem honesta "com essa verba por pessoa, o caminho é X" sem bloquear |
| C14 | Prazo no passado | OK (validação existente) | — |
| C15 | Prazo de 3 dias | OK (D13) | — |
| C16 | V muda o resultado depois de compartilhar | OK (link antigo mostra o antigo; sem estado) | — |
| C17 | V logado faz o quiz | OK (Z-238) | — |
| C18 | V faz o quiz em outro aparelho | OK (não sincroniza, D17; "mandar para mim") | — |
| C19 | Teclado virtual abre no campo nome e esconde o botão | GAP | Z-089: layout com teclado aberto testado; botão acima do teclado |
| C20 | V responde o quiz 5 vezes para "ganhar" outro resultado | OK (sem recompensa; nada a ganhar) | — |
| C21 | Card baixado em stories mostra marca da Promo grande demais | OK (discreta por mockup Z-037) | — |
| C22 | V quer mandar o resultado por e-mail | OK (copiar link) | — |
| C23 | Resultado sugere 6 produtos e 2 saíram do catálogo | OK (filtro em runtime, Z-141) | — |
| C24 | Analytics do quiz com valor de resposta | OK (nunca enviado) | — |
| C25 | V com leitor de tela no quiz | OK (uma pergunta por tela, botões) | — |

### 9.4 Swipe, duelo e índice de uso

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| D01 | V descarta as 8 cartas | GAP | Z-115: zero salvas → "nada te convenceu? conte o que procura" (ideia/contato), sem resultado forçado |
| D02 | V errou o gesto e quer desfazer | GAP | Z-112: botão "desfazer" para a última carta |
| D03 | Filtro deixa menos de 8 cartas | GAP | Z-112: completa com curados sem filtro e avisa |
| D04 | Carta repetida | OK (dedupe) | — |
| D05 | Swipe com VoiceOver | OK (botões) | — |
| D06 | Toque acidental vira swipe | OK (limiar) | — |
| D07 | Duelo entre produtos sem índice | OK (empate possível) | — |
| D08 | S discorda do índice de um produto | OK (fonte visível; override por SKU em `content`) | — |
| D09 | Índice chama o produto escolhido de "risco de gaveta" na frente do chefe | RISCO de tom | Z-122: vocabulário "vive na rotina / precisa de contexto", nunca "vai pra gaveta" na aprovação |
| D10 | Índice por cor só (daltonismo) | GAP | Z-124: ícone + texto, nunca só cor |
| D11 | V salva com motivo e muda de ideia | OK (editar na gaveta) | — |
| D12 | 40 curados sem variedade de categoria | RISCO: estilo revelado sempre igual | Z-115: se menos de 3 categorias nos salvos, resultado fala de uso, não de estilo |
| D13 | Duelo compartilhado | OK (não há; leva à seleção) | — |
| D14 | Swipe em desktop com mouse | OK (use-gesture cobre) | — |
| D15 | V quer rever uma carta descartada | OK (desfazer + catálogo) | — |

### 9.5 Página de produto e camadas

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| E01 | Produto curado ainda sem vídeo | OK (fotos) | — |
| E02 | Vídeo gravado em paisagem por engano | GAP | Z-143: pipeline recusa proporção diferente de 9:16 |
| E03 | Vídeo mostra cor azul; cliente quer vermelho | RISCO | Z-145: legenda "cor mostrada: azul; outras cores na ficha" |
| E04 | Técnica da view não existe para o material | OK (view é a fonte; fallback manual) | — |
| E05 | Prazo cai em feriado | OK (Z-158) | — |
| E06 | "Combina com" aponta para SKU retirado | GAP | Z-160: filtro em runtime + aviso no validador |
| E07 | V pergunta "quanto custa" | OK (CTA orçamento/WhatsApp; ZD-03) | — |
| E08 | Mínimo 500, V quer 50 | GAP: nada filtrava por quantidade | Z-091: filtro "mínimo até a minha quantidade" usando `productLimits` quando o quiz informou quantidade |
| E09 | "Ver com minha marca" em garrafa (curva) | OK (aviso, fase 3) | — |
| E10 | Promo Gifts troca a foto principal e a área do logo fica deslocada | GAP | Z-162: `areaLogo.fotoHash`; validador avisa quando a foto mudou e desliga o mockup daquele SKU |
| E11 | Foto "na vida real" com logo de cliente | OK (D15) | — |
| E12 | Som original alto demais | GAP | Z-143: normalização de volume (`loudnorm`) |
| E13 | Pessoa aparece no vídeo | GAP LGPD | Z-142: termo de uso de imagem assinado por quem aparece; guardado com o conteúdo |
| E14 | Texto da IA diz "resistente a quedas" | OK (`claims:check`) | — |
| E15 | Produto duplicado como variantes | OK (decisão D16) | — |
| E16 | Produto com 12 fotos | OK (galeria atual) | — |
| E17 | V pede amostra | GAP de negócio | Z-219: chip "quero uma amostra" na mensagem pré-preenchida (sem promessa de gratuidade) |
| E18 | Camada "vida do brinde" contradiz a ficha técnica | RISCO | Z-151: revisão humana confere contra a ficha antes do commit |
| E19 | Página de produto sem JS | OK (Z-021) | — |
| E20 | V compartilha produto | OK (OG existente) | — |

### 9.6 Kit e caixa

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| F01 | Nenhuma caixa cadastrada comporta o kit | GAP | Z-173: "nenhuma caixa padrão serve: nosso time monta a embalagem" + sugestão de dividir em dois kits |
| F02 | Itens sem dimensão | OK | — |
| F03 | Mensagem com emoji | OK | — |
| F04 | Kit com 12 itens: abertura longa | OK (4 s no total) | — |
| F05 | V altera o kit depois de compartilhar | RISCO: depende se a seleção compartilhada é instantâneo ou viva | Z-176: conferir contrato; se for viva, avisar "o link mostra a versão atual" |
| F06 | Frase ofensiva ou injeção no kit por IA | OK (guard Z-269 vale para `api/kit-ai.ts`) | — |
| F07 | IA pede produto fora dos 40 | OK (mapeado para categoria) | — |
| F08 | Kit de fim de ano pedido em 20/12 | OK (D13 alerta sem bloquear) | — |
| F09 | Kit com 1 item | OK | — |
| F10 | 100 kits × múltiplos | OK (`minimumKitQuantity`) | — |
| F11 | QR impresso, kit alterado depois | OK (token estável) | — |
| F12 | Caixa sai de linha | OK (`content/caixas.json`) | — |
| F13 | Caixa isométrica com item muito grande (mala) | OK (indicador "não cabe") | — |
| F14 | V quer caixa personalizada (arte própria) | GAP | Z-174: campo "quero embalagem personalizada" vai no briefing como texto |
| F15 | Abertura com movimento reduzido | OK | — |

### 9.7 Revista e aprovação (o chefe)

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| G01 | C abre no e-mail corporativo que bloqueia imagens | OK (link; imagens no site) | — |
| G02 | C imprime | OK | — |
| G03 | C quer mudar quantidades | OK ("pedir ajuste") | — |
| G04 | Quem aprova não é quem compra (compras) | OK (Z-214 para qualquer um com o link) | — |
| G05 | C responde no WhatsApp e V precisa registrar | OK (v1 manual) | — |
| G06 | Link expira antes da reunião | OK (S14) | — |
| G07 | Revista com 1 item | GAP: modelos não testados com 1 | Z-187: testes com 1, 2, 7 e 40 itens |
| G08 | Revista com 40 itens | OK | — |
| G09 | C no desktop sem toque | OK | — |
| G10 | V revoga a seleção | OK (página de revogada existente) | — |
| G11 | V sobe logo que não é da empresa dele | GAP | Z-194/Z-240: declaração "tenho direito de usar esta marca" no consentimento |
| G12 | Modo apresentação em TV | OK | — |
| G13 | C pede PDF por e-mail | OK (imprimir → PDF) | — |
| G14 | V quer reordenar itens da revista | GAP | Z-193: reordenar na seleção (mover para cima/baixo; `dnd-kit` já previsto) |
| G15 | C comenta item a item | OK (fora, D17/ZD-08) | — |
| G16 | C vê preço | OK (não vê; ZD-03) | — |
| G17 | V posta a revista no LinkedIn | OK (OG da capa; `noindex` não impede preview) | — |
| G18 | Link de aprovação vaza para concorrente | OK (revogável) | — |
| G19 | Nome da campanha ofensivo na capa | OK após C07 (mesma lista bloqueada) | — |
| G20 | C abre "apresentar" no celular e gira | OK | — |
| G21 | V escolhe modelo e troca depois | OK (escolha local) | — |
| G22 | Revista com produto que saiu do catálogo | OK (some; capa recalcula) | — |
| G23 | C toca "aprovo" sem WhatsApp instalado (desktop) | GAP | Z-213: fallback "copiar mensagem de aprovação" |
| G24 | V quer esconder um item da revista sem tirar da seleção | GAP | Z-193: ocultar item na revista (flag local) |
| G25 | Chefe de outra empresa (agência) aprova em nome do cliente final | OK (link público) | — |

### 9.8 Conversa, vendedor e briefing

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| H01 | S recebe `contact.notes` compacto | OK (Z-223 roteiro) | — |
| H02 | V prefere e-mail | OK (canal existente) | — |
| H03 | S de férias | fora do site (Promo Champions) | — |
| H04 | V manda WhatsApp fora do horário | GAP | ver A15 |
| H05 | Telefone inválido | OK (D6) | — |
| H06 | V não quer dar telefone | OK (D6 por canal) | — |
| H07 | Spam | OK (D9) | — |
| H08 | V envia dois briefings iguais | RISCO | Z-224: aviso "você enviou um briefing parecido há N minutos" (sem bloquear) |
| H09 | Confirmação automática sem consentimento | OK (só com opt-in) | — |
| H10 | Evolution API fora | OK (fila e watchdog existentes) | — |
| H11 | S quer abrir a revista do cliente | GAP | Z-224: link da seleção/revista entra no `contact.notes` |
| H12 | SLA estourado | OK (alerta existente) | — |
| H13 | C aprova mas S não fica sabendo | OK (v1: V reenvia; v2 ZD-08) | — |
| H14 | V pergunta preço no WhatsApp antes do orçamento | OK (S) | — |
| H15 | V manda 10 mensagens pré-preenchidas iguais | OK (é o WhatsApp dele) | — |
| H16 | Mensagem pré-preenchida passa de 2.000 caracteres | GAP | Z-219: limite de 8 itens e corte com "…(mais N itens no link)" |
| H17 | S responde em tom diferente do site | RISCO | Z-223: roteiro com 5 frases-modelo no guia de voz |
| H18 | V quer falar com a mesma pessoa de antes | OK (conta mostra histórico) | — |
| H19 | Briefing chega com nome da campanha mas sem itens | OK (contrato exige itens) | — |
| H20 | S não vê o bloco novo no Promo Champions | RISCO (dono do Promo Champions) | Z-224: pedido registrado; até lá o bloco vai no texto livre, que já aparece |

### 9.9 Conta, estúdio, marca e mockup

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| I01 | V pede link por e-mail e abre em outro navegador (app de e-mail) | GAP: estado local fica no navegador antigo | Z-238: tela "não encontrei sua seleção neste navegador" com "mandar para mim" (Z-098) |
| I02 | Código por e-mail | OK | — |
| I03 | Google não configurado | OK (botão some) | — |
| I04 | Logo SVG com script embutido | GAP de segurança | Z-240: SVG rasterizado em canvas no navegador; nunca armazenado cru |
| I05 | Logo de 20 MB | OK (limite 2 MB; redimensiona) | — |
| I06 | Logo com fundo colorido | OK (manter fundo; desfazer) | — |
| I07 | Duas contas da mesma empresa | OK (fase 3) | — |
| I08 | Apagar conta | OK (Z-253) | — |
| I09 | Exportar dados | OK (Z-253) | — |
| I10 | Cores de baixo contraste | OK (aviso) | — |
| I11 | Mockup salvo de produto que saiu do catálogo | GAP | Z-247: galeria marca "produto indisponível" e mantém a imagem |
| I12 | Usuário cria 5.000 mockups | GAP de abuso | Z-239: limites por conta (50 mockups, 20 revistas, 20 kits) com mensagem |
| I13 | 10.000 contas falsas | OK (limites do Supabase + RPC) | — |
| I14 | Sessão expira no meio do mockup | OK (estado local) | — |
| I15 | Logado no desktop e no celular | OK (conta) | — |
| I16 | V troca o logo | GAP | Z-247: mockups antigos guardam o logo antigo; botão "refazer com o logo novo" |
| I17 | CNPJ inválido ou API fora | OK (campos manuais) | — |
| I18 | Data de momento no passado | OK (validação) | — |
| I19 | Lembrete automático sem opt-in | OK (só opt-in) | — |
| I20 | Logo anônimo não cabe no `localStorage` (5 MB) | GAP | Z-013/Z-240: logo anônimo em IndexedDB ou URL de objeto da sessão, nunca em `localStorage` |
| I21 | Retirada de consentimento (MG6) com estúdio | GAP | Z-253: retirar consentimento apaga logo e mockups |
| I22 | V quer baixar todos os mockups | OK (um a um) | — |
| I23 | Kit de marca sem logo (só nome e cores) | OK | — |
| I24 | Conta com e-mail pessoal | OK | — |
| I25 | Mockup em produto com área marcada mas foto trocada | OK após E10 | — |

### 9.10 "Me dá uma ideia"

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| J01 | Pedido em inglês ou espanhol | GAP | Z-268: responde sempre em PT-BR |
| J02 | Pedido com CPF ou e-mail no texto | OK (log sem texto; prompt ignora) | — |
| J03 | Pedido ofensivo | OK (guard) | — |
| J04 | Pedido fora de escopo ("me ajuda com a planilha") | GAP | Z-268: "só sei de brindes e campanhas" + saída para o quiz |
| J05 | Provedor fora | OK (503 honesto) | — |
| J06 | Resposta demora 15 s | GAP | Z-270: estado "pensando, leva uns 10 s" com cancelar |
| J07 | V gasta os 10 pedidos | OK | — |
| J08 | Teto diário às 9h | OK (mensagem) | — |
| J09 | IA sugere SKU fora dos 40 | OK (código restringe) | — |
| J10 | IA cita cliente real ("como fizemos para X") | GAP | Z-269: nomes de clientes só da lista autorizada (D15); qualquer outro é removido |
| J11 | IA usa gíria | OK (guia + teste) | — |
| J12 | Verba em dólar | OK (parse) | — |
| J13 | Injeção via nome da campanha | OK (saneado) | — |
| J14 | Bot dispara 100 mil pedidos | GAP | Z-275: limite por IP + sessão; Turnstile (Cloudflare, grátis) como decisão se houver abuso (CSP) |
| J15 | V combina dois caminhos contraditórios | OK (nome e frase novos; a pessoa edita) | — |
| J16 | IA repete a mesma ideia para todo mundo | RISCO | Z-276: revisão semanal mede diversidade; temperatura ajustada |
| J17 | Chave de IA no Preview da Vercel | GAP | Z-275: chave separada para Preview com teto baixo |
| J18 | V quer salvar a ideia sem conta | OK (`localStore`) | — |
| J19 | V pede "o mais barato" | OK (sem ZD-03 responde sem preço; com, por faixa) | — |
| J20 | IA inventa técnica inexistente | OK (técnicas vêm do conhecimento, Z-266) | — |

### 9.11 Tendências, presente e prova social

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| K01 | Fonte do cartão morre (404) | GAP | Z-284: verificação mensal de links; cartão com fonte morta some |
| K02 | Cartão expira no dia do evento | OK (`expiraEm`) | — |
| K03 | 500 pessoas escaneiam o QR num evento | GAP | Z-290: cache de 5 min na CDN; página estática por token |
| K04 | R manda foto com outras pessoas | GAP LGPD | Z-290: texto "ao enviar você confirma que as pessoas na foto autorizam" |
| K05 | QR impresso pequeno demais | GAP | Z-290: teste de leitura a 2 cm; nível de correção M |
| K06 | Setor com menos de 5 pedidos | OK (oculto) | — |
| K07 | Nenhuma novidade em 14 dias | GAP | Z-287: bloco some; nunca "sem novidades" |
| K08 | Foto de fornecedor no Reels | RISCO | Z-285: só mídia própria da Promo |
| K09 | Cartão de tendência sobre concorrente | OK (sem nome de concorrente; guia) | — |
| K10 | R quer comprar o mesmo kit | OK ("quero um para o meu time") | — |

### 9.12 Operação de conteúdo e marketing

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| L01 | M edita JSON errado | OK (validador na PR) | — |
| L02 | M não usa Git | GAP | Z-004: planilha padrão (CSV) + `scripts/content/import-sheet.mjs`; o agente abre a PR |
| L03 | Vídeo em 4K | OK (pipeline) | — |
| L04 | Quem grava sai de férias | OK (S4) | — |
| L05 | Produto muda de fornecedor | OK após E10 | — |
| L06 | SKU dos 40 não está na view | OK (aviso; escolhe outro) | — |
| L07 | PR de conteúdo parada 2 semanas | GAP | Z-284: SLA de revisão de 2 dias úteis; agente lembra no relatório |
| L08 | Duas PRs mexem no mesmo SKU | OK (uma PR por lote) | — |
| L09 | Rotação de credencial do R2 | OK (env) | — |
| L10 | Mídia apagada do R2 | OK (HEAD no validador) | — |
| L11 | `ffmpeg` não existe onde o script roda | GAP | Z-143: roda no PC de quem grava ou no container com `ffmpeg` instalado; `README` diz como |
| L12 | M quer trocar a ordem dos 40 | OK (`curados.json`) | — |

### 9.13 Execução por agentes, CI e deploy

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| M01 | `npm run check` completo demora | OK (só o tocado durante; completo no CI) | — |
| M02 | Agente esquece o marcador | OK (índice mostra "sem evidência") | — |
| M03 | Dois agentes no `vercel.json` | OK (regra de paralelismo) | — |
| M04 | E2E instável | OK (`RELATORIO_CI.md`) | — |
| M05 | Merge do dono aplica migration sozinho (`release.yml`) | OK (dry-run antes) | — |
| M06 | Preview da Vercel sem variáveis do catálogo | RISCO | Z-082: conferir ambiente Preview antes do teste com analistas |
| M07 | Agente fica sem contexto no meio do lote | OK (`PLANO_Z_PROGRESSO.md`) | — |
| M08 | Dois agentes pegam o mesmo lote | GAP | Z-002: marcar "em execução · sessão X" antes de abrir a branch |
| M09 | Dependabot sobe React e quebra o vendor | OK (CI) | — |
| M10 | Codemod `pg-` não pega `cn('a', cond && 'b')` | GAP | Z-027: codemod cobre `cn()`, template literal e `clsx`; fixture com os três |
| M11 | E2E precisa do catálogo real | RISCO | Z-081: fixtures com 12 produtos; rede só no smoke |
| M12 | Chave de IA em Preview | ver J17 | — |
| M13 | Nome de branch repetido | OK (carimbo de hora) | — |
| M14 | Dono aprova mockup por áudio no WhatsApp | OK (precisa de texto citado; agente pede por escrito) | — |
| M15 | PR sem evidência | OK (template) | — |
| M16 | Função edge e `functions.maxDuration` no mesmo arquivo | OK (3.3) | — |
| M17 | `content.generated.json` não entra na função | OK (`includeFiles`) | — |
| M18 | Agente roda em sessão de nuvem sem `graphify` | OK (hook instala) | — |
| M19 | Smoke de deploy falha por CSP | OK (reverter PR) | — |
| M20 | Flag ligada por engano em Preview | OK (flags por ambiente) | — |

### 9.14 Dados, LGPD, segurança e abuso

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| N01 | `localStorage` cheio | ver I20 | — |
| N02 | Token de seleção adivinhado | OK (tokens existentes) | — |
| N03 | SSRF pelo OG | OK (só SKUs e texto) | — |
| N04 | Página do presente vaza motivos | OK (filtrada) | — |
| N05 | XSS pelo nome da campanha | OK (React escapa; satori é texto) | — |
| N06 | CSRF em `api/customer-*` | OK (JWT) | — |
| N07 | Rotação de IP contra o limite | ver J14 | — |
| N08 | Aviso de privacidade atrasado | OK (Z-254 antes da flag) | — |
| N09 | Apagamento esquece o bucket | OK (Z-253) | — |
| N10 | Menor de idade usando o site | OK (nada inferido; B2B) | — |
| N11 | Clarity grava teclado | OK (máscara) | — |
| N12 | Propriedade de analytics com texto livre | OK (teste) | — |
| N13 | `share_landing` com origem inventada | OK (enum) | — |
| N14 | Chave pública do catálogo no CI | OK (pública) | — |
| N15 | Vídeo não lançado exposto no R2 | OK (nome com hash) | — |
| N16 | Marca de terceiro no logo | ver G11 | — |
| N17 | Força bruta no código por e-mail | OK (Supabase) | — |
| N18 | Token vaza pelo referrer | OK (`Referrer-Policy`) | — |
| N19 | Agente commita `.env` | OK (`env:example:check`, `.gitignore`) | — |
| N20 | Logs da IA com texto do cliente | OK (só faixas e SKUs) | — |

### 9.15 Negócio

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| P01 | V quer 20, mínimo 100 | OK (ver E08) | — |
| P02 | Prazo impossível | GAP de tom | Z-159: informar, nunca bloquear; "nosso time confirma o que dá para fazer" |
| P03 | Orçamento vira pedido fora do site | OK (Promo Champions) | — |
| P04 | Produto esgotado | OK (sem escassez; decisão existente) | — |
| P05 | Concorrente copia a curadoria | OK (público) | — |
| P06 | Cliente grande quer catálogo do vendedor | OK (fase 2) | — |
| P07 | Natal | OK (tendências + calendário) | — |
| P08 | Frete para outro estado | OK (fase 2) | — |
| P09 | Sem resposta em 48 h | OK (alerta) | — |
| P10 | V pede brinde "sustentável" | OK (só com prova; limite) | — |
| P11 | V quer brinde exclusivo (criação) | RISCO: fora do plano (Promo Design) | Z-270: caminho "criar algo exclusivo" leva ao contato com contexto |
| P12 | Agência compra para cliente final | OK (link público, logo do cliente final no kit de marca) | — |

Totais desta rodada: 294 cenários; 66 marcados como GAP e corrigidos na v3 (todos em etapas existentes; a contagem de 300 não muda), mais os riscos anotados nas próprias etapas.
