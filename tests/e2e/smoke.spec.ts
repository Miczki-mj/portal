import { test, expect } from "@playwright/test";
import { E2E_ADMIN_LOGIN, E2E_ADMIN_PASSWORD, E2E_ARTICLE_TITLE, E2E_CATEGORY_NAME } from "./constants";

/**
 * Minimalny szkielet testów przeglądarkowych (Etap X, pkt 6) — smoke test
 * potwierdzający, że framework faktycznie renderuje kluczowe ścieżki:
 * logowanie, stronę główną, widok artykułu i wyszukiwarkę. Nie zastępuje
 * szczegółowych scenariuszy (kanban, edytor, mobile) — te pozostają poza
 * zakresem tego etapu.
 */

test("strona główna renderuje się i prowadzi do artykułu", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/.+/);
  await page.getByRole("link", { name: E2E_ARTICLE_TITLE }).first().click();
  await expect(page.getByRole("heading", { name: E2E_ARTICLE_TITLE })).toBeVisible();
});

test("widok artykułu renderuje treść i kategorię", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: E2E_ARTICLE_TITLE }).first().click();
  await expect(page.getByRole("heading", { name: E2E_ARTICLE_TITLE })).toBeVisible();
  await expect(page.getByText(E2E_CATEGORY_NAME).first()).toBeVisible();
});

test("wyszukiwarka zwraca opublikowany artykuł testowy", async ({ page }) => {
  await page.goto("/szukaj");
  await page.getByPlaceholder("Szukaj artykułów...").fill("Testowy artykuł");
  await page.getByRole("button", { name: "Szukaj" }).click();
  await expect(page.getByRole("heading", { name: E2E_ARTICLE_TITLE })).toBeVisible();
});

test("logowanie do CMS prowadzi do panelu administratora", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Login").fill(E2E_ADMIN_LOGIN);
  await page.getByLabel("Haslo").fill(E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: /Zaloguj/ }).click();
  await expect(page).toHaveURL(/\/admin(\/)?$/);
});

test("logowanie odrzuca nieprawidłowe hasło", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Login").fill(E2E_ADMIN_LOGIN);
  await page.getByLabel("Haslo").fill("zle-haslo-123");
  await page.getByRole("button", { name: /Zaloguj/ }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
});
