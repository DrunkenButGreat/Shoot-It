# Shoot-It

[English](README.en.md)

Shoot-It (PhotoShoot Organizer) ist eine selbst gehostete Webanwendung für Fototeams.
Plane ein Shooting, veröffentliche ein Casting, vergleiche die Bildauswahl im Team
und liefere die freigegebenen Dateien aus. Die Oberfläche ist auf Deutsch und Englisch verfügbar.

## Schnellstart mit Docker

Für eine **neue Installation** brauchst du Git, Docker mit Compose und OpenSSL.
Bei einer bestehenden Installation folge der [Update-Anleitung](docs/UPDATES.md),
damit Datenbank und Uploads erhalten bleiben.

```sh
git clone https://github.com/DrunkenButGreat/Shoot-It.git
cd Shoot-It
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
```

Trage die erste Ausgabe als `DB_PASSWORD` und die zweite als `AUTH_SECRET` in
`.env` ein. Compose setzt die Datenbankadresse selbst zusammen. Für den lokalen
Start kannst du `AUTH_URL=http://localhost:3000` beibehalten.

**Das erste Konto erhält die Administration der Instanz.** Halte den Zugriff
bis zur Registrierung privat. Compose veröffentlicht Port 3000 standardmäßig
auf allen Netzwerkschnittstellen.

```sh
docker compose up -d --wait
curl -fsS http://localhost:3000/api/ready
```

Sobald `status` den Wert `ok` hat, [erstelle dein Konto](http://localhost:3000/signup).
Unter `/admin` kannst du anschließend die Registrierung einschränken.

## Dokumentation

| Ziel | Anleitung |
| --- | --- |
| Ein Shooting von der Planung bis zur Abnahme durchführen | [Projektleitfaden](docs/projekte.md) |
| Docker, Datenbank, öffentliche URL und Reverse Proxy einrichten | [Konfiguration und Umgebungsvariablen](docs/konfiguration.md) |
| Einladungen, Google, SMTP und Gastbewerbungen konfigurieren | [Administration und Integrationen](docs/administration.md) · [Pocket ID](docs/POCKET-ID.md) |
| Uploads, lokale Ordner und EXIF-Daten verwalten | [Medienspeicher und Import](docs/medien.md) |
| Die API verwenden | [Anmeldung und Beispiele](docs/api.md) · [Swagger / OpenAPI](swagger.yml) |
| Lokal entwickeln und testen | [Entwicklungsumgebung](docs/entwicklung.md) |
| Aktualisieren oder wiederherstellen | [Docker-Updates](docs/UPDATES.md) · [QNAP und Updater](docs/QNAP-UPDATES.md) |

[Versionsverlauf](CHANGELOG.md) · [Releases](https://github.com/DrunkenButGreat/Shoot-It/releases) · [Fehler melden](https://github.com/DrunkenButGreat/Shoot-It/issues)
