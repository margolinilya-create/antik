import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // Как на сервере Next (условие react-server): маркер server-only — пустой модуль.
      // Пакета нет в node_modules, а в jsdom-тестах vi.mock неразрешимый импорт не спасает.
      "server-only": path.resolve(__dirname, "node_modules/next/dist/compiled/server-only/empty.js"),
    },
  },
});
