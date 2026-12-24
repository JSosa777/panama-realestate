import { test, expect } from "@playwright/test";
import { loginAs, DEMO_USERS } from "./helpers";

test("un vendedor crea una propiedad y la publica como anuncio visible", async ({ page }) => {
  await loginAs(page, DEMO_USERS.seller1);

  await page.goto("/dashboard/propiedades/nueva");

  const unique = Date.now();
  await page.getByLabel("Número de finca (folio real)").fill(`E2E-${unique}`);
  await page.getByLabel("Provincia").click();
  await page.getByRole("option", { name: "Panamá", exact: true }).click();
  await page.getByLabel("Distrito").fill("Panamá");
  await page.getByLabel("Corregimiento").fill("Bella Vista");
  await page.getByLabel("Dirección").fill("Calle de prueba E2E, Casa 1");
  await page.getByRole("button", { name: "Siguiente" }).click();

  await page.getByRole("button", { name: "Siguiente" }).click();

  await page.getByLabel("Título del anuncio").fill(`[E2E] Propiedad de prueba ${unique}`);
  await page.getByLabel("Precio de venta (USD)").fill("99000");
  await page.getByRole("button", { name: "Siguiente" }).click();

  await page.getByRole("button", { name: "Siguiente" }).click();

  await expect(page.getByText(`Número de finca (folio real): E2E-${unique}`)).toBeVisible();
  await expect(page.getByText("Pendiente de verificación registral")).toBeVisible();
  await page.getByRole("button", { name: "Publicar propiedad" }).click();

  await expect(page).toHaveURL(/dashboard\/propiedades/, { timeout: 10_000 });
  await expect(page.getByText(`[E2E] Propiedad de prueba ${unique}`)).toBeVisible();

  // Confirm it is now publicly visible. Allow a short retry window in case
  // the dev server needs a moment to pick up the revalidated route.
  await expect(async () => {
    await page.goto("/propiedades", { waitUntil: "load" });
    await expect(page.getByText(`[E2E] Propiedad de prueba ${unique}`)).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
});

test("no se puede registrar dos veces el mismo número de finca", async ({ page }) => {
  await loginAs(page, DEMO_USERS.seller1);
  await page.goto("/dashboard/transacciones/nueva-privada");

  // 100234 belongs to a seeded property.
  await page.getByLabel("Número de finca (folio real)").fill("100234");
  await page.getByLabel("Provincia").click();
  await page.getByRole("option", { name: "Panamá", exact: true }).click();
  await page.locator("#district").fill("Panamá");
  await page.locator("#corregimiento").fill("Bella Vista");
  await page.locator("#address").fill("Calle duplicada");
  await page.getByLabel("Precio acordado (USD)").fill("1000");
  await page.getByLabel("Nombre de la contraparte").fill("Contraparte");
  await page.getByLabel("Correo electrónico de la contraparte").fill("duplicada@test.local");
  await page.getByRole("button", { name: "Crear transacción e invitar" }).click();
  await expect(page.getByText("Ya existe una propiedad registrada con este número de finca.")).toBeVisible();
});
