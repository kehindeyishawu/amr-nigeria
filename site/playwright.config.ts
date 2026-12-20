import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  reporter: "list",
  use: {
    baseURL: "http://localhost:8788",
    // Normally unset: Playwright then uses the browser it installed itself. Set it
    // to test with a Chromium that is already on the machine.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  // Tests run on the built site, served by Cloudflare's own local server, so
  // redirects, the 404 page and headers behave as they will in production.
  webServer: {
    command: "npm run preview",
    url: "http://localhost:8788",
    reuseExistingServer: !process.env.CI,
  },
});
