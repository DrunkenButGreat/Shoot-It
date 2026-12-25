-- AlterTable
ALTER TABLE "ProofNote" ADD COLUMN     "x" DOUBLE PRECISION,
ADD COLUMN     "y" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "PlanItem" ADD COLUMN     "referenceId" TEXT,
ADD COLUMN     "subjectId" TEXT;

-- CreateTable
CREATE TABLE "ResultVersion" (
    "fileId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,

    CONSTRAINT "ResultVersion_pkey" PRIMARY KEY ("fileId")
);

-- CreateTable
CREATE TABLE "VersionApproval" (
    "fileId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VersionApproval_pkey" PRIMARY KEY ("fileId","userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResultVersion_imageId_number_key" ON "ResultVersion"("imageId", "number");

-- AddForeignKey
ALTER TABLE "PlanItem" ADD CONSTRAINT "PlanItem_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "MoodboardImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanItem" ADD CONSTRAINT "PlanItem_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Participant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultVersion" ADD CONSTRAINT "ResultVersion_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "ResultFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultVersion" ADD CONSTRAINT "ResultVersion_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "SelectionImage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VersionApproval" ADD CONSTRAINT "VersionApproval_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "ResultVersion"("fileId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VersionApproval" ADD CONSTRAINT "VersionApproval_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
