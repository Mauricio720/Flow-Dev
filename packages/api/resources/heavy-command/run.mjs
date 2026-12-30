import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { constants } from "node:os";
import { heavySlotDirectory, releaseSlot, waitForSlot } from "../../src/infra/machine/heavySlots.ts";
import { heavyCommandLimit } from "../../src/infra/machine/machineCapacity.ts";

const USAGE_EXIT_CODE = 64;
const START_FAILED_EXIT_CODE = 127;
const SIGNAL_EXIT_BASE = 128;
const FORWARDED_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"];

const command = process.argv.slice(2).filter((argument, index) => index > 0 || argument !== "--");
if (command.length === 0) {
  console.error("Uso: run.mjs -- <comando> [argumentos]");
  process.exit(USAGE_EXIT_CODE);
}

const pool = { directory: heavySlotDirectory(), limit: heavyCommandLimit() };
const token = randomUUID();
const abort = new AbortController();
let child;
for (const signal of FORWARDED_SIGNALS) process.on(signal, () => { abort.abort(); child?.kill(signal); });
const onWait = () => console.error("[flow-dev] Esperando a vez: outro comando pesado está rodando nesta máquina.");
const outcome = await waitForSlot({ pool, token, signal: abort.signal, onWait }).catch((error) => {
  console.error(`[flow-dev] Fila indisponível (${error.message}); rodando sem esperar.`);
  return "gave_up";
});
if (outcome === "aborted") process.exit(SIGNAL_EXIT_BASE + constants.signals.SIGTERM);
process.exitCode = await run();
await releaseSlot(pool, token);

function run() {
  return new Promise((resolve) => {
    child = spawn(command[0], command.slice(1), { stdio: "inherit" });
    child.once("error", (error) => { console.error(error.message); resolve(START_FAILED_EXIT_CODE); });
    child.once("exit", (code, signal) => resolve(code ?? SIGNAL_EXIT_BASE + constants.signals[signal]));
  });
}
