import { and, desc, eq, isNull } from "drizzle-orm";
import { createHash } from "node:crypto";
import type { LaunchInput } from "../src/application/services/terminal/launchSessionInput";
import { ExecutionReviewStep } from "../src/application/services/execution-review/executionReviewStep";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import type { ReviewerChoiceRecord } from "../src/application/database/dao/executionReviewDao";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { DrizzleCriteriaDao } from "../src/infra/database/dao/terminal/drizzleCriteriaDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { taskArtifactVersions, taskArtifacts, taskExecutionReviews, taskTerminalEvents, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { createWorkDocumentRounds } from "../src/infra/workDocumentComposition";
import { realRecorder } from "./support/notificationPoints";
import { REPORT_PATH, reviewWorld } from "./execution-review-support";
import { HOST_ID, insertFlowDevSession } from "./session-interaction-support";
import { ControlledClock, RecordingLog } from "./session-worker-support";

export const BLOCK = `Revisão pronta.\n\n\`\`\`flow-dev-revisao-da-execucao\narquivo: ${REPORT_PATH}\n\`\`\``;
export const REVIEW_NOW = new Date("2026-12-16T14:00:00Z");
const TABLE_HEADER = "| Critério | Situação | Evidência ou motivo |\n|---|---|---|";

export function reportOf(rows: Record<string, string>, verdict = "pendente") {
  const lines = Object.entries(rows).map(([id, status]) => `| ${id} | ${status} | evidência de ${id} |`);
  return `# Revisão da execução\n\nveredito: ${verdict}\n\n${TABLE_HEADER}\n${lines.join("\n")}\n`;
}

export const PENDING_REPORT = reportOf({ "CA-01": "cumprido", "CA-02": "cumprido", "CA-03": "pendente", "CA-04": "cumprido" });
export const APPROVED_REPORT = reportOf({ "CA-01": "cumprido", "CA-02": "cumprido", "CA-03": "cumprido", "CA-04": "cumprido" }, "aprovada");
export const BLOCKED_REPORT = reportOf({ "CA-01": "cumprido", "CA-02": "cumprido", "CA-03": "cumprido", "CA-04": "bloqueado" }, "bloqueada");

export async function stepWorld(reviewer: ReviewerChoiceRecord = { mode: "same" }, options: { realNotifications?: boolean } = {}) {
  const world = await reviewWorld();
  await world.approve();
  await world.endTurn();
  const review = await world.createReview(reviewer);
  const database = world.setup.database;
  const files = new Map<string, string>();
  const launches: LaunchInput[] = [];
  const events: { code: string; occurrence: string; refs: Record<string, unknown> }[] = [];
  const log = new RecordingLog();
  const clock = new ControlledClock(REVIEW_NOW);
  const launchFailures = { remaining: 0 };
  const launcher = { launch: async (input: LaunchInput) => {
    launches.push(input);
    if (launchFailures.remaining > 0) { launchFailures.remaining -= 1; throw new Error("launch unavailable"); }
    const session = await insertFlowDevSession(world.setup, world.decisionId, { requestKey: input.requestKey, purpose: "execution_review", status: "running", agent: input.choice.agent, model: input.choice.model, effort: input.choice.effort });
    return { session: session as never, created: true };
  } };
  const capture = async (_sessionId: string, path: string) => {
    const content = files.get(path);
    const [artifact] = await database.select().from(taskArtifacts).where(and(eq(taskArtifacts.taskId, world.setup.taskId), eq(taskArtifacts.relativePath, path)));
    if (!artifact) return;
    if (content === undefined) { await database.update(taskArtifacts).set({ lastFailure: "missing" }).where(eq(taskArtifacts.id, artifact.id)); return; }
    const sha256 = createHash("sha256").update(content).digest("hex");
    const [latest] = await database.select().from(taskArtifactVersions).where(eq(taskArtifactVersions.artifactId, artifact.id)).orderBy(desc(taskArtifactVersions.version)).limit(1);
    if (latest?.sha256 === sha256) return;
    const version = (latest?.version ?? 0) + 1;
    await database.insert(taskArtifactVersions).values({ artifactId: artifact.id, version, skill: "execution-review", content, sha256, byteSize: content.length, trigger: "stop" });
    await database.update(taskArtifacts).set({ latestVersion: version, lastFailure: null }).where(eq(taskArtifacts.id, artifact.id));
  };
  const step = new ExecutionReviewStep({ reviews: world.dao, sessions: new DrizzleTerminalSessionDao(database), criteria: new DrizzleCriteriaDao(database), messages: new DrizzleSessionMessageDao(database), launcher, controls: new DrizzleSessionControlDao(database), roundLimit: new DrizzleAutomationDao(database), capture, notifications: options.realNotifications ? realRecorder(database) : { record: async (event) => { events.push(event); } }, documents: createWorkDocumentRounds(database, HOST_ID), hostId: HOST_ID, now: clock.now, log });
  const reviewRow = async () => (await database.select().from(taskExecutionReviews).where(eq(taskExecutionReviews.id, review.id)))[0]!;
  const messagesOf = (sessionId: string) => database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId)).orderBy(taskTerminalMessages.occurredAt);
  const queuedOf = (sessionId: string) => database.select().from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, "user"), isNull(taskTerminalMessages.deliveredAt)));
  const deliver = (sessionId: string) => database.update(taskTerminalMessages).set({ deliveredAt: new Date() }).where(and(eq(taskTerminalMessages.sessionId, sessionId), isNull(taskTerminalMessages.deliveredAt)));
  const answer = (sessionId: string, content: string) => new DrizzleSessionMessageDao(database).insertAssistantMessage({ sessionId, content, truncated: false, occurredAt: new Date() });
  const setStatus = (sessionId: string, status: string) => database.update(taskTerminalSessions).set({ status }).where(eq(taskTerminalSessions.id, sessionId));
  const sessionsOf = () => database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, world.setup.taskId));
  const finishTurn = async (sessionId: string) => { await setStatus(sessionId, "waiting"); await database.insert(taskTerminalEvents).values({ sessionId, kind: "waiting", summary: "Turn ended", occurredAt: new Date() }); };
  return { ...world, review, files, launches, launchFailures, events, log, clock, step, reviewRow, messagesOf, queuedOf, deliver, answer, setStatus, sessionsOf, finishTurn };
}

export const OTHER_REVIEWER = { mode: "other", agent: "codex", model: "gpt-5", effort: "high" } as const;

export async function reviewingWorld() {
  const world = await stepWorld();
  await world.step.run();
  await world.deliver(world.session.id);
  return world;
}

export async function roundOneFixed() {
  const world = await stepWorld(OTHER_REVIEWER);
  await world.step.run();
  const reviewerId = (await world.reviewRow()).reviewerSessionId!;
  await world.finishTurn(reviewerId);
  world.files.set(REPORT_PATH, PENDING_REPORT);
  await world.answer(reviewerId, BLOCK);
  await world.step.run();
  await world.deliver(world.session.id);
  await world.finishTurn(world.session.id);
  return { world, reviewerId };
}
