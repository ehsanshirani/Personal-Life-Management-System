#!/bin/sh
# Writes one backup and removes the old ones. An incomplete file never gets
# the name of a backup.
set -eu
umask 077

file="/backups/plms-$(date -u +%Y%m%dT%H%M%SZ).dump"
trap 'rm -f "$file.part"' EXIT

pg_dump --format=custom --file="$file.part"
pg_restore --list "$file.part" > /dev/null
mv "$file.part" "$file"

find /backups -name 'plms-*.dump' -mtime "+${BACKUP_KEEP_DAYS:-30}" -delete
echo "Saved $file"
