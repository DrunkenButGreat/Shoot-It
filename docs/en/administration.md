# Administration and integrations

[Deutsch](../administration.md) · [README](../../README.en.md) · [Docker configuration](configuration.md) · [Pocket ID](POCKET-ID.md)

## First account and invitations

The first regular signup becomes the instance owner and administrator.
This applies to password and Google signups. Other users retain ownership
of their projects. The occupation on a user profile has no effect on access.

Visit `/admin` for account and project counts and registration settings.

| Mode | New accounts |
| --- | --- |
| `OPEN` (default) | Sign up with email and password or Google |
| `INVITE_ONLY` | Sign up with email, password and a valid invitation code |
| `CLOSED` | No signup via the form or a new Google account |

Existing passwords and linked Google accounts continue to work.
**Pocket ID can provision accounts in all three modes** and link verified
emails to existing accounts. Review the [trust implications](POCKET-ID.md#accounts-and-trust)
before enabling it.

Invitations last 1 to 90 days. Copy the code when you create it and deliver
it yourself. The app stores only the hash and sends no automatic invitation.
Only a successful signup in invitation mode consumes a code. Switching modes
does not change expiry dates.

## Additional administrators

Use the exact email address of an existing account. Run only the command
for the action you want.

| Action | Docker Compose | Local checkout with `.env` |
| --- | --- | --- |
| Grant | `docker compose exec app node scripts/admin.cjs grant admin@example.org` | `npm run admin:grant -- admin@example.org` |
| Revoke | `docker compose exec app node scripts/admin.cjs revoke admin@example.org` | `npm run admin:revoke -- admin@example.org` |

The instance owner must retain administrator access.

## Google sign-in

Create a web OAuth client for the public origin. The redirect URI for
`https://shoot.example.org` is `https://shoot.example.org/api/auth/callback/google`.
Locally use `http://localhost:3000/api/auth/callback/google`. Set
`AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` in `.env` for the appropriate client.
[Apply the changes](configuration.md#apply-changes) and test in a separate
browser profile. If the redirect goes to the wrong host, check the saved public URL first.

## SMTP email

Shoot-It sends notifications about applications and decisions.
Replace these placeholders with your provider settings.

```dotenv
SMTP_HOST=smtp.example.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=shoot@example.org
SMTP_PASS=CHANGE_ME
SMTP_FROM="Shoot-It <shoot@example.org>"
```

Use `SMTP_SECURE=true` for direct TLS on port 465. The default is port 587
with `false`. Choose an authorized sender. Without a host, username or password,
the app skips delivery and logs the recipient, subject and message. Protect
access to logs. After submitting a test application, check both inboxes.
A successful API response does not confirm mail delivery.

## Guest applications and reCAPTCHA

Register the public domain for reCAPTCHA v3. Set the public site key in
`NEXT_PUBLIC_RECAPTCHA_SITE_KEY` and the server secret in `RECAPTCHA_SECRET_KEY`.
The public project page reads both at runtime. The server verifies the token
with Google and requires a successful response with a score of at least 0.5.
Signed-in users can apply without reCAPTCHA.

The default limit is ten new images per application, including any separately
uploaded pola. To change it, set `MAX_APPLICATION_IMAGES` to a positive integer.
Node can read the value directly from `.env`. The supplied Compose file does
not forward this variable automatically. Add the following to
`docker-compose.override.yml` beside the Compose file if needed.

```yaml
services:
  app:
    environment:
      MAX_APPLICATION_IMAGES: ${MAX_APPLICATION_IMAGES:-10}
```

[Apply the changes](configuration.md#apply-changes), then open a live casting
link or a public project with applications enabled in a private browser window.
Try both guest and signed-in submissions. Check the additional
[model photo and measurement requirements](projects.md#casting-and-applications).
