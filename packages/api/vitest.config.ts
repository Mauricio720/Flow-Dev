import { defineConfig } from "vitest/config";
import { unitTestWorkers } from "./src/infra/machine/machineCapacity.ts";
export default defineConfig({ test: { include: ["src/**/*.test.ts"], maxWorkers: unitTestWorkers() } });
