import { createAgentRuntime } from "../infra/agentComposition";
import { CodexIllustrationRunner } from "../infra/agents/codexIllustrationRunner";
import { createComprehensionWorkerPool } from "../infra/comprehensionWorkerComposition";
import { createProductionTaskWorkerController } from "../infra/composition";
import { requireDatabase } from "../infra/database/client";
import { isMainModule, shutdownSignal } from "./workerProcess";

export async function runTasksWorker(signal: AbortSignal) {
  const database = requireDatabase();
  const runtime = createAgentRuntime(database);
  const controller = createProductionTaskWorkerController(runtime);
  const comprehension = createComprehensionWorkerPool({ database, runner: runtime.runner, illustrations: new CodexIllustrationRunner() });
  signal.addEventListener("abort", () => void runtime.runner.shutdown(), { once: true });
  await runtime.endpoint.start();
  try {
    await Promise.all([controller.runPool(signal), comprehension.run(signal)]);
  } finally {
    await runtime.runner.shutdown();
    await runtime.endpoint.stop();
  }
}

if (isMainModule(import.meta.url)) await runTasksWorker(shutdownSignal());
