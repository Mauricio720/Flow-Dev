import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { asc, eq } from "drizzle-orm";
import type { RegressionCycleService } from "../src/application/services/review/regressionCycleService";
import { integrationReportPath } from "../src/application/services/review/cycleProfiles/integrationReportPath";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { taskReviewRounds, taskTerminalMessages, taskTerminalRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { FOLDER, STAGE_PATH, integrationStage } from "./regression-integration-agent-support";
import { sendMessage, type WorkerWorld } from "./session-worker-support";
import { git, type WorktreeWorld } from "./worktree-support";

type Input = WorktreeWorld & { cycleId: string; current: () => Promise<{ revision: number; executeSessionId: string | null }>; clock: { now: () => Date }; service: RegressionCycleService; put: (path: string, content: string) => Promise<void> };

export function regressionReads(world: Input) {
  const { database, taskId, ownerId, project } = world.setup;
  const scope = { taskId, projectId: project.id };
  const sessions = () => database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.cycleId)).orderBy(asc(taskTerminalSessions.openedAt));
  const executions = async () => (await sessions()).filter((session) => session.purpose === "regression_execute");
  const records = async () => (await new DrizzleBaseIntegrationDao(database).listForCycle(world.cycleId)).reverse();
  const rounds = () => database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.cycleId)).orderBy(asc(taskReviewRounds.number));
  const messagesTo = (sessionId: string) => database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId)).orderBy(asc(taskTerminalMessages.occurredAt));
  const requests = () => database.select().from(taskTerminalRequests);
  const read = async () => (await world.service.get(scope)).cycle!;
  const request = async (action: "accept" | "fix" | "retry" | "stop") => world.service.request({ taskId, cycleId: world.cycleId, revision: (await world.current()).revision, action, by: ownerId, at: world.clock.now() });
  const send = (sessionId: string, content: string) => sendMessage(world as unknown as WorkerWorld, sessionId, content);
  const file = (path: string) => readFile(join(world.worktree, path), "utf8");
  const snapshot = () => ({ head: git(world.worktree, ["rev-parse", "HEAD"]), branch: git(world.worktree, ["symbolic-ref", "--short", "HEAD"]), status: git(world.worktree, ["status", "--porcelain", "--untracked-files=all", "--", ".", ":!docs"]) });
  const resolveAsAgent = async (sessionId: string, files: Record<string, string>, table: string) => {
    const reportPath = integrationReportPath(FOLDER, (await records()).find((record) => record.result === "resolving")!.id);
    for (const [path, content] of Object.entries(files)) await world.put(path, content);
    await world.put(reportPath, table);
    await world.put(STAGE_PATH, integrationStage(reportPath));
    await send(sessionId, "pode concluir");
  };
  return { sessions, executions, records, rounds, messagesTo, requests, read, request, send, file, snapshot, resolveAsAgent };
}
