import type { Page } from "@playwright/test";

export const DEMO_PASSWORD = "Demo1234!";

export async function loginAs(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto("/iniciar-sesion");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL(/dashboard/, { timeout: 10_000 });
}

/** Registers an account with DEMO_PASSWORD, starting from /registro unless already on it. */
export async function registerUser(page: Page, email: string, name: string) {
  if (!page.url().includes("/registro")) await page.goto("/registro");
  await page.getByLabel("Nombre completo").fill(name);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.waitForURL(/iniciar-sesion/);
}

export const DEMO_USERS = {
  admin: "admin@demo.panama-inmuebles.local",
  buyer1: "comprador1@demo.panama-inmuebles.local",
  buyer2: "comprador2@demo.panama-inmuebles.local",
  seller1: "vendedor1@demo.panama-inmuebles.local",
  seller2: "vendedor2@demo.panama-inmuebles.local",
};
