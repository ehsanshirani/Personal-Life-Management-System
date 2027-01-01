# Running on a server

The setup is explained in [ADR 0009](decisions/0009-deployment.md). All commands run in the `deploy` folder on the server.

## Requirements

- A Linux server with Docker and the Compose plugin. Building the images needs about 4 GB of memory; add swap on a smaller server.
- A domain name with an A record that points to the server. Do not add an AAAA record: the Docker networks use IPv4 only, so visitors over IPv6 would all count as one address for the sign-in limit.
- Open ports 80 and 443. No other port of the app is published.

## First start

1. Clone the repository on the server and go to `deploy`.
2. Copy `.env.example` to `.env`, set the domain and the database password, and run `chmod 600 .env`.
3. Start everything: `docker compose up --build --detach --wait`
4. Set your email and password: `docker compose exec api node dist/cli/set-user.js`
5. Open `https://<domain>`.

The database password is used only when the database is created. Changing it in `.env` later locks the app out.

For the mobile app, set `EXPO_PUBLIC_API_URL=https://<domain>/api`.

## Update

```sh
sh update.sh
```

It gets the newest version, builds it, makes a backup, and restarts what changed.

## Backups

One backup a day is written to `deploy/backups`. To make one now:

```sh
docker compose exec backup sh /scripts/backup.sh
```

Copy the folder regularly to another computer, for example with `rsync` or `scp`. The files hold all your data, unencrypted.

To restore one:

```sh
docker compose stop api
docker compose exec backup sh /scripts/restore.sh plms-20270101T000000Z.dump
docker compose up --detach --wait
```

The last command also applies migrations that are newer than the backup. The restore prints the name of the previous database. When everything is in order, remove it with:

```sh
docker compose exec postgres dropdb -U plms <name>
```

To move existing data from the development database to the server, create a backup of it and restore it the same way:

```sh
docker compose exec -T postgres pg_dump -U plms --format=custom plms > plms-local.dump
```

Run that in the root of the repository on the development computer, in a shell that keeps binary output, such as Git Bash. Then copy the file to `deploy/backups` on the server.

## Notifications

Notifications need no setup. The server creates its own key on first use and keeps it in the database, so a restored backup still fits the browsers that subscribed before.

The API sends each notification to the push service of the browser, so the server must be able to open HTTPS connections to:

| Browser         | Hosts                                                             |
| --------------- | ----------------------------------------------------------------- |
| Chrome          | `fcm.googleapis.com`, `jmt17.google.com`                          |
| Edge            | `*.notify.windows.com`, and `fcm.googleapis.com` on other systems |
| Firefox         | `*.push.services.mozilla.com`                                     |
| Safari, and iOS | `*.push.apple.com`                                                |

So notifications for Chrome pass through servers of Google, and those for Edge through servers of Microsoft. They are encrypted end to end: only the browser can read them. The push service still learns the address of the server, the time, and the domain of the app.

## Problems

- `docker compose ps` shows the state of each service, and `docker compose logs <service>` its messages.
- No certificate: check that the domain points to the server and that ports 80 and 443 are open, then read the messages of `proxy`.
- No notifications: send a test one from the settings page. `docker compose logs api` shows the HTTP status of the push service, or the code of a network error.
