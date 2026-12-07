import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // Next.js zamienia ten pakiet na pusty moduł przy budowaniu serwera;
      // w testach (poza Next) robimy to samo, inaczej import zawsze rzuca błąd.
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
});
