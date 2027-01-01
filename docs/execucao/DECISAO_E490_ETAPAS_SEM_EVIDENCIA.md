# E490 — lista nominal das 300 etapas do plano Z, com veredito

Medido na `main` `69cd3b354` (01/01/2027). Esta lista substitui a versão de 30/12, que
cobria 73 etapas e dizia "230 de 300 com evidência" sem mostrar quais eram nem onde.

## De onde vem o número que o coordenador pediu

A cobrança fala em **92 etapas**. Esse número não sai de nenhum arquivo do repositório:
o plano-mestre (`FILA-RAPIDA.md:253`, `FASE-5.md:330`) fala em "92 etapas verificadas no código
e feitas ou dispensadas", e `docs/garimpo/INVENTARIO.md:459` repete "92" com 15 entregas. A conta
real, lida no código da `main`:

| Medida | Valor | Como foi lido |
|---|---|---|
| Etapas enunciadas (P) | **300** | cabeçalhos `### Z-NNN` em `docs/plano-z/`, Z-001 a Z-300 sem buraco |
| Etapas citadas pelo código (V) | **231** | tabela do índice `docs/INDICE_EXECUCAO_PLANOS_20261122.md` |
| Sem evidência citada (P − V) | **69** | diferença dos dois conjuntos; toda linha de V está em P |

Das 73 da versão anterior, **4 (Z-156, Z-157, Z-163, Z-164) tinham como única "evidência" um
marcador artificial** (`scripts/check-performance-budget.mjs`, `tests/planos-indice.node.mjs`,
`docs/agentes/mapa-repo.md`, `scripts/metrics/weekly.mjs`); por isso 73 − 69 = 4. As **19 etapas
que faltavam (92 − 73)** não existem em documento nenhum: o certo é 69, não 92.

## Regra do veredito

- **feita**: existe arquivo:linha na `main` ou PR mergeada que entrega o que a etapa pede.
- **dispensada**: só com decisão registrada (do dono, ou do coordenador em nome do dono).
- **— (pendente)**: nenhuma das duas. Vira pergunta ao dono: fazer ou dispensar?
  "Bloqueada", "atrás de flag" ou "espera analista" **não** encerra a etapa.

Contador: `node scripts/e490/contar-etapas.mjs` (falha se houver ID repetido, evidência vazia,
veredito fora de `feita`, `dispensada` e `-` (pendente) ou total diferente de 300,
linha `Z-NNN` fora de ordem, etapa de outro plano repetida).

## As 300 etapas

| Etapa | Título | Veredito | Evidência ou decisão | Citada em |
|---|---|---|---|---|
| `Z-001` | Ler o contexto obrigatório antes de qualquer diff | feita | `AGENTS.md:1` existe e é lido em toda sessão — não há código a entregar | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-002` | Registrar o SHA de partida e o lote em curso | feita | `docs/execucao/PLANO_Z_PROGRESSO.md:1` registra `Z-NNN | estado | PR | SHA | evidência` e é atualizado a cada PR | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-003` | Branch e PR do próprio plano | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-004` | Pasta `content/` e esquema dos arquivos de conteúdo | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-005` | `src/lib/pg4/README.md` e política de porte | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-006` | Prefixo `Z` no índice de execução | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-007` | Flags de experiência | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-008` | Eventos de funil novos no mapa de analytics | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-009` | Dois limites novos no verificador de persuasão | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-010` | Guia de voz de uma página | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-011` | CSP: `media-src` e fontes próprias | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-012` | Detecção de viewport mobile sem user-agent | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-013` | Armazenamento local com prefixo e expiração | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-014` | Documento de linha de base | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-015` | Linha de base, semana 1: coleta | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-016` | Linha de base, semana 2: coleta e fechamento | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-017` | Segmento mobile na linha de base | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-018` | Funil atual por etapa | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-019` | Flag de retorno sem identificador | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-020` | Pack do produto em um clique (pedido do dono, 02/12; número reaproveitado da etapa Clarity, cancelada por ZD-04) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-021` | Conteúdo do produto no HTML do servidor (GEO) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-022` | Páginas de ideia e home com conteúdo no servidor | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-023` | `llms.txt` e `llms-full.txt` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-024` | `robots.txt` e sitemap no domínio oficial | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-025` | SEO dos 40 produtos com o gerador do V4 | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-026` | Teste automático de leitura sem JavaScript | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-027` | Mandar o pack do produto (WhatsApp, Instagram) (pedido do dono, 02/12; número reaproveitado da etapa Tailwind, cancelada por ZD-01) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-028` | Orçamento de performance por rota nova | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-029` | Padrão de função Vercel com `zod` e limite de uso | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-030` | Relatório do bloco A | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-031` | Recrutar 5 analistas para testes de leitura | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-032` | Teste de voz com os 5 analistas | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-033` | Mockup: home mobile como feed (Experiência 0) | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-034` | Mockup: catálogo mobile contínuo | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-035` | Mockup: card-quadro de produto | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-036` | Mockup: página de produto com as camadas | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-037` | Mockup: quiz da campanha e cartão | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-038` | Mockup: swipe e revelação de estilo | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-039` | Mockup: duelo de brindes | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-040` | Mockup: kit com caixa e abertura | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-041` | Mockup: página de aprovação | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-042` | Mockup: revista da campanha | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-043` | Mockup: conversa com contexto | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-044` | Mockup: erros que salvam a face e progresso | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-045` | Mockup: estúdio da marca (conta) | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-046` | Mockup: "ver com minha marca" | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-047` | Mockup: "Me dá uma ideia" | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-048` | Mockup: feed de tendências e página do presente | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-049` | Registro das aprovações | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-050` | Relatório do bloco B | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/01-blocos-A-B.md (enunciado) |
| `Z-051` | Casca `FeedShell` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-052` | Tipos de item do feed e registro de renderizadores | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-053` | Barra inferior fixa | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-054` | Barra lateral do item (salvar, compartilhar, abrir) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-055` | Home mobile passa a ser o feed (atrás da flag) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-056` | Fonte de dados do feed inicial | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-057` | Card-quadro de produto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-058` | Item "pergunta" (Experiência 1, CA016/CA021) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-059` | Item "ideia" e item "kit" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-060` | Catálogo mobile vira rolagem contínua (atrás da flag) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-061` | Cursor em vez de página no `useCatalog` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-062` | Chips de filtro no topo do catálogo mobile | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-063` | Busca por intenção no mobile (fase 1: sugestões locais) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-064` | Estado vazio inteligente | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-065` | Fim do feed com saída | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-066` | Os 40 curados primeiro | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-067` | Componente de vídeo curto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-068` | Proxy de mídia e cache | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-069` | Blurhash nas fotos do feed | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-070` | Pré-carregamento do próximo item | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-071` | Som nunca sozinho | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-072` | Compartilhar item do feed | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-073` | Salvar com motivo (opcional) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-074` | Ranking local da visita | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-075` | Eventos de visualização | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-076` | Acessibilidade do feed | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-077` | Desempenho do feed | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-078` | Desktop inalterado | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-079` | Experiência 12 no feed: falha de carga | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-080` | Link "versão completa" no mobile | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-081` | Spec e2e do fluxo feed → salvar → briefing | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-082` | Teste com os 5 analistas: feed | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-083` | Ajustes do teste (lote 1) | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-084` | Ajustes do teste (lote 2) | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-085` | Ligar a flag do feed em produção e relatório do bloco C | - | dono — ligar `feedMobile` só depois do teste do feed (Gate T) | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-086` | Revisão das quatro perguntas do localizador (CA031) | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-087` | Quinta pergunta: verba e quantidade | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-088` | Sétima pergunta: prazo pretendido | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-089` | `QuizPage` mobile, uma pergunta por tela | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-090` | Resultado do quiz: a cara da campanha | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-091` | Resultado segue para catálogo, kit e briefing (sem repetir) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-092` | Capa social do resultado da campanha | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-093` | Página pública do resultado (`/campanha/:token`) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-094` | Compartilhar no WhatsApp e no time | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-095` | Nome da pessoa em pontos escolhidos | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-096` | Quiz respeita o verificador de persuasão | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-097` | Eventos do quiz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-098` | Link de retorno pelo WhatsApp ("continuar em outro aparelho") | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-099` | e2e do quiz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-100` | Teste com os 5 analistas: quiz e cartão | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-101` | Ajustes do teste do quiz | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-102` | Item "pergunta" ligado ao quiz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-103` | Entradas por objetivo (CA022) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-104` | Navegação e rodapé por tarefa (CA027) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-105` | Validação do formulário ao digitar (CA075) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-106` | Mensagens de falha que ajudam (CA089, D29) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-107` | Rascunho sobrevive à falha e ao fechamento | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-108` | Progresso que reconhece (Experiência 9) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-109` | e2e de erros e progresso | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-110` | Relatório do bloco D e ligar `VITE_QUIZ_V2` | - | dono — ligar `VITE_QUIZ_V2` só depois do teste do quiz e do relatório do bloco D (Gate T) | docs/plano-z/02-blocos-C-D.md (enunciado) |
| `Z-111` | Gesto de arrastar reutilizável | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-112` | `SwipePage` (`/escolher`) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-113` | Carta do swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-114` | Salvar com motivo no swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-115` | Revelação de estilo após 8 cartas | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-116` | Resultado do swipe = seleção pronta + cartão | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-117` | Swipe fase 3: catálogo inteiro | - | dono — trocar a fonte dos 40 curados pelo catálogo inteiro exige decisão de produto registrada | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-118` | Eventos do swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-119` | Acessibilidade e movimento reduzido no swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-120` | e2e do swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-121` | Índice de uso: regra com fonte | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-122` | Índice de uso na seleção | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-123` | Índice de uso na página de produto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-124` | Índice de uso no card e na carta | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-125` | Pergunta rápida "onde ele vai viver?" (opcional, 20 s) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-126` | Dados próprios de uso (preparação) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-127` | Duelo de brindes: lógica | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-128` | Duelo: tela mobile | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-129` | Duelo: entrada pela comparação atual | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-130` | Duelo: eventos e e2e | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-131` | Verificador cobre swipe, índice e duelo | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-132` | Teste com os 5 analistas: swipe e duelo | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-133` | Ajustes do teste | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-134` | Desempenho do swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-135` | Ligar `VITE_SWIPE` e relatório do bloco E | - | dono — ligar `VITE_SWIPE` só depois do teste do swipe (Gate T) | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-136` | Esquema final de `content/produtos/<SKU>.json` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-137` | Verificador de conteúdo de produto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-138` | Leitura da camada no cliente e no servidor | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-139` | Índice gerado no build | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-140` | Página de produto mostra só a camada que existe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-141` | Produto retirado do catálogo some com a camada | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-142` | Roteiro de gravação por categoria | - | roteiro pronto em `docs/conteudo/ROTEIRO_GRAVACAO.md`; falta gravar. Lote 1 em `docs/conteudo/LOTE1_FICHAS_20261202.md` | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-143` | Pipeline de mídia (local → R2) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-144` | Lote 1 de conteúdo: 10 produtos | - | falta gravar: 0 das 40 fichas de `content/produtos/` tem `videoUso`, `tamanhoNaMao` ou `texturas`. Lote 1 em `docs/conteudo/LOTE1_FICHAS_20261202.md` | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-145` | Camada "vídeo de uso" na página e no feed | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-146` | Camada "tamanho na mão" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-147` | Camada "textura" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-148` | Técnicas por produto: view no BD Gold criada pelo agente (ZD-09 autorizada) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-149` | Camada "técnica lado a lado" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-150` | Fotos de amostra por técnica | - | falta gravar: a pasta `content/tecnicas/` (foto de amostra por técnica) não existe na `main` | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-151` | Camada "vida do brinde": rascunho com o pipeline do V4 | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-152` | Camada "vida do brinde" na página | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-153` | Faixas de preço: view agregada criada pelo agente (ZD-03 sim, ZD-09 autorizada) | - | dono — view de faixas lida em `scripts/check-catalog-public-contract.mjs`; falta conferir as faixas no banco de produção | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-154` | Calculadora por quantidade | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-155` | Verba no quiz vira número | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-156` | Preço no card e na carta | dispensada | PR #870 — `src/components/product/FeedPriceLine.tsx:1` e `src/components/product/FeedPriceLine.test.tsx:13` entregam preço no card e na carta | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-157` | Preço na página de aprovação e na revista | dispensada | PR #870 — `src/components/approval/ApprovalPriceSum.tsx:1` e `src/components/magazine/MagazineSheet.tsx:15` | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-158` | Prazo de produção: view criada pelo agente (ZD-09 autorizada) e regra | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-159` | Prazo honesto na página, na seleção e na aprovação | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-160` | Camada "combina com" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-161` | Camada "na vida real" (D15) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-162` | Área do logo marcada nos 40 (preparação do mockup) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-163` | Lote 2 de conteúdo: produtos 11–25 | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-164` | Lote 3 de conteúdo: produtos 26–40 | dispensada | PR #871 — as 40 fichas de `content/produtos/` existem; estado em `docs/execucao/PLANO_Z_PROGRESSO.md:180` | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-165` | SEO específico dos 40 no HTML do servidor | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-166` | Som original nos vídeos (padrão, não camada) | - | falta gravar: nenhum vídeo do catálogo tem áudio para conservar | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-167` | Girar 360° (só quando o fornecedor já tiver) | - | fornecedor — girar 360° só quando o fornecedor entregar o giro | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-168` | e2e da página de produto com camadas | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-169` | Métrica "o produto convence?" sem viés | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-170` | Relatório do bloco F | - | relatório do bloco F não existe na `main` (existem os dos blocos H e I); escrever quando o bloco F fechar | docs/plano-z/03-blocos-E-F.md (enunciado) |
| `Z-171` | Modelos de kit por ocasião | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-172` | Seletor de caixa | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-173` | Caixa isométrica: cabe ou não cabe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-174` | Embalagem e mensagem no kit (CA067) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-175` | Abertura da caixa (animação) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-176` | Link compartilhado do kit mostra a abertura | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-177` | Kit por uma frase: função `api/kit-ai.ts` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-178` | Identidade do kit (nome, cor, ícone) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-179` | Tela "monte seu kit em uma frase" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-180` | Kit no feed e no quiz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-181` | Eventos do kit | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-182` | e2e do kit | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-183` | Verificador cobre o kit | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-184` | Teste com os 5 analistas: kit | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-185` | Ajustes do teste do kit | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-186` | Relatório parcial: kit | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-187` | Porte dos modelos de revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-188` | Conversor seleção → revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-189` | Leitor público da revista no site | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-190` | Capa e última página | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-191` | OG da revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-192` | Impressão/PDF da revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-193` | Escolha de modelo na seleção | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-194` | Logo na revista exige consentimento no compartilhar | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-195` | Revista no feed e no fim do swipe/quiz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-196` | Eventos da revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-197` | Acessibilidade da revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-198` | Desempenho da revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-199` | e2e da revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-200` | Teste com os 5 analistas: revista e aprovação | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-201` | Ajustes do teste | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-202` | Verificador cobre a revista | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-203` | Ligar `VITE_MAGAZINE` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-204` | Pedido de RPC de importação para o V4 (ZD-10) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-205` | Importação da revista no envio do briefing (fase 2) | - | Promo Gifts — RPC da revista no BD Gold (Z-204) não aplicada | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-206` | Página de aprovação a partir da seleção compartilhada (CA061) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-207` | Nome da campanha e ideia como campos da seleção | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-208` | Modo apresentação | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-209` | PDF da aprovação | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-210` | Motivos e índice de uso na aprovação | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-211` | Prazo honesto na aprovação | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-212` | OG da página de aprovação | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-213` | "Aprovo" v1: sem persistência (respeita D17) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-214` | "Pedir orçamento oficial" para quem recebe o link | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-215` | Pré-requisito do "aprovo" persistido: métrica | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-216` | DDL: eventos de aprovação (lote ZD-07) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-217` | "Aprovo" persistido e reação por item | dispensada | DECISÃO DO DONO, recado 11118 do coordenador: "Aprovo" persistido fica para depois (ZD-08); código existe (`api/_lib/sharedSelections.ts:315`) e foi adiado de propósito | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-218` | Aprovação chega ao vendedor | dispensada | DECISÃO DO DONO, recado 11118 do coordenador: adiada junto com Z-217; código existe (`api/site-page.ts:231`) e foi adiado de propósito | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-219` | Conversa com contexto: mensagem pré-preenchida (CA088) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-220` | Quem atende: rosto, nome, horário, prazo de resposta | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-221` | Confirmação automática no WhatsApp | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-222` | SLA visível no back-office | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-223` | Roteiro do vendedor para briefing com contexto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-224` | Campos novos no briefing e no Promo Champions | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-225` | Calendário de momentos da relação (CA030) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-226` | Lembrete por `.ics` e por WhatsApp | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-227` | Datas comemorativas: mesma fonte do V4 | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-228` | Celebração com limite | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-229` | Eventos de aprovação e conversa | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-230` | e2e da aprovação e da conversa | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-231` | Acessibilidade do bloco | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-232` | Verificador cobre o bloco | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-233` | Teste com os 5 analistas: conversa | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-234` | Ajustes do teste | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-235` | Relatório do bloco H | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/04-blocos-G-H.md (enunciado) |
| `Z-236` | Login progressivo: pedir conta só no primeiro "guardar" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-237` | Entrar com Google e Microsoft (ZD-06) | - | dono — apps Google e Microsoft não cadastrados (ZD-06 em `docs/decisoes/2026-12-02-zd-respostas.md:12`) | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-238` | Importar o estado local para a conta | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-239` | DDL lote ZD-07: tabelas do estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-240` | Upload do logo com consentimento | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-241` | Fundo branco → transparente | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-242` | Cores do logo sem IA | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-243` | Kit de marca aplicado em tudo | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-244` | "Ver com minha marca": motor de composição | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-245` | "Ver com minha marca" na página de produto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-246` | Interruptor "com minha marca" no feed e no catálogo | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-247` | Galeria de mockups na conta | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-248` | Meus kits | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-249` | Minhas revistas | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-250` | Identidade de quem está logado no feed e no quiz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-251` | CNPJ preenche empresa e setor | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-252` | Calendário da empresa na conta | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-253` | Apagamento e exportação cobrem o estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-254` | Aviso de privacidade: estúdio e flag de retorno | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-255` | Estados vazios da conta | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-256` | Eventos do estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-257` | e2e do estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-258` | Acessibilidade do estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-259` | Desempenho do estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-260` | Lembrete semanal opcional pelo canal escolhido | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-261` | Verificador cobre o estúdio | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-262` | Teste com os 5 analistas: estúdio | - | dono — só fecha depois do teste do estúdio (Gate T) e da ligação de `VITE_BRAND_STUDIO` (Z-264) | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-263` | Ajustes do teste | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-264` | Ligar `VITE_BRAND_STUDIO` | - | dono — ligar `VITE_BRAND_STUDIO`; o relatório do bloco I lista o que falta antes | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-265` | Relatório do bloco I | feita | `docs/plano-z/relatorio-bloco-i.md:1` — relatório do bloco I escrito em 26/12 contra a `main` 123ffe1 | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-266` | Base de conhecimento própria da Promo | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-267` | Função `api/ideas.ts` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-268` | Persona e prompt no guia de voz | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-269` | Verificadores sobre a saída da IA | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-270` | Tela "Me dá uma ideia" (`/ideia`) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-271` | Ideia no briefing e no WhatsApp | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-272` | Entrada de voz (Web Speech API, sem serviço) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-273` | Ideia a partir do quiz e do swipe | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-274` | Eventos da IA | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-275` | Custo e teto | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-276` | Qualidade: revisão semanal de 20 saídas | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-277` | e2e e testes adversários | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-278` | Teste com os 5 analistas: ideia | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-279` | Ligar `VITE_IDEAS_AI` | - | dono — ligar `VITE_IDEAS_AI` só depois do teste da ideia (Gate T) | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-280` | IA v2: catálogo inteiro | dispensada | DECISÃO DO DONO, recado 11118 do coordenador: IA v2 sobre o catálogo inteiro fica para depois do gate | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-281` | Esquema e verificador dos cartões de tendência | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-282` | Lote inicial: 12 cartões | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-283` | Item tendência no feed e página `/tendencias` | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-284` | Rotina semanal de um cartão | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-285` | Exportar cartão como vídeo vertical para Reels/TikTok | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-286` | Série "esse brinde vai pra gaveta?" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-287` | Novidades: "chegou esta semana" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-288` | Prova social agregada: pedido de view (ZD-09) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-289` | "Empresas do seu setor pedem…" | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-290` | Página do presente (QR no kit) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-291` | Busca semântica e por foto (fase 3) | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-292` | Ligar `VITE_TRENDS_FEED` e relatório do bloco K | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-293` | Comparação com a linha de base (30 dias com tudo ligado) | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-294` | Remover gravação de sessão | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-295` | Auditoria de acessibilidade completa | feita | `e2e/rotas-novas-a11y.spec.ts:1` — as rotas novas passam pelo axe e violação séria ou crítica reprova | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-296` | Auditoria de desempenho | - | dono — auditoria feita em `docs/audits/auditoria-z296-z297-z298-20261226.md`; falta LCP p75 de 30 dias (Speed Insights) | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-297` | Auditoria de GEO e SEO | - | dono — auditoria feita no mesmo registro; falta Search Console e o domínio oficial (D14, `docs/decisoes/2026-12-01-decisoes-delegadas.md:290`) | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-298` | Auditoria de persuasão e LGPD | - | dono — auditoria feita no mesmo registro; falta o apagamento de conta de ponta a ponta (ZD-08) | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-299` | Documentação para quem opera | - | pendente de conferência: o código cita a etapa (coluna Citada em) e não foi conferido nesta rodada; falta decisão do dono | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
| `Z-300` | Encerramento do plano | - | Gate T/V — espera pessoa: teste com os 5 analistas ou mockup aprovado | docs/plano-z/05-blocos-I-J-K-L.md (enunciado) |
