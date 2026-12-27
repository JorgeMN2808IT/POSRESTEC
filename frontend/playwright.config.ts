import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4181",
    channel: process.env.RESTTEC_BROWSER || undefined,
    viewport: { width: 1366, height: 850 },
  },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 4181 --strictPort",
    url: "http://127.0.0.1:4181",
    reuseExistingServer: false,
  },
});
