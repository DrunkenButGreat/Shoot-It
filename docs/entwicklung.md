# Lokale Entwicklung

[English](en/development.md) · [Zur README](../README.md) · [API-Beispiele](api.md) · [Datenbankschema](../prisma/schema.prisma)

## Node.js und PostgreSQL

Die [CI](../.github/workflows/docker-publish.yml) verwendet Node.js 24 und
PostgreSQL 18. Verwende eine eigene Entwicklungsdatenbank. Die mitgelieferte
Compose-Datei veröffentlicht den Port von `db` nicht auf dem Host.

1. Kopiere bei einem frischen Checkout `.env.example` nach `.env`.
   Behalte eine vorhandene Konfiguration bei.
2. Setze `DATABASE_URL` für die vom Host erreichbare Datenbank, zum Beispiel
   `postgresql://photoshoot:PASSWORT@127.0.0.1:5432/photoshoot_db`.
   Ersetze die Zugangsdaten und kodiere Sonderzeichen in der URL.
3. Setze `AUTH_URL=http://localhost:3000` und einen mit `openssl rand -hex 32`
   erzeugten Wert für `AUTH_SECRET`. Entferne die Zeile `NODE_ENV=production`
   im lokalen Entwicklungsprofil.
4. Führe im Projektverzeichnis die folgenden Befehle aus.

```sh
npm ci
npm run db:generate
node --env-file=.env scripts/migrate.cjs deploy
npm run dev
```

Prüfe [die Bereitschaft](http://localhost:3000/api/ready) und öffne
[die Anwendung](http://localhost:3000). Das Migrationsskript benötigt
`DATABASE_URL` im Prozess. Ist sie bereits exportiert, funktioniert auch
`npm run db:deploy`. Für alte Datenbanken ohne Migrationshistorie nutze
den [Upgrade-Prozess](UPDATES.md). Verwende für Updates kein `db push`.

## Wo liegt was?

| Aufgabe | Einstieg |
| --- | --- |
| Routen und Validierung ändern | [API-Handler](../src/app/api) · [gemeinsame Schemas](../src/lib/validations.ts) · [OpenAPI](../swagger.yml) |
| Berechtigungen prüfen | [Anmeldung](../src/auth.ts) · [Projektrollen](../src/lib/permissions.ts) · [Dateizugriff](../src/lib/upload-access.ts) |
| Oberflächentexte ändern | [Deutsch](../src/dictionaries/de.json) · [Englisch](../src/dictionaries/en.json) |
| Datenmodell erweitern | [Prisma-Schema](../prisma/schema.prisma) · [Migrationen](../prisma/migrations) |
| Änderungen veröffentlichen | [Projektvorgaben](../AGENTS.md) · [Release-Prozess](UPDATES.md#releases-veröffentlichen) · [Changelog](../CHANGELOG.md) |

Nach Schemaänderungen erstellt `npm run db:migrate -- --name beschreibung`
eine Entwicklungsmigration. Prüfe die SQL-Datei auf Datenerhalt und
regeneriere den Client. Mit `npm run db:studio` kannst du Daten einsehen.

## Prüfungen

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

Die folgenden Integrationstests benötigen eine **separate, entbehrliche**
PostgreSQL-Datenbank mit dem Namenssuffix `_test`. Passe die Beispieladresse
an. Die Tests erzeugen temporäre Schemas und entfernen sie wieder.

```sh
export TEST_DATABASE_URL=postgresql://photoshoot:PASSWORT@127.0.0.1:5432/shootit_test
npm run test:migrations
npm run test:registration
npm run test:pocket-id
npm run test:workspace
npm run test:audit:integration
```

Die frühere [Spezifikation](../SPECIFICATION.md), der
[Implementierungsbericht](../IMPLEMENTATION.md) und der [Projektstand](../PROGRESS.md)
sind historische Entwürfe. Für aktuelle Schnittstellen gilt die [API-Referenz](../swagger.yml).
