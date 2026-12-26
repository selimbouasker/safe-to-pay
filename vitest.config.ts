import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // The drafts import files from coi-check, so they cannot run here.
  test: { include: ["src/**/*.test.ts"] },
});
