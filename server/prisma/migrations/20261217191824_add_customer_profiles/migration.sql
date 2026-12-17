ALTER TABLE "User"
  ADD COLUMN "aboutMe" TEXT,
  ADD COLUMN "profilePicture" TEXT,
  ADD COLUMN "displayName" TEXT,
  ADD COLUMN "dashboardPreferences" JSONB;
