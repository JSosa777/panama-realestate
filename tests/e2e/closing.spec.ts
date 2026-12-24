import "dotenv/config";
import { test, expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { projectedClosingDate } from "../../src/lib/closing";
import { panamaDay, parseDateOnly } from "../../src/lib/dates";
import { addPanamaBusinessDays } from "../../src/lib/holidays";
import { formatDate } from "../../src/lib/utils";
import { loginAs, DEMO_USERS } from "./helpers";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function createSignedTransaction() {
  const base = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0003" } });
  return prisma.transaction.create({
    data: {
      reference: `TX-E2E-${Date.now()}`,
      propertyId: base.propertyId,
      buyerId: base.buyerId,
      sellerId: base.sellerId,
      purchasePrice: 100000,
      depositAmount: 10000,
      expectedClosingDate: projectedClosingDate(new Date(), 90),
      requiresCorporate: true,
      status: "CONTRACT_SIGNED",
    },
  });
}

async function openClosing(page: Page, email: string, id: string) {
  await page.context().clearCookies();
  await loginAs(page, email);
  await page.goto(`/dashboard/transacciones/${id}?tab=cierre`);
}

test("el cierre se calcula desde la CPP y se coordina la firma en notaría", async ({ page }) => {
  test.setTimeout(60_000);
  const tx = await createSignedTransaction();
  const today = panamaDay();

  // Before the CPP: a projection, no appointment form, and only admins may record it.
  await openClosing(page, DEMO_USERS.buyer1, tx.id);
  await expect(page.getByTestId("closing-date")).toHaveText(formatDate(tx.expectedClosingDate));
  await expect(page.getByLabel("Fecha de entrega de la CPP")).toHaveCount(0);

  await openClosing(page, DEMO_USERS.admin, tx.id);
  await expect(page.getByRole("button", { name: "Programar cita" })).toHaveCount(0);
  await page.getByLabel("Fecha de entrega de la CPP").fill(today);
  await page.getByRole("button", { name: "Registrar entrega" }).click();
  await expect(page.getByTestId("closing-date")).toHaveText(formatDate(addPanamaBusinessDays(parseDateOnly(today), 10)));

  const day = panamaDay(addPanamaBusinessDays(parseDateOnly(today), 5));
  await page.getByLabel("Fecha y hora (Panamá)").fill(`${day}T10:30`);
  await page.getByLabel("Notaría", { exact: true }).fill("Notaría E2E");
  await page.getByLabel("Dirección de la notaría").fill("Vía España");
  await page.getByRole("button", { name: "Programar cita" }).click();
  await expect(page.getByText("Notaría E2E · Vía España")).toBeVisible();

  await page.getByLabel("Responsable").click();
  await page.getByRole("option", { name: "Ana Administradora" }).click();
  await page.getByRole("button", { name: "Asignar" }).click();
  await expect(page.getByText("Representante asignado")).toBeVisible();

  // The corporate seller confirms and marks the acta as ready; it is not theirs to verify.
  await openClosing(page, DEMO_USERS.seller2, tx.id);
  await page.getByRole("button", { name: "Confirmar asistencia" }).click();
  await expect(page.getByText("Vendedor: confirmado")).toBeVisible();
  await expect(page.getByText("Comprador: por confirmar")).toBeVisible();
  await page.getByRole("button", { name: "Marcar listo: Acta / resolución corporativa" }).click();
  await expect(page.getByText("Listo para llevar")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Verificar/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Cédula del comprador/ })).toHaveCount(0);

  const ics = await page.request.get(`/api/transactions/${tx.id}/cita`);
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(await ics.text()).toContain(`DTSTART:${day.replaceAll("-", "")}T153000Z`);

  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: new RegExp(tx.reference) }).first()).toContainText("Notaría E2E");

  // Rescheduling voids confirmations.
  await openClosing(page, DEMO_USERS.admin, tx.id);
  await page.getByLabel("Fecha y hora (Panamá)").fill(`${day}T11:00`);
  await page.getByRole("button", { name: "Reprogramar", exact: true }).click();
  await expect(page.getByText("Vendedor: por confirmar")).toBeVisible();
  await page.getByRole("button", { name: "Verificar: Acta / resolución corporativa" }).click();
  await expect(page.getByText("Verificado en notaría")).toBeVisible();

  // Outsiders get neither the page nor the calendar file.
  await openClosing(page, DEMO_USERS.buyer2, tx.id);
  expect((await page.request.get(`/api/transactions/${tx.id}/cita`)).status()).toBe(404);
});
