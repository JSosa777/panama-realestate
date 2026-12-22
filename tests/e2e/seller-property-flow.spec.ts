import { test, expect } from "@playwright/test";
import { loginAs, DEMO_USERS } from "./helpers";

test("un vendedor crea una propiedad y la publica como anuncio visible", async ({ page }) => {
  await loginAs(page, DEMO_USERS.seller1);

  await page.goto("/dashboard/propiedades/nueva");

  const unique = Date.now();
  await page.getByLabel("Número de finca").fill(`FD-E2E-${unique}`);
  await page.getByLabel("Folio real / identificador registral").fill(`RP-E2E-${unique}`);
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
