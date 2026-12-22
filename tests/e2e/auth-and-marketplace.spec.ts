import { test, expect } from "@playwright/test";

test.describe("Autenticación y mercado público", () => {
  test("un usuario puede registrarse e iniciar sesión", async ({ page }) => {
    const email = `e2e-${Date.now()}@test.local`;

    await page.goto("/registro");
    await page.getByLabel("Nombre completo").fill("Usuario de Prueba");
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill("Password123!");
    await page.getByRole("button", { name: "Crear cuenta" }).click();

    await expect(page).toHaveURL(/iniciar-sesion/, { timeout: 10_000 });

    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill("Password123!");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(page).toHaveURL(/dashboard/, { timeout: 10_000 });
    await expect(page.getByRole("heading", { name: "Mi panel" })).toBeVisible();
  });

  test("el mercado público muestra propiedades sembradas sin necesidad de sesión", async ({ page }) => {
    await page.goto("/propiedades");
    await expect(page.getByText(/propiedades publicadas/)).toBeVisible();
    await expect(page.locator("a[href^='/propiedades/']").first()).toBeVisible();
  });

  test("la página de detalle exige inicio de sesión antes de comprar", async ({ page }) => {
    await page.goto("/propiedades");
    await page.locator("a[href^='/propiedades/']").first().click();
    await expect(page.getByRole("link", { name: /Inicia sesión para comprar/ })).toBeVisible();
  });
});
