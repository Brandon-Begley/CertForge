#!/bin/sh
# CertForge installer: runs the published images with Docker Compose. Nothing is built.
#
#   curl -fsSL https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/deploy/install.sh | sh -s -- https://certforge.example.com
#
# The argument is the URL people will use to reach CertForge (default http://localhost:3000).
# Installs into ./certforge (set CERTFORGE_DIR to change). Running it again keeps your existing .env and
# only pulls newer images. Needs: docker with the compose plugin, curl, openssl.
set -eu

URL="${1:-http://localhost:3000}"
DIR="${CERTFORGE_DIR:-certforge}"
RAW="https://raw.githubusercontent.com/Brandon-Begley/CertForge/main"

for cmd in docker curl openssl; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "CertForge install: $cmd is required" >&2; exit 1; }
done
docker compose version >/dev/null 2>&1 || { echo "CertForge install: the Docker Compose plugin is required" >&2; exit 1; }
case "$URL" in
  http://*|https://*) ;;
  *) echo "CertForge install: the URL must start with http:// or https://" >&2; exit 1 ;;
esac

mkdir -p "$DIR"
cd "$DIR"
curl -fsSL -o docker-compose.yml "$RAW/deploy/docker-compose.images.yml"

if [ -f .env ]; then
  echo "Keeping the existing .env in $(pwd)"
else
  curl -fsSL -o .env.tmp "$RAW/.env.example"
  # Secrets are generated here and never leave this machine. "|" as the sed delimiter: base64 has no "|".
  sed -e "s|^CERTFORGE_URL=.*|CERTFORGE_URL=$URL|" \
      -e "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=$(openssl rand -base64 32)|" \
      -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" \
      .env.tmp > .env
  rm -f .env.tmp
  chmod 600 .env
  echo "Wrote $(pwd)/.env with new secrets. Keep a copy of it somewhere private."
fi

docker compose pull
docker compose up -d

PORT=$(sed -n 's/^CERTFORGE_PORT=//p' .env); BIND=$(sed -n 's/^CERTFORGE_BIND=//p' .env)
echo
echo "CertForge is starting (first start takes about a minute while it installs the bundled certifications)."
echo "Listening on ${BIND:-127.0.0.1}:${PORT:-3000}. Open $URL and create the administrator."
echo "For other devices, put a reverse proxy or Tailscale Serve in front, or set CERTFORGE_BIND in .env (see docs/deployment.md)."
