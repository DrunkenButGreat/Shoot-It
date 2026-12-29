# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.32.1] - 2026-12-29

### Added / Neu
- Die zweisprachige [OpenAPI-Referenz](swagger.yml) beschreibt 100 HTTP-Operationen auf 68 Pfaden. Die [API-Anleitung](docs/api.md) zeigt Anmeldung, Gastbewertungen und Downloads.
- The bilingual [OpenAPI reference](swagger.yml) covers 100 HTTP operations across 68 paths. The [API guide](docs/en/api.md) explains authentication, guest ratings and downloads.

### Changed / Geändert
- Die [deutsche README](README.md) verlinkt vom Docker-Schnellstart direkt zu den Anleitungen für Konfiguration, Projekte, Entwicklung und Updates. Alle aktuellen Anleitungen bieten einen Sprachwechsel.
- The [English README](README.en.md) links the Docker quick start to guides for configuration, projects, development and updates. All current guides include a language switch.

### Fixed / Korrigiert
- Die [Konfiguration](docs/konfiguration.md) unterscheidet den Datenbankzugang über Compose und Node.js. Die Beispiele verwenden die aktuellen Auth.js-Variablen und `/proof` für persönliche Bewertungen.
- The [configuration guide](docs/en/configuration.md) distinguishes Compose and local Node.js database connections. Examples use the current Auth.js variables and `/proof` for personal ratings.

## [1.32.0] - 2026-12-29

### Added
- Studio and model accounts can enable a shareable profile page in settings. It lists their public projects that accept applications or have an active casting call, with links to the application forms. The page is off by default.

### Changed
- The public project page highlights the active casting call, finished images or image selection. Guests see only shared content, with mobile previews, swipe navigation and expandable shooting details.
- The project overview groups tools into Plan, Shoot, Select and Deliver. It highlights the current phase, opens on-set work and image approval directly, and keeps team and contract tools together.
- Project owners can save a narrow, standard or large cover alongside the existing crop. Existing projects start at the standard height.

### Fixed
- Choosing a profile cover no longer submits unsaved settings. The save button stays clear of the cover preview on small screens.
- Schedule times, appointment suggestions and approvals use the device time zone. Direct links to shared sections stay open when the page loads.
- When guest applications are unavailable, visitors can sign in and return to the same casting call. Prebuilt containers read the guest application settings at startup.

## [1.31.0] - 2026-12-25

### Added
- Choose a studio or model profile during registration or in account settings. Models can maintain polas, current photos, measurements, booking details, availability, applications and project history.
- Project owners can publish and edit a casting brief, copy a link to the public project page and end the call. Private projects require explicit publication and return to private when the call ends.
- Casting calls display either the EUR fee per model for the whole shoot or an unpaid TfP arrangement. Existing calls stay unclassified until edited.
- Browse applicants, saved favorites and opt-in profiles in a searchable studio directory. Filter by German city or postal code radius, measurements, appearance, TfP, daily fee and available dates.
- Save contacts by account ID or guest email. Owner-specific blocks silently suppress future submissions and notifications.

### Changed
- Model applications show a portrait, measurements and current shared profile data. Guest applications retain their submitted photos and details.
- Additive migrations recognize existing model roles and preserve studio settings, existing applications and project permissions. The Compose app now reads optional reCAPTCHA and SMTP configuration.

### Fixed
- Label published app and updater images with the package version. The app image previously reported 1.22.3 in its Docker metadata.
- Prevent reopening a withdrawn application and sending rejection notices for withdrawals.

## [1.30.3] - 2026-12-25

### Fixed
- Select the guest rating cookie by name in the Docker smoke test so the order of authentication cookies no longer causes HTTP 409.

## [1.30.2] - 2026-12-25

### Changed
- Require agents to use both Ponytail and UI UX Pro Max for every task in this repository.

## [1.30.1] - 2026-12-25

### Fixed
- Update Next.js to 16.4.6 to address security advisories affecting response handling, caching, cookies and image optimization.
- Update dependencies used by ZIP downloads, image processing, Prisma, CSS builds and linting to address advisories in glob, minimatch, semver, Effect, postcss-selector-parser, cross-spawn and Ajv.

## [1.30.0] - 2026-12-25

### Added
- Compare reviewer ratings and pairs of images; use the right filmstrip, linked detail view and positioned retouch comments. Print a filtered contact sheet with optional ratings.
- Match result files to source images, compare versions and approve individual files. Track outstanding items from submitted selections.
- Assign moodboard references and participants to shots. Use the mobile set view and save a self-contained offline day plan.

## [1.29.0] - 2026-11-18

### Changed
- Personal stars and colors replace selection hearts. Filter by reviewer and sort stars or colors independently; preserve existing submissions and migrate attributed ratings.
- Existing hearts without an attributed rating become green labels. The old shared rating endpoint returns HTTP 410; reload open galleries after updating.

## [1.28.0] - 2026-11-18

### Added
- Shoot planner with shot and task checklists, due reminders, per-image editing status and project calendar export.
- Original and web JPEG downloads with scoped, expiring and revocable delivery links.
- Personal favorites and comparisons, selection targets and due dates, final submission with organizer reopening, and per-image retouch feedback. Existing stars and colors remain shared.
- Owner-managed project templates for creating private projects with settings, linked moodboards, rescheduled callsheets and unsigned contracts.

## [1.27.1] - 2026-11-01

### Fixed
- Recreate legacy container-test schemas without the new capture-date column, so upgrade and rollback checks validate actual historical installations.

## [1.27.0] - 2026-11-01

### Added
- List view and capture-date sorting in internal and public selection galleries, preserving ratings, selection, downloads and previews.
- Optional EXIF capture dates on selection uploads/imports, a non-destructive schema migration and a resumable backfill script for existing originals.
- Shared gallery image-size slider (75–200%) for selection, results, moodboards and public overviews, with a browser-local preference, keyboard/touch controls and German/English labels.

### Changed
- Refresh the README with current technology versions, gallery controls, upload progress, storage overview, regression checks and capture-date upgrade instructions.

## [1.26.0] - 2026-11-01

### Added
- Infinite scrolling in internal and public galleries: reveal the next 100 images 600 pixels before the load-more button enters the viewport, while keeping manual loading available.

### Fixed
- Append gallery images in stable rows instead of redistributing existing images across masonry columns when loading more.

## [1.25.0] - 2026-11-01

### Added
- Localized project storage sizes on dashboard cards, including shared projects.
- Compact sidebar storage overview with the three largest owned projects, expandable ranking, comparison bars and an empty state.

### Changed
- Label personal storage explicitly and explain deduplicated shared moodboard files; keep shared projects outside personal totals.
- Format dashboard file sizes using the selected language.

## [1.24.1] - 2026-11-01

### Added
- Public Shoot-It URL in the Pocket ID admin settings, with a button to use the current browser address; stored through an additive migration that preserves existing data.

### Fixed
- Pocket ID settings can be saved behind a reverse proxy even when the container has an internal `AUTH_URL`; cross-origin requests remain blocked.
- OAuth callbacks, login redirects, secure session cookies and emailed project links use the saved public URL without restarting the container.
- Accept the OIDC discovery URL copied from Pocket ID directly, while preserving existing issuer configuration and account links.
- Cover proxy setup, canonical callbacks, password login and data-preserving upgrades with regression tests.

## [1.24.0] - 2026-11-01

### Added
- Byte-weighted upload progress, completed-file counts and estimated transfer time for selection, results, moodboards and profile branding, in German and English.
- Accessible progress indicators in standard, compact and gallery upload layouts, with a separate server-processing state.
- Upload regression tests covering parallel transfers, retries, stalled estimates, partial failures, folder payloads and bilingual UI states in CI.

### Changed
- Track uploads through XMLHttpRequest while preserving six concurrent transfers, retry limits and existing upload endpoints.
- Prevent overlapping upload batches within each uploader, including gallery drag-and-drop, while keeping gallery controls usable.

## [1.23.0] - 2026-11-01

### Added
- Optional Pocket ID OIDC sign-in configured through the bilingual administration UI, including discovery diagnostics and an encrypted client secret.
- Verified-email linking to existing accounts and atomic provisioning independent of local registration settings, without granting new users administrator or project permissions.
- Explicit ID-token signature verification, conflict protection, issuer locking after account linking, and additive settings migration.
- OIDC integration tests covering PKCE, state, nonce, signatures, concurrent linking, secret rotation, admin API access and registration policies; setup and recovery documentation.

### Changed
- Load Pocket ID configuration without restarting the app; preserve password/Google sign-in and existing local profiles, permissions and sessions.
- Extend migration/container fixtures and CI for the optional integration.

### Fixed
- Validate login return destinations consistently for password and external-provider sign-in.
- Await the Auth.js lazy middleware wrapper so proxy routing remains functional with database-backed provider configuration.

## [1.22.3] - 2026-11-01

### Fixed
- Preserve anonymous access to bundled public design images and robots.txt while keeping private pages and uploaded media protected.
- Verify public static assets through the proxy and in the live container HTTP smoke test.

## [1.22.2] - 2026-11-01

### Fixed
- Patch Next.js to 16.4.3 and align its ESLint configuration.
- Update Zod and Nodemailer and target compatible transitive dependency fixes; the production dependency audit reports no known vulnerabilities.
- Preserve validation error responses with Zod 4 and add offline compatibility checks for validation, mail generation, ZIP downloads and Prisma configuration.
- Include all audit repairs from the unreleased 1.22.1 candidate below.

## [1.22.1] - 2026-11-01

### Added
- Durable, transactional file-cleanup jobs with background retries and shared-file protection.
- Regression coverage for access boundaries, public media, streaming ranges, ratings, concurrent folders, cleanup failures, and PostgreSQL integration.
- Working ESLint command and audit checks in CI and container builds.

### Changed
- Authorize recorded media on every request and stream originals/ranges without buffering entire files; prevent shared optimizer caching of private uploads.
- Load only visible public modules, avoid duplicate selection payloads, scope download queries, and update ratings without a full page refresh.
- Initially render 100 gallery cards with load-more controls while preserving complete filtering, exports, and lightbox navigation.
- Cache project storage measurements for 30 seconds, include project/application assets, and exclude unrelated projects and backups.
- Generate proportional previews for local moodboard imports and index media paths used by authorization.

### Fixed
- Enforce project membership for searches, contracts, folders, child mutations, and selected-file downloads.
- Require public project/module visibility for guest ratings and downloads; enforce exact public-route boundaries.
- Preserve private media access boundaries, including previews, revoked access, symbolic links, and suffix byte ranges.
- Prevent foreign folder references, cycles, and duplicate siblings during parallel uploads; migrate existing duplicate names without removing folders or images.
- Delete folder image records consistently, preserve shared moodboards, and retry file failures after committed database changes.
- Clear application expiry when accepted and run rejected-application cleanup independently of health probes.
- Reset rating controls on image changes, roll back failed saves, repair folder-delete routing, and localize affected screens.
- Display contracts explicitly marked public and route authenticated non-members to public module pages.

## [1.22.0] - 2026-11-01

### Added
- Project cover removal and positioning with mouse/touch controls and sliders.
- Validated owner-only bulk deletion in result galleries.
- Dedicated public selection/results pages and dashboard storage overview.

### Changed
- Show complete images and reuse existing WebP previews throughout galleries and lightboxes.
- Keep original-image downloads available on iPhone and iPad.
- Integrate PR #26 with the dependency updates from PR #24.

### Fixed
- Redirect authenticated users to the dashboard or a validated local return path.
- Preserve EXIF orientation for new uploads and local-media previews.
- Update legacy migration test fixtures for the additive cover columns and verify preserved project data/defaults.

## [1.21.2+pottsblitz.20261005] - 2026-10-05

### Added
- Add a visible Download link inside image previews on iPhone and iPad, including iPadOS desktop mode. It opens the original inline for native saving and respects public selection download permissions.
- Keep result file details available in the image actions menu and list view.

### Fixed
- Use compact responsive thumbnail grids and masonry columns; bound photo height while containing the complete frame, including public project overview thumbnails.
- Open public overview thumbnails in the preview instead of only scrolling to the moodboard.
- Delay browser-only direct-download detection until mount to avoid mismatched server/client markup in public selections.
- Reuse an existing valid session on the home and login pages and redirect signed-in users to their dashboard or a safe local return path; keep the existing cookie/session policy.
- Hide internal build metadata in the visible footer and workspace version; retain the complete internal identifier for support and rollback.
- Open the image preview directly when clicking result thumbnails in all gallery layouts.
- Follow the currently displayed image when opening its original after lightbox navigation; continue reusing existing upload previews without additional derivatives.

## [1.21.1+pottsblitz.20261004] - 2026-10-04

### Fixed
- Preserve complete portrait and landscape images in selection, result and moodboard galleries, including public views and inspector previews; remove cropping hover zoom.
- Reuse the single existing proportional WebP preview (maximum 2560 px) in thumbnails, inspectors and lightboxes, without additional derivatives or rewriting existing files.
- Preserve EXIF orientation for future uploads and create the same canonical preview during local-media import.
- Keep original files for downloads and video playback; load only the current lightbox image.
- Avoid overlapping modal focus managers when opening a lightbox from an image menu; restore gallery accessibility after closing.

## [1.21.0+pottsblitz.20261004] - 2026-10-04

### Changed
- Adopt upstream 1.21.0 while retaining the Atelier POTTsblitz customizations.
- Keep separate public selection/results pages, result-file counts, the dashboard storage overview and all accessible projects.
- Retain per-image deletion and project deletion from dashboard cards, including aborting database deletion when filesystem cleanup fails.
- Retain the 100 MiB selection upload limit and prevent deletion controls on public results.
- Patch Next.js to 16.3.8, the Prisma auth adapter to 2.11.3, sharp to 0.35.5 and Nano ID within its existing major version after dependency security review. Prisma remains 6.19.2.
- Align reported application versions with the package version; use the supported webpack build within the server memory limit.
- Refresh compatible transitive brace-expansion and browser mapping dependencies.
- Dashboard project delete controls are shown only for project owners.
- Deployment preserves the existing PostgreSQL 18 parent mount explicitly through POSTGRES_VOLUME_TARGET; the custom image is pinned and automatic updates remain disabled.

## [1.21.2] - 2026-11-01

### Fixed
- Keep Nodemailer on the current Auth.js-compatible 8.x release so dependency installation succeeds without peer-dependency bypasses.

## [1.21.1] - 2026-11-01

### Changed
- Updated application and transitive dependencies from PR #24, including Next.js, Nodemailer, sharp and the Prisma migration CLI.

## [1.21.0] - 2026-10-01

### Added
- Project-specific participant photo uploads in the person details, including validation and editor permissions; linked profile photos retain priority.
- Participant photos in cards, project previews and public participant lists. Uses existing image storage without a schema migration.

## [1.20.0] - 2026-10-01

### Added
- Per-user recently opened projects based on actual visits, including removal of projects whose access was revoked.
- Admin controls to upload or reset images for the landing, login and signup pages.
- Project cover selection from linked moodboards, image selections and results; covers retain an independent image copy.
- Star, color and unrated filters for public image selections, including filtered previews and downloads.
- Additive migration for project visits and site image settings; existing project data and default images are preserved.

## [1.19.0] - 2026-10-01

### Added
- Project cover editing, accessible header and profile menus, generated photography assets, and a password visibility toggle.
- Offline design checks for German and English, public gallery controls, participant cards, and callsheet timestamp rendering.

### Changed
- Brought project, selection, results, moodboard, participant, contract, callsheet, appointment, application, profile, authentication and public screens closer to the approved designs.
- Reworked image folders, breadcrumbs, grid/list views, detail panels and selection actions; improved desktop spacing and mobile navigation.

### Fixed
- Preserved image IDs when dragging selections between folders and kept public gallery controls read-only.
- Corrected callsheet save fields and schedule timestamps, retained schedule notes, and added visible save errors.
- Fixed mobile filter overflow, drawer focus handling and missing German/English interface text.

## [1.18.2] - 2026-09-30

### Fixed
- Gallery thumbnails load lazily and decode asynchronously; videos no longer preload metadata. Public moodboards use generated thumbnails while the lightbox retains full-resolution media (#22).

### Changed
- Updated Next.js to 16.2.3 and Nodemailer to 8.0.5 (#18, #21).
- Updated Auth.js to 5.0.0-beta.32 for Nodemailer 8 compatibility so clean installs and Docker builds continue to work without peer-dependency bypasses.
- Updated transitive dependencies: minimatch, flatted, picomatch, brace-expansion, defu, lodash, fast-xml-parser and the AWS SES SDK (#9, #12, #14, #16, #17, #19, #20).

## [1.18.1] - 2026-09-30

### Removed
- Retired the separate Linux host/systemd updater, installer, management commands and their dedicated tests. The Docker updater remains the automatic-update path on Linux and QNAP.
- Obsolete manual 1.11/1.12 transition instructions; current guidance uses app-start migration or the Docker updater. Historical migration SQL and recovery support remain available.

### Changed
- Consolidated update documentation and retained shared release validation, safe downloads, journal helpers and manual Compose coverage for the Docker updater. Existing host installations have explicit timer-retirement instructions; saved backups and journals are not removed.

## [1.18.0] - 2026-09-30

### Changed
- Extended the workspace redesign across profile, project, participant, contract, callsheet, selection, results, moodboard, appointment and public views.
- Kept the desktop navigation and content side by side while retaining the single-column mobile layout.

## [1.17.0] - 2026-09-30

### Added
- The first successful registration becomes the instance owner and administrator, including Google OAuth registrations. Concurrent first signups elect exactly one owner.
- Existing installations promote their oldest account through a data-preserving migration. Other admin grants and project ownership remain unchanged.
- Owner label in the admin dashboard and protection against revoking the owner's admin access with the administration command.

## [1.16.0] - 2026-09-30

### Added
- Automatic legacy migration at app startup: the stock 1.8.x–1.11.x schema is backed up in the persistent uploads volume, bridged and baselined before the web server starts. Fresh and already migrated databases apply normal migrations.
- Shared database migration lock, durable interruption marker, bundled PostgreSQL backup tools and blocked HTTP access to migration backups. Container tests cover backup restore, repeated startup, backup failure and schema drift.
- `migrate` command in the updater container: database-only backup and migration, without upload archiving or app image replacement. The old app remains stopped with restart disabled after success.
- Additive bridge for stock 1.8.x/1.9.x schemas before the 1.11 baseline and current migrations; repeated runs preserve users, projects and existing registration settings.
- Migration-only integration coverage, explicit release capability/minimum version, and Container Station instructions. Failed/interrupted migrations remain blocked for recovery.

## [1.15.0] - 2026-09-30

### Added
- Standalone updater image and QNAP Container Station template: detects installed versions, checks actual Docker storage, backs up the database/uploads, and replaces only the application container. No host Python, systemd, Compose CLI, checkout or `.env` path required.
- Explicit, repeatable legacy upgrade from the 1.10 schema through the additive 1.11 changes, validated baseline and current migrations in one maintenance run.
- One-time, check and scheduled modes; persistent recovery journal, daemon-wide update lock, compatible image rollback and blocked retries after interrupted migrations.
- Disposable container integration tests for legacy PostgreSQL 18 mounts, backup restore, preserved container settings, failed migrations and rollback; release CI publishes the updater image only to `latest` after verification.

### Changed
- NAS documentation uses the container workflow; existing manual Compose and opt-in Linux host updater remain available.

## [1.14.0] - 2026-09-30

### Added
- A consistent studio workspace with dark project navigation, compact top bar, responsive mobile drawer and image-led project cards.
- Dedicated public landing, authentication and project showcase layouts in the new Shoot-It visual system.

### Changed
- Redesigned dashboard, project overview, moodboard entry, profile, admin and project modules around the new cobalt, graphite and cool-gray interface.
- Standardized cards, buttons, form fields, spacing, navigation states and German/English interface copy.

## [1.13.0] - 2026-09-30

### Added
- Host management script with read-only requirement/path checks and explicit automatic-update enable/disable commands, including custom project, backup and Compose paths.
- Checks for service prerequisites, migration status, persistent storage, free space, image override support and interrupted/running updates; management regression tests.

### Changed
- Existing installer delegates to the management script. Disabling the timer preserves running migrations, the image pin, configuration and backups.

### Fixed
- Validate Compose image override support before changing `.env`.
- Check backup capacity even before the configured backup directory exists.

## [1.12.0] - 2026-09-30

### Added
- Opt-in Linux/systemd Docker Compose updater with stable GitHub release detection, digest pinning, a configurable maintenance window, persistent transaction state and exclusive locking.
- Consistent database/uploads backups, storage/space checks, compatible image rollback, failed-release blocking and manual recovery instructions.
- Versioned Prisma migrations and an explicit schema-checked baseline for existing 1.11.0 databases.
- Side-effect-free `/api/ready` endpoint, Docker readiness checks, updater regression checks and disposable database/image backup-restore tests.

### Changed
- Manual `docker compose pull app` / `up` updates remain supported through `latest`, which is promoted only after stable-release verification. Automatic updates remain opt-in and use persistent `SHOOT_IT_IMAGE` digest pinning in `.env`.
- Release CI publishes the updater manifest only after tests, image publication and runtime verification; `main` builds no longer overwrite a stable image tag.
- Docker startup uses the bundled, locked Prisma CLI and `migrate deploy` instead of downloading Prisma and running `db push`.

### Fixed
- Health endpoint version now comes from `package.json`.
- New PostgreSQL 18 installations mount `/var/lib/postgresql` via `.env.example`; existing mount paths stay unchanged until an explicit, backed-up storage migration.
- Docker build context excludes local generated files and uploaded media.

## [1.11.0] - 2026-09-30

### Added
- Admin dashboard with user/project counts, recent users, and registration modes: open, closed, or invitation only.
- Single-use invitation codes with expiry, revocation, and hashed storage; invitation redemption and account creation are atomic.
- Dedicated admin permission, server-side authorization, and explicit grant/revoke commands for existing accounts.
- German and English UI, additive database upgrade script, and registration regression checks.

### Changed
- Signup pages reflect the registration policy; both password and Google OAuth account creation enforce it. Existing accounts can still sign in.

## [1.10.1] - 2026-06-18

### Fixed
- **Guest rating "Not authenticated" error**: Rating an image in a public selection gallery could fail with an authentication error even though guest selection was enabled. The cause was that the rating path (authenticated vs. guest) was chosen based on whether the visitor was logged in, rather than whether they actually had access to the project — so any logged-in user without project access was blocked instead of being treated as a guest. Both the API and the public gallery now decide based on project access: members rate as themselves, everyone else rates as a guest when guest selection is enabled. Logged-in users who lack permission to rate now see a clear "no permission" message instead of a misleading "login to rate" prompt.

## [1.10.0] - 2026-06-01

### Added
- **Direct file download**: Downloads in the public selection and the results view can now be saved directly to a chosen folder as individual files (toggle "Individual files"), recreating the folder structure on disk instead of producing a ZIP. Available in Chromium-based browsers (Chrome/Edge); other browsers automatically use ZIP.

### Fixed
- **Large download stability**: ZIP downloads (selection, results, moodboards) no longer overload the server on big folders. Archives are now streamed without compression (already-compressed photos/videos gained nothing from it) and with proper backpressure, so CPU and memory stay bounded and large downloads complete reliably. Folder structure is preserved.

## [1.9.0] - 2026-06-01

### Added
- **Video Upload & Playback**: Moodboards and Results now support video files (MP4, WebM, MOV) alongside images. Videos play muted as a preview when hovering over them in the gallery and open in the lightbox with full controls and sound on click. A poster frame is generated server-side via ffmpeg, and a duration badge is shown on each video. Works in both the authenticated app and public sharing views (max. 100MB per file).
- **Selection Downloads**: New per-project option ("Allow Downloads" in the Visibility settings) that lets visitors download the public selection images. When enabled, each image gets a download button on hover, images can be marked with checkboxes and downloaded together as a ZIP ("Download selected"), the whole view can be downloaded at once ("Download all"), and single images can be downloaded from the lightbox. Disabled by default; downloads are gated server-side.

### Changed
- **File serving** (`/api/uploads`) now supports HTTP Range requests, enabling video seeking in the player.

## [1.8.7] - 2026-01-21

### Fixed
- **Multiple File Drag & Drop**: Fixed an issue where dragging multiple files into the upload area sometimes only uploaded the first file. This was due to browser data transfer items being cleared prematurely during asynchronous operations; the logic now correctly captures all items synchronously first.

## [1.8.6] - 2026-01-21

### Changed
- **Results View Layout**: The "Results" view (Dashboard & Public) now correctly respects the project's configured Global Gallery Style (Grid, Masonry, Justified), matching the behavior of the Selection view.

## [1.8.5] - 2026-01-21

### Changed
- **Project Settings UI**: Redesigned the Project Form (Edit/Create) to use a Tabbed interface ("Details", "Settings", "Visibility"). This greatly improves usability on mobile devices by reducing scrolling and organizing complex settings logically.

## [1.8.4] - 2026-01-18

### Changed
- **Results View UI**: Completely overhauled the Results View (Dashboard & Public) to match the Selection Gallery consistency. It now features the same sidebar folder navigation, grid layout, and image cards.

### Fixed
- **Drag & Drop**: Improved robustness of the drag and drop area to reliably handle multiple files and folder uploads.
- **Selection Markings**: Restored the colored border markings (ratings) and selection indicators in the gallery view.
- **Filtering Error**: Fixed a server-side exception that occurred when applying star or color filters in the Selection View.
- **Translations**: Added missing translation for `uploadToCurrent`.
- **Public View Consistency**: Fixed layout issues and build errors in the public results view to align with the new sidebar design.

## [1.8.2] - 2026-01-18

### Added
- **Optional Folder Structure**: The hierarchical folder system can now be toggled on/off per project in the settings.

### Changed
- **Public Folder Navigation**: Moved the folder menu from the sidebar to a horizontal pill-based menu above the gallery for a cleaner look.

## [1.8.1] - 2026-01-18

### Added
- **Public Selection Folders**: Hierarchical folder structure is now also visible and navigable on the public selection page.
- **Unassigned Images Filter**: Added an option to view images that are not assigned to any folder in both admin and public views.

## [1.8.0] - 2026-01-18

### Added

- **Selection Folders**:
  - Implemented hierarchical folder structure for selection images.
  - Added support for folder-specific uploads and directory uploads (with automatic folder creation).
  - Integrated Drag & Drop for organizing images between folders.
  - Added bulk management: select multiple images to move or delete at once.
  - New recursive folder navigation sidebar in the selection view.

### Changed

- Updated `SelectionContent` and `ImageCard` to support folder-based organization.
- Enhanced `RatingControls` integration in Selection gallery and lightbox.

## [1.7.2] - 2026-01-18

### Changed

- **Lightbox UI Refinement**:
  - Moved rating controls in the lightbox to be positioned directly underneath the image for better usability.
  - Implemented custom slide rendering for `yet-another-react-lightbox` to achieve consistent layout.

## [1.7.1] - 2026-01-18

### Added

- **Guest Selection Support**:
  - Implemented `allowGuestSelection` project setting.
  - Enabled non-logged in users (guests) to rate and mark images in the selection gallery.
  - Persistent guest identification via secure cookies.
  - Public selection view now pre-renders guest ratings on the server.

## [1.7.0] - 2026-01-18

### Added

- **Public Selection Interaction**:
  - Added ability to rate and mark images directly on the public project page (for logged-in users).
  - Integrated `RatingControls` into the Lightbox for both public and dashboard views.
  - New `PublicSelection` component for better interactive experience on public links.
- **Refactoring**:
  - Extracted `RatingControls` into a standalone component for better reusability.

## [1.6.0] - 2026-01-18

### Added

- **Performance Optimization (Thumbnails)**:
  - Implemented a comprehensive thumbnail/preview system using Sharp.
  - Automatic WebP preview generation (max 2560px) for all uploaded images (Results, Selection, Moodboards, Applications).
  - On-the-fly preview generation for existing images to ensure immediate performance benefits without migration.
  - Pre-generation of image metadata (width/height) stored in the database for optimized UI layouts.
- **Enhanced Gallery Experience**:
  - UI now prioritizes WebP previews for faster loading and reduced bandwidth.
  - Lightbox and grid views globally updated to use thumbnails.

## [1.5.0] - 2026-01-18

### Added

- **Recursive Folder Upload**:
  - Full support for uploading entire directory structures while maintaining the hierarchy in the database.
  - Implemented directory scanning with support for large folders (bypassing browser 100-file limits).
  - New UI toggle to switch between file and folder upload modes.
- **Lightbox Gallery**: Integrated `yet-another-react-lightbox` into the results grid for full-screen image previews and navigation.
- **Enhanced Results API**:
  - Implemented in-memory locking mechanism to prevent race conditions and duplicate folder creation during parallel uploads.
  - Automatic recursive creation of missing subfolder structures.

### Changed

- **Upload Limits**: Increased max upload size for results to 100MB (10x higher than standard moodboard images).
- **Validation**: Updated `validateUpload` utility to support context-specific file size limits.

### Fixed

- **Result Deletion**: Fixed an issue where deleting a folder left abandoned file records in the database and physical files on disk.
  - Changed `ResultFile` and `ResultFolder` relationship to `onDelete: Cascade`.
  - Updated folder deletion API to recursively clean up physical directories for all subfolders and their contents.

## [1.4.1] - 2026-01-17

### Changed

- **Dependencies**: Updated Next.js to the latest version (16.1.3).

## [1.4.0] - 2026-01-17

### Added

- **Scheduling Module**:
  - Interactive calendar (FullCalendar) for finding common project dates.
  - Drag & Drop slot creation and updating in week view.
  - Participant voting system (Accept/Reject) with full transparency for all members.
  - Public read-only list view of available appointment slots.

### Fixed

- **Prisma Integration**: Resolved `PrismaClientValidationError` in project updates by ensuring Prisma Client is correctly generated and synced with the schema.
- **Dependency Management**: Downgraded Prisma to 6.19.2 to maintain compatibility with existing `schema.prisma` configuration and avoid breaking changes in Prisma 7.
- **UI Consistency**: Fixed translations and visibility toggles for the appointments module in project settings.

## [1.3.1] - 2026-01-17

### Added

- **Private Collection UX**: Parity with project view (Search, Sort by Favorites/Date/Name, Expand/Collapse).

## [1.3.0] - 2026-01-17

### Added

- **Favorites & Sorting**:
  - Ability to mark moodboards as favorites (persisted in DB).
  - Sorting options: Favorites first, Newest, Oldest, Alphabetical.
  - Search bar now supports real-time filtering with current sort state.
  - **Sticky Navigation**: Global header and dashboard headers are now sticky for better navigation.

### Fixed

- **UI Overlay**: Fixed z-index of UserMenu to prevent overlap from moodboard headers.
- **Header Clarity**: Fixed image count localization string in all views.
- **Favorites Logic**: Hearts for favoriting are now restricted to the owner's private collection view.

## [1.2.0] - 2026-01-17

### Added

- **Enhanced Moodboard UX**:
  - Integrated Search Bar to filter groups by name or description.
  - Collapsible MoodboardGroups to improve vertical scroll navigation.
  - "Collapse All" / "Expand All" global toggle.
  - Sticky headers for MoodboardGroups to maintain context while scrolling.
  - Image counts displayed in group headers.

## [1.1.1] - 2026-01-17

### Changed

- Footer versioning is now dynamic, reading directly from `package.json`.
- Updated `AGENTS.md` to ensure versioning and changelog are always maintained.

## [1.1.0] - 2026-01-17

### Added

- **Moodboard Image Management**:
  - Download multiple images as ZIP (server-side streaming).
  - Delete multiple images (DB and filesystem).
  - Selection mode for images in MoodboardGroups.
  - Hover actions for single image download/delete.
- **Global Footer**:
  - Added a global footer to the application layout.
  - Displays "Made with ❤️ for photographers and creative teams".
  - Displays current application version.

### Changed

- Application layout changed from `min-h-screen` to a flex-based layout to support fixed/sticky footer positioning.

## [1.0.4] - 2026-01-04 (and prior)

### Fixed

- Various stability improvements and module completion.
