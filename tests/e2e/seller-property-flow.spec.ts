import "dotenv/config";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { loginAs, DEMO_USERS } from "./helpers";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

test("un vendedor crea una propiedad y la publica como anuncio visible", async ({ page, browser }) => {
  await loginAs(page, DEMO_USERS.seller1);

  await page.goto("/dashboard/propiedades/nueva");

  const unique = Date.now();
  await page.getByLabel("Número de finca (folio real)").fill(`E2E-${unique}`);
  await page.getByLabel("Código de ubicación").fill("8001");
  await page.getByLabel("NIT de la propiedad").fill("nit-secreto-e2e");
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

  // The NIT is stored encrypted, stays hidden until asked for, and the RUC is assembled.
  await page.getByRole("link", { name: `[E2E] Propiedad de prueba ${unique}` }).click();
  await expect(page.getByTestId("ruc")).toHaveText(`E2E-${unique}-8001`);
  const url = page.url();
  expect(await (await page.request.get(url)).text()).not.toContain("nit-secreto-e2e");
  const { propertyNit } = await prisma.property.findFirstOrThrow({ where: { fincaNumber: `E2E-${unique}` } });
  expect(propertyNit).not.toContain("nit-secreto-e2e");
  await page.getByRole("button", { name: "Mostrar" }).click();
  await expect(page.getByTestId("nit")).toHaveText("nit-secreto-e2e");
  await page.getByLabel("Dígito verificador (DV)").fill("42");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByTestId("ruc")).toHaveText(`E2E-${unique}-8001 DV 42`);

  const outsider = await browser.newContext();
  const outsiderPage = await outsider.newPage();
  await loginAs(outsiderPage, DEMO_USERS.buyer1);
  expect((await outsiderPage.goto(url))?.status()).toBe(404);
  await outsider.close();

  // Confirm it is now publicly visible. Allow a short retry window in case
  // the dev server needs a moment to pick up the revalidated route.
  await expect(async () => {
    await page.goto("/propiedades", { waitUntil: "load" });
    await expect(page.getByText(`[E2E] Propiedad de prueba ${unique}`)).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
});

test("una propiedad sin NIT se publica y avisa que la consulta tributaria no está disponible", async ({ page }) => {
  await loginAs(page, DEMO_USERS.seller1);
  await page.goto("/dashboard/propiedades/nueva");

  const title = `[E2E] Sin NIT ${Date.now()}`;
  await page.getByLabel("Número de finca (folio real)").fill(`E2E-SN-${Date.now()}`);
  await page.getByLabel("Código de ubicación").fill("8001");
  await page.getByLabel("Provincia").click();
  await page.getByRole("option", { name: "Panamá", exact: true }).click();
  await page.getByLabel("Distrito").fill("Panamá");
  await page.getByLabel("Corregimiento").fill("Bella Vista");
  await page.getByLabel("Dirección").fill("Calle sin NIT");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Título del anuncio").fill(title);
  await page.getByLabel("Precio de venta (USD)").fill("1000");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Privada/ }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("NIT: No indicado")).toBeVisible();
  await page.getByRole("button", { name: "Publicar propiedad" }).click();

  await page.getByRole("link", { name: title }).click();
  await expect(page.getByTestId("tax-unavailable")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mostrar" })).toHaveCount(0);

  // Adding it later makes the lookup available.
  await page.getByLabel("NIT de la propiedad (opcional)").fill("agregado-despues");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByTestId("tax-unavailable")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mostrar" })).toBeVisible();
});

test("la finca solo se repite si cambia el código de ubicación", async ({ page }) => {
  await loginAs(page, DEMO_USERS.seller1);
  await page.goto("/dashboard/transacciones/nueva-privada");

  // 100234 belongs to a seeded property.
  await page.getByLabel("Número de finca (folio real)").fill("100234");
  await page.getByLabel("Código de ubicación").fill("8001");
  await page.getByLabel("Provincia").click();
  await page.getByRole("option", { name: "Panamá", exact: true }).click();
  await page.locator("#district").fill("Panamá");
  await page.locator("#corregimiento").fill("Bella Vista");
  await page.locator("#address").fill("Calle duplicada");
  await page.getByLabel("Precio acordado (USD)").fill("1000");
  await page.getByLabel("Nombre de la contraparte").fill("Contraparte");
  await page.getByLabel("Correo electrónico de la contraparte").fill("duplicada@test.local");
  await page.getByRole("button", { name: "Crear transacción e invitar" }).click();
  await expect(page.getByText("Ya existe una propiedad registrada con este número de finca y código de ubicación.")).toBeVisible();

  // Same number in another zone is a different finca.
  const property = await prisma.property.create({
    data: {
      ownerUserId: (await prisma.user.findUniqueOrThrow({ where: { email: DEMO_USERS.seller1 } })).id,
      fincaNumber: "100234",
      codigoUbicacion: "4999",
      province: "Chiriquí",
      district: "David",
      corregimiento: "David",
      address: "Otra zona",
      propertyType: "CASA",
    },
  });
  await prisma.property.delete({ where: { id: property.id } });
});
