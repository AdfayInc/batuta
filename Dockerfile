# Batuta en un contenedor: el juego son archivos estáticos (HTML, JS, muestras, modelos), así que
# basta un nginx que los sirva. Todo corre en el navegador del jugador; el servidor no procesa nada.
#
#   docker build -t batuta .
#   docker run --rm -p 8080:8080 batuta        ->  http://localhost:8080
#
# OJO: la cámara del navegador solo funciona con https (o en localhost). Al subirlo, ponlo detrás
# de algo que dé https (en el servidor, el túnel de Cloudflare; ver docker-compose.yml).
FROM nginx:1.27-alpine

# Puerto donde escucha. Plataformas como Cloud Run, Render o Railway lo cambian con PORT.
ENV PORT=8080

# La imagen llena ${PORT} de esta plantilla al arrancar y la deja en /etc/nginx/conf.d/default.conf
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template

# Solo lo que necesita el navegador (sin pruebas, herramientas ni documentación)
WORKDIR /usr/share/nginx/html
RUN rm -f index.html 50x.html
COPY index.html creditos.html ./
COPY css ./css
COPY js ./js
COPY vendor ./vendor
COPY models ./models
COPY samples ./samples
COPY voces ./voces

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/" || exit 1
