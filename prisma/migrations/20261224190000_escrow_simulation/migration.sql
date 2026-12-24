-- Additive only: the previous app version keeps working.
-- CreateEnum
CREATE TYPE "CancellationReason" AS ENUM ('MANUAL', 'ESCROW_FUNDS_TIMEOUT', 'ESCROW_KYC_TIMEOUT');

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "cancellationReason" "CancellationReason";

-- CreateTable
CREATE TABLE "EscrowRecord" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "agreementKey" TEXT NOT NULL,
    "signedAt" TIMESTAMP(3),
    "signedKey" TEXT,
    "fundsDueAt" TIMESTAMP(3),
    "fundsReceivedAt" TIMESTAMP(3),
    "fundsEvidenceKey" TEXT,
    "kycDueAt" TIMESTAMP(3),
    "kycCompletedAt" TIMESTAMP(3),
    "kycEvidenceKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EscrowRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EscrowRecord_transactionId_key" ON "EscrowRecord"("transactionId");

-- AddForeignKey
ALTER TABLE "EscrowRecord" ADD CONSTRAINT "EscrowRecord_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
