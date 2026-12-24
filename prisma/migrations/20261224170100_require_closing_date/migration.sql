-- Step 2 of 2: apply once the version that always sets the date is live. Covers any row the
-- previous version created without a date in between.
UPDATE "Transaction" t
SET "expectedClosingDate" = (
  SELECT d FROM (
    SELECT d, row_number() OVER (ORDER BY d) AS n
    FROM generate_series(1, 20) AS i,
      LATERAL (SELECT (t."createdAt" - interval '5 hours')::date + t."cppDeadlineDays" + i + time '12:00' AS d) AS day
    WHERE extract(isodow FROM d) < 6
  ) AS business_days
  WHERE n = 10
)
WHERE t."expectedClosingDate" IS NULL;

ALTER TABLE "Transaction" ALTER COLUMN "expectedClosingDate" SET NOT NULL;
