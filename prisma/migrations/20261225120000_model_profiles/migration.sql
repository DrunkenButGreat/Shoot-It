BEGIN;

-- CreateEnum
CREATE TYPE "ProfileType" AS ENUM ('STUDIO', 'MODEL');

-- CreateEnum
CREATE TYPE "ModelListKind" AS ENUM ('FAVORITE', 'BLOCKED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "modelData" JSONB,
ADD COLUMN     "profileType" "ProfileType" NOT NULL DEFAULT 'STUDIO';

-- AlterTable
ALTER TABLE "ProjectApplication" ADD COLUMN "modelData" JSONB,
ADD COLUMN "usesModelProfile" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ApplicationImage" ADD COLUMN     "isPola" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ModelImage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "path" TEXT NOT NULL,
    "thumbnail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModelImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelListEntry" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "kind" "ModelListKind" NOT NULL,
    "userId" TEXT,
    "email" TEXT,
    "guestName" TEXT,
    "usesModelProfile" BOOLEAN NOT NULL DEFAULT false,
    "applicationId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModelListEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ModelImage_path_key" ON "ModelImage"("path");

-- CreateIndex
CREATE UNIQUE INDEX "ModelImage_thumbnail_key" ON "ModelImage"("thumbnail");

-- CreateIndex
CREATE INDEX "ModelImage_userId_kind_idx" ON "ModelImage"("userId", "kind");

-- CreateIndex
CREATE INDEX "ModelListEntry_applicationId_idx" ON "ModelListEntry"("applicationId");

-- CreateIndex
CREATE INDEX "ModelListEntry_userId_idx" ON "ModelListEntry"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ModelListEntry_ownerId_userId_key" ON "ModelListEntry"("ownerId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "ModelListEntry_ownerId_email_key" ON "ModelListEntry"("ownerId", "email");

-- AddForeignKey
ALTER TABLE "ModelImage" ADD CONSTRAINT "ModelImage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelListEntry" ADD CONSTRAINT "ModelListEntry_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelListEntry" ADD CONSTRAINT "ModelListEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelListEntry" ADD CONSTRAINT "ModelListEntry_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "ProjectApplication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Keep role, project access and studio branding intact.
UPDATE "User" SET "profileType" = 'MODEL' WHERE lower(trim("role")) IN ('model', 'fotomodel', 'fotomodell');

ALTER TABLE "ModelListEntry" ADD CONSTRAINT "ModelListEntry_identity"
  CHECK (("userId" IS NULL) <> ("email" IS NULL));
ALTER TABLE "ModelImage" ADD CONSTRAINT "ModelImage_category"
  CHECK ("kind" = 'POLA' OR ("kind" = 'CURRENT' AND NOT "isPrimary"));
CREATE UNIQUE INDEX "ModelImage_one_primary" ON "ModelImage"("userId") WHERE "isPrimary";

COMMIT;
