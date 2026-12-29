# Shoot-It

[Deutsch](README.md)

Shoot-It (PhotoShoot Organizer) is a self-hosted web app for photography teams.
Plan shoots, publish casting calls, compare image selections and deliver approved files.
The interface is available in German and English.

## Docker quick start

For a **new installation**, you need Git, Docker with Compose and OpenSSL.
For an existing installation, follow the [update guide](docs/en/UPDATES.md)
to preserve the database and uploads.

```sh
git clone https://github.com/DrunkenButGreat/Shoot-It.git
cd Shoot-It
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
```

Set `DB_PASSWORD` in `.env` to the first value and `AUTH_SECRET` to the second.
Compose builds the database URL. Keep `AUTH_URL=http://localhost:3000`
when running locally.

**The first account becomes the instance administrator.** Restrict access
until you register. By default, Compose publishes port 3000 on all network
interfaces.

```sh
docker compose up -d --wait
curl -fsS http://localhost:3000/api/ready
```

Once `status` is `ok`, [create your account](http://localhost:3000/signup).
You can then limit registration at `/admin`.

## Documentation

| Goal | Guide |
| --- | --- |
| Run a shoot from planning to approval | [Project guide](docs/en/projects.md) |
| Set up Docker, PostgreSQL, the public URL and reverse proxy | [Configuration and environment variables](docs/en/configuration.md) |
| Configure invitations, Google, SMTP and guest applications | [Administration and integrations](docs/en/administration.md) · [Pocket ID](docs/en/POCKET-ID.md) |
| Manage uploads, local folders and EXIF dates | [Media storage and import](docs/en/media.md) |
| Work with the API | [Authentication and examples](docs/en/api.md) · [Swagger / OpenAPI](swagger.yml) |
| Develop and test locally | [Development environment](docs/en/development.md) |
| Update or recover an installation | [Docker updates](docs/en/UPDATES.md) · [QNAP and updater](docs/en/QNAP-UPDATES.md) |

[Changelog](CHANGELOG.md) · [Releases](https://github.com/DrunkenButGreat/Shoot-It/releases) · [Report an issue](https://github.com/DrunkenButGreat/Shoot-It/issues)
