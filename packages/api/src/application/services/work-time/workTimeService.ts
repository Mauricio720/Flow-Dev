import type { PublicationDao } from "../../database/dao/publicationDao";
import type { ExecutionSessionRow, TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { PlanningRun, SessionActivity, WorkTimeDao } from "../../database/dao/workTimeDao";
import { sessionWorkTime } from "./sessionWorkTime";
import { executedStages, stageOfSession, type StageTime } from "./workTimeStages";

const RUNNING_OPERATION = "running";

type MeasuredTime = StageTime & { working: boolean };
export type WorkTimeView = { stages: StageTime[]; totalMs: number; partial: boolean };
export type WorkTimeDeps = { times: WorkTimeDao; sessions: Pick<TerminalExecutionDao, "sessionsOf">; publications: Pick<PublicationDao, "lastOpenedForTask">; now: () => Date };

export class WorkTimeService {
  constructor(private readonly deps: WorkTimeDeps) {}

  async read(taskId: string): Promise<WorkTimeView> {
    const [sessions, activity, runs, opened] = await Promise.all([this.deps.sessions.sessionsOf(taskId), this.deps.times.activityOf(taskId), this.deps.times.planningRuns(taskId), this.deps.publications.lastOpenedForTask(taskId)]);
    const now = this.deps.now();
    const times = [...runs.map((run) => planningTime(run, now)), ...sessions.map((session) => sessionTime({ session, activity, now }))];
    const stages = executedStages(times);
    return { stages, totalMs: stages.reduce((total, stage) => total + stage.ms, 0), partial: opened === null || times.some((time) => time.working) };
  }
}

function planningTime(run: PlanningRun, now: Date): MeasuredTime {
  if (run.attempts === 0) return { stage: "planning", ms: 0, working: false };
  const working = run.state === RUNNING_OPERATION && run.leaseUntil !== null && run.leaseUntil > now;
  const end = working ? now : run.lastActivityAt;
  return { stage: "planning", ms: Math.max(0, end.getTime() - run.startedAt.getTime()), working };
}

function sessionTime({ session, activity, now }: { session: ExecutionSessionRow; activity: SessionActivity; now: Date }): MeasuredTime {
  const own = <T extends { sessionId: string }>(rows: T[]) => rows.filter((row) => row.sessionId === session.id);
  const recorded = { events: own(activity.events), replies: own(activity.replies), notes: own(activity.notes), requests: own(activity.requests) };
  return { stage: stageOfSession(session), ...sessionWorkTime({ status: session.status, activity: recorded, now }) };
}
