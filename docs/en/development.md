# Local development

[Deutsch](../entwicklung.md) · [README](../../README.en.md) · [API examples](api.md) · [Database schema](../../prisma/schema.prisma)

## Node.js and PostgreSQL

[CI](../../.github/workflows/docker-publish.yml) uses Node.js 24 and PostgreSQL 18.
Use a dedicated development database. The supplied Compose file does not
publish the database port to the host.

1. For a fresh checkout copy `.env.example` to `.env`. Preserve existing settings.
2. Set `DATABASE_URL` to the database reachable from the host, for example
   `postgresql://photoshoot:PASSWORD@127.0.0.1:5432/photoshoot_db`.
   Substitute your credentials and URL-encode special characters.
3. Set `AUTH_URL=http://localhost:3000` and generate `AUTH_SECRET` with
   `openssl rand -hex 32`. Remove `NODE_ENV=production` for local development.
4. Run these commands from the repository root.

```sh
npm ci
npm run db:generate
node --env-file=.env scripts/migrate.cjs deploy
npm run dev
```

Check [readiness](http://localhost:3000/api/ready) and open
[the app](http://localhost:3000). The migration script needs `DATABASE_URL`
in the process environment. If already exported, `npm run db:deploy` also works.
For legacy databases without migration history, follow the [upgrade guide](UPDATES.md).
Avoid `db push` for upgrades.

## Source map

| Task | Start here |
| --- | --- |
| Change routes and validation | [API handlers](../../src/app/api) · [Shared schemas](../../src/lib/validations.ts) · [OpenAPI](../../swagger.yml) |
| Check permissions | [Authentication](../../src/auth.ts) · [Project roles](../../src/lib/permissions.ts) · [Media access](../../src/lib/upload-access.ts) |
| Change interface text | [German](../../src/dictionaries/de.json) · [English](../../src/dictionaries/en.json) |
| Extend the data model | [Prisma schema](../../prisma/schema.prisma) · [Migrations](../../prisma/migrations) |
| Publish changes | [Project rules](../../AGENTS.md) · [Release process](UPDATES.md#release-maintainer-contract) · [Changelog](../../CHANGELOG.md) |

After changing the schema, use `npm run db:migrate -- --name description`
to create a development migration. Review SQL for data preservation and
regenerate the client. Use `npm run db:studio` to inspect data.

## Checks

```sh
npm run lint
npm run test:audit
npm run test:design
npm run test:models
node scripts/test-gallery-size.cjs
node scripts/test-gallery-scroll.cjs
node scripts/test-gallery-previews.cjs
node scripts/test-selection-gallery.cjs
npm run build -- --webpack
```

The following integration tests need a **separate disposable** PostgreSQL database
with a name ending in `_test`. Adjust the example connection string.
Tests create temporary schemas and remove them afterwards.

```sh
export TEST_DATABASE_URL=postgresql://photoshoot:PASSWORD@127.0.0.1:5432/shootit_test
npm run test:migrations
npm run test:registration
npm run test:pocket-id
npm run test:workspace
npm run test:audit:integration
```

The original [specification](../../SPECIFICATION.md), [implementation report](../../IMPLEMENTATION.md)
and [progress summary](../../PROGRESS.md) are historical documents.
Use the [API reference](../../swagger.yml) for current interfaces.
