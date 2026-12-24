import "dotenv/config";
import path from "node:path";
import { test, expect, type Browser, type Page } from "@playwright/test";
import { PrismaClient, type Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { panamaDay, parseDateOnly } from "../../src/lib/dates";
import { addPanamaBusinessDays } from "../../src/lib/holidays";
import { formatDate } from "../../src/lib/utils";
import { loginAs, DEMO_USERS } from "./helpers";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const fixture = path.join(__dirname, "fixtures", "sample.pdf");
const daysFromToday = (n: number) => new Date(parseDateOnly(panamaDay()).getTime() + n * 86_400_000);

async function createTransaction(data: Partial<Prisma.TransactionUncheckedCreateInput>) {
  const base = await prisma.transaction.findUniqueOrThrow({ where: { reference: "TX-DEMO-0003" } });
  return prisma.transaction.create({
    data: {
      reference: `TX-E2E-${Date.now()}`,
      propertyId: base.propertyId,
      buyerId: base.buyerId,
      sellerId: base.sellerId,
      purchasePrice: 100000,
      depositAmount: 10000,
      expectedClosingDate: new Date(),
      ...data,
    },
  });
}

async function openAs(browser: Browser, email: string, id: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await loginAs(page, email);
  await page.goto(`/dashboard/transacciones/${id}?tab=escrow`);
  return page;
}

async function record(page: Page, day: string, file?: string) {
  await page.getByLabel("Fecha en que ocurrió").fill(day);
  if (file) await page.locator("#escrowFile").setInputFiles(file);
  await page.getByRole("button", { name: "Registrar", exact: true }).click();
}

test("el escrow simulado avanza con hitos registrados por el administrador", async ({ browser }) => {
  test.setTimeout(90_000);
  const today = panamaDay();
  const tx = await createTransaction({
    status: "CONTRACT_APPROVED",
    contracts: {
      create: { version: 1, storageKey: "e2e/promesa.docx", status: "APROBADO", depositPercentage: 10, depositAmount: 10000, createdBy: "e2e" },
    },
  });
  const contract = await prisma.contractVersion.findFirstOrThrow({ where: { transactionId: tx.id } });

  const admin = await openAs(browser, DEMO_USERS.admin, tx.id);
  await expect(admin.getByText("la firma electrónica real y la integración bancaria")).toBeVisible();
  await admin.getByRole("button", { name: "Generar contrato de escrow" }).click();
  const draft = await admin.getByRole("link", { name: "Contrato de escrow (borrador)" }).getAttribute("href");
  expect((await admin.request.get(draft!)).status()).toBe(200);
  await expect(admin.getByRole("button", { name: "Registrar", exact: true })).toHaveCount(0);

  // The promise has to be signed first; from then on it is held back from the parties.
  await admin.getByRole("tab", { name: "Promesa de compraventa" }).click();
  await admin.getByLabel("Promesa firmada").setInputFiles(fixture);
  await admin.getByRole("button", { name: "Cargar firmada" }).click();
  await expect(admin.getByRole("link", { name: "Descargar copia firmada" })).toBeVisible();
  await expect(admin.getByRole("button", { name: "Solicitar abono" })).toHaveCount(0);

  await admin.getByRole("tab", { name: "Escrow" }).click();
  await record(admin, today, fixture);
  const fundsDue = formatDate(addPanamaBusinessDays(new Date(), 2));
  await expect(admin.getByText("Quedan 2 días hábiles", { exact: true })).toBeVisible();
  await expect(admin.getByText(`(vence el ${fundsDue})`)).toBeVisible();

  const buyer = await openAs(browser, DEMO_USERS.buyer1, tx.id);
  const signedCopy = `/api/contracts/${contract.id}?signed=1`;
  expect((await buyer.request.get(signedCopy)).status()).toBe(403);
  await expect(buyer.getByRole("button", { name: "Registrar", exact: true })).toHaveCount(0);
  await buyer.getByRole("tab", { name: "Abono" }).click();
  await expect(buyer.getByRole("button", { name: "Reportar abono" })).toHaveCount(0);

  await record(admin, today);
  await expect(admin.getByText("Quedan 5 días hábiles", { exact: true })).toBeVisible();
  expect((await buyer.request.get(signedCopy)).status()).toBe(200);

  await record(admin, today, fixture);
  await expect(admin.getByText("Abono confirmado")).toBeVisible();
  await expect(admin.getByRole("button", { name: "Iniciar documentos de cierre" })).toBeVisible();

  // KYC evidence is for administrators only; outsiders get nothing at all.
  const kyc = draft!.replace("file=agreement", "file=kyc");
  expect((await admin.request.get(kyc)).status()).toBe(200);
  expect((await buyer.request.get(kyc)).status()).toBe(404);
  const outsider = await openAs(browser, DEMO_USERS.buyer2, tx.id);
  expect((await outsider.request.get(draft!)).status()).toBe(404);
});

test("un plazo vencido cancela la transacción y un hito cumplido a tiempo la reactiva", async ({ browser }) => {
  const tx = await createTransaction({
    status: "DEPOSIT_PENDING",
    escrow: { create: { amount: 10000, agreementKey: "e2e/x.docx", signedAt: daysFromToday(-3), fundsDueAt: daysFromToday(-1) } },
  });
  const dueToday = await createTransaction({
    reference: `TX-E2E-HOY-${Date.now()}`,
    status: "DEPOSIT_PENDING",
    escrow: { create: { amount: 10000, agreementKey: "e2e/x.docx", signedAt: daysFromToday(-3), fundsDueAt: daysFromToday(0) } },
  });

  const admin = await openAs(browser, DEMO_USERS.admin, tx.id);
  await expect(admin.getByText("Cancelada automáticamente: fondos no recibidos a tiempo").first()).toBeVisible();
  await expect(prisma.notification.count({ where: { transactionId: tx.id } })).resolves.toBe(2);

  await record(admin, panamaDay());
  await expect(admin.getByText("Los fondos se recibieron fuera del plazo.").first()).toBeVisible();
  await record(admin, panamaDay(daysFromToday(-1)));
  await expect(admin.getByText("KYC pendiente:")).toBeVisible();

  // The deadline day itself still counts.
  await admin.goto(`/dashboard/transacciones/${dueToday.id}`);
  await expect(admin.getByText("Vence hoy")).toBeVisible();

  // Nobody has to open the transaction: lists apply the deadline too.
  await prisma.escrowRecord.update({ where: { transactionId: tx.id }, data: { kycDueAt: daysFromToday(-1) } });
  await admin.goto("/admin/transacciones");
  await expect(admin.getByRole("row", { name: new RegExp(tx.reference) })).toContainText("KYC no completado a tiempo");
});
