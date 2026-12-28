#!/bin/sh
# Replaces the database with a backup: sh /scripts/restore.sh plms-....dump
# The current database is kept under another name.
set -eu

file="/backups/${1:?Give the name of a backup file}"
[ -f "$file" ] || { echo "There is no $file" >&2; exit 1; }
old="plms_before_$(date -u +%Y%m%d%H%M%S)"
sql() { psql --dbname=postgres --set=ON_ERROR_STOP=1 --quiet "$@"; }

if psql --dbname=postgres -At --command="select 1 from pg_stat_activity where datname = 'plms'" | grep -q .; then
  echo "The database is in use. Stop the API first: docker compose stop api" >&2
  exit 1
fi

# A backup that cannot be read changes nothing, because it fails here.
sql --command='drop database if exists plms_restore'
sql --command='create database plms_restore'
pg_restore --exit-on-error --single-transaction --no-owner --dbname=plms_restore "$file"

sql --single-transaction \
  --command="alter database plms rename to $old" \
  --command='alter database plms_restore rename to plms'
echo "Restored $file. The previous database is now called $old."
