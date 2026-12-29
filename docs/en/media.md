# Media storage and import

[Deutsch](../medien.md) · [README](../../README.en.md) · [Volumes and backups](configuration.md#preserve-data) · [Application limits](administration.md#guest-applications-and-recaptcha)

## Uploads

The app stores files in `uploads/`, mounted at `/app/uploads` in Docker.
The app user (UID 1001 in the image) needs write access. Allow room for
originals, previews and backups. A database dump alone omits these files.

| Area | Limits and formats |
| --- | --- |
| Selection | Photos up to 100 MiB, no videos |
| Moodboards and results | Photos and videos up to 100 MiB per file |
| Site and participant images | Photos up to 5 MiB |
| Model profile | JPEG, PNG or WebP up to 20 MiB, ten polas and ten current images |
| Application | Up to 20 MiB per model photo in profile formats, otherwise up to 10 MiB per photo. The whole request must stay below 100 MiB. |

The general [file validator](../../src/lib/file-utils.ts) checks extension and
MIME type. Configured formats include JPG/JPEG, PNG, WebP, GIF, TIFF and HEIC
for photos and MP4, WebM and MOV for video. Preview generation also needs
to decode the file. Gallery uploads send one file per request. Applications
submit all selected photos together.

If uploads fail, check reverse proxy size and time limits. Allow space for
form overhead. The limits in [app.config.ts](../../src/config/app.config.ts)
and [next.config.ts](../../next.config.ts) both apply. Changing them requires
a custom build.

## Import local folders

1. Create a dedicated import directory on the Docker host, for example
   `/srv/shoot-it/import`, with one subfolder per shoot, such as `Spring`.
2. Set `LOCAL_MEDIA_PATH=/srv/shoot-it/import` in `.env` and
   [recreate the app container](configuration.md#apply-changes).
   Compose mounts the source read-only at `/app/local_media`.
3. Select the subfolder in the project's selection gallery or a moodboard
   group. The app copies JPG/JPEG, PNG, WebP and GIF files directly inside
   that folder to uploads. Importing again can create duplicates.

Any signed-in user can list the folder names via `GET /api/local-media`.
Expose only material intended for project imports. Importing requires edit
access and, for library groups, ownership of the group.

An empty value hides the import controls. Compose then mounts `./local_media`.
Keep it empty if you do not use imports. For an empty list check subfolders,
read permissions and the mount. Even when running Node locally, the import
routes read the fixed path `/app/local_media`.

## Backfill capture dates

New selection uploads and imports pick up EXIF dates when available.
For existing images run **one** of these commands after migration with
access to the originals.

```sh
# Docker Compose
docker compose exec app node scripts/backfill-selection-dates.cjs

# Alternatively in the local checkout
node --env-file=.env scripts/backfill-selection-dates.cjs
```

The [script](../../scripts/backfill-selection-dates.cjs) fills only missing
timestamps and leaves originals untouched. It reports `updated`, `missing`
(no date) and `failed` (read errors). Failures result in a nonzero exit code.
Rerun after correcting the errors.

If `OffsetTimeOriginal` is absent, the camera time is stored as UTC.
Images without `DateTimeOriginal` sort last in either direction.
