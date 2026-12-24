-- Step 2 of 2: apply once the app version that no longer reads the column is live.
-- Dropping the column also drops its unique constraint.
ALTER TABLE "Property" DROP COLUMN "registryIdentifier";
