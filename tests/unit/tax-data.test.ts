import { beforeAll, describe, expect, it } from "vitest";
import { assembleRuc } from "@/lib/ruc";
import { decryptSecret, encryptSecret } from "@/lib/secrets";

describe("assembleRuc", () => {
  it("joins finca and location code, adding the verification digit only when known", () => {
    expect(assembleRuc({ fincaNumber: "100234", codigoUbicacion: "8001" })).toBe("100234-8001");
    expect(assembleRuc({ fincaNumber: "100234", codigoUbicacion: "8001", rucDv: "07" })).toBe("100234-8001 DV 07");
    expect(assembleRuc({ fincaNumber: "100234", codigoUbicacion: null })).toBeNull();
  });
});

describe("stored secrets", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "test-secret";
  });

  it("round-trips without ever repeating the ciphertext", () => {
    const stored = encryptSecret("clave ñ");
    expect(stored).not.toContain("clave");
    expect(encryptSecret("clave ñ")).not.toBe(stored);
    expect(decryptSecret(stored)).toBe("clave ñ");
  });

  it("returns null for tampered values or another key", () => {
    const stored = encryptSecret("clave");
    expect(decryptSecret(`AAAA${stored.slice(4)}`)).toBeNull();
    process.env.AUTH_SECRET = "other";
    expect(decryptSecret(stored)).toBeNull();
  });
});
