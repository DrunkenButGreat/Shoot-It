ALTER TABLE "Project" ADD COLUMN "coverSize" TEXT NOT NULL DEFAULT 'standard'
  CHECK ("coverSize" IN ('narrow', 'standard', 'large'));
