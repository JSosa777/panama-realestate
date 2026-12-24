-- The finca number IS the folio real; "registryIdentifier" was an invented duplicate.
-- Step 1 of 2 (compatible with both the previous and the new app version): make
-- "fincaNumber" the unique key and stop requiring "registryIdentifier".

-- Demo seed rows used a made-up "FD-" prefix; real finca numbers are plain digits.
UPDATE "Property" SET "fincaNumber" = substring("fincaNumber" FROM 4) WHERE "fincaNumber" ~ '^FD-[0-9]{6}$';

-- Fails, leaving the table unchanged, if two properties share a finca number.
CREATE UNIQUE INDEX "Property_fincaNumber_key" ON "Property"("fincaNumber");

ALTER TABLE "Property" ALTER COLUMN "registryIdentifier" DROP NOT NULL;
