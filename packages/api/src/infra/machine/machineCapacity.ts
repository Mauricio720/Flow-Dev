import { totalmem } from "node:os";

const BYTES_PER_GB = 1024 ** 3;
const GB_PER_HEAVY_COMMAND = 16;
const GB_PER_UNIT_TEST_WORKER = 16;
const GB_PER_E2E_WORKER = 32;
const HEAVY_COMMANDS_VARIABLE = "FLOW_DEV_HEAVY_COMMANDS";

function slotsFor(totalBytes: number, gbPerSlot: number) {
  return Math.max(1, Math.round(totalBytes / BYTES_PER_GB / gbPerSlot));
}

export function heavyCommandLimit(env: NodeJS.ProcessEnv = process.env, totalBytes = totalmem()) {
  const configured = Number(env[HEAVY_COMMANDS_VARIABLE]);
  if (Number.isInteger(configured) && configured > 0) return configured;
  return slotsFor(totalBytes, GB_PER_HEAVY_COMMAND);
}

export function unitTestWorkers(totalBytes = totalmem()) {
  return slotsFor(totalBytes, GB_PER_UNIT_TEST_WORKER);
}

export function e2eWorkers(totalBytes = totalmem()) {
  return slotsFor(totalBytes, GB_PER_E2E_WORKER);
}
