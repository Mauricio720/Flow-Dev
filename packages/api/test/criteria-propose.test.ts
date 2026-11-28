import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskAcceptanceCriteria, taskArtifactVersions, taskArtifacts } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CRITERIA_PATH, CRITERIA_V1, PROPOSED_AT, approveReplan, criteriaServiceWorld, writeCriteria } from "./criteria-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const proposalsOf = (context: Awaited<ReturnType<typeof criteriaServiceWorld>>) => context.setup.database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.taskId, context.setup.taskId));
const approve = (context: Awaited<ReturnType<typeof criteriaServiceWorld>>, id: string) => context.setup.database.update(taskAcceptanceCriteria).set({ status: "approved", decidedByUserId: context.setup.ownerId, decidedAt: PROPOSED_AT, decisionRequestKey: crypto.randomUUID() }).where(eq(taskAcceptanceCriteria.id, id));

describe("CriteriaService.propose", () => {
  it("V-04a captures v1 at detection time, without an active skill, and records the proposal", async () => {
    const context = await criteriaServiceWorld();
    await writeCriteria(context.checkout, CRITERIA_V1);
    const result = await context.propose();
    const [proposal] = await proposalsOf(context);
    const [version] = await context.setup.database.select({ version: taskArtifactVersions.version, content: taskArtifactVersions.content, sessionId: taskArtifactVersions.sessionId, artifactId: taskArtifacts.id }).from(taskArtifactVersions).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(eq(taskArtifacts.relativePath, CRITERIA_PATH));
    expect(result).toEqual({ kind: "proposed", criteriaId: proposal!.id });
    expect(version).toEqual({ version: 1, content: CRITERIA_V1, sessionId: context.session.id, artifactId: proposal!.artifactId });
    expect(proposal).toMatchObject({ path: CRITERIA_PATH, artifactVersion: 1, status: "pending", planningDecisionId: context.decisionId, proposedAt: PROPOSED_AT });
    expect(context.entries).toContainEqual({ event: "criteria.proposed", fields: { sessionId: context.session.id, taskId: context.setup.taskId, criteriaId: proposal!.id, path: CRITERIA_PATH, version: 1 } });
    expect(await context.messages()).toEqual([]);
  });

  it("V-04b keeps a single pending proposal when the block repeats", async () => {
    const context = await criteriaServiceWorld();
    await writeCriteria(context.checkout, CRITERIA_V1);
    await context.propose();
    expect(await context.propose()).toEqual({ kind: "ignored" });
    expect(await proposalsOf(context)).toHaveLength(1);
    expect(await context.messages()).toEqual([]);
  });

  it("V-05a discards a missing file with 'não encontrei'", async () => {
    const context = await criteriaServiceWorld();
    expect(await context.propose()).toEqual({ kind: "discarded", reason: "not_found" });
    expect(await proposalsOf(context)).toEqual([]);
    expect((await context.messages()).map((row) => row.content)).toEqual([`A proposta de critérios não foi aceita: não encontrei ${CRITERIA_PATH}.`]);
    expect(context.entries).toContainEqual({ event: "criteria.discarded", fields: { sessionId: context.session.id, reason: "not_found" } });
  });

  it("V-05b discards a proposal from another session after approval", async () => {
    const context = await criteriaServiceWorld();
    await writeCriteria(context.checkout, CRITERIA_V1);
    await context.propose();
    await approve(context, (await proposalsOf(context))[0]!.id);
    const other = await context.newSession();
    expect(await context.propose(other.id, "docs/specs/outra/criterios.md")).toEqual({ kind: "discarded", reason: "already_approved" });
    expect((await context.messages(other.id)).map((row) => row.content)).toEqual([`A proposta de critérios não foi aceita: os critérios deste trabalho já foram aprovados em ${CRITERIA_PATH}; implemente com eles.`]);
    expect((await proposalsOf(context)).map((row) => row.status)).toEqual(["approved"]);
  });

  it("V-05c discards non-direct routes and malformed blocks once per assistant message", async () => {
    const context = await criteriaServiceWorld();
    const prd = await context.newSession({ route: "prd" });
    const assistantMessageId = crypto.randomUUID();
    await context.propose(prd.id, CRITERIA_PATH, assistantMessageId);
    await context.propose(prd.id, CRITERIA_PATH, assistantMessageId);
    await context.service.propose({ sessionId: context.session.id, assistantMessageId, block: { valid: false } });
    expect((await context.messages(prd.id)).map((row) => row.content)).toEqual(["A proposta de critérios não foi aceita: a rota desta sessão não é Execução direta."]);
    expect((await context.messages()).map((row) => row.content)).toEqual(["A proposta de critérios não foi aceita: o bloco veio fora do formato."]);
    expect(await proposalsOf(context)).toEqual([]);
  });

  it("V-05d a replan drops the approval and accepts a new proposal for the new decision", async () => {
    const context = await criteriaServiceWorld();
    await writeCriteria(context.checkout, CRITERIA_V1);
    await context.propose();
    await approve(context, (await proposalsOf(context))[0]!.id);
    const newDecisionId = await approveReplan(context.setup);
    expect(await context.dao.findApprovedForDecision(newDecisionId)).toBeNull();
    const next = await context.newSession({ planningDecisionId: newDecisionId });
    expect(await context.propose(next.id)).toMatchObject({ kind: "proposed" });
    expect((await proposalsOf(context)).map((row) => [row.planningDecisionId, row.status])).toEqual([[context.decisionId, "approved"], [newDecisionId, "pending"]]);
  });
});
