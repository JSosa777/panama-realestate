import "dotenv/config";
import { test, expect } from "@playwright/test";
import { loginAs, registerUser, DEMO_USERS } from "./helpers";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

test("un usuario inicia una transacción privada sobre una propiedad no listada e invita a la contraparte", async ({ page, browser }) => {
  await loginAs(page, DEMO_USERS.buyer1);

  await page.goto("/dashboard/transacciones/nueva-privada");

  const unique = Date.now();
  const invitedEmail = `contraparte-${unique}@test.local`;
  await page.getByLabel("Número de finca (folio real)").fill(`E2E-PRIV-${unique}`);
  await page.getByLabel("Código de ubicación").fill("9001");
  await page.getByLabel("Provincia").click();
  await page.getByRole("option", { name: "Veraguas" }).click();
  await page.locator("#district").fill("Santiago");
  await page.locator("#corregimiento").fill("Santiago");
  await page.locator("#address").fill("Residencial privado E2E, Casa 9");
  await page.getByLabel("Precio acordado (USD)").fill("150000");
  await page.getByLabel("Nombre de la contraparte").fill("Vendedor Privado E2E");
  await page.getByLabel("Correo electrónico de la contraparte").fill(invitedEmail);

  await page.getByRole("button", { name: "Crear transacción e invitar" }).click();

  await expect(page).toHaveURL(/dashboard\/transacciones\/[a-z0-9]+$/, { timeout: 10_000 });
  await expect(page.getByText("Checklist documental")).toBeVisible();
  const transactionUrl = page.url();

  // The inviter cannot skip the counterparty's acceptance.
  await expect(page.getByRole("button", { name: "Contraparte aceptó la invitación" })).toHaveCount(0);

  await page.getByRole("button", { name: "Generar enlace de invitación" }).click();
  const link = await page.getByLabel("Enlace de invitación").inputValue();
  expect(link).toMatch(/\/invitaciones\/[a-f0-9]{64}$/);

  // The counterparty opens it with no account: sign-up must lead back to the invitation.
  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto(link);
  await expect(guest).toHaveURL(/iniciar-sesion/);
  await guest.getByRole("link", { name: "Regístrate" }).last().click();
  await guest.waitForURL(/registro/);
  await registerUser(guest, invitedEmail, "Vendedor Privado E2E");
  await guest.getByLabel("Correo electrónico").fill(invitedEmail);
  await guest.getByLabel("Contraseña").fill("Demo1234!");
  await guest.getByRole("button", { name: "Iniciar sesión" }).click();
  await guest.waitForURL(/invitaciones/);
  await guest.getByRole("button", { name: "Aceptar invitación" }).click();
  await expect(guest).toHaveURL(transactionUrl);
  await guestContext.close();

  await page.reload();
  await expect(page.getByText("Falta que la contraparte acepte la invitación")).toHaveCount(0);
  await expect(page.getByText("Vendedor Privado E2E").first()).toBeVisible();
});

test("un usuario no relacionado no puede acceder a una transacción ajena", async ({ page }) => {
  // TX-DEMO-0001 belongs to comprador1/vendedor1 only.
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0001" } });

  await loginAs(page, DEMO_USERS.buyer2);
  const response = await page.goto(`/dashboard/transacciones/${tx.id}`, { waitUntil: "load" });
  expect(response?.status()).toBe(404);
});
