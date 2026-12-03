#!/usr/bin/env bash
# Abre Batuta en el navegador.
# La cámara solo funciona en páginas de "localhost" (o https), por eso hace falta este servidorcito.
cd "$(dirname "$0")" || exit 1
PORT=8642
URL="http://localhost:$PORT/"

if curl -s -o /dev/null "$URL"; then
  echo "Batuta ya estaba encendido en $URL"
  xdg-open "$URL" >/dev/null 2>&1 &
  exit 0
fi

echo "Batuta está en $URL"
echo "Deja esta terminal abierta mientras juegas. Para cerrarlo: Ctrl+C."
(sleep 0.8; xdg-open "$URL" >/dev/null 2>&1) &
exec /usr/bin/python3 -m http.server "$PORT" --bind 127.0.0.1
