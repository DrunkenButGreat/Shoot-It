# Docker-Updates

[English](en/UPDATES.md) · [Zur README](../README.md)

Für manuelle Updates ersetzt du den App-Container. Optional übernimmt das
ein [separater Updater](../deploy/docker-compose.updater.yml). Die App migriert
die Datenbank vor dem Start des Webservers. Der frühere Linux-Dienst mit
systemd wird nicht mehr ausgeliefert.

Für Container Station gibt es eine [QNAP-Anleitung](QNAP-UPDATES.md) mit
Betriebsarten, Sicherungspfaden und Wiederherstellung.

## Manuell aktualisieren

Sichere die laufende Datenbank, die zugehörigen Uploads und die Konfiguration.
Kontrolliere, dass kein Updater arbeitet. Ersetze anschließend nur die App.

```sh
docker compose pull app
docker compose up -d --no-deps --wait --wait-timeout 120 app
```

Der Standardbefehl im Image startet die Migration. `latest` folgt den geprüften
stabilen Releases. Für eine bestimmte Version setze
`SHOOT_IT_IMAGE=ghcr.io/drunkenbutgreat/shoot-it:<version>` in `.env`.
Ein fest eingetragener Digest bleibt beim Pull unverändert.

Seit Version 1.16.0 erstellt der App-Start bei unveränderten Datenbanken
aus 1.8.x bis 1.11.x ohne Migrationshistorie eine geprüfte Sicherung und
registriert den Ausgangsstand. Für neue und bereits migrierte Datenbanken
laufen die ausstehenden Migrationen. Erst danach startet der Webserver.
Große Sicherungen können das Zeitlimit von Compose überschreiten. Prüfe
in diesem Fall die Logs und lass die Migration fertiglaufen.

Nur die erstmalige Altdatenübernahme erzeugt auf diesem Weg eine automatische
Datenbanksicherung. Für Uploads und spätere manuelle Updates brauchst du
eigene Sicherungen. Beachte die [Hinweise zur Wiederherstellung](QNAP-UPDATES.md#migration-beim-app-start).

## Ältere Installationen übernehmen

Bei der Einführung des Instanzinhabers wird das älteste vorhandene Konto zum
Inhaber und Administrator. Bei gleicher Erstellungszeit entscheidet die ID.
Andere Administratorrechte und Projekteigentümer bleiben erhalten.

Beim Wechsel von gemeinsamen zu persönlichen Bewertungen erhält der zuletzt
gespeicherte Urheber die vorhandenen Sterne und Farben. Überschriebene frühere
Bewertungen lassen sich nicht rekonstruieren. Herzen ohne Bewertung werden
grün. Abgegebene Listen behalten ihren Umfang. Frühere Gastbewertungen bleiben
als getrennte historische Listen erhalten. Für die Aufnahmedaten siehe
[EXIF-Daten nachtragen](medien.md#aufnahmedaten-nachtragen).

## Automatisch aktualisieren

Erstelle eine eigene Anwendung aus der [Updater-Datei](../deploy/docker-compose.updater.yml).
Setze `APP_CONTAINER` und `DB_CONTAINER` auf die vorhandenen Namen und
binde für Status und Sicherungen ein persistentes Volume unter `/data` ein.
Unter Linux startet `docker compose -f deploy/docker-compose.updater.yml up -d`
den konfigurierten Modus.

| Befehl | Wirkung |
| --- | --- |
| `check` | Installation und verfügbares Release prüfen |
| `run` | Einmalig sichern und aktualisieren, Standard der mitgelieferten Datei |
| `watch` | Alle 15 Minuten im `UPDATE_WINDOW` prüfen, dazu `restart: unless-stopped` setzen |
| `migrate` | Nur die Datenbank sichern und migrieren. Die alte App bleibt gestoppt. |

Die [Updater-Anleitung](QNAP-UPDATES.md) beschreibt Voraussetzungen, Zeitfenster
und Fehlerbehandlung. Datenbankcontainer, PostgreSQL-Version und Mounts bleiben erhalten.

Für die Rückkehr zum manuellen Betrieb warte das Ende eines laufenden Updates ab.
Stoppe die Zeitsteuerung und deaktiviere den automatischen Neustart des Updaters.
Bewahre `/data` auf und kläre ausstehende Transaktionen. Übernimm das installierte
Ziel-Image oder `latest` in die gespeicherte YAML-Datei oder `.env`. Der Updater
ändert diese Dateien und die Konfiguration von Container Station nicht.
Ein alter Tag oder Digest könnte sonst eine frühere App-Version installieren.

## PostgreSQL-Speicher erhalten

Eine Schemamigration verschiebt keine PostgreSQL-Dateien. Behalte den vorhandenen
Datenbankcontainer und seine tatsächlichen Mounts einschließlich anonymer Volumes.
Vermeide bei einem App-Update das Neuerstellen der Datenbank, `down -v`,
das Bereinigen von Volumes und Änderungen des Mount-Ziels.

Neue Installationen mit PostgreSQL 18 verwenden
`POSTGRES_VOLUME_TARGET=/var/lib/postgresql`. Bestehende Installationen behalten
ihre Einstellung bis zum geplanten Umzug. Stelle dazu einen geprüften Dump in
einem separaten benannten Volume mit passender Verzeichnisstruktur wieder her.
Prüfe Datensätze und Datenverzeichnis vor der Umschaltung. Bewahre das alte
Volume für die Wiederherstellung auf.

## Früheren Host-Updater stilllegen

Bei einer früheren Installation mit systemd bleibt der Timer auch nach einem
Checkout-Update bestehen. Deaktiviere zukünftige Starts auf dem betreffenden Host.

```sh
sudo systemctl disable --now shoot-it-updater.timer
systemctl is-active shoot-it-updater.service
```

Lass aktive Sicherungen und Migrationen abschließen. Prüfe das vorhandene Journal
(standardmäßig `/var/lib/shoot-it-updater/transaction.json`) vor dem Wechsel.
Behalte Konfiguration und Sicherungen. Nutze bei offenen Transaktionen die
[Wiederherstellungsanleitung für 1.16](https://github.com/DrunkenButGreat/Shoot-It/blob/v1.16.0/deploy/UPDATES.md#logs-backups-and-recovery).
Das alte Journal ist mit dem Docker-Updater inkompatibel und darf nicht in
dessen `/data` kopiert werden.

Prüfe anschließend eine eventuell vom Host-Updater gesetzte Version in
`SHOOT_IT_IMAGE`. Wähle die installierte Version oder entferne die Bindung
für `latest`. Betreibe niemals zwei Updater gleichzeitig für dieselbe Installation.

## Releases veröffentlichen

- Halte Version und Lockdatei gemäß SemVer sowie das Changelog aktuell. Verwende
  den stabilen Tag `v<Paketversion>`. Images von `main` sind Entwicklungsstände.
- Behalte `prisma/baseline.prisma`, `prisma/migrations/0_init` und historische
  Upgrade-Skripte. Ergänze geordnete Migrationen mit DDL-Transaktionen.
  Vermeide Reset und `db push` beim Start.
- Prüfe bei Änderungen an Feldern, ihrer Bedeutung oder Pflichtkonfiguration
  die Kompatibilität in [auto-update.json](../deploy/auto-update.json).
- Die CI prüft Updater, Migrationen, Registrierung und Typen sowie die Images
  mit einer Testdatenbank und Wiederherstellung. Erst nach Erfolg hängt sie
  `shoot-it-update.json` an. Beide Images erhalten `latest`, wenn das Release
  auf GitHub weiterhin das neueste ist. Stabile Veröffentlichungen laufen
  nacheinander. Fehlende Manifeste oder fehlerhafte Tests verhindern die Freigabe.
- Release-Dateien werden nach Veröffentlichung angehängt und nie überschrieben.
  Bei unveränderlichen Releases zuerst die geprüften Dateien an einen Entwurf
  hängen. Korrekturen benötigen ein neues Release.
- Dokumentiere notwendige Schritte bei Protokoll- und Infrastrukturänderungen.
  Der Updater ersetzt weder sich selbst noch den Datenbankcontainer.

Die folgenden Tests benötigen eine separate Testdatenbank mit der Endung
`_test` und die beiden lokal verfügbaren Test-Images. Setze `TEST_DATABASE_URL`,
`APP_IMAGE` und `UPDATER_IMAGE` vor dem Aufruf in der Shell.

```sh
npm run test:updater
npm run test:release
npm run test:migrations
sh scripts/test-image.sh "$APP_IMAGE"
python3 scripts/test-container-updater.py "$APP_IMAGE" "$UPDATER_IMAGE"
```
