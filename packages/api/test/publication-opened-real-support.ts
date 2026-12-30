import { createSessionWorker } from "../src/infra/sessionWorkerComposition";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import type { PublicationBaseWorld } from "./publication-base-real-support";
import { RecordingLog } from "./session-worker-support";
import { HARNESS_NOW } from "./terminal-harness";
import { git } from "./worktree-support";

export const PR_URL = "https://github.com/acme/private/pull/57";
const MAX_TICKS = 10;

export async function openPullRequest(world: PublicationBaseWorld) {
  git(world.folder, ["add", "-A"]);
  git(world.folder, ["commit", "-qm", "trabalho publicado"]);
  git(world.folder, ["push", "-q", "-u", "origin", "HEAD:flow/issue-41"]);
  const report = `status: OPENED\nurl: ${PR_URL}\n`;
  const script = [{ kind: "write_file" as const, path: "sem-caminho.md", pathFromPrompt: "Relatório: ", content: report }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
  const runtime = new ScriptedSessionRuntime({ script });
  const worker = createSessionWorker(world.setup.database, { runtimes: { claude: runtime }, env: world.harness.env, now: () => HARNESS_NOW, hostId: machineIdentity(), workerId: "worker-1", log: new RecordingLog(), tools: { has: async () => true } });
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    if ((await world.publications()).every((publication) => publication.state !== "publishing")) return;
    await worker.supervisor.tick();
    await Promise.all([...runtime.runners.values()].map((runner) => runner.settled()));
    await worker.idle();
  }
  throw new Error("A publicação não terminou.");
}
