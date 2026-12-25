BEGIN;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "listedAsModel" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Casting" (
    "wasPublic" BOOLEAN NOT NULL,
    "projectId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "Casting_pkey" PRIMARY KEY ("projectId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Casting_code_key" ON "Casting"("code");

-- AddForeignKey
ALTER TABLE "Casting" ADD CONSTRAINT "Casting_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
