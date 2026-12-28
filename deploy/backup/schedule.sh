#!/bin/sh
# Makes a backup when the newest one is a day old, also after the server was
# off for a while. A failed one is tried again after ten minutes.
set -u

while true; do
  if ! find /backups -name 'plms-*.dump' -mmin -1435 | grep -q .; then
    sh /scripts/backup.sh || echo "The backup failed" >&2
  fi
  sleep 600
done
