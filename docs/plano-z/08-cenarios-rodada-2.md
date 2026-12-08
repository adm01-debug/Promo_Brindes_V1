## 10. Simulação exaustiva, rodada 2 (tempo, carga, jornadas, adversários, erros humanos, reversão, equipe, dispositivos, métricas, pré-mortem)

Mesma leitura da seção 9. Premissas conferidas no repo antes desta rodada: `MAX_QUOTE_ITEMS` existe e o reducer **ignora em silêncio** o item além do limite; a seleção compartilhada é um **instantâneo de referências** criado na hora de compartilhar (`create_site_shared_selection(p_items)`, com `expiresAt`), não aceita campos livres (nome da campanha, motivos) e, ao ser aberta, **substitui** a seleção de quem abre (há "Manter minha seleção"); o rascunho de briefing vive 24 h na aba (`QUOTE_DRAFT_RETENTION_LABEL` aparece na tela); os projetos Playwright `tablet-chromium` e `mobile-landscape-chromium` só rodam `e2e/viewports.spec.ts`.

### 10.1 Tempo e sazonalidade

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| Q01 | Dia 1 com o feed ligado e só 12 cartões de tendência | OK | — |
| Q02 | Semana 4: 16 cartões | OK | — |
| Q03 | Dezembro: todo mundo quer Natal e o feed não avisa até quando dá para pedir | GAP | Z-056: item automático "para chegar até <data comemorativa próxima>, peça até <data>" quando houver prazo (Z-158) |
| Q04 | Janeiro parado | OK | — |
| Q05 | Black Friday | OK (sem urgência falsa; B2B) | — |
| Q06 | Dia do Cliente, festa junina, Dia da Secretária | OK (calendário) | — |
| Q07 | Feriado prolongado e SLA de resposta | GAP | Z-222: SLA em dias úteis com o calendário de feriados do site |
| Q08 | Cliente no Acre (fuso -5) | RISCO pequeno | Z-226: `.ics` com `TZID=America/Sao_Paulo` explícito |
| Q09 | Carnaval: produção para e o prazo não sabe | OK (feriados móveis em Z-227, atualizados por ano) | — |
| Q10 | Tendência sazonal (Natal) expira e deveria voltar no ano seguinte | GAP | Z-281: `recorrente: { mes, dia }` reativa o cartão todo ano, com revisão da fonte |
| Q11 | Vira o ano sem `content/datas/<ano+1>.json` | GAP | Z-227: validador avisa 60 dias antes do fim do ano |
| Q12 | Linha de base em dezembro (pico) comparada com fevereiro (vale) | GAP sério de método | Z-014/Z-293: comparar **taxas** (briefing por visita, conclusão por início), nunca volumes; anotar sazonalidade; quando possível, mesmo período do ano anterior |
| Q13 | Flag ligada sexta à noite | GAP | Z-007: flags só mudam de terça a quinta, de manhã, com alguém olhando o smoke e o `/api/health` por 60 min |
| Q14 | Campanha de e-mail do comercial no mesmo dia do lançamento | OK (pico pequeno) | — |
| Q15 | Cartão sobre evento que já acabou | OK (`expiraEm`) | — |
| Q16 | Chefe aprova em 23/12; pedido só em janeiro | OK (prazo honesto) | — |
| Q17 | Teto da IA acaba no dia 10 do mês | OK (alerta a 80%, dono decide) | — |
| Q18 | Mês 6: parte dos 40 saiu de linha | GAP | Z-284: relatório mensal de conteúdo órfão (SKU fora da view, foto trocada, link morto) |
| Q19 | Ano 2: pesquisa ASI 2026 envelhece | GAP | Z-121: fonte com data; revisão anual marcada no runbook (Z-299) |
| Q20 | Horário de verão | OK (Brasil não tem desde 2019; fuso fixo) | — |

### 10.2 Carga e incidentes

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| R01 | Post viral: 50 mil visitas em 1 h batendo no BD Gold pelo navegador | RISCO | Z-056: os 10 primeiros itens do feed vêm do HTML/índice gerado no build (Z-022), não do banco; só a rolagem consulta o catálogo; conferir limites de conexão do projeto BD Gold com o dono do Promo Gifts (ZD-09) |
| R02 | BD Gold fora | OK (Z-079; shell de emergência da ficha) | — |
| R03 | Banco do site fora | OK (rascunho local; mensagem) | — |
| R04 | Proxy de mídia ou R2 fora | OK (poster/placeholder) | — |
| R05 | Incidente da Vercel | fora do alcance | — |
| R06 | Provedor de IA fora | OK (503) | — |
| R07 | Evolution API fora | OK (fila) | — |
| R08 | OG demora e o WhatsApp desiste | OK (< 1 s, cache) | — |
| R09 | Bot pede 1.000 OG por minuto | GAP | Z-092: cache por token na CDN e limite por IP; token inválido nem renderiza |
| R10 | Pico estoura eventos do analytics | OK (custo pequeno no Pro) | — |
| R11 | 500 leituras de QR no evento | OK (cache) | — |
| R12 | Webinar: 200 pessoas pedem link por e-mail e o Supabase limita | GAP | Z-236: mensagem "já enviamos um link; procure na caixa de entrada" em vez de erro técnico |
| R13 | Troca de domínio (D14) | OK (smoke) | — |
| R14 | Vazamento de memória após 30 min no feed | OK (teste de 200 itens) | — |
| R15 | iOS apaga IndexedDB após 7 dias sem uso | GAP | Z-013: logo some → "envie o logo de novo", sem erro |
| R16 | `content.generated.json` grande | OK | — |
| R17 | Runners do CI ocupados | OK | — |
| R18 | Limites do Cloudflare Images | OK (ZD-05) | — |
| R19 | Latência da edge para o Brasil | OK | — |
| R20 | Projeto Supabase do site pausado (plano Free) | OK (D19 já tratou) | — |

### 10.3 Jornadas de vários dias

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| S01 | Seg: quiz no celular; ter: "mandar para mim" no desktop; qua: revista; qui: chefe aprova; sex: briefing | GAP: a seleção compartilhada só carrega referências; o resultado do quiz se perdia na troca de aparelho | Z-098 e Z-207: o link leva também um **token de capa** assinado (`?c=`, de `api/campaign-token.ts`) com nome da campanha, ideia, público, faixa de verba e prazo; motivos viram etiquetas curtas (3 palavras) por SKU dentro do mesmo token; nada no banco na fase 1 |
| S02 | Analista some 3 semanas e volta | OK (30 dias local; link expirado avisa) | — |
| S03 | Chefe recebe dois links (versão 1 e 2) | GAP | Z-206: capa mostra "gerada em <data e hora>" e "versão N" |
| S04 | Analista quer comparar a proposta do vendedor com a revista | OK (propostas na conta) | — |
| S05 | Pedido fechado → kit entregue → QR → foto → "na vida real" | OK (D15) | — |
| S06 | Analista muda de empresa | OK (troca de marca; I16) | — |
| S07 | Duplica o kit do ano passado e 2 itens saíram de linha | GAP | Z-248: ao duplicar, itens indisponíveis são marcados e o kit sugere substituto da mesma categoria entre os 40 |
| S08 | Três colegas abrem o mesmo link e cada um "substitui" a própria seleção | GAP | Z-098/Z-214: além de "substituir", opção "juntar com a minha seleção" |
| S09 | Estagiário cria conta com e-mail pessoal e sai da empresa | RISCO | Z-236: sugerir e-mail corporativo no convite (sem exigir) |
| S10 | Chefe aprovou, analista esqueceu de enviar o briefing | OK (rascunho lembra ao voltar) | — |
| S11 | Vendedor liga; analista quer trocar itens | OK (ajuste pela conta existe) | — |
| S12 | Dois briefings da mesma campanha | OK (H08) | — |
| S13 | Recebedor vira comprador | OK (`share_landing: presente`) | — |
| S14 | Analista usa a IA e o vendedor não entende "mecânica de experiência" | GAP | Z-223: glossário das mecânicas no roteiro do vendedor |
| S15 | Vendedor devolve proposta como revista | OK (fase 2) | — |
| S16 | Revista mandada sexta; chefe abre segunda | OK (validade visível) | — |
| S17 | Analista altera o kit depois de gerar o link | GAP: o link é instantâneo e não muda | Z-176/Z-193: tela diz "este link mostra a versão de <data>; alterou? gere um novo" |
| S18 | Analista pede amostra | OK (E17) | — |
| S19 | Chefe quer saber o que concorrentes dão | OK (Z-289 quando houver view) | — |
| S20 | Analista repete a campanha no ano seguinte com outro público | OK (duplicar kit + quiz novo) | — |

### 10.4 Adversários e fraude

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| T01 | Raspador baixa os 40 vídeos | RISCO aceito (são públicos) | — |
| T02 | Spammer usa `/campanha/<token>` como domínio confiável para phishing | OK (sem URLs no texto; página só mostra conteúdo da Promo) | — |
| T03 | Concorrente cria conta para ver preço | OK (não há) | — |
| T04 | Enumeração de tokens | OK (UUID) | — |
| T05 | Bot gera tokens à toa | OK (limite; token sem valor) | — |
| T06 | "Aprovo" falso | OK (v1 manual; v2 com limite) | — |
| T07 | Alguém sobe imagem imprópria como logo e compartilha a revista "Catálogo exclusivo para…" | GAP sério | Z-194: logo em página pública só com consentimento e conta; link "denunciar" na revista pública; operador do back-office pode revogar qualquer seleção compartilhada (reaproveita a revogação existente) |
| T08 | SEO spam por páginas de campanha | OK (`noindex`) | — |
| T09 | Revista com logo da Coca-Cola | OK (declaração + denúncia + revogação) | — |
| T10 | DDoS na página do presente | OK (cache) | — |
| T11 | Credential stuffing no login | OK (Supabase) | — |
| T12 | Flood de briefings falsos | OK (spam + limite) | — |
| T13 | SVG malicioso vindo por PR de conteúdo | GAP | Z-137: mídia de conteúdo só `mp4`, `jpg`, `webp`, `png`; nada de `svg` |
| T14 | Injeção de prompt via cartão de tendência | OK (IA não lê cartões) | — |
| T15 | `?o=` inventado para inflar atribuição | OK (enum) | — |
| T16 | Clickjacking | OK (`X-Frame-Options: DENY`; revista não embute em intranet, e isso é aceito) | — |
| T17 | Hotlinking dos vídeos do R2 por terceiros | GAP | Z-068: proxy confere `Origin`/`Referer` do próprio domínio e libera só os robôs de preview (WhatsApp, LinkedIn, Google) |
| T18 | Abuso de `api/cnpj.ts` como API grátis | OK (limite) | — |
| T19 | Alguém publica o cartão como se fosse opinião oficial da Promo | RISCO baixo (rodapé "feito no site") | — |
| T20 | Operador malicioso no back-office | OK (D3: operadores nomeados; trilha de auditoria existente) | — |

### 10.5 Erros humanos

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| U01 | Vendedor marca briefing como spam por engano | RISCO conhecido (D9: spam não reabre) | — |
| U02 | Marketing publica cartão com dado sem fonte | OK (validador) | — |
| U03 | Dono liga flag em Production por engano | OK (desliga; Q13) | — |
| U04 | Agente mergeia DDL sem o dono | OK (regra 8; `CODEOWNERS` em `.github/`) | — |
| U05 | Conteúdo com preço antigo no texto | OK (regra e `claims:check`) | — |
| U06 | E-mail digitado errado no login | OK | — |
| U07 | Marketing muda a ordem dos 40 | OK | — |
| U08 | Quem grava troca os arquivos de dois SKUs | GAP | Z-143: o script gera uma folha de contato (miniaturas + SKU) para revisão na PR |
| U09 | Dono responde ZD por áudio | OK (agente pede por escrito) | — |
| U10 | Agente apaga `content/` sem querer | OK (PR + Git) | — |
| U11 | Vendedor promete prazo diferente do site | OK (roteiro) | — |
| U12 | Quantidade 10 em kit com mínimo 100 | OK (validação existente) | — |
| U13 | Marketing agenda cartão com `publicadoEm` futuro | GAP | Z-281: data futura é permitida e o cartão só aparece a partir dela |
| U14 | Operador revoga a seleção errada | OK (confirmação) | — |
| U15 | Guia de voz muda após 100 textos no ar | OK (guia versionado; rodar verificadores) | — |
| U16 | Agente faz `push --force` | OK (regra) | — |
| U17 | Dono pede mudança depois do mockup aprovado e implementado | OK (nova proposta) | — |
| U18 | Agência sobe logo do cliente errado | OK (troca; I16) | — |
| U19 | Chefe toca "aprovo" por engano | OK (pode não enviar a mensagem) | — |
| U20 | Analista coloca o nome do chefe no nome da campanha | OK (texto dele; limite de termos cobre ofensa, não nomes) | — |

### 10.6 Reversão e evolução

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| V01 | Desligar o feed após 30 dias ruins | OK (flag; home antiga volta) | — |
| V02 | Reverter a PR do feed | OK | — |
| V03 | ZD-03 aprovada depois | OK (variante de card já aprovada em Z-035) | — |
| V04 | Catálogo V4 pronto antes | OK (fase 3 destrava) | — |
| V05 | Conteúdo migra de arquivos para tabelas | OK (decisão escrita) | — |
| V06 | V4 renomeia um SKU | GAP | Z-137: `content/aliases.json` (SKU antigo → novo); validador aplica |
| V07 | Domínio novo no meio | OK (`siteOrigin`; a Vercel redireciona o `.vercel.app`) | — |
| V08 | Trocar o provedor de IA | GAP | Z-267: adaptador de provedor em `api/_lib/aiProvider.ts`; prompt e esquema não mudam |
| V09 | Trocar o analytics | OK (`trackFunnelEvent` é a abstração) | — |
| V10 | Sair da Vercel | RISCO aceito (`@vercel/og` e funções) | — |
| V11 | Tailwind v4 | OK (só vendor) | — |
| V12 | React 20 | OK | — |
| V13 | Remover o swipe | OK | — |
| V14 | Dono quer feed no desktop | OK (novo mockup) | — |
| V15 | Promo Champions ganha campos estruturados | OK (Z-224 v2) | — |
| V16 | Recebedor pede apagamento | OK (não há dado dele) | — |
| V17 | Trocar os 40 após 3 meses | OK | — |
| V18 | Plano fecha com 60% | OK (Z-300) | — |
| V19 | Outro plano nos mesmos arquivos | OK (regra 3) | — |
| V20 | Modo escuro no site inteiro | OK (decisão separada) | — |

### 10.7 Equipe e múltiplos usuários

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| W01 | Agência com 5 clientes finais numa conta | GAP | Z-243: até 5 kits de marca por conta, com seletor "marca desta campanha" |
| W02 | Dois analistas da mesma empresa | OK (fase 3) | — |
| W03 | Chefe cria conta | OK | — |
| W04 | Time da Promo testa em produção e suja as métricas | GAP | Z-014: testes internos só em Preview; produção só para visitante real |
| W05 | Vendedor monta a revista pelo cliente | OK (fase 2) | — |
| W06 | Compras pede CNPJ e NF | OK (briefing) | — |
| W07 | Estagiário sai | OK | — |
| W08 | Marketing sem Git | OK (L02) | — |
| W09 | Dono quer métrica semanal sem pedir | GAP | Z-014: `scripts/metrics/weekly.mjs` lê a API pública do Web Analytics (token do dono como segredo) e grava a tabela; relatório do bloco cita |
| W10 | Vendedor quer saber de onde veio o briefing (quiz, swipe, IA, feed) | GAP | Z-224: `contact.notes` começa com "veio de: <origem>" |
| W11 | Suporte precisa achar a seleção de um cliente pelo token | OK (back-office existente) | — |
| W12 | Agência quer esconder a marca da Promo na revista | RISCO de negócio | registrado: marca da Promo discreta sempre; sem white-label neste plano |
| W13 | Dois chefes aprovam coisas diferentes | OK (v1 manual) | — |
| W14 | Cliente pede termos e DPA | OK (D8) | — |
| W15 | Vendedor usa o estúdio no lugar do V4 | OK (V4 continua a ferramenta interna) | — |

### 10.8 Dispositivos e navegadores

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| X01 | iPhone SE (375×667) | GAP | Z-077: matriz de viewports 360×640, 375×667, 390×844, 412×915 |
| X02 | Android 360 px | ver X01 | — |
| X03 | Samsung Internet com "modo escuro forçado" | GAP | Z-051: `color-scheme` declarado e cores por variável; conferir inversão de imagens |
| X04 | Firefox Android | GAP: CI só roda Chromium mobile | Z-077: checagem manual em Firefox Android e Safari iOS a cada lote de feed, registrada |
| X05 | iPad paisagem | OK (desktop) | — |
| X06 | Alto contraste do Windows (`forced-colors`) | GAP | Z-076: botões do feed com borda em `forced-colors: active` |
| X07 | Lupa de tela | OK | — |
| X08 | Controle por voz (iOS) | GAP | Z-076: `aria-label` igual ao texto visível em todo botão de ícone |
| X09 | Teclado Bluetooth no celular | OK | — |
| X10 | Celular com 2 GB de RAM | OK | — |
| X11 | Cookies e armazenamento bloqueados | OK (A03) | — |
| X12 | Tradução automática do Chrome quebra o React | RISCO conhecido | Z-051: textos dinâmicos do feed em elementos próprios (sem nó de texto solto); testar com tradução ligada |
| X13 | Modo leitura | OK (HTML do servidor) | — |
| X14 | Imprimir a página de produto | OK | — |
| X15 | Desktop 4K | OK | — |
| X16 | Touchpad horizontal no desktop dispara swipe | GAP | Z-111: trava de eixo e limiar maior para mouse/touchpad |
| X17 | Notch/Dynamic Island cobre os chips | GAP | Z-053: `env(safe-area-inset-top)` nos chips e na barra |
| X18 | iOS 14 (sem `dvh`) | OK (B30) | — |
| X19 | Lista de navegadores suportados não existe | GAP | Z-051: `browserslist` explícito (últimas 2 versões + iOS 15+); fora dela, versão clássica |
| X20 | Zoom 50% no desktop | OK | — |

### 10.9 Dados e métricas

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| Y01 | Sazonalidade na comparação | ver Q12 | — |
| Y02 | Bots inflando page views | OK (filtro da Vercel) | — |
| Y03 | Efeitos duplos do React (StrictMode) duplicam eventos em dev | GAP | Z-075: dedupe de `feed_item_view` por item e sessão |
| Y04 | `publicadoEm` lido como UTC vira o dia anterior no Brasil | GAP | Z-281/Z-158: datas `AAAA-MM-DD` interpretadas como data local ao meio-dia |
| Y05 | `expiraEm` à meia-noite | OK | — |
| Y06 | "Briefing que vira pedido" sem mapeamento de status | GAP | Z-018: tabela de status do Promo Champions → "orçamento", "pedido" escrita na linha de base |
| Y07 | Quiz hoje, briefing daqui a 3 dias: sessões diferentes | RISCO aceito | Z-014: métricas de ideia → briefing contam dentro da sessão e, com conta, por usuário |
| Y08 | Sem teste A/B | OK (regra de 30 dias por experiência) | — |
| Y09 | Relatório semanal manual | ver W09 | — |
| Y10 | Nome de evento com erro de digitação | OK (mapa central) | — |
| Y11 | Cardinalidade de propriedades | OK (faixas) | — |
| Y12 | Amostra pequena no Speed Insights mobile | OK (30 dias) | — |
| Y13 | Como saber se quem abriu a aprovação é terceiro | OK (`origem: link|propria` pelo token de gestão local) | — |
| Y14 | Clarity e Vercel contam diferente | OK (ferramentas separadas) | — |
| Y15 | Clarity grava cookies (`_clck`, `_clsk`) e o site não tem banner de consentimento | GAP LGPD | Z-020/ZD-04: ou banner de consentimento só para a gravação, ou Clarity fica fora; decisão do dono com esse custo explícito |
| Y16 | O que é "sessão" para `session_start` | GAP | Z-019: nova sessão após 30 min sem interação ou nova aba |
| Y17 | Celular × desktop na métrica | OK (painel da Vercel) | — |
| Y18 | Flags ligadas em datas diferentes | OK (30 dias por experiência) | — |
| Y19 | Vercel Hobby guarda só 1 mês de dados e a linha de base some | GAP | Z-014: exportar mensalmente (script W09) para `docs/metricas/` |
| Y20 | Exportar dados para o dono | OK (script) | — |

### 10.10 Pré-mortem das etapas críticas

| # | Cenário | Veredito | Ajuste |
| --- | --- | --- | --- |
| Z01 | Z-021: HTML do servidor dentro de `#root` muda de altura quando o React monta (salto de layout) | GAP | Z-021: `min-height` no `#root` e esqueleto com a mesma altura do conteúdo servido |
| Z02 | Z-027: `preflight` desligado e os componentes do V4 dependem dele (`box-sizing`, margens) | GAP | Z-027: reset mínimo escopado em `.pg-root` (box-sizing, margens zero) |
| Z03 | Z-051: virtualização + `scroll-snap mandatory` "pula" quando um item sai da árvore | RISCO | Z-051: manter 3 itens montados (anterior, atual, próximo) e testar no iOS; se instável, virtualizar só fora da janela de 5 |
| Z04 | Z-092: satori (por trás do `@vercel/og`) só aceita um subconjunto de CSS (flex, sem grid) | GAP | Z-092: layout do cartão em flex puro; fontes carregadas como `ArrayBuffer`; teste de renderização no CI |
| Z05 | Z-137: validador chama o BD Gold no CI e falha por rede | OK (cache + aviso) | — |
| Z06 | Z-187: impressão com 40 imagens | OK (readiness) | — |
| Z07 | Z-239: estender `complete_customer_data_erasure` conflita com PRs de apagamento abertas (#353, #357) | GAP | Z-239: rebase após essas PRs; migration nova nunca edita função que outra PR aberta toca |
| Z08 | Z-244: foto de 4.000 px no canvas estoura memória no celular | GAP | Z-244: reduzir para 1.200 px antes de compor |
| Z09 | Z-267: DeepSeek devolve JSON inválido | GAP | Z-267: `response_format: json_object`, validação Zod, até 2 novas tentativas, depois 503 honesto |
| Z10 | Z-067: item desmontado pela virtualização enquanto o vídeo toca | OK | — |
| Z11 | Z-061: cursor sobre ordenação por pontuação instável | GAP | Z-061: cursor composto (pontuação, id) e ordenação determinística |
| Z12 | Z-098 offline | OK (desabilitado) | — |
| Z13 | Z-162: rota de operador | OK (gate do back-office) | — |
| Z14 | Z-143: presets do `ffmpeg` | OK | — |
| Z15 | Z-207: campos da capa não cabem no contrato da seleção | GAP | ver S01: token de capa assinado na URL; DDL só se a conta precisar persistir (Z-249 já guarda) |
| Z16 | Z-213: `wa.me` sem número no desktop | OK (WhatsApp Web abre seletor) | — |
| Z17 | Z-290: token do presente derivado do token da seleção expõe o token base; o recebedor abriria a seleção inteira | GAP sério | Z-290: token do presente **cifrado** (AES-GCM com segredo da Vercel), nunca só assinado; a página do presente resolve no servidor e nunca devolve o token base |
| Z18 | Z-098: token de seleção é do dono mesmo | OK | — |
| Z19 | Z-236: login no meio da criação da revista perde o estado | OK (estado local antes do redirecionamento) | — |
| Z20 | Z-055: testes atuais da home continuam passando | OK | — |

Totais da rodada 2: 195 cenários; 51 marcados como GAP e corrigidos na v4 (mais 6 riscos com ajuste). Acumulado das duas rodadas: 489 cenários, 117 gaps fechados, sem mudar a contagem de 300 etapas.
