# Docker und Konfiguration

[English](en/configuration.md) · [Zur README](../README.md) · [Erster Start](../README.md#schnellstart-mit-docker) · [Lokale Entwicklung](entwicklung.md)

Die [Compose-Datei](../docker-compose.yml) startet `db` (PostgreSQL 18) und
`app` (das veröffentlichte Shoot-It-Image). Sie baut den lokalen Quellcode nicht.
Die folgenden Einstellungen gelten für diese Datei ohne eigene Overrides.

## Umgebungsvariablen

Kopiere bei einer Neuinstallation die [Vorlage](../.env.example) nach `.env`
neben die Compose-Datei. Ersetze beide Platzhalter für die Geheimnisse.
Verwende getrennte, zufällige Werte und bewahre die Datei außerhalb der
Versionsverwaltung auf. Einmal pro Wert genügt `openssl rand -hex 32`.

| Variable | Wirkung |
| --- | --- |
| `DB_PASSWORD` | Passwort für die erste Einrichtung der Rolle `photoshoot`. Compose setzt es auch in die Verbindungs-URL ein. Hexadezimalwerte benötigen keine URL-Kodierung. |
| `AUTH_SECRET` | Schlüssel für Sitzungen und das gespeicherte Pocket-ID-Secret. Für alle Neustarts beibehalten und separat sichern. |
| `AUTH_URL` | Browseradresse mit Protokoll und ggf. Port, lokal `http://localhost:3000`. Bei einem Proxy die externe HTTPS-Adresse eintragen. |
| `POSTGRES_VOLUME_TARGET` | Bei neuen PostgreSQL-18-Installationen `/var/lib/postgresql` aus der Vorlage. Ohne Variable verwendet Compose aus Kompatibilitätsgründen `/var/lib/postgresql/data`. |
| `SHOOT_IT_IMAGE` | Standard ist `ghcr.io/drunkenbutgreat/shoot-it:latest`. Für eine feste Version den vollständigen Image-Namen mit veröffentlichtem Versions-Tag oder Digest setzen. |
| `NODE_ENV` | Für das fertige Image `production` belassen. |
| `DATABASE_URL` | Für Node und Prisma auf dem Host. Compose überschreibt diesen Wert im App-Container mit `postgresql://photoshoot:<DB_PASSWORD>@db:5432/photoshoot_db`. |
| `LOCAL_MEDIA_PATH` | Optionaler [Importordner](medien.md#lokale-ordner-importieren) auf dem Host. Leer lassen, wenn kein Import gewünscht ist. |

[Google, SMTP, reCAPTCHA und Bewerbungslimits](administration.md) sind optional.
[Pocket ID](POCKET-ID.md) und die Bilder für Startseite, Anmeldung und Registrierung verwaltest du in `/admin`.

## Öffentliche Adresse und Reverse Proxy

1. Richte eine eigene Domain ein, zum Beispiel `https://shoot.example.org`.
   Verwende die Wurzel der Domain ohne Unterpfad. Setze `AUTH_URL` auf diese Adresse.
2. Leite Anfragen vom HTTPS-Proxy intern an Port 3000 der App weiter.
   Übermittle den ursprünglichen Host und das externe Protokoll. Wenn der Proxy
   auf demselben Host läuft, kannst du in der Compose-Datei die Portfreigabe
   `3000:3000` durch `127.0.0.1:3000:3000` ersetzen.
3. Leite auch `/api/uploads/` durch die App. Sie prüft Berechtigungen und
   unterstützt Byte-Bereiche für Videos. Schließe diese Antworten und private
   API-Antworten vom gemeinsamen Proxy-Cache aus. Beachte die [Uploadgrenzen](medien.md).
4. Prüfe unter **Administration → Pocket ID** die öffentliche Shoot-It-URL.
   Ein gespeicherter Wert hat auch bei deaktiviertem Pocket ID Vorrang vor
   `AUTH_URL` und dem älteren `NEXTAUTH_URL`. Das Feld leer lassen, wenn
   die Umgebung maßgeblich sein soll. Nach einem Domainwechsel neu anmelden
   und die Callback-Adressen der Anmeldeanbieter aktualisieren.

## Änderungen übernehmen

Für geänderte App-Variablen auf einer laufenden Installation mit unverändertem
Datenbankzugang reicht es, den App-Container neu zu erstellen. Prüfe vorher,
dass das konfigurierte Image zur installierten Version passt.

```sh
docker compose config --quiet
docker compose up -d --no-deps --force-recreate --wait app
docker compose ps
curl -fsS http://localhost:3000/api/ready
```

Ein Neustart desselben Containers lädt keine neuen Umgebungsvariablen.
`docker compose config` ohne `--quiet` kann Geheimnisse ausgeben.
Ein geändertes `DB_PASSWORD` in der Datei ändert das Passwort einer vorhandenen
PostgreSQL-Rolle nicht. Koordiniere eine Rotation mit der Datenbank.

## Daten erhalten

| Speicher | Inhalt |
| --- | --- |
| `photoshoot_db_data` | PostgreSQL bei einer neuen Standardinstallation |
| `photoshoot_uploads` → `/app/uploads` | Originale, Vorschauen, Profilbilder und ggf. die einmalige Sicherung vor der Altdatenmigration |
| `.env` und eigene Compose-Dateien | Schlüssel, Zugangsdaten, Image und Mounts für die Wiederherstellung |

Sichere die tatsächlich verwendete Datenbank und die Uploads zum gleichen Stand.
Bewahre die Konfiguration geschützt mit auf. Prüfe die Wiederherstellung getrennt
von der laufenden Instanz. Bei älteren Installationen kann PostgreSQL in einem
anonymen Volume liegen. Ändere das Mount-Ziel dort erst nach einer geprüften
Datenübernahme. `docker compose down -v` kann die Daten löschen.

Beim Start führt das Image [Migrationen](../scripts/migrate.cjs) aus.
`/api/health` meldet Status, Uhrzeit und Version. `/api/ready` liest zusätzlich
aus der Datenbank. Bei HTTP 503 oder ausbleibendem Start prüfe mit
`docker compose logs --tail=100 app db` die Verbindung und Migrationen.
Bei `Interrupted startup migration` folge der [Wiederherstellungsanleitung](QNAP-UPDATES.md#migration-beim-app-start).
Vor einem Versionswechsel die [Update-Schritte](UPDATES.md) lesen.
