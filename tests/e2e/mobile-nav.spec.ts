import { test, expect } from "@playwright/test";
import { loginAs, DEMO_USERS } from "./helpers";

test.use({ viewport: { width: 375, height: 800 } });

test("el menú móvil permite navegar cuando no hay sesión", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#mobile-menu")).toHaveCount(0);

  await page.getByRole("button", { name: "Abrir menú" }).click();
  const menu = page.locator("#mobile-menu");
  await expect(menu.getByRole("link", { name: "Propiedades" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();

  await menu.getByRole("link", { name: "Propiedades" }).click();
  await expect(page).toHaveURL(/\/propiedades/);
});

test("el menú móvil muestra enlaces de sesión y permite cerrar sesión", async ({ page }) => {
  await loginAs(page, DEMO_USERS.buyer1);
  await page.goto("/");

  await page.getByRole("button", { name: "Abrir menú" }).click();
  const menu = page.locator("#mobile-menu");
  await expect(menu.getByRole("link", { name: "Mi panel" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Perfil" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();

  await menu.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL("/", { timeout: 10_000 });

  // The menu stays open across the sign-out redirect (same client component
  // instance); it should now reflect the signed-out state.
  await expect(page.locator("#mobile-menu").getByRole("link", { name: "Iniciar sesión" })).toBeVisible();
});

test("el panel tiene un menú móvil que navega y se cierra", async ({ page }) => {
  await loginAs(page, DEMO_USERS.buyer1);
  await page.goto("/dashboard");

  await expect(page.locator("#mobile-menu")).toHaveCount(0);
  await page.getByRole("button", { name: "Abrir menú" }).click();
  const menu = page.locator("#mobile-menu");
  for (const name of ["Resumen", "Mis propiedades", "Mis transacciones", "Notificaciones", "Perfil", "Nueva transacción privada"]) {
    await expect(menu.getByRole("link", { name })).toBeVisible();
  }
  await expect(menu.getByRole("link", { name: "Administración" })).toHaveCount(0);

  await menu.getByRole("link", { name: "Mis transacciones" }).click();
  await expect(page).toHaveURL(/\/dashboard\/transacciones$/);
  await expect(page.locator("#mobile-menu")).toHaveCount(0);

  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#mobile-menu")).toHaveCount(0);
});

test("el panel de administración tiene un menú móvil", async ({ page }) => {
  await loginAs(page, DEMO_USERS.admin);
  await page.goto("/admin");

  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.locator("#mobile-menu").getByRole("link", { name: "Usuarios" }).click();
  await expect(page).toHaveURL(/\/admin\/usuarios$/);
  await expect(page.getByRole("heading", { name: "Usuarios" })).toBeVisible();
});

test("los filtros están plegados en móvil y se abren a pedido", async ({ page }) => {
  await page.goto("/propiedades");
  const toggle = page.getByRole("button", { name: /^Filtros/ });
  const apply = page.getByRole("button", { name: "Aplicar filtros" });

  await expect(apply).toBeHidden();
  await expect(page.locator("main a[href^='/propiedades/']").first()).toBeInViewport();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.getByPlaceholder("Mín").first().fill("200000");
  await apply.click();

  await expect(page).toHaveURL(/minPrice=200000/);
  await expect(apply).toBeHidden();
  await expect(toggle).toHaveText("Filtros (1)");
});
