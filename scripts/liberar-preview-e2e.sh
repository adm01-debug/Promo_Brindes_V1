#!/usr/bin/env bash
# Libera a porta do preview antes de um passo do Playwright subir o proprio.
#
# O `pkill -f 'vite preview'` sozinho nao resolve: ele acerta o `npm`/`sh` do
# webServer, mas o processo `node` que registra o `vite:command-lock` continua
# vivo e o passo seguinte morre com `Found another Vite preview process`.
# Aqui o dono da porta e encerrado e a porta e aguardada ate fechar.
set -u

PORTA="${1:-4175}"
LIMITE="${2:-30}"

donos() {
  # `ss` esta na imagem do runner; `lsof` nao.
  ss -Hltnp "sport = :${PORTA}" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u
}

pid="$(donos)"
if [ -z "$pid" ]; then
  echo "porta ${PORTA} ja esta livre"
  exit 0
fi

for p in $pid; do
  echo "encerrando pid ${p} na porta ${PORTA}"
  kill -TERM "$p" 2>/dev/null || true
done

for _ in $(seq 1 "$LIMITE"); do
  sleep 1
  if [ -z "$(donos)" ]; then
    echo "porta ${PORTA} liberada"
    exit 0
  fi
done

for p in $(donos); do
  echo "pid ${p} ignorou o TERM; encerrando a forca"
  kill -KILL "$p" 2>/dev/null || true
done
sleep 1

if [ -n "$(donos)" ]; then
  echo "porta ${PORTA} continua ocupada; o passo vai falhar alto" >&2
  exit 1
fi

echo "porta ${PORTA} liberada apos KILL"
