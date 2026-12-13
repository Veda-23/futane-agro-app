#!/bin/sh
set -e

CERT_PATH="/etc/letsencrypt/live/${APP_DOMAIN}/fullchain.pem"

if [ -n "${APP_DOMAIN}" ] && [ -f "${CERT_PATH}" ]; then
    echo "[gateway] TLS certificate found for ${APP_DOMAIN}. Enabling HTTPS configuration."
    envsubst '${APP_DOMAIN}' < /etc/nginx/nginx-ssl.conf.template > /etc/nginx/nginx.conf
else
    echo "[gateway] No TLS certificate found at ${CERT_PATH}. Starting in HTTP-only bootstrap mode."
    cp /etc/nginx/nginx-http.conf /etc/nginx/nginx.conf
fi

exec nginx -g "daemon off;"
