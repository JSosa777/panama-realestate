import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { loginAs, DEMO_USERS } from "./helpers";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

test("el comprador carga un documento y el administrador lo revisa", async ({ page, browser }) => {
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0001" } });

  await loginAs(page, DEMO_USERS.buyer1);
  await page.goto(`/dashboard/transacciones/${tx.id}`);
  await expect(page.getByText("Checklist documental")).toBeVisible();

  const fixture = path.join(__dirname, "fixtures", "sample.pdf");

  const uploadButtons = page.locator("button:has(svg.lucide-upload)");
  await uploadButtons.first().click();
  await page.locator("input[type=file]").setInputFiles(fixture);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();

  await expect(page.getByText(/Cargado/).first()).toBeVisible({ timeout: 10_000 });

  // The stored file must come back byte for byte, and only to authorized users.
  const href = await page.getByRole("link", { name: /^Descargar/ }).first().getAttribute("href");
  const download = await page.request.get(href!);
  expect(download.status()).toBe(200);
  expect((await download.body()).equals(readFileSync(fixture))).toBe(true);
  const anonymous = await browser.newContext();
  expect((await anonymous.request.get(href!)).status()).toBe(401);
  await anonymous.close();

  // Admin reviews it from a separate authenticated context.
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await loginAs(adminPage, DEMO_USERS.admin);
  await adminPage.goto(`/dashboard/transacciones/${tx.id}`);
  await expect(adminPage.getByText("Checklist documental")).toBeVisible();
  await adminContext.close();
});

test("un archivo de más de 4MB se rechaza y uno de más de 1MB se acepta", async ({ page }) => {
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0001" } });
  await loginAs(page, DEMO_USERS.buyer1);
  await page.goto(`/dashboard/transacciones/${tx.id}`);
  await page.getByRole("button", { name: "Cargar Cédula del vendedor" }).click();

  const input = page.locator("input[type=file]");
  const file = (mb: number) => ({ name: `archivo-${mb}mb.pdf`, mimeType: "application/pdf", buffer: Buffer.alloc(mb * 1024 * 1024) });
  await input.setInputFiles(file(5));
  expect(await input.evaluate((el: HTMLInputElement) => el.validationMessage)).toContain("4MB");

  await input.setInputFiles(file(3));
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await expect(page.getByText(/archivo-3mb\.pdf/)).toBeVisible();
});

test("la página de transacción no expone hashes de contraseña", async ({ page }) => {
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0001" } });
  await loginAs(page, DEMO_USERS.buyer1);
  const html = await (await page.request.get(`/dashboard/transacciones/${tx.id}`)).text();
  expect(html).toContain("TX-DEMO-0001");
  expect(html).not.toContain("passwordHash");
});

test("el comprador reporta un abono y el administrador lo confirma", async ({ page, browser }) => {
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0003" } });

  await loginAs(page, DEMO_USERS.buyer1);
  await page.goto(`/dashboard/transacciones/${tx.id}`);
  await page.getByRole("tab", { name: "Abono" }).click();
  await page.getByLabel("Evidencia de pago (opcional)").setInputFiles(path.join(__dirname, "fixtures", "sample.pdf"));
  await page.getByRole("button", { name: "Reportar abono" }).click();

  await expect(page.getByText("Reportado por comprador")).toBeVisible({ timeout: 10_000 });

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await loginAs(adminPage, DEMO_USERS.admin);
  await adminPage.goto(`/dashboard/transacciones/${tx.id}`);
  await adminPage.getByRole("tab", { name: "Abono" }).click();
  const evidence = await adminPage.getByRole("link", { name: "Descargar comprobante" }).first().getAttribute("href");
  expect((await adminPage.request.get(evidence!)).status()).toBe(200);
  await adminPage.getByRole("button", { name: "Confirmar", exact: true }).first().click();
  // .first() tolerates re-runs against the same demo transaction, which can
  // accumulate more than one previously confirmed deposit record.
  await expect(adminPage.getByText("Confirmado", { exact: true }).first()).toBeVisible({ timeout: 10_000 });
  await adminContext.close();
});
