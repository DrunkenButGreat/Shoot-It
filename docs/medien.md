# Medienspeicher und Import

[English](en/media.md) · [Zur README](../README.md) · [Volumes und Datensicherung](konfiguration.md#daten-erhalten) · [Bewerbungslimit](administration.md#gastbewerbungen-und-recaptcha)

## Uploads

Die App speichert Dateien unter `uploads/`, im Container unter `/app/uploads`.
Das Verzeichnis muss für den App-Benutzer (UID 1001 im Image) beschreibbar
sein. Plane Platz für Originale, Vorschaubilder und Sicherungen ein.
Eine alleinige Datenbanksicherung enthält die Dateien nicht.

| Bereich | Grenze und Formate |
| --- | --- |
| Auswahl | Fotos bis 100 MiB, keine Videos |
| Moodboards und Ergebnisse | Fotos und Videos bis 100 MiB pro Datei |
| Bilder für die Instanz und Beteiligte | Fotos bis 5 MiB |
| Modelprofil | JPEG, PNG oder WebP bis 20 MiB, je zehn Polas und aktuelle Bilder |
| Bewerbung | Bei Modelbewerbungen bis 20 MiB pro Bild in den Profilformaten, sonst Fotos bis 10 MiB. Die gesamte Anfrage muss unter 100 MiB bleiben. |

Die allgemeine [Dateiprüfung](../src/lib/file-utils.ts) berücksichtigt Endung
und MIME-Typ. Als Bildformate sind JPG/JPEG, PNG, WebP, GIF, TIFF und HEIC
konfiguriert, als Videoformate MP4, WebM und MOV. Die Vorschau muss sich
auch dekodieren lassen. Beim Upload sendet die Galerie jeweils eine Datei.
Für Bewerbungen gehen mehrere Bilder in einer gemeinsamen Anfrage ein.

Bei abgebrochenen Uploads zuerst die Größen- und Zeitlimits des Proxys prüfen.
Formulardaten benötigen zusätzlich Platz. Die Grenzen in
[app.config.ts](../src/config/app.config.ts) und [next.config.ts](../next.config.ts)
gelten gemeinsam. Änderungen daran erfordern einen eigenen Build.

## Lokale Ordner importieren

1. Lege auf dem Docker-Host einen eigenen Ordner für den Import an,
   beispielsweise `/srv/shoot-it/import`. Lege darin für jedes Shooting
   einen Unterordner an, etwa `Fruehling`.
2. Setze `LOCAL_MEDIA_PATH=/srv/shoot-it/import` in `.env` und
   [erstelle den App-Container neu](konfiguration.md#änderungen-übernehmen).
   Compose bindet die Quelle schreibgeschützt als `/app/local_media` ein.
3. Öffne im Projekt die Auswahl oder eine Moodboard-Gruppe und wähle den
   Unterordner. Die App kopiert JPG/JPEG, PNG, WebP und GIF unmittelbar
   aus diesem Ordner in die Uploads. Ein erneuter Import kann Duplikate anlegen.

Alle angemeldeten Konten können die Ordnernamen über `GET /api/local-media`
abfragen. Stelle nur Material bereit, das für den Import in Projekte
freigegeben ist. Der Import erfordert Bearbeitungsrechte. Bei Gruppen aus
der Bibliothek muss dir zusätzlich die Gruppe gehören.

Ein leerer Wert blendet den Import in der Oberfläche aus. Compose bindet dann
`./local_media` ein. Halte den Ordner leer, wenn du keinen Import möchtest.
Bei leerer Ordnerliste prüfe Unterordner, Leserechte und Mount. Auch bei lokal
gestartetem Node lesen die Import-Routen den festen Pfad `/app/local_media`.

## Aufnahmedaten nachtragen

Neue Auswahlbilder erhalten beim Upload oder Import das EXIF-Aufnahmedatum,
sofern vorhanden. Für ältere Bestände führe **eine** der folgenden Varianten
nach der Datenbankmigration mit Zugriff auf die Originale aus.

```sh
# Docker Compose
docker compose exec app node scripts/backfill-selection-dates.cjs

# Alternativ im lokalen Projektverzeichnis
node --env-file=.env scripts/backfill-selection-dates.cjs
```

Das [Skript](../scripts/backfill-selection-dates.cjs) ergänzt nur fehlende
Zeitstempel und lässt Originale unverändert. `updated` zählt Ergänzungen,
`missing` fehlende EXIF-Daten und `failed` Lesefehler. Bei Fehlern endet es
mit einem Fehlerstatus. Nach der Korrektur kannst du es erneut ausführen.

Ohne `OffsetTimeOriginal` wird die Kamerazeit als UTC gespeichert. Bilder ohne
`DateTimeOriginal` stehen bei beiden Sortierrichtungen am Ende.
