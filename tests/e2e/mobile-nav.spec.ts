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
