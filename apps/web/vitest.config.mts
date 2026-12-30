import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { unitTestWorkers } from "../../packages/api/src/infra/machine/machineCapacity.ts";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["e2e/**"],
    environment: "jsdom",
    maxWorkers: unitTestWorkers(),
    setupFiles: ["./src/test/setup.ts"],
  },
});
