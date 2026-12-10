import type { ManualTestGuideDao, ManualTestGuideRecord } from "../../database/dao/manualTestGuideDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import { manualTestPrompt } from "./manualTestPrompt";
import type { ManualTestLog } from "./manualTestLog";
import type { ManualTestGuideContext } from "./manualTestGuideService";

export async function launchManualTestGuide(input: { guide: ManualTestGuideRecord; context: ManualTestGuideContext; guides: Pick<ManualTestGuideDao, "attachSession" | "finishFailed">; launcher: Pick<SessionLauncher, "launch">; log: ManualTestLog; now: () => Date }) {
  try {
    const launched = await input.launcher.launch({ actorId: input.guide.actorId, taskId: input.guide.taskId, projectId: input.guide.projectId, requestKey: crypto.randomUUID(), choice: choiceOf(input.guide), purpose: "manual_test", prompt: manualTestPrompt({ guideId: input.guide.id, ...input.context }) });
    const attached = await input.guides.attachSession({ id: input.guide.id, sessionId: launched.session.id, revision: input.guide.revision });
    if (!attached) throw new Error("A sessão foi criada, mas não pôde ser anexada às instruções.");
    input.log.started({ guideId: input.guide.id, taskId: input.guide.taskId, sessionId: launched.session.id, agent: input.guide.agent });
  } catch (error) {
    const at = input.now();
    const reason = error instanceof Error ? error.message : "erro desconhecido";
    await input.guides.finishFailed({ id: input.guide.id, reason, revision: input.guide.revision });
    input.log.finished({ guide: input.guide, state: "failed", reason, at });
  }
}

function choiceOf(guide: ManualTestGuideRecord): AgentChoice {
  return { agent: guide.agent as AgentChoice["agent"], model: guide.model, effort: guide.effort };
}
