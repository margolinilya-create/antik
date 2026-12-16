import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Dedicated port to avoid clashing with any manually-started dev server.
const PORT = 4187;
const BASE = `http://127.0.0.1:${PORT}`;

// Locally use the container's pre-installed Chromium; in CI (where these paths
// do not exist) fall back to Playwright's own installed browser.
// `/opt/pw-browsers/chromium` — stable symlink to whatever revision the
// container ships (its number drifts away from the one @playwright/test pins);
// the revision-specific path is kept for older container images.
const CONTAINER_CHROMES = [
  "/opt/pw-browsers/chromium",
  "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
];
const CHROME = CONTAINER_CHROMES.find((p) => existsSync(p));
const launchOptions = CHROME ? { executablePath: CHROME } : {};

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Общий владелец в локальном Supabase. Проверка выхода завершает все его
  // сеансы и при параллельном запуске прерывает проверку заявок в админке.
  workers: 1,
  reporter: [["list"]],
  expect: {
    // Tolerate tiny rendering diffs (antialiasing) in visual snapshots.
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: "disabled" },
  },
  use: {
    baseURL: BASE,
    trace: "retain-on-failure",
    launchOptions,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], launchOptions },
    },
  ],
  webServer: {
    command: `corepack pnpm exec next start -H 127.0.0.1 -p ${PORT}`,
    // Проверяем порт без запроса к главной до проверки адресов в globalSetup.
    port: PORT,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
