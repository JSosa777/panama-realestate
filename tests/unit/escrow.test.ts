import { describe, expect, it } from "vitest";
import { panamaDay, parseDateOnly } from "@/lib/dates";
import { buildEscrowAgreementDocx } from "@/lib/documents/escrow-agreement";
import { planMilestone, type EscrowDates } from "@/lib/escrow";

const d = parseDateOnly;
const none: EscrowDates = { signedAt: null, fundsDueAt: null, fundsReceivedAt: null, kycDueAt: null, kycCompletedAt: null };
const signed = { ...none, signedAt: d("2026-12-24"), fundsDueAt: d("2026-12-29") };
const funded = { ...signed, fundsReceivedAt: d("2026-12-29"), kycDueAt: d("2027-01-06") };

function plan(input: Partial<Parameters<typeof planMilestone>[0]>) {
  return planMilestone({
    milestone: "signed",
    on: d("2026-12-24"),
    today: d("2026-12-24"),
    status: "DEPOSIT_PENDING",
    cancellationReason: null,
    escrow: none,
    ...input,
  });
}

describe("planMilestone", () => {
  it("gives 2 business days for the funds and 5 for the KYC, skipping holidays", () => {
    const signing = plan({ status: "CONTRACT_SIGNED" });
    const funds = plan({ milestone: "funds", on: d("2026-12-29"), today: d("2026-12-29"), escrow: signed });
    if (signing.error !== undefined || funds.error !== undefined) throw new Error("unexpected error");
    expect(panamaDay(signing.escrow.fundsDueAt!)).toBe("2026-12-29");
    expect(signing.transaction.status).toBe("DEPOSIT_PENDING");
    expect(panamaDay(funds.escrow.kycDueAt!)).toBe("2027-01-06");
  });

  it("confirms the deposit stage once the KYC is complete", () => {
    const result = plan({ milestone: "kyc", on: d("2027-01-06"), today: d("2027-01-06"), escrow: funded });
    expect(result).toMatchObject({ transaction: { status: "DEPOSIT_CONFIRMED" } });
  });

  it("rejects milestones out of order, late, in the future or before the previous one", () => {
    const today = d("2027-01-20");
    expect(plan({ status: "CONTRACT_APPROVED" }).error).toBeTruthy();
    expect(plan({ milestone: "funds" }).error).toBeTruthy();
    expect(plan({ milestone: "kyc", escrow: signed }).error).toBeTruthy();
    expect(plan({ milestone: "funds", escrow: signed, on: d("2026-12-30"), today }).error).toBeTruthy();
    expect(plan({ milestone: "funds", escrow: signed, on: d("2026-12-23"), today }).error).toBeTruthy();
    expect(plan({ status: "CONTRACT_SIGNED", on: d("2026-12-25") }).error).toBeTruthy();
    expect(plan({ status: "CONTRACT_SIGNED", today }).error).toBeTruthy();
  });

  it("reactivates only a cancellation caused by that same deadline", () => {
    const late = { milestone: "funds", escrow: signed, on: d("2026-12-28"), today: d("2027-01-05"), status: "CANCELLED" } as const;
    expect(plan({ ...late, cancellationReason: "ESCROW_FUNDS_TIMEOUT" })).toMatchObject({ transaction: { cancellationReason: null } });
    expect(plan({ ...late, cancellationReason: "MANUAL" }).error).toBeTruthy();
    expect(plan({ ...late, cancellationReason: "ESCROW_KYC_TIMEOUT" }).error).toBeTruthy();
  });
});

it("builds the escrow agreement as a DOCX file", async () => {
  const docx = await buildEscrowAgreementDocx({
    reference: "TX-1",
    buyerName: "A",
    buyerEmail: "a@test.com",
    sellerName: "B",
    sellerEmail: "b@test.com",
    fincaNumber: "1",
    codigoUbicacion: "8001",
    address: "Calle 1",
    district: "Panamá",
    province: "Panamá",
    purchasePrice: 1000,
    amount: 100.5,
    generatedAt: new Date(),
  });
  expect(docx.subarray(0, 2).toString()).toBe("PK");
});
