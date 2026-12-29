# HTTP-API

[English](en/api.md) · [Zur README](../README.md) · [Swagger / OpenAPI 3.1](../swagger.yml) · [Routen im Quellcode](../src/app/api)

Die API gehört zur Webanwendung und folgt ihrer Version. Öffne `swagger.yml`
in einem OpenAPI-3.1-kompatiblen Viewer. Die Datei enthält die Methoden,
Berechtigungen, Eingaben, Antwortfelder und Statuscodes. Als Server ist
`/` eingetragen. Bei einem separaten Client wähle den Ursprung deiner Instanz,
etwa `https://shoot.example.org`. Alle Pfade enthalten bereits `/api`.

## Erreichbarkeit prüfen

```sh
BASE=http://localhost:3000
curl -fsS "$BASE/api/health"
curl -fsS "$BASE/api/ready"
```

Beide Routen sind öffentlich. Bei erreichbarer Datenbank liefert `ready`
HTTP 200 mit `status: "ok"` und der laufenden Version, sonst HTTP 503 mit
`status: "unavailable"`. Vergleiche die Version mit `info.version` in der Spezifikation.

## Mit einer Sitzung arbeiten

Melde dich in der Webanwendung an. Der Browser sendet bei Anfragen an
dieselbe Adresse automatisch das Auth.js-Cookie. Es heißt bei HTTPS
`__Secure-authjs.session-token`, bei lokalem HTTP `authjs.session-token`.
Ein API-Schlüssel oder Bearer-Token ist für diese Routen nicht vorgesehen.
Kopiere Sitzungscookies und private Freigabelinks nicht in externe Viewer.

Dieses lesende Beispiel läuft in der Browserkonsole der angemeldeten Instanz.

```js
const response = await fetch('/api/projects?search=Berlin&page=1&limit=10')
if (!response.ok) throw new Error(String(response.status))
const { projects, total } = await response.json()
console.table(projects.map(({ id, name }) => ({ id, name })))
console.log(total)
```

Verwende für `{id}` bei Projektaufrufen die interne ID. Der Kurzcode aus
`/p/{shortCode}` gehört zur öffentlichen Webseite. Die Projektliste enthält
eigene und explizit geteilte Projekte. Bei vielen Einzelaufrufen kann auch
eine passende Teilnehmer-E-Mail Lesezugriff gewähren. Bearbeiten dürfen in
der Regel Projektinhaber und Personen mit der Rolle `EDITOR`. Bestimmte
Aktionen wie das Löschen eines Projekts sind dem Inhaber vorbehalten.

## Persönliche Bildauswahl

1. Rufe `GET /api/projects/{id}/proof` auf. Die Antwort enthält `mine`,
   `target`, `due` und für Bearbeitende die Listen des Teams.
2. Sende die Bewertung als JSON per `POST` an denselben Pfad. Ersetze die
   Beispiel-ID mit der ID eines Auswahlbildes aus diesem Projekt.

```json
{"action":"rate","imageId":"img_123","stars":5,"color":"GREEN"}
```

Bei einer freigegebenen Gastauswahl setzt der erste GET das Cookie
`shootit_proof`. Verwende es für alle weiteren Aufrufe. Bei HTTP 409
bedeutet `cookie` eine fehlende Gastkennung, `locked` eine schon abgegebene
Liste und `count` eine leere oder nicht passende Auswahl. Die frühere Route
`PUT /api/projects/{id}/selection/{imageId}/rating` antwortet mit HTTP 410.

## Dateien und Sonderfälle

- Sende Uploads als `multipart/form-data`. Meist heißt das Dateifeld `file`.
  Bewerbungen verwenden `pola` und wiederholte `images`. Beachte die
  [Größenlimits](medien.md#uploads).
- Die Downloadrouten für Auswahl, Ergebnisse und Moodboards liefern ein ZIP.
  Mit `"mode":"manifest"` erhältst du stattdessen JSON mit `files`, jeweils
  mit `url` und `relativePath`. Gib mindestens eine Bild-, Ordner- oder Gruppen-ID an.
- Bei `GET /api/delivery/{fileId}` bestimmt ein gültiger `key` die Variante
  und erlaubt den Download ohne Sitzung. Behandle die komplette URL vertraulich.
- `/api/auth/{nextauth}` und `/api/uploads/{path}` fassen mehrere Pfadsegmente
  zusammen. Nutze die vollständige URL mit Schrägstrichen. Die Auth.js-Aktionen
  haben eigene Formate, etwa `/api/auth/session` und `/api/auth/callback/google`.
- Prüfe zuerst den HTTP-Status und den Antworttyp. HTTP 204 hat keinen Inhalt.
  Fehler können JSON mit `error`, Klartext oder eine leere Antwort liefern.
  Einige DELETE-Aufrufe benötigen einen JSON-Body, etwa die Sammellöschung
  von Auswahlbildern. Verwende dafür einen Client, der den Body mitsendet.
