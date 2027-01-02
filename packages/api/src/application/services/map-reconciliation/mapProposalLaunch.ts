import type { MapProposalRunRecord } from "../../database/dao/mapReconciliationDao";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import type { SessionDataFile } from "../../terminal/sessionDataFile";

export async function launchMapProposal(input: { run: MapProposalRunRecord; taskId: string; projectId: string; actorId: string; prompt: string; dataFile: SessionDataFile; launcher: Pick<SessionLauncher, "launch"> }) {
  const launched = await input.launcher.launch({ actorId: input.actorId, taskId: input.taskId, projectId: input.projectId, requestKey: input.run.requestKey ?? input.run.id, choice: { agent: input.run.agent as "claude" | "codex", model: input.run.model, effort: input.run.effort ?? "high" }, purpose: "map_reconciliation", prompt: input.prompt, dataFile: input.dataFile });
  return launched.session.id;
}
