import { defineConfig } from "vitest/config";

// Separate from vite.config.ts because the React Router plugin expects a whole
// app; these tests only cover small pure functions.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ["tests/**/*.test.ts"] }, // e2e/ belongs to Playwright
});
