import path from "node:path";

export const E2E_DB_PATH = path.resolve(process.cwd(), "data", "database", "test-e2e.sqlite");
export const E2E_SESSION_SECRET = "e2etestowytajnyciagminimum32znakidlugi";
export const E2E_ADMIN_LOGIN = "e2e-admin";
export const E2E_ADMIN_PASSWORD = "HasloTestowe123";
export const E2E_ARTICLE_TITLE = "Testowy artykuł na potrzeby smoke testów E2E";
export const E2E_CATEGORY_NAME = "Testowa kategoria E2E";
