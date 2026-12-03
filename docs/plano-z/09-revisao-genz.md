## 11. Revisão como especialista em geração Z (02/12/2026, sobre a v5)

Lente: o comprador é analista de marketing/RH de 22 a 32 anos, pesquisa sozinho no celular, desconfia de empresa que fala como empresa, confere preço antes de falar com vendedor, compartilha no WhatsApp e no Instagram, e precisa convencer um chefe mais velho. O plano já acerta o essencial (feed vertical, vídeo real, conta opcional, preço em faixa, WhatsApp-first, sem urgência falsa, "por que" em tudo). Abaixo, só o que falta ou está no tom errado. Cada linha virou ajuste em etapa (coluna da direita) na v6.

### 11.1 Voz: o que ainda soa a empresa

| # | Achado | Por que importa para esse público | Ajuste |
| --- | --- | --- | --- |
| G01 | "Pedir orçamento oficial" aparece em 4 lugares; "oficial" é palavra de contrato | Para quem tem 25 anos, "oficial" soa burocracia; eles dizem "pedir preço" ou "fechar" | Z-010: glossário interno → visível. Visível: **"Pedir preço"** (fase 1) e **"Fechar com a Promo"** (depois do "aprovo"); interno continua `briefing`/`quote`. Z-214, Z-233 e Z-206 seguem o glossário |
| G02 | "Briefing" é nome visível em vários fluxos | É jargão de agência; RH diz "pedido" | Z-010: visível "pedido" / "seu pedido"; `briefing` só em código e no Promo Champions |
| G03 | "nosso time de especialistas" (Z-220, regra herdada) | "Especialistas" é o jeito mais rápido de parecer banner de banco | Z-220: "quem atende você" + foto real e primeiro nome; a frase herdada fica só onde a regra da D-antiga exige |
| G04 | "orçamento oficial pode variar por técnica e prazo" (Z-154) | Verdadeiro, mas lido como letra miúda | Z-154: "o preço final depende da gravação e do prazo — a gente confirma em até 4 h úteis" |
| G05 | Falta regra contra gíria que envelhece e contra "falar de geração Z" na tela | Gíria datada é o maior sinal de empresa tentando ser jovem; esse público pune | Z-010: lista de proibidos (gíria de rede, "geração Z", "jovem", "descolado", "incrível", emoji em botão, exclamação dupla); humor só por situação, nunca por vocabulário |
| G06 | Linguagem de gênero: textos herdados usam "o cliente", "o chefe" | Público espera neutralidade sem esforço aparente | Z-010: preferir "quem decide", "seu time", "a pessoa que aprova"; nunca "x", "@" ou "e" neutro inventado |
| G07 | "campanha" como palavra-mãe para tudo | Marketing diz campanha; RH diz "ação", "evento", "kit de boas-vindas" | Z-058: a pergunta inicial usa o resultado (evento, boas-vindas, fim de ano, cliente) e o site passa a chamar pelo nome escolhido ("sua ação de fim de ano"); "campanha" vira padrão só quando não há escolha |

### 11.2 Conteúdo e formato

| # | Achado | Por que importa | Ajuste |
| --- | --- | --- | --- |
| G08 | Vídeo sem legenda queimada; a legenda prevista é texto ao lado | 85 % assistem sem som; legenda no próprio vídeo é o padrão de TikTok/Reels | Z-143: `ffmpeg` queima legenda curta (1 linha, fonte do site, área segura) a partir de `content/produtos/<SKU>.json → videoUso.legenda`; Z-067 mantém a legenda em HTML para leitor de tela |
| G09 | Nenhum conteúdo de bastidores (como grava, como embala) | Vídeo de processo ("satisfying") é o formato que mais retém esse público, e é prova de que a Promo faz, não revende | Z-142: take 3 "bastidores" por técnica (laser, bordado, serigrafia, montagem do kit), 10 s, sem rosto obrigatório; Z-052: tipo de item `bastidores` no feed; Z-283: cartão de tendência pode ser bastidor |
| G10 | Não há regra explícita contra foto de banco de imagens | Stock photo = desconfiança imediata; eles reconhecem em 1 s | Regra de domínio (seção 0.3) + Z-137: validador recusa imagem sem `origem: 'promo' | 'cliente-autorizado'` no JSON |
| G11 | Formato "carrossel" do Instagram não existe (só post e story) | Carrossel é o formato de maior salvamento no Instagram; kit = carrossel natural | Z-027: "Carrossel pronto" exporta até 10 imagens 1080×1350 (capa + 1 por item + fechamento com QR) via `navigator.share({ files })` |
| G12 | Os 15 s do vídeo começam pelo produto parado | Primeiro segundo decide; o gancho tem de ser a ação (abrir, encher, vestir) | Z-142: roteiro começa pela ação no segundo 0, sem logo, sem fade; corte em loop (último quadro ≈ primeiro) |
| G13 | Sustentabilidade só como filtro | Público pergunta "e depois?"; greenwashing é punido mais do que silêncio | Z-136: campo opcional `fimDeVida` (material, reciclável sim/não, durabilidade esperada) só com fonte; `claims:check` proíbe "sustentável", "eco", "verde" sem o campo preenchido |

### 11.3 Mecânica do feed e microinterações

| # | Achado | Por que importa | Ajuste |
| --- | --- | --- | --- |
| G14 | Sem toque duplo para guardar | É reflexo motor nesse público (Instagram); ausência parece quebrado | Z-054: toque duplo = guardar com animação curta (coração não; usa o ícone de "guardar" do site), `vibrate(10)` quando disponível; toque longo = prévia da ficha (bottom sheet) |
| G15 | Fim do feed não é tratado como momento | "Você viu tudo" bem feito (BeReal, Instagram "você está em dia") gera confiança e converte melhor que rolagem infinita | Z-056: último item = "você viu os 40 que a gente mais indica" + três saídas: monte sua ação, veja o catálogo inteiro, fale com a Promo; nunca repete itens para simular infinito |
| G16 | Estados de carregamento não especificados | Spinner = lento; esqueleto com a forma do card = rápido | Z-051: esqueleto por tipo de item (foto, texto, botões), nunca spinner; transição ≤ 150 ms |
| G17 | Resultado do quiz é compartilhável, mas não "colecionável" | Eles tiram print de resultado de quiz; o print precisa ficar bonito sem o botão | Z-090: tela de resultado desenhada para print (sem barra, sem botões no terço central, nome do resultado grande, rodapé discreto com o domínio) |
| G18 | Reações de quem recebeu o brinde não existem | Prova social de par (quem recebeu) vale mais que depoimento de cliente | Z-290 v2 (depois de 20 leituras reais): reação de 1 toque na página do presente (3 opções, sem texto, sem identificação); agregado só aparece na ficha com n ≥ 20 e nunca como porcentagem inventada |
| G19 | Nota do Google ausente | Eles conferem avaliação pública antes de qualquer formulário; nota digitada à mão não vale | Z-220: nota e contagem do perfil do Google da Promo, lidas por script semanal (`scripts/google-rating.mjs`, Places API, sem custo nesse volume) com link para o perfil; se o script falhar, o bloco some |

### 11.4 Jornada B2B de quem tem 25 anos

| # | Achado | Por que importa | Ajuste |
| --- | --- | --- | --- |
| G20 | O pedido não pergunta como a pessoa quer ser respondida | 67 % preferem resolver sem ligação; ligar sem pedir é o motivo nº 1 de abandono | Z-224: campo "como prefere a resposta": WhatsApp (padrão) / e-mail / pode ligar; vai em `contact.notes` e o roteiro do vendedor (Z-223) obedece |
| G21 | Entrar na conta só por e-mail/Google/Microsoft | Boa parte não abre e-mail no celular; WhatsApp é a identidade | Registrado como ZD-14 (futuro): login por código no WhatsApp (Supabase phone OTP via provedor; custo por SMS/WhatsApp) — não entra agora; Z-236 deixa o ponto de extensão |
| G22 | Testes com usuários não fixam idade nem formato | Testar com quem tem 45 anos valida o site errado | Z-032 e Z-077: 5 pessoas de 22 a 30 anos, analistas, 15 min por videochamada de WhatsApp, antes de cada lote de feed; perguntas fixas ("mandaria para o seu chefe?", "parece empresa ou pessoa?") |
| G23 | A página de aprovação fala com o chefe, não com quem a montou | Quem montou quer parecer competente; a página é o portfólio dela | Z-206: capa traz "montado por <primeiro nome, opcional>" e "por que escolhi" em primeira pessoa; o chefe lê uma proposta, não um catálogo |
| G24 | Nenhuma saída "me manda tudo por WhatsApp" antes do pedido | Pedir o resumo da seleção no próprio WhatsApp é como eles "salvam" | Z-098 já faz "mandar para mim"; Z-010 renomeia para "Me manda no WhatsApp" e o texto vai com os links dos itens |

### 11.5 O que não mudar (o plano já acerta e a tentação de "deixar mais jovem" estragaria)

- Sem contagem regressiva, "últimas unidades", "só hoje": certo. Esse público reconhece o truque e vaza.
- Sem emoji decorativo, sem exclamação em botão, sem mascote: certo.
- Preço em faixa (ZD-03): manter visível desde o card; esconder preço é o que mais irrita.
- "Gerado com IA, revisado pelas regras do site": manter; transparência vale mais que mágica.
- Som desligado por padrão, nada toca sozinho: manter.
- Conta só no primeiro "guardar": manter; pedir login antes é a segunda maior causa de abandono.
- Nenhuma foto de rosto de banco de imagens; só gente da Promo com autorização: manter.

Totais: 24 achados; 22 viraram ajuste em etapa; 1 virou decisão futura (ZD-14, login por WhatsApp); 1 registrado como regra (G10). Contagem de etapas: 300.
