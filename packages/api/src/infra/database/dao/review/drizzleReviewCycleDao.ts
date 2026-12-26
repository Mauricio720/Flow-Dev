import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { CycleAgentChange, NewReviewCycle, ReviewCycleDao, ReviewCycleRecord } from "../../../../application/database/dao/reviewCycleDao";
import type { ReviewAction } from "../../../../application/services/review/reviewCycleTypes";
import type { ReviewBasis } from "../../../../application/services/review/reviewBasis";
import type { Database } from "../../client";
import { taskReviewCycles } from "../../schema";
import { DrizzleReviewFixBatchDao } from "./drizzleReviewFixBatchDao";
import { readRegressionCycleView, readReviewCycleView } from "./drizzleReviewCycleView";
import { saveFixLabelChange } from "./saveFixLabelChange";
import { WHOLE_REPORT_LABEL, type FixChoices } from "../../../../application/services/review/reviewFixChoices";
import { claimOrCheckMachine } from "../machines/claimOrCheckMachine";
import { ConsoleWorkMachineLog } from "../../../../application/services/machines/workMachineLog";

const OPEN_STATES = ["reviewing", "executing", "caveats", "failed"];

function record(row: typeof taskReviewCycles.$inferSelect): ReviewCycleRecord {
  return { ...row, failureCode: row.failureCode as "round_limit" | null, kind: row.kind as ReviewCycleRecord["kind"], reviewer: { agent: row.reviewerAgent as "claude" | "codex", model: row.reviewerModel, effort: row.reviewerEffort }, executor: { agent: row.executorAgent as "claude" | "codex", model: row.executorModel, effort: row.executorEffort }, state: row.state as ReviewCycleRecord["state"], stepRole: row.stepRole as ReviewCycleRecord["stepRole"], pendingAction: row.pendingAction as ReviewAction | null, basis: row.basis as ReviewBasis };
}

export class DrizzleReviewCycleDao implements ReviewCycleDao {
  constructor(private readonly database: Database) {}

  async findOpen(taskId: string) {
    const [row] = await this.database.select().from(taskReviewCycles).where(and(eq(taskReviewCycles.taskId, taskId), inArray(taskReviewCycles.state, OPEN_STATES))).limit(1);
    return row ? record(row) : null;
  }

  async findLatest(taskId: string) {
    return this.findLatestByKind(taskId, "review");
  }

  async findLatestByKind(taskId: string, kind: ReviewCycleRecord["kind"]) {
    const [row] = await this.database.select().from(taskReviewCycles).where(and(eq(taskReviewCycles.taskId, taskId), eq(taskReviewCycles.kind, kind))).orderBy(desc(taskReviewCycles.startedAt)).limit(1);
    return row ? record(row) : null;
  }

  async findByRequestKey(userId: string, requestKey: string, kind: ReviewCycleRecord["kind"] = "review") {
    const [row] = await this.database.select().from(taskReviewCycles).where(and(eq(taskReviewCycles.startedBy, userId), eq(taskReviewCycles.requestKey, requestKey), eq(taskReviewCycles.kind, kind))).limit(1);
    return row ? record(row) : null;
  }

  async create(input: NewReviewCycle) {
    const result = await this.database.transaction(async (tx) => {
      const claim = await claimOrCheckMachine(tx as unknown as Database, { taskId: input.taskId, hostId: input.hostId, actorId: input.startedBy });
      const [row] = await tx.insert(taskReviewCycles).values({ taskId: input.taskId, projectId: input.projectId, hostId: input.hostId, startedBy: input.startedBy, requestKey: input.requestKey, reviewerAgent: input.reviewer.agent, reviewerModel: input.reviewer.model, reviewerEffort: input.reviewer.effort, executorAgent: input.executor.agent, executorModel: input.executor.model, executorEffort: input.executor.effort, tasksFolder: input.tasksFolder, partial: input.partial, basis: input.basis, criteriaId: input.criteriaId, kind: input.kind ?? "review", stepRole: input.stepRole }).returning();
      if (input.fixes) await this.saveFixChoices({ cycleId: row!.id, fixes: input.fixes, tx });
      return { cycle: record(row!), claimed: claim.claimed };
    });
    if (result.claimed) new ConsoleWorkMachineLog().claimed({ taskId: input.taskId, hostId: input.hostId, actorId: input.startedBy });
    return result.cycle;
  }

  private async saveFixChoices(input: { cycleId: string; fixes: FixChoices; tx: Parameters<Parameters<Database["transaction"]>[0]>[0] }) {
    const batches = new DrizzleReviewFixBatchDao(input.tx as unknown as Database);
    await batches.ensureLabel({ cycleId: input.cycleId, label: WHOLE_REPORT_LABEL, choice: input.fixes.default });
    await batches.saveChosenLabels({ cycleId: input.cycleId, labels: input.fixes.byType.map(({ type, choice }) => ({ label: type, choice })) });
  }

  async requestAction(input: { cycleId: string; revision: number; action: ReviewAction; by: string; at: Date; agents?: CycleAgentChange }) {
    const filter = and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.revision, input.revision), isNull(taskReviewCycles.pendingAction));
    return this.database.transaction(async (tx) => {
      const [row] = await tx.update(taskReviewCycles).set({ pendingAction: input.action, pendingBy: input.by, pendingAt: input.at, revision: sql`${taskReviewCycles.revision} + 1`, updatedAt: input.at, ...agentColumns(input.agents) }).where(filter).returning();
      if (row && input.agents?.fixLabel) await saveFixLabelChange(tx as unknown as Database, { cycleId: input.cycleId, change: input.agents.fixLabel });
      return row ? record(row) : null;
    });
  }

  view(cycleId: string) {
    return readReviewCycleView(this.database, cycleId);
  }

  viewQa(cycleId: string) {
    return readReviewCycleView(this.database, cycleId, "qa");
  }

  viewRegression(cycleId: string) {
    return readRegressionCycleView(this.database, cycleId);
  }
}

function agentColumns(change: CycleAgentChange | undefined) {
  if (!change) return {};
  const { reviewer, executor } = change;
  const sessions = { ...(change.clearReviewSession ? { reviewSessionId: null } : {}), ...(change.clearExecuteSession ? { executeSessionId: null } : {}) };
  return { reviewerAgent: reviewer.agent, reviewerModel: reviewer.model, reviewerEffort: reviewer.effort, executorAgent: executor.agent, executorModel: executor.model, executorEffort: executor.effort, ...sessions };
}
