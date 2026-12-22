import { describe, it, expect } from "vitest";
import { registerSchema, loginSchema } from "@/lib/validations/auth";
import { privateTransactionSchema } from "@/lib/validations/transaction";
import { createPropertySchema } from "@/lib/validations/property";

describe("registerSchema", () => {
  it("rejects a password shorter than 8 characters", () => {
    const result = registerSchema.safeParse({ name: "Ana", email: "ana@test.com", password: "short" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({ name: "Ana", email: "not-an-email", password: "password123" });
    expect(result.success).toBe(false);
  });

  it("accepts valid data and defaults role to BUYER", () => {
    const result = registerSchema.safeParse({ name: "Ana", email: "ana@test.com", password: "password123" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.role).toBe("BUYER");
  });
});

describe("loginSchema", () => {
  it("requires a non-empty password", () => {
    const result = loginSchema.safeParse({ email: "a@test.com", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("privateTransactionSchema", () => {
  const valid = {
    fincaNumber: "FD-1",
    registryIdentifier: "RP-1",
    province: "Panamá",
    district: "Panamá",
    corregimiento: "Bella Vista",
    address: "Calle 1",
    purchasePrice: "100000",
    counterpartyRole: "SELLER",
    counterpartyEmail: "seller@test.com",
    counterpartyName: "Vendedor",
  };

  it("accepts a valid minimal payload with coerced numbers and defaults", () => {
    const result = privateTransactionSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.purchasePrice).toBe(100000);
      expect(result.data.depositPercentage).toBe(10);
      expect(result.data.cppDeadlineDays).toBe(90);
    }
  });

  it("rejects a missing finca number", () => {
    const result = privateTransactionSchema.safeParse({ ...valid, fincaNumber: "" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid counterparty email", () => {
    const result = privateTransactionSchema.safeParse({ ...valid, counterpartyEmail: "nope" });
    expect(result.success).toBe(false);
  });
});

describe("createPropertySchema", () => {
  it("rejects a non-positive asking price", () => {
    const result = createPropertySchema.safeParse({
      fincaNumber: "FD-1",
      registryIdentifier: "RP-1",
      province: "Panamá",
      district: "Panamá",
      corregimiento: "Bella Vista",
      address: "Calle 1",
      propertyType: "CASA",
      title: "Casa de prueba",
      askingPrice: 0,
      photos: [],
      visibility: "PUBLICA",
    });
    expect(result.success).toBe(false);
  });
});
