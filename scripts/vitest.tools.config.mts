import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Runs one-off developer tools written in TypeScript (`npx vitest run -c scripts/vitest.tools.config.mts <name>`). */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)), "server-only": fileURLToPath(new URL("../tests/unit/server-only-stub.ts", import.meta.url)) } },
  test: { include: ["scripts/**/*.tool.ts"], environment: "node", testTimeout: 600000, pool: "forks", maxWorkers: 1 },
});
