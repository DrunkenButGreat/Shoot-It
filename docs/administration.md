# Administration und Integrationen

[English](en/administration.md) · [Zur README](../README.md) · [Docker-Konfiguration](konfiguration.md) · [Pocket ID](POCKET-ID.md)

## Erstes Konto und Einladungen

Das erste regulär erstellte Konto wird Instanzinhaber und Administrator.
Das gilt für Passwort und Google. Fremde Projekte gehen dadurch nicht in
seinen Besitz über. Die Berufsbezeichnung im Profil hat keinen Einfluss auf Rechte.

Unter `/admin` siehst du die Konto- und Projektzahlen und steuerst die Registrierung.

| Modus | Neue Konten |
| --- | --- |
| `OPEN` (Standard) | Registrierung mit E-Mail und Passwort oder mit Google |
| `INVITE_ONLY` | Registrierung mit E-Mail, Passwort und gültigem Einladungscode |
| `CLOSED` | Keine Registrierung über das Formular oder ein neues Google-Konto |

Bestehende Passwörter und verknüpfte Google-Konten funktionieren weiter.
**Pocket ID kann in allen drei Modi Konten anlegen** und bestätigte
E-Mail-Adressen mit bestehenden Konten verbinden. Prüfe vor dem Aktivieren
die [Vertrauensregeln für Pocket ID](POCKET-ID.md#konten-und-vertrauen).

Einladungen sind 1 bis 90 Tage gültig. Kopiere den Code beim Erstellen und
übermittle ihn selbst. Die App speichert nur den Hash und versendet keine
automatische Einladung. Ein Code wird erst bei erfolgreicher Registrierung
im Einladungsmodus verbraucht. Ein Moduswechsel ändert seine Frist nicht.

## Weitere Administratoren

Verwende die genaue E-Mail-Adresse eines bestehenden Kontos. Führe nur
den jeweils gewünschten Befehl aus.

| Aktion | Docker Compose | Lokaler Checkout mit `.env` |
| --- | --- | --- |
| Erteilen | `docker compose exec app node scripts/admin.cjs grant admin@example.org` | `npm run admin:grant -- admin@example.org` |
| Entziehen | `docker compose exec app node scripts/admin.cjs revoke admin@example.org` | `npm run admin:revoke -- admin@example.org` |

Dem Instanzinhaber kann das Administrationsrecht nicht entzogen werden.

## Google-Anmeldung

Lege für die öffentliche Adresse einen Web-OAuth-Client an. Für
`https://shoot.example.org` lautet die Weiterleitungsadresse
`https://shoot.example.org/api/auth/callback/google`. Lokal verwende
`http://localhost:3000/api/auth/callback/google`. Trage für den jeweiligen
Client `AUTH_GOOGLE_ID` und `AUTH_GOOGLE_SECRET` in `.env` ein.
Übernimm die [App-Konfiguration](konfiguration.md#änderungen-übernehmen)
und prüfe die Anmeldung in einem separaten Browserprofil. Bei einer falschen
Weiterleitung zuerst die gespeicherte öffentliche Adresse prüfen.

## E-Mail über SMTP

Shoot-It benachrichtigt unter anderem bei Bewerbungen und deren Bearbeitung.
Ersetze die Beispielwerte durch die Angaben deines Mailanbieters.

```dotenv
SMTP_HOST=smtp.example.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=shoot@example.org
SMTP_PASS=CHANGE_ME
SMTP_FROM="Shoot-It <shoot@example.org>"
```

Bei direktem TLS auf Port 465 setze `SMTP_SECURE=true`. Der Standard ist
Port 587 mit `false`. Verwende einen zugelassenen Absender.
Fehlen Host, Benutzer oder Passwort, überspringt die App den Versand und
schreibt Empfänger, Betreff und Inhalt ins Serverprotokoll. Schütze die Logs.
Prüfe mit einer Testbewerbung beide Posteingänge. Eine erfolgreiche
API-Antwort bestätigt die Annahme der Bewerbung unabhängig vom Mailversand.

## Gastbewerbungen und reCAPTCHA

Registriere die öffentliche Domain für reCAPTCHA v3. Setze den öffentlichen
Schlüssel in `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` und den serverseitigen Schlüssel
in `RECAPTCHA_SECRET_KEY`. Die öffentliche Projektseite liest beide Werte
zur Laufzeit. Der Server prüft das Token bei Google und akzeptiert bei Erfolg
einen Score ab 0,5. Angemeldete Personen können sich ohne reCAPTCHA bewerben.

Standardmäßig sind zehn neue Bilder pro Bewerbung erlaubt. Ein separat
hochgeladenes Pola zählt mit. Für eine andere Obergrenze setze
`MAX_APPLICATION_IMAGES` auf eine positive ganze Zahl. Bei Node genügt
der Eintrag in `.env`. Das mitgelieferte Compose-Setup reicht diese Variable
nicht automatisch weiter. Ergänze für diesen Fall eine
`docker-compose.override.yml` neben der Compose-Datei.

```yaml
services:
  app:
    environment:
      MAX_APPLICATION_IMAGES: ${MAX_APPLICATION_IMAGES:-10}
```

Nach dem [Übernehmen der Änderungen](konfiguration.md#änderungen-übernehmen)
öffne einen aktiven Casting-Link oder ein öffentliches Projekt mit aktivierten
Bewerbungen in einem privaten Browserfenster. Prüfe das Formular einmal als
Gast und einmal angemeldet. Für Modelbewerbungen gelten zusätzliche
[Anforderungen an Bilder und Maße](projekte.md#casting-und-bewerbungen).
