# Pipeline de mídia do vídeo de uso (Z-143)

Do celular de quem grava até o Cloudflare R2 e a ficha do produto, com um comando:
`scripts/media/encode-and-upload.mjs`. O que gravar está em
[`ROTEIRO_GRAVACAO.md`](ROTEIRO_GRAVACAO.md).

## Antes de usar (uma vez por máquina)

1. Node 24 e `npm ci` na raiz do repositório (a fonte da legenda vem de
   `node_modules/@fontsource/inter`).
2. `ffmpeg` e `ffprobe` no PATH. Ubuntu: `sudo apt install ffmpeg`; macOS:
   `brew install ffmpeg`; Windows: `winget install Gyan.FFmpeg` e abra outro
   terminal. Confira com `ffmpeg -version`.
3. Só para publicar: no `.env.local` (nunca versionado), as quatro variáveis
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` e `R2_BUCKET`
   (ver `.env.example`). O token do R2 só precisa escrever no bucket de mídia.

## Uso

Primeiro confira, sem publicar nada:

```bash
node scripts/media/encode-and-upload.mjs 00708P="$HOME/videos/garrafa.mov" 02505="$HOME/videos/mochila.mov"
```

Abra `content/midia/CONTATO.png` (miniatura com o SKU embaixo) e os arquivos em
`.cache/media/produtos/<SKU>/`. Está certo? Publique:

```bash
node --env-file=.env.local scripts/media/encode-and-upload.mjs 00708P="$HOME/videos/garrafa.mov" 02505="$HOME/videos/mochila.mov" --enviar
npm run content:check
```

Depois abra a PR com as fichas alteradas e o `CONTATO.png`.

| Opção | Para que serve |
| --- | --- |
| `--enviar` | publica no R2 e grava `videoUso` em `content/produtos/<SKU>.json` |
| `--legenda "texto"` | legenda de um SKU só; sem ela vale `videoUso.legenda` da ficha |
| `--saida pasta` | onde ficam os arquivos convertidos (padrão `.cache/media`) |
| `--raiz pasta` | outra raiz para fichas e folha de contato (usado em teste) |

## O que o script faz

1. Confere o lote inteiro antes de converter: proporção 9:16 já considerando a
   rotação do celular (1 % de folga), duração de 1 a 30 s, legenda de 1 linha com
   até 40 caracteres, SKU válido, nenhum arquivo ou SKU repetido e, com
   `--enviar`, as quatro variáveis do R2.
2. Converte para MP4 H.264 720×1280, até 30 quadros por segundo, `+faststart`,
   no máximo 2 MB (refaz com menos bitrate até 4 vezes) e sem metadados (o
   celular grava a localização).
3. Normaliza o volume (`loudnorm`, −16 LUFS).
4. Queima a legenda (Inter 600, branco sobre caixa preta a 65 %, a 76 % da
   altura) e guarda também a versão sem legenda.
5. Gera o poster JPG (primeiro quadro, sem legenda) e a folha de contato. A folha
   mostra só os SKUs da execução: rode o lote da PR de uma vez.
6. Com `--enviar`: envia ao R2 pela API S3, com
   `Cache-Control: public, max-age=31536000, immutable`, e grava a ficha.

## Arquivos publicados

| Chave no R2 (e caminho na ficha) | Conteúdo |
| --- | --- |
| `produtos/<SKU>/uso-<hash>.mp4` | vídeo da página (com legenda, se houver) |
| `produtos/<SKU>/uso-<hash>-limpo.mp4` | mesmo vídeo sem legenda, para o pack e o OG; só existe quando há legenda |
| `produtos/<SKU>/uso-<hash>.jpg` | poster |

O `<hash>` muda quando muda o arquivo gravado, a legenda ou o preset, então o
cache de 1 ano nunca segura versão velha.

## Problemas comuns

- **"proporcao ... recusada"**: o vídeo foi gravado deitado ou em 3:4 / 4:5.
  Grave de novo em pé, em 9:16.
- **Cores lavadas**: o celular gravou em HDR. Desligue o HDR (iPhone: Ajustes >
  Câmera > Gravar Vídeo > Vídeo HDR) e grave de novo.
- **"continua acima de 2000000 bytes"**: corte o take.

## Limites conhecidos

- O envio real ao R2 ainda não foi feito: não há credencial. A assinatura é
  testada contra o vetor publicado pela AWS e o envio, com `fetch` simulado. No
  primeiro uso, confira se o arquivo abre pelo proxy
  `promo-brindes-images.adm01.workers.dev` (de qual bucket e com qual caminho ele
  lê não está registrado neste repositório).
- A ficha guarda o caminho relativo, mas o site ainda não monta a URL do proxy a
  partir dele: hoje o `<video>` usa o valor como está. Antes de publicar o
  primeiro `videoUso`, essa ligação (Z-068) precisa existir.
- A página do produto mostra o vídeo num quadro 4:3 com corte central
  (`src/components/media/media.css`): a legenda queimada, na parte de baixo, fica
  fora do quadro ali (a legenda em texto aparece embaixo). Ela se vê onde o vídeo
  roda em 9:16.
- O script trata só o vídeo. Fotos (tamanho na mão, texturas, amostras) não
  passam por ele.
