import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const message = {
  to: "persona@empresa.com",
  subject: "Asunto",
  body: "Hola <b>Ana</b>",
  action: { label: "Ver", url: "https://x.test/a" },
};

describe("sendEmailSafe with Resend", () => {
  beforeEach(() => {
    vi.resetModules();
    send.mockReset();
    vi.stubEnv("RESEND_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    return () => vi.unstubAllEnvs();
  });

  it("sends the link in text and HTML, escaping user content", async () => {
    vi.stubEnv("EMAIL_FROM", "App <hola@app.com>");
    send.mockResolvedValue({ data: { id: "1" }, error: null });
    const { sendEmailSafe } = await import("@/lib/email");
    expect(await sendEmailSafe(message)).toBe(true);
    const payload = send.mock.calls[0][0];
    expect(payload).toMatchObject({ from: "App <hola@app.com>", to: message.to });
    expect(payload.text).toContain("https://x.test/a");
    expect(payload.html).not.toContain("<b>");
  });

  it("reports failure without throwing, for API errors and exceptions", async () => {
    const { sendEmailSafe } = await import("@/lib/email");
    send.mockResolvedValueOnce({ data: null, error: { name: "validation_error", message: "test mode" } });
    expect(await sendEmailSafe(message)).toBe(false);
    send.mockRejectedValueOnce(new Error("network"));
    expect(await sendEmailSafe(message)).toBe(false);
  });

  it("skips reserved demo/test domains", async () => {
    const { sendEmailSafe } = await import("@/lib/email");
    expect(await sendEmailSafe({ ...message, to: "admin@demo.panama-inmuebles.local" })).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("sendEmailSafe without a provider", () => {
  it("does not claim that the email was sent", async () => {
    vi.resetModules();
    vi.stubEnv("RESEND_API_KEY", "");
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    const { sendEmailSafe } = await import("@/lib/email");
    expect(await sendEmailSafe(message)).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe("appUrl", () => {
  it("uses the production domain on Vercel and APP_URL when set", async () => {
    const { appUrl } = await import("@/lib/app-url");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "app.vercel.app");
    expect(appUrl("/x")).toBe("https://app.vercel.app/x");
    vi.stubEnv("APP_URL", "https://propio.com/");
    expect(appUrl("/x")).toBe("https://propio.com/x");
    vi.unstubAllEnvs();
  });
});
