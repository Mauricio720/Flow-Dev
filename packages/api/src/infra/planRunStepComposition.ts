import { PausedPlanRunStep } from "../application/services/plan-run/pausedPlanRunStep";
import { PlanRunContinuation } from "../application/services/plan-run/planRunContinuation";
import { PlanRunCompleter } from "../application/services/plan-run/planRunCompleter";
import { PlanRunGuards } from "../application/services/plan-run/planRunGuards";
import { PlanRunPauser } from "../application/services/plan-run/planRunPauser";
import { PlanRunStep } from "../application/services/plan-run/planRunStep";
import { PlanRunStepStart } from "../application/services/plan-run/planRunStepStart";
import { ConsolePlanLog } from "../application/services/tasks-set/planLog";
import type { PlanLog } from "../application/services/tasks-set/planLog";
import { DrizzleExecutionPlanDao } from "./database/dao/plans/drizzleExecutionPlanDao";
import { DrizzlePlanRunDao } from "./database/dao/plans/drizzlePlanRunDao";
import { DrizzlePlanRunWorkerDao } from "./database/dao/plans/drizzlePlanRunWorkerDao";
import type { WorkerParts } from "./sessionWorkerParts";

export function buildPlanRunSteps(parts: WorkerParts, log: PlanLog = new ConsolePlanLog()) {
  const { database, identity, notifications } = parts;
  const runs = new DrizzlePlanRunDao(database);
  const pauser = new PlanRunPauser({ runs, log, notifications });
  const guards = new PlanRunGuards({ claims: parts.reviewClaims, planning: parts.sessions, plans: new DrizzleExecutionPlanDao(database), loader: parts.reviewTaskSets, pauser });
  const starter = new PlanRunStepStart({ runs, launcher: parts.reviewLauncher, pauser, log });
  const worker = new DrizzlePlanRunWorkerDao(database);
  const completer = new PlanRunCompleter({ worker, runs, controls: parts.control, now: parts.now, log, notifications: parts.notifications });
  const continuation = new PlanRunContinuation({ worker, messages: parts.messages, log });
  const running = new PlanRunStep({ worker, runs, guards, starter, pauser, continuation, captureStop: (sessionId) => parts.recorder.captureStop(sessionId), controls: parts.control, now: parts.now, hostId: identity.hostId, log, notifications });
  return [running, new PausedPlanRunStep({ worker, guards, completer, runs, log, hostId: identity.hostId })];
}
