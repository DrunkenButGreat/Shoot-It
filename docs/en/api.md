# HTTP API

[Deutsch](../api.md) · [README](../../README.en.md) · [Swagger / OpenAPI 3.1](../../swagger.yml) · [Route source](../../src/app/api)

The API belongs to the web app and follows its version. Open `swagger.yml`
in an OpenAPI 3.1 viewer for methods, permissions, inputs, response fields
and status codes. The server is set to `/`. In a separate client use your
instance origin, such as `https://shoot.example.org`. Paths already include `/api`.

## Check availability

```sh
BASE=http://localhost:3000
curl -fsS "$BASE/api/health"
curl -fsS "$BASE/api/ready"
```

Both routes are public. If the database is readable, `ready` returns HTTP 200
with `status: "ok"` and the running version. Otherwise it returns HTTP 503
with `status: "unavailable"`. Compare the version with `info.version` in the spec.

## Work with a session

Sign in through the web app. The browser sends the Auth.js cookie automatically
on same-origin requests. Its name is `__Secure-authjs.session-token` for HTTPS
and `authjs.session-token` for local HTTP. These routes do not provide API key
or bearer-token authentication. Keep session cookies and private download links
out of external viewers.

Run this read-only example in the browser console of the signed-in instance.

```js
const response = await fetch('/api/projects?search=Berlin&page=1&limit=10')
if (!response.ok) throw new Error(String(response.status))
const { projects, total } = await response.json()
console.table(projects.map(({ id, name }) => ({ id, name })))
console.log(total)
```

For project requests use the internal project ID as `{id}`. The short code
in `/p/{shortCode}` belongs to the public webpage. The list includes owned
and explicitly shared projects. Many individual routes also allow reads
when a participant email matches the account. Project owners and `EDITOR`
members can generally make changes. Some actions, including project deletion,
are reserved for the owner.

## Personal image selection

1. Request `GET /api/projects/{id}/proof`. The response contains `mine`,
   `target`, `due` and, for editors and owners, the team's lists.
2. Send a JSON rating by `POST` to the same path. Replace the sample ID
   with the ID of a selection image in the project.

```json
{"action":"rate","imageId":"img_123","stars":5,"color":"GREEN"}
```

For guest selection the initial GET sets the `shootit_proof` cookie.
Keep it for subsequent requests. For HTTP 409, `cookie` indicates a missing
guest identifier, `locked` a submitted list and `count` an empty or incorrect
selection count. The previous `PUT /api/projects/{id}/selection/{imageId}/rating`
route returns HTTP 410.

## Files and special cases

- Send uploads as `multipart/form-data`. The usual field is `file`.
  Applications use `pola` and repeated `images` fields. Check
  [size limits](media.md#uploads).
- Selection, results and moodboard download routes return ZIP archives.
  Send `"mode":"manifest"` for JSON containing a `files` array with `url` and
  `relativePath` per item. Include at least one image, folder or group ID.
- For `GET /api/delivery/{fileId}` a valid `key` determines the variant
  and allows downloads without a session. Treat the entire URL as confidential.
- `/api/auth/{nextauth}` and `/api/uploads/{path}` represent multiple path
  segments. Preserve slashes in the full URL. Auth.js actions have individual
  formats, for example `/api/auth/session` and `/api/auth/callback/google`.
- Check HTTP status and content type first. HTTP 204 has no body. Errors can
  be JSON with an `error` field, plain text or empty. Some DELETE operations
  such as bulk selection deletion require JSON. Use a client that sends the body.
