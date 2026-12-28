#!/bin/sh
# Updates the server to the newest version, after a backup.
set -eu
cd "$(dirname "$0")"

git pull --ff-only
docker compose build
docker compose exec backup sh /scripts/backup.sh
docker compose up --detach --wait
docker image prune --force
