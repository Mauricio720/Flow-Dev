import type { ManualTestGuideDao, ManualTestGuideRecord, ManualTestGuideTrigger } from "../../database/dao/manualTestGuideDao";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import type { ManualTestLog } from "./manualTestLog";
import { launchManualTestGuide } from "./manualTestGuideLaunch";

export type ManualTestGuideContext = {
  issue: { number: number; title: string; body: string };
  folder: string;
  route: string;
  baseBranch: string;
  specPath?: string | null;
  criteriaPath?: string | null;
  tasksFolder?: string | null;
};
type SessionOrigin = { actorId: string; agent: string; model: string; effort: string };
type ManualTestGuideServiceDeps = {
  guides: ManualTestGuideDao;
  context: { load(input: { taskId: string; projectId: string; sourceSessionId?: string | null }): Promise<ManualTestGuideContext | null> };
  origins: { findSession(sessionId: string): Promise<SessionOrigin | null> };
  launcher: Pick<SessionLauncher, "launch">;
  log: ManualTestLog;
  now: () => Date;
};

export class ManualTestGuideService {
  constructor(private readonly deps: ManualTestGuideServiceDeps) {}

  async request(input: { taskId: string; projectId: string; hostId: string; trigger: ManualTestGuideTrigger; sourceSessionId?: string; sourceCycleId?: string }): Promise<{ guideId: string; queued: boolean } | null> {
    const first = await this.deps.guides.findFirst(input.taskId);
    const context = await this.deps.context.load({ ...input, sourceSessionId: input.sourceSessionId ?? first?.sourceSessionId });
    if (!context) return null;
    const origin = await this.originFor(input);
    if (!origin) return null;
    const queued = await this.hasGenerating(input.taskId, input.hostId);
    const guide = await this.deps.guides.insert({ taskId: input.taskId, projectId: input.projectId, hostId: input.hostId, trigger: input.trigger, sourceSessionId: input.sourceSessionId ?? null, sourceCycleId: input.sourceCycleId ?? null, actorId: origin.actorId, agent: origin.agent, model: origin.model, effort: origin.effort, state: queued ? "queued" : "generating" });
    if (!guide) return null;
    this.deps.log.requested({ trigger: input.trigger, guideId: guide.id, taskId: input.taskId, queued });
    if (!queued) await launchManualTestGuide({ guide, context, guides: this.deps.guides, launcher: this.deps.launcher, log: this.deps.log, now: this.deps.now });
    return { guideId: guide.id, queued };
  }

  async launchNext(taskId: string) {
    const guide = await this.deps.guides.promoteQueued(taskId);
    if (!guide) return null;
    const first = await this.deps.guides.findFirst(taskId);
    const context = await this.deps.context.load({ taskId: guide.taskId, projectId: guide.projectId, sourceSessionId: guide.sourceSessionId ?? first?.sourceSessionId });
    if (!context) return this.failMissingContext(guide);
    await launchManualTestGuide({ guide, context, guides: this.deps.guides, launcher: this.deps.launcher, log: this.deps.log, now: this.deps.now });
    return guide.id;
  }

  private async originFor(input: { taskId: string; sourceSessionId?: string }) {
    const first = await this.deps.guides.findFirst(input.taskId);
    if (first) return { actorId: first.actorId, agent: first.agent, model: first.model, effort: first.effort };
    return input.sourceSessionId ? this.deps.origins.findSession(input.sourceSessionId) : null;
  }

  private async hasGenerating(taskId: string, hostId: string) {
    return (await this.deps.guides.listGeneratingByHost(hostId)).some((guide) => guide.taskId === taskId);
  }

  private async failMissingContext(guide: ManualTestGuideRecord) {
    const at = this.deps.now();
    const reason = "O contexto do trabalho não está disponível para iniciar as instruções.";
    await this.deps.guides.finishFailed({ id: guide.id, reason, revision: guide.revision });
    this.deps.log.finished({ guide, state: "failed", reason, at });
    return guide.id;
  }
}
