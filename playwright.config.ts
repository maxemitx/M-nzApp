import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  projects: [
    { name: "unit", testMatch: "unit/**/*.spec.ts" },
    { name: "mobile", testMatch: "e2e/**/*.spec.ts", use: { ...devices["Pixel 7"], baseURL: "http://localhost:3100" } },
  ],
  // Erst "npm run build", dann testen. Ohne Schlüssel: so prüfen wir auch die Ausweichwege.
  webServer: {
    command: "npx next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    env: { APP_ACCESS_CODE: "test-code", AI_GATEWAY_API_KEY: "", NUMISTA_API_KEY: "", GEMINI_API_KEY: "", NOTION_TOKEN: "", SHEETS_WEBHOOK_URL: "" },
  },
});
