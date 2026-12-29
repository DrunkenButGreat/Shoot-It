# Pocket ID

[Deutsch](../POCKET-ID.md) · [README](../../README.en.md)

Pocket ID is an optional sign-in method alongside passwords and Google.
It starts disabled. The integration does not include SCIM, group permissions,
single logout or automatic suspension.

## Setup

1. Update Shoot-It using the [normal migration process](UPDATES.md).
   It adds `PocketIdSettings` and the optional `SiteSettings.publicUrl`
   while retaining existing accounts and settings.
2. As a local administrator open **Administration → Pocket ID**. Set the public
   Shoot-It URL to an HTTPS origin without a subpath. You can use the current
   browser address. Copy the displayed callback URL, for example
   `https://shoot.example.org/api/auth/callback/pocket-id`.
3. Create a confidential OIDC client in Pocket ID with this exact callback.
   Grant access to the intended users or groups and copy the client ID and secret.
4. Enter the OIDC discovery URL, for example
   `https://id.example.org/.well-known/openid-configuration`, and the client
   credentials. The issuer base URL also works. The discovery check verifies
   metadata and connectivity. It does not test the secret.
5. Enable and save. Sign in again after changing the public address since
   the host or HTTPS scheme can affect session cookies. Test Pocket ID in
   a separate browser profile.

The Shoot-It container must reach the issuer and discovery endpoints over
HTTPS with a valid certificate, including internal hosts. HTTP is accepted
only in `NODE_ENV=development` for `localhost`, `127.0.0.1` or `::1`.
The app requests `openid profile email`. A missing or false `email_verified`
claim blocks sign-in. Verify the email in Pocket ID.

## Reverse proxy and public URL

The saved origin takes effect immediately for OAuth callbacks, return URLs,
secure cookies and emailed project links. It takes precedence over `AUTH_URL`
and `NEXTAUTH_URL`. Clear it to revert to the environment. The proxy can
provide external HTTPS while using HTTP internally.

For initial setup, the admin API accepts browser-provided same-origin metadata
with an administrator session and JSON even if the configured URL points to an
internal address. Clients without Fetch Metadata headers must send an `Origin`
matching the configured public URL.

## Accounts and trust

- Pocket ID can create accounts in `OPEN`, `CLOSED` and `INVITE_ONLY` mode.
  New accounts receive no administrator, ownership or project permissions.
- A verified email links an existing account automatically, ignoring case.
  **This includes administrators.** Only connect a Pocket ID instance whose
  administrators you trust completely.
- Ambiguous matches and conflicting links are rejected. Accounts are never
  merged automatically.
- After linking, the immutable subject `sub` determines identity. Email changes
  do not transfer the link. Local names, images, content and access remain.
- Blocking or deleting a Pocket ID user does not terminate existing Shoot-It
  sessions or disable password or Google access. Logout is local.

## Operation and recovery

The app encrypts the client secret with AES-256-GCM using a key derived from
`AUTH_SECRET` via HKDF. It never returns the secret to the browser. Back up
both the database and `AUTH_SECRET`. Losing or changing the latter requires
re-entering the client secret and affects Auth.js sessions.

Save a new client secret to rotate it. An empty field preserves the old value.
If it cannot be read, Pocket ID is hidden and local login stays available.
Disabling the integration preserves accounts and links. After the first link,
the issuer is locked to avoid reassigning external identities.

The migration is additive. An application rollback requires no removal of
the new table or column. Keep a working local administrator account.

## Verification

Run `npm run test:pocket-id` against a disposable `TEST_DATABASE_URL` whose
database name ends in `_test`. The test removes its temporary schema.
It exercises Auth.js callbacks with a synthetic OIDC provider, including
PKCE, state, nonce, signatures, account linking, concurrent creation,
registration policies, secret rotation, admin API, proxy origins, public
callbacks and secure cookies with a different `AUTH_URL`.
