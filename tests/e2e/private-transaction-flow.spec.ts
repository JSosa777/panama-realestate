import "dotenv/config";
import { test, expect } from "@playwright/test";
import { loginAs, DEMO_USERS } from "./helpers";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

test("un usuario inicia una transacción privada sobre una propiedad no listada e invita a la contraparte", async ({ page }) => {
  await loginAs(page, DEMO_USERS.buyer1);

  await page.goto("/dashboard/transacciones/nueva-privada");

  const unique = Date.now();
  await page.getByLabel("Número de finca").fill(`FD-PRIV-${unique}`);
  await page.getByLabel("Folio real").fill(`RP-PRIV-${unique}`);
  await page.locator("#district").fill("Santiago");
  await page.locator("#corregimiento").fill("Santiago");
  await page.locator("#address").fill("Residencial privado E2E, Casa 9");
  await page.getByLabel("Precio acordado (USD)").fill("150000");
  await page.getByLabel("Nombre de la contraparte").fill("Vendedor Privado E2E");
  await page.getByLabel("Correo electrónico de la contraparte").fill(`contraparte-${unique}@test.local`);

  await page.getByRole("button", { name: "Crear transacción e invitar" }).click();

  await expect(page).toHaveURL(/dashboard\/transacciones\/[a-z0-9]+/, { timeout: 10_000 });
  await expect(page.getByText("Checklist documental")).toBeVisible();
});

test("un usuario no relacionado no puede acceder a una transacción ajena", async ({ page }) => {
  // TX-DEMO-0001 belongs to comprador1/vendedor1 only.
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0001" } });

  await loginAs(page, DEMO_USERS.buyer2);
  const response = await page.goto(`/dashboard/transacciones/${tx.id}`, { waitUntil: "load" });
  expect(response?.status()).toBe(404);
});
