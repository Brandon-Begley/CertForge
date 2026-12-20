#!/bin/sh
# CertForge backup service (runs in the postgres image, so pg_dump always matches the server version).
#
# Every day at CERTFORGE_BACKUP_TIME (HH:MM, UTC) and whenever an administrator presses "Back up now"
# (the web app creates /backups/.run-now), it writes one backup set:
#   certforge-<stamp>.dump       pg_dump custom format: accounts, settings, progress, installed packs
#   certforge-<stamp>-data.tgz   the app data volume, including secrets/encryption.key
# and keeps the newest CERTFORGE_BACKUP_KEEP sets. Status goes to /backups/.status.json for the admin page.
# It sleeps between checks and uses a few MB of memory.
set -u

DIR=/backups
DATA=/appdata
KEEP="${CERTFORGE_BACKUP_KEEP:-14}"
AT="${CERTFORGE_BACKUP_TIME:-03:30}"
OWNER="${CERTFORGE_BACKUP_UID:-1000}:${CERTFORGE_BACKUP_GID:-1000}"
export PGPASSWORD="${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"

case "$KEEP" in '' | *[!0-9]*) KEEP=14 ;; esac
[ "$KEEP" -lt 1 ] && KEEP=1
case "$AT" in [0-2][0-9]:[0-5][0-9]) ;; *) echo "CERTFORGE_BACKUP_TIME must be HH:MM, got '$AT'; using 03:30" >&2; AT=03:30 ;; esac

mkdir -p "$DIR"
chown "$OWNER" "$DIR" 2>/dev/null
chmod 0750 "$DIR"

json_escape() { printf '%s' "$1" | tr -d '\000-\037' | sed 's/\\/\\\\/g; s/"/\\"/g'; }

write_status() { # ok stamp error
  now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  if [ "$1" = true ]; then last_ok="$now"; fi
  printf '{"lastRunAt":"%s","ok":%s,"lastSuccessAt":%s,"latest":%s,"error":%s,"keep":%s,"time":"%s"}\n' \
    "$now" "$1" \
    "$([ -n "${last_ok:-}" ] && printf '"%s"' "$last_ok" || printf null)" \
    "$([ -n "$2" ] && printf '"%s"' "$2" || printf null)" \
    "$([ -n "$3" ] && printf '"%s"' "$(json_escape "$3")" || printf null)" \
    "$KEEP" "$AT" >"$DIR/.status.json.tmp"
  mv "$DIR/.status.json.tmp" "$DIR/.status.json"
  chown "$OWNER" "$DIR/.status.json" 2>/dev/null
}

prune() {
  ls -1 "$DIR" | grep -E '^certforge-[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{4}Z\.dump$' | sort -r | tail -n +"$((KEEP + 1))" |
    while read -r f; do
      rm -f "$DIR/$f" "$DIR/${f%.dump}-data.tgz"
    done
}

run_backup() {
  stamp=$(date -u +%Y-%m-%dT%H%MZ)
  base="$DIR/certforge-$stamp"
  err="$DIR/.last-error"
  : >"$err"
  if pg_dump -h db -U certforge -d certforge --format=custom --file="$base.dump.partial" 2>>"$err" &&
    tar czf "$base-data.tgz.partial" -C "$DATA" . 2>>"$err"; then
    mv "$base.dump.partial" "$base.dump"
    mv "$base-data.tgz.partial" "$base-data.tgz"
    chmod 0640 "$base.dump" "$base-data.tgz"
    chown "$OWNER" "$base.dump" "$base-data.tgz" 2>/dev/null
    prune
    write_status true "certforge-$stamp" ""
    echo "backup written: certforge-$stamp ($(du -h "$base.dump" | cut -f1) database, $(du -h "$base-data.tgz" | cut -f1) data)"
  else
    rm -f "$base.dump.partial" "$base-data.tgz.partial"
    msg=$(tail -n 3 "$err" | tr '\n' ' ')
    write_status false "" "${msg:-backup failed}"
    echo "backup FAILED: $msg" >&2
  fi
  rm -f "$err"
}

trap 'exit 0' TERM INT
last_ok=$(sed -n 's/.*"lastSuccessAt":"\([^"]*\)".*/\1/p' "$DIR/.status.json" 2>/dev/null)
echo "CertForge backups: daily at $AT UTC, keeping $KEEP"
last_day=""
while :; do
  if [ -e "$DIR/.run-now" ]; then
    rm -f "$DIR/.run-now"
    run_backup
  fi
  today=$(date -u +%F)
  if [ "$(date -u +%H:%M)" = "$AT" ] && [ "$last_day" != "$today" ]; then
    last_day="$today"
    run_backup
  fi
  sleep 20 &
  wait $!
done
