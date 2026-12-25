#!/bin/bash
# Serves the app at https://DOMAIN on an Ubuntu server, with a free Let's Encrypt certificate that renews itself.
#
#   sudo bash https-setup.sh school.example.com [email-for-warnings]
#
# Before: the DNS of DOMAIN points to this server, ports 80 and 443 are free and open in the cloud's own firewall,
# the frontend is deployed in WEB_ROOT and the backend runs on BACKEND. Safe to run again.

set -euo pipefail

DOMAIN="${1:-}"
EMAIL="${2:-}"
WEB_ROOT="${WEB_ROOT:-/var/www/school-frontend/build}"
BACKEND="${BACKEND:-http://127.0.0.1:9090}"
MAX_UPLOAD="${MAX_UPLOAD:-20m}"   # keep in step with MAX_FILE_SIZE of the backend
ACME_ROOT=/var/www/letsencrypt
SITE=/etc/nginx/sites-available/school-app

fail() { echo "ERROR: $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || fail "run this with sudo"
[[ "$DOMAIN" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || fail "give the domain, for example school.example.com"
[ -f "$WEB_ROOT/index.html" ] || fail "no frontend in $WEB_ROOT; deploy it first"

# Nothing is changed while something else answers on these ports
for port in 80 443; do
    owner=$(ss -Hltnp "sport = :$port" | grep -v '"nginx"' || true)
    [ -z "$owner" ] || fail "port $port is in use: $owner"
done
getent ahostsv4 "$DOMAIN" >/dev/null || fail "$DOMAIN has no address in DNS yet"

echo "== Installing nginx and certbot"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq nginx certbot

# Oracle's Ubuntu images refuse everything that is not listed
if iptables -S INPUT | grep -q -- '-j REJECT'; then
    for port in 443 80; do
        iptables -C INPUT -p tcp --dport $port -j ACCEPT 2>/dev/null || iptables -I INPUT -p tcp --dport $port -j ACCEPT
    done
    # Only these two lines go into the saved rules; saving everything would freeze Docker's own rules in them
    if [ -f /etc/iptables/rules.v4 ]; then
        for port in 443 80; do
            rule="-A INPUT -p tcp -m tcp --dport $port -j ACCEPT"
            grep -qxF -- "$rule" /etc/iptables/rules.v4 || sed -i "0,/^-A INPUT/s//$rule\n-A INPUT/" /etc/iptables/rules.v4
        done
        iptables-restore --test /etc/iptables/rules.v4 || fail "/etc/iptables/rules.v4 is not valid any more"
    fi
fi

mkdir -p "$ACME_ROOT"

# "listen" for IPv4, and for IPv6 where the server has it
listen() {
    echo "    listen $1;"
    if [ -f /proc/net/if_inet6 ]; then echo "    listen [::]:$1;"; fi
}

http_part() {
    cat <<EOF
server {
$(listen 80)
    server_name $DOMAIN;
    location /.well-known/acme-challenge/ { root $ACME_ROOT; }
    location / { return 301 https://\$host\$request_uri; }
}
EOF
}

https_part() {
    cat <<EOF

map \$uri \$school_cache {
    default      "no-cache";
    ~^/static/   "public, max-age=31536000, immutable";
    ~^/api/      "";
}

server {
$(listen "443 ssl http2")
    server_name $DOMAIN;

    ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:school:10m;

    root $WEB_ROOT;
    index index.html;
    client_max_body_size $MAX_UPLOAD;
    server_tokens off;

    gzip on;
    gzip_min_length 1024;
    gzip_types text/css application/javascript application/json image/svg+xml;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Cache-Control \$school_cache;

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location /static/ {
        try_files \$uri =404;
    }

    location /api/ {
        proxy_pass $BACKEND;
        proxy_set_header Host \$host;
        # Only the address nginx itself sees: whatever a visitor claims in this header is dropped
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 10m;          # making or restoring a backup
        proxy_max_temp_file_size 0;      # large downloads pass through without a copy on disk
    }
}
EOF
}

activate() {
    ln -sfn "$SITE" /etc/nginx/sites-enabled/school-app
    rm -f /etc/nginx/sites-enabled/default
    nginx -t
    systemctl enable --now nginx
    systemctl reload nginx
}

if [ ! -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    echo "== Asking Let's Encrypt for a certificate"
    http_part > "$SITE"
    activate
    account=(--register-unsafely-without-email)
    [ -n "$EMAIL" ] && account=(--email "$EMAIL" --no-eff-email)
    certbot certonly --webroot -w "$ACME_ROOT" -d "$DOMAIN" --non-interactive --agree-tos "${account[@]}" \
        --deploy-hook "systemctl reload nginx"
fi

echo "== Switching the site to https"
{ http_part; https_part; } > "$SITE"
activate
systemctl enable --now certbot.timer
certbot renew --dry-run --cert-name "$DOMAIN" || echo "WARNING: the test of the renewal failed; the certificate works for now, but look into it"

for path in / /api/setup/status; do
    code=$(curl -sS -o /dev/null -w '%{http_code}' --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN$path" || true)
    echo "https://$DOMAIN$path answers $code"
    [ "$code" = 200 ] || fail "https://$DOMAIN$path does not answer as it should"
done
echo "Done. Now enter https://$DOMAIN in the app under Settings > Installation > Address of this app."
