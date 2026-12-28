BEGIN;

CREATE TYPE "GalleryActivityKind" AS ENUM (
  'OPENED', 'COMMENTED', 'RATED', 'SUBMITTED',
  'DOWNLOAD_SINGLE', 'DOWNLOAD_ZIP', 'DOWNLOAD_FILES'
);

CREATE TYPE "GalleryActivitySection" AS ENUM ('OVERVIEW', 'SELECTION', 'RESULTS');

CREATE TABLE "GalleryActivity" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "kind" "GalleryActivityKind" NOT NULL,
  "section" "GalleryActivitySection" NOT NULL,
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "filenames" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "allFiles" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "GalleryActivity_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "GalleryActivity_projectId_fkey" FOREIGN KEY ("projectId")
    REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "GalleryActivity_projectId_occurredAt_id_idx"
  ON "GalleryActivity"("projectId", "occurredAt" DESC, "id" DESC);

COMMIT;
