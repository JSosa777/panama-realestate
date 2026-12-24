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
    fincaNumber: "100001",
    codigoUbicacion: "8001",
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
  const valid = {
    fincaNumber: "100001",
    codigoUbicacion: "8a01",
    propertyNit: "clave",
    province: "Panamá",
    district: "Panamá",
    corregimiento: "Bella Vista",
    address: "Calle 1",
    propertyType: "CASA",
    title: "Casa de prueba",
    askingPrice: 1000,
    photos: [],
    visibility: "PUBLICA",
  };

  it("accepts a valid property and normalizes the location code", () => {
    expect(createPropertySchema.parse(valid).codigoUbicacion).toBe("8A01");
  });

  it("accepts a property without NIT", () => {
    expect(createPropertySchema.safeParse({ ...valid, propertyNit: "" }).success).toBe(true);
  });

  it.each([{ askingPrice: 0 }, { codigoUbicacion: "" }, { codigoUbicacion: "80" }])(
    "rejects %o",
    (change) => {
      expect(createPropertySchema.safeParse({ ...valid, ...change }).success).toBe(false);
    },
  );
});
