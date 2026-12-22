import "dotenv/config";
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

  // Admin reviews it from a separate authenticated context.
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await loginAs(adminPage, DEMO_USERS.admin);
  await adminPage.goto(`/dashboard/transacciones/${tx.id}`);
  await expect(adminPage.getByText("Checklist documental")).toBeVisible();
  await adminContext.close();
});

test("el comprador reporta un abono y el administrador lo confirma", async ({ page, browser }) => {
  const tx = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0003" } });

  await loginAs(page, DEMO_USERS.buyer1);
  await page.goto(`/dashboard/transacciones/${tx.id}`);
  await page.getByRole("tab", { name: "Abono" }).click();
  await page.getByRole("button", { name: "Reportar abono" }).click();

  await expect(page.getByText("Reportado por comprador")).toBeVisible({ timeout: 10_000 });

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await loginAs(adminPage, DEMO_USERS.admin);
  await adminPage.goto(`/dashboard/transacciones/${tx.id}`);
  await adminPage.getByRole("tab", { name: "Abono" }).click();
  await adminPage.getByRole("button", { name: "Confirmar", exact: true }).first().click();
  // .first() tolerates re-runs against the same demo transaction, which can
  // accumulate more than one previously confirmed deposit record.
  await expect(adminPage.getByText("Confirmado", { exact: true }).first()).toBeVisible({ timeout: 10_000 });
  await adminContext.close();
});
