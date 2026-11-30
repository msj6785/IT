FROM docker.io/nginxinc/nginx-unprivileged:stable-alpine
COPY dist/ /usr/share/nginx/html/
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/api-config.js /usr/share/nginx/html/runtime-config.js
EXPOSE 8080
