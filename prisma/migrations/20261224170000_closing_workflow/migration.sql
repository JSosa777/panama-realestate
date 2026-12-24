-- Step 1 of 2: additive, so the previous app version keeps working.
-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "cppDeliveredAt" TIMESTAMP(3),
ADD COLUMN     "representativeId" TEXT;

-- CreateTable
CREATE TABLE "NotaryAppointment" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "notaryName" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "notes" TEXT,
    "buyerConfirmedAt" TIMESTAMP(3),
    "sellerConfirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotaryAppointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OriginalDocument" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "documentType" "DocumentType" NOT NULL,
    "preparedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,

    CONSTRAINT "OriginalDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NotaryAppointment_transactionId_key" ON "NotaryAppointment"("transactionId");

-- CreateIndex
CREATE INDEX "NotaryAppointment_scheduledAt_idx" ON "NotaryAppointment"("scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "OriginalDocument_transactionId_documentType_key" ON "OriginalDocument"("transactionId", "documentType");

-- CreateIndex
CREATE INDEX "Transaction_representativeId_idx" ON "Transaction"("representativeId");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_representativeId_fkey" FOREIGN KEY ("representativeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaryAppointment" ADD CONSTRAINT "NotaryAppointment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OriginalDocument" ADD CONSTRAINT "OriginalDocument_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OriginalDocument" ADD CONSTRAINT "OriginalDocument_verifiedBy_fkey" FOREIGN KEY ("verifiedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The closing date is no longer typed in. Nobody has a CPP yet, so project it for every
-- transaction: creation day (Panama) + CPP term + 10 business days, stored as noon UTC.
UPDATE "Transaction" t
SET "expectedClosingDate" = (
  SELECT d FROM (
    SELECT d, row_number() OVER (ORDER BY d) AS n
    FROM generate_series(1, 20) AS i,
      LATERAL (SELECT (t."createdAt" - interval '5 hours')::date + t."cppDeadlineDays" + i + time '12:00' AS d) AS day
    WHERE extract(isodow FROM d) < 6
  ) AS business_days
  WHERE n = 10
);
