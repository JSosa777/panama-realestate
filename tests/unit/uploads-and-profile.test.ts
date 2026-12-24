import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { changePasswordSchema } from "@/lib/validations/auth";
import { propertyFilterSchema } from "@/lib/validations/property";

const blob = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn(), del: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

describe("validateUpload / buildStorageKey", () => {
  it("enforces type and size", async () => {
    const { validateUpload } = await import("@/lib/uploads");
    expect(validateUpload({ type: "application/pdf", size: MAX_UPLOAD_BYTES })).toBeNull();
    expect(validateUpload({ type: "application/pdf", size: MAX_UPLOAD_BYTES + 1 })).toContain("4MB");
    expect(validateUpload({ type: "text/html", size: 10 })).toContain("no permitido");
  });

  it("sanitizes file names", async () => {
    const { buildStorageKey } = await import("@/lib/storage");
    expect(buildStorageKey("tx/1", "../mi cédula?.PDF")).toMatch(/^tx\/1\/\d+-[a-f0-9]{16}-mi_c_dula_\.pdf$/);
  });
});

describe("Vercel Blob storage", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
    return () => vi.unstubAllEnvs();
  });

  it("stores privately under the exact key and reads the same bytes back", async () => {
    const { storage } = await import("@/lib/storage");
    const data = Buffer.from("contenido");
    await storage.putObject("a/b.pdf", data);
    expect(blob.put).toHaveBeenCalledWith("a/b.pdf", data, { access: "private", addRandomSuffix: false });

    blob.get.mockResolvedValueOnce({ statusCode: 200, stream: new Response("contenido").body });
    expect((await storage.getObject("a/b.pdf")).equals(data)).toBe(true);
  });

  it("throws when the object is missing", async () => {
    const { storage } = await import("@/lib/storage");
    blob.get.mockResolvedValueOnce(null);
    await expect(storage.getObject("nope")).rejects.toThrow();
  });
});

describe("changePasswordSchema", () => {
  it("requires a long enough, matching password", () => {
    const base = { currentPassword: "x", newPassword: "Password1", confirmPassword: "Password1" };
    expect(changePasswordSchema.safeParse(base).success).toBe(true);
    expect(changePasswordSchema.safeParse({ ...base, confirmPassword: "otra" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...base, newPassword: "abc", confirmPassword: "abc" }).success).toBe(false);
  });
});

describe("propertyFilterSchema", () => {
  it("ignores invalid URL values instead of throwing", () => {
    expect(propertyFilterSchema.parse({ propertyType: "foo", page: "-1", minPrice: "abc", sort: "x" })).toEqual({
      sort: "newest",
      page: 1,
    });
    expect(propertyFilterSchema.parse({ propertyType: "CASA", page: "2" })).toMatchObject({ propertyType: "CASA", page: 2 });
  });
});
