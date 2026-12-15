# Estilos

`src/styles.css` é a folha única do site (carregada em `src/main.tsx`). Mudança de conteúdo vai pelo
design system descrito em `docs/agentes/`; este arquivo só explica as convenções que valem para ele.

## Camadas de empilhamento (N-038)

Todo `z-index` vem das variáveis definidas em `:root` no topo de `src/styles.css`. Da base para o topo:

| Variável | Valor | Onde |
| --- | --- | --- |
| `--z-base` | 0 | Pseudo-elementos decorativos atrás do conteúdo |
| `--z-raised` / `--z-content` | 1 / 2 | Elementos elevados dentro de um bloco |
| `--z-suggestions` | 30 | Sugestões do campo de busca |
| `--z-tray` | 35 | Bandeja de comparação |
| `--z-fab` | 45 | Botão flutuante de seleção no celular |
| `--z-header` | 50 | Cabeçalho fixo |
| `--z-dialog` | 80 | Diálogos centrais (confirmação, detalhe de data) |
| `--z-overlay` | 100 | Sobreposições laterais (painel de seleção, menu de celular) |
| `--z-overlay-nested` | 120 | Sobreposição aberta por dentro de outra |
| `--z-notice` | 200 | Aviso de desfazer — sempre visível sobre qualquer camada |
| `--z-skip-link` | 1000 | Atalho de teclado para o conteúdo |

Camada nova: use a variável existente mais próxima do papel. Não escreva número solto — o próximo
componente não precisa adivinhar um número maior que o anterior.
