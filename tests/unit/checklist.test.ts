import { describe, it, expect } from "vitest";
import { requiredDocumentTypes } from "@/lib/checklist";

describe("requiredDocumentTypes", () => {
  const baseFlags = {
    requiresPH: false,
    requiresCorporate: false,
    requiresMortgageCancellation: false,
    requiresBankApproval: false,
  };

  it("always includes the base documents", () => {
    const types = requiredDocumentTypes(baseFlags);
    expect(types).toContain("CEDULA_COMPRADOR");
    expect(types).toContain("CEDULA_VENDEDOR");
    expect(types).toContain("PROMESA_COMPRAVENTA");
    expect(types).toContain("CERTIFICADO_CPP");
  });

  it("adds PH certificate only when requiresPH is true", () => {
    expect(requiredDocumentTypes(baseFlags)).not.toContain("CERTIFICADO_PH");
    expect(requiredDocumentTypes({ ...baseFlags, requiresPH: true })).toContain("CERTIFICADO_PH");
  });

  it("adds all three corporate documents when requiresCorporate is true", () => {
    const types = requiredDocumentTypes({ ...baseFlags, requiresCorporate: true });
    expect(types).toContain("REGISTRO_CORPORATIVO");
    expect(types).toContain("RESOLUCION_CORPORATIVA");
    expect(types).toContain("REPRESENTACION_LEGAL");
  });

  it("adds mortgage cancellation document only when requiresMortgageCancellation is true", () => {
    expect(requiredDocumentTypes(baseFlags)).not.toContain("CANCELACION_HIPOTECA");
    expect(requiredDocumentTypes({ ...baseFlags, requiresMortgageCancellation: true })).toContain("CANCELACION_HIPOTECA");
  });

  it("adds bank approval document only when requiresBankApproval is true", () => {
    expect(requiredDocumentTypes(baseFlags)).not.toContain("APROBACION_BANCARIA");
    expect(requiredDocumentTypes({ ...baseFlags, requiresBankApproval: true })).toContain("APROBACION_BANCARIA");
  });

  it("combines multiple conditional documents at once", () => {
    const types = requiredDocumentTypes({
      requiresPH: true,
      requiresCorporate: true,
      requiresMortgageCancellation: true,
      requiresBankApproval: true,
    });
    expect(types).toEqual(
      expect.arrayContaining([
        "CERTIFICADO_PH",
        "REGISTRO_CORPORATIVO",
        "RESOLUCION_CORPORATIVA",
        "REPRESENTACION_LEGAL",
        "CANCELACION_HIPOTECA",
        "APROBACION_BANCARIA",
      ]),
    );
  });
});
