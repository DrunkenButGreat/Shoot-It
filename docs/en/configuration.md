# Docker and configuration

[Deutsch](../konfiguration.md) · [README](../../README.en.md) · [Quick start](../../README.en.md#docker-quick-start) · [Local development](development.md)

The [Compose file](../../docker-compose.yml) starts `db` (PostgreSQL 18) and
`app` (the published Shoot-It image). It does not build the local checkout.
These settings assume the supplied file without custom overrides.

## Environment variables

For a fresh installation, copy the [template](../../.env.example) to `.env`
beside the Compose file. Generate two independent values with
`openssl rand -hex 32`, one for each secret. Keep this file out of version control.

| Variable | Effect |
| --- | --- |
| `DB_PASSWORD` | Initial password for the `photoshoot` role. Compose inserts it into the connection URL. Hex values need no URL encoding. |
| `AUTH_SECRET` | Protects sessions and the stored Pocket ID secret. Keep the same value across restarts and back it up separately. |
| `AUTH_URL` | Browser origin including scheme and port where relevant. Use `http://localhost:3000` locally or the external HTTPS origin behind a proxy. |
| `POSTGRES_VOLUME_TARGET` | The template sets `/var/lib/postgresql` for fresh PostgreSQL 18 installations. Without the variable Compose falls back to `/var/lib/postgresql/data` for compatibility. |
| `SHOOT_IT_IMAGE` | Defaults to `ghcr.io/drunkenbutgreat/shoot-it:latest`. Pin a release by specifying the full image name with a published tag or digest. |
| `NODE_ENV` | Keep `production` for the published image. |
| `DATABASE_URL` | For Node and Prisma on the host. Compose overrides it inside the app container with `postgresql://photoshoot:<DB_PASSWORD>@db:5432/photoshoot_db`. |
| `LOCAL_MEDIA_PATH` | Optional [import directory](media.md#import-local-folders) on the Docker host. Leave empty to hide import controls. |

[Google, SMTP, reCAPTCHA and application limits](administration.md) are optional.
Configure [Pocket ID](POCKET-ID.md) and the home, login and signup images at `/admin`.

## Public address and reverse proxy

1. Use a dedicated origin such as `https://shoot.example.org`, without a
   subpath. Set `AUTH_URL` to this address.
2. Forward requests from the HTTPS proxy to port 3000 of the app. Preserve the
   original host and external scheme. For a proxy on the same host you can
   replace the `3000:3000` port mapping with `127.0.0.1:3000:3000`.
3. Route `/api/uploads/` through the app for access checks and video byte ranges.
   Exclude uploads and private API responses from shared caches. Check
   [upload limits](media.md).
4. Check the public Shoot-It URL under **Administration → Pocket ID**.
   A saved value takes precedence over `AUTH_URL` and the older `NEXTAUTH_URL`,
   even when Pocket ID is disabled. Clear it to use the environment.
   After a domain change, update provider callbacks and sign in again.

## Apply changes

For new app variables on a running installation with unchanged database credentials,
recreate the app container. First check that the configured image matches your installed version.

```sh
docker compose config --quiet
docker compose up -d --no-deps --force-recreate --wait app
docker compose ps
curl -fsS http://localhost:3000/api/ready
```

Restarting the same container will not reload environment variables.
Running `docker compose config` without `--quiet` can print secrets.
Changing `DB_PASSWORD` in the file does not update an existing PostgreSQL
role. Coordinate password rotation with the database.

## Preserve data

| Storage | Contents |
| --- | --- |
| `photoshoot_db_data` | PostgreSQL on new default installations |
| `photoshoot_uploads` → `/app/uploads` | Originals, previews, profile photos and any one-time legacy migration backup |
| `.env` and custom Compose files | Secrets, credentials, image and mount settings for recovery |

Back up the live database and uploads at the same point in time. Keep a
protected copy of the configuration. Test restoration separately. Older
installations may store PostgreSQL data in anonymous volumes. Verify the
data transfer before changing any mount target. `docker compose down -v`
can delete data.

The image runs [migrations](../../scripts/migrate.cjs) on startup.
`/api/health` reports status, time and version. `/api/ready` also reads the
database. For HTTP 503 or startup issues check connectivity and migrations
with `docker compose logs --tail=100 app db`. For `Interrupted startup migration`
follow the [recovery guide](QNAP-UPDATES.md#automatic-migration-at-app-start-1160).
Read the [update steps](UPDATES.md) before changing versions.
