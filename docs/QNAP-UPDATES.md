# QNAP Container Station und Docker-Updater

[English](en/QNAP-UPDATES.md) · [Zur README](../README.md)

Die Veröffentlichung erzeugt `ghcr.io/drunkenbutgreat/shoot-it` und
`ghcr.io/drunkenbutgreat/shoot-it-updater` für **linux/amd64**. Für ein
ARM-NAS brauchst du einen separat geprüften passenden Build.

Der Updater ermittelt die installierte Version aus dem App-Image. Für ein
vollständiges Update unterstützt er reguläre Installationen ab 1.10.x innerhalb
von 1.x mit PostgreSQL. Die Container können gemeinsam über Compose oder einzeln
angelegt worden sein. Sie brauchen ein gemeinsames benutzerdefiniertes
Bridge-Netz, dynamische IP-Adressen und persistente Speicher für Datenbank und
Uploads. Eine App ab 1.12, die wegen fehlender Migrationshistorie nicht startet,
kann auch beim bereits aktuellen Image übernommen werden. Ältere oder abweichende
Schemata erfordern eine gesonderte Prüfung.

## Einmaliges Update ohne SSH

1. Ermittle in Container Station die Namen der bestehenden Container. Standard
   sind `photoshoot-app` und `photoshoot-db`. Behalte diese Anwendung und
   alle Volumes. Deaktiviere andere zeitgesteuerte Updater.
2. Erstelle eine **separate Anwendung** mit der
   [Updater-YAML](../deploy/docker-compose.updater.yml). Passe bei abweichenden
   Namen `APP_CONTAINER` und `DB_CONTAINER` an.
3. Für eine Vorprüfung setze `command: ["check"]`. Geprüft werden Version,
   Datenbankzuordnung, Mounts, Speicherplatz und Release-Angaben. Dabei entstehen
   Sperrinformationen und temporäre Prüfcontainer. Die App bleibt in Betrieb,
   die Datenbank unverändert und das neue App-Image wird noch nicht geladen.
4. Setze `command: ["run"]` und starte nur die Updater-Anwendung neu.
   Beobachte das Protokoll. Während Sicherung, Migration und Neustart ist
   Shoot-It nicht erreichbar. Bei Erfolg erscheint `Updated to …`.
   Bei aktuellem Stand endet der Lauf ohne erneute Sicherung und Ersetzung.

Der Updater bringt seine Werkzeuge mit und nutzt `/var/run/docker.sock`
(Docker-API 1.40–1.47). Auf dem Host brauchst du weder Python noch systemd,
Compose, Projektdateien oder eine `.env`. Der Socket erlaubt die Kontrolle von
Docker. Binde ihn ausschließlich in den Updater ein. Lasse den privilegierten
Modus ausgeschaltet.

Status und Sicherungen liegen im Volume `shoot_it_updater_data`. Für Zugriff
über File Station ersetze `updater_data:/data` durch einen beschreibbaren,
separaten NAS-Ordner wie `/share/Backups/Shoot-It:/data`, außerhalb der
App- und Datenbank-Mounts. Kopiere bei einem späteren Umzug alle Daten
einschließlich Journal. Beginne nach einem Fehler niemals mit leerem Zustand.
Sicherungen und Containerdaten enthalten Zugangsdaten und Nutzerinformationen.
Beschränke den Zugriff, bewahre eine unabhängige Kopie auf und überwache den
freien Platz. Es gibt keine automatische Bereinigung.

## Ablauf eines vollständigen Updates

1. Der Updater prüft die Container, lädt das im stabilen Release-Manifest
   angegebene Image und prüft dessen Version vor dem Stoppen.
2. Er deaktiviert den automatischen Neustart der alten App und stoppt sie.
   Unter `/data/backup-…` speichert er `database.dump`, `uploads.tar`,
   `containers.json` (Umgebung, Ports, Mounts, Neustartregeln und Netzwerke)
   und Release-Metadaten. Beide Archive werden geprüft.
3. Das Ziel-Image führt die Migration aus. Bei fehlender Historie ergänzt
   es die bekannten Änderungen bis 1.11, prüft das vollständige Schema gegen
   den festgeschriebenen Stand, registriert ihn und führt weitere Migrationen
   aus. Bestehende Einstellungen und Nutzer bleiben erhalten.
4. Der Updater ersetzt nur die App. Umgebung, Ports, Volumes, Ressourcenlimits,
   Neustartregeln und Netzwerkaliase bleiben erhalten. Start und Healthcheck
   stammen aus dem neuen Image. Die erwartete Version muss betriebsbereit sein.
5. Erst nach Erfolg entfernt er den alten App-Container, damit Compose später
   eindeutige Dienstnamen vorfindet. Image, Volumes und gesicherte Einstellungen bleiben.

**Datenbankcontainer, PostgreSQL-Version und Mounts bleiben unverändert.**
Gerade bei älteren PostgreSQL-18-Installationen kann das tatsächlich verwendete
übergeordnete Volume anonym sein. Der Updater sichert die laufende Datenbank.
Korrigiere solche Mounts separat vor einer späteren Neuerstellung der Datenbank.
Lösche und bereinige während des Updates keine Volumes.

## Migration beim App-Start

Verwende bei manuellen Updates in Container Station
`ghcr.io/drunkenbutgreat/shoot-it:latest` oder einen festen Release-Tag.
Behalte den Standardbefehl des Images bei und entferne frühere Zusatzbefehle
wie `prisma db push`. Stoppe die alte App vor dem Start der neuen Instanz.
Ersetze nur die App und übernimm Umgebung, Netzwerk und das vorhandene
`/app/uploads`-Volume. Lass die Datenbank weiterlaufen. Kläre zuerst alle
offenen Updater-Transaktionen.

Seit 1.16.0 gilt für den Start einer einzelnen App-Instanz folgender Ablauf.

| Datenbank | Verhalten |
| --- | --- |
| Leer | Alle Migrationen ausführen |
| Mit Migrationshistorie | Ausstehende Migrationen ausführen |
| Reguläre Altinstallation 1.8.x bis 1.11.x | Dump erstellen und prüfen, bekannte Felder ergänzen, Schema prüfen, Ausgangsstand registrieren und migrieren |
| Unbekanntes Schema, fehlgeschlagene Sicherung oder Migration | Start mit Protokollmeldung abbrechen |

Die einmalige Sicherung liegt unter
`/app/uploads/.shoot-it-migrations/legacy-*/database.dump`.
Das Image enthält PostgreSQL-18-Clientwerkzeuge. Für die Migration selbst
braucht es keinen Docker-Socket oder Internetzugriff. Das persistente Volume
muss für UID 1001 beschreibbar sein und genug Platz für den Dump bieten.
Der Upload-Endpunkt sperrt dieses Verzeichnis. Die Sicherung enthält nur die
Datenbank und liegt auf demselben Gerät. Sichere Uploads separat und plane
für spätere Updates eigene Sicherungen oder den vollständigen Updater-Lauf ein.

Bei `Interrupted startup migration` stoppe die Neustartschleife und prüfe
`/app/uploads/.shoot-it-migrations/pending.json`. Dort stehen der ursprüngliche
Dump und die Zielversion. Bewahre den Dump auf und prüfe Logs und Schema.
Behebe die fehlgeschlagene Migration oder stelle den Dump in einer separaten
leeren Datenbank wieder her. Prüfe diese vor dem Umschalten. Entferne
`pending.json` **erst nach erfolgreicher Wiederherstellung** und starte die
Zielversion. Verwende keine alten Images mit `db push`. Scheitert bereits
die Sicherung vor Schemaänderungen, prüfe Speicherplatz und Rechte vor
einem erneuten Versuch. Unterbrich keine laufende Migration. Plane bei
Bedarf eine lange Stoppfrist ein, etwa `stop_grace_period: 3h`.

## Nur die Datenbank migrieren

Trage im Feld für den Zusatzbefehl des Updaters `migrate` ein oder passe
die Updater-YAML an.

```yaml
command: ["migrate"]
restart: "no"
```

Dieser Modus unterstützt reguläre Datenbanken ab 1.8.x. Er setzt einen
Updater und ein Release ab 1.16.0 mit `databaseMigrationMinVersion` voraus.
Prüfe ältere oder angepasste Datenbanken gesondert.

Der Updater liest den Datenbankzugang der App aus, prüft Mount und Sicherungsziel,
lädt das Migrations-Image, stoppt die App und sichert nur `database.dump`.
Er ergänzt bekannte Änderungen aus 1.9 und 1.11, prüft das Schema und spielt
ausstehende Migrationen ein. Nach Erfolg ist der Schritt wiederholbar.

Die Uploads bleiben erhalten und **werden nicht gesichert**. Im Journal
steht danach `migrated`. Die alte App bleibt mit deaktiviertem Neustart
gestoppt. Ersetze sie durch das im Journal genannte `targetImage`. Übernimm
Umgebung, Mounts und die gewünschte Neustartregel. Ab 1.10 ist anschließend
auch `run` für das vollständige Update mit Upload-Sicherung möglich.

Nach `backup-failed` ist ein erneuter Versuch möglich, weil keine Migration
lief. Bei `backup`, `migrating`, `migration-failed` oder anderen unterbrochenen
Phasen kläre zuerst den Zustand. Bewahre Journal und Sperre auf. `COMPLETE`
und `backupScope: database` kennzeichnen eine reine Datenbanksicherung.
Bei extern geänderten Uploads brauchst du deren unabhängige Sicherung.

## Automatik und manueller Betrieb

- **Automatisch** prüft `command: ["watch"]` mit `restart: unless-stopped`
  alle 15 Minuten innerhalb von `UPDATE_WINDOW`, standardmäßig `3-5` in
  `TZ=Europe/Berlin`. `0-0` erlaubt alle Stunden. Nur neuere kompatible stabile
  Releases mit passendem Manifest werden eingespielt. Vorabversionen und
  Hauptversionswechsel sind ausgeschlossen.
- **Zum Abschalten** lass laufende Arbeiten abschließen, stoppe die
  Updater-Anwendung und deaktiviere ihren Neustart. Alternativ wähle wieder
  `command: ["run"]` und `restart: "no"`. Behalte `/data` und die lange Stoppfrist.
- **Manuell** kannst du den Updater bei Bedarf einmal mit `run` starten
  oder die [App einzeln aktualisieren](UPDATES.md#manuell-aktualisieren).

Der Updater schreibt weder die gespeicherte YAML noch `.env` um. Übernimm
vor einem späteren manuellen Austausch den erfolgreichen Tag oder Digest
aus `targetImage` oder verwende `latest`. Ersetze den Updater selbst bei
Protokolländerungen separat. Für private Repositories braucht der Updater
`GITHUB_TOKEN` mit Lesezugriff. Private Images erfordern zusätzlich eine
schreibgeschützte Docker-Konfiguration unter `/root/.docker/config.json`.
Lokale Anmeldehelfer des Hosts sind dort nicht verfügbar.

## Fehler und Wiederherstellung

- Prüf- oder Downloadfehler vor der Migration lassen die App unverändert.
  Bei einem Sicherungsfehler stellt der Updater den vorherigen Betriebszustand
  und die ursprüngliche Neustartregel wieder her.
- Nach einem Migrationsfehler bleibt die App gestoppt. `/data/transaction.json`
  und `<app>-update-lock` sperren weitere Versuche. Prüfe nach Zeitüberschreitungen,
  ob noch ein Migrationscontainer läuft. Vermeide parallele Migrationen.
- Bei einer bereits migrierten Installation ab 1.12 kann der Updater nach
  fehlgeschlagener Bereitschaftsprüfung den alten Container wieder verbinden
  und starten, sofern das Zielrelease ein kompatibles Rollback erlaubt.
  Dieses Release bleibt dann bis zu einer neueren Version gesperrt.
- Beim ersten Altversionswechsel startet der Updater nach einer Schemaänderung
  kein altes Image automatisch. Die gestoppten Container und Sicherungen bleiben erhalten.

Stoppe die Zeitsteuerung. Prüfe Journal, `containers.json`, Migrationscontainer
und App-Logs. Behebe die konkrete Migration, starte die Zielversion und prüfe
`/api/ready`. Alternativ stelle den **zusammengehörigen Stand von Datenbank und
Uploads** mit den gesicherten alten Containereinstellungen wieder her.
Vermeide Reset und `db push`. Archiviere erst nach erfolgreicher Prüfung
das fehlgeschlagene Journal. Entferne dann nur die zugehörige Sperre und
den gestoppten Migrationscontainer. Bewahre die Sicherung auf.

Die automatisierten Tests verwenden Docker, PostgreSQL und synthetische Daten.
Die jeweilige NAS-Firmware und Container-Station-Version sind separat zu prüfen.
Siehe auch die [Anleitung von QNAP](https://www.qnap.com/en-us/how-to/tutorial/article/how-to-use-container-station-3).
