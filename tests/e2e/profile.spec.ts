import { test, expect } from "@playwright/test";
import { loginAs, registerUser, DEMO_USERS } from "./helpers";

test("un usuario edita su nombre y cambia su contraseña", async ({ page }) => {
  const email = `perfil-${Date.now()}@test.local`;
  await registerUser(page, email, "Nombre Original");
  await loginAs(page, email);
  await page.goto("/dashboard/perfil");

  await page.getByLabel("Nombre completo").fill("Nombre Editado");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("banner").getByText("Nombre Editado")).toBeVisible();

  await page.getByLabel("Contraseña actual").fill("incorrecta");
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("NuevaClave123!");
  await page.getByLabel("Confirmar nueva contraseña").fill("NuevaClave123!");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("La contraseña actual no es correcta")).toBeVisible();

  await page.getByLabel("Contraseña actual").fill("Demo1234!");
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("NuevaClave123!");
  await page.getByLabel("Confirmar nueva contraseña").fill("NuevaClave123!");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("Contraseña actualizada")).toBeVisible();

  await page.context().clearCookies();
  await loginAs(page, email, "NuevaClave123!");
});

test("las cuentas de demostración no pueden cambiar su contraseña", async ({ page }) => {
  await loginAs(page, DEMO_USERS.buyer2);
  await page.goto("/dashboard/perfil");
  await page.getByLabel("Contraseña actual").fill("Demo1234!");
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("OtraClave123!");
  await page.getByLabel("Confirmar nueva contraseña").fill("OtraClave123!");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText(/cuentas de demostración no se puede cambiar/)).toBeVisible();
});

test("desactivar una cuenta corta su sesión activa", async ({ page, browser }) => {
  const email = `inactivo-${Date.now()}@test.local`;
  await registerUser(page, email, "Usuario Inactivo");
  await loginAs(page, email);

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await loginAs(adminPage, DEMO_USERS.admin);
  await adminPage.goto("/admin/usuarios");
  const row = adminPage.getByRole("row", { name: new RegExp(email) });
  await row.getByRole("button", { name: "Desactivar" }).click();
  await expect(row.getByText("Inactivo", { exact: true })).toBeVisible();
  await adminContext.close();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/iniciar-sesion/);
});
