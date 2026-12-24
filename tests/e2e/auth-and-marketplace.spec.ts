import { test, expect } from "@playwright/test";

test.describe("Autenticación y mercado público", () => {
  test("un usuario puede registrarse e iniciar sesión", async ({ page }) => {
    const email = `e2e-${Date.now()}@test.local`;

    await page.goto("/registro");
    await page.getByLabel("Nombre completo").fill("Usuario de Prueba");
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill("Password123!");
    await page.getByRole("button", { name: "Crear cuenta" }).click();

    await expect(page).toHaveURL(/iniciar-sesion/, { timeout: 10_000 });

    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill("Password123!");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(page).toHaveURL(/dashboard/, { timeout: 10_000 });
    await expect(page.getByRole("heading", { name: "Mi panel" })).toBeVisible();
  });

  test("el mercado público muestra propiedades sembradas sin necesidad de sesión", async ({ page }) => {
    await page.goto("/propiedades");
    await expect(page.getByText(/propiedades publicadas/)).toBeVisible();
    await expect(page.locator("a[href^='/propiedades/']").first()).toBeVisible();
  });

  test("los anuncios de demostración muestran fotos en la tarjeta y en el detalle", async ({ page }) => {
    await page.goto("/propiedades?propertyType=APARTAMENTO");
    const card = page.locator("a[href^='/propiedades/']", { hasText: "Bella Vista" });
    await expect(card.locator("img")).toBeVisible();
    await card.click();
    await page.waitForURL(/propiedades\/c/);
    const photos = page.getByRole("img", { name: /foto \d/ });
    await expect(photos).toHaveCount(4);
    await expect(async () => {
      const widths = await photos.evaluateAll((els) => els.map((el) => (el as HTMLImageElement).naturalWidth));
      expect(widths.every((w) => w > 0)).toBe(true);
    }).toPass();
  });

  test("la portada enlaza fotos de anuncios y los de demostración llevan su etiqueta", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("hero-collage").getByRole("link")).toHaveCount(3);
    await expect(page.getByText("[DEMO]")).toHaveCount(0);
    await page.getByTestId("hero-collage").getByRole("link").first().click();
    await page.waitForURL(/propiedades\/c/);
    await expect(page.getByText("Demostración", { exact: true })).toBeVisible();
    expect(await page.content()).not.toContain("@demo.panama-inmuebles.local");
  });

  test("en escritorio los filtros siempre están visibles", async ({ page }) => {
    await page.goto("/propiedades");
    await expect(page.getByRole("button", { name: "Aplicar filtros" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Filtros/ })).toBeHidden();
  });

  test("las tarjetas de una fila alinean precio y datos sin cortar los títulos", async ({ page }) => {
    for (const path of ["/", "/propiedades"]) {
      await page.goto(path);
      const cards = page.locator("a[href^='/propiedades/']:has(h3)");
      const boxes = await cards.evaluateAll((els) =>
        els.map((el) => {
          const facts = el.querySelector("[data-testid=property-facts]")!.getBoundingClientRect();
          return { row: Math.round(el.getBoundingClientRect().top), facts: Math.round(facts.top), height: facts.height };
        }),
      );
      expect(boxes.length).toBeGreaterThan(3);
      for (const box of boxes) {
        const peers = boxes.filter((other) => other.row === box.row);
        expect(new Set(peers.map((peer) => peer.facts)).size).toBe(1);
        expect(box.height).toBe(boxes[0].height);
      }
      const clipped = await cards.locator("h3").evaluateAll((els) => els.filter((el) => el.scrollHeight > el.clientHeight + 1).length);
      expect(clipped).toBe(0);
    }
  });

  test("los filtros inválidos en la URL se ignoran", async ({ page }) => {
    const response = await page.goto("/propiedades?propertyType=foo&page=-1&minPrice=abc&sort=x");
    expect(response?.status()).toBe(200);
    await expect(page.locator("a[href^='/propiedades/']").first()).toBeVisible();
  });

  test("una ruta inexistente muestra la página 404 en español", async ({ page }) => {
    const response = await page.goto("/no-existe");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
  });

  test("la página de detalle exige inicio de sesión antes de comprar", async ({ page }) => {
    await page.goto("/propiedades");
    await page.locator("a[href^='/propiedades/']").first().click();
    await expect(page.getByRole("link", { name: /Inicia sesión para comprar/ })).toBeVisible();
  });
});
