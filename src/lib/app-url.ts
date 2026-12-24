/**
 * Absolute base URL for links in emails. Comes from configuration, never from request
 * headers: a forged Host would otherwise put an attacker's domain in invitation links.
 */
export function appUrl(path = "") {
  const host =
    process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  const base = process.env.APP_URL || (host ? `https://${host}` : "http://localhost:3000");
  return `${base.replace(/\/$/, "")}${path}`;
}
