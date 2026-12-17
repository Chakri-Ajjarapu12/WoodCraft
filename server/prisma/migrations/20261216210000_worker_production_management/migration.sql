ALTER TYPE "AssignmentStatus" ADD VALUE 'ACCEPTED';

CREATE TYPE "QualityInspectionResult" AS ENUM ('PASSED', 'FAILED');

ALTER TABLE "WorkerAssignment"
    ADD COLUMN "qualityStatus" "QualityInspectionResult",
    ADD COLUMN "qualityNotes" TEXT,
    ADD COLUMN "qualityCheckedAt" TIMESTAMP(3);
