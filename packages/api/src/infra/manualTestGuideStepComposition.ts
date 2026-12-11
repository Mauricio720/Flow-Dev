import { ManualTestGuideService } from "../application/services/manual-test/manualTestGuideService";
import { ManualTestGuideStep } from "../application/services/manual-test/manualTestGuideStep";
import { ManualTestLog } from "../application/services/manual-test/manualTestLog";
import { DrizzleManualTestGuideDao } from "./database/dao/drizzleManualTestGuideDao";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { createTerminalLauncher } from "./terminalComposition";
import { GitBranchOrigin } from "./worktrees/gitBranchOrigin";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import { FsManualTestReportFiles } from "./manual-test/fsManualTestReportFiles";
import type { WorkerParts } from "./sessionWorkerParts";

const MANUAL_TEST_BRANCH_PREFIX = "flow/issue-";

export function buildManualTestGuideStep(parts: WorkerParts) {
  const guides = new DrizzleManualTestGuideDao(parts.database);
  const sessions = new DrizzleTerminalSessionDao(parts.database);
  const service = buildManualTestGuideService(parts, guides, sessions);
  return new ManualTestGuideStep({ guides, sessions: parts.reviewCycles, controls: parts.control, files: new FsManualTestReportFiles(), log: new ManualTestLog(parts.log), hostId: parts.identity.hostId, now: parts.now, launchNext: (taskId) => service.launchNext(taskId), notifications: parts.notifications });
}

export function buildManualTestGuideService(parts: WorkerParts, guides = new DrizzleManualTestGuideDao(parts.database), sessions = new DrizzleTerminalSessionDao(parts.database)) {
  const taskSetReads = new DrizzleTaskSetReadDao(parts.database);
  const taskSets = new TaskSetLoader(taskSetReads);
  const origins = new GitBranchOrigin();
  const context = {
    async load(input: { taskId: string; projectId: string; sourceSessionId?: string | null }) {
      const [planning, source, tasks, specs] = await Promise.all([
        sessions.approvedPlanning(input.taskId),
        input.sourceSessionId ? sessions.findById(input.sourceSessionId) : Promise.resolve(null),
        taskSets.load(input.taskId),
        taskSetReads.specs(input.taskId),
      ]);
      if (!planning || !source) return null;
      const branch = source.branch ?? `${MANUAL_TEST_BRANCH_PREFIX}${planning.issue.number}`;
      const baseBranch = await origins.defaultBase({ checkoutRoot: source.checkoutPath, branch });
      const spec = specs.sort((left, right) => right.capturedAt.getTime() - left.capturedAt.getTime())[0];
      return { issue: planning.issue, folder: source.checkoutPath, route: planning.route, baseBranch: baseBranch ?? "main", specPath: spec?.path, criteriaPath: planning.approvedCriteriaPath, tasksFolder: tasks?.folder || null };
    },
  };
  return new ManualTestGuideService({ guides, context, origins: { findSession: (sessionId) => sessionChoice(sessions, sessionId) }, launcher: createTerminalLauncher(parts.database, { hostId: parts.identity.hostId, now: parts.now }), log: new ManualTestLog(parts.log), now: parts.now });
}

async function sessionChoice(sessions: DrizzleTerminalSessionDao, sessionId: string) {
  const session = await sessions.findById(sessionId);
  if (!session || !session.model || !session.effort) return null;
  return { actorId: session.userId, agent: session.agent, model: session.model, effort: session.effort };
}
