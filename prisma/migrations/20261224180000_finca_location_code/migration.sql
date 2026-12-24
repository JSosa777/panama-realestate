-- Step 1 of 2: works with both the previous and the new app version.
-- Finca numbers repeat across the country; the location code tells them apart.
ALTER TABLE "Property" ADD COLUMN     "codigoUbicacion" TEXT,
ADD COLUMN     "rucDv" TEXT;

-- DropIndex
DROP INDEX "Property_fincaNumber_key";

-- CreateIndex
CREATE UNIQUE INDEX "Property_fincaNumber_codigoUbicacion_key" ON "Property"("fincaNumber", "codigoUbicacion");

-- Fictitious codes for the fictitious demo properties. Real ones keep NULL until entered.
UPDATE "Property" p
SET "codigoUbicacion" = demo.code
FROM (VALUES
  ('100234', '8001'),
  ('100987', '8002'),
  ('200456', '8003'),
  ('200789', '4001'),
  ('100555', '2001'),
  ('200321', '8004'),
  ('900111', '9001')
) AS demo(finca, code), "User" u
WHERE p."fincaNumber" = demo.finca AND u.id = p."ownerUserId" AND u.email LIKE '%@demo.panama-inmuebles.local';
